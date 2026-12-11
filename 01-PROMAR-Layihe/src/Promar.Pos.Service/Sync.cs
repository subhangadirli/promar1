using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Data.Sqlite;
using Promar.Contracts;

namespace Promar.Pos.Service;

internal sealed class SyncCoordinator(PosStore store, PosOptions options, IHttpClientFactory clients, ILogger<SyncCoordinator> logger)
{
    private readonly SemaphoreSlim _gate = new(1, 1);

    public async Task<SyncResultDto> RefreshAsync(CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(options.CloudUrl))
            return new SyncResultDto("notConfigured", store.ReadCatalog().Count, 0, store.CountSyncIssues(), store.CountStaff(), 0);
        if (!Uri.TryCreate(options.CloudUrl.TrimEnd('/') + "/", UriKind.Absolute, out var origin) ||
            (origin.Scheme != Uri.UriSchemeHttps && !(origin.Scheme == Uri.UriSchemeHttp && origin.IsLoopback)) ||
            !string.IsNullOrEmpty(origin.UserInfo) || !string.IsNullOrEmpty(origin.Query) || !string.IsNullOrEmpty(origin.Fragment))
            return new SyncResultDto("invalidCloudUrl", store.ReadCatalog().Count, 0, store.CountSyncIssues(), store.CountStaff(), 0);

