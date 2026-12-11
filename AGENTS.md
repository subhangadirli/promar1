# PROMAR Restoran — Kök Agent Bələdçisi

Bu repoda işə başlayan hər bir proqramçı və ya agent aşağıdakı ardıcıllıqla hərəkət etməlidir:

1. **Aktiv yol xəritəsi və tapşırıq statusu:** Əvvəlcə [`ROADMAP.md`](ROADMAP.md) faylını oxu. Görüləcək işləri oradakı tapşırıq ID-lərinə (`P1-1`, `P2-1`, ...) əsasən seç və iş bitdikdə statusu + `İş Jurnalı` bölməsini yenilə.
2. **Kod və pilot qaydaları:** Mənbə kodunda dəyişiklik etməzdən əvvəl [`01-PROMAR-Layihe/AGENTS.md`](01-PROMAR-Layihe/AGENTS.md) və [`03-PROMAR-Texniki-Hesabat.html`](03-PROMAR-Texniki-Hesabat.html) sənədlərini nəzərə al.
3. **UI/UX və dizayn qaydaları:** Hər hansı interfeys dəyişikliyi üçün [`02-PROMAR-Dizayn/AGENTS.md`](02-PROMAR-Dizayn/AGENTS.md), [`PROMAR-POS-UX-STANDARD.md`](02-PROMAR-Dizayn/work/waiter-video-design/PROMAR-POS-UX-STANDARD.md) və [`BASELINE-INDEX.md`](02-PROMAR-Dizayn/docs/ui/BASELINE-INDEX.md) qaydalarına riayət et. Dondurulmuş etalonları (`02-PROMAR-Dizayn/docs/ui/baselines/`) heç vaxt dəyişdirmə.
4. **Doğrulama, commit və push:** Hər tapşırıq ID-si üçün [`ROADMAP.md`](ROADMAP.md#məcburi-doğrulama-əmrləri-linux--cross-platform) bölməsindəki uyğun build/E2E testlərini işlət, tapşırıq ID-si ilə ayrıca atomik commit at və `origin main`-ə dərhal pushla.
