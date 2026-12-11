namespace Promar.Contracts;

public sealed record CancelItemRequest(
    int Quantity, string Reason, string? ManagerPin = null, Guid? OperationId = null);

public sealed record CancelOrderRequest(
    string Reason, string? ManagerPin = null, Guid? OperationId = null);

public sealed record CancellationItemDto(
    Guid ProductId, string Name, int Quantity, int SentQuantity, decimal UnitPrice);

public sealed record CancellationAuditDto(
    Guid Id, string Kind, int TableId, string TableName, DateTimeOffset CancelledAt, string Reason,
    Guid ActorUserId, string ActorName, Guid? ApproverUserId, string? ApproverName,
    decimal TotalAmount, CancellationItemDto[] Items);
