using Npgsql;
using Promar.Cloud.Api;
using Promar.Contracts;

var builder = WebApplication.CreateBuilder(args);
var database = builder.Configuration.GetConnectionString("Promar");
if (string.IsNullOrWhiteSpace(database))
    throw new InvalidOperationException("Set ConnectionStrings__Promar to a PostgreSQL connection string.");

var adminKey = builder.Configuration["Cloud:AdminKey"];
var posKey = builder.Configuration["Cloud:PosKey"];
if (!builder.Environment.IsDevelopment() &&
    (string.IsNullOrWhiteSpace(adminKey) || adminKey.Length < 32 ||
     string.IsNullOrWhiteSpace(posKey) || posKey.Length < 32 || adminKey == posKey))
{
    throw new InvalidOperationException("Configure distinct Cloud__AdminKey and Cloud__PosKey values of at least 32 characters.");
}

builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 1024 * 1024);
builder.Services.AddProblemDetails();
builder.Services.AddSingleton(_ => NpgsqlDataSource.Create(database));
builder.Services.AddSingleton<PostgresStore>();

var app = builder.Build();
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
    app.UseStaticFiles();
    app.MapFallbackToFile("index.html");
}

var access = new PilotAccess(adminKey, posKey, app.Environment.IsDevelopment());
var api = app.MapGroup("/api");
api.MapGet("/health", () => Results.Ok(new { status = "ok" }));
access.Protect(api.MapGet("/catalog", (PostgresStore store, CancellationToken ct) =>
    store.GetCatalogAsync(ct)), Access.Admin | Access.Pos);
access.Protect(api.MapPost("/products", CreateProduct), Access.Admin);
access.Protect(api.MapPut("/products/{id:guid}", UpdateProduct), Access.Admin);
access.Protect(api.MapGet("/sales", GetSales), Access.Admin);
access.Protect(api.MapPost("/sales", SaveSale), Access.Pos);

access.Protect(api.MapGet("/permissions", () => Results.Ok(PermissionKeys.All)), Access.Admin);
access.Protect(api.MapGet("/roles", (PostgresStore store, CancellationToken ct) => store.GetRolesAsync(ct)), Access.Admin);
access.Protect(api.MapPost("/roles", CreateRole), Access.Admin);
access.Protect(api.MapPut("/roles/{id:guid}", UpdateRole), Access.Admin);
access.Protect(api.MapDelete("/roles/{id:guid}", DeleteRole), Access.Admin);

access.Protect(api.MapGet("/employees", (PostgresStore store, CancellationToken ct) => store.GetEmployeesAsync(ct)), Access.Admin);
access.Protect(api.MapPost("/employees", CreateEmployee), Access.Admin);
access.Protect(api.MapPut("/employees/{id:guid}", UpdateEmployee), Access.Admin);
access.Protect(api.MapDelete("/employees/{id:guid}", DeleteEmployee), Access.Admin);

access.Protect(api.MapGet("/users", (PostgresStore store, CancellationToken ct) => store.GetUsersAsync(ct)), Access.Admin);
access.Protect(api.MapPost("/users", CreateUser), Access.Admin);
access.Protect(api.MapPut("/users/{id:guid}", UpdateUser), Access.Admin);
access.Protect(api.MapDelete("/users/{id:guid}", DeleteUser), Access.Admin);

access.Protect(api.MapGet("/pos/staff", (PostgresStore store, CancellationToken ct) =>
    store.GetPosStaffSnapshotAsync(ct)), Access.Pos);

app.MapFallback("/api/{**path}", () => Results.NotFound());

await app.Services.GetRequiredService<PostgresStore>().InitializeAsync(app.Lifetime.ApplicationStopping);
await app.RunAsync();

static async Task<IResult> CreateProduct(SaveProductRequest request, PostgresStore store, CancellationToken ct)
{
    if (AsProduct(Guid.NewGuid(), request) is not { } product)
        return Results.BadRequest(new { message = "Məhsulun adı, kateqoriyası və qiyməti düzgün olmalıdır." });

    await store.SaveProductAsync(product, create: true, ct);
    return Results.Created("/api/catalog", product);
}

static async Task<IResult> UpdateProduct(Guid id, SaveProductRequest request, PostgresStore store, CancellationToken ct)
{
    if (AsProduct(id, request) is not { } product)
        return Results.BadRequest(new { message = "Məhsulun adı, kateqoriyası və qiyməti düzgün olmalıdır." });

    return await store.SaveProductAsync(product, create: false, ct)
        ? Results.Ok(product)
        : Results.NotFound(new { message = "Məhsul tapılmadı." });
}

static ProductDto? AsProduct(Guid id, SaveProductRequest request)
{
    var name = request.Name?.Trim();
    var category = request.Category?.Trim();
    if (name is not { Length: > 0 and <= 140 } || category is not { Length: > 0 and <= 100 } ||
        name.Any(char.IsControl) || category.Any(char.IsControl) || !IsMoney(request.Price))
    {
        return null;
    }
    return new ProductDto(id, name, category, request.Price, request.SendToKitchen, request.Active);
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
    if (sale.Id == Guid.Empty || sale.TableId < 1 || sale.ClosedAt == default || !IsMoney(sale.Total) ||
        sale.PaymentMethod is not ("cash" or "card") || sale.Lines is not { Length: > 0 and <= 500 } ||
        sale.Lines.Any(line => line is null || line.ProductId == Guid.Empty ||
            line.Name is not { Length: > 0 and <= 140 } || line.Name.Any(char.IsControl) ||
            line.Quantity is < 1 or > 10000 || !IsMoney(line.UnitPrice)) ||
        sale.Lines.Sum(line => line.Quantity * line.UnitPrice) != sale.Total)
    {
        return Results.BadRequest(new { message = "Satışın məlumatı və ya yekun məbləği düzgün deyil." });
    }

    sale = sale with { ClosedAt = sale.ClosedAt.ToUniversalTime() };
    return await store.AddSaleAsync(sale, ct) switch
    {
        SaleWriteResult.Added => Results.Created("/api/sales", new { sale.Id, duplicate = false }),
        SaleWriteResult.Duplicate => Results.Ok(new { sale.Id, duplicate = true }),
        _ => Results.Conflict(new { message = "Bu əməliyyat ID-si başqa satış məlumatı ilə qeyd olunub." })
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
        if (candidateLogin is not { Length: >= 2 and <= 60 } ||
            candidateLogin.Any(char.IsControl) || candidateLogin.Any(char.IsWhiteSpace))
        {
            error = "Giriş adı 2–60 simvol arasında və boşluqsuz olmalıdır.";
            return false;
        }
        login = candidateLogin;

        if (!string.IsNullOrEmpty(request.Password))
        {
            if (request.Password.Length is < 8 or > 128 || request.Password.Any(char.IsControl))
            {
                error = "Parol 8–128 simvol arasında olmalıdır.";
                return false;
            }
            password = request.Password;
        }
    }

    if (AccessModes.AllowsPos(request.AccessMode) && !string.IsNullOrEmpty(request.Pin))
    {
        if (request.Pin.Length is < 4 or > 8 || request.Pin.Any(ch => ch is < '0' or > '9'))
        {
            error = "PIN kod 4–8 rəqəmdən ibarət olmalıdır.";
            return false;
        }
        pin = request.Pin;
    }

    return true;
}

static bool IsMoney(decimal amount) => amount is >= 0 and <= 999_999_999.99m && decimal.Round(amount, 2) == amount;
