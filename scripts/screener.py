"""Bastion Cipher screener robot: builds data/screener.json once a day.

Our own implementation of public methods:
  * RS Rating 1-99 (IBD-style: weighted 3/6/12-month performance, percentile over the US market)
  * Mark Minervini's Trend Template (8 conditions)
  * Leaders with setups HI (near 52w high), PB (pullback to EMA21/SMA50), TIGHT (narrow 10-day range)
  * Bull flags after a strong pole (Qullamaggie-style), pivot / stop
  * "Dip to support": strong stock pulled back to EMA50 / SMA200 (owner's buy-the-dip style)
  * Approximate halal screen (AAOIFI-style ratios + excluded industries)
Universe: TradingView scanner (tradingview-screener). History: Yahoo Finance (yfinance).
"""
import json, math, os, sys, time, datetime as dt
import numpy as np
import pandas as pd
import yfinance as yf
import urllib.request

OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'screener.json')
MIN_CAP, MIN_PRICE, MIN_DVOL, MIN_ADR = 5e8, 10, 20e6, 3.0

NOT_HALAL_IND = ['bank', 'insurance', 'investment', 'financ', 'credit', 'mortgage', 'brokerage', 'capital markets', 'savings',
                 'tobacco', 'brewer', 'distiller', 'wineries', 'alcohol', 'casino', 'gambling', 'gaming', 'lodging', 'reit',
                 'real estate investment', 'restaurants', 'adult', 'pork', 'cannabis', 'aerospace & defense']


def r(x, n=2):
    try:
        x = float(x)
    except Exception:
        return None
    return None if math.isnan(x) or math.isinf(x) else round(x, n)


