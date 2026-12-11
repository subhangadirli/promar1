using System.Net;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.HttpOverrides;
using Npgsql;
using Promar.Cloud.Api;
using Promar.Contracts;

var builder = WebApplication.CreateBuilder(args);
var database = builder.Configuration.GetConnectionString("Promar");
if (string.IsNullOrWhiteSpace(database))
    throw new InvalidOperationException("Set ConnectionStrings__Promar to a PostgreSQL connection string.");

var adminKey = builder.Configuration["Cloud:AdminKey"];
var posKey = builder.Configuration["Cloud:PosKey"];
var bootstrapLogin = builder.Configuration["Cloud:BootstrapAdminLogin"];
var bootstrapPassword = builder.Configuration["Cloud:BootstrapAdminPassword"];
var bootstrapName = builder.Configuration["Cloud:BootstrapAdminName"] ?? "Sistem Administratoru";

if (!builder.Environment.IsDevelopment())
{
    if (string.IsNullOrWhiteSpace(posKey) || posKey.Length < 32)
        throw new InvalidOperationException("Configure Cloud__PosKey of at least 32 characters.");
    if (!string.IsNullOrWhiteSpace(adminKey) && (adminKey.Length < 32 || adminKey == posKey))
        throw new InvalidOperationException("Configure Cloud__AdminKey of at least 32 characters distinct from Cloud__PosKey.");
    if (!string.IsNullOrWhiteSpace(bootstrapPassword) && bootstrapPassword.Length < 12)
        throw new InvalidOperationException("Configure Cloud__BootstrapAdminPassword of at least 12 characters.");
    if (string.IsNullOrWhiteSpace(adminKey) && string.IsNullOrWhiteSpace(bootstrapPassword))
        throw new InvalidOperationException("Configure either Cloud__AdminKey or Cloud__BootstrapAdminPassword in Production.");
}

builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 1024 * 1024);
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;
    var trusted = builder.Configuration["Cloud:TrustedProxies"];
    if (!string.IsNullOrWhiteSpace(trusted))
    {
        foreach (var raw in trusted.Split([',', ';', ' '], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            if (raw.Contains('/'))
            {
                if (!System.Net.IPNetwork.TryParse(raw, out var network))
                    throw new InvalidOperationException($"Invalid CIDR in Cloud__TrustedProxies: '{raw}'.");
                options.KnownIPNetworks.Add(network);
            }
            else
            {
                if (!IPAddress.TryParse(raw, out var address))
                    throw new InvalidOperationException($"Invalid IP in Cloud__TrustedProxies: '{raw}'.");
                options.KnownProxies.Add(address);
            }
        }
    }
});
builder.Services.AddProblemDetails();
builder.Services.AddSingleton(_ => NpgsqlDataSource.Create(database));
builder.Services.AddSingleton<PostgresStore>();
builder.Services.AddSingleton(_ => new AuthRateLimiter(maxFailures: 10, windowMinutes: 15));

var app = builder.Build();
app.UseForwardedHeaders();
app.Use(async (context, next) =>
{
    context.Response.OnStarting(() =>
    {
        var headers = context.Response.Headers;
        headers["X-Content-Type-Options"] = "nosniff";
        headers["X-Frame-Options"] = "DENY";
        headers["Referrer-Policy"] = "same-origin";
        if (context.Request.Path.StartsWithSegments("/api", StringComparison.OrdinalIgnoreCase))
            headers["Cache-Control"] = "no-store";
        else if (context.Response.ContentType?.StartsWith("text/html", StringComparison.OrdinalIgnoreCase) == true &&
                 !headers.ContainsKey("Cache-Control"))
            headers["Cache-Control"] = "no-cache";
        return Task.CompletedTask;
    });
    await next();
});
app.UseExceptionHandler();
app.Use(async (context, next) =>
{
    try
    {
        await next();
    }
    catch (CloudException error)
    {
        await Results.Json(new { message = error.Message }, statusCode: error.StatusCode).ExecuteAsync(context);
    }
});
if (app.Environment.WebRootFileProvider.GetFileInfo("index.html").Exists)
{
    app.UseDefaultFiles();
    app.UseStaticFiles(new StaticFileOptions
    {
        OnPrepareResponse = ctx =>
        {
            if (ctx.File.Name.Equals("index.html", StringComparison.OrdinalIgnoreCase))
                ctx.Context.Response.Headers["Cache-Control"] = "no-cache";
            else if (ctx.Context.Request.Path.StartsWithSegments("/assets", StringComparison.OrdinalIgnoreCase))
                ctx.Context.Response.Headers["Cache-Control"] = "public, max-age=31536000, immutable";
        }
    });
    app.MapFallbackToFile("index.html");
}

