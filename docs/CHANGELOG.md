# Changelog

## 2026-12-19 — V3 adoption + S04 sizing core (branch claude/project-thread-owg442, not deployed)
- Added V3 instruction system: `CLAUDE.md`, `docs/`, `qa/`, `reference/V2_BASELINE.txt`, `docs/V3_PACKAGE_README.md`.
- New `core/risk.js`: deterministic position sizing in exact decimals (scaled BigInt), fees/slippage, buying-power cap,
  lot step, short = THEORETICAL (not executable), validation codes, target reward with allocation check.
- Fixed: «Сделка» and «Калькулятор позиции» lost one share on prices with cents due to float rounding
  (e.g. 10 000 $, 1 %, 1.10/1.00 → 999 instead of 1000; 50.10/49.90 → 499 instead of 500).
- `tests/risk.test.js` (node:test, 11 tests) ports vectors T01–T03, T21–T23, T46 + regression; `npm test`.
- Service worker cache `bastion-v41` now includes `core/risk.js`.
