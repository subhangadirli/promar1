# PROMAR Design Guard — piksel və UX köçürmə protokolu

Bu sənəd yeni PROMAR Restoran POS proqramı Visual Studio-da və ya digər inkişaf mühitində qurulanda dizaynın və davranışın eyni qalması üçün daimi qəbul qaydasıdır. **`promar_ui_designer`** dizaynı hazırlayır, tətbiq edir, özünün hədəfli sınaqlarını aparır və sahibin təsdiq etdiyi bütün vizual/UX qaydalarını, ölçüləri, ekran şəkillərini, həndəsə JSON-u və manifesti vahid versiyalı etalonda sənədləşdirir. **`promar_design_guard`** (`.codex/agents/promar_design_guard.toml`) yalnız real tətbiqə köçürülmədə və ya sahib ayrıca müstəqil yoxlama istəyəndə qoşulur; eyni etalonu oxuyur, ikinci dizayn qeydiyyatı yaratmır, fərqləri müstəqil ölçür və hesabat verir. Adi maket iterasiyalarında guard çağırılmır. `promar_knowledge` layihə məntiqi və gələcək AI inteqrasiyası üzrə ayrıca mütəxəssisdir.

## 1. İstinadların üstünlüyü

1. Sahibin yeni, açıq təsdiqlənmiş dizayn qərarı; digər hallarda [BASELINE-INDEX.md](BASELINE-INDEX.md) aktiv etalon göstəricisi.
2. `work/waiter-video-design/PROMAR-POS-UX-STANDARD.md` — razılaşdırılmış konkret ölçülər, rənglər, qarşılıqlı əlaqə və qəbul sınaqları. Aktiv etalonun dondurulmuş nüsxəsi ilə müqayisə et.
3. Aktiv etalonun `manifest.json`, dondurulmuş müstəqil HTML-i, mənbələri, PNG-ləri və hər elementin ölçü/koordinat məlumatı.
4. Hazırkı işlək maketin `index.html`, `style.css`, `interaction.js`, `package-preview.cjs` və real görünüşü. Lokal: `http://localhost:8085/`, birbaşa `/pos`; bunlar canlı maketdir, dondurulmuş versiyanı əvəz etmir.
5. `promar-pos-ui` skill və onun visual/verification/workflow istinadları.

Köhnə 1C yalnız iş məntiqini öyrənmək üçün tarixi mənbədir; PROMAR yeni müstəqil proqramdır. Maketdəki demo masa, məhsul, qiymətlər, PIN, printer, ödəniş və saxta bildirişlər real biznes və təhlükəsizlik qaydası deyil. `PRODUCT-PHOTO-EXPERIMENT.md`-dəki 4 foto hazırkı görünüşdə sınaqdır, real məhsul fotosu kimi qəbul olunmur. Rədd edilmiş əvvəlki PIN afişası və 00/01–07/09 rəng variantları arxivdir. Cari palitra 08 — Mavi ulduz, orijinal brendbook və Inter.

## 2. Nə qorunmalıdır?

