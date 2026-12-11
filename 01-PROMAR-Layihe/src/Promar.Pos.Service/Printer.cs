using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Text;

namespace Promar.Pos.Service;

internal static class EscPosReceipt
{
    private const int Columns = 42;
    private static readonly CultureInfo Azerbaijani = CultureInfo.GetCultureInfo("az-Latn-AZ");

    public static byte[] Kitchen(Guid id, string table, IReadOnlyList<(PrintItemDto Item, bool Increment)> items, bool isAdditional, string? waiterName = null)
    {
        var text = Header(id, table, isAdditional ? "Əlavə sifariş" : "Mətbəx sifarişi", waiterName);
        foreach (var (item, increment) in items)
            AddLine(text, item.Name, $"{(increment ? "+" : "")}{item.Quantity} eded");

        return Wrap(text);
    }

    public static byte[] KitchenCancellation(
        Guid id, string table, IReadOnlyList<PrintItemDto> items, string reason,
        string actorName, string? approverName, bool wholeOrder)
    {
        var text = Header(id, table, wholeOrder ? "Sifariş ləğvi" : "Mətbəx ləğvi", actorName);
        if (!string.IsNullOrWhiteSpace(approverName))
            text.Append("Tesdiq: ").AppendLine(ToAscii(approverName));
        text.Append("Sebeb: ").AppendLine(ToAscii(reason));
        text.Append('-', Columns).Append('\n');
        foreach (var item in items)
            AddLine(text, item.Name, $"-{item.Quantity} eded");

        return Wrap(text);
    }

    public static byte[] Bill(Guid id, string table, OrderDto order, string? waiterName = null)
    {
        var text = Header(id, table, "Müştəri hesabı", waiterName ?? order.WaiterName);
        foreach (var line in order.Lines)
            AddLine(text, $"{line.Quantity} × {line.Name}", Amount(line.Quantity * line.UnitPrice));

        text.Append('-', Columns).Append('\n');
        AddLine(text, "Yekun", Amount(order.Total));
        return Wrap(text);
    }

    private static StringBuilder Header(Guid id, string table, string heading, string? waiterName = null)
    {
        // The receipt uses only printer-supported ASCII. ESC/POS encoding varies by model.
        var builder = new StringBuilder().Append("PROMAR  ").AppendLine(ToAscii(heading))
            .AppendLine(ToAscii(table));
        if (!string.IsNullOrWhiteSpace(waiterName))
            builder.Append("Ofisiant: ").AppendLine(ToAscii(waiterName));
        return builder.AppendLine($"No {id.ToString("N")[..10]}")
            .Append('-', Columns).Append('\n');
    }

    private static string Amount(decimal amount) => $"{amount.ToString("N2", Azerbaijani)} AZN";

    private static void AddLine(StringBuilder text, string label, string value)
    {
        label = ToAscii(label);
        value = ToAscii(value);
        var labelWidth = Columns - value.Length - 1;
        while (label.Length > labelWidth)
        {
            var split = label.LastIndexOf(' ', labelWidth);
            if (split < 1)
                split = labelWidth;
            text.AppendLine(label[..split]);
            label = label[split..].TrimStart();
        }

        text.Append(label.PadRight(labelWidth)).Append(' ').AppendLine(value);
    }

    private static string ToAscii(string text)
    {
        var normalized = text.Replace('ə', 'e').Replace('Ə', 'E').Replace('ı', 'i').Replace('×', 'x')
            .Normalize(NormalizationForm.FormD);
        var result = new StringBuilder(normalized.Length);
        foreach (var character in normalized)
        {
            if (character >= ' ' && character <= '~')
                result.Append(character);
            else if (char.IsWhiteSpace(character))
                result.Append(' ');
            else if (!char.IsControl(character) && CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
                result.Append('?');
        }

        return result.ToString();
    }

    private static byte[] Wrap(StringBuilder text)
    {
        using var bytes = new MemoryStream();
        bytes.Write([0x1b, 0x40]); // Initialize.
        bytes.Write(Encoding.ASCII.GetBytes(text.ToString().Replace("\r\n", "\n", StringComparison.Ordinal)));
        bytes.Write([0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x42, 0]); // Feed and cut.
        return bytes.ToArray();
    }
}

internal sealed class PrinterTransport(PosOptions options, ILogger<PrinterTransport> logger)
{
    private readonly IPEndPoint? _kitchen = ParseEndpoint(options.KitchenPrinter, "Mətbəx", logger);
    private readonly IPEndPoint? _bill = ParseEndpoint(options.BillPrinter, "Hesab", logger);