var access = new PilotAccess(adminKey, posKey, app.Environment.IsDevelopment());
var api = app.MapGroup("/api");
api.MapGet("/health", () => Results.Ok(new { status = "ok" }));
api.MapGet("/health/ready", async (PostgresStore db, CancellationToken ct) =>
    await db.CheckConnectionAsync(ct)
        ? Results.Ok(new { status = "ready", database = "postgresql" })
        : Results.Json(new { status = "unavailable", database = "postgresql" }, statusCode: StatusCodes.Status503ServiceUnavailable));

api.MapGet("/auth/status", async (PostgresStore store, CancellationToken ct) =>
    Results.Ok(new AuthStatusDto(!await store.HasBackOfficeUsersAsync(ct))));
api.MapPost("/auth/setup", (BootstrapSetupRequest request, HttpContext http, PostgresStore store, CancellationToken ct) =>
    SetupAdmin(request, http, access, store, ct));
api.MapPost("/auth/login", Login);
access.ProtectSession(api.MapGet("/auth/me", (HttpContext http) =>
    Results.Ok((AuthUserDto)http.Items[PilotAccess.UserItemKey]!)));
api.MapPost("/auth/logout", Logout);

access.Protect(api.MapGet("/catalog", (bool? includePhotos, PostgresStore store, CancellationToken ct) =>
    store.GetCatalogAsync(includePhotos == true, ct)), Access.Admin | Access.Pos,
    PermissionKeys.BoProducts, PermissionKeys.BoReady, PermissionKeys.BoProduction, PermissionKeys.BoRaw);
access.Protect(api.MapGet("/products/{id:guid}", GetProduct), Access.Admin,
    PermissionKeys.BoProducts, PermissionKeys.BoReady, PermissionKeys.BoProduction, PermissionKeys.BoRaw);
access.Protect(api.MapPost("/products", CreateProduct), Access.Admin, PermissionKeys.BoProducts);
access.Protect(api.MapPut("/products/{id:guid}", UpdateProduct), Access.Admin, PermissionKeys.BoProducts);
access.Protect(api.MapDelete("/products/{id:guid}", DeleteProduct), Access.Admin, PermissionKeys.BoProducts);

access.Protect(api.MapGet("/product-groups", (PostgresStore store, CancellationToken ct) =>
    store.GetProductGroupsAsync(ct)), Access.Admin,
    PermissionKeys.BoProducts, PermissionKeys.BoReady, PermissionKeys.BoProduction, PermissionKeys.BoRaw);
access.Protect(api.MapPost("/product-groups", CreateProductGroup), Access.Admin, PermissionKeys.BoProducts);
access.Protect(api.MapPut("/product-groups/order", ReorderProductGroups), Access.Admin, PermissionKeys.BoProducts);
access.Protect(api.MapPut("/product-groups/{id:guid}", UpdateProductGroup), Access.Admin, PermissionKeys.BoProducts);
access.Protect(api.MapDelete("/product-groups/{id:guid}", DeleteProductGroup), Access.Admin, PermissionKeys.BoProducts);
access.Protect(api.MapGet("/sales", GetSales), Access.Admin, PermissionKeys.BoReportSales);
access.Protect(api.MapPost("/sales", SaveSale), Access.Pos);
access.Protect(api.MapGet("/cancellations", GetCancellations), Access.Admin, PermissionKeys.BoReportSales, PermissionKeys.PosCancelHistory);
access.Protect(api.MapPost("/cancellations", SaveCancellation), Access.Pos);

access.Protect(api.MapGet("/permissions", () => Results.Ok(PermissionKeys.All)), Access.Admin,
    PermissionKeys.BoRoles, PermissionKeys.BoUsers, PermissionKeys.BoEmployees);
access.Protect(api.MapGet("/roles", (PostgresStore store, CancellationToken ct) =>
    store.GetRolesAsync(ct)), Access.Admin, PermissionKeys.BoRoles, PermissionKeys.BoUsers);
access.Protect(api.MapPost("/roles", CreateRole), Access.Admin, PermissionKeys.BoRoles);
access.Protect(api.MapPut("/roles/{id:guid}", UpdateRole), Access.Admin, PermissionKeys.BoRoles);
access.Protect(api.MapDelete("/roles/{id:guid}", DeleteRole), Access.Admin, PermissionKeys.BoRoles);

