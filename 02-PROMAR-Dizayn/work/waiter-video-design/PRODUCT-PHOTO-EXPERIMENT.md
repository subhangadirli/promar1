# Məhsul kartlarında foto — sınaq 01

Bu vizual sınaq istifadəçinin bəzi kartlarda şəkil görmək istəyi üçün hazırlanıb; hələ təsdiqlənmiş yeni UX qaydası deyil. Yalnız dörd demo məhsulda şəkil var, qalan kartlar əvvəlki kimi qalır. Qiymətlər, sifariş əməliyyatı, kartların ölçüləri, kateqoriya və panel davranışı dəyişmir.

| Məhsul ID-si | Foto atlasındakı hissə |
|---|---|
| `xengeli` | Sol yuxarı |
| `xengeli-q` | Sağ yuxarı |
| `nar` | Sol aşağı |
| `qaymaqli` | Sağ aşağı |

Mənbə: daxili ImageGen ilə yaradılmış nümunə yemək foto atlası; real restoranın məhsul fotoşəkilləri deyil. `product-photo-atlas-v1.webp` (640×640) optimallaşdırılmış lokal assetdir; `package-preview.cjs` onu maket HTML-nə daxil edir. İstehsal tətbiqində şəkillər PROMAR-ın öz məhsul məlumatlarından gəlməlidir.

Sınağı tətbiq edən hissələr: `interaction.js`-də `demoProductPhotos`, `style.css`-də `[data-photo]` və `.product-photo`. Sınağı geri götürmək üçün dörd demo foto uyğunlaşdırmasını çıxarmaq kifayətdir; təsdiqlənmiş UX standartını dəyişməyə ehtiyac yoxdur.

## ImageGen prompt

Use case: product-mockup. Asset type: one square 2×2 food photography sprite atlas for tiny thumbnails in a professional Azerbaijani restaurant POS. Exactly four separate equal-size square photos aligned seamlessly on a strict 2x2 grid, each filling exactly one quadrant; sharp straight boundaries at horizontal and vertical center, NO gutters, NO frames, NO labels, NO text. Top left: Georgian khinkali boiled large pleated dumplings with pinched tops on a cream ceramic plate. Top right: Georgian khinkali pan-fried until golden brown, same recognizable pleated shape, on a light ceramic plate. Bottom left: Azerbaijani nar qovurma, browned beef pieces with translucent onions and vivid pomegranate arils, on a ceramic plate. Bottom right: qaymaqlı toyuq, tender sliced chicken with creamy sauce and a little parsley on a ceramic plate. Close overhead/three-quarter restaurant menu food photography, tight crop, visually obvious dish in each small thumbnail. Consistent light warm neutral table, soft natural lighting, realistic not illustrations, natural cooked food textures; no hands, cutlery, text, logo, watermark. One perfectly regular atlas, each dish centered entirely within its own quadrant.
