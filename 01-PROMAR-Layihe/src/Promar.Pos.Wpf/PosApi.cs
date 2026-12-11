using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using Promar.Contracts;

namespace Promar.Pos.Wpf;

internal sealed class PosApi
{
    private readonly HttpClient _client = new(new HttpClientHandler { AllowAutoRedirect = false })
    {
        Timeout = TimeSpan.FromSeconds(12)
    };
    private readonly Uri? _address;
    private string? _accessKey;
    private string? _sessionToken;

    public PosApi()
    {
        var config = LoadClientConfig();
        _accessKey = FirstNonBlank(Environment.GetEnvironmentVariable("PROMAR_POS_KEY"), config?.LocalKey);
        var address = FirstNonBlank(Environment.GetEnvironmentVariable("PROMAR_POS_URL"), config?.PosUrl) ?? "http://127.0.0.1:5179";
        if (Uri.TryCreate(address, UriKind.Absolute, out var uri) && uri.IsLoopback &&
            (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
            _address = uri;
    }

    private static string? FirstNonBlank(string? first, string? second) =>
        !string.IsNullOrWhiteSpace(first) ? first.Trim() : (!string.IsNullOrWhiteSpace(second) ? second.Trim() : null);

    private static ClientConfigFile? LoadClientConfig()
    {
        string[] candidates =
        [
            Path.Combine(AppContext.BaseDirectory, "client-config.json"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "PROMAR", "POS", "client-config.json")
        ];
        foreach (var path in candidates)
        {
            if (!File.Exists(path))
                continue;
            try
            {
                return JsonSerializer.Deserialize<ClientConfigFile>(File.ReadAllText(path),
                    new JsonSerializerOptions(JsonSerializerDefaults.Web));
            }
            catch
            {
                // Ignore malformed optional config file and fall back to defaults.
            }
        }
        return null;
    }

    private sealed record ClientConfigFile(string? PosUrl, string? LocalKey, string? BackOfficeUrl);

    public void SetAccessKey(string value) => _accessKey = value;
    public void SetSessionToken(string? token) => _sessionToken = string.IsNullOrWhiteSpace(token) ? null : token.Trim();
    public void ClearSessionToken() => _sessionToken = null;

    public Task<PosAuthStatusDto> AuthStatusAsync() => SendAsync<PosAuthStatusDto>(HttpMethod.Get, "/api/auth/status");
    public Task<PosSessionDto> PinLoginAsync(string pin) => SendAsync<PosSessionDto>(HttpMethod.Post, "/api/auth/pin", new PinLoginRequest(pin));
    public Task<PosStaffMemberDto> AuthMeAsync() => SendAsync<PosStaffMemberDto>(HttpMethod.Get, "/api/auth/me");
    public Task LogoutAsync() => SendNoContentAsync(HttpMethod.Post, "/api/auth/logout");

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
    public Task<CancelResult> CancelItemAsync(int tableId, Guid productId, int quantity, string reason, string? managerPin, Guid operationId) =>
        SendAsync<CancelResult>(HttpMethod.Post, $"/api/orders/{tableId}/items/{productId}/cancel",
            new CancelItemRequest(quantity, reason, managerPin, operationId));
    public Task<CancelResult> CancelOrderAsync(int tableId, string reason, string? managerPin, Guid operationId) =>
        SendAsync<CancelResult>(HttpMethod.Post, $"/api/orders/{tableId}/cancel-order",
            new CancelOrderRequest(reason, managerPin, operationId));
    public Task<CancellationAuditDto[]> CancellationsAsync() =>
        SendAsync<CancellationAuditDto[]>(HttpMethod.Get, "/api/cancellations");
    public Task<SyncResult> SyncAsync() => SendAsync<SyncResult>(HttpMethod.Post, "/api/sync");

    private HttpRequestMessage CreateRequest(HttpMethod method, string path, object? body)
    {
        if (_address is null)
            throw new InvalidOperationException("PROMAR_POS_URL yerli servis ünvanı olmalıdır.");

        var request = new HttpRequestMessage(method, new Uri(_address, path));
        if (body is not null)
            request.Content = JsonContent.Create(body);
        if (!string.IsNullOrWhiteSpace(_accessKey) && !_accessKey.Contains('\r') && !_accessKey.Contains('\n'))
            request.Headers.Add("X-Promar-Key", _accessKey);
        if (!string.IsNullOrWhiteSpace(_sessionToken) && !_sessionToken.Contains('\r') && !_sessionToken.Contains('\n'))
            request.Headers.Add("X-Promar-Session", _sessionToken);
        return request;
    }

    private async Task<T> SendAsync<T>(HttpMethod method, string path, object? body = null)
    {
        using var request = CreateRequest(method, path, body);
        using var response = await _client.SendAsync(request);
        if (!response.IsSuccessStatusCode)
            await ThrowForErrorAsync(response);
        return await response.Content.ReadFromJsonAsync<T>()
            ?? throw new InvalidDataException("Servisdən boş cavab gəldi.");
    }

    private async Task SendNoContentAsync(HttpMethod method, string path, object? body = null)
    {
        using var request = CreateRequest(method, path, body);
        using var response = await _client.SendAsync(request);
        if (!response.IsSuccessStatusCode)
            await ThrowForErrorAsync(response);
    }

    private static async Task ThrowForErrorAsync(HttpResponseMessage response)
    {
        string? detail = null;
        try
        {
            var raw = await response.Content.ReadAsStringAsync();
            if (!string.IsNullOrWhiteSpace(raw))
            {
                using var document = JsonDocument.Parse(raw);
                if (document.RootElement.ValueKind == JsonValueKind.Object)
                {
                    if (document.RootElement.TryGetProperty("detail", out var detailProp) && detailProp.ValueKind == JsonValueKind.String)
                        detail = detailProp.GetString()?.Trim();
                    else if (document.RootElement.TryGetProperty("message", out var messageProp) && messageProp.ValueKind == JsonValueKind.String)
                        detail = messageProp.GetString()?.Trim();
                }
            }
        }
        catch (JsonException)
        {
            // Non-JSON error body; fall back to status message.
        }

        throw new PosResponseException(response.StatusCode, detail);
    }
}

internal sealed class PosResponseException(HttpStatusCode status, string? detail = null)
    : Exception(!string.IsNullOrWhiteSpace(detail)
        ? detail.Trim()
        : status switch
        {
            HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden => "Servis açarı tələb olunur. Zal menyusunda açarı daxil edin.",
            HttpStatusCode.TooManyRequests => "Çoxsaylı yanlış PIN cəhdi. Bir qədər sonra yenidən yoxlayın.",
            HttpStatusCode.Conflict => "Əməliyyat cari sifarişə uyğun gəlmir. Sifarişi yeniləyin.",
            HttpStatusCode.BadRequest => "Servis əməliyyatı qəbul etmədi. Məlumatları yoxlayın.",
            HttpStatusCode.NotFound => "Qeyd servisdə tapılmadı.",
            _ => $"Servis xətası ({(int)status})."
        })
{
    public HttpStatusCode StatusCode { get; } = status;
    public bool HasServerDetail { get; } = !string.IsNullOrWhiteSpace(detail);
    public bool Rejected => (int)StatusCode is >= 400 and < 500;
    public bool TerminalRejection => StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.NotFound or HttpStatusCode.Conflict;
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

internal sealed record Table(int Id, string Name, decimal Total, int LineCount = 0, Guid? WaiterId = null, string? WaiterName = null)
{
    public bool HasOrder => LineCount > 0 || Total > 0;
    public string StateText => HasOrder ? "Açıq" : "Boş";
    public string WaiterText => string.IsNullOrWhiteSpace(WaiterName) ? StateText : $"{StateText} · {WaiterName}";
    public string TotalText => HasOrder ? PosAmount.Format(Total) : "";
}

internal sealed record Order(int TableId, OrderLine[] Lines, decimal Total, Guid? WaiterId = null, string? WaiterName = null);
internal sealed record OrderLine(Guid ProductId, string Name, int Quantity, int SentQuantity, decimal UnitPrice)
{
    public string UnitPriceText => PosAmount.Format(UnitPrice, false);
    public string AmountText => PosAmount.Format(UnitPrice * Quantity, false);
    public string DestinationText => SentQuantity > 0 ? $"Göndərilib: {SentQuantity} / {Quantity}" : "";
}

internal sealed record PrintJob(Guid? JobId, string Status);
internal sealed record CancelResult(Order Order, CancellationAuditDto Audit, PrintJob? KitchenPrint);
internal sealed record CancellationListItem(CancellationAuditDto Audit)
{
    public string KindText => Audit.Kind == "order" ? "Sifariş ləğvi" : "Məhsul ləğvi";
    public string HeaderText => $"{Audit.CancelledAt.ToLocalTime():HH:mm} · {Audit.TableName} · {KindText}";
    public string ItemsSummary => Audit.Items.Length == 0
        ? ""
        : string.Join(", ", Audit.Items.Select(item => $"{item.Name} ×{item.Quantity}"));
    public string ApprovalText => string.IsNullOrWhiteSpace(Audit.ApproverName)
        ? "Öz səlahiyyəti"
        : $"Təsdiq: {Audit.ApproverName}";
    public string MetaText => $"{Audit.ActorName} · {ApprovalText} · Səbəb: {Audit.Reason}";
    public string AmountText => PosAmount.Format(Audit.TotalAmount);
}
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