| Hissə | Etalonda yoxlanacaq məqam |
|---|---|
| Giriş / Kilidlə | Vahid neytral ekran; orijinal 6,1 saniyəlik PROMAR loqo animasiyası bir dəfə oynayır, PIN toxunuşunda yenidən başlamır; reduced motion orijinal son kadr. Yalnız Restoran POS, PIN kod, 3×4 klaviatura (C, geriyə silmə), Giriş; demo yazısı POS səthində yoxdur. Maskalama, xəta, klaviatura, 13 toxunma idarəetməsi. |
| Zal / masalar | Üst brend/naviqasiya, 3 yastı zal bölməsi; tək aktiv 3 px alt xətt və yalnız aktiv bölmənin sağ ayırıcısının sola kölgəsi. Əsas zalın 19 demo masası, Terras 10, VIP zal 6; seçilən zal üzrə plan, status, açıq masa siyahısı, məbləğ və indikator. Zal dəyişməsi sifariş məlumatını dəyişmir, son masa və qayıdış zalı saxlanır. Sağ siyahının kölgəli nazik sol ayırıcısı, hər sifariş sətrinin 1 px `#94B5D0` çərçivəsi və yuxarı/aşağı kölgəsi, sütun başlığından ilk sətrə 6 px və sətirlər arasında 6 px aralıq (boş siyahıda əlavə padding yoxdur), alt demo status/ yekun zolağı yoxdur. Real masalar sonradan məlumatdan gəlir. |
| Əsas menyu | 2 bərabər qrup × 4 seçim; Zallar vurğulu, Zala qayıt, Kilidlə, təkrar başlıq/alt status yoxdur. |
| Sifariş | 3 zonalı iş səthi, 64 px yığcam masa/ofisiant başlığı, ledger, sabit yekun, seçilmiş sətir, sağda 76 px bağlı ikon zolağı, eyni hamburger, açıq panel, kateqoriya/miqdar sahəsi hizası. |
| Kateqoriyalar / kataloq | 21 demo kateqoriyanın 3×7 görünüşü; seçiləndə 3×3 pəncərə və filtrlənmiş məhsullar; 12 px kölgəli ayırıcı (standart xana ölçüləri saxlanır), standart xana ölçüsü, zero-gutter məhsul matrisi, sağ-alt qiymət nişanı, kataloq toggle; aktiv mavi, seçim/sürüşmə/sifariş qorunur. |
| Sağ əməliyyatlar | 11 qısayol, 64×52 hamburger, 28 px bağlı ikonlar, miqdar və sürətli dəyərlər, Mətbəxə göndər, Hesab, Ödəniş, Çap, Kataloq, 2 masa birləşdirmə ikonu, bölünən çek ikonu, ləğvlər, Çıxış. Açıq/bağlıda eyni semantika. |
| Modal və təsdiqlər | Qonaq sayı 352 px (56 px readout, 52 px klaviatura, 6 px aralıq, 48 px footer), miqdar, masa birləşdirmə, hesab bölmə, sətir/sifariş ləğvi, hesab, ödəniş nağd/kart, seçilmiş sətir, məbləğ, təsdiq/ləğv, fokus bərpası. |
| Fərqli vəziyyətlər | Boş/dolu masa, seçilmiş/seçilməmiş kateqoriya, filtr, bütün məhsullar, bağlı/açıq panel, disabled, keyboard-focus, xəta, uzun məhsul adı, məhsul şəkilli/şəkilsiz, sürüşmə və responsive sərhədlər. |

Mənbədəki seçimlər üçün `interaction.js::renderOrder/renderHall/renderMenu/renderPin/renderPinAuth/renderCatalog/renderModal`, `showDemo()`, `window.demo.snapshot()` və `data-action`/ `data-value` identifikatorlarına bax. Hədəf React/WinUI/WebView2 və ya digər framework eyni vizual/semantik kontraktı təmin etməlidir; komponent adları fərqli olduqda xəritə hazırla.

Cari pin kandidatında sahibin yeni tələbi ilə saatlar və 12 saniyəlik animasiya dövrü var (UX standartı §1). Aktiv v6 hələ əvvəlki bir dəfə oynayan görünüşü saxladığına görə həmin kandidatı etalona qarşı piksel eyniliyi kimi qəbul etmə. Yeni etalon təsdiqlənərkən sabit vaxt fixture-i, hər iki saatın sinxronluğu, orijinal 183 kadrın qorunması və WebP dövrü ayrıca yoxlanmalıdır.

## 3. Etalon və kandidatın çəkilməsi

