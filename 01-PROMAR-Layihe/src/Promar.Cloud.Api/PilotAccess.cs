using System.Net;
using System.Security.Cryptography;
using System.Text;

namespace Promar.Cloud.Api;

[Flags]
internal enum Access { Admin = 1, Pos = 2 }

internal sealed class PilotAccess(string? adminKey, string? posKey, bool development)
{
    public RouteHandlerBuilder Protect(RouteHandlerBuilder route, Access access)
    {
        return route.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            var provided = http.Request.Headers["X-Promar-Key"];
            var loopback = http.Connection.RemoteIpAddress is { } ip && IPAddress.IsLoopback(ip);
            bool Allowed(Access role, string? expected) => access.HasFlag(role) &&
                (string.IsNullOrWhiteSpace(expected)
                    ? development && loopback
                    : provided.Count == 1 && Matches(provided[0], expected));

            if (Allowed(Access.Admin, adminKey) || Allowed(Access.Pos, posKey))
                return await next(context);

            return Results.Problem(statusCode: StatusCodes.Status401Unauthorized,
                title: "Bu əməliyyat üçün giriş açarı tələb olunur.");
        });
    }

    private static bool Matches(string? supplied, string expected)
    {
        if (string.IsNullOrEmpty(supplied) || supplied.Length > 512) return false;
        var candidateHash = SHA256.HashData(Encoding.UTF8.GetBytes(supplied));
        var expectedHash = SHA256.HashData(Encoding.UTF8.GetBytes(expected));
        return CryptographicOperations.FixedTimeEquals(candidateHash, expectedHash);
    }
}
