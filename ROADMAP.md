# PROMAR Restoran — Layihə Yol Xəritəsi (ROADMAP)

> **Məqsəd:** Bu sənəd **PROMAR Restoran** layihəsinin vahid, uzunömürlü iş planı və tapşırıq reyestridir. Həm insanlar, həm də müxtəlif sessiyalarda çalışan agentlər üçün tək həqiqət mənbəyi kimi saxlanılır. Hər tapşırıq bitdikdə status və commit hash-i burada yenilənir.

---

## 1. Layihə Xəritəsi və Sürətli Başlanğıc

| Hissə | Yol | Təyinat |
|---|---|---|
| Texniki təhvil sənədi | [`03-PROMAR-Texniki-Hesabat.html`](03-PROMAR-Texniki-Hesabat.html) | Arxitektura, API müqavilələri, sinxronizasiya və qəbul vəziyyəti |
| Əsas kod bazası | [`01-PROMAR-Layihe/`](01-PROMAR-Layihe/README.md) | `.NET 10` (`Cloud.Api`, `Pos.Service`, `Pos.Wpf`, `BackOffice.Desktop`, `Contracts`), `React 19 + Vite 7` (`BackOffice`), `VS2017` körpüsü |
| Agent qaydaları (kod) | [`01-PROMAR-Layihe/AGENTS.md`](01-PROMAR-Layihe/AGENTS.md) | Pilot sərhədləri, servis təhlükəsizliyi və dizayn mühafizəsi |
| Dizayn istinadı və etalonlar | [`02-PROMAR-Dizayn/START.md`](02-PROMAR-Dizayn/START.md) | `8085` (POS) və `8086` (Back-office) maketləri, UX standartı, dondurulmuş etalonlar |
| Agent qaydaları (dizayn) | [`02-PROMAR-Dizayn/AGENTS.md`](02-PROMAR-Dizayn/AGENTS.md) | `promar_ui_designer` vs `promar_design_guard` məsuliyyət bölgüsü |
| Aktiv etalon indeksi | [`02-PROMAR-Dizayn/docs/ui/BASELINE-INDEX.md`](02-PROMAR-Dizayn/docs/ui/BASELINE-INDEX.md) | POS `2026-12-05-v6`, Back-office `v1/v2/v3` manifest hash-ləri |
| Son dizayn paritet hesabatı | [`02-PROMAR-Dizayn/docs/ui/reviews/2026-12-09-vs2017-parity/REVIEW.md`](02-PROMAR-Dizayn/docs/ui/reviews/2026-12-09-vs2017-parity/REVIEW.md) | Mövcud pilot kodu ilə veb dizayn arasındakı ölçülən fərqlər |

### Məcburi Doğrulama Əmrləri (Linux / Cross-Platform)

```bash
# 1. Cross-platform .NET 10 layihələrinin yığımı (Linux-da WPF cross-compile daxil)
dotnet build ./01-PROMAR-Layihe/src/Promar.Cloud.Api/Promar.Cloud.Api.csproj
dotnet build ./01-PROMAR-Layihe/src/Promar.Pos.Service/Promar.Pos.Service.csproj
dotnet build ./01-PROMAR-Layihe/src/Promar.Pos.Wpf/Promar.Pos.Wpf.csproj -p:EnableWindowsTargeting=true

# 2. React Back-office production yığımı
pnpm --dir ./01-PROMAR-Layihe/src/Promar.BackOffice run build

# 3. Lokal POS servisi izolyasiya testi (SQLite + ESC/POS + offline/restart)
node ./01-PROMAR-Layihe/src/Promar.Pos.Service/verify-local-service.cjs

# 4. Bulud API + real PostgreSQL + POS servisi + Back-office SPA E2E testi
node ./01-PROMAR-Layihe/src/Promar.Cloud.Api/verify-cloud-e2e.cjs
```

*(Windows mühitində əlavə olaraq `dotnet build .\01-PROMAR-Layihe\Promar.Resto.slnx` və VS2017 yığımı yoxlanılır.)*

---

