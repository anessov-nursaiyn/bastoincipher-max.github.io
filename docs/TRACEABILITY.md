# V2 → V3 requirement traceability (static mapping)

V2 preserved verbatim in reference/V2_BASELINE.txt for owner review. Mapping below is a section-level static review, not proof of implementation or exact semantic equivalence. Read archive selectively to resolve missing details; do not automatically apply superseded V2 rules. V3 changes documented in DECISIONS.

| V2 section | V3 active owner |
|---|---|
| 1–3 Role, context, operating | CLAUDE.md; PROJECT_STATE; ROADMAP S00 |
| 4 Design | DESIGN_SYSTEM; PRODUCT_SPEC |
| 5 Trading workspace | PRODUCT_SPEC TR-01..04; FINANCIAL_ENGINE; S01..06 |
| 6 Journal | TR-05..07; FINANCIAL_ENGINE; DESIGN_SYSTEM; S05 |
| 7 Risk calculator | TR-08; FINANCIAL_ENGINE; T01–03/T21–23/T46 |
| 8 Market | MK-01..02; DATA_CONTRACTS; TRADING_METHODOLOGY; S08 |
| 9 News | MK-03; DATA_CONTRACTS; SECURITY; S10 |
| 10 Maps | MK-04; ETF-02; DESIGN_SYSTEM; S11 |
| 11 Capital flow | ETF-01..02; FINANCIAL_ENGINE; DATA_CONTRACTS; S11 |
| 12 Stock strength | TRADING_METHODOLOGY; S12; T12/T35–36/T43–45 |
| 13 Screener | RS-01; TRADING_METHODOLOGY; S13 |
| 14 Ideas | RS-02; TRADING_METHODOLOGY; S14 |
| 15 Strong companies | RS-03; TRADING_METHODOLOGY; S13 |
| 16 Company intelligence | CO-01..03; FINANCIAL_ENGINE; S09 |
| 17 Watchlists, alerts, paper | AU-01..03; S13/S16; T16–17 |
| 18 Data | DATA_CONTRACTS; S07/S15; T11/T33–34/T41/T49 |
| 19 Architecture | ARCHITECTURE |
| 20 Security | SECURITY; CLAUDE.md gates; T15/T37–40 |
| 21 Roadmap | ROADMAP |
| 22–23 Gates/tests | CLAUDE.md; ACCEPTANCE_TESTS; qa/ |
| 24 Continuity | PROJECT_STATE; DECISIONS; CHANGELOG; README |
| 25 Operating standard | CLAUDE.md |

Intentional modifications: manual/import-first, broker trading-capable credentials blocked, default long-only automatic idea candidates (manual short sizing retained), explicit provisional scoring formulas and sector exclusions, provisional nonfunctional targets, no paid subscriptions by default. Scope for exact author-specific strategies remains verification-gated, proxies labelled. Actual implementation and full regression still require target repository and tests.
