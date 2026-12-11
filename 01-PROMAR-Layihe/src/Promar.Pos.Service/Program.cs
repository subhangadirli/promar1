using System.Net;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration.EnvironmentVariables;
using Microsoft.Extensions.Configuration.Json;
using Microsoft.Extensions.FileProviders;
using Promar.Contracts;
using Promar.Pos.Service;

var builder = WebApplication.CreateBuilder(args);

var externalConfigPath = Environment.GetEnvironmentVariable("PROMAR_POS_CONFIG");
if (string.IsNullOrWhiteSpace(externalConfigPath) && OperatingSystem.IsWindows())
{
    externalConfigPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),
        "PROMAR", "POS", "pos-service.json");
}

if (!string.IsNullOrWhiteSpace(externalConfigPath) && File.Exists(externalConfigPath))
{
    var fullConfigPath = Path.GetFullPath(externalConfigPath);
    var externalSource = new JsonConfigurationSource
    {
        FileProvider = new PhysicalFileProvider(Path.GetDirectoryName(fullConfigPath)!),
        Path = Path.GetFileName(fullConfigPath),
        Optional = true,
        ReloadOnChange = false
    };
    var envIndex = builder.Configuration.Sources
        .Select((source, index) => (source, index))
        .Where(item => item.source is EnvironmentVariablesConfigurationSource)
        .Select(item => (int?)item.index)
        .FirstOrDefault();
    if (envIndex is int insertAt)
        builder.Configuration.Sources.Insert(insertAt, externalSource);
    else
        builder.Configuration.Sources.Add(externalSource);
}

var options = builder.Configuration.GetSection("Pos").Get<PosOptions>() ?? new PosOptions();
if (options.Port is < 1 or > 65535)
    throw new InvalidOperationException("Pos:Port 1–65535 aralığında olmalıdır.");
if (options.TableCount is < 1 or > 500)
    throw new InvalidOperationException("Pos:TableCount 1–500 aralığında olmalıdır.");

builder.WebHost.ConfigureKestrel(server =>
{
    server.Limits.MaxRequestBodySize = 1024 * 1024;
    server.Listen(IPAddress.Loopback, options.Port);
});
if (OperatingSystem.IsWindows())
    builder.Services.AddWindowsService(service => service.ServiceName = "PROMAR POS");
builder.Services.AddSingleton(options);
builder.Services.AddSingleton<PosStore>();
builder.Services.AddSingleton(_ => new PinRateLimiter(maxFailures: 6, windowMinutes: 5));
builder.Services.AddSingleton<PrinterTransport>();
builder.Services.AddHostedService<PrintWorker>();
builder.Services.AddHttpClient("promar-cloud", client => client.Timeout = TimeSpan.FromSeconds(12))
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
builder.Services.AddSingleton<SyncCoordinator>();
builder.Services.AddHostedService<SyncWorker>();

var app = builder.Build();
app.Services.GetRequiredService<PosStore>().Initialize();
var localKey = options.LocalKey;

app.Use(async (context, next) =>
{
    // This endpoint is for the installed POS client. Browser origins are intentionally excluded.
    var host = context.Request.Host.Host;
    if ((host != "127.0.0.1" && !string.Equals(host, "localhost", StringComparison.OrdinalIgnoreCase)) ||
        context.Request.Headers.ContainsKey("Origin"))
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return;
    }

    if (context.Request.Path != "/api/health" && !string.IsNullOrEmpty(localKey))
    {
        var provided = context.Request.Headers["X-Promar-Key"];
        if (provided.Count != 1 || !MatchesKey(provided[0], localKey))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return;
        }
    }

    try
    {
        await next();
    }
    catch (PosException error)
    {
        await Results.Problem(statusCode: error.StatusCode, detail: error.Message).ExecuteAsync(context);
    }
});