        await _gate.WaitAsync(cancellationToken);
        try
        {
            using var client = clients.CreateClient("promar-cloud");
            client.BaseAddress = origin;
            if (!string.IsNullOrWhiteSpace(options.CloudKey))
                client.DefaultRequestHeaders.Add("X-Promar-Key", options.CloudKey);

            var products = store.ReadCatalog().Count;
            var catalogReady = false;
            try
            {
                var received = await client.GetFromJsonAsync<ProductDto[]>("api/catalog", cancellationToken)
                    ?? throw new JsonException("Empty catalog response.");
                store.ReplaceCatalog(received);
                products = received.Length;
                catalogReady = true;
            }
            catch (Exception error) when (IsSyncError(error, cancellationToken))
            {
                logger.LogWarning("POS kataloqu yenilənmədi ({ErrorType}).", error.GetType().Name);
            }

            var staff = store.CountStaff();
            var staffReady = false;
            try
            {
                using var staffResponse = await client.GetAsync("api/pos/staff", cancellationToken);
                if (staffResponse.StatusCode == HttpStatusCode.NotFound)
                {
                    staffReady = true;
                }
                else
                {
                    staffResponse.EnsureSuccessStatusCode();
                    var snapshot = await staffResponse.Content.ReadFromJsonAsync<PosStaffSnapshotDto>(cancellationToken: cancellationToken)
                        ?? throw new JsonException("Empty staff response.");
                    store.ReplaceStaff(snapshot);
                    staff = snapshot.Users.Length;
                    staffReady = true;
                }
            }
            catch (Exception error) when (IsSyncError(error, cancellationToken))
            {
                logger.LogWarning("POS personal məlumatı yenilənmədi ({ErrorType}).", error.GetType().Name);
            }

            var salesForwarded = 0;
            var salesReady = true;
            try
            {
                foreach (var sale in store.PendingSales())
                {
                    using var response = await client.PostAsJsonAsync("api/sales", sale, cancellationToken);
                    if (response.IsSuccessStatusCode)
                    {
                        store.MarkSaleSynced(sale.Id);
                        salesForwarded++;
                        continue;
                    }

                    if (IsPermanentRejection(response.StatusCode))
                    {
                        var reason = await ReadErrorDetailAsync(response, cancellationToken);
                        store.MarkSaleSyncIssue(sale.Id, (int)response.StatusCode, reason);
                        salesReady = false;
                        logger.LogWarning("POS satışı ({SaleId}) server tərəfindən rədd edildi ({StatusCode}) və operator növbəsinə keçirildi.",
                            sale.Id, (int)response.StatusCode);
                        continue;
                    }

                    response.EnsureSuccessStatusCode();
                }
            }
            catch (Exception error) when (IsSyncError(error, cancellationToken))
            {
                salesReady = false;
                logger.LogWarning("POS satış növbəsi göndərilmədi ({ErrorType}).", error.GetType().Name);
            }

            var cancellationsForwarded = 0;
            var cancellationsReady = true;
            try
            {
                foreach (var audit in store.PendingCancellations())
                {
                    using var response = await client.PostAsJsonAsync("api/cancellations", audit, cancellationToken);
                    if (response.IsSuccessStatusCode)
                    {
                        store.MarkCancellationSynced(audit.Id);
                        cancellationsForwarded++;
                        continue;
                    }

                    if (response.StatusCode == HttpStatusCode.NotFound)
                    {
                        cancellationsReady = false;
                        break;
                    }

                    if (IsPermanentRejection(response.StatusCode))
                    {
                        var reason = await ReadErrorDetailAsync(response, cancellationToken);
                        store.MarkCancellationSyncIssue(audit.Id, (int)response.StatusCode, reason);
                        cancellationsReady = false;
                        logger.LogWarning("POS ləğv auditi ({AuditId}) server tərəfindən rədd edildi ({StatusCode}).",
                            audit.Id, (int)response.StatusCode);
                        continue;
                    }

                    response.EnsureSuccessStatusCode();
                }
            }
            catch (Exception error) when (IsSyncError(error, cancellationToken))
            {
                cancellationsReady = false;
                logger.LogWarning("POS ləğv auditi növbəsi göndərilmədi ({ErrorType}).", error.GetType().Name);
            }

            var syncIssues = store.CountSyncIssues();
            var status = catalogReady && staffReady && salesReady && cancellationsReady && syncIssues == 0 ? "synced" : "pending";
            return new SyncResultDto(status, products, salesForwarded, syncIssues, staff, cancellationsForwarded);
        }
        finally
        {
            _gate.Release();
        }
    }

    private static bool IsPermanentRejection(HttpStatusCode statusCode) =>
        statusCode is HttpStatusCode.BadRequest or HttpStatusCode.Conflict or HttpStatusCode.UnprocessableEntity;

    private static async Task<string> ReadErrorDetailAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        try
        {
            var body = await response.Content.ReadAsStringAsync(cancellationToken);
            if (!string.IsNullOrWhiteSpace(body))
            {
                try
                {
                    using var doc = JsonDocument.Parse(body);
                    if (doc.RootElement.ValueKind == JsonValueKind.Object)
                    {
                        foreach (var prop in new[] { "message", "detail", "title" })
                        {
                            if (doc.RootElement.TryGetProperty(prop, out var value) && value.ValueKind == JsonValueKind.String)
                            {
                                var text = SanitizeError(value.GetString());
                                if (!string.IsNullOrEmpty(text))
                                    return text;
                            }
                        }
                    }
                }
                catch (JsonException)
                {
                    // Fall back to raw text snippet below.
                }

                var raw = SanitizeError(body);
                if (!string.IsNullOrEmpty(raw))
                    return raw;
            }
        }
        catch (Exception error) when (error is HttpRequestException or IOException ||
            (error is OperationCanceledException && !cancellationToken.IsCancellationRequested))
        {
            // Ignore body read failures and fall back to status code text.
        }

        return $"HTTP {(int)response.StatusCode}";
    }

    private static string SanitizeError(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return "";
        var clean = new string(text.Trim().Where(ch => !char.IsControl(ch)).ToArray());
        return clean.Length > 300 ? clean[..300] : clean;
    }

    private static bool IsSyncError(Exception error, CancellationToken cancellationToken) =>
        error is HttpRequestException or JsonException or SqliteException or PosException or FormatException ||
        (error is OperationCanceledException && !cancellationToken.IsCancellationRequested);
}

internal sealed class SyncWorker(SyncCoordinator coordinator, PosOptions options, ILogger<SyncWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (string.IsNullOrWhiteSpace(options.CloudUrl))
            return;

        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(Math.Clamp(options.SyncEverySeconds, 5, 3600)));
        do
        {
            try
            {
                await coordinator.RefreshAsync(stoppingToken);
            }
            catch (Exception error) when (error is not OperationCanceledException)
            {
                logger.LogError(error, "POS sinxronizasiyası müvəqqəti dayandı.");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
