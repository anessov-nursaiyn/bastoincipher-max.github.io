# Changelog

## 2026-12-23 — Habits: colour emoji restored (owner: «Да»; deployed to main)
- `hIco` shows the habit's own emoji again instead of the line-icon mapping (EMO_LI kept, unused). sw `bastion-v57`.

## 2026-12-23 — «Ещё» menu: colour emoji icons restored (owner: «С лево стороны правильно»; deployed to main)
- Reverted the 2026-12-21 line icons in «Ещё», the account button (🏦) and the book «Инсайт» placeholder (📷) back to colour emoji. «Личное» still opens «Ещё».
- sw `bastion-v56`.

## 2026-12-23 — Phone: «Личное» opens the icon menu (owner said «жүкте»; deployed to main)
- Mobile tab «Личное» now opens the «Ещё» page with line icons (was: Привычки); tab stays highlighted there.
- Book «Инсайт» placeholder: 📷 emoji → line camera icon.
- sw `bastion-v55`. Tests: `node --test tests/*.test.js`.

## 2026-12-23 — Карта желаний as a wish board (owner said «жүкте»; deployed to main)
- The 9-cell grid became one board: «Моя мечта» circle in the centre, 8 spheres on rays, up to 4 pinned photos, a handwritten wish and an affirmation note per sphere (ready suggestions for names and affirmations). Portrait layout on phones, whole board on one screen in full-screen mode.
- Until a sphere has own photos it shows four sample photos on its theme (`wishpics/`, CC0, sources in `wishpics/SOURCES.md`); samples are never saved as user data and follow the sphere name.
- Under it: Колесо жизни (1–10 per sphere), Новая привычка (days of the month), Важно сейчас and Цели на месяц (5 lines each). Separate from Привычки.
- `wish` data is read unchanged (new optional field `a`); tools are saved in the new meta key `wtool`. Layout idea from the owner's shop screenshots; no seller brand, photos or texts used. sw `bastion-v53`.
- Tests: `node --test tests/*.test.js` → 35/35; Playwright 390, 768, 1024, 1366, 1440, 1920 px with a simulated cloud, data of the previous version included. Real account: NOT VERIFIED.

## 2026-12-23 — «Мечта»: wish map first, Big Dream 2027, sphere colours (owner said «жүкте»; deployed to main)
- «Мечта» opens on «1. Карта желаний»: 9 cells, each with up to 4 own photos, a wish and an editable name; full-screen view; «Дальше» leads to the plan. Писать / Отмечать / Итоги moved under «2. План 2027». The home card still opens the plan directly.
- Logic in `core/wish.js`; synced meta key `wish`. Photos go to the user's private storage and need a login.
- Board centre shows a decorative «Big Dream 2027» until the owner types an own goal. Each of the 8 spheres has its own colour (name, pale cells, done actions), also on phone and in Итоги. sw `bastion-v52`.
- Tests: `node --test tests/*.test.js` → 29/29; Playwright 1440/390 px with a simulated cloud: map, board and tracking flows. Upload to the real account: NOT VERIFIED.

## 2026-12-23 — Вкладка «Мечта» (owner said «жүкте»; deployed to main)
- Goal board moved from План to its own route `#dream`: first tab before «Главная» (desktop nav and phone bar, now 6 items), coloured coral→magenta, coloured page title. План keeps Таблица / Радар фаз. Home card links to «Мечта». Data keys unchanged. sw `bastion-v51`.
- Tests: `node --test tests/*.test.js` → 25/25; Playwright: board and tracking flows, nav overlap check 1000–1920 px × RU/KZ/EN with a simulated profile name: none; no page errors.

## 2026-12-23 — Доска 2027: daily tracking (owner said «жүкте»; deployed to main)
- Board modes «Писать / Отмечать / Итоги». «Отмечать»: tap a written action to mark it for the day (board on desktop, list on phone), day arrows, day progress, streaks. «Итоги»: month %, calendar, per-sphere and per-action stats, weekday schedule, «Не отслеживать». Samples are never tracked.
- Главная: card «План 2027 сегодня» (only when there are own actions) → opens «Отмечать».
- Logic in `core/board.js`; data in meta key `btrk` {log, cfg}. Separate from Привычки. Fix: selected weekday buttons (also in Привычки) were white on white. sw `bastion-v50`.
- Tests: `node --test tests/*.test.js` → 21/21, exit 0; Playwright local 1440/390 px, no page errors. Cloud sync: NOT VERIFIED live.