var api = app.MapGroup("/api");
api.MapGet("/health", () => new { status = "ready", database = "sqlite" });
api.MapGet("/auth/status", (PosStore store) => store.ReadAuthStatus());
api.MapPost("/auth/pin", (PinLoginRequest request, HttpContext http, PosStore store, PinRateLimiter limiter) =>
{
    const string bucket = "pos-terminal-pin";
    if (limiter.IsBlocked(bucket, out var retryAfter))
    {
        http.Response.Headers.RetryAfter = retryAfter.ToString();
        return Results.Problem(statusCode: StatusCodes.Status429TooManyRequests,
            detail: $"Çoxsaylı yanlış PIN cəhdi. {retryAfter} saniyə sonra yenidən yoxlayın.");
    }

    var pin = request.Pin?.Trim() ?? "";
    var session = store.AuthenticatePin(pin);
    if (session is null)
    {
        limiter.RecordFailure(bucket);
        return Results.Problem(statusCode: StatusCodes.Status401Unauthorized,
            detail: "PIN kod yanlışdır və ya hesab aktiv deyil.");
    }

    limiter.Reset(bucket);
    return Results.Ok(session);
});
api.MapGet("/auth/me", (HttpContext http, PosStore store) =>
{
    var token = ExtractPosToken(http.Request);
    var user = store.ValidatePosSession(token);
    return user is not null
        ? Results.Ok(user)
        : Results.Problem(statusCode: StatusCodes.Status401Unauthorized, detail: "Aktiv ofisiant sessiyası yoxdur.");
});
api.MapPost("/auth/logout", (HttpContext http, PosStore store) =>
{
    store.DeletePosSession(ExtractPosToken(http.Request));
    return Results.NoContent();
});

api.MapGet("/catalog", (PosStore store) => store.ReadCatalog());
api.MapGet("/staff", (PosStore store) => store.ReadStaff());
api.MapGet("/tables", (PosStore store) => store.ReadTables());
api.MapGet("/orders/{tableId:int}", (int tableId, PosStore store) => store.ReadOrder(tableId));
api.MapPost("/orders/{tableId:int}/items", (int tableId, ChangeItemRequest request, HttpContext http, PosStore store) =>
{
    var actor = ResolveActor(http, store, requireIfStaffConfigured: true);
    return store.ChangeItem(tableId, request, actor);
});
api.MapPost("/orders/{tableId:int}/kitchen", (int tableId, HttpContext http, PosStore store, PrinterTransport printer) =>
{
    var actor = ResolveActor(http, store, requireIfStaffConfigured: true);
    return store.QueueKitchen(tableId, printer.KitchenConfigured, actor);
});
api.MapPost("/orders/{tableId:int}/bill", (int tableId, HttpContext http, PosStore store, PrinterTransport printer) =>
{
    var actor = ResolveActor(http, store, requireIfStaffConfigured: true);
    return store.QueueBill(tableId, printer.BillConfigured, actor);
});
api.MapPost("/orders/{tableId:int}/checkout", (int tableId, CheckoutRequest request, HttpContext http, PosStore store) =>
{
    var actor = ResolveActor(http, store, requireIfStaffConfigured: true);
    return store.Checkout(tableId, request, actor);
});
api.MapPost("/orders/{tableId:int}/items/{productId:guid}/cancel",
    (int tableId, Guid productId, CancelItemRequest request, HttpContext http, PosStore store, PinRateLimiter limiter, PrinterTransport printer) =>
    {
        var (actor, approver) = AuthorizeCancellation(http, store, limiter, request.ManagerPin);
        return store.CancelItem(tableId, productId, request, actor, approver, printer.KitchenConfigured);
    });
api.MapPost("/orders/{tableId:int}/cancel-order",
    (int tableId, CancelOrderRequest request, HttpContext http, PosStore store, PinRateLimiter limiter, PrinterTransport printer) =>
    {
        var (actor, approver) = AuthorizeCancellation(http, store, limiter, request.ManagerPin);
        return store.CancelOrder(tableId, request, actor, approver, printer.KitchenConfigured);
    });