access.Protect(api.MapGet("/employees", (PostgresStore store, CancellationToken ct) =>
    store.GetEmployeesAsync(ct)), Access.Admin, PermissionKeys.BoEmployees, PermissionKeys.BoUsers);
access.Protect(api.MapPost("/employees", CreateEmployee), Access.Admin, PermissionKeys.BoEmployees);
access.Protect(api.MapPut("/employees/{id:guid}", UpdateEmployee), Access.Admin, PermissionKeys.BoEmployees);
access.Protect(api.MapDelete("/employees/{id:guid}", DeleteEmployee), Access.Admin, PermissionKeys.BoEmployees);

access.Protect(api.MapGet("/users", (PostgresStore store, CancellationToken ct) =>
    store.GetUsersAsync(ct)), Access.Admin, PermissionKeys.BoUsers);
access.Protect(api.MapPost("/users", CreateUser), Access.Admin, PermissionKeys.BoUsers);
access.Protect(api.MapPut("/users/{id:guid}", UpdateUser), Access.Admin, PermissionKeys.BoUsers);
access.Protect(api.MapDelete("/users/{id:guid}", DeleteUser), Access.Admin, PermissionKeys.BoUsers);

access.Protect(api.MapGet("/pos/staff", (PostgresStore store, CancellationToken ct) =>
    store.GetPosStaffSnapshotAsync(ct)), Access.Pos);

app.MapFallback("/api/{**path}", () => Results.NotFound());

var store = app.Services.GetRequiredService<PostgresStore>();
await store.InitializeAsync(app.Lifetime.ApplicationStopping);
if (!string.IsNullOrWhiteSpace(bootstrapPassword) && !await store.HasBackOfficeUsersAsync(app.Lifetime.ApplicationStopping))
{
    var login = string.IsNullOrWhiteSpace(bootstrapLogin) ? "admin" : bootstrapLogin.Trim();
    if (!IsValidLogin(login) || !IsValidPassword(bootstrapPassword) || bootstrapName.Trim() is not { Length: > 0 and <= 100 })
        throw new InvalidOperationException("Cloud__BootstrapAdminLogin / Cloud__BootstrapAdminPassword values are invalid.");

    await store.BootstrapAdminAsync(bootstrapName.Trim(), login, bootstrapPassword, pin: null, app.Lifetime.ApplicationStopping);
}

await app.RunAsync();

static async Task<IResult> SetupAdmin(
    BootstrapSetupRequest request, HttpContext http, PilotAccess access, PostgresStore store, CancellationToken ct)
{
    if (!access.CanBootstrapSetup(http))
        return Results.Json(new { message = "İlkin administrator quraşdırması üçün servis açarı tələb olunur." },
            statusCode: StatusCodes.Status401Unauthorized);

    var employeeName = request.EmployeeName?.Trim();
    var login = request.Login?.Trim();
    string? pin = string.IsNullOrWhiteSpace(request.Pin) ? null : request.Pin.Trim();
    if (employeeName is not { Length: > 0 and <= 100 } || employeeName.Any(char.IsControl) ||
        !IsValidLogin(login) || !IsValidPassword(request.Password) ||
        (pin is not null && !IsValidPin(pin)))
    {
        return Results.BadRequest(new { message = "Ad, giriş adı (2–60 simvol), parol (8–128 simvol) və varsa PIN (4–8 rəqəm) düzgün olmalıdır." });
    }

    var session = await store.BootstrapAdminAsync(employeeName, login!, request.Password, pin, ct);
    PilotAccess.SetSessionCookie(http, session);
    return Results.Created("/api/auth/me", session);
}

