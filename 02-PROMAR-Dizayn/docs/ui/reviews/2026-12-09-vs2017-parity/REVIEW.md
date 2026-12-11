# 09.12.2026 · VS2017 yığımı və cari PROMAR veb dizaynının müqayisəsi

**Hökm — eynilə köçürülmə FAIL.** VS2017 həlli pilot tətbiqin yığımını həyata keçirir. Cari 8086 məhsul siyahısı və kartı hər iki yoxlanılan ölçüdə React pilotundan fərqlənir. Native POS-un yığım mənbəyi cari 8085 ekranlarının yalnız bir hissəsini əhatə edir.

## Yoxlanan yığım

- `E:\PROMAR RESTO\Promar.Resto.VS2017.sln` Visual Studio 15 həllidir. `compat/VS2017/Promar.VS2017.csproj` .NET Framework 4.6.2 başlanğıc layihəsidir. Onun `build-modern.cmd` addımı `Promar.Resto.slnx`-i portativ .NET SDK ilə, React-i Vite ilə yığır. Debug başlanğıc faylı WPF POS-u, `backoffice` arqumenti ilə WebView2 hostunu seçir.
- `artifacts/vs2017/bin/Promar.Pos.Wpf/debug/Promar.Pos.Wpf.dll` SHA-256 `81105a1a01cfe855497156e4182c0dcd34fbe6b2bc1840c632cb04b4fcbd2ca3`. WebView2 DLL SHA-256 `6b4475bf2d9d9f8cda868b5ca234421c01d12a654ef7328c15b62f11f4b98d89`. WPF runtime bildirişi .NET 10.0 Windows Desktop göstərir. React hostunun standart ünvanı `http://127.0.0.1:5173/`-dür.
- Dondurulmuş manifestlər yoxlanıb. 8085 v6 `065e9f0ca749ecc6d6ccfcea3b7eaf444a71f1e385dd63fffd6bcfd035abf6b3`, 8086 v2 `ffa3eca9ca6b8eaf6a409654433999b89ce07eaff2393495216bc056330229c7`, Personal v3 `d625b0b44ca208f9845dcc1c7683bb630a67a48b4cb79051b134481857f77619`.

## Arxa ofis · cari 8086 və React pilotu

Chromium `158.0.8127.108`, 1× CSS DPR, az-AZ, Asia/Baku, reduced motion. Cari 8086 kataloqu və 5173 eyni 21 qrup və 138 məhsullu demo kataloqla, eyni `Meyvələr → Portağal → 3,50` seçimi ilə çəkilib. Pilot API oxunuşunun fixture cavabı brauzer kontekstində izolə edilib. Başlıq, açılış vəziyyəti və ekran ölçüsü hər səhnədə qeydə alınıb. Hər piksel sıfır tolerantlıqla RGBA səviyyəsində müqayisə edilib.

| Ölçü | Cari 8086 ilə fərqli piksel, siyahı | Cari 8086 ilə fərqli piksel, kart | Dondurulmuş v2 ilə fərqli piksel, siyahı / kart |
|---|---:|---:|---:|
| 1366×768 | 881 981 / 1 049 088 (84,071%) | 972 078 / 1 049 088 (92,659%) | 882 565 / 972 212 |
| 1024×768 | 674 021 / 786 432 (85,706%) | 709 422 / 786 432 (90,208%) | 674 078 / 709 556 |

1366×768-də eyni məhsulun veb kartı `(275,188,816,392)`, pilot kartı `(418,243,530,282)` CSS px. Kart 286 px dar, 110 px qısadır. Veb kartının 176×176 px foto sahəsi, sistem ID-si, Artikul, ölçü vahidi, məhsul növü, anbar və çap printeri sahələri pilotda görünmür. Veb toolbar `(224,52,1142,48)`, pilot `(237,65,1116,48)`. 1024×768-də 8086 sidebar 224 px, pilot 190 px ölçülüb. Personal, Avadanlıqlar, Database və Hesabat naviqasiyaları pilot menyusunda görünmür. V3 Personal ekranları üçün müvafiq səhnə çatışmır.