Etalon sabit test məlumatı ilə, cihaz şkalası 1 və brauzer zoom 100% ilə alınır. Aktiv manifestdə hər şəklin dəqiq ölçüsü, ekran vəziyyəti, PNG SHA-256, həndəsə JSON-u və mənbə hash-ları saxlanılır. 800×600 (kompakt), 1024×768, 1280×800, 1366×768, 1280×1024, 1920×1080; portret uyğun səhnələr üçün 375×812. 800×600 ofisiant kompakt fallback-i etalonda müşahidə olunan vəziyyətdir, 1024+ əsas order qəbul standartıdır.

Yeni etalon versiyasını `promar_ui_designer` yalnız sahib yeni dizaynı təsdiq edəndə yaradır:

```powershell
node tools/ui/capture-baseline.cjs 2026-12-05-v7
```

Bu komanda yalnız **yeni ID** ilə; hazır aktiv etalonun üstünə yazma. Mənbə prototipi dəyişdirildikdən sonra paketlənmiş HTML-in uyğunluğunu yoxla. Canlı maketdə təsdiqlənməmiş dizayn namizədi varsa, onu yeni təsdiqlənmiş etalona qatma: təsdiqli mənbəni ayrıca izolyasiyalı qovluqda paketlə və çək. v3-də zal seçimi bu qayda ilə dondurulub, v2 ləğv görünüşü saxlanılıb. Etalon çəkilişi ilə gələcək real proqramın çəkilişi eyni şey deyil.

Visual Studio hədəfi üçün:

1. Hədəfin konkret işə salma əmri, tətbiq/solution, build/commit və platformanı müəyyən et. Orada müstəqil UI test fixture hazırlayıb etalonun seed vəziyyətlərini eynilə yarat: eyni sınaq məhsulları, masa və vaxt, qiymət, seçilmiş sətir, qonaq sayı, aktiv kateqoriya/panel/modal. **Canlı bazaya qoşulma.**
2. Eyni ekran ölçülərini, ölçü vahidini (CSS px/DIP/dp fərqini), zoom, DPR, brend, Inter font faylının faktiki yüklənməsini və renderer versiyasını qeyd et. Mümkünsə eyni Chromium/WebView2 versiyasında müqayisə et; native rendering üçün OS/hardware/renderer fərqini ayrıca ölç.
3. Hər vəziyyətə uyğun sabit ekran görüntüsünü PNG kimi, manifestdəki eyni nisbi `screenshot` yollarında, yeni kandidat qovluğuna yaz. **Müqayisə üçün görüntünü rescale etmə.** Global/OS chrome-u təbii şəkildə istisna etmək üçün eyni tətbiq client sahəsini tut, fərqləri gizlətmək məqsədilə sonradan kəsmə etmə.
4. Etalon geometriya JSON-u kontraktına uyğun kandidat elementlərinin koordinatlarını (CSS px normallaşdırılmış `rect`, `visibleRect`, scroll, bütün görünmə/disabled/fokus/ARIA/action/command sahələri və bütün recorded computed style) yaz. `elements[].id` etalonun sabit semantik ID-si ilə uyğunlaşdırılmalıdır; native/React selector fərqi olarsa, açıq xəritə yarat. `selector` və `tag` implementasiyaya aid olduğundan ölçü sınağında fərqli ola bilər, qalan etalon sahələri, null dəyərlər və səhnə metadata-sı (fixture/seed, design tokens, font, viewport, image status) normalizasiya edilərək təqdim olunmalıdır. Çatışmayan sahə fərqdir, onu gizlədərək PASS verme. Şəkil eyniliyi təkbaşına hit area və klaviatura məntiqini sübut etmir.
5. Animasiya üçün PNG statik son kadrı müqayisə et; real hərəkəti ayrıca yoxla: orijinal faylın hash-i, bir dəfə oynama, PIN toxunuşunda təkrar başlamama, son kadrda dayanma, yenidən girişdə oynama, reduced-motion.

## 4. Avtomatik müqayisə

