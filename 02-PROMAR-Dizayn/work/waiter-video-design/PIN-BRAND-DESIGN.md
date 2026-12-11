# PROMAR giriş ekranı — orijinal brend animasiyası

## Cari variant (02)

İstifadəçi əvvəlki foto və reklam şüarlı afişa tipli variantı bəyənmədi. Yeni istiqamət: vahid brendbook neytral səthi, orijinal sifariş edilmiş animasiya, minimum mətn və iş aləti kimi kompakt PIN klaviaturası. Giriş ekranında görünən demo mətnləri yoxdur; simulyatorun özündə girişin sınaq rejimi olduğu izah edilir.

- Orijinal mənbə: `C:/Users/Администратор/Desktop/LOGO PROMAR/PROMAR BRENDBOOK/Promar Logo/Logo transparent.mov` (1080×1920; ARGB; 183 kadr; 6,1 s; audio originalda var). Mənbə dəyişdirilməyib.
- Web üçün `pin-brand-motion-v2.webp` (720×240, şəffaf, 183 kadr, 1 dövr) eyni animasiyanın yalnız boş üst/alt sahələri kəsilmiş, ölçüsü optimallaşdırılmış və səsi çıxarılmış variantıdır. Tam animasiya üçün alpha bbox bütün kadrlarda x=0..1079, y=795..1106; kəsim x=0, y=772, 1080×360.
- `pin-brand-motion-final-v1.png` orijinal videonun 6,0 saniyədəki kadrıdır; azaldılmış hərəkət və statik fallback üçün istifadə edilir. Reklam illüstrasiyası əvəzinə bu assetlər maketə daxil edilir.
- `pin-brand-motion-v1.webm` VP9 alpha video törəməsi gələcək native/web implementasiyası üçün saxlanılıb. Lokal maket isə mövcud img-src CSP qorunmaqla bir dövrlü WebP seçir.
- PIN mətn və klaviatura əməliyyatları `renderPinAuth()` vasitəsilə yenilənir; brend elementi PIN yazarkən DOM-dan çıxarılmır.

## Əvvəlki variant (01, istifadəçi tərəfindən rədd edilib; arxiv)

İstifadəçinin istədiyi vahid tam ekran giriş kompozisiyası. Forma və PIN davranışı mövcud demodan qorunub; real autentifikasiya bu maketin hissəsi deyil.

- Reklam vizualı: `pin-restaurant-v1.webp` (1280 × 853, lokal optimallaşdırılmış asset), daxili ImageGen ilə yaradılmış fotoillüstrasiya.
- Rəsmi loqo: `work/promar-brand/promar-logo-horizontal-white.svg`; `package-preview.cjs` yalnız qara kvadrat artboardu çıxarır və orijinal ağ konturu saxlayır, `promar-logo-white.svg` yaradır.
- Hər iki asset paketləmə zamanı maket HTML-nə yerləşdirilir, internetdən asılı deyil.

## ImageGen prompt

Use case: ads-marketing. Asset type: editorial photograph for the left brand half of a professional PROMAR restaurant point-of-sale employee login screen. A refined, real Azerbaijani restaurant at early evening, close candid scene of a waiter in a clean black uniform using a compact touchscreen POS terminal at the service counter, seen in natural three-quarter profile. Frame the terminal and hands clearly at the lower center/right, with elegant warm walnut tabletop, softly defocused restaurant tables and warm pendant lighting behind. Realistic current commercial touchscreen, subtle blue-gray blurred interface with absolutely no legible text or brand marks, device is part of everyday restaurant service rather than posed ad. Premium restrained editorial photography, natural textures, soft lighting, authentic hospitality, neutral warm wood balanced with navy and muted steel-blue elements. Landscape 3:2 composition, no overdramatic effects, no neon, no floating UI, no typography, no logos, no watermark. The image will be cropped to a versatile horizontal band under a real brand logo, so keep the important action central and visible.
