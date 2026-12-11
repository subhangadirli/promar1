using System.Collections.Concurrent;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using Promar.Contracts;

namespace Promar.Cloud.Api;

[Flags]
internal enum Access { Admin = 1, Pos = 2 }

internal sealed class PilotAccess(string? adminKey, string? posKey, bool development)
{
    public const string SessionCookieName = "promar_session";
    public const string UserItemKey = "PromarAuthUser";

    public RouteHandlerBuilder Protect(RouteHandlerBuilder route, Access access, params string[] anyPermission)
    {
        return route.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            var ct = http.RequestAborted;
            var store = http.RequestServices.GetRequiredService<PostgresStore>();

            if (access.HasFlag(Access.Admin))
            {
                var (token, fromCookie) = ExtractSessionToken(http.Request);
                if (token is not null)
                {
                    if (fromCookie && !HttpMethods.IsGet(http.Request.Method) &&
                        !HttpMethods.IsHead(http.Request.Method) && !HttpMethods.IsOptions(http.Request.Method) &&
                        !string.Equals(http.Request.Headers["X-Promar-Client"].ToString(), "backoffice", StringComparison.Ordinal))
                    {
                        return Results.Json(new { message = "Sorğu təhlükəsizlik başlığı tələb edir." },
                            statusCode: StatusCodes.Status403Forbidden);
                    }

                    var user = await store.ValidateSessionAsync(token, ct);
                    if (user is null)
                    {
                        return Results.Json(new { message = "Sessiya müddəti bitib və ya etibarsızdır. Yenidən daxil olun." },
                            statusCode: StatusCodes.Status401Unauthorized);
                    }

                    if (anyPermission.Length > 0 && !HasAnyPermission(user, anyPermission))
                    {
                        return Results.Json(new { message = "Bu əməliyyat üçün rolunuzun icazəsi yoxdur." },
                            statusCode: StatusCodes.Status403Forbidden);
                    }

                    http.Items[UserItemKey] = user;
                    return await next(context);
                }
            }

            var provided = http.Request.Headers["X-Promar-Key"];
            var loopback = http.Connection.RemoteIpAddress is { } ip && IPAddress.IsLoopback(ip);
            bool Allowed(Access role, string? expected) => access.HasFlag(role) &&
                (string.IsNullOrWhiteSpace(expected)
                    ? development && loopback
                    : provided.Count == 1 && Matches(provided[0], expected));

            if (Allowed(Access.Admin, adminKey) || Allowed(Access.Pos, posKey))
                return await next(context);

            return Results.Json(new { message = "Bu əməliyyat üçün giriş tələb olunur." },
                statusCode: StatusCodes.Status401Unauthorized);
        });
    }

    public RouteHandlerBuilder ProtectSession(RouteHandlerBuilder route)
    {
        return route.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            var (token, _) = ExtractSessionToken(http.Request);
            if (token is null)
            {
                return Results.Json(new { message = "Aktiv istifadəçi sessiyası yoxdur." },
                    statusCode: StatusCodes.Status401Unauthorized);
            }

            var store = http.RequestServices.GetRequiredService<PostgresStore>();
            var user = await store.ValidateSessionAsync(token, http.RequestAborted);
            if (user is null)
            {
                return Results.Json(new { message = "Sessiya müddəti bitib və ya etibarsızdır." },
                    statusCode: StatusCodes.Status401Unauthorized);
            }

            http.Items[UserItemKey] = user;
            return await next(context);
        });
    }

    public bool CanBootstrapSetup(HttpContext http)
    {
        if (string.IsNullOrWhiteSpace(adminKey))
            return development && http.Connection.RemoteIpAddress is { } ip && IPAddress.IsLoopback(ip);

        var provided = http.Request.Headers["X-Promar-Key"];
        return provided.Count == 1 && Matches(provided[0], adminKey);
    }

    public static (string? Token, bool FromCookie) ExtractSessionToken(HttpRequest request)
    {
        var authHeader = request.Headers.Authorization;
        if (authHeader.Count == 1 && authHeader[0] is { } value &&
            value.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            var bearer = value["Bearer ".Length..].Trim();
            if (bearer.Length is > 0 and <= 256)
                return (bearer, false);
        }

        if (request.Cookies.TryGetValue(SessionCookieName, out var cookie) &&
            !string.IsNullOrWhiteSpace(cookie) && cookie.Length <= 256)
        {
            return (cookie.Trim(), true);
        }

        return (null, false);
    }

    public static void SetSessionCookie(HttpContext http, AuthSessionDto session)
    {
        http.Response.Cookies.Append(SessionCookieName, session.Token, new CookieOptions
        {
            HttpOnly = true,
            Secure = http.Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Path = "/api",
            Expires = session.ExpiresAt,
            IsEssential = true
        });
    }

    public static void ClearSessionCookie(HttpContext http)
    {
        http.Response.Cookies.Delete(SessionCookieName, new CookieOptions
        {
            HttpOnly = true,
            Secure = http.Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Path = "/api"
        });
    }

    private static bool HasAnyPermission(AuthUserDto user, string[] requiredAny)
    {
        foreach (var permission in requiredAny)
        {
            if (Array.IndexOf(user.Permissions, permission) >= 0)
                return true;
        }
        return false;
    }

    private static bool Matches(string? supplied, string expected)
    {
        if (string.IsNullOrEmpty(supplied) || supplied.Length > 512) return false;
        var candidateHash = SHA256.HashData(Encoding.UTF8.GetBytes(supplied));
        var expectedHash = SHA256.HashData(Encoding.UTF8.GetBytes(expected));
        return CryptographicOperations.FixedTimeEquals(candidateHash, expectedHash);
    }
}

internal sealed class AuthRateLimiter(int maxFailures = 10, int windowMinutes = 15)
{
    private readonly TimeSpan _window = TimeSpan.FromMinutes(windowMinutes);
    private readonly ConcurrentDictionary<string, Queue<DateTimeOffset>> _failures = new(StringComparer.Ordinal);
    private readonly Lock _lock = new();

    public bool IsBlocked(string key, out int retryAfterSeconds)
    {
        var now = DateTimeOffset.UtcNow;
        lock (_lock)
        {
            retryAfterSeconds = 0;
            if (!_failures.TryGetValue(key, out var queue))
                return false;

            Prune(queue, now);
            if (queue.Count < maxFailures)
                return false;

            var oldest = queue.Peek();
            var remaining = (oldest + _window) - now;
            retryAfterSeconds = Math.Max(1, (int)Math.Ceiling(remaining.TotalSeconds));
            return true;
        }
    }

    public void RecordFailure(string key)
    {
        var now = DateTimeOffset.UtcNow;
        lock (_lock)
        {
            var queue = _failures.GetOrAdd(key, _ => new Queue<DateTimeOffset>());
            Prune(queue, now);
            queue.Enqueue(now);

            if (_failures.Count > 5_000)
            {
                foreach (var pair in _failures)
                {
                    Prune(pair.Value, now);
                    if (pair.Value.Count == 0)
                        _failures.TryRemove(pair.Key, out _);
                }
            }
        }
    }

    public void Reset(string key)
    {
        lock (_lock)
            _failures.TryRemove(key, out _);
    }

    private void Prune(Queue<DateTimeOffset> queue, DateTimeOffset now)
    {
        var cutoff = now - _window;
        while (queue.Count > 0 && queue.Peek() < cutoff)
            queue.Dequeue();
    }
}
