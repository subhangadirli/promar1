using System.IO;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using Promar.Contracts;

namespace Promar.Pos.Wpf;

public partial class MainWindow : Window
{
    private const int MinPinLength = 4;
    private const int MaxPinLength = 8;

    private readonly PosApi _api = new();
    private readonly DispatcherTimer _clockTimer = new() { Interval = TimeSpan.FromSeconds(1) };
    private readonly StringBuilder _pinBuffer = new(MaxPinLength);
    private readonly StringBuilder _managerPinBuffer = new(MaxPinLength);
    private readonly string _pendingPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PROMAR", "pending-checkout.json");
    private Product[] _catalog = [];
    private Table? _table;
    private Order? _order;
    private string? _category;
    private bool _allProducts;
    private bool _operationsOpen;
    private bool _busy;
    private bool _staffConfigured;
    private bool _menuOpenedFromPin;
    private bool _menuShowsCancellations;
    private PosStaffMemberDto? _activeStaff;
    private OrderLine? _cancelLine;
    private bool _cancelWholeOrder;
    private int _cancelQuantity = 1;
    private bool _requireManagerPin;
    private Guid _cancelOperationId;
    private PendingCheckout? _pendingCheckout;
    private bool _pendingCheckoutRejected;
    private string _paymentMethod = "cash";

    public MainWindow()
    {
        InitializeComponent();
        _clockTimer.Tick += (_, _) => UpdateClock();
        UpdateClock();
        UpdatePinDisplay();
    }

    private async void WindowLoaded(object sender, RoutedEventArgs e)
    {
        UpdateClock();
        _clockTimer.Start();

        await RunAsync(async () =>
        {
            var recoveredNotice = await LoadPendingCheckoutAsync();
            var status = await _api.AuthStatusAsync();
            _staffConfigured = status.StaffConfigured;
            UpdateHeaderState();

            if (_staffConfigured)
            {
                ShowPinView();
                if (recoveredNotice is not null)
                    ShowStatus(recoveredNotice, true);
                return;
            }

            ShowHallView();
            await RefreshHallAsync();
            if (recoveredNotice is not null)
                ShowStatus(recoveredNotice, true);
        });
    }

    private void WindowClosed(object? sender, EventArgs e) => _clockTimer.Stop();

    private void UpdateClock()
    {
        var now = DateTime.Now;
        PinClockText.Text = now.ToString("HH:mm");
        PinDateText.Text = now.ToString("dd.MM.yyyy");
    }

    private void ShowPinView(string? errorMessage = null)
    {
        _menuOpenedFromPin = false;
        OrderView.Visibility = Visibility.Collapsed;
        HallMenu.Visibility = Visibility.Collapsed;
        HallView.Visibility = Visibility.Collapsed;
        CheckoutOverlay.Visibility = Visibility.Collapsed;
        CancelOverlay.Visibility = Visibility.Collapsed;
        OrderView.IsEnabled = true;
        PinView.Visibility = Visibility.Visible;
        _pinBuffer.Clear();
        _managerPinBuffer.Clear();
        _cancelLine = null;
        _cancelWholeOrder = false;
        UpdatePinDisplay(errorMessage);
        UpdateHeaderState();
    }

    private void ShowHallView()
    {
        _menuOpenedFromPin = false;
        PinView.Visibility = Visibility.Collapsed;
        OrderView.Visibility = Visibility.Collapsed;
        HallMenu.Visibility = Visibility.Collapsed;
        HallView.Visibility = Visibility.Visible;
        UpdateHeaderState();
    }

    private void UpdateHeaderState()
    {
        if (_activeStaff is not null)
        {
            WaiterHeaderText.Text = $"{_activeStaff.EmployeeName} · {_activeStaff.RoleName}";
            WaiterHeaderText.Foreground = Brush("Ink");
            LockButton.Visibility = Visibility.Visible;
        }
        else if (_staffConfigured)
        {
            WaiterHeaderText.Text = "POS";
            WaiterHeaderText.Foreground = Brush("Muted");
            LockButton.Visibility = Visibility.Visible;
        }
        else
        {
            WaiterHeaderText.Text = "Pilot rejimi (heyət sinxronlaşdırılmayıb)";
            WaiterHeaderText.Foreground = Brush("Muted");
            LockButton.Visibility = Visibility.Collapsed;
        }
    }

    private void UpdateOrderSubtitle(Order? order)
    {
        var waiter = !string.IsNullOrWhiteSpace(order?.WaiterName) ? order.WaiterName : _activeStaff?.EmployeeName;
        OrderSubtitle.Text = string.IsNullOrWhiteSpace(waiter) ? "Zal · Sifariş" : $"Zal · {waiter}";
    }

    private static string FormatMaskedDots(int count)
    {
        var slots = Math.Max(MinPinLength, count);
        var dots = new StringBuilder(slots * 3);
        for (var i = 0; i < slots; i++)
        {
            if (i > 0)
                dots.Append("  ");
            dots.Append(i < count ? '●' : '○');
        }
        return dots.ToString();
    }

    private void UpdatePinDisplay(string? errorMessage = null)
    {
        var count = _pinBuffer.Length;
        PinDotsText.Text = FormatMaskedDots(count);
        PinDotsText.Foreground = Brush(count > 0 ? "Blue" : "Muted");
        PinErrorText.Text = errorMessage ?? "";
        var hasError = !string.IsNullOrWhiteSpace(errorMessage);
        PinReadoutBorder.BorderBrush = Brush(hasError ? "Danger" : count > 0 ? "Blue" : "Line");
    }

    private void AppendPinDigit(char digit)
    {
        if (_busy || _pinBuffer.Length >= MaxPinLength)
            return;
        _pinBuffer.Append(digit);
        UpdatePinDisplay();
    }

    private void ClearPinCore()
    {
        if (_busy)
            return;
        _pinBuffer.Clear();
        UpdatePinDisplay();
    }

    private void BackspacePinCore()
    {
        if (_busy || _pinBuffer.Length == 0)
            return;
        _pinBuffer.Length--;
        UpdatePinDisplay();
    }

