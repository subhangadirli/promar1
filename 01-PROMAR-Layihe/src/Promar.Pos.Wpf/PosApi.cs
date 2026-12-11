using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using Promar.Contracts;

namespace Promar.Pos.Wpf;

internal sealed class PosApi
{
    private readonly HttpClient _client = new(new HttpClientHandler { AllowAutoRedirect = false })
    {
        Timeout = TimeSpan.FromSeconds(12)
    };
    private readonly Uri? _address;
    private string? _accessKey = Environment.GetEnvironmentVariable("PROMAR_POS_KEY");

    public PosApi()
    {
        var address = Environment.GetEnvironmentVariable("PROMAR_POS_URL") ?? "http://127.0.0.1:5179";
        if (Uri.TryCreate(address, UriKind.Absolute, out var uri) && uri.IsLoopback &&
            (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
            _address = uri;
    }

    public void SetAccessKey(string value) => _accessKey = value;

    public async Task<Product[]> CatalogAsync() =>
        (await SendAsync<ProductDto[]>(HttpMethod.Get, "/api/catalog")).Select(dto => new Product(dto)).ToArray();
    public Task<Table[]> TablesAsync() => SendAsync<Table[]>(HttpMethod.Get, "/api/tables");
    public Task<Order> OrderAsync(int id) => SendAsync<Order>(HttpMethod.Get, $"/api/orders/{id}");
    public Task<Order> ChangeAsync(int id, Guid productId, int delta) =>
        SendAsync<Order>(HttpMethod.Post, $"/api/orders/{id}/items", new { productId, delta });
    public Task<PrintJob> KitchenAsync(int id) => SendAsync<PrintJob>(HttpMethod.Post, $"/api/orders/{id}/kitchen");
    public Task<PrintJob> BillAsync(int id) => SendAsync<PrintJob>(HttpMethod.Post, $"/api/orders/{id}/bill");
    public Task<PrintQueueItem[]> PrintJobsAsync() => SendAsync<PrintQueueItem[]>(HttpMethod.Get, "/api/print-jobs");
    public Task<object> RetryPrintAsync(Guid id) => SendAsync<object>(HttpMethod.Post, $"/api/print-jobs/{id}/retry");
    public Task<object> ReprintUncertainAsync(Guid id) => SendAsync<object>(HttpMethod.Post, $"/api/print-jobs/{id}/reprint", new { confirmed = true });
    public Task<object> ResolvePrintAsync(Guid id) => SendAsync<object>(HttpMethod.Post, $"/api/print-jobs/{id}/resolve");
    public Task<SaleDto> CheckoutAsync(int id, string paymentMethod, Guid operationId) =>
        SendAsync<SaleDto>(HttpMethod.Post, $"/api/orders/{id}/checkout", new { paymentMethod, operationId });
    public Task<SyncResult> SyncAsync() => SendAsync<SyncResult>(HttpMethod.Post, "/api/sync");

    private async Task<T> SendAsync<T>(HttpMethod method, string path, object? body = null)
    {
        if (_address is null)
            throw new InvalidOperationException("PROMAR_POS_URL yerli servis ünvanı olmalıdır.");

        using var request = new HttpRequestMessage(method, new Uri(_address, path));
        if (body is not null)
            request.Content = JsonContent.Create(body);
        if (!string.IsNullOrWhiteSpace(_accessKey) && !_accessKey.Contains('\r') && !_accessKey.Contains('\n'))
            request.Headers.Add("X-Promar-Key", _accessKey);
        using var response = await _client.SendAsync(request);
        if (!response.IsSuccessStatusCode)
            throw new PosResponseException(response.StatusCode);
        return await response.Content.ReadFromJsonAsync<T>()
            ?? throw new InvalidDataException("Servisdən boş cavab gəldi.");
    }
}

internal sealed class PosResponseException(HttpStatusCode status)
    : Exception(status switch
    {
        HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden => "Servis açarı tələb olunur. Zal menyusunda açarı daxil edin.",
        HttpStatusCode.Conflict => "Əməliyyat cari sifarişə uyğun gəlmir. Sifarişi yeniləyin.",
        HttpStatusCode.BadRequest => "Servis əməliyyatı qəbul etmədi. Məlumatları yoxlayın.",
        HttpStatusCode.NotFound => "Qeyd servisdə tapılmadı.",
        _ => $"Servis xətası ({(int)status})."
    })
{
    public bool Rejected => (int)status is >= 400 and < 500;
    public bool TerminalRejection => status is HttpStatusCode.BadRequest or HttpStatusCode.NotFound or HttpStatusCode.Conflict;
}

internal sealed record Product(ProductDto Contract)
{
    public Guid Id => Contract.Id;
    public string Name => Contract.Name;
    public string Category => Contract.Category;
    public decimal Price => Contract.Price;
    public bool SendToKitchen => Contract.SendToKitchen;
    public bool Active => Contract.Active;
    public string PriceText => PosAmount.Format(Contract.Price);
}

internal sealed record Table(int Id, string Name, decimal Total, int LineCount = 0)
{
    public bool HasOrder => LineCount > 0 || Total > 0;
    public string StateText => HasOrder ? "Açıq" : "Boş";
    public string TotalText => HasOrder ? PosAmount.Format(Total) : "";
}

internal sealed record Order(int TableId, OrderLine[] Lines, decimal Total);
internal sealed record OrderLine(Guid ProductId, string Name, int Quantity, int SentQuantity, decimal UnitPrice)
{
    public string UnitPriceText => PosAmount.Format(UnitPrice, false);
    public string AmountText => PosAmount.Format(UnitPrice * Quantity, false);
    public string DestinationText => SentQuantity > 0 ? $"Göndərilib: {SentQuantity} / {Quantity}" : "";
}

internal sealed record PrintJob(Guid? JobId, string Status);
internal sealed record PrintQueueItem(Guid Id, string Kind, int TableId, DateTimeOffset CreatedAt, string Status, int Attempts)
{
    public string KindText => Kind == "kitchen" ? "Mətbəx" : "Hesab";
    public string HeaderText => $"{KindText} · Masa {TableId}";
    public string StatusText => Status switch
    {
        "queued" => "Növbədə",
        "printing" => "Çap olunur",
        "sent" => "Göndərildi",
        "failed" => "Uğursuz",
        "uncertain" => "Qeyri-müəyyən",
        "unconfigured" => "Printer yoxdur",
        "resolved" => "Bağlanıb",
        _ => Status
    };
    public string MetaText => $"{CreatedAt.ToLocalTime():HH:mm} · {StatusText} · cəhd {Attempts}";
    public bool CanRetry => Status == "failed";
    public bool CanReprint => Status == "uncertain";
    public bool CanResolve => Status is "uncertain" or "failed" or "unconfigured";
}
internal sealed record SyncResult(string Status);

internal static class PosAmount
{
    private static readonly System.Globalization.NumberFormatInfo DisplayFormat = new()
    {
        NumberDecimalSeparator = ",",
        NumberGroupSeparator = "\u00a0"
    };

    public static string Format(decimal value, bool currency = true) =>
        value.ToString("N2", DisplayFormat) + (currency ? " AZN" : "");
}