    public bool KitchenConfigured => _kitchen is not null;
    public bool BillConfigured => _bill is not null;
    public bool IsConfigured(string kind) => kind == "kitchen" ? KitchenConfigured : BillConfigured;

    public async Task<PrintDelivery> TransmitAsync(PrintWork work, CancellationToken cancellationToken)
    {
        var endpoint = work.Kind == "kitchen" ? _kitchen : _bill;
        if (endpoint is null)
            return PrintDelivery.NotSent;

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(TimeSpan.FromSeconds(5));
        using var client = new TcpClient(AddressFamily.InterNetwork);
        try
        {
            await client.ConnectAsync(endpoint, timeout.Token);
        }
        catch (Exception error) when (error is SocketException or OperationCanceledException or IOException)
        {
            return PrintDelivery.NotSent;
        }

        try
        {
            await using var stream = client.GetStream();
            await stream.WriteAsync(work.Payload, timeout.Token);
            await stream.FlushAsync(timeout.Token);
            return PrintDelivery.Transmitted;
        }
        catch (Exception error) when (error is SocketException or OperationCanceledException or IOException or InvalidOperationException)
        {
            // Connection was open. The printer may have received bytes before the error.
            return PrintDelivery.Uncertain;
        }
    }

    private static IPEndPoint? ParseEndpoint(PrinterOptions printer, string name, ILogger logger)
    {
        if (string.IsNullOrWhiteSpace(printer.IpAddress))
            return null;
        if (printer.Port is < 1 or > 65535 || !IPAddress.TryParse(printer.IpAddress, out var address) ||
            address.AddressFamily != AddressFamily.InterNetwork || !IsLocalAddress(address))
        {
            logger.LogWarning("{Printer} printeri üçün lokal IPv4 ünvanı və etibarlı port göstərilməlidir.", name);
            return null;
        }

        return new IPEndPoint(address, printer.Port);
    }

    private static bool IsLocalAddress(IPAddress address)
    {
        var parts = address.GetAddressBytes();
        return IPAddress.IsLoopback(address) || parts[0] == 10 ||
            (parts[0] == 172 && parts[1] is >= 16 and <= 31) ||
            (parts[0] == 192 && parts[1] == 168) ||
            (parts[0] == 169 && parts[1] == 254);
    }
}

internal enum PrintDelivery { Transmitted, NotSent, Uncertain }

internal sealed class PrintWorker(PosStore store, PrinterTransport transport, ILogger<PrintWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                await Task.WhenAll(ProcessAsync("kitchen", transport.KitchenConfigured, stoppingToken),
                    ProcessAsync("bill", transport.BillConfigured, stoppingToken));
            }
            catch (Exception error) when (error is not OperationCanceledException)
            {
                logger.LogError(error, "Çap növbəsi müvəqqəti işlənmədi.");
            }
        }
    }

    private async Task ProcessAsync(string kind, bool configured, CancellationToken cancellationToken)
    {
        if (!configured || store.ClaimPrint(kind) is not { } work)
            return;

        var delivery = await transport.TransmitAsync(work, cancellationToken);
        if (delivery == PrintDelivery.Transmitted)
            store.FinishPrint(work, "sent");
        else if (delivery == PrintDelivery.Uncertain)
            store.FinishPrint(work, "uncertain");
        else if (work.Attempts >= 5)
            store.FinishPrint(work, "failed");
        else
            store.FinishPrint(work, "queued", delaySeconds: 5 * work.Attempts);
    }
}