## 2. Çox-Agentli İşləmə Protokolu (Handoff Qaydaları)

Hər hansı proqramçı və ya agent işə başlamazdan əvvəl bu qaydalara əməl etməlidir:

1. **Tapşırıq götürmə:** Aşağıdakı cədvəldən asılılığı tamamlanmış bir `TODO` tapşırığı seç, statusunu `IN_PROGRESS` et.
2. **Dəyişməz arxitektura prinsipləri:**
   - **Offline-first:** POS internet kəsildikdə SQLite üzərindən sifariş, çap və satışı fasiləsiz davam etdirməlidir.
   - **İdempotent əməliyyatlar:** Satış və ödənişlər sabit UUID (`OperationId`) saxlamalı, eyni ID dublikat yaratmamalı, dəyişmiş məzmun `409` qaytarmalıdır.
   - **Pul dəqiqliyi:** SQLite-da tam ədəd qəpik (`INTEGER`), PostgreSQL-də `numeric(12,2)`, C#-da `decimal` (float qadağandır).
   - **Təhlükəsizlik servis qatındadır:** Səlahiyyət, PIN yoxlaması və ləğv icazəsi UI-da deyil, etibarlı servis qatında (`Pos.Service` / `Cloud.Api`) təsdiqlənməlidir.
   - **Etalonlar toxunulmazdır:** `02-PROMAR-Dizayn/docs/ui/baselines/` daxilindəki dondurulmuş etalon faylları heç vaxt dəyişdirilməməlidir. UI dəyişikliklərində `02-PROMAR-Dizayn/AGENTS.md` qaydaları gözlənilməlidir.
3. **Atomik commit və push qaydası:** Hər tapşırıq ID-si üçün ayrıca, təmiz commit at (nümunə: `fix(pos-sync): isolate poison-pill sales with dead-letter status [P1-1]`) və hər commitdən sonra dərhal `origin main`-ə pushla. Digər yarımçıq faylları qarışdırma.
4. **Bitirmə meyarı (Definition of Done):** Kod yığılır (`0 error`), əlaqəli avtomatik test yazılıb/genişləndirilib `PASS` olur, bu `ROADMAP.md` faylında tapşırığın statusu `DONE` edilir və `İş Jurnalı` bölməsinə commit qeyd olunur.

### Status İşarələri
- `[x]` **DONE** — Tamamlanıb, test edilib, commit olunub
- `[~]` **IN_PROGRESS** — Hazırda üzərində işlənir
- `[ ]` **TODO** — Gözləyir
- `[!]` **BLOCKED** — Xarici şərt (məs. fiziki printer, Windows cihazı, sahib qərarı) gözləyir

---

## 3. Faza 0 — Təməl və Lokal Doğrulama (Mövcud Bazis)

| ID | Status | Tapşırıq | Əhatə / Sübut |
|---|---|---|---|
| `P0-1` | `[x]` | İlkin təhvil paketi və kod analizi | `01-PROMAR-Layihe`, `02-PROMAR-Dizayn`, `03-PROMAR-Texniki-Hesabat.html` tam oxunub, risklər çıxarılıb |
| `P0-2` | `[x]` | `.NET 10` cross-platform build + POS lokal smok-test | `Promar.Contracts`, `Promar.Cloud.Api`, `Promar.Pos.Service` (`0 warning/error`); `verify-local-service.cjs` **PASS** |
| `P0-3` | `[x]` | React Back-office production build doğrulaması | `Promar.BackOffice` (`vite build` → `dist/`, 540 ms, **PASS**) |
| `P0-4` | `[x]` | Canlı `Cloud.Api` + real `PostgreSQL` + `Pos.Service` + SPA E2E testi | `01-PROMAR-Layihe/src/Promar.Cloud.Api/verify-cloud-e2e.cjs` (**PASS**, commit `b691e1f`) |

---

## 4. Faza 1 — Pilot Dayanıqlığı və Kritik Bug-ların Həlli (Öncəlik: Yüksək)

