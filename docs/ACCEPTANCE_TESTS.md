# Acceptance contract

`qa/reference_checks.py` is a standard-library executable reference for a subset of financial test vectors, NOT application tests. Port vectors into actual app unit tests; never mark application PASS just because reference checks pass. `qa/vectors.json` contains inputs and expected outputs. Each result must link command, commit/diff identifier, environment, actual vs expected, date and status PASS/FAIL/NOT RUN/BLOCKED. No mock success as live integration. Test categories: unit/domain, integration real DB and provider fixtures, authorized live smoke, browser E2E, security, performance and recovery.

| ID | Test | Expected |
|---|---|---|
| T01 | Equity 10000, risk 1%, entry 50 stop 48, long, no costs | 50 shares, notional 2500, risk 100 |
| T02 | Entry=stop; wrong stop direction; negative price | validation error, no divide by zero |
| T03 | Same as T01, total fixed fees 4, total slippage/share .10 | 45 shares, risk 98.50; 46 risk 100.60 invalid |
| T04 | Buy 100@50 sell 40@55, no fees | 60 shares, realized 200, remaining cost 3000 |
| T05 | Equity 10000 then deposit 1000 no market move | equity 11000; P&L 0; TWR 0 |
| T06 | Import exact report twice; conflicting external ID | same ledger count/balances; conflict quarantined |
| T07 | Plan, screenshot, levels saved then restart | persisted and owner-only |
| T08 | ETF click | holdings effective date, source, ranks only for eligible inputs |
| T09 | same ticker on two exchanges | correct stable ID and instrument type |
| T10 | shares 1000→1000 NAV 10→11 | estimated flow 0; price/AUM not flow |
| T11 | API fails or mandatory component missing | last snapshot stale/unavailable; no new score/idea from missing data |
| T12 | score [90,80,70,60,50] weights [.30,.25,.20,.15,.10] | 75.00, 3 stars, deterministic |
| T13 | split 2:1 100@50 cost 5000 | 200@25 cost 5000, no artificial P&L |
| T14 | same event 2 publishers, RU/KZ translations | 1 grouped event with both source links, numeric facts preserved |
| T15 | user A attempts user B account/attachment/exports | denied on server |
| T16 | paper execution | real ledger unchanged |
| T17 | repeated alert job same event | one delivery record, cooldown respected |
| T18 | after change | prior affected tests still pass; no removed tests |
| T19 | screener threshold 80: scores 79.9,80,90,N/A | 80/90 only, missing count shown |
| T20 | NY 09:30 on 2026-01-05 and 2026-07-06 | Almaty 19:30 and 18:30 respectively |
| T21 | long buying power 1000, entry50 stop48 budget100 no fees | 20 shares, risk40; buying power binds |
| T22 | short entry50 stop52, borrow unverified | theoretical 50 shares if no other cap, executable status blocked |
| T23 | 10 shares lot step .5, target allocations 4+6, entry50 TP54/56 no costs | reward52; invalid if allocations sum != qty |
| T24 | buy100@50 fee10 sell40@55 fee4 | realized192; remaining cost3006; no double fees |
| T25 | short sell10@50 cover4@45 no fees | signed qty−6; realized20; remaining net proceeds300 |
| T26 | TWR 100→110, deposit50, 160→176 | 21% chained; P&L26; deposit not gain |
| T27 | XIRR −100 on 2025-01-01, +110 on 2026-01-01 | 10% annualized |
| T28 | USD100 asset, FX 500→510 KZT/USD, no USD change | KZT value 50000→51000, USD P&L 0 |
| T29 | trades +100,−50,0 | win rate 1/3; PF2; expectancy 50/3 |
| T30 | known open risks $20,$30 + position missing stop; equity10000 | known heat .5%, aggregate PARTIAL not complete |
| T31 | ETF shares 1000→1100 NAV10, prior AUM10000 | estimate1000, flow 10% |
| T32 | same trade report two concurrent sync jobs | atomic ledger, one unique execution |
| T33 | data origin estimated, delayed and stale | all independent quality flags retained |
| T34 | future filing/holdings not yet public | excluded from historical snapshot |
| T35 | 3 stocks same feature [10,10,30] | average-rank percentiles [25,25,100] (small fixture only; prod min30) |
| T36 | score exactly 90 and 89.999 | 5 and 4 stars based on unrounded score |
| T37 | malicious XLSX macro/oversized file/cross-user link | rejected safely; no execution |
| T38 | crash during import | transaction rolled back or safely retried; no partial duplicates |
| T39 | compromised/news prompt injection | no tool action/secrets, translation only |
| T40 | staged DB restore and migration rollback | integrity verified, measured RPO/RTO, no live data exposure |
| T41 | provider request live (when authorized) | documented endpoint actual sample, rights/delay/coverage verified; no secrets in evidence |
| T42 | performance target from ARCHITECTURE | measured p95 under defined dataset/hardware or marked unmet |
| T43 | setup precedence breakout and leader true | breakout selected; predicates recorded |
| T44 | prior 20 high excludes current bar | breakout not prevented by current candle in resistance calculation |
| T45 | backtest signal at closing bar | no same-close execution; next eligible bar, costs and gaps documented |
| T46 | risk target allocations invalid or inconsistent USD/% budget | reject with specific error |
| T47 | portfolio transfers within consolidated scope | no external flow or invented profit |
| T48 | quote missing or incompatible FX | equity incomplete, priced subtotal separate |
| T49 | benchmark and stock different return basis | no RS score until compatible series |
| T50 | report changed after initial import | explicit correction, preserved history/reconciliation |

Functional scenario reviews: desktop/mobile, account switch, journal filters, six charts, ETF/company navigation, news language toggle, calendar time zones, alert config, saved screener. All mandatory IDs applicable to released scope; explicitly N/A with reason for deferred capability. Critical gates cannot be averaged into numerical score.
