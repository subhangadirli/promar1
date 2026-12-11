using System.Text.Json;
using Npgsql;
using NpgsqlTypes;
using Promar.Contracts;

namespace Promar.Cloud.Api;

internal sealed class PostgresStore(NpgsqlDataSource dataSource)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public async Task InitializeAsync(CancellationToken ct)
    {
        await using var connection = await dataSource.OpenConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);
        await using var command = new NpgsqlCommand("""
            SELECT pg_advisory_xact_lock(1720341184);
            CREATE TABLE IF NOT EXISTS promar_products (
                id uuid PRIMARY KEY,
                name varchar(140) NOT NULL,
                category varchar(100) NOT NULL,
                price numeric(12,2) NOT NULL CHECK (price >= 0),
                send_to_kitchen boolean NOT NULL,
                active boolean NOT NULL,
                changed_at timestamptz NOT NULL DEFAULT now()
            );
            CREATE TABLE IF NOT EXISTS promar_sales (
                id uuid PRIMARY KEY,
                closed_at timestamptz NOT NULL,
                payload jsonb NOT NULL
            );
            CREATE INDEX IF NOT EXISTS promar_sales_closed_at_idx ON promar_sales (closed_at DESC, id);
            """, connection, transaction);
        await command.ExecuteNonQueryAsync(ct);
        await transaction.CommitAsync(ct);
    }

    public async Task<IReadOnlyList<ProductDto>> GetCatalogAsync(CancellationToken ct)
    {
        await using var command = dataSource.CreateCommand("""
            SELECT id, name, category, price, send_to_kitchen, active
            FROM promar_products ORDER BY category, name, id
            """);
        await using var reader = await command.ExecuteReaderAsync(ct);
        var items = new List<ProductDto>();
        while (await reader.ReadAsync(ct))
        {
            items.Add(new ProductDto(reader.GetGuid(0), reader.GetString(1), reader.GetString(2),
                reader.GetDecimal(3), reader.GetBoolean(4), reader.GetBoolean(5)));
        }
        return items;
    }

    public async Task<bool> SaveProductAsync(ProductDto product, bool create, CancellationToken ct)
    {
        var sql = create
            ? """
              INSERT INTO promar_products (id, name, category, price, send_to_kitchen, active)
              VALUES ($1, $2, $3, $4, $5, $6)
              """
            : """
              UPDATE promar_products
              SET name = $2, category = $3, price = $4, send_to_kitchen = $5, active = $6, changed_at = now()
              WHERE id = $1
              """;
        await using var command = dataSource.CreateCommand(sql);
        command.Parameters.Add(new NpgsqlParameter<Guid> { TypedValue = product.Id });
        command.Parameters.Add(new NpgsqlParameter<string> { TypedValue = product.Name });
        command.Parameters.Add(new NpgsqlParameter<string> { TypedValue = product.Category });
        command.Parameters.Add(new NpgsqlParameter<decimal> { TypedValue = product.Price });
        command.Parameters.Add(new NpgsqlParameter<bool> { TypedValue = product.SendToKitchen });
        command.Parameters.Add(new NpgsqlParameter<bool> { TypedValue = product.Active });
        return await command.ExecuteNonQueryAsync(ct) == 1;
    }

    public async Task<SaleWriteResult> AddSaleAsync(SaleDto sale, CancellationToken ct)
    {
        var payload = JsonSerializer.Serialize(sale, Json);
        await using var insert = dataSource.CreateCommand("""
            INSERT INTO promar_sales (id, closed_at, payload) VALUES ($1, $2, $3)
            ON CONFLICT (id) DO NOTHING
            """);
        insert.Parameters.Add(new NpgsqlParameter<Guid> { TypedValue = sale.Id });
        insert.Parameters.Add(new NpgsqlParameter<DateTimeOffset> { TypedValue = sale.ClosedAt });
        insert.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Jsonb, Value = payload });
        if (await insert.ExecuteNonQueryAsync(ct) == 1)
            return SaleWriteResult.Added;

        await using var check = dataSource.CreateCommand("SELECT payload = $2 FROM promar_sales WHERE id = $1");
        check.Parameters.Add(new NpgsqlParameter<Guid> { TypedValue = sale.Id });
        check.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Jsonb, Value = payload });
        return await check.ExecuteScalarAsync(ct) is true ? SaleWriteResult.Duplicate : SaleWriteResult.Conflict;
    }

    public async Task<IReadOnlyList<SaleDto>> GetSalesAsync(
        DateTimeOffset? from, DateTimeOffset? to, int limit, int offset, CancellationToken ct)
    {
        var conditions = new List<string>();
        var parameters = new List<NpgsqlParameter>();
        if (from.HasValue)
        {
            parameters.Add(new NpgsqlParameter<DateTimeOffset> { TypedValue = from.Value });
            conditions.Add($"closed_at >= ${parameters.Count}");
        }
        if (to.HasValue)
        {
            parameters.Add(new NpgsqlParameter<DateTimeOffset> { TypedValue = to.Value });
            conditions.Add($"closed_at <= ${parameters.Count}");
        }

        parameters.Add(new NpgsqlParameter<int> { TypedValue = limit });
        var limitPlaceholder = $"${parameters.Count}";
        parameters.Add(new NpgsqlParameter<int> { TypedValue = offset });
        var offsetPlaceholder = $"${parameters.Count}";

        var where = conditions.Count > 0 ? $"WHERE {string.Join(" AND ", conditions)} " : "";
        await using var command = dataSource.CreateCommand(
            $"SELECT payload FROM promar_sales {where}ORDER BY closed_at DESC, id LIMIT {limitPlaceholder} OFFSET {offsetPlaceholder}");
        foreach (var parameter in parameters)
            command.Parameters.Add(parameter);

        await using var reader = await command.ExecuteReaderAsync(ct);
        var items = new List<SaleDto>();
        while (await reader.ReadAsync(ct))
        {
            var sale = JsonSerializer.Deserialize<SaleDto>(reader.GetString(0), Json);
            if (sale is not null) items.Add(sale);
        }
        return items;
    }
}

internal enum SaleWriteResult { Added, Duplicate, Conflict }