*Məqsəd: İlk restoran sınağından əvvəl kod analizində aşkar olunmuş real işləmə/kilidlənmə risklərini aradan qaldırmaq. Hamısı hazırkı Linux mühitində kodlanıb avtomatik testlərlə doğrulana bilər (WPF dəyişiklikləri əlavə olaraq Windows-da yoxlanılmalıdır).*

| ID | Status | Tapşırıq | Hədəf Fayllar | Qəbul Meyarı |
|---|---|---|---|---|
| `P1-1` | `[x]` | **Sinxronizasiya head-of-line bloklanmasının həlli:** `400`/`409` kimi daimi xəta qaytaran satış digər sağlam satışların ötürülməsini dayandırmamalıdır; həmin qeyd `sync_error` / `sync_status` ilə işarələnib ayrıca operator növbəsinə (`GET /api/sales/sync-issues`, `POST /api/sales/{id}/retry-sync`) düşməlidir | `src/Promar.Pos.Service/PosStore.cs`, `Sync.cs`, `Program.cs`, `Models.cs` | 1 poison-pill (`409`) satışdan sonra yaradılan yeni satış uğurla buluda ötürülür; E2E testdə təsdiqlənir |
| `P1-2` | `[x]` | **WPF `pending-checkout.json` kilidinin (deadlock) aradan qaldırılması:** Zədələnmiş JSON açılışda `RefreshHallAsync()`-i dayandırmamalı; təkrar cəhddə servisdən `404`/`409` gələrsə (məs. masa artıq boşdursa və ya satış başqa cür bağlanıbsa) istifadəçiyə təhlükəsiz bərpa/təmizləmə axını verilməlidir | `src/Promar.Pos.Wpf/MainWindow.xaml.cs` | Zədələnmiş fayl təhlükəsiz kənara alınır, masa kilidi daimi qalmır; Windows-da yoxlanır |
| `P1-3` | `[x]` | **0,00 AZN məhsullu açıq masanın düzgün göstərilməsi:** `GET /api/tables` cavabına `lineCount` (və ya `hasOrder`) əlavə edilsin; WPF `Table.HasOrder` yalnız `Total > 0` əvəzinə sətir sayını yoxlasın | `src/Promar.Pos.Service/Models.cs`, `PosStore.cs`, `src/Promar.Pos.Wpf/PosApi.cs` | 0,00 AZN məhsul əlavə edilən masa zalda "Açıq" görünür; smok-testdə yoxlanır |
| `P1-4` | `[x]` | **Çap növbəsinin təhlükəsizliyi və idarəetməsi:** Printer konfiqurasiya olunmadıqda köhnə işlərin gələcəkdə birdən çap olunmasının qarşısı alınsın (ayrı status, məs. `skipped` və ya yalnız printer hazır olduqda növbəyə yazma qərarı); `uncertain` işlər üçün operator tərəfindən açıq təsdiqlə bağlama (`resolve`) və ya məcburi yenidən çap (`reprint`) endpointi + WPF-də çap növbəsi paneli | `src/Promar.Pos.Service/PosStore.cs`, `Printer.cs`, `Program.cs`, `src/Promar.Pos.Wpf/MainWindow.xaml*` | Printer sonradan qoşulanda köhnə test çekləri özbaşına çıxmır; `failed` və `uncertain` işlər idarə olunur |
| `P1-5` | `[x]` | **Vahid DTO müqavilələri (`Promar.Contracts`):** `Promar.Pos.Service` (və uyğun hissələrdə `Promar.Pos.Wpf`) təkrar yazılmış `ProductDto`, `SaleDto`, `SaleLineDto` tipləri əvəzinə `Promar.Contracts` layihəsinə referans versin | `src/Promar.Pos.Service/*.csproj`, `Models.cs`, `src/Promar.Pos.Wpf/*.csproj`, `PosApi.cs` | Tək DTO mənbəyi, 0 build xəbərdarlığı, hər iki E2E test **PASS** |
| `P1-6` | `[x]` | **Validasiya, təhlükəsizlik və satış API təkmilləşdirməsi:** React məhsul adı `maxLength` `160 → 140`; `Pos.Service`-də açar müqayisəsini SHA-256 + `FixedTimeEquals` və Kestrel `MaxRequestBodySize` (1 MB) əlavə etmək; `Cloud.Api` `GET /api/sales` üçün tarix aralığı (`from`, `to`) və səhifələmə (`limit`, `offset`) dəstəyi | `src/Promar.BackOffice/src/main.jsx`, `src/Promar.Pos.Service/Program.cs`, `src/Promar.Cloud.Api/Program.cs`, `PostgresStore.cs` | `verify-cloud-e2e.cjs` və `verify-local-service.cjs` yeni ssenarilərlə **PASS** |

