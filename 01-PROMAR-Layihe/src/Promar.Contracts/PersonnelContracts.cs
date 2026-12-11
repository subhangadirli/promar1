namespace Promar.Contracts;

public static class PermissionKeys
{
    public const string PosHall = "pos.hall";
    public const string PosOrder = "pos.order";
    public const string PosUsers = "pos.users";
    public const string PosHallEditor = "pos.hall-editor";
    public const string PosCurrentSales = "pos.current-sales";
    public const string PosXReport = "pos.x-report";
    public const string PosZReport = "pos.z-report";
    public const string PosClosedOrders = "pos.closed-orders";
    public const string PosCancelHistory = "pos.cancel-history";
    public const string PosMonthlySales = "pos.monthly-sales";
    public const string PosCancelSentItem = "pos.cancel_sent_item";
    public const string PosApproveCancel = "pos.approve_cancel";

    public const string BoProducts = "bo.products";
    public const string BoReady = "bo.ready";
    public const string BoProduction = "bo.production";
    public const string BoRaw = "bo.raw";
    public const string BoEmployees = "bo.employees";
    public const string BoUsers = "bo.users";
    public const string BoRoles = "bo.roles";
    public const string BoEquipment = "bo.equipment";
    public const string BoDatabase = "bo.database";
    public const string BoReportPurchases = "bo.report-purchases";
    public const string BoReportSales = "bo.report-sales";
    public const string BoReportProduction = "bo.report-production";
    public const string BoReportStock = "bo.report-stock";

    public static readonly string[] All =
    [
        PosHall, PosOrder, PosUsers, PosHallEditor, PosCurrentSales,
        PosXReport, PosZReport, PosClosedOrders, PosCancelHistory, PosMonthlySales,
        PosCancelSentItem, PosApproveCancel,
        BoProducts, BoReady, BoProduction, BoRaw,
        BoEmployees, BoUsers, BoRoles,
        BoEquipment, BoDatabase,
        BoReportPurchases, BoReportSales, BoReportProduction, BoReportStock
    ];

    private static readonly HashSet<string> ValidSet = new(All, StringComparer.Ordinal);

    public static bool IsValid(string? key) => !string.IsNullOrEmpty(key) && ValidSet.Contains(key);

    public static string[]? TryNormalize(IEnumerable<string>? keys)
    {
        if (keys is null)
            return [];

        var selected = new HashSet<string>(StringComparer.Ordinal);
        foreach (var key in keys)
        {
            if (string.IsNullOrWhiteSpace(key) || !ValidSet.Contains(key))
                return null;
            selected.Add(key);
        }

        return All.Where(selected.Contains).ToArray();
    }
}

public static class AccessModes
{
    public const string Pos = "pos";
    public const string BackOffice = "backoffice";
    public const string Both = "both";

    public static bool IsValid(string? mode) => mode is Pos or BackOffice or Both;
    public static bool AllowsPos(string? mode) => mode is Pos or Both;
    public static bool AllowsBackOffice(string? mode) => mode is BackOffice or Both;
}

public sealed record RoleDto(Guid Id, string Name, string[] Permissions);

public sealed record SaveRoleRequest(string Name, string[] Permissions);

public sealed record EmployeeDto(
    Guid Id, int Serial, string Name, string Job, string Department, string Phone, bool Active);

public sealed record SaveEmployeeRequest(
    string Name, string Job, string? Department, string? Phone, bool Active);

public sealed record UserDto(
    Guid Id, int Serial, Guid EmployeeId, string EmployeeName, Guid RoleId, string RoleName,
    string AccessMode, string Login, bool HasPassword, bool HasPin, bool Active);

public sealed record SaveUserRequest(
    Guid EmployeeId, Guid RoleId, string AccessMode, string? Login, string? Password, string? Pin, bool Active);

public sealed record PosRoleSyncDto(Guid Id, string Name, string[] Permissions);

public sealed record PosUserSyncDto(
    Guid UserId, Guid EmployeeId, string EmployeeName, Guid RoleId, string RoleName, string PinHash, bool Active);

public sealed record PosStaffSnapshotDto(PosRoleSyncDto[] Roles, PosUserSyncDto[] Users);

public sealed record PosStaffMemberDto(
    Guid UserId, Guid EmployeeId, string EmployeeName, Guid RoleId, string RoleName, string[] Permissions, bool Active);
