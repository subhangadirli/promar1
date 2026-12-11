# PROMAR veb dizayn nümunələri

Bu qovluğu layihə qovluğu ilə yanaşı saxla. Cari maketlər vizual və qarşılıqlı əlaqə istinadıdır. Aktiv etalonlar ölçü və piksel müqayisəsi üçündür.

| Nümunə | Arxiv kökündən əmr | Açılan ünvan |
|---|---|---|
| POS | `node work/waiter-video-design/serve-local-pos.cjs 8085` | http://localhost:8085/pos |
| Back-office | `node work/backoffice-design/serve-local-backoffice.cjs 8086` | http://localhost:8086/ |

Əmrləri ayrı terminallarda işə sal. POS-un hazır [HTML maketi](outputs/ofisiant-video-maket.html) fayldan da açıla bilir. POS simulyatoru http://localhost:8085/ ünvanındadır.

- [Cari UX standartı](work/waiter-video-design/PROMAR-POS-UX-STANDARD.md)
- [Etalonların indeksi](docs/ui/BASELINE-INDEX.md). Təhvildə POS v6 və Back-office v1/v2/v3 dondurulmuş etalonları var.
- [Dizayn qəbul protokolu](docs/ui/PROMAR-DESIGN-GUARD.md)
- [VS2017 müqayisəsi](docs/ui/reviews/2026-12-09-vs2017-parity/REVIEW.md)

Hazır maketləri işə salmaq üçün Node kifayətdir. Avtomatik müqayisə üçün `tools/ui` qovluğunda Node asılılıqlarını quraşdır. Köhnə çəkiliş və yenidən paketləmə skriptlərindəki Chrome və Playwright fayl yollarını yeni kompüterə uyğunlaşdırmaq lazım gələ bilər. Dondurulmuş etalonları ayrı saxla və tətbiq çəkilişlərini müqayisə üçün ayrıca qovluğa yaz.