---

## 5. Faza 2 — İstifadəçilər, Rollar, PIN Girişi və Ləğv Səlahiyyəti

*Məqsəd: Real restoranda hesabatlılıq üçün statik açardan real işçi/rol modelinə keçid və mətbəxə göndərilmiş məhsulun təhlükəsiz ləğvi (`03-PROMAR-Texniki-Hesabat.html` və `01-PROMAR-Layihe/AGENTS.md` məcburi tələbi).*

| ID | Status | Tapşırıq | Asılılıq | Qəbul Meyarı |
|---|---|---|---|---|
| `P2-1` | `[x]` | **Personal & Rol məlumat modeli (PostgreSQL + SQLite sync):** `employees`, `users` (POS PIN hash / Back-office login + şifrə hash), `roles` + icazə açarları (`pos.*`, `bo.*`, `pos.cancel_sent_item`, `pos.approve_cancel`) cədvəlləri və `Cloud.Api → Pos.Service` oflayn sinxronizasiyası | `P1-5` | İşçi/rol/PIN hash-ləri buludda yaradılır, SQLite-a sinxronlaşır; plaintext PIN heç yerdə saxlanmır |
| `P2-2` | `[x]` | **Back-office autentifikasiyası və Personal bölməsi:** Login/şifrə + sessiya/JWT autentifikasiyası (statik `X-Promar-Key` əvəzlənir, POS terminal açarı isə ayrıca terminal tokeni olur); React-də `Personal → İşçilər / İstifadəçilər / Rollar` CRUD ekranları (`backoffice-v3` etalonuna uyğun) | `P2-1` | Admin login ilə girir, işçi/rol yaradır, icazəsiz rol `403` alır; E2E testdə təsdiqlənir |
| `P2-3` | `[x]` | **POS ofisiant PIN girişi və sessiya izləmə:** `Pos.Service`-də `POST /api/auth/pin` (rate-limit ilə), aktiv ofisiantın sifariş/satış qeydlərinə (`waiter_id`) yazılması; WPF-də açılış PIN ekranı və "Kilidlə" funksiyası | `P2-1` | Oflayn rejimdə PIN girişi işləyir, hər satışda ofisiant ID-si buluda ötürülür |
| `P2-4` | `[x]` | **Göndərilmiş məhsul/sifariş ləğvi + Menecer PIN təsdiqi + Audit:** `POST /api/orders/{tableId}/items/{productId}/cancel` və `/cancel-order`; ofisiantın ləğv hüququ varsa icra olunur, yoxdursa menecer PIN-i servis qatında yoxlanır; ləğv səbəbi, kim etdi, kim təsdiqlədi auditi SQLite → PostgreSQL sinxronlaşır + mətbəxə ləğv çeki çap olunur | `P2-3` | Hüquqsuz ofisiant menecer PIN-siz `403` alır, düzgün menecer PIN-i ilə ləğv + audit qeydi yaranır |

---

## 6. Faza 3 — Fiziki Restoran Pilotu və İstehsalat Yerləşdirməsi

*Məqsəd: Sistemi ilk real restoranda 1 POS + 2 LAN printer + 1 Linux bulud serveri ilə canlı işə salmaq.*

