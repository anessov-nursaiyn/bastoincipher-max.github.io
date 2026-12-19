# Decision register

| ID | Decision | Status |
|---|---|---|
| D01 | Modular instruction system; V2 archived for traceability | package design adopted |
| D02 | Local manual/import-first MVP, no automatic orders, no trading-capable keys | proposed safer default |
| D03 | Modular monolith + PostgreSQL, no Redis until justified | provisional if new repo |
| D04 | USD primary, KZT reporting, RU/KZ news | inherited V2 |
| D05 | FIFO manual default; broker method per account | proposed; reconcile/confirm |
| D06 | Strength weights retained, momentum changed to acceleration; thresholds and universe proposed | unvalidated research hypothesis |
| D07 | No paid subscriptions until approved; vendor selection gated | budget unknown |
| D08 | p95/RPO/RTO provisional targets | measure and approve |
| D09 | Initial auto-ideas long-only, manual short planning; optional modules deferred | proposed scope |
| D11 | 2026-12-19: keep existing static PWA (GitHub Pages + Supabase + Actions robots) instead of Next.js/PostgreSQL default; pure modules in `core/` with node:test. Alternative: rewrite — rejected (working app, owner data in localStorage). Reversible. | adopted (S00), owner may revisit |
| D12 | 2026-12-19: money math in core uses scaled BigInt decimals (12 dp), no dependency. Alternative decimal.js — avoided to keep zero deps. | adopted (S04) |
| D10 | Model-specific presets labelled approximations until author methodology verified | no false attribution |

For new decisions: date, alternatives, rationale, impacted requirement IDs, reversibility, approval status and migration/test implications. No arbitrary change to financial rules without version update.