    private void PinDigitClick(object sender, RoutedEventArgs e)
    {
        if (sender is Button { Tag: string text } && text.Length == 1 && char.IsAsciiDigit(text[0]))
            AppendPinDigit(text[0]);
    }

    private void ClearPin(object sender, RoutedEventArgs e) => ClearPinCore();
    private void BackspacePin(object sender, RoutedEventArgs e) => BackspacePinCore();

    private async void SubmitPin(object sender, RoutedEventArgs e) => await SubmitPinAsync();

    private async Task SubmitPinAsync()
    {
        if (_busy)
            return;

        if (_pinBuffer.Length < MinPinLength || _pinBuffer.Length > MaxPinLength)
        {
            UpdatePinDisplay("PIN kod 4–8 rəqəmdən ibarət olmalıdır.");
            return;
        }

        var pin = _pinBuffer.ToString();
        await RunAsync(async () =>
        {
            PosSessionDto session;
            try
            {
                session = await _api.PinLoginAsync(pin);
            }
            catch (PosResponseException error)
            {
                _pinBuffer.Clear();
                UpdatePinDisplay(error.Message);
                return;
            }
            catch (Exception error) when (error is HttpRequestException or TaskCanceledException)
            {
                _pinBuffer.Clear();
                UpdatePinDisplay("Yerli POS servisi cavab vermir. Servis və sinxronizasiya bölməsini yoxlayın.");
                return;
            }

            _pinBuffer.Clear();
            UpdatePinDisplay();
            _api.SetSessionToken(session.Token);
            _activeStaff = session.User;
            _staffConfigured = true;
            ShowHallView();
            await RefreshHallAsync();

            if (_pendingCheckout is { } pending)
                ShowStatus($"Gözləyən ödəniş var — Masa {pending.TableId} üzrə nəticəni yoxlayın.", true);
        });
    }

    private async void WindowPreviewKeyDown(object sender, KeyEventArgs e)
    {
        if (_busy)
            return;

        if (CancelOverlay.Visibility == Visibility.Visible)
        {
            if (e.Key == Key.Escape)
            {
                CloseCancelCore();
                e.Handled = true;
            }
            return;
        }

        if (PinView.Visibility != Visibility.Visible || HallMenu.Visibility == Visibility.Visible ||
            CheckoutOverlay.Visibility == Visibility.Visible)
            return;

        if (Keyboard.Modifiers == ModifierKeys.None && e.Key is >= Key.D0 and <= Key.D9)
        {
            AppendPinDigit((char)('0' + (e.Key - Key.D0)));
            e.Handled = true;
            return;
        }

        if (e.Key is >= Key.NumPad0 and <= Key.NumPad9)
        {
            AppendPinDigit((char)('0' + (e.Key - Key.NumPad0)));
            e.Handled = true;
            return;
        }

        if (e.Key == Key.Back)
        {
            BackspacePinCore();
            e.Handled = true;
            return;
        }

        if (e.Key is Key.Escape or Key.Delete)
        {
            ClearPinCore();
            e.Handled = true;
            return;
        }

        if (e.Key is Key.Enter or Key.Return)
        {
            e.Handled = true;
            await SubmitPinAsync();
        }
    }

    private async void LockTerminal(object sender, RoutedEventArgs e) =>
        await RunAsync(() => LockTerminalCoreAsync(callServerLogout: true));

    private async Task LockTerminalCoreAsync(string? pinError = null, bool callServerLogout = false)
    {
        if (callServerLogout && _activeStaff is not null)
        {
            try
            {
                await _api.LogoutAsync();
            }
            catch
            {
                // Always clear local session even if the local service is unreachable.
            }
        }

        _api.ClearSessionToken();
        _activeStaff = null;
        _table = null;
        _order = null;
        _category = null;
        _allProducts = false;
        _operationsOpen = false;
        ShowPinView(pinError);
    }

    private async void OpenPinServiceMenu(object sender, RoutedEventArgs e)
    {
        _menuOpenedFromPin = true;
        UpdateMenuTabs();
        HallMenu.Visibility = Visibility.Visible;
        await RunAsync(LoadMenuTabAsync);
    }

    private async Task<string?> LoadPendingCheckoutAsync()
    {
        if (!File.Exists(_pendingPath))
            return null;

        try
        {
            var loaded = JsonSerializer.Deserialize<PendingCheckout>(await File.ReadAllTextAsync(_pendingPath));
            if (loaded is { TableId: >= 1, Amount: >= 0 } && loaded.OperationId != Guid.Empty &&
                loaded.PaymentMethod is ("cash" or "card"))
            {
                _pendingCheckout = loaded;
                _pendingCheckoutRejected = false;
                return null;
            }
        }
        catch (Exception error) when (error is JsonException or IOException or UnauthorizedAccessException)
        {
            // Quarantine corrupted pending checkout file below so hall startup is never blocked.
        }

        QuarantineCorruptPendingFile();
        _pendingCheckout = null;
        _pendingCheckoutRejected = false;
        return "Zədələnmiş gözləyən ödəniş faylı kənara alındı. Masaları yoxlayın.";
    }

    private void QuarantineCorruptPendingFile()
    {
        try
        {
            if (!File.Exists(_pendingPath))
                return;
            var backup = $"{_pendingPath}.corrupt-{DateTimeOffset.UtcNow:yyyyMMddHHmmss}";
            File.Move(_pendingPath, backup, overwrite: true);
        }
        catch (IOException)
        {
            ClearPendingCheckoutFile();
        }
    }

    private void ClearPendingCheckoutFile()
    {
        try
        {
            if (File.Exists(_pendingPath))
                File.Delete(_pendingPath);
        }
        catch (IOException)
        {
            // Best-effort cleanup; in-memory state is still cleared by the caller.
        }
    }