## 2026-12-23 — Напоминание дня: animal mindset cards (owner said «жүкте»; deployed to main)
- Once a day, on Главная, a sheet shows one of six cards (picture + text) in series order; same card for the day on every device. Never opens over login, forms, other sheets or other screens. Card also stays on Главная; tap to browse all six.
- «Показывать каждый день при входе» switches the pop-up off (synced meta key `wis`); "seen today" is per device (`bc_wisSeen`).
- `core/wisdom.js`, `tests/wisdom.test.js`, `wisdom/*.jpg` (cropped from the owner's screenshots of an Instagram post by miletino_money), RU/KZ/EN strings. sw `bastion-v49`.
- Tests: `node --test tests/*.test.js` → 17/17; Playwright phone 390/320 and desktop 1440: once per day, next day, off switch, no page errors.

## 2026-12-23 — План: «Доска 2027» (owner said «жүкте»; deployed to main)
- План opens on a 9×9 goal board: main goal → 8 spheres → 8 actions each; every cell is typed by hand. Sample texts (RU/KZ/EN) are grey placeholders only and are never saved as user data; «Примеры» hides them. «На весь экран» = full-screen board.
- Phone (<1000px): 3×3 overview with n/8 counters, tap a sphere → its own 3×3. Таблица and Радар фаз unchanged, one tap away; the chosen tab is remembered (`bc_rview2`).
- New `core/board.js` (pure logic) + `tests/board.test.js`; i18n.js: Kazakh words starting like a Russian month/weekday (e.g. «сенім») are no longer turned into a month; data in meta key `board` (local + cloud sync). sw `bastion-v48`.
- Tests: `node --test tests/*.test.js` → 17/17, exit 0. Playwright local: 1440/1920/1024/390 px, edit → reload, full screen, no page errors, no clipped cells. Cloud sync of the new key: NOT VERIFIED live.

## 2026-12-21 — Line icons across the whole app (branch, not deployed yet)
- Привычки: habit icons (list, chips, month stats, edit list, icon picker, suggestions, detail sheet, Руханият buttons) now render as line SVG icons. Stored data unchanged: emoji in `h.ic` are mapped to icons at render time (`EMO_LI`/`hIco`), unknown emoji fall back to text.
- Camera/photo buttons (Finviz screen, broker screen, book page photo, insights, cover), «Куда идут деньги» card, file row in Книги, 📷/💬 markers in habit summaries, 🎉 in progress card, 🏦 in account note → line icons. Toasts lost their emoji (plain text).
- Shared helper `LI` + `ico(name)` + `.li` CSS. sw `bastion-v47`. Tests: `node --test tests/*.test.js` → 13/13, exit 0. Visual check: headless Chrome 400px (Привычки, habit sheet, icon picker, Новая сделка), no page errors.

## 2026-12-21 — Line icons in «Ещё» menu (owner said «жүкте»; deployed to main)
- «Ещё» menu: 14 emoji icons and 2 account-row icons replaced with line SVG icons in the nav style (stroke, currentColor, tinted tile kept). Account button 🏦 → line bank icon. Logo unchanged.
- sw `bastion-v46`. Tests: `node --test tests/*.test.js` → 13/13, exit 0. Visual check: headless Chrome phone 390px, «Ещё» before/after.

## 2026-12-20 — Audit fixes (owner said «жүкте»; deployed to main)
- Dashboard: «NaN%» when no deposit and no positions → 0.0% (`sh=dep>0?inv/dep*100:0`).
- Главная «Свободно»: negative value now red with hint «Покупки больше пополнений: внесите депозит».
- Phone header (≤520px): wordmark «BASTION CIPHER» no longer cut; compact header buttons ≤400px.
- Новости: «Обновить» button no longer overflows on phone. Gate/fundamental checklist circles visible (#9AA5B5 border).
- Telegram: no `tg_links` request without login (local mode).
- i18n.js: ~80 new KZ/EN entries (Моя цель, Выберите, Фундаментал проверка list, sectors, screener/ideas setups, dashboard limits).
- sw `bastion-v43`. Tests: `node --test tests/*.test.js` → 11/11; Playwright 22 views × phone/desktop, 0 page errors, 0 horizontal overflow.

## 2026-12-19 — V3 adoption + S04 sizing core (branch claude/project-thread-owg442, not deployed)
- Added V3 instruction system: `CLAUDE.md`, `docs/`, `qa/`, `reference/V2_BASELINE.txt`, `docs/V3_PACKAGE_README.md`.
- New `core/risk.js`: deterministic position sizing in exact decimals (scaled BigInt), fees/slippage, buying-power cap,
  lot step, short = THEORETICAL (not executable), validation codes, target reward with allocation check.
- Fixed: «Сделка» and «Калькулятор позиции» lost one share on prices with cents due to float rounding
  (e.g. 10 000 $, 1 %, 1.10/1.00 → 999 instead of 1000; 50.10/49.90 → 499 instead of 500).
- `tests/risk.test.js` (node:test, 11 tests) ports vectors T01–T03, T21–T23, T46 + regression; `npm test`.
- Service worker cache `bastion-v41` now includes `core/risk.js`.