api.MapGet("/cancellations", (PosStore store) => store.ReadCancellations());
api.MapGet("/print-jobs", (PosStore store) => store.ReadPrintJobs());
api.MapPost("/print-jobs/{id:guid}/retry", (Guid id, PosStore store, PrinterTransport printer) => store.RetryPrint(id, printer.IsConfigured));
api.MapPost("/print-jobs/{id:guid}/reprint", (Guid id, ReprintRequest request, PosStore store, PrinterTransport printer) => store.ReprintUncertain(id, request, printer.IsConfigured));
api.MapPost("/print-jobs/{id:guid}/resolve", (Guid id, PosStore store) => store.ResolvePrint(id));
api.MapGet("/sales/sync-issues", (PosStore store) => store.ReadSyncIssues());
api.MapPost("/sales/{id:guid}/retry-sync", (Guid id, PosStore store) => store.RetrySyncIssue(id));
api.MapPost("/backup", (PosStore store) => store.CreateBackup());
api.MapPost("/sync", (SyncCoordinator coordinator, CancellationToken cancellationToken) => coordinator.RefreshAsync(cancellationToken));

app.Run();

static string? ExtractPosToken(HttpRequest request)
{
    var sessionHeader = request.Headers["X-Promar-Session"];
    if (sessionHeader.Count == 1 && !string.IsNullOrWhiteSpace(sessionHeader[0]))
        return sessionHeader[0]!.Trim();

    var authHeader = request.Headers.Authorization;
    if (authHeader.Count == 1 && authHeader[0] is { } bearer &&
        bearer.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
    {
        var token = bearer["Bearer ".Length..].Trim();
        if (!string.IsNullOrEmpty(token))
            return token;
    }

    return null;
}

static PosStaffMemberDto? ResolveActor(HttpContext http, PosStore store, bool requireIfStaffConfigured)
{
    var token = ExtractPosToken(http.Request);
    if (token is not null)
    {
        return store.ValidatePosSession(token)
            ?? throw new PosException(StatusCodes.Status401Unauthorized, "Ofisiant sessiyası bitib və ya etibarsızdır. PIN ilə daxil olun.");
    }

    if (requireIfStaffConfigured && store.HasActiveStaff())
        throw new PosException(StatusCodes.Status401Unauthorized, "Bu əməliyyat üçün ofisiant PIN girişi tələb olunur.");

    return null;
}

static (PosStaffMemberDto Actor, PosStaffMemberDto? Approver) AuthorizeCancellation(
    HttpContext http, PosStore store, PinRateLimiter limiter, string? managerPin)
{
    var actor = ResolveActor(http, store, requireIfStaffConfigured: true);
    if (actor is null)
        throw new PosException(StatusCodes.Status401Unauthorized, "Ləğv əməliyyatı üçün əvvəl ofisiant PIN girişi tələb olunur.");

    if (Array.IndexOf(actor.Permissions, PermissionKeys.PosCancelSentItem) >= 0)
        return (actor, null);

    var pin = managerPin?.Trim();
    if (string.IsNullOrEmpty(pin))
    {
        throw new PosException(StatusCodes.Status403Forbidden,
            "Göndərilmiş məhsulu ləğv etmək üçün hüququnuz yoxdur. Menecer PIN təsdiqi tələb olunur.");
    }

    const string managerBucket = "pos-manager-pin";
    if (limiter.IsBlocked(managerBucket, out var retryAfter))
    {
        http.Response.Headers.RetryAfter = retryAfter.ToString();
        throw new PosException(StatusCodes.Status429TooManyRequests,
            $"Çoxsaylı yanlış menecer PIN cəhdi. {retryAfter} saniyə sonra yenidən yoxlayın.");
    }

    var approver = store.VerifyPinStaff(pin);
    if (approver is null)
    {
        limiter.RecordFailure(managerBucket);
        throw new PosException(StatusCodes.Status403Forbidden, "Menecer PIN kodu yanlışdır.");
    }

    if (Array.IndexOf(approver.Permissions, PermissionKeys.PosApproveCancel) < 0)
    {
        limiter.RecordFailure(managerBucket);
        throw new PosException(StatusCodes.Status403Forbidden, "Bu PIN kodun ləğv təsdiqi səlahiyyəti yoxdur.");
    }

    limiter.Reset(managerBucket);
    return (actor, approver);
}

static bool MatchesKey(string? supplied, string expected)
{
    if (string.IsNullOrEmpty(supplied) || supplied.Length > 512)
        return false;
    var candidateHash = SHA256.HashData(Encoding.UTF8.GetBytes(supplied));
    var expectedHash = SHA256.HashData(Encoding.UTF8.GetBytes(expected));
    return CryptographicOperations.FixedTimeEquals(candidateHash, expectedHash);
}
