using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Data.Sqlite;
using Promar.Contracts;

namespace Promar.Pos.Service;

internal sealed class PosStore(PosOptions options) : IDisposable
{
    private const int MaxOrderLines = 500;
    private static readonly TimeSpan PosSessionLifetime = TimeSpan.FromHours(8);
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private readonly string _path = options.ResolveDatabasePath();
    private readonly Lock _backupLock = new();
    private FileStream? _instanceLock;

    public void Initialize()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_path)!);
        _instanceLock = new FileStream(_path + ".lock", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
        using var connection = Open();
        using (var journal = Command(connection, null, "PRAGMA journal_mode=WAL;"))
            journal.ExecuteScalar();

        using var transaction = connection.BeginTransaction(deferred: false);
        using (var schema = Command(connection, transaction, """
            CREATE TABLE IF NOT EXISTS pos_tables (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
                send_to_kitchen INTEGER NOT NULL CHECK (send_to_kitchen IN (0, 1)),
                active INTEGER NOT NULL CHECK (active IN (0, 1))
            );
            CREATE TABLE IF NOT EXISTS order_lines (
                table_id INTEGER NOT NULL REFERENCES pos_tables(id),
                product_id TEXT NOT NULL,
                name TEXT NOT NULL,
                quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 999),
                sent_quantity INTEGER NOT NULL CHECK (sent_quantity BETWEEN 0 AND quantity),
                unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
                send_to_kitchen INTEGER NOT NULL CHECK (send_to_kitchen IN (0, 1)),
                PRIMARY KEY (table_id, product_id)
            );
            CREATE TABLE IF NOT EXISTS sales (
                id TEXT PRIMARY KEY,
                table_id INTEGER NOT NULL REFERENCES pos_tables(id),
                body TEXT NOT NULL,
                cloud_sent_at INTEGER,
                sync_error_code INTEGER,
                sync_error_message TEXT,
                sync_failed_at INTEGER
            );
            CREATE TABLE IF NOT EXISTS cancellations (
                id TEXT PRIMARY KEY,
                table_id INTEGER NOT NULL REFERENCES pos_tables(id),
                cancelled_at INTEGER NOT NULL,
                body TEXT NOT NULL,
                cloud_sent_at INTEGER,
                sync_error_code INTEGER,
                sync_error_message TEXT,
                sync_failed_at INTEGER
            );
            CREATE TABLE IF NOT EXISTS print_jobs (
                id TEXT PRIMARY KEY,
                kind TEXT NOT NULL CHECK (kind IN ('kitchen', 'bill')),
                table_id INTEGER NOT NULL REFERENCES pos_tables(id),
                created_at INTEGER NOT NULL,
                payload BLOB NOT NULL,
                status TEXT NOT NULL CHECK (status IN ('queued', 'printing', 'sent', 'failed', 'uncertain', 'unconfigured', 'resolved')),
                attempts INTEGER NOT NULL DEFAULT 0,
                available_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS pos_roles (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                permissions TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS pos_users (
                user_id TEXT PRIMARY KEY,
                employee_id TEXT NOT NULL,
                employee_name TEXT NOT NULL,
                role_id TEXT NOT NULL REFERENCES pos_roles(id),
                role_name TEXT NOT NULL,
                pin_hash TEXT NOT NULL,
                active INTEGER NOT NULL CHECK (active IN (0, 1))
            );
            CREATE TABLE IF NOT EXISTS pos_sessions (
                token_hash TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES pos_users(user_id) ON DELETE CASCADE,
                created_at INTEGER NOT NULL,
                expires_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS table_orders (
                table_id INTEGER PRIMARY KEY REFERENCES pos_tables(id),
                waiter_id TEXT,
                waiter_name TEXT,
                opened_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS ix_pos_sessions_expires ON pos_sessions(expires_at);
            CREATE INDEX IF NOT EXISTS ix_print_jobs_status ON print_jobs(status, kind, available_at);
            CREATE INDEX IF NOT EXISTS ix_sales_cloud_sent_at ON sales(cloud_sent_at);
            CREATE INDEX IF NOT EXISTS ix_cancellations_sync ON cancellations(cloud_sent_at, sync_failed_at);
            """))
            schema.ExecuteNonQuery();

        EnsurePrintJobsStatusConstraint(connection, transaction);
        EnsureSalesSyncColumns(connection, transaction);
        using (var syncIndex = Command(connection, transaction,
            "CREATE INDEX IF NOT EXISTS ix_sales_sync_pending ON sales(cloud_sent_at, sync_failed_at);"))
            syncIndex.ExecuteNonQuery();

        // The exclusive service lock proves any prior sender has stopped. It may have transmitted bytes.
        using (var recover = Command(connection, transaction, "UPDATE print_jobs SET status = 'uncertain' WHERE status = 'printing';"))
            recover.ExecuteNonQuery();

        for (var id = 1; id <= options.TableCount; id++)
        {
            using var insert = Command(connection, transaction,
                "INSERT OR IGNORE INTO pos_tables (id, name) VALUES ($id, $name);", ("$id", id), ("$name", $"Masa {id}"));
            insert.ExecuteNonQuery();
        }

        transaction.Commit();
    }

    public void Dispose() => _instanceLock?.Dispose();

    public BackupResultDto CreateBackup()
    {
        lock (_backupLock)
        {
            var backupDir = options.ResolveBackupDirectory();
            Directory.CreateDirectory(backupDir);

            var now = DateTimeOffset.UtcNow;
            var fileName = $"pos-backup-{now:yyyyMMdd-HHmmss}-{Guid.NewGuid().ToString("N")[..6]}Z.sqlite3";
            var finalPath = Path.Combine(backupDir, fileName);
            var tempPath = Path.Combine(backupDir, $".{fileName}.tmp");

            try
            {
                using (var source = Open())
                using (var destination = new SqliteConnection(new SqliteConnectionStringBuilder
                {
                    DataSource = tempPath,
                    Mode = SqliteOpenMode.ReadWriteCreate,
                    Pooling = false,
                    DefaultTimeout = 10
                }.ToString()))
                {
                    destination.Open();
                    source.BackupDatabase(destination);
                    using var integrity = Command(destination, null, "PRAGMA integrity_check;");
                    var status = integrity.ExecuteScalar() as string;
                    if (!string.Equals(status, "ok", StringComparison.OrdinalIgnoreCase))
                        throw new PosException(500, $"SQLite backup bütövlük yoxlaması uğursuz oldu: {status ?? "naməlum"}");
                }

                string sha256;
                long sizeBytes;
                using (var stream = File.OpenRead(tempPath))
                {
                    sizeBytes = stream.Length;
                    sha256 = Convert.ToHexString(SHA256.HashData(stream)).ToLowerInvariant();
                }

                File.Move(tempPath, finalPath, overwrite: true);
                File.WriteAllText(finalPath + ".sha256", $"{sha256}  {fileName}\n", Encoding.UTF8);

                var pruned = 0;
                if (options.BackupRetentionDays > 0)
                {
                    var cutoff = now - TimeSpan.FromDays(options.BackupRetentionDays);
                    foreach (var file in Directory.EnumerateFiles(backupDir, "pos-backup-*.sqlite3"))
                    {
                        if (string.Equals(file, finalPath, StringComparison.OrdinalIgnoreCase))
                            continue;
                        var info = new FileInfo(file);
                        if (info.LastWriteTimeUtc < cutoff.UtcDateTime)
                        {
                            info.Delete();
                            var checksumFile = file + ".sha256";
                            if (File.Exists(checksumFile))
                                File.Delete(checksumFile);
                            pruned++;
                        }
                    }
                }

                return new BackupResultDto(fileName, finalPath, sizeBytes, sha256, now, pruned);
            }
            catch
            {
                if (File.Exists(tempPath))
                {
                    try { File.Delete(tempPath); } catch { /* ignore cleanup failure */ }
                }
                throw;
            }
        }
    }

    public IReadOnlyList<ProductDto> ReadCatalog()
    {
        using var connection = Open();
        using var select = Command(connection, null,
            "SELECT id, name, category, price_cents, send_to_kitchen, active FROM products ORDER BY category, name, id;");
        using var reader = select.ExecuteReader();
        var products = new List<ProductDto>();
        while (reader.Read())
        {
            products.Add(new ProductDto(Guid.Parse(reader.GetString(0)), reader.GetString(1), reader.GetString(2),
                Money.FromCents(reader.GetInt64(3)), reader.GetBoolean(4), reader.GetBoolean(5)));
        }

        return products;
    }

    public IReadOnlyList<TableDto> ReadTables()
    {
        using var connection = Open();
        using var select = Command(connection, null, """
            SELECT t.id, t.name, COALESCE(SUM(l.quantity * l.unit_price_cents), 0), COUNT(l.product_id),
                   o.waiter_id, o.waiter_name
            FROM pos_tables t
            LEFT JOIN order_lines l ON l.table_id = t.id
            LEFT JOIN table_orders o ON o.table_id = t.id
            GROUP BY t.id, t.name, o.waiter_id, o.waiter_name
            ORDER BY t.id;
            """);
        using var reader = select.ExecuteReader();
        var tables = new List<TableDto>();
        while (reader.Read())
        {
            var waiterId = reader.IsDBNull(4) ? (Guid?)null : Guid.Parse(reader.GetString(4));
            var waiterName = reader.IsDBNull(5) ? null : reader.GetString(5);
            tables.Add(new TableDto(reader.GetInt32(0), reader.GetString(1), Money.FromCents(reader.GetInt64(2)),
                reader.GetInt32(3), waiterId, waiterName));
        }

        return tables;
    }

    public OrderDto ReadOrder(int tableId)
    {
        using var connection = Open();
        RequireTable(connection, null, tableId);
        return ViewOrder(connection, null, tableId);
    }

    public OrderDto ChangeItem(int tableId, ChangeItemRequest request, PosStaffMemberDto? actor = null)
    {
        if (request.ProductId == Guid.Empty || request.Delta is 0 or < -999 or > 999)
            throw new PosException(400, "Məhsul və say dəyişikliyi düzgün göstərilməlidir.");

        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        RequireTable(connection, transaction, tableId);
        var id = request.ProductId.ToString();
        var line = ReadLine(connection, transaction, tableId, id);
        if (line is null)
        {
            if (request.Delta < 0)
                throw new PosException(404, "Məhsul sifarişdə yoxdur.");

            InsertLine(connection, transaction, tableId, id, request.Delta);
        }
        else
        {
            if (request.Delta > 0)
                RequireActiveProduct(connection, transaction, id);

            var quantity = line.Quantity + request.Delta;
            if (quantity < 0 || quantity > 999)
                throw new PosException(409, "Məhsulun sayı 0–999 aralığında olmalıdır.");
            if (quantity < line.SentQuantity)
                throw new PosException(409, "Mətbəxə göndərilmiş miqdar üçün ayrıca ləğv əməliyyatı tələb olunur.");

            using var update = quantity == 0
                ? Command(connection, transaction, "DELETE FROM order_lines WHERE table_id = $table AND product_id = $id;", ("$table", tableId), ("$id", id))
                : Command(connection, transaction, "UPDATE order_lines SET quantity = $qty WHERE table_id = $table AND product_id = $id;",
                    ("$qty", quantity), ("$table", tableId), ("$id", id));
            update.ExecuteNonQuery();
        }

        if (request.Delta > 0)
            EnsureTableOrderAttribution(connection, transaction, tableId, actor);

        var order = ViewOrder(connection, transaction, tableId);
        if (order.Lines.Count == 0)
        {
            ClearTableOrderAttribution(connection, transaction, tableId);
            order = order with { WaiterId = null, WaiterName = null };
        }
        else if (request.Delta > 0)
        {
            RequirePostableOrder(order);
        }
        transaction.Commit();
        return order;
    }

    public PrintResultDto QueueKitchen(int tableId, bool printerConfigured, PosStaffMemberDto? actor = null)
    {
        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        var tableName = RequireTable(connection, transaction, tableId);
        var lines = ReadLines(connection, transaction, tableId);
        var additions = lines.Where(line => line.SendToKitchen && line.Quantity > line.SentQuantity)
            .Select(line => (Item: new PrintItemDto(line.Name, line.Quantity - line.SentQuantity), Increment: line.SentQuantity > 0)).ToArray();
        if (additions.Length == 0)
            return new PrintResultDto(null, [], "noChanges");

        var (_, waiterName) = ReadTableAttribution(connection, transaction, tableId);
        var id = Guid.NewGuid();
        var isAdditional = lines.Any(line => line.SentQuantity > 0);
        InsertPrint(connection, transaction, id, "kitchen", tableId,
            EscPosReceipt.Kitchen(id, tableName, additions, isAdditional, waiterName ?? actor?.EmployeeName),
            printerConfigured ? "queued" : "unconfigured");

        using (var update = Command(connection, transaction, """
            UPDATE order_lines SET sent_quantity = quantity
            WHERE table_id = $table AND send_to_kitchen = 1 AND quantity > sent_quantity;
            """, ("$table", tableId)))
            update.ExecuteNonQuery();

        transaction.Commit();
        return new PrintResultDto(id, additions.Select(addition => addition.Item).ToArray(), printerConfigured ? "queued" : "printerUnavailable");
    }

    public PrintResultDto QueueBill(int tableId, bool printerConfigured, PosStaffMemberDto? actor = null)
    {
        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        var tableName = RequireTable(connection, transaction, tableId);
        var order = ViewOrder(connection, transaction, tableId);
        if (order.Lines.Count == 0)
            throw new PosException(409, "Boş sifariş üçün hesab çap edilə bilməz.");

        var id = Guid.NewGuid();
        InsertPrint(connection, transaction, id, "bill", tableId,
            EscPosReceipt.Bill(id, tableName, order, order.WaiterName ?? actor?.EmployeeName),
            printerConfigured ? "queued" : "unconfigured");
        transaction.Commit();

        var items = order.Lines.Select(line => new PrintItemDto(line.Name, line.Quantity)).ToArray();
        return new PrintResultDto(id, items, printerConfigured ? "queued" : "printerUnavailable");
    }

    public SaleDto Checkout(int tableId, CheckoutRequest request, PosStaffMemberDto? actor = null)
    {
        if (request.OperationId == Guid.Empty || request.PaymentMethod is not ("cash" or "card"))
            throw new PosException(400, "Əməliyyat ID-si və nağd və ya kart ödənişi tələb olunur.");

        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        RequireTable(connection, transaction, tableId);
        var operation = request.OperationId.ToString();
        using (var lookup = Command(connection, transaction, "SELECT body FROM sales WHERE id = $id;", ("$id", operation)))
        {
            if (lookup.ExecuteScalar() is string existing)
            {
                var priorSale = JsonSerializer.Deserialize<SaleDto>(existing, JsonOptions)!;
                if (priorSale.TableId != tableId || priorSale.PaymentMethod != request.PaymentMethod)
                    throw new PosException(409, "Bu əməliyyat ID-si başqa ödənişə aiddir.");

                return priorSale;
            }
        }

        var order = ViewOrder(connection, transaction, tableId);
        if (order.Lines.Count == 0)
            throw new PosException(409, "Boş sifariş bağlana bilməz.");
        RequirePostableOrder(order);

        var waiterId = order.WaiterId ?? actor?.UserId;
        var waiterName = order.WaiterName ?? actor?.EmployeeName;
        var sale = new SaleDto(request.OperationId, tableId, DateTimeOffset.UtcNow, order.Total, request.PaymentMethod,
            order.Lines.Select(line => new SaleLineDto(line.ProductId, line.Name, line.Quantity, line.UnitPrice)).ToArray(),
            waiterId, waiterName);

        using (var insert = Command(connection, transaction, "INSERT INTO sales (id, table_id, body) VALUES ($id, $table, $body);",
                   ("$id", operation), ("$table", tableId), ("$body", JsonSerializer.Serialize(sale, JsonOptions))))
            insert.ExecuteNonQuery();
        using (var clear = Command(connection, transaction, "DELETE FROM order_lines WHERE table_id = $table;", ("$table", tableId)))
            clear.ExecuteNonQuery();
        ClearTableOrderAttribution(connection, transaction, tableId);

        transaction.Commit();
        return sale;
    }

    public CancelResultDto CancelItem(
        int tableId, Guid productId, CancelItemRequest request, PosStaffMemberDto actor, PosStaffMemberDto? approver,
        bool kitchenPrinterConfigured)
    {
        var reason = ValidateCancelReason(request.Reason);
        if (productId == Guid.Empty || request.Quantity is < 1 or > 999)
            throw new PosException(400, "Ləğv ediləcək məhsul və miqdar (1–999) düzgün göstərilməlidir.");

        var operationId = request.OperationId is { } op && op != Guid.Empty ? op : Guid.NewGuid();
        var operationText = operationId.ToString();

        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        var tableName = RequireTable(connection, transaction, tableId);

        if (ReadExistingCancellation(connection, transaction, operationText) is { } prior)
        {
            if (prior.TableId != tableId || prior.Kind != "item" ||
                prior.Items.Length != 1 || prior.Items[0].ProductId != productId || prior.Items[0].Quantity != request.Quantity)
            {
                throw new PosException(409, "Bu ləğv əməliyyat ID-si başqa əməliyyata aiddir.");
            }
            return new CancelResultDto(ViewOrder(connection, transaction, tableId), prior, null);
        }

        var productText = productId.ToString();
        var line = ReadLine(connection, transaction, tableId, productText)
            ?? throw new PosException(404, "Məhsul sifarişdə tapılmadı.");
        if (request.Quantity > line.Quantity)
            throw new PosException(409, "Ləğv miqdarı sifarişdəki miqdardan çox ola bilməz.");

        var newQuantity = line.Quantity - request.Quantity;
        var newSentQuantity = Math.Min(line.SentQuantity, newQuantity);
        var cancelledSentQuantity = line.SentQuantity - newSentQuantity;

        if (newQuantity == 0)
        {
            using var delete = Command(connection, transaction,
                "DELETE FROM order_lines WHERE table_id = $table AND product_id = $id;",
                ("$table", tableId), ("$id", productText));
            delete.ExecuteNonQuery();
        }
        else
        {
            using var update = Command(connection, transaction, """
                UPDATE order_lines SET quantity = $qty, sent_quantity = $sent
                WHERE table_id = $table AND product_id = $id;
                """, ("$qty", newQuantity), ("$sent", newSentQuantity), ("$table", tableId), ("$id", productText));
            update.ExecuteNonQuery();
        }

        var unitPrice = Money.FromCents(line.PriceCents);
        var cancelledItem = new CancellationItemDto(line.ProductId, line.Name, request.Quantity, cancelledSentQuantity, unitPrice);
        var now = DateTimeOffset.UtcNow;
        var audit = new CancellationAuditDto(
            operationId, "item", tableId, tableName, now, reason,
            actor.UserId, actor.EmployeeName, approver?.UserId, approver?.EmployeeName,
            Money.FromCents(request.Quantity * line.PriceCents), [cancelledItem]);

        InsertCancellation(connection, transaction, audit);

        PrintResultDto? kitchenPrint = null;
        if (line.SendToKitchen && cancelledSentQuantity > 0)
        {
            var printId = Guid.NewGuid();
            var printItems = new[] { new PrintItemDto(line.Name, cancelledSentQuantity) };
            InsertPrint(connection, transaction, printId, "kitchen", tableId,
                EscPosReceipt.KitchenCancellation(printId, tableName, printItems, reason, actor.EmployeeName, approver?.EmployeeName, wholeOrder: false),
                kitchenPrinterConfigured ? "queued" : "unconfigured");
            kitchenPrint = new PrintResultDto(printId, printItems, kitchenPrinterConfigured ? "queued" : "printerUnavailable");
        }

        var order = ViewOrder(connection, transaction, tableId);
        if (order.Lines.Count == 0)
        {
            ClearTableOrderAttribution(connection, transaction, tableId);
            order = order with { WaiterId = null, WaiterName = null };
        }

        transaction.Commit();
        return new CancelResultDto(order, audit, kitchenPrint);
    }

    public CancelResultDto CancelOrder(
        int tableId, CancelOrderRequest request, PosStaffMemberDto actor, PosStaffMemberDto? approver,
        bool kitchenPrinterConfigured)
    {
        var reason = ValidateCancelReason(request.Reason);
        var operationId = request.OperationId is { } op && op != Guid.Empty ? op : Guid.NewGuid();
        var operationText = operationId.ToString();

        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        var tableName = RequireTable(connection, transaction, tableId);

        if (ReadExistingCancellation(connection, transaction, operationText) is { } prior)
        {
            if (prior.TableId != tableId || prior.Kind != "order")
                throw new PosException(409, "Bu ləğv əməliyyat ID-si başqa əməliyyata aiddir.");
            return new CancelResultDto(ViewOrder(connection, transaction, tableId), prior, null);
        }

        var lines = ReadLines(connection, transaction, tableId);
        if (lines.Count == 0)
            throw new PosException(409, "Boş sifariş ləğv edilə bilməz.");

        var items = lines.Select(line => new CancellationItemDto(
            line.ProductId, line.Name, line.Quantity, line.SentQuantity, Money.FromCents(line.PriceCents))).ToArray();
        var totalAmount = Money.FromCents(lines.Sum(line => line.Quantity * line.PriceCents));
        var now = DateTimeOffset.UtcNow;
        var audit = new CancellationAuditDto(
            operationId, "order", tableId, tableName, now, reason,
            actor.UserId, actor.EmployeeName, approver?.UserId, approver?.EmployeeName,
            totalAmount, items);

        using (var clear = Command(connection, transaction, "DELETE FROM order_lines WHERE table_id = $table;", ("$table", tableId)))
            clear.ExecuteNonQuery();
        ClearTableOrderAttribution(connection, transaction, tableId);
        InsertCancellation(connection, transaction, audit);

        PrintResultDto? kitchenPrint = null;
        var sentKitchenItems = lines
            .Where(line => line.SendToKitchen && line.SentQuantity > 0)
            .Select(line => new PrintItemDto(line.Name, line.SentQuantity))
            .ToArray();
        if (sentKitchenItems.Length > 0)
        {
            var printId = Guid.NewGuid();
            InsertPrint(connection, transaction, printId, "kitchen", tableId,
                EscPosReceipt.KitchenCancellation(printId, tableName, sentKitchenItems, reason, actor.EmployeeName, approver?.EmployeeName, wholeOrder: true),
                kitchenPrinterConfigured ? "queued" : "unconfigured");
            kitchenPrint = new PrintResultDto(printId, sentKitchenItems, kitchenPrinterConfigured ? "queued" : "printerUnavailable");
        }

        var emptyOrder = new OrderDto(tableId, [], 0m, null, null);
        transaction.Commit();
        return new CancelResultDto(emptyOrder, audit, kitchenPrint);
    }

    public IReadOnlyList<CancellationAuditDto> ReadCancellations()
    {
        using var connection = Open();
        using var select = Command(connection, null,
            "SELECT body FROM cancellations ORDER BY cancelled_at DESC, rowid DESC LIMIT 100;");
        using var reader = select.ExecuteReader();
        var list = new List<CancellationAuditDto>();
        while (reader.Read())
        {
            var audit = JsonSerializer.Deserialize<CancellationAuditDto>(reader.GetString(0), JsonOptions);
            if (audit is not null) list.Add(audit);
        }
        return list;
    }

    internal IReadOnlyList<CancellationAuditDto> PendingCancellations()
    {
        using var connection = Open();
        using var select = Command(connection, null, """
            SELECT body FROM cancellations
            WHERE cloud_sent_at IS NULL AND sync_failed_at IS NULL
            ORDER BY rowid LIMIT 100;
            """);
        using var reader = select.ExecuteReader();
        var list = new List<CancellationAuditDto>();
        while (reader.Read())
            list.Add(JsonSerializer.Deserialize<CancellationAuditDto>(reader.GetString(0), JsonOptions)!);
        return list;
    }

    internal void MarkCancellationSynced(Guid id)
    {
        using var connection = Open();
        using var update = Command(connection, null, """
            UPDATE cancellations
            SET cloud_sent_at = $now, sync_error_code = NULL, sync_error_message = NULL, sync_failed_at = NULL
            WHERE id = $id;
            """, ("$now", UnixNow()), ("$id", id.ToString()));
        update.ExecuteNonQuery();
    }

    internal void MarkCancellationSyncIssue(Guid id, int errorCode, string errorMessage)
    {
        using var connection = Open();
        using var update = Command(connection, null, """
            UPDATE cancellations
            SET sync_error_code = $code, sync_error_message = $message, sync_failed_at = $now
            WHERE id = $id AND cloud_sent_at IS NULL;
            """, ("$code", errorCode), ("$message", errorMessage), ("$now", UnixNow()), ("$id", id.ToString()));
        update.ExecuteNonQuery();
    }

    internal void ReplaceCatalog(IReadOnlyList<ProductDto> products)
    {
        if (products.Count > 20_000 || products.Any(product => product is null || product.Id == Guid.Empty ||
            product.Name is not { Length: > 0 and <= 140 } || string.IsNullOrWhiteSpace(product.Name) || product.Name.Any(char.IsControl) ||
            product.Category is not { Length: > 0 and <= 100 } || string.IsNullOrWhiteSpace(product.Category) || product.Category.Any(char.IsControl)))
            throw new PosException(502, "Server kataloqunun formatı düzgün deyil.");

        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        using (var clear = Command(connection, transaction, "DELETE FROM products;"))
            clear.ExecuteNonQuery();

        foreach (var product in products)
        {
            using var insert = Command(connection, transaction, """
                INSERT INTO products (id, name, category, price_cents, send_to_kitchen, active)
                VALUES ($id, $name, $category, $price, $kitchen, $active);
                """, ("$id", product.Id.ToString()), ("$name", product.Name), ("$category", product.Category),
                ("$price", Money.ToCents(product.Price)), ("$kitchen", product.SendToKitchen), ("$active", product.Active));
            insert.ExecuteNonQuery();
        }

        transaction.Commit();
    }

    public IReadOnlyList<PosStaffMemberDto> ReadStaff()
    {
        using var connection = Open();
        using var select = Command(connection, null, """
            SELECT u.user_id, u.employee_id, u.employee_name, u.role_id, u.role_name, r.permissions, u.active
            FROM pos_users u
            JOIN pos_roles r ON r.id = u.role_id
            ORDER BY u.employee_name, u.user_id;
            """);
        using var reader = select.ExecuteReader();
        var staff = new List<PosStaffMemberDto>();
        while (reader.Read())
        {
            var permissions = JsonSerializer.Deserialize<string[]>(reader.GetString(5), JsonOptions) ?? [];
            staff.Add(new PosStaffMemberDto(
                Guid.Parse(reader.GetString(0)),
                Guid.Parse(reader.GetString(1)),
                reader.GetString(2),
                Guid.Parse(reader.GetString(3)),
                reader.GetString(4),
                permissions,
                reader.GetBoolean(6)));
        }

        return staff;
    }

    internal int CountStaff()
    {
        using var connection = Open();
        using var count = Command(connection, null, "SELECT COUNT(*) FROM pos_users;");
        return Convert.ToInt32(count.ExecuteScalar());
    }

    internal void ReplaceStaff(PosStaffSnapshotDto snapshot)
    {
        if (snapshot.Roles is null || snapshot.Users is null || snapshot.Roles.Length > 2_000 || snapshot.Users.Length > 5_000)
            throw new PosException(502, "Server personal məlumatının formatı düzgün deyil.");

        var normalizedRoles = new List<(Guid Id, string Name, string[] Permissions)>(snapshot.Roles.Length);
        var roleIds = new HashSet<Guid>();
        foreach (var role in snapshot.Roles)
        {
            if (role is null || role.Id == Guid.Empty || !roleIds.Add(role.Id) ||
                role.Name is not { Length: > 0 and <= 80 } || string.IsNullOrWhiteSpace(role.Name) || role.Name.Any(char.IsControl) ||
                PermissionKeys.TryNormalize(role.Permissions) is not { } permissions)
            {
                throw new PosException(502, "Server rol məlumatının formatı düzgün deyil.");
            }
            normalizedRoles.Add((role.Id, role.Name.Trim(), permissions));
        }

        var userIds = new HashSet<Guid>();
        foreach (var user in snapshot.Users)
        {
            if (user is null || user.UserId == Guid.Empty || user.EmployeeId == Guid.Empty || !userIds.Add(user.UserId) ||
                !roleIds.Contains(user.RoleId) ||
                user.EmployeeName is not { Length: > 0 and <= 100 } || string.IsNullOrWhiteSpace(user.EmployeeName) || user.EmployeeName.Any(char.IsControl) ||
                user.RoleName is not { Length: > 0 and <= 80 } || string.IsNullOrWhiteSpace(user.RoleName) || user.RoleName.Any(char.IsControl) ||
                !SecretHash.IsValidFormat(user.PinHash))
            {
                throw new PosException(502, "Server personal məlumatının formatı düzgün deyil.");
            }
        }

        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);

        foreach (var role in normalizedRoles)
        {
            using var upsertRole = Command(connection, transaction, """
                INSERT INTO pos_roles (id, name, permissions) VALUES ($id, $name, $permissions)
                ON CONFLICT(id) DO UPDATE SET name = excluded.name, permissions = excluded.permissions;
                """, ("$id", role.Id.ToString()), ("$name", role.Name),
                ("$permissions", JsonSerializer.Serialize(role.Permissions, JsonOptions)));
            upsertRole.ExecuteNonQuery();
        }

        foreach (var user in snapshot.Users)
        {
            using var upsertUser = Command(connection, transaction, """
                INSERT INTO pos_users (user_id, employee_id, employee_name, role_id, role_name, pin_hash, active)
                VALUES ($userId, $employeeId, $employeeName, $roleId, $roleName, $pinHash, $active)
                ON CONFLICT(user_id) DO UPDATE SET
                    employee_id = excluded.employee_id,
                    employee_name = excluded.employee_name,
                    role_id = excluded.role_id,
                    role_name = excluded.role_name,
                    pin_hash = excluded.pin_hash,
                    active = excluded.active;
                """,
                ("$userId", user.UserId.ToString()),
                ("$employeeId", user.EmployeeId.ToString()),
                ("$employeeName", user.EmployeeName.Trim()),
                ("$roleId", user.RoleId.ToString()),
                ("$roleName", user.RoleName.Trim()),
                ("$pinHash", user.PinHash),
                ("$active", user.Active ? 1 : 0));
            upsertUser.ExecuteNonQuery();
        }

        // Remove stale users (preserving active sessions for unchanged active users) and revoke inactive sessions.
        var existingUserIds = new List<string>();
        using (var selectUsers = Command(connection, transaction, "SELECT user_id FROM pos_users;"))
        using (var reader = selectUsers.ExecuteReader())
        {
            while (reader.Read())
                existingUserIds.Add(reader.GetString(0));
        }
        foreach (var existingId in existingUserIds)
        {
            if (!Guid.TryParse(existingId, out var parsed) || !userIds.Contains(parsed))
            {
                using var deleteUser = Command(connection, transaction, "DELETE FROM pos_users WHERE user_id = $id;", ("$id", existingId));
                deleteUser.ExecuteNonQuery();
            }
        }

        using (var revokeInactive = Command(connection, transaction, """
            DELETE FROM pos_sessions
            WHERE user_id IN (SELECT user_id FROM pos_users WHERE active = 0);
            """))
            revokeInactive.ExecuteNonQuery();

        var existingRoleIds = new List<string>();
        using (var selectRoles = Command(connection, transaction, "SELECT id FROM pos_roles;"))
        using (var reader = selectRoles.ExecuteReader())
        {
            while (reader.Read())
                existingRoleIds.Add(reader.GetString(0));
        }
        foreach (var existingRoleId in existingRoleIds)
        {
            if (!Guid.TryParse(existingRoleId, out var parsed) || !roleIds.Contains(parsed))
            {
                using var deleteRole = Command(connection, transaction, "DELETE FROM pos_roles WHERE id = $id;", ("$id", existingRoleId));
                deleteRole.ExecuteNonQuery();
            }
        }

        transaction.Commit();
    }

    public PosAuthStatusDto ReadAuthStatus()
    {
        using var connection = Open();
        using var count = Command(connection, null, "SELECT COUNT(*) FROM pos_users WHERE active = 1;");
        var activeCount = Convert.ToInt32(count.ExecuteScalar());
        return new PosAuthStatusDto(activeCount > 0, activeCount);
    }

    public bool HasActiveStaff() => ReadAuthStatus().StaffConfigured;

    public PosStaffMemberDto? VerifyPinStaff(string pin)
    {
        if (string.IsNullOrEmpty(pin) || pin.Length is < 4 or > 8 || pin.Any(ch => ch is < '0' or > '9'))
            return null;

        using var connection = Open();
        using var select = Command(connection, null, """
            SELECT u.user_id, u.employee_id, u.employee_name, u.role_id, u.role_name, r.permissions, u.pin_hash
            FROM pos_users u
            JOIN pos_roles r ON r.id = u.role_id
            WHERE u.active = 1;
            """);
        using var reader = select.ExecuteReader();
        PosStaffMemberDto? matched = null;
        while (reader.Read())
        {
            if (SecretHash.Verify(pin, reader.GetString(6)) && matched is null)
            {
                var permissions = JsonSerializer.Deserialize<string[]>(reader.GetString(5), JsonOptions) ?? [];
                matched = new PosStaffMemberDto(
                    Guid.Parse(reader.GetString(0)),
                    Guid.Parse(reader.GetString(1)),
                    reader.GetString(2),
                    Guid.Parse(reader.GetString(3)),
                    reader.GetString(4),
                    permissions,
                    true);
            }
        }
        return matched;
    }

    public PosSessionDto? AuthenticatePin(string pin)
    {
        var staff = VerifyPinStaff(pin);
        if (staff is null)
            return null;

        var now = DateTimeOffset.UtcNow;
        var expiresAt = now.Add(PosSessionLifetime);
        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .Replace('+', '-').Replace('/', '_').TrimEnd('=');

        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        using (var cleanup = Command(connection, transaction, "DELETE FROM pos_sessions WHERE expires_at <= $now;", ("$now", now.ToUnixTimeMilliseconds())))
            cleanup.ExecuteNonQuery();
        using (var insert = Command(connection, transaction, """
            INSERT INTO pos_sessions (token_hash, user_id, created_at, expires_at)
            VALUES ($hash, $userId, $created, $expires);
            """, ("$hash", HashToken(token)), ("$userId", staff.UserId.ToString()),
            ("$created", now.ToUnixTimeMilliseconds()), ("$expires", expiresAt.ToUnixTimeMilliseconds())))
            insert.ExecuteNonQuery();
        transaction.Commit();

        return new PosSessionDto(token, expiresAt, staff);
    }

    public PosStaffMemberDto? ValidatePosSession(string? token)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length > 256)
            return null;

        using var connection = Open();
        using var select = Command(connection, null, """
            SELECT u.user_id, u.employee_id, u.employee_name, u.role_id, u.role_name, r.permissions
            FROM pos_sessions s
            JOIN pos_users u ON u.user_id = s.user_id
            JOIN pos_roles r ON r.id = u.role_id
            WHERE s.token_hash = $hash AND s.expires_at > $now AND u.active = 1
            LIMIT 1;
            """, ("$hash", HashToken(token)), ("$now", UnixNow()));
        using var reader = select.ExecuteReader();
        if (!reader.Read())
            return null;

        var permissions = JsonSerializer.Deserialize<string[]>(reader.GetString(5), JsonOptions) ?? [];
        return new PosStaffMemberDto(
            Guid.Parse(reader.GetString(0)),
            Guid.Parse(reader.GetString(1)),
            reader.GetString(2),
            Guid.Parse(reader.GetString(3)),
            reader.GetString(4),
            permissions,
            true);
    }

    public void DeletePosSession(string? token)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length > 256)
            return;

        using var connection = Open();
        using var delete = Command(connection, null, "DELETE FROM pos_sessions WHERE token_hash = $hash;", ("$hash", HashToken(token)));
        delete.ExecuteNonQuery();
    }

    internal IReadOnlyList<SaleDto> PendingSales()
    {
        using var connection = Open();
        using var select = Command(connection, null, """
            SELECT body FROM sales
            WHERE cloud_sent_at IS NULL AND sync_failed_at IS NULL
            ORDER BY rowid LIMIT 100;
            """);
        using var reader = select.ExecuteReader();
        var sales = new List<SaleDto>();
        while (reader.Read())
            sales.Add(JsonSerializer.Deserialize<SaleDto>(reader.GetString(0), JsonOptions)!);

        return sales;
    }

    internal void MarkSaleSynced(Guid saleId)
    {
        using var connection = Open();
        using var update = Command(connection, null, """
            UPDATE sales
            SET cloud_sent_at = $now, sync_error_code = NULL, sync_error_message = NULL, sync_failed_at = NULL
            WHERE id = $id;
            """, ("$now", UnixNow()), ("$id", saleId.ToString()));
        update.ExecuteNonQuery();
    }

    internal void MarkSaleSyncIssue(Guid saleId, int errorCode, string errorMessage)
    {
        using var connection = Open();
        using var update = Command(connection, null, """
            UPDATE sales
            SET sync_error_code = $code, sync_error_message = $message, sync_failed_at = $now
            WHERE id = $id AND cloud_sent_at IS NULL;
            """, ("$code", errorCode), ("$message", errorMessage), ("$now", UnixNow()), ("$id", saleId.ToString()));
        update.ExecuteNonQuery();
    }

    internal int CountSyncIssues()
    {
        using var connection = Open();
        using var count = Command(connection, null, """
            SELECT
                (SELECT COUNT(*) FROM sales WHERE cloud_sent_at IS NULL AND sync_failed_at IS NOT NULL) +
                (SELECT COUNT(*) FROM cancellations WHERE cloud_sent_at IS NULL AND sync_failed_at IS NOT NULL);
            """);
        return Convert.ToInt32(count.ExecuteScalar());
    }

    public IReadOnlyList<SaleSyncIssueDto> ReadSyncIssues()
    {
        using var connection = Open();
        using var select = Command(connection, null, """
            SELECT body, sync_error_code, sync_error_message, sync_failed_at
            FROM sales
            WHERE cloud_sent_at IS NULL AND sync_failed_at IS NOT NULL
            ORDER BY sync_failed_at DESC, rowid DESC LIMIT 100;
            """);
        using var reader = select.ExecuteReader();
        var issues = new List<SaleSyncIssueDto>();
        while (reader.Read())
        {
            var sale = JsonSerializer.Deserialize<SaleDto>(reader.GetString(0), JsonOptions)!;
            issues.Add(new SaleSyncIssueDto(
                sale.Id, sale.TableId, sale.ClosedAt, sale.Total, sale.PaymentMethod,
                reader.IsDBNull(1) ? 0 : reader.GetInt32(1),
                reader.IsDBNull(2) ? "" : reader.GetString(2),
                DateTimeOffset.FromUnixTimeMilliseconds(reader.GetInt64(3))));
        }

        return issues;
    }

    public object RetrySyncIssue(Guid id)
    {
        using var connection = Open();
        using var update = Command(connection, null, """
            UPDATE sales
            SET sync_error_code = NULL, sync_error_message = NULL, sync_failed_at = NULL
            WHERE id = $id AND cloud_sent_at IS NULL AND sync_failed_at IS NOT NULL;
            """, ("$id", id.ToString()));
        if (update.ExecuteNonQuery() == 0)
            throw new PosException(409, "Yalnız sinxronizasiyada xəta almış satış yenidən növbəyə alına bilər.");

        return new { saleId = id, status = "queued" };
    }

    public IReadOnlyList<PrintJobDto> ReadPrintJobs()
    {
        using var connection = Open();
        using var select = Command(connection, null,
            "SELECT id, kind, table_id, created_at, status, attempts FROM print_jobs ORDER BY rowid DESC LIMIT 100;");
        using var reader = select.ExecuteReader();
        var jobs = new List<PrintJobDto>();
        while (reader.Read())
        {
            jobs.Add(new PrintJobDto(Guid.Parse(reader.GetString(0)), reader.GetString(1), reader.GetInt32(2),
                DateTimeOffset.FromUnixTimeMilliseconds(reader.GetInt64(3)), reader.GetString(4), reader.GetInt32(5)));
        }

        return jobs;
    }

    public object RetryPrint(Guid id, Func<string, bool> isPrinterConfigured)
    {
        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        var kind = ReadPrintKindForStatus(connection, transaction, id, "failed");
        if (kind is null)
            throw new PosException(409, "Yalnız göndərilmədiyi məlum olan uğursuz çap yenidən növbəyə alına bilər.");
        if (!isPrinterConfigured(kind))
            throw new PosException(409, "Bu çap işi üçün printer konfiqurasiya edilməyib.");

        using var update = Command(connection, transaction, """
            UPDATE print_jobs SET status = 'queued', attempts = 0, available_at = $now
            WHERE id = $id AND status = 'failed';
            """, ("$now", UnixNow()), ("$id", id.ToString()));
        update.ExecuteNonQuery();
        transaction.Commit();

        return new { jobId = id, status = "queued" };
    }

    public object ReprintUncertain(Guid id, ReprintRequest request, Func<string, bool> isPrinterConfigured)
    {
        if (!request.Confirmed)
            throw new PosException(400, "Qeyri-müəyyən çapın təkrar göndərilməsi üçün operator təsdiqi tələb olunur.");

        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        var kind = ReadPrintKindForStatus(connection, transaction, id, "uncertain");
        if (kind is null)
            throw new PosException(409, "Yalnız qeyri-müəyyən statuslu çap işi təsdiqlə təkrar göndərilə bilər.");
        if (!isPrinterConfigured(kind))
            throw new PosException(409, "Bu çap işi üçün printer konfiqurasiya edilməyib.");

        using var update = Command(connection, transaction, """
            UPDATE print_jobs SET status = 'queued', attempts = 0, available_at = $now
            WHERE id = $id AND status = 'uncertain';
            """, ("$now", UnixNow()), ("$id", id.ToString()));
        update.ExecuteNonQuery();
        transaction.Commit();

        return new { jobId = id, status = "queued" };
    }

    public object ResolvePrint(Guid id)
    {
        using var connection = Open();
        using var update = Command(connection, null, """
            UPDATE print_jobs SET status = 'resolved'
            WHERE id = $id AND status IN ('uncertain', 'failed', 'unconfigured');
            """, ("$id", id.ToString()));
        if (update.ExecuteNonQuery() == 0)
            throw new PosException(409, "Yalnız qeyri-müəyyən, uğursuz və ya printersiz çap işi bağlana bilər.");

        return new { jobId = id, status = "resolved" };
    }

    internal PrintWork? ClaimPrint(string kind)
    {
        var now = UnixNow();
        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        using (var recover = Command(connection, transaction, """
            UPDATE print_jobs SET status = 'uncertain'
            WHERE status = 'printing' AND available_at < $now;
            """, ("$now", now)))
            recover.ExecuteNonQuery();

        PrintWork? work = null;
        using (var select = Command(connection, transaction, """
            SELECT id, payload, attempts, available_at, status FROM print_jobs
            WHERE kind = $kind AND status IN ('queued', 'printing')
            ORDER BY rowid LIMIT 1;
            """, ("$kind", kind)))
        using (var reader = select.ExecuteReader())
        {
            if (reader.Read() && reader.GetInt64(3) <= now && reader.GetString(4) == "queued")
                work = new PrintWork(Guid.Parse(reader.GetString(0)), kind, (byte[])reader.GetValue(1), reader.GetInt32(2) + 1);
        }

        if (work is not null)
        {
            using var claim = Command(connection, transaction, """
                UPDATE print_jobs SET status = 'printing', attempts = $attempts, available_at = $lease
                WHERE id = $id;
                """, ("$attempts", work.Attempts), ("$lease", now + 120_000), ("$id", work.Id.ToString()));
            claim.ExecuteNonQuery();
        }

        transaction.Commit();
        return work;
    }

    internal void FinishPrint(PrintWork work, string state, int delaySeconds = 0)
    {
        using var connection = Open();
        using var update = Command(connection, null, """
            UPDATE print_jobs SET status = $status, available_at = $available
            WHERE id = $id AND status = 'printing' AND attempts = $attempts;
            """, ("$status", state), ("$available", UnixNow() + delaySeconds * 1000L),
            ("$id", work.Id.ToString()), ("$attempts", work.Attempts));
        update.ExecuteNonQuery();
    }

    private SqliteConnection Open()
    {
        var connection = new SqliteConnection(new SqliteConnectionStringBuilder
        {
            DataSource = _path,
            ForeignKeys = true,
            DefaultTimeout = 10
        }.ToString());
        connection.Open();
        return connection;
    }

    private static void EnsurePrintJobsStatusConstraint(SqliteConnection connection, SqliteTransaction transaction)
    {
        using var check = Command(connection, transaction,
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'print_jobs';");
        var ddl = check.ExecuteScalar() as string ?? "";
        if (ddl.Contains("'unconfigured'", StringComparison.Ordinal) && ddl.Contains("'resolved'", StringComparison.Ordinal))
            return;

        using var migrate = Command(connection, transaction, """
            ALTER TABLE print_jobs RENAME TO print_jobs_legacy;
            CREATE TABLE print_jobs (
                id TEXT PRIMARY KEY,
                kind TEXT NOT NULL CHECK (kind IN ('kitchen', 'bill')),
                table_id INTEGER NOT NULL REFERENCES pos_tables(id),
                created_at INTEGER NOT NULL,
                payload BLOB NOT NULL,
                status TEXT NOT NULL CHECK (status IN ('queued', 'printing', 'sent', 'failed', 'uncertain', 'unconfigured', 'resolved')),
                attempts INTEGER NOT NULL DEFAULT 0,
                available_at INTEGER NOT NULL
            );
            INSERT INTO print_jobs (id, kind, table_id, created_at, payload, status, attempts, available_at)
            SELECT id, kind, table_id, created_at, payload, status, attempts, available_at FROM print_jobs_legacy;
            DROP TABLE print_jobs_legacy;
            CREATE INDEX IF NOT EXISTS ix_print_jobs_status ON print_jobs(status, kind, available_at);
            """);
        migrate.ExecuteNonQuery();
    }

    private static string? ReadPrintKindForStatus(SqliteConnection connection, SqliteTransaction transaction, Guid id, string expectedStatus)
    {
        using var select = Command(connection, transaction,
            "SELECT kind FROM print_jobs WHERE id = $id AND status = $status;",
            ("$id", id.ToString()), ("$status", expectedStatus));
        return select.ExecuteScalar() as string;
    }

    private static void EnsureSalesSyncColumns(SqliteConnection connection, SqliteTransaction transaction)
    {
        var columns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        using (var info = Command(connection, transaction, "PRAGMA table_info(sales);"))
        using (var reader = info.ExecuteReader())
        {
            while (reader.Read())
                columns.Add(reader.GetString(1));
        }

        if (!columns.Contains("sync_error_code"))
        {
            using var alter = Command(connection, transaction, "ALTER TABLE sales ADD COLUMN sync_error_code INTEGER;");
            alter.ExecuteNonQuery();
        }
        if (!columns.Contains("sync_error_message"))
        {
            using var alter = Command(connection, transaction, "ALTER TABLE sales ADD COLUMN sync_error_message TEXT;");
            alter.ExecuteNonQuery();
        }
        if (!columns.Contains("sync_failed_at"))
        {
            using var alter = Command(connection, transaction, "ALTER TABLE sales ADD COLUMN sync_failed_at INTEGER;");
            alter.ExecuteNonQuery();
        }
    }

    private static long UnixNow() => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

    private static void RequirePostableOrder(OrderDto order)
    {
        if (order.Lines.Count > MaxOrderLines || order.Total > Money.MaximumAmount)
            throw new PosException(409, "Sifariş satıla bilən sətir sayı və ya yekun məbləğ həddini keçir.");
    }

    private static string RequireTable(SqliteConnection connection, SqliteTransaction? transaction, int tableId)
    {
        using var select = Command(connection, transaction, "SELECT name FROM pos_tables WHERE id = $table;", ("$table", tableId));
        return select.ExecuteScalar() as string ?? throw new PosException(404, "Masa tapılmadı.");
    }

    private static void RequireActiveProduct(SqliteConnection connection, SqliteTransaction transaction, string productId)
    {
        using var select = Command(connection, transaction, "SELECT 1 FROM products WHERE id = $id AND active = 1;", ("$id", productId));
        if (select.ExecuteScalar() is null)
            throw new PosException(404, "Aktiv məhsul tapılmadı.");
    }

    private static void InsertLine(SqliteConnection connection, SqliteTransaction transaction, int tableId, string productId, int quantity)
    {
        using var insert = Command(connection, transaction, """
            INSERT INTO order_lines (table_id, product_id, name, quantity, sent_quantity, unit_price_cents, send_to_kitchen)
            SELECT $table, id, name, $qty, 0, price_cents, send_to_kitchen FROM products
            WHERE id = $id AND active = 1;
            """, ("$table", tableId), ("$qty", quantity), ("$id", productId));
        if (insert.ExecuteNonQuery() == 0)
            throw new PosException(404, "Aktiv məhsul tapılmadı.");
    }

    private static StoredLine? ReadLine(SqliteConnection connection, SqliteTransaction transaction, int tableId, string productId)
    {
        using var select = Command(connection, transaction, """
            SELECT product_id, name, quantity, sent_quantity, unit_price_cents, send_to_kitchen FROM order_lines
            WHERE table_id = $table AND product_id = $id;
            """, ("$table", tableId), ("$id", productId));
        using var reader = select.ExecuteReader();
        return reader.Read() ? MapLine(reader) : null;
    }

    private static IReadOnlyList<StoredLine> ReadLines(SqliteConnection connection, SqliteTransaction? transaction, int tableId)
    {
        using var select = Command(connection, transaction, """
            SELECT product_id, name, quantity, sent_quantity, unit_price_cents, send_to_kitchen FROM order_lines
            WHERE table_id = $table ORDER BY rowid;
            """, ("$table", tableId));
        using var reader = select.ExecuteReader();
        var lines = new List<StoredLine>();
        while (reader.Read())
            lines.Add(MapLine(reader));

        return lines;
    }

    private static StoredLine MapLine(SqliteDataReader reader) => new(Guid.Parse(reader.GetString(0)), reader.GetString(1),
        reader.GetInt32(2), reader.GetInt32(3), reader.GetInt64(4), reader.GetBoolean(5));

    private static OrderDto ViewOrder(SqliteConnection connection, SqliteTransaction? transaction, int tableId)
    {
        var lines = ReadLines(connection, transaction, tableId);
        var (waiterId, waiterName) = ReadTableAttribution(connection, transaction, tableId);
        return new OrderDto(tableId, lines.Select(line => new OrderLineDto(line.ProductId, line.Name, line.Quantity,
            line.SentQuantity, Money.FromCents(line.PriceCents))).ToArray(),
            Money.FromCents(lines.Sum(line => line.Quantity * line.PriceCents)),
            waiterId, waiterName);
    }

    private static (Guid? WaiterId, string? WaiterName) ReadTableAttribution(SqliteConnection connection, SqliteTransaction? transaction, int tableId)
    {
        using var select = Command(connection, transaction,
            "SELECT waiter_id, waiter_name FROM table_orders WHERE table_id = $table;", ("$table", tableId));
        using var reader = select.ExecuteReader();
        if (!reader.Read())
            return (null, null);

        var waiterId = reader.IsDBNull(0) ? (Guid?)null : Guid.Parse(reader.GetString(0));
        var waiterName = reader.IsDBNull(1) ? null : reader.GetString(1);
        return (waiterId, waiterName);
    }

    private static void EnsureTableOrderAttribution(SqliteConnection connection, SqliteTransaction transaction, int tableId, PosStaffMemberDto? actor)
    {
        if (actor is null)
            return;

        using var insert = Command(connection, transaction, """
            INSERT OR IGNORE INTO table_orders (table_id, waiter_id, waiter_name, opened_at)
            VALUES ($table, $waiterId, $waiterName, $now);
            """, ("$table", tableId), ("$waiterId", actor.UserId.ToString()),
            ("$waiterName", actor.EmployeeName), ("$now", UnixNow()));
        insert.ExecuteNonQuery();
    }

    private static void ClearTableOrderAttribution(SqliteConnection connection, SqliteTransaction transaction, int tableId)
    {
        using var clear = Command(connection, transaction, "DELETE FROM table_orders WHERE table_id = $table;", ("$table", tableId));
        clear.ExecuteNonQuery();
    }

    private static string ValidateCancelReason(string? rawReason)
    {
        var reason = rawReason?.Trim() ?? "";
        if (reason.Length is < 2 or > 200 || reason.Any(char.IsControl))
            throw new PosException(400, "Ləğv səbəbi 2–200 simvol arasında olmalıdır.");
        return reason;
    }

    private static CancellationAuditDto? ReadExistingCancellation(
        SqliteConnection connection, SqliteTransaction transaction, string id)
    {
        using var lookup = Command(connection, transaction, "SELECT body FROM cancellations WHERE id = $id;", ("$id", id));
        return lookup.ExecuteScalar() is string body
            ? JsonSerializer.Deserialize<CancellationAuditDto>(body, JsonOptions)
            : null;
    }

    private static void InsertCancellation(SqliteConnection connection, SqliteTransaction transaction, CancellationAuditDto audit)
    {
        using var insert = Command(connection, transaction, """
            INSERT INTO cancellations (id, table_id, cancelled_at, body)
            VALUES ($id, $table, $at, $body);
            """,
            ("$id", audit.Id.ToString()),
            ("$table", audit.TableId),
            ("$at", audit.CancelledAt.ToUnixTimeMilliseconds()),
            ("$body", JsonSerializer.Serialize(audit, JsonOptions)));
        insert.ExecuteNonQuery();
    }

    private static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private static void InsertPrint(SqliteConnection connection, SqliteTransaction transaction, Guid id, string kind, int tableId, byte[] payload, string status)
    {
        var now = UnixNow();
        using var insert = Command(connection, transaction, """
            INSERT INTO print_jobs (id, kind, table_id, created_at, payload, status, available_at)
            VALUES ($id, $kind, $table, $now, $payload, $status, $now);
            """, ("$id", id.ToString()), ("$kind", kind), ("$table", tableId), ("$now", now), ("$payload", payload), ("$status", status));
        insert.ExecuteNonQuery();
    }

    private static SqliteCommand Command(SqliteConnection connection, SqliteTransaction? transaction, string sql,
        params (string Name, object Value)[] parameters)
    {
        var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = sql;
        foreach (var (name, value) in parameters)
            command.Parameters.AddWithValue(name, value);

        return command;
    }

    private sealed record StoredLine(Guid ProductId, string Name, int Quantity, int SentQuantity, long PriceCents, bool SendToKitchen);
}