```powershell
node tools/ui/compare-baseline.cjs --baseline docs/ui/baselines/2026-12-05-v6 --candidate <kandidat-qovlugu> --report docs/ui/reviews/vs-ilk-yoxlama --require-geometry --manifest-sha256 065e9f0ca749ecc6d6ccfcea3b7eaf444a71f1e385dd63fffd6bcfd035abf6b3
```

Skript PNG-lərin **dekod edilmiş piksellərini** eyni ölçüdə müqayisə edir (fayl sıxılması/metadata deyil), kanal fərqi 0, icazəli fərqli piksel faizi 0, həndəsə tolerantlığı 0 CSS px. O, ölçü uyğunsuzluğunu, itmiş ekranları, dəyişdirilmiş etalonu, fərqli element ölçü/koordinat/stili və çatışmayan elementləri bildirir. Yeni hesabat qovluğunda `comparison.json`, `comparison.md` və dəyən fərqlərin lokalizasiyası üçün magenta/oranj `diffs/` PNG-ləri yaranır. Etalonu heç vaxt dəyişdirmir. Yalnız bir halı yoxlamaq üçün `--case 1366x768/order` (dəqiq ID manifestdən).

- **EXACT_PIXELS_AND_GEOMETRY_PASS**: seçilən hallar üçün ölçülər, 0 fərqli piksel və müqayisə olunan həndəsə uyğundur. Bu, hələ davranış/hardware/backend təsdiqi deyil.
- **PIXELS_PASS_GEOMETRY_UNVERIFIED**: şəkillər eynidir, geometriya təqdim edilməyib. Tam qəbul sayılmır.
- **TOLERANCE_PIXELS_PASS_GEOMETRY_UNVERIFIED**: görüntülər yalnız açıq tolerantlıqla uyğun gəlir, həndəsə təqdim edilməyib. Tam qəbul sayılmır.
- **PASS_WITH_EXPLICIT_TOLERANCE**: sahibin açıq razılığı ilə fərqli renderer/DPI üçün konkret meyarlar tətbiq edilib; bu, 0 piksel fərqi demək deyil. `--channel-tolerance`, `--max-diff-percent`, `--geometry-tolerance` yalnız ölçülmüş fərq və əsaslandırma ilə.
- **FAIL**: fərq, çatışmayan hal, fərqli ölçü, geometriya problemi və ya etalon hash xətası. Mümkün qədər komponentə və mənbə faylına bağla.

Skriptin nəticəsini **davranış sınaqları ilə** birləşdir; eyni piksellərlə işləməyən düymə varsa qəbul etmə. Fərqli browser şrift rasterizasiyası və OS miqyası səbəbindən 100% eynilik mümkün olmaya bilər; fərqi gizlətmə və ölçülmüş nəticəni təqdim et.

`--pixels-only` görüntü təkrarolunma diaqnostikası üçündür (məsələn, iki müxtəlif həndəsə sxemli etalonun ümumi şəkilləri). Tam köçürmə qəbulunda `--require-geometry` seç və bu iki flaqı birlikdə istifadə etmə. Həmişə indeksdəki aktiv manifest hash-i ilə `--manifest-sha256` istifadə et. Etalonun özünü kandidat kimi vermək və ya iç-içə qovluqları müqayisə etmək bloklanır.

## 5. Davranış və real avadanlığın yoxlanması

`work/waiter-video-design/verify-preview.cjs` və `verify-pos-layout.cjs` hazırkı maketin funksional və həndəsə qəbul testləridir. Onların kontraktını kandidatın real koduna port et; yalnız ilkin maket testinin PASS olması yeni proqrama şəhadət deyil. Hər ekran üçün toxunma, mouse, klaviatura, fokus, scroll, ləğv və yanlış giriş, disabled, sıx ekran davranışını təkrar yoxla. Qeyd etməli olduğumuz əlavə vizual vəziyyətlər: qaydaya görə Kataloq toggle, eyni kateqoriyaya təkrar toxunma, panel açılıb bağlandıqda sifarişin dəyişməməsi, boş masada əməliyyatların bloklanması, ledger yekunları və qiymət nişanı, qonaq miqdarı modalı, açıq masa və zal seçimi, PIN/lock və motion.