    private async Task RefreshHallAsync()
    {
        var tablesTask = _api.TablesAsync();
        var catalogTask = _api.CatalogAsync();
        await Task.WhenAll(tablesTask, catalogTask);
        var tables = await tablesTask;
        _catalog = (await catalogTask).Where(product => product.Active).ToArray();
        TableCards.ItemsSource = tables;
        OpenTableCards.ItemsSource = tables.Where(table => table.HasOrder).ToArray();
        HallSummary.Text = $"Açıq masa {tables.Count(table => table.HasOrder)}    Boş masa {tables.Count(table => !table.HasOrder)}";
    }

    private async void ReloadHall(object sender, RoutedEventArgs e) =>
        await RunAsync(async () =>
        {
            var status = await _api.AuthStatusAsync();
            _staffConfigured = status.StaffConfigured;
            if (_staffConfigured && _activeStaff is null)
            {
                ShowPinView();
                ShowStatus("Davam etmək üçün PIN kodunuzu daxil edin.");
                return;
            }

            if (_staffConfigured && _activeStaff is not null)
                _activeStaff = await _api.AuthMeAsync();

            ShowHallView();
            await RefreshHallAsync();
            ShowStatus("Masa və kataloq yeniləndi.");
        });

    private async void SyncCatalog(object sender, RoutedEventArgs e) =>
        await RunAsync(async () =>
        {
            var result = await _api.SyncAsync();
            var status = await _api.AuthStatusAsync();
            _staffConfigured = status.StaffConfigured;

            var syncMessage = result.Status switch
            {
                "synced" => "Sinxronlaşdırma tamamlandı.",
                "pending" => "Bəzi qeydlər sinxronlaşdırma növbəsindədir.",
                "notConfigured" or "invalidCloudUrl" => "Sinxronlaşdırma ünvanını servis ayarlarında yoxlayın.",
                _ => "Sinxronlaşdırmanın nəticəsi məlum deyil."
            };

            if (_staffConfigured && _activeStaff is null)
            {
                ShowPinView();
                ShowStatus($"{syncMessage} PIN kodunuzla daxil olun.");
                return;
            }

            if (_staffConfigured && _activeStaff is not null)
                _activeStaff = await _api.AuthMeAsync();
            else
            {
                _activeStaff = null;
                _api.ClearSessionToken();
            }

            UpdateHeaderState();
            await RefreshHallAsync();
            if (_menuOpenedFromPin && !_staffConfigured)
                ShowHallView();
            ShowStatus(syncMessage);
        });

    private async void ToggleHallMenu(object sender, RoutedEventArgs e)
    {
        var opening = HallMenu.Visibility != Visibility.Visible;
        if (opening)
        {
            _menuOpenedFromPin = PinView.Visibility == Visibility.Visible;
            UpdateMenuTabs();
            HallMenu.Visibility = Visibility.Visible;
            await RunAsync(LoadMenuTabAsync);
            return;
        }

        HallMenu.Visibility = Visibility.Collapsed;
        if (_menuOpenedFromPin || (_staffConfigured && _activeStaff is null))
            ShowPinView();
        else
            ShowHallView();
    }

    private void UpdateMenuTabs()
    {
        PrintQueuePanel.Visibility = _menuShowsCancellations ? Visibility.Collapsed : Visibility.Visible;
        CancelHistoryPanel.Visibility = _menuShowsCancellations ? Visibility.Visible : Visibility.Collapsed;

        MenuPrintTabButton.Background = Brush(_menuShowsCancellations ? "Surface" : "Selection");
        MenuPrintTabButton.BorderBrush = Brush(_menuShowsCancellations ? "Line" : "Blue");
        MenuPrintTabButton.Foreground = Brush(_menuShowsCancellations ? "Ink" : "Blue");

        MenuCancelTabButton.Background = Brush(_menuShowsCancellations ? "Selection" : "Surface");
        MenuCancelTabButton.BorderBrush = Brush(_menuShowsCancellations ? "Blue" : "Line");
        MenuCancelTabButton.Foreground = Brush(_menuShowsCancellations ? "Blue" : "Ink");
    }

    private Task LoadMenuTabAsync() => _menuShowsCancellations ? LoadCancellationsAsync() : LoadPrintJobsAsync();

