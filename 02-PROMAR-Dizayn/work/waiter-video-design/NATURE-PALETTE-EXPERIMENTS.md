# PROMAR Restoran POS — təbiətdən ilhamlanan alternativ rənglər

03.12.2026: istifadəçi mövcud görünüşü bəyənib, həmin versiyanı qoruyaraq mavi rəngə əlavə təbii rənglərin sınaqdan keçirilməsini istəyib. Mövcud təsdiqlənmiş dizayn və UX qaydaları dəyişmir. Yeni rənglər yalnız müqayisə üçündür; istifadəçi konkret variantı seçənədək onları əsas dizayna tətbiq etmə.

## Qorunmuş versiya

- `outputs/promar-reng-00-esas.html` — 14 px kölgəli kateqoriya/məhsul ayırıcısı daxil, mövcud `outputs/ofisiant-video-maket.html` faylının olduğu kimi arxiv surəti. SHA-256: `5E90477CC721EC1077FE5B0306BF3F2B220B57EFCBEEAA9780C421409B4FC09C`.
- Əsas UX standartı: `PROMAR-POS-UX-STANDARD.md`. İndiki ekran ölçüləri, məzmun, funksiyalar, rəsmi PROMAR loqosu və Inter şrifti bütün variantlarda qorunur.

## Rəng sınaqları

| Variant | İlham | Fərqli rəng istifadəsi |
|---|---|---|
| 01 — Dəniz əjdahası | Gümüşü, mavi, firuzəyi | Firuzəyi mətbəx əməliyyatı; gümüşü-boz məhsul səthi və mavi-yaşıl kateqoriyalar. |
| 02 — Morfo | Kobalt və göy-qara | Daha dərin kobalt seçim, açıq polad-mavi səthlər, tünd mətn və aydın mavi konturlar. |
| 03 — Sümbül ara | Kobalt və qızılı sarı | Qızılı mətbəx əməliyyatı, yumşaq isti məhsul fonu, qızılı-bej yekun; ödəniş PROMAR mavisi qalır. |
| 04 — Buz quşu | Mavi, mis-narıncı və daş rəngi | Mis-narıncı mətbəx əməliyyatı, mavi-yaşıl kateqoriyalar, isti neytral məhsul fonu. |

## İkinci rəng sınağı (05–09)

İstifadəçi ilk dörd palitranı bəyənmədiyini, hazırda əsas PROMAR rəngini üstün tutduğunu və mavi zəhərli qurbağadan ilhamlanan variant istədiyini bildirdi. Buna görə ikinci dəstdə əsas zəmin `#E3EDF6`, əsas iş səthi `#F6F9FC` və alternativ səth `#EDF4FA` bütün variantlarda saxlanılır. Yalnız aşağıdakı məhdud vurğular sınaqdan keçirilir.

| Variant | İlham | Fərqli rəng istifadəsi |
|---|---|---|
| 05 — Mavi zəhərli qurbağa | Elektrik mavisi və tünd ləkələr | Canlı kobalt aktiv kateqoriya; antrasit-mavi qiymət nişanları; açıq mavi mətbəx düyməsi. |
| 06 — Mavi sağsağan | Açıq mavi, gümüşü və tünd göy | Gümüşü-boz ikinci dərəcəli düymələr və qiymət nişanları; tünd göy seçim. |
| 07 — Tovuzquşu | Mavi və firuzəyi | Tünd mavi-firuzəyi aktiv seçim, firuzəyi mətbəx düyməsi, açıq əsas PROMAR səthi. |
| 08 — Mavi ulduz balığı | Mavi və qum tonu | Əsas palitranı demək olar tam saxla; yalnız qiymət nişanları və Hesab düyməsində mülayim qum-bej. |
| 09 — Betta | Mavi və açıq bənövşəyi | Periwinkle mətbəx, qiymət nişanı və ikinci dərəcəli düymələrdə zərif lavanda çaları. |

İlham fotoşəkillərinin rəngləri təxmini şərh olunub, rəngölçmə aparılmayıb. 00 əsas variant və 01–09 sınaq faylları ayrıca qorunub. Müqayisə ekranında ilk və ikinci dəst arasında keçid mümkündür.

## Seçilmiş palitra və son düzəliş

İstifadəçi **08 — Mavi ulduz** variantını seçdi. Bu palitra indi əsas `outputs/ofisiant-video-maket.html` və `style.css`-də tətbiq olunub; 00 əvvəlki versiya və 08-in seçimdən əvvəlki sınaq faylı toxunulmaz arxivdir. Müqayisə ekranının 08 seçimi yenilənmiş əsas maketə açılır. Sol masa/ofisiant başlığı `#D9E8F5` fon və 2 px alt daxili ayırıcı ilə fərqləndirilir. Sağ menyu düyməsi 64×52 ölçüsünü saxlayır; açıq başlıq 64 px, bağlı zolaq 76 px, düymənin sağından və altından 6 px, üstündən 5 px aralıq saxlanır. Yeni qəbul qaydaları `PROMAR-POS-UX-STANDARD.md` sənədindədir.

Rənglər müşahidə olunan təbii ahənglərdən ilhamlanır, fotoşəkillərdən ölçülmüş rənglər kimi təqdim edilmir. Rəng yalnız əməliyyat və seçimin mövcud məna iyerarxiyasını gücləndirir; mətbəx, ödəniş və ləğv ayrı rənglərdə qalır. Ölçü və davranış üçün rəngdən asılı olmayan eyni maket istifadə olunur.

`nature-palettes.css` rəng qatlarını saxlayır. `package-nature-palettes.cjs` arxivdən ayrıca işlək HTML variantlar yaradır. `verify-nature-palettes.cjs` onların standart POS ölçüləri, kontrast və funksiyalarını yoxlayır. Baxış səhifəsi: `outputs/promar-reng-muqayise.html`.
