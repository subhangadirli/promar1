using System.Net;
using System.Security.Cryptography;
using System.Text;
using Promar.Pos.Service;

var builder = WebApplication.CreateBuilder(args);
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
api.MapGet("/catalog", (PosStore store) => store.ReadCatalog());
api.MapGet("/staff", (PosStore store) => store.ReadStaff());
api.MapGet("/tables", (PosStore store) => store.ReadTables());
api.MapGet("/orders/{tableId:int}", (int tableId, PosStore store) => store.ReadOrder(tableId));
api.MapPost("/orders/{tableId:int}/items", (int tableId, ChangeItemRequest request, PosStore store) => store.ChangeItem(tableId, request));
api.MapPost("/orders/{tableId:int}/kitchen", (int tableId, PosStore store, PrinterTransport printer) => store.QueueKitchen(tableId, printer.KitchenConfigured));
api.MapPost("/orders/{tableId:int}/bill", (int tableId, PosStore store, PrinterTransport printer) => store.QueueBill(tableId, printer.BillConfigured));
api.MapPost("/orders/{tableId:int}/checkout", (int tableId, CheckoutRequest request, PosStore store) => store.Checkout(tableId, request));
api.MapGet("/print-jobs", (PosStore store) => store.ReadPrintJobs());
api.MapPost("/print-jobs/{id:guid}/retry", (Guid id, PosStore store, PrinterTransport printer) => store.RetryPrint(id, printer.IsConfigured));
api.MapPost("/print-jobs/{id:guid}/reprint", (Guid id, ReprintRequest request, PosStore store, PrinterTransport printer) => store.ReprintUncertain(id, request, printer.IsConfigured));
api.MapPost("/print-jobs/{id:guid}/resolve", (Guid id, PosStore store) => store.ResolvePrint(id));
api.MapGet("/sales/sync-issues", (PosStore store) => store.ReadSyncIssues());
api.MapPost("/sales/{id:guid}/retry-sync", (Guid id, PosStore store) => store.RetrySyncIssue(id));
api.MapPost("/sync", (SyncCoordinator coordinator, CancellationToken cancellationToken) => coordinator.RefreshAsync(cancellationToken));

app.Run();

static bool MatchesKey(string? supplied, string expected)
{
    if (string.IsNullOrEmpty(supplied) || supplied.Length > 512)
        return false;
    var candidateHash = SHA256.HashData(Encoding.UTF8.GetBytes(supplied));
    var expectedHash = SHA256.HashData(Encoding.UTF8.GetBytes(expected));
    return CryptographicOperations.FixedTimeEquals(candidateHash, expectedHash);
}
