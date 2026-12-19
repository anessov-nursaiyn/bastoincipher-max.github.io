# Project state

## S00 inventory — 2026-12-19 (repo revision 05d59ac, branch claude/project-thread-owg442)

**Actual stack (differs from ARCHITECTURE defaults, kept — see D11):** static PWA on GitHub Pages
(public repo `bastoincipher-max/bastoincipher-max.github.io`). One `index.html` (~3.9k lines, all UI + logic),
`i18n.js` (RU/KZ/EN dictionary), `cloud.js` + `vendor/supabase.js` (Supabase login + cloud sync of localStorage),
`tg.js` + `supabase/functions/telegram` (Telegram notifications), `sw.js` (offline cache).
Data robots: GitHub Actions `market.yml`, `news.yml`, `notify.yml` run `scripts/*.py`
(yfinance, FRED key in repo secrets) and commit `data/*.json`. No build step, no package manager, no lockfile.

**Launch:** `python3 -m http.server` in repo root → open `/index.html`. Live: GitHub Pages from `main`.
**Tests before S00:** none existed (baseline = 0 tests). Added in S04 below.

**Features present (code exists; NOT VERIFIED against V3 contracts unless stated):**
login/accounts + cloud sync (S01-like), manual trade entry/journal/positions/P&L in floats (S02/S05-like),
«Сделка» gate + «Калькулятор позиции» with market-regime limits (S04), portfolio/dashboard (S06-like),
market regime card, Maps, «Куда идут деньги» ETF holdings, screener, ideas, strong companies, company card,
position candle chart (Yahoo via robot), news RU/KZ (S07–S13-like, data via yfinance/free endpoints —
licences/entitlements NOT VERIFIED, G1), Telegram alerts (S16-like), books/lessons/habits/tasks (outside V3 scope).
Absent: CSV/XLSX broker import + reconciliation (S03), broker sync (S15), TWR/XIRR, paper trading, backtests.

**Known V3 conflicts (recorded, not silently resolved):**
1. Money math across the app uses JS floats, not Decimal (FINANCIAL_ENGINE). Fixed only for position sizing (S04).
2. No server side: provider calls run in GitHub Actions, user data in localStorage/Supabase (RLS NOT VERIFIED here).
3. Repo is public and served by Pages: everything committed, incl. `docs/`, is public.
4. yfinance/Yahoo is an unofficial source — research/demo grade, not a licensed quote API (G1 NOT VERIFIED).

## Slice table

| ID | Status | Evidence / changed files | Tests & exit code | Gates | Blockers | Next |
|---|---|---|---|---|---|---|
| S00 | TESTED | this file; inventory above | `python3 -I qa/reference_checks.py` → 0, 18/18 (reference only) | G0 PASS (repo + push branch access) | owner: provider budget, broker read-only rights | S04 |
| S04 (part: sizing core) | TESTED | `core/risk.js` (new), `tests/risk.test.js` (new), `index.html` calc() + paintK() use core, `sw.js` v41, `i18n.js` 2 strings, `package.json` | `node --test tests/*.test.js` → 0, 11/11; E2E Playwright on local server: baseline 999/9999 sh → fixed 1000/10000 sh, 0 page errors | G2 PASS for T01–T03, T21–T23, T46 (unit); G4 PASS local E2E; G5 PASS (no prior tests; UI flows unchanged); G1/G3 N/A | fees/slippage inputs not in UI yet; trade plan not persisted via core | S04b fees/slippage fields, then S03 import |

Live verification: NOT VERIFIED (not deployed; `main`/Pages unchanged until owner approves merge).
