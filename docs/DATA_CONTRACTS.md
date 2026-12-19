# Data contracts and source selection

Проверка публичной документации: 19.12.2026. Это НЕ проверка доступа к тарифу, ключу или live endpoint. Бюджет владельца неизвестен; по умолчанию $0 дополнительных платных подписок до согласования. Для каждого источника заполни фактическую матрицу endpoint/auth/coverage/cost/quota/delay/rights/storage/sample/test date/status. До live используйте fixtures, ручной импорт и бесплатные разрешённые данные.

| Набор | Предпочтительный кандидат | Fallback | Целевая частота / допустимая свежесть (проектные значения) |
|---|---|---|---|
| Шесть графиков | TradingView widgets | лицензированный OHLCV + собственный график | по источнику; явная задержка/неизвестная задержка |
| Quotes и OHLCV | FMP либо лицензированный market data provider | разрешённый брокерский feed | quotes 60s при подтверждённом праве; EOD swing после закрытия + 2h; 260+ sessions, предпочтительно 5 лет |
| Broker | официальный отчёт Freedom (MVP) | read-only TraderNet после проверки прав | ручной импорт; sync целевой 5 min при разрешении |
| Holdings | issuer snapshot | FMP | ежедневно проверять публикацию; старше 5 торговых дней предупреждение, учитывать заявленную частоту фонда |
| Fund flows | issuer/provider reported net flows | оценка shares outstanding × NAV | дневной, после публикации; не заполнять пропуски |
| Fundamentals | SEC/issuer filings | FMP normalized | проверка ежедневно, после нового filing; period & publication time |
| Targets | licensed analyst feed (FMP кандидат) | N/A | daily; показывать возраст и horizon; индивидуальные >90d помечать как старые, консенсус по методике провайдера |
| News | licensed API / publisher RSS | официальные releases/SEC | poll 5–15 min в пределах quota; source/event/publication times |
| Macro/calendar | Fed/BLS/BEA/FRED/issuer calendars | лицензированный календарь | daily + event updates; даты релизов и ревизии |
| FX USD/KZT | официальные курсы НБК для отчёта | broker conversion actual для исполнения | дневной, указывать дату и метод; не смешивать |
| Breadth | собственный расчёт по point-in-time universe | licensed breadth | EOD; coverage ≥95% для полного индикатора |

Частоты — цели, не обещания. При неподтверждённом real-time не использовать для внутридневных сигналов; swing идеи рассчитывать по последней полностью завершённой сессии. На выходных EOD не считать stale только по часам. Для quotes статус STALE если превысили утверждённый порог с учётом режима сессии. Для delayed feed показывай фактическую задержку, отдельно возраст наблюдения. Установи политику свежести на каждый dataset; если SLA провайдера неизвестен, label UNKNOWN и критический расчёт блокируется. Стоимость оценивать по объёму запросов, batch, лицензии, AI tokens, storage; утвердить потолок, 80% quota предупредить, 100% остановить некритический polling.

## Каноническая запись
instrumentId, dataset, value/typed payload, unit, currency, exchange, provider, sourceRecordId, observationTime, publishedAt, retrievedAt, effectiveFrom, reportingPeriod, revision, methodologyVersion, session, provenance, quality. UTC timestamps; trading date биржи отдельно. Decimal string для денег. Идентификатор инструмента не равен тикеру. При неоднозначности mapping — quarantine. Для ETF holdings отдельный as-of effective date; сумма весов может отличаться от 100 из-за cash/derivatives/rounding; не нормализовать скрытно.

Независимые измерения: origin OBSERVED/REPORTED/ESTIMATED/DEMO; latency REALTIME/DELAYED/EOD/UNKNOWN; freshness FRESH/STALE/UNKNOWN; availability AVAILABLE/PARTIAL/UNAVAILABLE; validation VALID/CONFLICT/INVALID/UNVERIFIED. Не своди в один enum. Для derived records сохраняй input snapshot IDs; качество наследует самый слабый обязательный input. N/A != 0. Если conflict unresolved, не рассчитывай зависимый score/risk/idea. Отдельно session PRE/REGULAR/POST/CLOSED. Для исторических данных только available-at ≤ decision time, хранить revisions; если timestamp публикации неизвестен, не использовать в point-in-time backtest.

Raw OHLCV для execution и levels; split-adjusted OHLCV для технических индикаторов (объём обратно пропорционален split factor); total-return adjusted series для сопоставимой доходности, если доступна; иначе явно price return для всех сравниваемых. Не смешивать подходы. Свечи должны иметь уникальный interval/time, OHLC consistency, nonnegative volume; missing sessions и duplicates проверять по exchange calendar. Аномалии quarantine; не forward-fill котировки для сигналов.

Provider failover: проверь identity, timestamp, unit, currency, adjustment, scope, лицензии; не сшивай ряды без проверенного overlap. Raw snapshots immutable, normalizer versioned; конфликт регистрировать, приоритет source зависит от dataset (issuer filing для отчётности, broker для executions, licensed feed для quotes). Новостной перевод хранить отдельно, числа/валюты/тикеры сверять с оригиналом, низкая уверенность — label, не publish unsupported facts. Не отправлять приватные данные в AI.

## Evidence register (проверена документация, runtime NOT VERIFIED)
- Claude Code: https://code.claude.com/docs/en/features-overview — CLAUDE.md для постоянных правил, узкие материалы загружать по задаче.
- TradingView: https://en.tradingview.com/widget-docs/faq/data/ — widgets не дают программного API котировок; подписка пользователя не гарантирует real-time на сайте. https://www.tradingview.com/widget-docs/getting-started/ — встроенные графики, режимы данных зависят от инструмента.
- FMP: https://site.financialmodelingprep.com/developer/docs — документированы категории API, включая holdings; https://site.financialmodelingprep.com/developer/docs/stable/holdings — пример endpoint состава; права, дата, историческое покрытие и тариф проверить на реальном ключе.
- Freedom: https://freedombroker.kz/tradernet-api/auth-api?site_lang=ru — документирована авторизация; read-only entitlement конкретного счёта НЕ проверен. Торговый ключ не подключать.
- SEC: https://www.sec.gov/search-filings/edgar-application-programming-interfaces — публичные submissions и XBRL; соблюдать fair access https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data.
- Lightweight Charts, НБК, ETF issuer, Fed/BLS/BEA/FRED, news provider, AI API: кандидаты; перед реализацией отдельно проверить документацию, entitlement, лицензии и пробный запрос.
