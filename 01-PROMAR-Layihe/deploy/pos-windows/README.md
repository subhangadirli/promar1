# PROMAR Restoran — Windows POS Terminal Quraşdırıcı Paketi (`P3-3`)

Bu qovluq **10 dəqiqədən az vaxtda** təmiz Windows 10/11 POS terminalında `Promar.Pos.Service` (Windows Service), `Promar.Pos.Wpf` (toxunma POS) və `Promar.BackOffice.Desktop` (WebView2 idarəetmə pəncərəsi) tətbiqlərini quraşdırmaq üçün lazımi bütün skriptləri saxlayır.

## Tərkib

| Fayl | Təyinat |
|---|---|
| `publish-windows.ps1` | Windows-da 3 layihəni vahid buraxılış paketinə (+ optional `.zip`) yığır |
| `publish-windows.sh` | Linux/macOS-dan `win-x64` buraxılış paketi (+ optional `.zip`) cross-publish edir |
| `install-pos.ps1` | Administrator quraşdırıcı: fayllar, `pos-service.json` + ACL, `client-config.json`, `PROMAR POS` servisi (auto-restart), Firewall loopback qaydası, gündəlik SQLite backup tapşırığı, Desktop qısayolları |
| `backup-pos-sqlite.ps1` | Servisin `POST /api/backup` (WAL-təhlükəsiz onlayn SQLite backup) nöqtəsini çağırır və SHA-256 doğrulayır |
| `verify-pos-terminal.ps1` | Servis, loopback portu, Firewall, `X-Promar-Key`, ACL təcridi, backup bütövlüyü, WebView2 və printer bağlantısını yoxlayır |
| `uninstall-pos.ps1` | Servis və proqram fayllarını təmiz silir (SQLite bazası və backup-ları qoruyur) |
| `pos-service.example.json` | Lokal servis konfiqurasiya nümunəsi (`C:\ProgramData\PROMAR\POS\pos-service.json`) |
| `client-config.example.json` | WPF POS + Desktop Back-office konfiqurasiya nümunəsi (`C:\ProgramData\PROMAR\POS\client-config.json`) |

---

## 1. Buraxılış Paketinin Hazırlanması (Build maşınında)

**Windows-da:**
```powershell
.\01-PROMAR-Layihe\deploy\pos-windows\publish-windows.ps1 -SelfContained -CreateZip
```
**Linux-da (cross-publish):**
```bash
./01-PROMAR-Layihe/deploy/pos-windows/publish-windows.sh --self-contained --zip
```

> `-SelfContained` / `--self-contained` seçildikdə hədəf POS kompüterində `.NET 10 Desktop Runtime` ayrıca quraşdırmağa ehtiyac qalmır. Yalnız `Promar.BackOffice.Desktop` üçün **Microsoft Edge WebView2 Runtime** (Windows 11-də hazır gəlir, Windows 10-da Evergreen installer ilə 1 dəqiqəyə qurulur) tələb olunur.

Çıxış: `01-PROMAR-Layihe/artifacts/publish/pos-windows.zip`.

---

## 2. Təmiz Windows POS Terminalında Quraşdırma (< 10 dəqiqə)

1. `pos-windows.zip` arxivini Windows POS kompüterinə köçürüb açın (məs. `C:\Temp\pos-windows`).
2. **PowerShell (Run as Administrator)** açın və quraşdırıcını başladın:

```powershell
cd C:\Temp\pos-windows\scripts
powershell -ExecutionPolicy Bypass -File .\install-pos.ps1 `
    -CloudUrl "https://pos.example.az/" `
    -CloudKey "BULUD_SERVERDEN_ALINAN_CLOUD_POS_KEY" `
    -KitchenPrinterIp "192.168.1.50" `
    -BillPrinterIp "192.168.1.51" `
    -TableCount 20
```

Quraşdırıcı avtomatik olaraq aşağıdakıları icra edir:
- Proqramları `C:\Program Files\PROMAR\` altına yerləşdirir (`POS-Service`, `POS-App`, `BackOffice-Desktop`, `Scripts`).
- `C:\ProgramData\PROMAR\POS\pos-service.json` faylını yaradır, avtomatik 48 simvolluq təsadüfi `LocalKey` generasiya edir və NTFS icazələrini (ACL) yalnız `SYSTEM`, `Administrators` və `LOCAL SERVICE` üçün məhdudlaşdırır (ofisiant Windows hesabı `CloudKey`-i oxuya bilmir).
- `C:\ProgramData\PROMAR\POS\client-config.json` faylını yaradır — beləliklə `PROMAR POS` və `PROMAR Back-office` qısayolları mühit dəyişəni (env var) tələb etmədən bir kliklə işləyir.
- **`PROMAR POS`** Windows Service-ni `NT AUTHORITY\LocalService` (minimum səlahiyyət) hesabı ilə qeydiyyatdan keçirir və xəta zamanı **avtomatik bərpa (`restart` 5s / 15s / 30s)** ayarlayır.
- Windows Firewall-da TCP `5179` portu üçün xarici daxilolma blok qaydası əlavə edir (servis yalnız `127.0.0.1` loopback-də qalır).
- Hər gecə saat `04:00`-da WAL-təhlükəsiz onlayn SQLite backup (`POST /api/backup` + SHA-256) götürən **`PROMAR POS Daily Backup`** Scheduled Task-ı qeydiyyatdan keçirir.
- İş masasında **PROMAR POS** və **PROMAR Back-office** qısayolları yaradır.
- Servisi işə salır, ilkin bulud sinxronunu və backup-ı yoxlayır, sonunda `verify-pos-terminal.ps1` hesabatını çıxarır.

---

## 3. Yeniləmə (Upgrade)

Mövcud konfiqurasiya, açarlar və SQLite bazasını qoruyaraq yalnız yeni versiyaya keçmək üçün:

```powershell
powershell -ExecutionPolicy Bypass -File .\install-pos.ps1 -KeepExistingConfig
```

---

## 4. Gündəlik Yoxlama və Əl ilə Backup

```powershell
# Tam terminal sağlamlıq və təhlükəsizlik yoxlaması
powershell -ExecutionPolicy Bypass -File "C:\Program Files\PROMAR\Scripts\verify-pos-terminal.ps1"

# Dərhal WAL-təhlükəsiz SQLite backup (istəyə bağlı olaraq ikinci diskə kopyalama ilə)
powershell -ExecutionPolicy Bypass -File "C:\Program Files\PROMAR\Scripts\backup-pos-sqlite.ps1" `
    -CopyToDirectory "D:\PROMAR-Backups"
```

---

## 5. Silmə (Uninstall)

```powershell
# Proqramı silir, C:\ProgramData\PROMAR\POS altındakı SQLite bazasını və backup-ları QORUYUR:
powershell -ExecutionPolicy Bypass -File "C:\Program Files\PROMAR\Scripts\uninstall-pos.ps1"
```
*(Bütün lokal bazanı da silmək üçün əlavə `-PurgeData` bayrağı verilməlidir.)*
