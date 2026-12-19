# Roadmap — vertical slices, dependencies and exit conditions

No date promises. Owner approves paid services and scope changes. One slice per development cycle; independent slices may proceed despite blocked provider. P0 is deliberately local and usable with manual/import data. Data health foundations before automated market ingestion. V2 scope retained in PRODUCT_SPEC.

| Slice | Scope | Dependency | Exit proof |
|---|---|---|---|
| S00 | Inspect repo, baseline tests, state, provider matrix | access | factual inventory, commands, next slice |
| S01 | auth + account creation, DB, local startup | S00 | two accounts persist, cross-owner denial |
| S02 | ledger/manual executions & cash, position and P&L | S01 | exact accounting fixtures, persistence |
| S03 | import preview/commit CSV/XLSX, reconciliation | S02 | duplicate/conflict/correction tests |
| S04 | risk calculator → trade plan | S01 | reference vectors, UI validation, no order |
| S05 | journal, partial fills, attachments, candle levels (fixture or permitted source) | S02/S04 | end-to-end trade reopen, private file checks |
| S06 | combined home/portfolio, TWR/XIRR/analytics, FX | S02/S05 | account switch, cash-flow test, real/paper separation |
| S07 | provider contracts, data health, approved quote/candle adapter | S00/S01 | sample request + quality tests; if blocked stay demo/local |
| S08 | Market Today 6 charts, calendar and breadth | S07 for own metrics | correct symbols/status, stale fallback |
| S09 | company profile, fundamentals & analysts | S07 | source/period/currency verified |
| S10 | news ingest/translate/dedup | approved source + AI | RU/KZ sample and numeric integrity |
| S11 | ETF universe/holdings/flows, heatmaps | S07 | snapshot and flow fixture; drilldown |
| S12 | strength/market regime/setup engine | S07/S11 | deterministic score, missing-input tests, research label |
| S13 | screener/strong companies/watchlists | S09/S12 | filters, saved list, sector methods |
| S14 | idea engine + historical validation | S12 | out-of-sample report or research-only status |
| S15 | broker read-only sync | S03 + confirmed rights | permission, idempotency, reconcile; otherwise keep import |
| S16 | alerts/worker/paper/briefing | relevant sources + S06/S14 | delivery dedup, isolated sim, freshness |
| S17 | staging, performance, backup/restore, release | approved scope | all relevant gates with evidence, owner release permission |

P0 usable exit: S01–S06, with local launch and deterministic tests; not a live terminal. P1–P4 map to S07–S16. No release of an unverified capability under a live label. Optional modules (backtesting UI, replay, stress, correlation, attribution, earnings, strategy builder) independent backlog; add only after owner prioritizes. Before each slice select acceptance IDs and define exact implementation commands based on repo.
