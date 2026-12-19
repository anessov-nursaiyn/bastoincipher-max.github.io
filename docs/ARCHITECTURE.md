# Architecture — defaults pending repository inspection

Новый проект: modular monolith, Next.js/TypeScript, Tailwind/shadcn, PostgreSQL/Prisma, server-side services, Lightweight Charts/Recharts, Docker Compose локально. Отдельный worker с durable jobs в PostgreSQL; Redis только при измеренной необходимости. Не навязывать этот стек существующему рабочему коду. Версии/лицензии проверить, закрепить lockfile. Dev/staging/prod раздельны; реальные credentials только в разрешённой среде.

## Границы
UI → authenticated application services → pure domain functions → repositories/provider adapters. Модули: identity/settings, instruments, accounting, trades/risk, market-data, ETF, screening/ideas, company, news, notifications, ops. Accounting единственный владелец ledger и derived positions; trade journal владеет планами/заметками/изображениями, не изменяет broker fills. Market-data владеет нормализованными observations, остальные читают immutable snapshots. AI не изменяет ledger и не вычисляет итоговые финансовые значения. Provider adapters не доступны напрямую браузеру.

## Контракты приложения (проектные, не внешние API)
Версионированный `/api/v1` или эквивалентные типизированные handlers. JSON Decimal как строка, ISO UTC time, стабильные IDs. Ошибки `{code,message,requestId,details}` без секретов; 400 validation, 401 auth, 403/404 isolation, 409 conflict, 429 rate limit, 503 dependency. Cursor pagination и bounded page size. Mutations с idempotency key при импорте/создании операций и optimistic version для плана. Все ID проверять по владельцу.

| Контракт | Вход → результат |
|---|---|
| accounts / portfolio | account scope, asOf, currency → equity, positions, returns, risks, quality |
| imports preview / commit | file → normalized rows, duplicates, invalids, reconciliation; confirmed preview token → atomic import result |
| trades / attachments | trade id, plan/fills refs, version → journal record; private attachment id |
| risk/preview | equity, side, prices, fees, step → deterministic qty, loss, reward, reason codes |
| instruments / quotes / candles | stable instrument id, range, interval → typed data with provenance |
| etfs/{id}/holdings / flows | asOf → snapshot, holdings/flows, method, quality |
| screening / scores / ideas | filters, universe, snapshot id, method version → rows + coverage |
| companies / news / events | instrument id, locale, cursor → sourced observations |
| alerts / health | rule, channel, state → authorized rule; non-secret diagnostics |

## Storage
Users, Settings, BrokerAccounts, Instruments (stable ID, exchange/currency/type + symbol history), Orders(read-only import), Executions, LedgerEntries/CashTransactions, Positions(derived), Trades, TradePlans/PlanVersions, TradeScreenshots, PortfolioSnapshots, Quotes, Candles, ETFProfiles/Holdings/Flows, Fundamentals, AnalystTargets, StrengthScores, Ideas, Watchlists/Items, News/Translations, Events, Alerts/Deliveries, DataSources, SyncLogs, Jobs, Outbox, AuditLogs. Owner/account FK; source/external transaction id unique per account; append-only ledger with correction references; snapshot key instrument/source/observedAt/version. Files private, metadata in DB. No destructive cascade of financial history. Monetary columns Decimal precision and scale documented per asset; quantize only at display/broker settlement boundaries.

Import: stage → normalize → validate → preview → commit transaction → reconcile. Exact duplicate skip; conflicting external id quarantine; corrected row requires revision/reversal, never overwrite silently. Transfers link legs; partial imports visibly incomplete. Manual positions labelled opening balance with provenance, not invented trade history.

Jobs: idempotency key (job type, source, partition, window, version), atomic claim/lease, limited retries with backoff/jitter, dead-letter + recovery; outbox transaction for events. Repeated webhook/poll must not duplicate ledger/news/alerts. Respect quota and time budget. Events include schema version, id, occurredAt, correlationId, entityId; only internal payload needed. Use batching/cache, not one call per visible ticker.

## Nonfunctional targets (provisional, measure on staging)
At 1 user, 5k instruments, 100k ledger rows and 5 concurrent requests: cached dashboard p95 ≤ 1.5 s server response, filtered page ≤ 1 s, risk calculation ≤ 200 ms; external provider latency measured separately, bounded timeouts. Test dataset and hardware record. No guarantee before measurement. Default backup target RPO 24h/RTO 4h; verify restore. Deploy via repeatable build, CI lint/typecheck/tests, migration dry-run on staging, rollback plan and owner authorization. Forward-fix for incompatible DB migrations; backup before irreversible schema changes. Health endpoints non-secret; logs structured, request ids; error monitoring without financial payloads. No external deployment without permission.