| ID | Status | Tapşırıq | Asılılıq | Qəbul Meyarı |
|---|---|---|---|---|
| `P3-1` | `[!]` | **Real 80 mm LAN ESC/POS printer sınağı:** Fiziki mətbəx və hesab printerlərində Azərbaycan hərfləri (`ə, ğ, ı, ö, ş, ü, ç`) üçün kod səhifəsi (`CP857`/`CP1254`/`UTF-8` və ya raster fallback), 42/48 sütun eni, kağız kəsmə və kəsilmə ssenarilərinin testi | Fiziki printer | Mətbəx və hesab çekləri real kağızda oxunaqlı çıxır, `Printer.cs` profili sabitləşir |
| `P3-2` | `[x]` | **Linux Bulud Server yerləşdirmə paketi:** `Promar.BackOffice` `dist/` çıxışını `Promar.Cloud.Api/wwwroot`-a birləşdirən publish skripti, `Containerfile` (`podman`) və ya `systemd` servis faylı, HTTPS reverse proxy (Caddy/Nginx) nümunəsi, gündəlik avtomatik `pg_dump` backup skripti | `P1-6`, `P2-2` | Tək əmr ilə build/publish olunur, HTTPS üzərindən API + Back-office işləyir, backup bərpa testi **PASS** |
| `P3-3` | `[x]` | **Windows POS quraşdırıcı və konfiqurasiya:** `Promar.Pos.Service` Windows Service quraşdırma skripti (auto-restart, lokal SQLite backup, firewall/loopback yoxlaması), `Promar.Pos.Wpf` + `Promar.BackOffice.Desktop` buraxılış paketi və ilkin quraşdırma sənədi | `P1-2`, `P1-4`, `P2-4` | Təmiz Windows terminalında 10 dəqiqədən az vaxtda quraşdırılıb açılır |
| `P3-4` | `[!]` | **Pilot qəbul sınağı (Restoran #1):** 1 iş günü paralel/sınaq rejimi: internet kəsilməsi, kompüter restartı, mətbəx delta çapı, ləğv auditləri, gün sonu satış tutuşdurması | `P3-1`, `P3-2`, `P3-3`, Windows cihazı | Sıfır itmiş çek, sıfır dublikat satış, sahib tərəfindən yazılı qəbul |

---

## 7. Faza 4 — Dizayn Etalonuna Tam Köçürmə (UI/UX Parity: 8085 & 8086)

*Məqsəd: `REVIEW.md`-dəki **FAIL** fərqlərini bağlayaraq real `Promar.Pos.Wpf` və `Promar.BackOffice` tətbiqlərini təsdiqlənmiş etalonlara (`2026-12-05-v6`, `backoffice-v2`, `backoffice-v3`) uyğunlaşdırmaq. UI dəyişiklikləri `02-PROMAR-Dizayn/AGENTS.md` qaydalarına uyğun olaraq dizayner + müstəqil guard prosesi ilə aparılır.*

| ID | Status | Tapşırıq | İstinad Etalon | Qəbul Meyarı |
|---|---|---|---|---|
| `P4-1` | `[x]` | **Back-office Kataloq tam pariteti:** 816×392 px yığcam məhsul kartı (176×176 foto sahəsi, sistem ID, artikul, ölçü vahidi, məhsul növü `Hazır/İstehsal/Xammal`, anbar, çap printeri), dinamik növ alt menyuları, 3-nöqtə sətir menyusu, klaviatura picker-i, toolbar/sidebar ölçüləri | `2026-12-06-backoffice-v2` | 1366×768, 1024×768, 800×600 ölçülərində həndəsə və davranış qəbulu |
| `P4-2` | `[ ]` | **Back-office Servis modulları (`Avadanlıqlar` və `Database`):** Printer/POS/E-kassa/Bank terminalı avadanlıq qeydiyyatı ekranı; lokal/bulud DB ayarları, sinxronizasiya vəziyyəti və POS terminallar reyestri | `outputs/promar-backoffice-equipment*`, `database-*` | Bütün CRUD əməliyyatları real API-yə bağlıdır, `0` JS/overflow xətası |
| `P4-3` | `[ ]` | **WPF POS Zal, PIN və Sifariş ekranı tam pariteti:** PIN giriş ekranı (loqo + saat), çoxlu zal tabları (Əsas zal, Terras, VIP), vizual zal/masa planı redaktoru, 11 əməliyyatlı sağ panel (338 px açıq / 76 px bağlı), qonaq sayı modalı, kateqoriya 3×3 / məhsul matrisi | `2026-12-05-v6`, `PROMAR-POS-UX-STANDARD.md` | 1024×768 və 1366×768 Windows toxunma ekranında min 48–72 DIP hədəflər və UX qaydaları ödənilir |
| `P4-4` | `[ ]` | **WPF POS əlavə əməliyyatlar və tarixçə:** Masa köçürmə və zallararası birləşdirmə, hesab bölmə, qarışıq `Nağd + Kart` ödəniş və qalıq kalkulyatoru, `Cari satışlar`, `Bağlı sifarişlər`, `Ləğv tarixçəsi`, `Aylıq satışlar`, `X/Z hesabat` | `work/waiter-video-design/` | Bütün əməliyyatlar `Pos.Service` SQLite tranzaksiyaları ilə işləyir, audit qorunur |
| `P4-5` | `[!]` | **Müstəqil `promar_design_guard` qəbul yoxlaması:** Real `BackOffice` (WebView2/Chromium) və `Pos.Wpf` (Windows DPI 100%/125%/150%) üzərində piksel, həndəsə, klaviatura və toxunma yoxlaması; yeni hesabatın `02-PROMAR-Dizayn/docs/ui/reviews/` altına yazılması | `PROMAR-DESIGN-GUARD.md` | 4 meyarın (piksel, həndəsə, davranış, cihaz/backend) açıq nəticəsi sənədləşdirilir |

---

## 8. Faza 5 — Post-Pilot Genişlənmə və İnteqrasiyalar

*Məqsəd: Tək terminallı satış pilotundan tam restoran ERP/POS sisteminə keçid.*

| ID | Status | Tapşırıq | Qeydlər |
|---|---|---|---|
| `P5-1` | `[ ]` | **Çox-terminallı restoran dəstəyi (Multi-POS):** Bir restoranda bir neçə ofisiant terminalının eyni lokal servisə LAN üzərindən (HTTPS/mTLS) qoşulması, masa kilidləməsi / optimist versiyalanma | `Pos.Service` hazırda yalnız `127.0.0.1` dinləyir |
| `P5-2` | `[ ]` | **Anbar, Alış və İstehsal (Reseptura):** Xammal alış sənədləri, məhsul tərkibi (resept), satış zamanı anbar qalığından avtomatik silinmə və inventarizasiya | `bo.raw`, `bo.production`, `bo.report-purchases`, `bo.report-stock` |
| `P5-3` | `[ ]` | **E-kassa (Fiskal) və Bank Terminalı inteqrasiyası:** Azərbaycan fiskal e-kassa adapteri (çek çapı, geri qaytarma, Z-hesabat) və bank POS terminalı bağlantısı | İdempotent ödəniş dövlət maşını + uğursuz/naməlum tranzaksiya bərpası |
| `P5-4` | `[ ]` | **Hesabatlar və Auditli AI İnteqrasiya Nöqtələri:** Back-office `Alış / Satış / İstehsal / Qalıq` analitik hesabatları (export + filtr); gələcək sahib/admin AI köməkçisi üçün yalnız read-only/auditli server API nöqtələri | `02-PROMAR-Dizayn/AGENTS.md` qaydalarına uyğun olaraq birbaşa DB girişi olmadan |

---

## 9. İş Jurnalı (Agentlər və Sessiyalar Arası Sinxron Qeydlər)

| Tarix | Tapşırıq ID | Commit | İcra Edilən İş və Yoxlama |
|---|---|---|---|
| 2026-12-11 | `P0-1`, `P0-2`, `P0-3` | `a189973` (bazis) | Tam kod və dizayn analizi; `.NET 10` (`Contracts`, `Cloud.Api`, `Pos.Service`) build **PASS**; `verify-local-service.cjs` **PASS**; `Promar.BackOffice` `vite build` **PASS** |
| 2026-12-11 | `P0-4` | `b691e1f` | İzolyasiya olunmuş `PostgreSQL` + `Cloud.Api` + `Pos.Service` + `BackOffice` SPA E2E skripti ([`verify-cloud-e2e.cjs`](01-PROMAR-Layihe/src/Promar.Cloud.Api/verify-cloud-e2e.cjs)) əlavə edildi və **PASS** oldu |
| 2026-12-11 | — | `c8d5ca4` / `081e23c` | Bütün fazalar, tapşırıq ID-ləri və çox-agentli handoff qaydaları ilə [`ROADMAP.md`](ROADMAP.md) və kök [`AGENTS.md`](AGENTS.md) yaradıldı, push qaydası sabitləndi |
| 2026-12-11 | `P1-1` | `94b49d9` | Daimi `400`/`409`/`422` satış rəddləri `sync_failed_at` ilə karantinə alınır, sağlam satışları bloklamır; `GET /api/sales/sync-issues` və `POST /api/sales/{id}/retry-sync` əlavə edildi; hər iki E2E test **PASS** |
| 2026-12-11 | `P1-2` | `d9c8181` | Zədələnmiş `pending-checkout.json` kənara alınaraq zal açılışı qorundu; terminal `400`/`404`/`409` rəddində təhlükəsiz təmizləmə düyməsi (`CheckoutDiscard`) əlavə edildi; WPF `-p:EnableWindowsTargeting=true` build **PASS** (`0 warning/error`) |
| 2026-12-11 | `P1-3` | `b350c58` | `GET /api/tables` cavabına `lineCount` əlavə edildi, WPF `Table.HasOrder` sətir sayına görə yeniləndi; `Pos.Service` + `Pos.Wpf` build və hər iki E2E test **PASS** |
| 2026-12-11 | `P1-4` | `c249209` | Printersiz göndərişlər `unconfigured` statusunda saxlanır (sonradan özbaşına çap olmur), `uncertain` üçün `/reprint` (`confirmed: true`) və `/resolve` endpointləri + WPF `HallMenu` çap növbəsi paneli əlavə edildi; buildlər və hər iki E2E test **PASS** |
| 2026-12-11 | `P1-5` | `1058c45` | `Promar.Pos.Service` və `Promar.Pos.Wpf` vahid `Promar.Contracts` DTO-larına keçirildi, dublikat `ProductDto`/`SaleDto`/`SaleLineDto` silindi; 3 .NET build (`0 warning/error`) və hər iki E2E test **PASS** |
| 2026-12-11 | `P1-6` | `1d4ebea` | React `maxLength=140` + qiymət həddi/qəpik cəmi, `Pos.Service` SHA-256 `FixedTimeEquals` + 1 MB `MaxRequestBodySize`, `Cloud.Api` `GET /api/sales` `from`/`to`/`limit`/`offset` əlavə edildi; bütün buildlər və E2E testlər **PASS** |
| 2026-12-11 | `P2-1` | `a036525` | `Promar.Contracts`-a `PermissionKeys`, `SecretHash` (PBKDF2-SHA256) və Personal/Rol DTO-ları; PostgreSQL `promar_roles`/`promar_employees`/`promar_users` CRUD + unikal PIN qorunması + `/api/pos/staff` (parol hash-siz); `Pos.Service` SQLite `pos_roles`/`pos_users` oflayn sinxronizasiyası və `/api/staff` əlavə edildi; 3 .NET build və hər iki E2E test **PASS** |
| 2026-12-11 | `P2-2` | `98042ae` | PostgreSQL `promar_sessions` (SHA-256 token hash, `HttpOnly` + `Bearer`, CSRF guard), `/api/auth/status|setup|login|me|logout`, rate-limit (`429`), rol əsaslı `403` nəzarəti və `Promar.BackOffice` Login/Setup + `Personal → İşçilər / İstifadəçilər / Rollar` CRUD UI (`backoffice-v3` üslubunda) əlavə edildi; bütün buildlər və E2E testlər **PASS** |
| 2026-12-11 | `P2-3` | `5ea6fac` | `Pos.Service`-də oflayn PIN autentifikasiyası (`/api/auth/status|pin|me|logout`), `PinRateLimiter` (`429`), SQLite `pos_sessions` + `table_orders` (`waiter_id`/`waiter_name`), `SaleDto` ofisiant bağlanması və çek başlığı; WPF toxunma-dostu `PinView` + `Kilidlə` düyməsi; Back-office `Sales` ofisiant sütunu; bütün buildlər və E2E testlər **PASS** |
| 2026-12-11 | `P2-4` | `901e3fc` | `Pos.Service`-də göndərilmiş məhsul/sifariş ləğvi (`/cancel`, `/cancel-order`), servis-qatı `pos.cancel_sent_item` / Menecer PIN (`pos.approve_cancel`, rate-limit) təsdiqi, `EscPosReceipt.KitchenCancellation` mətbəx ləğv çeki, SQLite `cancellations` → PostgreSQL `promar_cancellations` idempotent sinxronizasiyası; WPF `CancelOverlay` + lokal `Ləğv tarixçəsi`; Back-office `#cancellations` ekranı; bütün buildlər və E2E testlər **PASS** |
| 2026-12-11 | `P3-2` | `d0edca8` | `Promar.Cloud.Api`-də `ForwardedHeaders` (`Cloud__TrustedProxies`, HTTPS reverse-proxy `Secure` cookie + real IP rate-limit), təhlükəsizlik/cache başlıqları və `/api/health/ready` əlavə edildi; `01-PROMAR-Layihe/deploy/cloud-linux/` altında vahid `publish.sh`, Podman `Containerfile` + `podman-compose.yml`, `systemd` servis/timer, Caddy/Nginx HTTPS nümunələri, `backup-postgres.sh` / `restore-postgres.sh` və `verify-backup-restore.sh` yaradıldı; bütün buildlər, backup/restore E2E və mövcud E2E testlər **PASS** |
| 2026-12-11 | `P3-3` | `f660d94` | `Promar.Pos.Service`-ə xarici `pos-service.json` (`PROMAR_POS_CONFIG` / `%ProgramData%\PROMAR\POS\pos-service.json`) və WAL-təhlükəsiz onlayn SQLite backup (`POST /api/backup` + `PRAGMA integrity_check` + SHA-256 + saxlama müddəti) əlavə edildi; `Pos.Wpf` və `BackOffice.Desktop` üçün `client-config.json` dəstəyi əlavə edildi; `01-PROMAR-Layihe/deploy/pos-windows/` altında `publish-windows.ps1`/`.sh`, `install-pos.ps1` (Windows Service `LocalService` + auto-restart + NTFS ACL + Firewall loopback + gündəlik Scheduled Task), `backup-pos-sqlite.ps1`, `verify-pos-terminal.ps1`, `uninstall-pos.ps1` və `README.md` yaradıldı; 4 .NET build (`win-x64` cross-publish daxil) və E2E testlər **PASS** |
| 2026-12-11 | `P4-1` | `feat(backoffice-catalog) [P4-1]` | `Promar.Contracts` + PostgreSQL `promar_products`/`promar_product_groups` genişləndirildi (`serial` Sistem ID, `artikul`, `productType`, `unit`, `warehouse`, `printer`, `photo`, `recipe`, soft-delete tombstone, qrup CRUD + sıralama API-ləri); `promar_ui_designer` ilə `Promar.BackOffice`-də `2026-12-06-backoffice-v2` tam pariteti tətbiq edildi (`catalog.jsx`, `desktop-controls.jsx`: 816px yığcam məhsul kartı, 176×176 foto, `Tərkib` resept bölməsi, `DesktopPicker` + inline `+ Yeni qrup`, 3-nöqtə sətir menyusu, dinamik növ alt menyuları, yığılan 52px icon-rail); 1366/1024/800 Playwright self-test, bütün buildlər və E2E testlər **PASS** |
