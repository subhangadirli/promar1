using System.IO;
using System.Text.Json;
using System.Windows;
using Microsoft.Web.WebView2.Core;

namespace Promar.BackOffice.Desktop;

public partial class MainWindow : Window
{
    private Uri? startUri;
    private bool initializing;

    public MainWindow() => InitializeComponent();

    private async void InitializeBrowser(object sender, RoutedEventArgs e) => await OpenAsync();
    private async void Retry(object sender, RoutedEventArgs e) => await OpenAsync();

    private async Task OpenAsync()
    {
        if (initializing) return;
        var address = ResolveBackOfficeUrl() ?? "http://127.0.0.1:5173/";
        if (!Uri.TryCreate(address, UriKind.Absolute, out var configured) || !string.IsNullOrEmpty(configured.UserInfo) ||
            (configured.Scheme != Uri.UriSchemeHttps && !(configured.Scheme == Uri.UriSchemeHttp && configured.IsLoopback)))
        {
            ShowStatus("Back-office üçün HTTPS ünvanı təyin edin. Lokal sınaqda 127.0.0.1 ünvanı istifadə edilə bilər.");
            return;
        }

        startUri = configured;
        initializing = true;
        ShowStatus("Back-office açılır…", retry: false);
        try
        {
            var webView = Browser.CoreWebView2;
            if (webView is null)
            {
                var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "PROMAR", "BackOffice", "WebView2");
                var environment = await CoreWebView2Environment.CreateAsync(userDataFolder: profile);
                await Browser.EnsureCoreWebView2Async(environment);
                webView = Browser.CoreWebView2 ?? throw new InvalidOperationException("WebView2 initialization failed.");
                webView.Settings.AreDevToolsEnabled = false;
                webView.Settings.AreHostObjectsAllowed = false;
                webView.Settings.IsWebMessageEnabled = false;
                webView.Settings.IsPasswordAutosaveEnabled = false;
                webView.NewWindowRequested += (_, args) => args.Handled = true;
                webView.NavigationStarting += CheckOrigin;
                webView.NavigationCompleted += NavigationCompleted;
            }
            webView.Navigate(configured.AbsoluteUri);
        }
        catch (Exception)
        {
            ShowStatus("Back-office pəncərəsi açıla bilmədi. Microsoft Edge WebView2 Runtime və proqram ünvanını yoxlayın.");
        }
        finally
        {
            initializing = false;
        }
    }

    private void CheckOrigin(object? sender, CoreWebView2NavigationStartingEventArgs e)
    {
        e.Cancel = startUri is null || !Uri.TryCreate(e.Uri, UriKind.Absolute, out var target) ||
            !string.Equals(startUri.Scheme, target.Scheme, StringComparison.OrdinalIgnoreCase) ||
            !string.Equals(startUri.IdnHost, target.IdnHost, StringComparison.OrdinalIgnoreCase) ||
            startUri.Port != target.Port || !string.IsNullOrEmpty(target.UserInfo);
    }

    private void NavigationCompleted(object? sender, CoreWebView2NavigationCompletedEventArgs e)
    {
        if (e.IsSuccess && e.HttpStatusCode is >= 200 and < 400)
        {
            StatusPanel.Visibility = Visibility.Collapsed;
            Browser.Visibility = Visibility.Visible;
        }
        else if (e.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled)
        {
            ShowStatus("Back-office ilə əlaqə qurulmadı. Server ünvanını və bağlantını yoxlayın.");
        }
    }

    private void ShowStatus(string text, bool retry = true)
    {
        Browser.Visibility = Visibility.Hidden;
        StatusText.Text = text;
        StatusPanel.Visibility = Visibility.Visible;
        RetryButton.Visibility = retry ? Visibility.Visible : Visibility.Collapsed;
    }

    private static string? ResolveBackOfficeUrl()
    {
        var fromEnv = Environment.GetEnvironmentVariable("PROMAR_BACKOFFICE_URL");
        if (!string.IsNullOrWhiteSpace(fromEnv))
            return fromEnv.Trim();

        string[] candidates =
        [
            Path.Combine(AppContext.BaseDirectory, "client-config.json"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "PROMAR", "POS", "client-config.json")
        ];
        foreach (var path in candidates)
        {
            if (!File.Exists(path))
                continue;
            try
            {
                var config = JsonSerializer.Deserialize<ClientConfigFile>(File.ReadAllText(path),
                    new JsonSerializerOptions(JsonSerializerDefaults.Web));
                if (!string.IsNullOrWhiteSpace(config?.BackOfficeUrl))
                    return config.BackOfficeUrl.Trim();
            }
            catch
            {
                // Ignore malformed optional config file and fall back to default.
            }
        }
        return null;
    }

    private sealed record ClientConfigFile(string? PosUrl, string? LocalKey, string? BackOfficeUrl);
}