static async Task<IResult> Login(
    LoginRequest request, HttpContext http, PostgresStore store, AuthRateLimiter limiter, CancellationToken ct)
{
    var login = request.Login?.Trim() ?? "";
    var password = request.Password ?? "";
    var ipKey = $"ip:{http.Connection.RemoteIpAddress?.ToString() ?? "unknown"}";
    var loginKey = $"login:{login.ToLowerInvariant()}";

    var ipBlocked = limiter.IsBlocked(ipKey, out var retryIp);
    var loginBlocked = limiter.IsBlocked(loginKey, out var retryLogin);
    if (ipBlocked || loginBlocked)
    {
        var retryAfter = Math.Max(retryIp, retryLogin);
        http.Response.Headers.RetryAfter = retryAfter.ToString();
        return Results.Json(new { message = "Çoxsaylı uğursuz giriş cəhdi. Bir qədər sonra yenidən yoxlayın." },
            statusCode: StatusCodes.Status429TooManyRequests);
    }

    if (!IsValidLogin(login) || password.Length is < 1 or > 128)
    {
        limiter.RecordFailure(ipKey);
        return Results.Json(new { message = "Giriş adı və ya parol yanlışdır." }, statusCode: StatusCodes.Status401Unauthorized);
    }

    var session = await store.AuthenticateBackOfficeAsync(login, password, ct);
    if (session is null)
    {
        limiter.RecordFailure(ipKey);
        limiter.RecordFailure(loginKey);
        return Results.Json(new { message = "Giriş adı və ya parol yanlışdır." }, statusCode: StatusCodes.Status401Unauthorized);
    }

    limiter.Reset(ipKey);
    limiter.Reset(loginKey);
    PilotAccess.SetSessionCookie(http, session);
    return Results.Ok(session);
}

static async Task<IResult> Logout(HttpContext http, PostgresStore store, CancellationToken ct)
{
    var (token, fromCookie) = PilotAccess.ExtractSessionToken(http.Request);
    if (fromCookie && !string.Equals(http.Request.Headers["X-Promar-Client"].ToString(), "backoffice", StringComparison.Ordinal))
        return Results.Json(new { message = "Sorğu təhlükəsizlik başlığı tələb edir." }, statusCode: StatusCodes.Status403Forbidden);

    if (token is not null)
        await store.DeleteSessionAsync(token, ct);
    PilotAccess.ClearSessionCookie(http);
    return Results.NoContent();
}

static async Task<IResult> GetProduct(Guid id, PostgresStore store, CancellationToken ct)
{
    var product = await store.GetProductByIdAsync(id, ct);
    return product is not null
        ? Results.Ok(product)
        : Results.NotFound(new { message = "Məhsul tapılmadı." });
}

static async Task<IResult> CreateProduct(SaveProductRequest request, PostgresStore store, CancellationToken ct)
{
    if (!TryParseProduct(Guid.NewGuid(), request, out var product, out var error))
        return Results.BadRequest(new { message = error });

    var saved = await store.SaveProductAsync(product!, create: true, updatePhoto: true, ct);
    return Results.Created($"/api/products/{saved!.Id}", saved);
}

static async Task<IResult> UpdateProduct(Guid id, SaveProductRequest request, PostgresStore store, CancellationToken ct)
{
    if (!TryParseProduct(id, request, out var product, out var error))
        return Results.BadRequest(new { message = error });

    var saved = await store.SaveProductAsync(product!, create: false, updatePhoto: request.Photo is not null, ct);
    return saved is not null
        ? Results.Ok(saved)
        : Results.NotFound(new { message = "Məhsul tapılmadı." });
}

static async Task<IResult> DeleteProduct(Guid id, PostgresStore store, CancellationToken ct) =>
    await store.DeleteProductAsync(id, ct)
        ? Results.NoContent()
        : Results.NotFound(new { message = "Məhsul tapılmadı." });

static async Task<IResult> CreateProductGroup(SaveProductGroupRequest request, PostgresStore store, CancellationToken ct)
{
    if (!TryParseGroup(request, out var name, out var printer, out var error))
        return Results.BadRequest(new { message = error });

    var created = await store.CreateProductGroupAsync(name, printer, ct);
    return Results.Created($"/api/product-groups/{created.Id}", created);
}

static async Task<IResult> UpdateProductGroup(Guid id, SaveProductGroupRequest request, PostgresStore store, CancellationToken ct)
{
    if (!TryParseGroup(request, out var name, out var printer, out var error))
        return Results.BadRequest(new { message = error });

    var updated = await store.UpdateProductGroupAsync(id, name, printer, ct);
    return updated is not null
        ? Results.Ok(updated)
        : Results.NotFound(new { message = "Qrup tapılmadı." });
}

static async Task<IResult> ReorderProductGroups(ReorderProductGroupsRequest request, PostgresStore store, CancellationToken ct)
{
    if (request.Ids is null || request.Ids.Length > 1000 || request.Ids.Any(id => id == Guid.Empty))
        return Results.BadRequest(new { message = "Qrup sırası düzgün deyil." });

    var groups = await store.ReorderProductGroupsAsync(request.Ids, ct);
    return Results.Ok(groups);
}

static async Task<IResult> DeleteProductGroup(Guid id, PostgresStore store, CancellationToken ct) =>
    await store.DeleteProductGroupAsync(id, ct)
        ? Results.NoContent()
        : Results.NotFound(new { message = "Qrup tapılmadı." });

