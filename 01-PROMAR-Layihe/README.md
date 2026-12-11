# PROMAR Restoran

Visual Studio 2017-də `Promar.Resto.VS2017.sln` açılır. Tətbiqin birbaşa Visual Studio 2026 həlli `Promar.Resto.slnx` faylıdır. Proqram **.NET 10 LTS** hədəfləyir. React Back-office `src/Promar.BackOffice` qovluğundadır. Dizayn arxivini bu qovluqla yanaşı çıxar və [veb dizayn istinadına](../02-PROMAR-Dizayn/START.md) bax.

## Visual Studio 2017

1. **File → Open → Project/Solution** seç və `Promar.Resto.VS2017.sln` faylını aç.
2. Solution Explorer-də `src` görünüşündən POS, API və Back-office mənbələrinə keç. Fayllar layihənin eyni mənbələrinə bağlıdır.
3. **Build → Build Solution** (`Ctrl+Shift+B`) ilə yığ. VS2017 layihəsi .NET 10 SDK və Vite ilə yığımı başladır. Native çıxış `artifacts/vs2017/bin` qovluğundadır.
4. Lokal POS servisi işləyirsə, **Start Without Debugging** (`Ctrl+F5`) POS pəncərəsini açır. Back-office üçün brauzerdə `http://127.0.0.1:5173/` ünvanını aç. Servisləri başlatmaq lazım gələrsə, aşağıdakı development addımlarından istifadə et.

VS2017-də müasir proqramın mənbəyini redaktə etmək və yığmaq mümkündür. .NET 10 debugger-i, müasir C# dil servisi və native WPF XAML Designer üçün Visual Studio 2026 istifadə olunur. VS2017 daxilində XAML mənbəsini mətn kimi açmaq üçün **Open With → XML (Text) Editor** seç.

| Layihə | Vəzifə |
|---|---|
| `Promar.Pos.Wpf` | Toxunma üçün native Windows POS |
| `Promar.Pos.Service` | Lokal POS API, SQLite, mətbəx/hesab çapı və satış sinxronu |
| `Promar.Cloud.Api` | PostgreSQL üzərindən məhsul və satış API-si |
| `Promar.BackOffice` | Masaüstü ölçülərə uyğun React kataloq və satış ekranı |
| `Promar.BackOffice.Desktop` | Eyni Back-office ünvanını açan Windows WebView2 qabığı |
| `Promar.Contracts` | API-nin məhsul və satış məlumat formaları |

## Lokal development

Windows-da .NET 10 SDK və Node.js 24 + npm quraşdırıb PATH-də yoxla. VS2017 körpüsü üçün .NET Framework 4.6.2 targeting pack, desktop Back-office üçün Microsoft Edge WebView2 Runtime tələb olunur. Test üçün boş PostgreSQL bazası yarat və bağlantını öz mühitinə uyğun ver.

```powershell
dotnet build .\Promar.Resto.slnx --artifacts-path .\artifacts\build
```

API-ni ayrıca terminalda işə sal.

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__Promar = Read-Host 'Test PostgreSQL connection string'
dotnet run --project .\src\Promar.Cloud.Api --urls http://127.0.0.1:5081
```

React üçün başqa terminalda `src/Promar.BackOffice` qovluğunda `npm ci` və `npm run dev` işə sal. Lokal ünvan `http://127.0.0.1:5173/`. WebView2 həmin ünvanla işləyir. Server ünvanı üçün `PROMAR_BACKOFFICE_URL` dəyişəninə tətbiqin HTTPS ünvanını ver.

POS servisini layihənin kökündə ayrıca terminalda başlat.

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:Pos__DatabasePath = Join-Path (Get-Location) 'artifacts\dev\pos.sqlite3'
$env:Pos__CloudUrl = 'http://127.0.0.1:5081/'
dotnet run --project .\src\Promar.Pos.Service
```

POS pəncərəsini `Promar.Pos.Wpf` layihəsindən aç. POS servisi `http://127.0.0.1:5179/` ünvanını istifadə edir. Başqa development portunu `PROMAR_POS_URL` ilə seçmək olar. Servis konfiqurasiyasında `Pos__LocalKey` veriləndə WPF üçün eyni açar `PROMAR_POS_KEY` ilə ötürülür.

| Parametr | Təyinat |
|---|---|
| `Pos__CloudUrl`, `Pos__CloudKey` | Server API-si və terminala verilən açar |
| `Pos__KitchenPrinter__IpAddress`, `Pos__KitchenPrinter__Port` | Mətbəx ESC/POS printeri |
| `Pos__BillPrinter__IpAddress`, `Pos__BillPrinter__Port` | Hesab ESC/POS printeri |
| `Pos__SyncEverySeconds` | Kataloq yeniləməsi və satış növbəsinin ötürülməsi intervalı |
| `Cloud__AdminKey`, `Cloud__PosKey` | Serverin fərqli admin və POS giriş açarları |

Boş printer ünvanı ilə göndəriş lokal növbəyə yazılır və POS printerin təyin olunmadığını bildirir. Servis şəbəkədə yalnız konfiqurasiya edilmiş lokal printer ünvanına qoşulur. Pilot mətninin ölkə hərfləri üçün çap kod səhifəsi və 80 mm ölçü real avadanlıqla ayrıca təsdiqlənməlidir.

## Satış pilotunun qərarları

- Bir POS terminalı. Lokal servis və SQLite WPF terminalı ilə eyni Windows kompüterindədir. Kataloq Back-office-də əl ilə daxil edilir və servis vasitəsilə POS-a gəlir.
- POS əməliyyatları lokal saxlanır. Satış sabit əməliyyat ID-si ilə serverə ötürülür. Eyni ID və eyni məlumat təkrar gələndə ikinci satış yaranmır. Eyni ID fərqli satış məlumatı ilə gələndə server ziddiyyəti bildirir.
- Nağd və kart ödənişi POS-da qeyd olunur. Mətbəx və hesab çapları üçün ayrıca 80 mm LAN ESC/POS printerləri təyin edilir. Mətbəxə növbəti göndərişə yalnız əvvəl göndərilməmiş artım və yeni sətirlər düşür.
- Göndərilmiş məhsul və ya sifarişin ləğvi üçün ofisiantın hüququ yoxlanılır. Hüquq olmadıqda həmin əməliyyatı menecer PIN-i təsdiqləməlidir. Bu qayda xidmət qatında qurulmalıdır.
- İlk sınağın əhatəsi satışdır. Anbar, alış, istehsal, e-kassa və bank terminalı növbəti mərhələnin işidir.

Real restoran üçün ayrıca server ünvanı, istifadəçi və terminal səlahiyyətləri, şifrəli bağlantı və fiziki printer sınaqları tələb olunur. Cari development bağlantıları bu kompüterdəki izolyasiya edilmiş sınaq mühiti üçündür.
