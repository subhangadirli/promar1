namespace Promar.Contracts;

public sealed record ProductDto(
    Guid Id, string Name, string Category, decimal Price, bool SendToKitchen, bool Active);

public sealed record SaveProductRequest(
    string Name, string Category, decimal Price, bool SendToKitchen, bool Active);

public sealed record SaleLineDto(Guid ProductId, string Name, int Quantity, decimal UnitPrice);

public sealed record SaleDto(
    Guid Id, int TableId, DateTimeOffset ClosedAt, decimal Total, string PaymentMethod, SaleLineDto[] Lines,
    Guid? WaiterId = null, string? WaiterName = null);