static bool TryParseGroup(SaveProductGroupRequest request, out string name, out string printer, out string error)
{
    name = request.Name?.Trim() ?? "";
    printer = (request.Printer?.Trim() ?? "").ToLowerInvariant();
    error = "";

    if (name.Length is < 1 or > 100 || name.Any(char.IsControl))
    {
        error = "Qrup adı 1–100 simvol arasında olmalıdır.";
        return false;
    }

    if (printer is not ("" or "kitchen" or "bar"))
    {
        error = "Qrup printeri düzgün deyil.";
        return false;
    }

    return true;
}

static bool TryParseProduct(Guid id, SaveProductRequest request, out ProductDto? product, out string error)
{
    product = null;
    error = "";

    var name = request.Name?.Trim();
    var category = request.Category?.Trim();
    if (name is not { Length: > 0 and <= 140 } || category is not { Length: > 0 and <= 100 } ||
        name.Any(char.IsControl) || category.Any(char.IsControl) || !IsMoney(request.Price))
    {
        error = "Məhsulun adı, kateqoriyası və qiyməti düzgün olmalıdır.";
        return false;
    }

    var artikul = request.Artikul?.Trim() ?? "";
    if (artikul.Length > 80 || artikul.Any(char.IsControl))
    {
        error = "Artikul maksimum 80 simvol ola bilər.";
        return false;
    }

    var rawType = request.ProductType?.Trim();
    if (!string.IsNullOrEmpty(rawType) &&
        !ProductTypes.All.Contains(rawType, StringComparer.Ordinal) &&
        !string.Equals(rawType, ProductTypes.LegacyProduction, StringComparison.Ordinal) &&
        !string.Equals(rawType, ProductTypes.LegacySemiFinished, StringComparison.Ordinal))
    {
        error = "Məhsul növü «Hazır məhsul», «İstehsal» və ya «Xammal» olmalıdır.";
        return false;
    }
    var productType = ProductTypes.Normalize(rawType);

    var unit = request.Unit?.Trim() ?? "";
    if (unit.Length > 40 || unit.Any(char.IsControl))
    {
        error = "Ölçü vahidi maksimum 40 simvol ola bilər.";
        return false;
    }

    var warehouse = request.Warehouse?.Trim() ?? "";
    if (warehouse.Length > 80 || warehouse.Any(char.IsControl))
    {
        error = "Anbar adı maksimum 80 simvol ola bilər.";
        return false;
    }

    var printer = string.IsNullOrWhiteSpace(request.Printer) ? "inherit" : request.Printer.Trim().ToLowerInvariant();
    if (printer is not ("inherit" or "kitchen" or "bar" or "none"))
    {
        error = "Çap printeri seçimi düzgün deyil.";
        return false;
    }

    string? photo = null;
    if (request.Photo is not null)
    {
        var trimmedPhoto = request.Photo.Trim();
        if (trimmedPhoto.Length > 0)
        {
            if (trimmedPhoto.Length > 350_000 ||
                !Regex.IsMatch(trimmedPhoto, @"^data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$"))
            {
                error = "Şəkil yalnız JPEG, PNG və ya WebP formatında (maks. 250 KB) ola bilər.";
                return false;
            }
            photo = trimmedPhoto;
        }
        else
        {
            photo = "";
        }
    }

    var recipeList = new List<RecipeIngredientDto>();
    if (request.Recipe is not null)
    {
        if (request.Recipe.Length > 100)
        {
            error = "Tərkib maksimum 100 sətirdən ibarət ola bilər.";
            return false;
        }
        foreach (var item in request.Recipe)
        {
            if (item is null) continue;
            var itemName = item.Name?.Trim() ?? "";
            if (itemName.Length == 0) continue;
            if (itemName.Length > 100 || itemName.Any(char.IsControl))
            {
                error = "Tərkib məhsulunun adı 1–100 simvol olmalıdır.";
                return false;
            }
            var itemUnit = item.Unit?.Trim() ?? "";
            if (itemUnit.Length > 40 || itemUnit.Any(char.IsControl))
            {
                error = "Tərkib ölçü vahidi düzgün deyil.";
                return false;
            }
            var brutto = NormalizeRecipeQty(item.Brutto);
            var netto = NormalizeRecipeQty(item.Netto);
            if (brutto is null || netto is null)
            {
                error = "Tərkibdə brutto/netto rəqəmi düzgün deyil.";
                return false;
            }
            recipeList.Add(new RecipeIngredientDto(itemName, itemUnit, brutto, netto));
        }
    }

    product = new ProductDto(
        Id: id,
        Name: name,
        Category: category,
        Price: request.Price,
        SendToKitchen: request.SendToKitchen,
        Active: request.Active,
        Serial: 0,
        Artikul: artikul,
        ProductType: productType,
        Unit: unit,
        Warehouse: warehouse,
        Printer: printer,
        Photo: photo,
        HasPhoto: !string.IsNullOrEmpty(photo),
        Recipe: recipeList.ToArray());
    return true;
}