    private async Task LoadCancellationsAsync()
    {
        var audits = await _api.CancellationsAsync();
        var items = audits.Select(audit => new CancellationListItem(audit)).ToArray();
        CancelHistoryList.ItemsSource = items;
        CancelHistoryEmpty.Visibility = items.Length == 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    private async void ShowPrintQueueTab(object sender, RoutedEventArgs e)
    {
        _menuShowsCancellations = false;
        UpdateMenuTabs();
        await RunAsync(LoadPrintJobsAsync);
    }

    private async void ShowCancelHistoryTab(object sender, RoutedEventArgs e)
    {
        _menuShowsCancellations = true;
        UpdateMenuTabs();
        await RunAsync(LoadCancellationsAsync);
    }

    private async void RefreshMenuTab(object sender, RoutedEventArgs e) =>
        await RunAsync(async () =>
        {
            await LoadMenuTabAsync();
            ShowStatus(_menuShowsCancellations ? "Ləğv tarixçəsi yeniləndi." : "Çap növbəsi yeniləndi.");
        });

    private async Task LoadPrintJobsAsync()
    {
        var selectedId = (PrintJobsList.SelectedItem as PrintQueueItem)?.Id;
        var jobs = await _api.PrintJobsAsync();
        PrintJobsList.ItemsSource = jobs;
        PrintJobsList.SelectedItem = jobs.FirstOrDefault(job => job.Id == selectedId);
        UpdatePrintJobButtons();
    }

    private void PrintJobSelectionChanged(object sender, SelectionChangedEventArgs e) => UpdatePrintJobButtons();

    private void UpdatePrintJobButtons()
    {
        var selected = PrintJobsList.SelectedItem as PrintQueueItem;
        PrintRetryButton.IsEnabled = selected?.CanRetry == true;
        PrintReprintButton.IsEnabled = selected?.CanReprint == true;
        PrintResolveButton.IsEnabled = selected?.CanResolve == true;
    }

    private async void RetrySelectedPrint(object sender, RoutedEventArgs e)
    {
        if (PrintJobsList.SelectedItem is not PrintQueueItem { CanRetry: true } job)
            return;
        await RunAsync(async () =>
        {
            await _api.RetryPrintAsync(job.Id);
            await LoadPrintJobsAsync();
            ShowStatus("Uğursuz çap işi yenidən növbəyə alındı.");
        });
    }

    private async void ReprintSelectedPrint(object sender, RoutedEventArgs e)
    {
        if (PrintJobsList.SelectedItem is not PrintQueueItem { CanReprint: true } job)
            return;
        var confirm = MessageBox.Show(
            this,
            "Bu çekin printerdən çıxmadığını fiziki yoxlamısınız? Təsdiqləsəniz iş təkrar çap növbəsinə alınacaq.",
            "Qeyri-müəyyən çapın təkrarı",
            MessageBoxButton.YesNo,
            MessageBoxImage.Warning,
            MessageBoxResult.No);
        if (confirm != MessageBoxResult.Yes)
            return;

        await RunAsync(async () =>
        {
            await _api.ReprintUncertainAsync(job.Id);
            await LoadPrintJobsAsync();
            ShowStatus("Qeyri-müəyyən çap işi təsdiqlə yenidən növbəyə alındı.");
        });
    }

    private async void ResolveSelectedPrint(object sender, RoutedEventArgs e)
    {
        if (PrintJobsList.SelectedItem is not PrintQueueItem { CanResolve: true } job)
            return;
        await RunAsync(async () =>
        {
            await _api.ResolvePrintAsync(job.Id);
            await LoadPrintJobsAsync();
            ShowStatus("Çap işi həll edilmiş kimi bağlandı.");
        });
    }

    private async void SaveKey(object sender, RoutedEventArgs e)
    {
        _api.SetAccessKey(AccessKey.Password.Trim());
        AccessKey.Clear();
        await RunAsync(async () =>
        {
            var status = await _api.AuthStatusAsync();
            _staffConfigured = status.StaffConfigured;
            UpdateHeaderState();
            await LoadMenuTabAsync();
            if (!_staffConfigured)
                await RefreshHallAsync();
            ShowStatus("Servis açarı bu sessiyaya tətbiq edildi.");
        });
    }

    private async void OpenTable(object sender, RoutedEventArgs e)
    {
        if (sender is not Button { Tag: Table table })
            return;
        if (_pendingCheckout is { } pending && pending.TableId != table.Id)
        {
            ShowStatus("Əvvəlcə gözləyən ödənişin aid olduğu masanı açın.", true);
            return;
        }

        await RunAsync(async () =>
        {
            var order = await _api.OrderAsync(table.Id);
            _table = table;
            _category = null;
            _allProducts = false;
            _operationsOpen = false;
            OrderTitle.Text = table.Name;
            UpdateOrderSubtitle(order);
            HallView.Visibility = Visibility.Collapsed;
            OrderView.Visibility = Visibility.Visible;
            ShowOrder(order);
            ShowCatalog();
            ShowOperations();
            if (_pendingCheckout is { } pendingOrder)
                OpenCheckout(pendingOrder);
        });
    }

    private async Task ReturnToHallAsync()
    {
        OrderView.Visibility = Visibility.Collapsed;
        HallView.Visibility = Visibility.Visible;
        _table = null;
        _order = null;
        await RefreshHallAsync();
    }

    private void ShowOrder(Order order, Guid? selectedProduct = null)
    {
        var preserveSelection = selectedProduct ?? (OrderLines.SelectedItem as OrderLine)?.ProductId;
        _order = order;
        UpdateOrderSubtitle(order);
        OrderLines.ItemsSource = order.Lines;
        OrderLines.SelectedItem = order.Lines.FirstOrDefault(line => line.ProductId == preserveSelection);
        OrderTotal.Text = PosAmount.Format(order.Total);
        ShowOperations();
    }

    private void ShowCatalog()
    {
        var showCategories = !_allProducts;
        var showProducts = _allProducts || _category is not null;
        CategoryRow.Height = showCategories ? showProducts ? new GridLength(228) : new GridLength(1, GridUnitType.Star) : new GridLength(0);
        ProductRow.Height = showProducts ? new GridLength(1, GridUnitType.Star) : new GridLength(0);
        SeamRow.Height = new GridLength(showCategories && showProducts ? 12 : 0);
        CategoryScroll.Visibility = showCategories ? Visibility.Visible : Visibility.Collapsed;
        ProductScroll.Visibility = showProducts ? Visibility.Visible : Visibility.Collapsed;
        var categoryGrid = new UniformGrid { Columns = 3 };
        var selectedIndex = -1;
        if (showCategories)
        {
            foreach (var category in _catalog.Select(product => product.Category).Distinct(StringComparer.CurrentCultureIgnoreCase))
            {
                var selected = category.Equals(_category, StringComparison.CurrentCultureIgnoreCase);
                if (selected)
                    selectedIndex = categoryGrid.Children.Count;
                var button = new Button
                {
                    MinHeight = 74,
                    Content = new TextBlock { Text = category, TextWrapping = TextWrapping.Wrap, TextAlignment = TextAlignment.Center },
                    Margin = new Thickness(0, 0, 1, 1),
                    Background = selected ? Brush("Blue") : new SolidColorBrush(Color.FromRgb(209, 230, 245)),
                    ToolTip = category
                };
                if (selected && button.Content is TextBlock label)
                    label.Foreground = Brushes.White;
                AutomationProperties.SetName(button, category);
                button.Click += (_, _) =>
                {
                    _category = selected ? null : category;
                    ShowCatalog();
                    ProductScroll.ScrollToTop();
                };
                categoryGrid.Children.Add(button);
            }
        }
        Categories.ItemsSource = new[] { categoryGrid };
        if (selectedIndex >= 0)
        {
            var offset = Math.Max(0, (selectedIndex / 3 - 1) * 75);
            Dispatcher.BeginInvoke(() => CategoryScroll.ScrollToVerticalOffset(offset), DispatcherPriority.Loaded);
        }
        Products.ItemsSource = showProducts
            ? _catalog.Where(product => _allProducts || product.Category.Equals(_category, StringComparison.CurrentCultureIgnoreCase)).ToArray()
            : Array.Empty<Product>();
    }

    private void ToggleCatalog()
    {
        _allProducts = !_allProducts;
        _category = null;
        ShowCatalog();
        ProductScroll.ScrollToTop();
        ShowOperations();
    }

    private async void AddProduct(object sender, RoutedEventArgs e)
    {
        if (sender is Button { Tag: Product product })
            await ChangeQuantityAsync(product.Id, 1);
    }

    private Task ChangeQuantityAsync(Guid productId, int delta) =>
        RunAsync(async () =>
        {
            var table = _table;
            if (table is not null)
                ShowOrder(await _api.ChangeAsync(table.Id, productId, delta), productId);
        });

    private void OrderSelectionChanged(object sender, SelectionChangedEventArgs e) => ShowOperations();

    private void OrderSizeChanged(object sender, SizeChangedEventArgs e) =>
        LedgerColumn.Width = new GridLength(Math.Clamp(Math.Floor(e.NewSize.Width * .34), 224, 466));

    private void ToggleOperations(object sender, RoutedEventArgs e)
    {
        _operationsOpen = !_operationsOpen;
        ShowOperations();
    }

    private void ShowOperations()
    {
        OperationsColumn.Width = new GridLength(_operationsOpen ? 244 : 76);
        OperationsLogo.Visibility = _operationsOpen ? Visibility.Visible : Visibility.Collapsed;
        OperationsToggle.Background = Brush(_operationsOpen ? "Selection" : "Surface");
        var mark = _operationsOpen ? "o-on.png" : "o-off.png";
        OperationsMark.Source = new BitmapImage(new Uri($"pack://application:,,,/Promar.Pos.Wpf;component/Assets/{mark}"));
        var label = _operationsOpen ? "Əməliyyatlar panelini bağla" : "Əməliyyatlar panelini aç";
        OperationsToggle.ToolTip = label;
        AutomationProperties.SetName(OperationsToggle, label);
        OperationsActions.Children.Clear();
        if (_order is null || _table is null)
            return;

        var selected = OrderLines.SelectedItem as OrderLine;
        var hasOrder = _order.Lines.Length > 0;
        if (_operationsOpen)
        {
            var summary = new Border
            {
                Background = Brush("Header"),
                Padding = new Thickness(9),
                Margin = new Thickness(0, 0, 0, 7),
                BorderBrush = Brush("Line"),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(4),
                Child = new TextBlock
                {
                    Text = selected is null ? "Sətir seçilməyib" : $"{selected.Name}\n{selected.Quantity} ədəd · {PosAmount.Format(selected.UnitPrice)}",
                    TextWrapping = TextWrapping.Wrap
                }
            };
            OperationsActions.Children.Add(summary);
        }
        AddOperation("Bir ədəd azalt", "−", "Surface", selected is { } && selected.Quantity > selected.SentQuantity,
            async () => await ChangeQuantityAsync(selected!.ProductId, -1));
        AddOperation("Bir ədəd artır", "+", "Surface", selected is { },
            async () => await ChangeQuantityAsync(selected!.ProductId, 1));
        AddOperation("Mətbəxə göndər", "\uE724", "Selection", hasOrder, SendKitchenAsync);
        AddOperation("Hesab", "\uE8A5", "Sand", hasOrder, SendBillAsync);
        AddOperation("Ödəniş", "\uE8C7", "Blue", hasOrder, () =>
        {
            OpenCheckout();
            return Task.CompletedTask;
        }, whiteText: true);
        AddOperation("Kataloq", "\uE80A", _allProducts ? "Blue" : "Surface", true, () =>
        {
            ToggleCatalog();
            return Task.CompletedTask;
        }, whiteText: _allProducts);
        AddOperation("Məhsulu ləğv et", "\uE74D", "Surface", selected is { SentQuantity: > 0 }, () =>
        {
            OpenCancelItem(selected!);
            return Task.CompletedTask;
        }, dangerText: true);
        AddOperation("Sifarişi ləğv et", "\uE711", "Surface", hasOrder, () =>
        {
            OpenCancelOrder();
            return Task.CompletedTask;
        }, dangerText: true);
        AddOperation("Zala qayıt", "\uE72B", "Surface", true, () => RunAsync(ReturnToHallAsync));
    }

    private void AddOperation(string label, string glyph, string background, bool enabled, Func<Task> action, bool whiteText = false, bool dangerText = false)
    {
        var foreground = whiteText ? Brushes.White : Brush(dangerText ? "Danger" : background == "Sand" ? "SandInk" : "Ink");
        var icon = new TextBlock { Text = glyph, Foreground = foreground, FontSize = 20, VerticalAlignment = VerticalAlignment.Center };
        if (glyph.Length == 1 && char.GetUnicodeCategory(glyph[0]) == System.Globalization.UnicodeCategory.PrivateUse)
            icon.FontFamily = new FontFamily("Segoe MDL2 Assets");
        var content = new StackPanel { Orientation = Orientation.Horizontal };
        content.Children.Add(icon);
        if (_operationsOpen)
            content.Children.Add(new TextBlock { Text = label, Foreground = foreground, Margin = new Thickness(8, 0, 0, 0), VerticalAlignment = VerticalAlignment.Center });
        var button = new Button
        {
            Content = content, ToolTip = label, MinHeight = 56, Padding = new Thickness(4),
            Margin = new Thickness(0, 0, 0, 5), Background = Brush(background), IsEnabled = enabled,
            HorizontalContentAlignment = _operationsOpen ? HorizontalAlignment.Left : HorizontalAlignment.Center
        };
        AutomationProperties.SetName(button, label);
        button.Click += async (_, _) => await action();
        OperationsActions.Children.Add(button);
    }

    private bool HasDirectCancelPermission() =>
        _activeStaff?.Permissions is { } perms && Array.IndexOf(perms, PermissionKeys.PosCancelSentItem) >= 0;

    private void OpenCancelItem(OrderLine line)
    {
        if (_table is null)
            return;
        _cancelLine = line;
        _cancelWholeOrder = false;
        _cancelQuantity = 1;
        _cancelOperationId = Guid.NewGuid();
        _requireManagerPin = !HasDirectCancelPermission();
        _managerPinBuffer.Clear();

        CancelTitle.Text = "Məhsulun ləğvi";
        CancelSummaryText.Text = $"{_table.Name} · {line.Name} (göndərilmiş: {line.SentQuantity} / {line.Quantity})";
        CancelQuantitySection.Visibility = Visibility.Visible;
        CancelReasonBox.Text = "";
        ManagerPinSection.Visibility = _requireManagerPin ? Visibility.Visible : Visibility.Collapsed;
        SetCancelError(null);
        UpdateCancelQuantityDisplay();
        UpdateQuickReasonSelection();
        UpdateManagerPinDisplay();

        CancelOverlay.Visibility = Visibility.Visible;
        OrderView.IsEnabled = false;
        CancelReasonBox.Focus();
    }

    private void OpenCancelOrder()
    {
        if (_table is null || _order is null)
            return;
        _cancelLine = null;
        _cancelWholeOrder = true;
        _cancelQuantity = 1;
        _cancelOperationId = Guid.NewGuid();
        _requireManagerPin = !HasDirectCancelPermission();
        _managerPinBuffer.Clear();

        CancelTitle.Text = "Sifarişin ləğvi";
        CancelSummaryText.Text = $"{_table.Name} · Bütün sifariş · {_order.Lines.Length} sətir · {PosAmount.Format(_order.Total)}";
        CancelQuantitySection.Visibility = Visibility.Collapsed;
        CancelReasonBox.Text = "";
        ManagerPinSection.Visibility = _requireManagerPin ? Visibility.Visible : Visibility.Collapsed;
        SetCancelError(null);
        UpdateQuickReasonSelection();
        UpdateManagerPinDisplay();

        CancelOverlay.Visibility = Visibility.Visible;
        OrderView.IsEnabled = false;
        CancelReasonBox.Focus();
    }

    private void UpdateCancelQuantityDisplay()
    {
        var max = Math.Max(1, _cancelLine?.Quantity ?? 1);
        _cancelQuantity = Math.Clamp(_cancelQuantity, 1, max);
        CancelQtyText.Text = $"{_cancelQuantity} / {max}";
        CancelQtyMinus.IsEnabled = _cancelQuantity > 1;
        CancelQtyPlus.IsEnabled = _cancelQuantity < max;
    }

    private void DecreaseCancelQuantity(object sender, RoutedEventArgs e)
    {
        if (_cancelLine is null || _cancelQuantity <= 1)
            return;
        _cancelQuantity--;
        _cancelOperationId = Guid.NewGuid();
        UpdateCancelQuantityDisplay();
    }

    private void IncreaseCancelQuantity(object sender, RoutedEventArgs e)
    {
        if (_cancelLine is null || _cancelQuantity >= _cancelLine.Quantity)
            return;
        _cancelQuantity++;
        _cancelOperationId = Guid.NewGuid();
        UpdateCancelQuantityDisplay();
    }

    private void ChooseCancelReason(object sender, RoutedEventArgs e)
    {
        if (sender is Button { Content: string reason })
        {
            CancelReasonBox.Text = reason;
            CancelReasonBox.CaretIndex = reason.Length;
            UpdateQuickReasonSelection();
            SetCancelError(null);
        }
    }

    private void CancelReasonChanged(object sender, TextChangedEventArgs e)
    {
        UpdateQuickReasonSelection();
        if (CancelErrorText.Visibility == Visibility.Visible)
            SetCancelError(null);
    }

    private void UpdateQuickReasonSelection()
    {
        var current = CancelReasonBox.Text.Trim();
        foreach (var child in CancelQuickReasons.Children)
        {
            if (child is Button button && button.Content is string text)
            {
                var selected = string.Equals(text, current, StringComparison.CurrentCultureIgnoreCase);
                button.Background = Brush(selected ? "Selection" : "Surface");
                button.BorderBrush = Brush(selected ? "Blue" : "Line");
                button.Foreground = Brush(selected ? "Blue" : "Ink");
            }
        }
    }

    private void UpdateManagerPinDisplay(bool hasError = false)
    {
        var count = _managerPinBuffer.Length;
        ManagerPinDotsText.Text = FormatMaskedDots(count);
        ManagerPinDotsText.Foreground = Brush(count > 0 ? "Blue" : "Muted");
        ManagerPinReadoutBorder.BorderBrush = Brush(hasError ? "Danger" : count > 0 ? "Blue" : "Line");
    }

    private void ManagerPinDigitClick(object sender, RoutedEventArgs e)
    {
        if (_busy || _managerPinBuffer.Length >= MaxPinLength)
            return;
        if (sender is Button { Tag: string text } && text.Length == 1 && char.IsAsciiDigit(text[0]))
        {
            _managerPinBuffer.Append(text[0]);
            UpdateManagerPinDisplay();
            SetCancelError(null);
        }
    }

    private void ClearManagerPin(object sender, RoutedEventArgs e)
    {
        if (_busy)
            return;
        _managerPinBuffer.Clear();
        UpdateManagerPinDisplay();
        SetCancelError(null);
    }

    private void BackspaceManagerPin(object sender, RoutedEventArgs e)
    {
        if (_busy || _managerPinBuffer.Length == 0)
            return;
        _managerPinBuffer.Length--;
        UpdateManagerPinDisplay();
        SetCancelError(null);
    }

    private void SetCancelError(string? message)
    {
        CancelErrorText.Text = message ?? "";
        CancelErrorText.Visibility = string.IsNullOrWhiteSpace(message) ? Visibility.Collapsed : Visibility.Visible;
    }

    private void CloseCancel(object sender, RoutedEventArgs e) => CloseCancelCore();

    private void CloseCancelCore()
    {
        _managerPinBuffer.Clear();
        UpdateManagerPinDisplay();
        _cancelLine = null;
        _cancelWholeOrder = false;
        CancelOverlay.Visibility = Visibility.Collapsed;
        OrderView.IsEnabled = true;
        OperationsToggle.Focus();
    }

    private async void ConfirmCancel(object sender, RoutedEventArgs e)
    {
        if (_table is null || (!_cancelWholeOrder && _cancelLine is null))
            return;

        var reason = CancelReasonBox.Text.Trim();
        if (string.IsNullOrWhiteSpace(reason))
        {
            SetCancelError("Ləğv səbəbini seçin və ya daxil edin.");
            CancelReasonBox.Focus();
            return;
        }

        string? managerPin = null;
        if (_requireManagerPin)
        {
            if (_managerPinBuffer.Length < MinPinLength || _managerPinBuffer.Length > MaxPinLength)
            {
                UpdateManagerPinDisplay(hasError: true);
                SetCancelError("Menecer PIN kodu 4–8 rəqəmdən ibarət olmalıdır.");
                return;
            }
            managerPin = _managerPinBuffer.ToString();
        }

        var tableId = _table.Id;
        var wholeOrder = _cancelWholeOrder;
        var targetLine = _cancelLine;
        var quantity = _cancelQuantity;
        var operationId = _cancelOperationId;

        await RunAsync(async () =>
        {
            CancelResult result;
            try
            {
                result = wholeOrder
                    ? await _api.CancelOrderAsync(tableId, reason, managerPin, operationId)
                    : await _api.CancelItemAsync(tableId, targetLine!.ProductId, quantity, reason, managerPin, operationId);
            }
            catch (PosResponseException error) when (ShouldLockOnUnauthorized(error))
            {
                _managerPinBuffer.Clear();
                CancelOverlay.Visibility = Visibility.Collapsed;
                OrderView.IsEnabled = true;
                await LockTerminalCoreAsync(error.Message, callServerLogout: false);
                return;
            }
            catch (PosResponseException error) when (error.StatusCode == HttpStatusCode.Forbidden)
            {
                _requireManagerPin = true;
                ManagerPinSection.Visibility = Visibility.Visible;
                _managerPinBuffer.Clear();
                UpdateManagerPinDisplay(hasError: true);
                SetCancelError(error.Message);
                return;
            }
            catch (PosResponseException error) when (error.StatusCode == HttpStatusCode.TooManyRequests)
            {
                _managerPinBuffer.Clear();
                UpdateManagerPinDisplay(hasError: true);
                SetCancelError(error.Message);
                return;
            }
            catch (PosResponseException error)
            {
                _managerPinBuffer.Clear();
                UpdateManagerPinDisplay();
                SetCancelError(error.Message);
                return;
            }
            catch (Exception error) when (error is HttpRequestException or TaskCanceledException)
            {
                SetCancelError("Yerli POS servisi cavab vermir. Yenidən cəhd edin.");
                return;
            }

            CloseCancelCore();

            var summary = wholeOrder ? "Sifariş ləğv edildi." : "Məhsul ləğv edildi.";
            if (result.KitchenPrint is { } kitchenPrint)
                summary = $"{summary} {PrintMessage(kitchenPrint, "Mətbəx ləğv çeki")}";

            if (wholeOrder)
                await ReturnToHallAsync();
            else
                ShowOrder(result.Order);

            ShowStatus(summary);
        });
    }

    private Task SendKitchenAsync() => RunAsync(async () =>
    {
        if (_table is null)
            return;
        var job = await _api.KitchenAsync(_table.Id);
        ShowOrder(await _api.OrderAsync(_table.Id));
        ShowStatus(PrintMessage(job, "Mətbəx işi"));
    });

    private Task SendBillAsync() => RunAsync(async () =>
    {
        if (_table is null)
            return;
        var job = await _api.BillAsync(_table.Id);
        ShowStatus(PrintMessage(job, "Hesab işi"));
    });

    private static string PrintMessage(PrintJob job, string label) => job.Status switch
    {
        "queued" => $"{label} çap növbəsinə əlavə olundu.",
        "printerUnavailable" => $"{label} növbədədir. Printerin konfiqurasiyası gözlənilir.",
        "noChanges" => "Göndəriləcək yeni mətbəx məhsulu yoxdur.",
        _ => "Çap işinin vəziyyəti məlum deyil."
    };

    private void OpenCheckout(PendingCheckout? pending = null)
    {
        _paymentMethod = pending?.PaymentMethod ?? "cash";
        _pendingCheckoutRejected = false;
        CheckoutTotal.Text = PosAmount.Format(pending?.Amount ?? _order?.Total ?? 0);
        CheckoutOverlay.Visibility = Visibility.Visible;
        OrderView.IsEnabled = false;
        ShowCheckoutState(pending is null ? null : "Əvvəlki əməliyyatın nəticəsini eyni qeydlə yenidən yoxlayın.");
        CheckoutConfirm.Focus();
    }

    private void ChooseCash(object sender, RoutedEventArgs e) => ChooseMethod("cash");
    private void ChooseCard(object sender, RoutedEventArgs e) => ChooseMethod("card");
    private void ChooseMethod(string method)
    {
        if (_pendingCheckout is not null)
            return;
        _paymentMethod = method;
        ShowCheckoutState();
    }

    private void ShowCheckoutState(string? message = null)
    {
        CashChoice.Background = Brush(_paymentMethod == "cash" ? "Selection" : "Surface");
        CardChoice.Background = Brush(_paymentMethod == "card" ? "Selection" : "Surface");
        CashChoice.IsEnabled = CardChoice.IsEnabled = _pendingCheckout is null;
        CheckoutCancel.Content = _pendingCheckout is null ? "İmtina" : "Zala qayıt";
        CheckoutConfirm.Content = _pendingCheckout is null ? "Ödənişi təsdiqlə" : "Nəticəni yenidən yoxla";
        CheckoutDiscard.Visibility = _pendingCheckout is not null && _pendingCheckoutRejected ? Visibility.Visible : Visibility.Collapsed;
        CheckoutMessage.Text = message;
        CheckoutMessage.Visibility = message is null ? Visibility.Collapsed : Visibility.Visible;
    }

    private async void DiscardPendingCheckout(object sender, RoutedEventArgs e)
    {
        if (_pendingCheckout is null || !_pendingCheckoutRejected)
            return;

        await RunAsync(async () =>
        {
            ClearPendingCheckoutFile();
            _pendingCheckout = null;
            _pendingCheckoutRejected = false;
            HideCheckout();
            if (_table is { } table)
            {
                var order = await _api.OrderAsync(table.Id);
                if (order.Lines.Length == 0)
                    await ReturnToHallAsync();
                else
                    ShowOrder(order);
            }
            else
            {
                await ReturnToHallAsync();
            }
            ShowStatus("Rədd edilmiş gözləyən ödəniş qeydi təmizləndi. Masa vəziyyətini yoxlayın.");
        });
    }

    private async void CloseCheckout(object sender, RoutedEventArgs e)
    {
        HideCheckout();
        if (_pendingCheckout is not null)
            await RunAsync(ReturnToHallAsync);
    }

    private void HideCheckout()
    {
        CheckoutOverlay.Visibility = Visibility.Collapsed;
        OrderView.IsEnabled = true;
        OperationsToggle.Focus();
    }

    private async void ConfirmCheckout(object sender, RoutedEventArgs e)
    {
        if (_table is null || _order is null)
            return;

        await RunAsync(async () =>
        {
            var isRetry = _pendingCheckout is not null;
            var pending = _pendingCheckout ?? new PendingCheckout(_table.Id, _paymentMethod, Guid.NewGuid(), _order.Total);
            if (!isRetry)
            {
                Directory.CreateDirectory(Path.GetDirectoryName(_pendingPath)!);
                var temporary = _pendingPath + ".tmp";
                await File.WriteAllTextAsync(temporary, JsonSerializer.Serialize(pending));
                File.Move(temporary, _pendingPath, overwrite: true);
                _pendingCheckout = pending;
            }

            SaleDto sale;
            try
            {
                sale = await _api.CheckoutAsync(pending.TableId, pending.PaymentMethod, pending.OperationId);
            }
            catch (PosResponseException error) when (ShouldLockOnUnauthorized(error))
            {
                if (!isRetry)
                {
                    ClearPendingCheckoutFile();
                    _pendingCheckout = null;
                    _pendingCheckoutRejected = false;
                }
                await LockTerminalCoreAsync(error.Message, callServerLogout: false);
                return;
            }
            catch (PosResponseException error) when (error.Rejected && !isRetry)
            {
                ClearPendingCheckoutFile();
                _pendingCheckout = null;
                _pendingCheckoutRejected = false;
                ShowCheckoutState(error.Message);
                return;
            }
            catch (PosResponseException error) when (error.TerminalRejection)
            {
                _pendingCheckoutRejected = true;
                ShowCheckoutState($"{error.Message} Masa vəziyyətini yoxladıqdan sonra gözləyən qeydi təmizləyə bilərsiniz.");
                return;
            }
            catch (PosResponseException error) when (error.Rejected)
            {
                _pendingCheckoutRejected = false;
                ShowCheckoutState(error.Message);
                return;
            }
            catch (Exception error) when (error is HttpRequestException or TaskCanceledException or JsonException or PosResponseException or IOException)
            {
                _pendingCheckoutRejected = false;
                ShowCheckoutState("Servis nəticəni təsdiqləmədi. Eyni əməliyyatla yenidən yoxlaya bilərsiniz.");
                return;
            }

            ClearPendingCheckoutFile();
            _pendingCheckout = null;
            _pendingCheckoutRejected = false;
            HideCheckout();
            ShowStatus($"Ödəniş qeydə alındı · {PosAmount.Format(sale.Total)}");
            await ReturnToHallAsync();
        });
    }

    private bool ShouldLockOnUnauthorized(PosResponseException error) =>
        error.StatusCode == HttpStatusCode.Unauthorized &&
        PinView.Visibility != Visibility.Visible &&
        (_activeStaff is not null || (_staffConfigured && error.HasServerDetail));

    private Brush Brush(string name) => (Brush)FindResource(name);

    private async Task RunAsync(Func<Task> action)
    {
        if (_busy)
            return;
        _busy = true;
        Workspace.IsEnabled = false;
        Mouse.OverrideCursor = Cursors.Wait;
        StatusBar.Visibility = Visibility.Collapsed;
        try
        {
            await action();
        }
        catch (PosResponseException error) when (ShouldLockOnUnauthorized(error))
        {
            await LockTerminalCoreAsync(error.Message, callServerLogout: false);
        }
        catch (Exception error) when (error is HttpRequestException or TaskCanceledException or PosResponseException or IOException or JsonException or InvalidOperationException)
        {
            ShowStatus(error is HttpRequestException or TaskCanceledException
                ? "Yerli POS servisi cavab vermir. Menyudan yenidən yoxlayın."
                : error.Message, true);
        }
        finally
        {
            Mouse.OverrideCursor = null;
            Workspace.IsEnabled = true;
            _busy = false;
            if (CheckoutOverlay.Visibility == Visibility.Visible)
                CheckoutConfirm.Focus();
        }
    }

    private void ShowStatus(string message, bool error = false)
    {
        StatusText.Text = message;
        StatusText.Foreground = Brush(error ? "Danger" : "Blue");
        StatusBar.Visibility = Visibility.Visible;
    }

    private void DismissStatus(object sender, RoutedEventArgs e) => StatusBar.Visibility = Visibility.Collapsed;

    private sealed record PendingCheckout(int TableId, string PaymentMethod, Guid OperationId, decimal Amount);
}