Windows-da 100%/125%/150% display scale, real terminal ölçüləri, WebView2/Chromium fərqi; Android-də DPR/dp, touch hədəfi, screen density, cihaz klaviaturası/geri düyməsi, offline aktivlər, tam ekran safe areas ayrıca yoxlanmalıdır. Qəbul üçün real cihazda sınaq olmasa **NOT VERIFIED** qeyd et. Real ödəniş/çap/söhbət/siləmə test mühitində fake adapters ilə yoxlanır; production biznes qaydaları ayrıca hazırlanır.

## 6. Visual Studio-ya təhvil dəsti

Yeni solution qovluğu başqa yerdədirsə, aşağıdakıları solution layihə kökünə də daşı / referans kimi saxla:

- `AGENTS.md`, `.codex/agents/promar_ui_designer.toml`, `.codex/agents/promar_design_guard.toml`, `.codex/agents/promar_knowledge.toml`;
- `docs/ui/` (etalon versiya+manifest, yoxlama protokolu və hesabatlar), `docs/ai/PROMAR-AI-KNOWLEDGE.md`, `tools/ui/`;
- `work/waiter-video-design/` cari `index.html`, `style.css`, `interaction.js`, UX standartı, cari media/loqo və testlər, etalondakı dondurulmuş mənbə faylları;
- `work/promar-brand/promar-logo-horizontal-main1.svg`, lokal `Inter-VariableFont_opsz,wght.ttf` və `Inter-OFL.txt`; rəsmi `promar-logo.svg`, `pin-brand-motion-v2.webp`, `pin-brand-motion-final-v1.png`, gələcək native variantı üçün `pin-brand-motion-v1.webm`. Şəkil sınağı `product-photo-atlas-v1.webp` — görünüş fixture-i, production kataloq deyil.
- `outputs/ofisiant-video-maket.html` / `outputs/pos-ekran-olculeri.html` lokal vizual müqayisə.

Köhnə mütləq Windows yoluna bağlı Playwright skriptlərini yeni mühitdə portativ asılılıqlar və konfiqurasiya ilə işə sal. Capture/compare skriptləri `playwright` və `sharp` lokal paketlərini, uyğun browser executable-i və əvvəlki kompüterdəki hazır runtime fallback-i dəstəkləyir. Node, browser və Playwright versiyalarını manifestdən yoxla. Visual Studio özü piksel paritetini avtomatik təmin etmir; agentin qaydası yeni layihə daxilində ayrıca yoxlamadır.

Yeni mühitdə QA asılılıqları `tools/ui/package.json`-da sabitlənib. Lazım olduqda həmin qovluqda `npm install`, uyğun Chromium quraşdırılması və `npm test` işə salınır. Faktiki renderer və şkala manifestdəki ilə müqayisə edilməlidir.

## 7. Dəyişiklikləri yadda saxlamaq

Hər köçürmə işinin sonunda `docs/ui/reviews/` altında yeni hesabat yarat. Nəyi yoxladığını, hansı ID-də fərq və neçə piksel olduğunu, komponent/mənbə, düzəliş tövsiyəsi və təkrar sınağı saxla. Əvvəlki hesabatı silmə, etalonu dəyişmə. `promar_design_guard` hədəf kodunu avtomatik dəyişdirən agent deyil; sahib düzəliş istəyərsə implementing agent düzəldir və guard müstəqil yenidən test edir.

Hesabat dörd ayrı nəticə çıxarmalıdır: **görüntü/piksel**, **geometriya/əlçatanlıq**, **davranış**, **real cihaz/backend**. Ümumi qəbul yalnız tələb olunan bütün hissələr yoxlanmışsa verilir. Hazırda real Visual Studio tətbiqi və production inteqrasiyası bu maketin hissəsi deyil.