static string? NormalizeRecipeQty(string? raw)
{
    var trimmed = raw?.Trim() ?? "";
    if (trimmed.Length == 0) return "";
    if (!Regex.IsMatch(trimmed, @"^\d+(?:[.,]\d{1,4})?$")) return null;
    return trimmed.Replace('.', ',');
}

static async Task<IResult> GetSales(DateTimeOffset? from, DateTimeOffset? to, int? limit, int? offset,
    PostgresStore store, CancellationToken ct)
{
    var take = limit ?? 500;
    var skip = offset ?? 0;
    if (take is < 1 or > 1000 || skip is < 0 or > 1_000_000 || (from.HasValue && to.HasValue && from > to))
        return Results.BadRequest(new { message = "Satış süzgəci və ya səhifələmə parametrləri düzgün deyil." });

    var sales = await store.GetSalesAsync(from?.ToUniversalTime(), to?.ToUniversalTime(), take, skip, ct);
    return Results.Ok(sales);
}

static async Task<IResult> SaveSale(SaleDto sale, PostgresStore store, CancellationToken ct)
{
    var waiterName = sale.WaiterName?.Trim();
    if (sale.Id == Guid.Empty || sale.TableId < 1 || sale.ClosedAt == default || !IsMoney(sale.Total) ||
        sale.PaymentMethod is not ("cash" or "card") || sale.Lines is not { Length: > 0 and <= 500 } ||
        (sale.WaiterId.HasValue && sale.WaiterId.Value == Guid.Empty) ||
        (waiterName is not null && (waiterName.Length > 100 || waiterName.Any(char.IsControl))) ||
        sale.Lines.Any(line => line is null || line.ProductId == Guid.Empty ||
            line.Name is not { Length: > 0 and <= 140 } || line.Name.Any(char.IsControl) ||
            line.Quantity is < 1 or > 10000 || !IsMoney(line.UnitPrice)) ||
        sale.Lines.Sum(line => line.Quantity * line.UnitPrice) != sale.Total)
    {
        return Results.BadRequest(new { message = "Satışın məlumatı və ya yekun məbləği düzgün deyil." });
    }

    sale = sale with
    {
        ClosedAt = sale.ClosedAt.ToUniversalTime(),
        WaiterName = string.IsNullOrEmpty(waiterName) ? null : waiterName
    };
    return await store.AddSaleAsync(sale, ct) switch
    {
        SaleWriteResult.Added => Results.Created("/api/sales", new { sale.Id, duplicate = false }),
        SaleWriteResult.Duplicate => Results.Ok(new { sale.Id, duplicate = true }),
        _ => Results.Conflict(new { message = "Bu əməliyyat ID-si başqa satış məlumatı ilə qeyd olunub." })
    };
}

static async Task<IResult> GetCancellations(DateTimeOffset? from, DateTimeOffset? to, int? limit, int? offset,
    PostgresStore store, CancellationToken ct)
{
    var take = limit ?? 500;
    var skip = offset ?? 0;
    if (take is < 1 or > 1000 || skip is < 0 or > 1_000_000 || (from.HasValue && to.HasValue && from > to))
        return Results.BadRequest(new { message = "Ləğv tarixçəsi süzgəci və ya səhifələmə parametrləri düzgün deyil." });

    var audits = await store.GetCancellationsAsync(from?.ToUniversalTime(), to?.ToUniversalTime(), take, skip, ct);
    return Results.Ok(audits);
}