Pilotda qrupları açmaq, məhsulu seçmək, kartı klaviatura ilə açmaq və Escape ilə bağlamaq hər iki ölçüdə işləyib. `3,50` məbləği və `Portağal` adı təsdiqlənib. İki veb tətbiqində ölçülən viewport daşması və JS xətası 0-dır. Tam element-semantika müqayisəsi üçün əlavə uyğunlaşdırma tələb olunur. Native WebView2 hostunun ayrıca vizual renderi bu sınaqda ölçülməyib.

## Ön kassa · cari 8085 və VS2017 WPF

Cari `8085/pos#hall`, `#order`, `#order-open` və `#pin` 1366×768-də yenidən çəkilib. Masa 5-də 10 məhsul sətri və 210,20 AZN fixture-i, açıq əməliyyat paneli 338,86 px, ledger 478,09 px, yumru O keçidi 64×52 px ölçülüb. Bağlı rail 76 px, zalın yumru dik PRO/MAR keçidi 64×52 px-dir. Nöqtənin bağlıda sol, açıqda sağ görünüşü cari ekranlara və WPF assetlərinə baxışda aydındır. Bu qərar cari UX qeydinə əsaslanır. Köhnə v6 şəklində başqa nişan saxlanır.

| Fərq | VS2017 hədəfində sübut |
|---|---|
| Giriş və zal | WPF `App.xaml` birbaşa `MainWindow.xaml` açır. Cari vebdə PIN/loqo animasiyası, zal bölmələri və açıq hesab məlumatları ayrıca görünür. WPF `HallView` bir zal üçün 4 sütunlu grid, menyu bağlantı idarələridir. |
| Əməliyyat düzülüşü | WPF `ShowOperations()` 244 DIP açıq panel və 7 əməliyyat qurur. Vebdə 338,86 CSS px açıq panel, ayrıca miqdar bloku və əlavə əməliyyatlar görünür. Native DIP və veb CSS px fərqi cihazda ölçülməlidir. |
| Sifariş və dialoqlar | Cari vebdə ofisiant, qonaq, sifariş seçimi, məhsul şəkilləri, köçürmə, hesab bölmə və ləğv axınları var. Pilot mənbədə bu görünüşlər və idarələr çatışmır. WPF checkout diferensial nağd/kart blokları olan veb dialoqundan daha sadədir. |
| Uyğun mənbə qərarları | `PosTheme.xaml` 64×52 DIP, 26 DIP radius, eyni Inter və rəng resursları. WPF 12 DIP `SeamRow`, məhsul üçün 69+1 DIP sətri və sabit ledger qaydasını daşıyır. Bu nəzarət kod və asset yoxlaması ilə əhatə olunub. |

İlk pilotun native şəkillərində bir zal, 20 boş masa və 10,00 AZN bir məhsul nümunəsi var. [WPF hall nümunəsi](../../../../outputs/vs-pilot-wpf-hall.png) · [WPF sifariş nümunəsi](../../../../outputs/vs-pilot-wpf-order.png). Bu ayrı dataset və əvvəlki harness renderinə görə cari 8085 şəkilləri ilə native piksel sayı verilməyib. Native vizual/klaviatura/real toxunma və cihaz DPI bu VS2017 artefaktında **NOT VERIFIED** qalır.

## Yekun qəbul

- **Dəqiq görünüş:** React/cari 8086 və React/v2 **FAIL**. Cari 8085/WPF ekran əhatəsi **FAIL**. Native piksel sayı **NOT VERIFIED**.
- **Həndəsə:** React-də ölçülmüş kart və toolbar fərqləri təsdiqlənib. Hədəf native ölçülərinin tam matrisi **NOT VERIFIED**.
- **Davranış:** React pilotunun seçmə, Enter və Escape sınağı **PASS**. Təsdiqli ekranların tam əhatəsi **FAIL**. Native cihaz interaksiyası və avadanlıq **NOT VERIFIED**.
- **Sübutlar:** `screens/`, `web-measurements.json`, `verify-web.cjs`. Cari ekranlarla dondurulmuş etalonlar hesabatda ayrı saxlanılıb.
