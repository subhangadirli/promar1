using System.Security.Cryptography;
using System.Text;

namespace Promar.Contracts;

public static class SecretHash
{
    private const string Prefix = "pbkdf2-sha256";
    private const int SaltLength = 16;
    private const int HashLength = 32;
    private const int MinIterations = 10_000;
    private const int MaxIterations = 1_000_000;
    private const int PasswordIterations = 100_000;
    private const int PinIterations = 50_000;

    public static string HashPassword(string password) => Hash(password, PasswordIterations);

    public static string HashPin(string pin) => Hash(pin, PinIterations);

    public static bool IsValidFormat(string? encoded) => TryParse(encoded, out _, out _, out _);

    public static bool Verify(string? secret, string? encoded)
    {
        if (string.IsNullOrEmpty(secret) || secret.Length > 256)
            return false;
        if (!TryParse(encoded, out var iterations, out var salt, out var expectedHash))
            return false;

        var candidate = Rfc2898DeriveBytes.Pbkdf2(
            Encoding.UTF8.GetBytes(secret), salt, iterations, HashAlgorithmName.SHA256, expectedHash.Length);
        return CryptographicOperations.FixedTimeEquals(candidate, expectedHash);
    }

    private static string Hash(string secret, int iterations)
    {
        ArgumentException.ThrowIfNullOrEmpty(secret);
        var salt = RandomNumberGenerator.GetBytes(SaltLength);
        var derived = Rfc2898DeriveBytes.Pbkdf2(
            Encoding.UTF8.GetBytes(secret), salt, iterations, HashAlgorithmName.SHA256, HashLength);
        return $"{Prefix}${iterations}${Convert.ToBase64String(salt)}${Convert.ToBase64String(derived)}";
    }

    private static bool TryParse(string? encoded, out int iterations, out byte[] salt, out byte[] hash)
    {
        iterations = 0;
        salt = [];
        hash = [];
        if (string.IsNullOrWhiteSpace(encoded) || encoded.Length > 256)
            return false;

        var parts = encoded.Split('$');
        if (parts.Length != 4 || parts[0] != Prefix)
            return false;
        if (!int.TryParse(parts[1], out iterations) || iterations < MinIterations || iterations > MaxIterations)
            return false;

        try
        {
            salt = Convert.FromBase64String(parts[2]);
            hash = Convert.FromBase64String(parts[3]);
        }
        catch (FormatException)
        {
            return false;
        }

        return salt.Length == SaltLength && hash.Length == HashLength;
    }
}