static async Task<IResult> SaveCancellation(CancellationAuditDto audit, PostgresStore store, CancellationToken ct)
{
    var tableName = audit.TableName?.Trim();
    var reason = audit.Reason?.Trim();
    var actorName = audit.ActorName?.Trim();
    var approverName = string.IsNullOrWhiteSpace(audit.ApproverName) ? null : audit.ApproverName.Trim();
    if (audit.Id == Guid.Empty || audit.Kind is not ("item" or "order") || audit.TableId < 1 ||
        tableName is not { Length: > 0 and <= 80 } || tableName.Any(char.IsControl) ||
        audit.CancelledAt == default ||
        reason is not { Length: >= 2 and <= 200 } || reason.Any(char.IsControl) ||
        audit.ActorUserId == Guid.Empty || actorName is not { Length: > 0 and <= 100 } || actorName.Any(char.IsControl) ||
        (audit.ApproverUserId.HasValue && (audit.ApproverUserId.Value == Guid.Empty || approverName is null)) ||
        (!audit.ApproverUserId.HasValue && approverName is not null) ||
        (approverName is not null && (approverName.Length > 100 || approverName.Any(char.IsControl))) ||
        !IsMoney(audit.TotalAmount) || audit.Items is not { Length: > 0 and <= 500 } ||
        audit.Items.Any(item => item is null || item.ProductId == Guid.Empty ||
            item.Name is not { Length: > 0 and <= 140 } || item.Name.Any(char.IsControl) ||
            item.Quantity is < 1 or > 10000 || item.SentQuantity < 0 || item.SentQuantity > item.Quantity ||
            !IsMoney(item.UnitPrice)) ||
        audit.Items.Sum(item => item.Quantity * item.UnitPrice) != audit.TotalAmount)
    {
        return Results.BadRequest(new { message = "Ləğv audit qeydi düzgün deyil." });
    }

    audit = audit with
    {
        TableName = tableName,
        Reason = reason,
        ActorName = actorName,
        ApproverName = approverName,
        CancelledAt = audit.CancelledAt.ToUniversalTime()
    };

    return await store.AddCancellationAsync(audit, ct) switch
    {
        SaleWriteResult.Added => Results.Created("/api/cancellations", new { audit.Id, duplicate = false }),
        SaleWriteResult.Duplicate => Results.Ok(new { audit.Id, duplicate = true }),
        _ => Results.Conflict(new { message = "Bu ləğv əməliyyat ID-si başqa məlumatla qeyd olunub." })
    };
}

static async Task<IResult> CreateRole(SaveRoleRequest request, PostgresStore store, CancellationToken ct)
{
    if (AsRole(Guid.NewGuid(), request) is not { } role)
        return Results.BadRequest(new { message = "Rolun adı və icazə açarları düzgün olmalıdır." });

    var saved = await store.SaveRoleAsync(role, create: true, ct);
    return Results.Created($"/api/roles/{role.Id}", saved);
}

static async Task<IResult> UpdateRole(Guid id, SaveRoleRequest request, PostgresStore store, CancellationToken ct)
{
    if (AsRole(id, request) is not { } role)
        return Results.BadRequest(new { message = "Rolun adı və icazə açarları düzgün olmalıdır." });

    return await store.SaveRoleAsync(role, create: false, ct) is { } saved
        ? Results.Ok(saved)
        : Results.NotFound(new { message = "Hüquq rolu tapılmadı." });
}

static async Task<IResult> DeleteRole(Guid id, PostgresStore store, CancellationToken ct)
{
    return await store.DeleteRoleAsync(id, ct)
        ? Results.NoContent()
        : Results.NotFound(new { message = "Hüquq rolu tapılmadı." });
}

static RoleDto? AsRole(Guid id, SaveRoleRequest request)
{
    var name = request.Name?.Trim();
    if (name is not { Length: > 0 and <= 80 } || name.Any(char.IsControl))
        return null;
    if (PermissionKeys.TryNormalize(request.Permissions) is not { } permissions)
        return null;
    return new RoleDto(id, name, permissions);
}

static async Task<IResult> CreateEmployee(SaveEmployeeRequest request, PostgresStore store, CancellationToken ct)
{
    if (!TryValidateEmployee(request, out var name, out var job, out var department, out var phone))
        return Results.BadRequest(new { message = "İşçinin adı, vəzifəsi və əlaqə məlumatları düzgün olmalıdır." });

    var saved = await store.SaveEmployeeAsync(Guid.NewGuid(), name, job, department, phone, request.Active, create: true, ct);
    return Results.Created($"/api/employees/{saved!.Id}", saved);
}

static async Task<IResult> UpdateEmployee(Guid id, SaveEmployeeRequest request, PostgresStore store, CancellationToken ct)
{
    if (!TryValidateEmployee(request, out var name, out var job, out var department, out var phone))
        return Results.BadRequest(new { message = "İşçinin adı, vəzifəsi və əlaqə məlumatları düzgün olmalıdır." });

    return await store.SaveEmployeeAsync(id, name, job, department, phone, request.Active, create: false, ct) is { } saved
        ? Results.Ok(saved)
        : Results.NotFound(new { message = "İşçi tapılmadı." });
}

