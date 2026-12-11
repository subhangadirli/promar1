namespace Promar.Contracts;

public static class ProductTypes
{
    public const string Ready = "Hazır məhsul";
    public const string Production = "İstehsal";
    public const string Raw = "Xammal";

    public const string LegacyProduction = "Yemək / içki (reseptli)";
    public const string LegacySemiFinished = "Yarımfabrikat";

    public static readonly string[] All = [Ready, Production, Raw];

    public static string Normalize(string? value)
    {
        var trimmed = value?.Trim();
        if (string.Equals(trimmed, LegacyProduction, StringComparison.Ordinal) ||
            string.Equals(trimmed, LegacySemiFinished, StringComparison.Ordinal) ||
            string.Equals(trimmed, Production, StringComparison.Ordinal))
            return Production;

        if (string.Equals(trimmed, Raw, StringComparison.Ordinal))
            return Raw;

        return Ready;
    }
}

public sealed record RecipeIngredientDto(
    string Name,
    string Unit = "",
    string Brutto = "",
    string Netto = "");

public sealed record ProductDto(
    Guid Id,
    string Name,
    string Category,
    decimal Price,
    bool SendToKitchen,
    bool Active,
    int Serial = 0,
    string Artikul = "",
    string ProductType = ProductTypes.Ready,
    string Unit = "",
    string Warehouse = "",
    string Printer = "inherit",
    string? Photo = null,
    bool HasPhoto = false,
    RecipeIngredientDto[]? Recipe = null);

public sealed record SaveProductRequest(
    string Name,
    string Category,
    decimal Price,
    bool SendToKitchen,
    bool Active,
    string? Artikul = null,
    string? ProductType = null,
    string? Unit = null,
    string? Warehouse = null,
    string? Printer = null,
    string? Photo = null,
    RecipeIngredientDto[]? Recipe = null);

public sealed record ProductGroupDto(
    Guid Id,
    string Name,
    int SortOrder,
    string Printer = "",
    int ProductCount = 0);

public sealed record SaveProductGroupRequest(
    string Name,
    string? Printer = null);

public sealed record ReorderProductGroupsRequest(Guid[] Ids);

public sealed record SaleLineDto(Guid ProductId, string Name, int Quantity, decimal UnitPrice);

public sealed record SaleDto(
    Guid Id, int TableId, DateTimeOffset ClosedAt, decimal Total, string PaymentMethod, SaleLineDto[] Lines,
    Guid? WaiterId = null, string? WaiterName = null);
