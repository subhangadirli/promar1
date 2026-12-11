namespace Promar.Contracts;

public sealed record AuthStatusDto(bool SetupRequired);

public sealed record LoginRequest(string Login, string Password);

public sealed record BootstrapSetupRequest(string EmployeeName, string Login, string Password, string? Pin = null);

public sealed record AuthUserDto(
    Guid UserId, int Serial, Guid EmployeeId, string EmployeeName, Guid RoleId, string RoleName,
    string AccessMode, string Login, string[] Permissions);

public sealed record AuthSessionDto(string Token, DateTimeOffset ExpiresAt, AuthUserDto User);