static async Task<IResult> DeleteEmployee(Guid id, PostgresStore store, CancellationToken ct)
{
    return await store.DeleteEmployeeAsync(id, ct)
        ? Results.NoContent()
        : Results.NotFound(new { message = "İşçi tapılmadı." });
}

static bool TryValidateEmployee(
    SaveEmployeeRequest request, out string name, out string job, out string department, out string phone)
{
    name = request.Name?.Trim() ?? "";
    job = request.Job?.Trim() ?? "";
    department = request.Department?.Trim() ?? "";
    phone = request.Phone?.Trim() ?? "";
    return name is { Length: > 0 and <= 100 } && !name.Any(char.IsControl) &&
           job is { Length: > 0 and <= 80 } && !job.Any(char.IsControl) &&
           department.Length <= 80 && !department.Any(char.IsControl) &&
           phone.Length <= 40 && !phone.Any(char.IsControl);
}

static async Task<IResult> CreateUser(SaveUserRequest request, PostgresStore store, CancellationToken ct)
{
    if (!TryValidateUser(request, out var login, out var password, out var pin, out var error))
        return Results.BadRequest(new { message = error });

    var saved = await store.SaveUserAsync(Guid.NewGuid(), request.EmployeeId, request.RoleId,
        request.AccessMode, login, password, pin, request.Active, create: true, ct);
    return Results.Created($"/api/users/{saved!.Id}", saved);
}

static async Task<IResult> UpdateUser(Guid id, SaveUserRequest request, PostgresStore store, CancellationToken ct)
{
    if (!TryValidateUser(request, out var login, out var password, out var pin, out var error))
        return Results.BadRequest(new { message = error });

    return await store.SaveUserAsync(id, request.EmployeeId, request.RoleId,
        request.AccessMode, login, password, pin, request.Active, create: false, ct) is { } saved
        ? Results.Ok(saved)
        : Results.NotFound(new { message = "İstifadəçi tapılmadı." });
}

static async Task<IResult> DeleteUser(Guid id, PostgresStore store, CancellationToken ct)
{
    return await store.DeleteUserAsync(id, ct)
        ? Results.NoContent()
        : Results.NotFound(new { message = "İstifadəçi tapılmadı." });
}

static bool TryValidateUser(
    SaveUserRequest request, out string? login, out string? password, out string? pin, out string error)
{
    login = null;
    password = null;
    pin = null;
    error = "";

    if (request.EmployeeId == Guid.Empty || request.RoleId == Guid.Empty)
    {
        error = "İşçi və hüquq rolu seçilməlidir.";
        return false;
    }

    if (!AccessModes.IsValid(request.AccessMode))
    {
        error = "Giriş növü düzgün deyil.";
        return false;
    }

    if (AccessModes.AllowsBackOffice(request.AccessMode))
    {
        var candidateLogin = request.Login?.Trim();
        if (!IsValidLogin(candidateLogin))
        {
            error = "Giriş adı 2–60 simvol arasında və boşluqsuz olmalıdır.";
            return false;
        }
        login = candidateLogin;

        if (!string.IsNullOrEmpty(request.Password))
        {
            if (!IsValidPassword(request.Password))
            {
                error = "Parol 8–128 simvol arasında olmalıdır.";
                return false;
            }
            password = request.Password;
        }
    }

    if (AccessModes.AllowsPos(request.AccessMode) && !string.IsNullOrEmpty(request.Pin))
    {
        if (!IsValidPin(request.Pin))
        {
            error = "PIN kod 4–8 rəqəmdən ibarət olmalıdır.";
            return false;
        }
        pin = request.Pin;
    }

    return true;
}

static bool IsValidLogin(string? login) =>
    login is { Length: >= 2 and <= 60 } && !login.Any(char.IsControl) && !login.Any(char.IsWhiteSpace);

static bool IsValidPassword(string? password) =>
    password is { Length: >= 8 and <= 128 } && !password.Any(char.IsControl);

static bool IsValidPin(string? pin) =>
    pin is { Length: >= 4 and <= 8 } && pin.All(ch => ch is >= '0' and <= '9');

static bool IsMoney(decimal amount) => amount is >= 0 and <= 999_999_999.99m && decimal.Round(amount, 2) == amount;
