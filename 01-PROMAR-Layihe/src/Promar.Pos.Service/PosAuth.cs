using System.Collections.Concurrent;

namespace Promar.Pos.Service;

internal sealed class PinRateLimiter(int maxFailures = 6, int windowMinutes = 5)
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
            retryAfterSeconds = Math.Max(1, (int)Math.Ceiling(((oldest + _window) - now).TotalSeconds));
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
