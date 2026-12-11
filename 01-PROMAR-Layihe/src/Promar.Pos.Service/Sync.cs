using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Data.Sqlite;

namespace Promar.Pos.Service;

internal sealed class SyncCoordinator(PosStore store, PosOptions options, IHttpClientFactory clients, ILogger<SyncCoordinator> logger)
{
    private readonly SemaphoreSlim _gate = new(1, 1);

    public async Task<SyncResultDto> RefreshAsync(CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(options.CloudUrl))
            return new SyncResultDto("notConfigured", store.ReadCatalog().Count, 0);
        if (!Uri.TryCreate(options.CloudUrl.TrimEnd('/') + "/", UriKind.Absolute, out var origin) ||
            (origin.Scheme != Uri.UriSchemeHttps && !(origin.Scheme == Uri.UriSchemeHttp && origin.IsLoopback)) ||
            !string.IsNullOrEmpty(origin.UserInfo) || !string.IsNullOrEmpty(origin.Query) || !string.IsNullOrEmpty(origin.Fragment))
            return new SyncResultDto("invalidCloudUrl", store.ReadCatalog().Count, 0);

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

            var salesForwarded = 0;
            var salesReady = true;
            try
            {
                foreach (var sale in store.PendingSales())
                {
                    using var response = await client.PostAsJsonAsync("api/sales", sale, cancellationToken);
                    response.EnsureSuccessStatusCode();
                    store.MarkSaleSynced(sale.Id);
                    salesForwarded++;
                }
            }
            catch (Exception error) when (IsSyncError(error, cancellationToken))
            {
                salesReady = false;
                logger.LogWarning("POS satış növbəsi göndərilmədi ({ErrorType}).", error.GetType().Name);
            }

            return new SyncResultDto(catalogReady && salesReady ? "synced" : "pending", products, salesForwarded);
        }
        finally
        {
            _gate.Release();
        }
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
