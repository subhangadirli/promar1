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

static bool IsMoney(decimal amount) => amount is >= 0 and <= 999_999_999.99m && decimal.Round(amount, 2) == amount;
