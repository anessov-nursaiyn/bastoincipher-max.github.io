# Product specification — V3.0

Цель: единый персональный терминал, а не копия защищённого интерфейса Bloomberg/TradingView/Finviz/Koyfin. Desktop first, mobile adaptive; реальный и paper режимы визуально и логически разделены. Все тикеры ведут в типизированную карточку инструмента. P0 — необходимая рабочая основа; остальные функции сохраняются в backlog, а не исчезают.

| ID | Модуль | Обязательное поведение |
|---|---|---|
| TR-01 | Главная + портфель | Одна страница: капитал, cash, market value, daily/realized/unrealized P&L, monthly/YTD return, drawdown, open positions, portfolio heat; позиции, счета, журнал, последние сделки, аналитика. Переключение счёта/всех реальных счетов, USD/KZT с курсом и датой. |
| TR-02 | Счета и операции | Несколько брокеров, Freedom первым, ручной ввод, CSV/XLSX, история сделок/денежных потоков, сверка, импорт без дублей, read-only sync после G1/G3. Отдельный paper. |
| TR-03 | Позиции | Тикер, счёт, сектор, long/short, qty, avg entry, current price, market value, weight, P&L $/%, stop, TP, риск, R/R, holding period, setup, status; поиск/фильтр/сортировка; частичные выходы как учёт исполнений, не брокерские поручения. |
| TR-04 | Аналитика | Equity, drawdown, monthly P&L, сектор/счёт/позиция/cash exposure, история риска, SPY/QQQ на сопоставимых интервалах; TWR/XIRR отдельно. |
| TR-05 | Журнал | Карточка: счёт, инструмент, side, план/факт входа и времени, stop, TP1–3, qty, fills, exits, fees, initial risk, R, P&L, стратегия A/B/C, причины входа/выхода, эмоции, ошибки, соблюдение плана, заметки. История изменения уровней. |
| TR-06 | График сделки | Свечи 5m/15m/30m/1H/4H/1D/1W по доступности; entry/stop/TP/exit и маркеры исполнений; Volume, SMA20/50/150/200, EMA9/21, RSI14, ATR14. Скрины брокера/TradingView: drag/drop, clipboard, увеличение, безопасное хранение. |
| TR-07 | Статистика | Win rate, PF, avg win/loss, expectancy, avg R, max DD, серии побед/поражений, holding period, результаты по сектору/стратегии/сетапу/дню/месяцу, нарушения плана. |
| TR-08 | Калькулятор | Equity, buying power, риск %/$, side, entry/stop/targets/allocations, fees/slippage, lot step; qty, value, loss/profit, R/R, stop distance, allocation, break-even; создать план без отправки ордера. |
| MK-01 | Рынок сегодня | 6 интерактивных виджетов: S&P 500, Nasdaq Composite, Dow Jones, WTI (тип явно), US 10Y yield, BTC/USD. Таймфрейм/увеличение если поддерживаются; источник и задержка. Дополнительно VIX/DXY/Gold/Russell 2000, breadth, new highs/lows, % выше SMA50/200, режим рынка. |
| MK-02 | Календарь | FOMC/CPI/PPI/PCE/NFP/GDP/earnings/holidays/Fed speakers, source, event time, importance, status. |
| MK-03 | Новости | Автоматический ingest, дедуп, связка ticker/sector/ETF, RU/KZ заголовок и summary, оригинал/link, publication/event time, importance, potential impact, confidence, confirmation; приоритет макро, AI/semis, earnings, guidance, targets, regulation и портфель/watchlist. Уведомления при разрешённой интеграции. |
| MK-04 | Heatmaps | S&P 500/Nasdaq/sector/industry/ETF/watchlist, площадь market cap или weight, цвет return 1D/5D/1M/3M/6M/YTD/1Y, hover details, drill-down в инструмент; дата состава. |
| ETF-01 | Куда идут деньги | ETF price, return 1D/5D/1M/3M, RS, RVOL, AUM, flow 1/5/20 sessions, flow/AUM, trend, strength, date; измеренные потоки отдельно от оценок, momentum и объёма. |
| ETF-02 | ETF drill-down | Описание, график, sector exposure, flow, holdings с датой; ticker/name/weight/★/strength/setup/1D/5D/1M/RS/RVOL/ATR/distance SMA50 & 52w high/earnings. Сортировка по силе, весу, изменению, RVOL. |
| RS-01 | Скринер | Price, cap, sector, industry, volume/dollar volume/RVOL, RS/score/RSI/ATR, returns 1D/5D/1M/3M/6M, SMA20/50/150/200, 52w hi/lo, P/E/forward/EV/EBITDA, growth revenue/EPS, FCF, ROIC, debt, analyst upside, earnings, setup. Пресеты и пользовательские фильтры, экспорт, watchlist. |
| RS-02 | Идеи | Ticker, sector, ETF, strength/setup, chart, entry zone, trigger, stop, targets, R/R, invalidation, risks, catalyst, created/expiry; watching/waiting/triggered/completed/invalidated/expired; перенос в план/журнал/paper. Не ордер. |
| RS-03 | Сильные компании | Независимые Technical Strength, Fundamental Quality, Growth, Financial Stability, Momentum, ранги по отрасли/universe; финансовые метрики и методология в TRADING_METHODOLOGY. |
| CO-01 | Карточка компании | Название, ticker, exchange, sector, industry, country, price, cap, website; RU описание продуктов, сегментов, монетизации, конкурентов, драйверов и рисков; график, финансы, earnings, analysts, news, competitors, ETF membership, ideas, notes, my trades. Для ETF/index иной набор полей. |
| CO-02 | Финансы | Market cap, EV, revenue, EPS, net income, revenue/EPS growth, P/E, forward P/E, P/S, EV/EBITDA, margins, FCF, cash, total/net debt, D/E, ROE, ROIC; historical/TTM/quarter/annual/forward, reported/adjusted, дата и валюта. |
| CO-03 | Аналитики | Consensus/median/high/low, analyst count, buy/hold/sell, revisions, horizon, dates, sources, upside; Morgan Stanley/JPMorgan/Goldman Sachs/UBS при наличии. Не выдумывать оценки. |
| AU-01 | Watchlists | Semiconductors, AI Infrastructure, Software, Cybersecurity, Energy, Healthcare, Nuclear, ETFs, Swing и пользовательские списки. |
| AU-02 | Alerts | Цена, stop/TP, breakout, unusual volume, score, analyst revision, earnings, news, flows; app/Telegram/email при настройке, cooldown, dedup, retries, delivery log, отключение. |
| AU-03 | Paper/Briefing | Изолированные симулированные исполнения с documented slippage/spread/fees; ежедневный AI обзор только на доступных данных. |
| OPS-01 | Data Health | Источник, as-of, SLA, coverage, quota, ошибки, задержка, last successful sync; без секретов. |

ETF seed (проверить существование и листинг при импорте, не считать подтверждённым): SPY QQQ DIA IWM; XLK XLF XLE XLV XLI XLB XLC XLY XLP XLU XLRE; SMH SOXX IGV CIBR XTH ARKG COPX DRAM DRIV FOTO JEDI NUKZ QTUM REMX ROBO TAN UFO WGMI; GLD TLT USO IBIT. Пользователь может редактировать.

Расширения после базовой платформы, отдельное согласование scope: исторический backtesting и replay, earnings intelligence, stress testing, корреляции, attribution, strategy builder, post-trade review. Проверка методик на истории обязательна перед использованием сигналов независимо от наличия пользовательского backtesting UI.
