using Promar.Contracts;

namespace Promar.Pos.Service;

public sealed class PosOptions
{
    public int Port { get; set; } = 5179;
    public int TableCount { get; set; } = 20;
    public string? DatabasePath { get; set; }
    public string? BackupDirectory { get; set; }
    public int BackupRetentionDays { get; set; } = 14;
    public string? LocalKey { get; set; }
    public string? CloudUrl { get; set; }
    public string? CloudKey { get; set; }
    public int SyncEverySeconds { get; set; } = 30;
    public PrinterOptions KitchenPrinter { get; set; } = new();
    public PrinterOptions BillPrinter { get; set; } = new();

    public string ResolveDatabasePath() => string.IsNullOrWhiteSpace(DatabasePath)
        ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PROMAR", "POS", "pos.sqlite3")
        : Path.GetFullPath(DatabasePath);

    public string ResolveBackupDirectory() => string.IsNullOrWhiteSpace(BackupDirectory)
        ? Path.Combine(Path.GetDirectoryName(ResolveDatabasePath())!, "backups")
        : Path.GetFullPath(BackupDirectory);
}

public sealed class PrinterOptions
{
    public string? IpAddress { get; set; }
    public int Port { get; set; } = 9100;
}

public sealed record TableDto(int Id, string Name, decimal Total, int LineCount = 0, Guid? WaiterId = null, string? WaiterName = null);
public sealed record OrderLineDto(Guid ProductId, string Name, int Quantity, int SentQuantity, decimal UnitPrice);
public sealed record OrderDto(int TableId, IReadOnlyList<OrderLineDto> Lines, decimal Total, Guid? WaiterId = null, string? WaiterName = null);
public sealed record ChangeItemRequest(Guid ProductId, int Delta);
public sealed record CheckoutRequest(string PaymentMethod, Guid OperationId);
public sealed record PrintItemDto(string Name, int Quantity);
public sealed record PrintResultDto(Guid? JobId, IReadOnlyList<PrintItemDto> Items, string Status);
public sealed record PrintJobDto(Guid Id, string Kind, int TableId, DateTimeOffset CreatedAt, string Status, int Attempts);
public sealed record ReprintRequest(bool Confirmed);
public sealed record CancelResultDto(OrderDto Order, CancellationAuditDto Audit, PrintResultDto? KitchenPrint);
public sealed record SaleSyncIssueDto(Guid Id, int TableId, DateTimeOffset ClosedAt, decimal Total, string PaymentMethod, int ErrorCode, string ErrorMessage, DateTimeOffset FailedAt);
public sealed record SyncResultDto(string Status, int Products, int SalesForwarded, int SyncIssues = 0, int Staff = 0, int CancellationsForwarded = 0);
public sealed record BackupResultDto(string FileName, string FullPath, long SizeBytes, string Sha256, DateTimeOffset CreatedAtUtc, int PrunedCount);

internal sealed record PrintWork(Guid Id, string Kind, byte[] Payload, int Attempts);

internal sealed class PosException(int statusCode, string message) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}

internal static class Money
{
    public const decimal MaximumAmount = 999_999_999.99m;

    public static long ToCents(decimal price)
    {
        if (price < 0 || price > MaximumAmount || decimal.Round(price, 2) != price)
            throw new PosException(400, "Qiymət iki onluq mərtəbəli, mənfi olmayan məbləğ olmalıdır.");

        return (long)(price * 100);
    }

    public static decimal FromCents(long cents) => cents / 100m;
}