def universe():
    cols = ['name', 'description', 'close', 'market_cap_basic', 'sector', 'industry', 'average_volume_30d_calc',
            'Perf.3M', 'Perf.6M', 'Perf.Y', 'exchange']
    body = {
        'filter': [
            {'left': 'market_cap_basic', 'operation': 'egreater', 'right': MIN_CAP},
            {'left': 'close', 'operation': 'egreater', 'right': MIN_PRICE},
            {'left': 'type', 'operation': 'equal', 'right': 'stock'},
            {'left': 'exchange', 'operation': 'in_range', 'right': ['NASDAQ', 'NYSE', 'AMEX']},
            {'left': 'is_primary', 'operation': 'equal', 'right': True},
        ],
        'options': {'lang': 'en'}, 'markets': ['america'], 'symbols': {'query': {'types': []}, 'tickers': []},
        'columns': cols, 'sort': {'sortBy': 'market_cap_basic', 'sortOrder': 'desc'}, 'range': [0, 6000],
    }
    req = urllib.request.Request('https://scanner.tradingview.com/america/scan', data=json.dumps(body).encode(),
                                 headers={'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=60) as f:
        j = json.loads(f.read().decode())
    df = pd.DataFrame([x['d'] for x in j['data']], columns=cols)
    df = df.rename(columns={'name': 't', 'description': 'n', 'market_cap_basic': 'cap', 'average_volume_30d_calc': 'vol'})
    df = df.dropna(subset=['Perf.3M', 'close'])
    df['t'] = df['t'].astype(str)
    df = df[~df['t'].str.contains(r'[./]')]  # skip share classes like BRK.B for Yahoo simplicity
    for c in ('Perf.6M', 'Perf.Y'):
        df[c] = df[c].fillna(df['Perf.3M'])
    df['score'] = 0.4 * df['Perf.3M'] + 0.3 * df['Perf.6M'] + 0.3 * df['Perf.Y']
    df['rs'] = (df['score'].rank(pct=True) * 98 + 1).round().astype(int)
    df['dvol'] = df['vol'] * df['close']
    g = df.groupby('industry')['score'].mean().rank(pct=True) * 98 + 1
    df['grs'] = df['industry'].map(g).round().fillna(50).astype(int)
    print('universe', len(df), file=sys.stderr)
    return df


def history(tickers):
    out = {}
    chunks = [tickers[i:i + 80] for i in range(0, len(tickers), 80)]
    for ch in chunks:
        for attempt in range(2):
            try:
                d = yf.download(ch, period='14mo', interval='1d', auto_adjust=True, progress=False, group_by='ticker', threads=False)
                break
            except Exception as e:
                print('yf fail', e, file=sys.stderr); time.sleep(5); d = None
        if d is None:
            continue
        for t in ch:
            try:
                x = d[t].dropna() if len(ch) > 1 else d.dropna()
                if len(x) >= 210:
                    out[t] = x
            except Exception:
                pass
    print('history', len(out), 'of', len(tickers), file=sys.stderr)
    return out


def rsi(c, n=14):
    d = c.diff()
    up = d.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean()
    dn = (-d.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    return 100 - 100 / (1 + up / dn)


def analyse(t, h, spy, u):
    c, hi, lo, v = h['Close'], h['High'], h['Low'], h['Volume']
    last = c.iloc[-1]
    sma50, sma150, sma200 = c.rolling(50).mean(), c.rolling(150).mean(), c.rolling(200).mean()
    e10, e21, e50 = (c.ewm(span=n, adjust=False).mean() for n in (10, 21, 50))
    hi52, lo52 = hi.iloc[-252:].max(), lo.iloc[-252:].min()
    adr = ((hi / lo - 1) * 100).iloc[-20:].mean()
    off_hi = (1 - last / hi52) * 100
    above_lo = (last / lo52 - 1) * 100
    tt = [last > sma150.iloc[-1] and last > sma200.iloc[-1], sma150.iloc[-1] > sma200.iloc[-1],
          sma200.iloc[-1] > sma200.iloc[-22], sma50.iloc[-1] > sma150.iloc[-1] and sma50.iloc[-1] > sma200.iloc[-1],
          last > sma50.iloc[-1], above_lo >= 30, off_hi <= 25, u['rs'] >= 70]
    rsl = (c / spy.reindex(c.index).ffill()).dropna()
    rs_off = (1 - rsl.iloc[-1] / rsl.iloc[-252:].max()) * 100
    tight = (hi.iloc[-10:].max() - lo.iloc[-10:].min()) / last * 100
    ext50 = (last / sma50.iloc[-1] - 1) * 100 / adr if adr else 0
    near = lambda m: abs(last / m.iloc[-1] - 1) * 100 <= adr
    setup = []
    if off_hi <= 5: setup.append('HI')
    if 3 <= off_hi <= 25 and (near(e21) or near(sma50)) and last >= sma50.iloc[-1] * 0.97: setup.append('PB')
    if tight <= 2.2 * adr: setup.append('TIGHT')
    rv = rsi(c).iloc[-1]
    base = dict(t=t, n=u['n'], sec=u['sector'], ind=u['industry'], close=r(last), cap=r(u['cap'], 0), dvol=r(u['dvol'], 0),
                rs=int(u['rs']), grs=int(u['grs']), adr=r(adr, 1), offHi=r(off_hi, 1), aboveLo=r(above_lo, 0), tight=r(tight, 1),
                ext50=r(ext50, 1), tt=bool(all(tt)), ttN=int(sum(bool(x) for x in tt)), rsHigh=bool(rs_off <= 1), rsOff=r(rs_off, 1),
                setup='+'.join(setup), rsi=r(rv, 0), chg=r((last / c.iloc[-2] - 1) * 100, 2))
    # conviction 0-100: RS 30, setup 20, RS line 15, group 15, risk (extension) 10, liquidity 10
    sc = 30 * (u['rs'] - 1) / 98 + (20 if 'TIGHT' in setup and setup != 'TIGHT' else 14 if setup else 0) \
        + (15 if rs_off <= 1 else max(0, 15 - rs_off * 2)) + 15 * (u['grs'] - 1) / 98 \
        + max(0, 10 - max(0, ext50 - 2) * 3) + min(10, 10 * math.log10(max(u['dvol'], 1) / MIN_DVOL + 1) / math.log10(11))
    base['conv'] = r(sc, 1)
    # bull flag: top 3-15 bars ago, pole >= 20% from low within 25 bars before top, shallow quiet pullback
    flag = None
    seg = hi.iloc[-16:-2]
    if len(seg):
        it = int(np.argmax(seg.values)) + len(hi) - 16
        top = hi.iloc[it]
        pole_lo = lo.iloc[max(0, it - 25):it + 1].min()
        pole = (top / pole_lo - 1) * 100
        flo = lo.iloc[it + 1:].min() if it + 1 < len(lo) else lo.iloc[-1]
        depth = (1 - flo / top) * 100
        retr = (top - flo) / (top - pole_lo) * 100 if top > pole_lo else 100
        bars = len(hi) - 1 - it
        vratio = v.iloc[it + 1:].mean() / v.iloc[max(0, it - 25):it + 1].mean() if bars > 0 else 1
        ne = 'EMA10' if near(e10) else 'EMA21' if near(e21) else ''
        if pole >= 20 and 0 < depth <= 25 and retr <= 50 and ne and last < top and bars >= 3:
            to_piv = (top / last - 1) * 100
            fs = min(30, pole / 2) + max(0, 25 - depth) + max(0, 20 * (1 - vratio)) + (15 if ne == 'EMA10' else 10) + max(0, 10 - to_piv)
            flag = dict(base, pivot=r(top * 1.001), stop=r(flo * 0.995), pole=r(pole, 0), depth=r(depth, 1), retr=r(retr, 0),
                        bars=bars, vratio=r(vratio, 2), near=ne, toPiv=r(to_piv, 1), stopPct=r((1 - flo * 0.995 / last) * 100, 1),
                        fscore=r(fs, 1))
    # dip to support (owner's style): leader in a long uptrend pulled back to EMA50 / SMA200
    dip = None
    sup = None
    if abs(last / e50.iloc[-1] - 1) * 100 <= 1.5 * adr: sup = 'EMA50'
    elif abs(last / sma200.iloc[-1] - 1) * 100 <= 1.5 * adr: sup = 'SMA200'
    if sup and u['rs'] >= 60 and sma50.iloc[-1] > sma200.iloc[-1] and sma200.iloc[-1] > sma200.iloc[-22] and 8 <= off_hi <= 35 and rv < 50:
        stop = min(lo.iloc[-10:].min(), (e50 if sup == 'EMA50' else sma200).iloc[-1]) - 0.5 * adr / 100 * last
        tgt = hi52
        rr = (tgt - last) / (last - stop) if last > stop else None
        dip = dict(base, sup=sup, stop=r(stop), target=r(tgt), rr=r(rr, 2), stopPct=r((1 - stop / last) * 100, 1))
    return base, flag, dip


def halal(t, ind):
    i = (ind or '').lower()
    if any(k in i for k in NOT_HALAL_IND):
        return 'NO', 'отрасль'
    try:
        inf = yf.Ticker(t).info
        cap = inf.get('marketCap') or 0
        debt = inf.get('totalDebt') or 0
        cash = inf.get('totalCash') or 0
        if not cap:
            return '?', 'нет данных'
        if debt / cap >= 0.33:
            return 'NO', f'долг {debt / cap * 100:.0f}% капитализации'
        if cash / cap >= 0.33:
            return 'DOUBT', f'кэш {cash / cap * 100:.0f}% капитализации'
        return 'OK', f'долг {debt / cap * 100:.0f}%, кэш {cash / cap * 100:.0f}%'
    except Exception as e:
        return '?', 'нет данных'


def main():
    u = universe()
    rs80 = u[u.rs >= 80].sort_values('rs', ascending=False)
    cand = u[(u.rs >= 60) & (u.dvol >= MIN_DVOL)]
    tick = sorted(set(cand.t.tolist()))
    spy = yf.download('SPY', period='14mo', auto_adjust=True, progress=False, threads=False)['Close']
    spy = spy.iloc[:, 0] if hasattr(spy, 'columns') else spy
    hist = history(tick)
    U = cand.set_index('t')
    rows, flags, dips = [], [], []
    for t, h in hist.items():
        try:
            b, f, d = analyse(t, h, spy, U.loc[t])
        except Exception as e:
            print('analyse fail', t, e, file=sys.stderr); continue
        rows.append(b)
        if f and b['rs'] >= 80: flags.append(f)
        if d: dips.append(d)
    leaders = [x for x in rows if x['rs'] >= 80 and x['adr'] and x['adr'] >= MIN_ADR and x['tt'] and x['grs'] >= 50
               and (x['rsOff'] or 99) <= 10 and x['setup']]
    leaders.sort(key=lambda x: -x['conv'])
    flags.sort(key=lambda x: -x['fscore'])
    dips = [x for x in dips if x['rr'] and x['rr'] >= 1.5]
    dips.sort(key=lambda x: -(x['rs'] + 5 * min(x['rr'], 5) + x['grs'] / 5))
    leaders, flags, dips = leaders[:40], flags[:20], dips[:25]
    cache = {}
    for x in leaders + flags + dips:
        if x['t'] not in cache:
            cache[x['t']] = halal(x['t'], x['ind'])
        x['halal'], x['halalWhy'] = cache[x['t']]
    data = {
        'v': 1, 'asOf': str(spy.index[-1].date()),
        'generatedAt': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'source': 'TradingView (список акций) · Yahoo Finance (история) · расчёт Bastion Cipher',
        'universe': int(len(u)), 'rs80n': int(len(rs80)),
        'rules': {'rsMin': 80, 'capMin': MIN_CAP, 'priceMin': MIN_PRICE, 'dvolMin': MIN_DVOL, 'adrMin': MIN_ADR},
        'leaders': leaders, 'flags': flags, 'dips': dips,
        'rs80': [dict(t=x.t, n=x.n, rs=int(x.rs), grs=int(x.grs), sec=x.sector, close=r(x.close), cap=r(x.cap, 0))
                 for x in rs80.head(400).itertuples()],
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print('ok', data['asOf'], 'universe', len(u), 'leaders', len(leaders), 'flags', len(flags), 'dips', len(dips))


if __name__ == '__main__':
    main()
