"""Bastion Cipher: top holdings of each sector/theme ETF with their % moves -> data/holdings.json.

Holdings: Yahoo Finance fund data (top 10 by weight). Prices: Yahoo Finance daily closes.
Each stock gets returns for 1 day, 1 week, 1 month, 3 months, its gap to the 52-week high,
and a strength score (0.5*3M + 0.3*1M + 0.2*1W); the list inside each ETF is sorted by it.
"""
import json, math, os, sys, time, datetime as dt
import pandas as pd
import yfinance as yf

sys.path.insert(0, os.path.dirname(__file__))
from market import SECTORS, THEMES  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'holdings.json')
SKIP = set()
# ETFs that hold no stocks (or too many equal weights): show a related stock ETF instead, with a note
PROXY = {
    'GLD': ('GDX', 'GLD хранит физическое золото, а не акции. Ниже — сильнейшие золотодобытчики из ETF GDX.'),
    'RSP': ('SPY', 'RSP держит все 500 акций S&P 500 почти поровну. Ниже — сильнейшие из крупнейших компаний S&P 500.'),
}
# Yahoo gives few or no holdings for these: add the theme's main US-listed companies
FALLBACK = {
    'COPX': ['FCX', 'SCCO', 'TECK', 'HBM', 'ERO', 'BHP', 'RIO', 'TGB', 'IE', 'CMMC'],
    'URA': ['CCJ', 'NXE', 'UEC', 'DNN', 'UUUU', 'LEU', 'URG', 'EU', 'BWXT', 'SMR'],
    'BOTZ': ['NVDA', 'ISRG', 'ABBNY', 'FANUY', 'TER', 'CGNX', 'ROK', 'PATH', 'DT', 'KEYS'],
    'TAN': ['FSLR', 'ENPH', 'NXT', 'RUN', 'SEDG', 'ARRY', 'SHLS', 'CSIQ', 'JKS', 'MAXN'],
    'GDX': ['NEM', 'AEM', 'WPM', 'B', 'FNV', 'KGC', 'AU', 'GFI', 'RGLD', 'AGI'],
}


def r(x, n=1):
    return None if x is None or (isinstance(x, float) and math.isnan(x)) else round(float(x), n)


def ret(s, n):
    s = s.dropna()
    return None if len(s) <= n else (s.iloc[-1] / s.iloc[-1 - n] - 1) * 100


def holdings(t):
    for attempt in range(3):
        try:
            df = yf.Ticker(t).funds_data.top_holdings
            if df is not None and len(df):
                out = []
                for sym, row in df.iterrows():
                    sym = str(sym).strip().upper().replace('.', '-')
                    if not sym or ' ' in sym:
                        continue
                    w = row.get('Holding Percent')
                    out.append({'t': sym, 'n': str(row.get('Name') or sym), 'w': r((w or 0) * 100, 2)})
                return out
        except Exception as e:  # noqa: BLE001
            print('holdings fail', t, e)
        time.sleep(2 + attempt * 3)
    return []


def main():
    etfs = {t: n for t, n in {**SECTORS, **THEMES}.items() if t not in SKIP}
    H, NOTE = {}, {}
    for t in etfs:
        src = PROXY[t][0] if t in PROXY else t
        lst = holdings(src)
        if src in FALLBACK:
            have = {h['t'] for h in lst}
            lst += [{'t': x, 'n': x, 'w': None, 'fb': 1} for x in FALLBACK[src] if x not in have]
        H[t] = lst
        if t in PROXY:
            NOTE[t] = PROXY[t][1]
    syms = sorted({h['t'] for v in H.values() for h in v} | {'SPY'})
    px = yf.download(syms, period='1y', interval='1d', auto_adjust=True, progress=False, threads=False)['Close']
    if isinstance(px, pd.Series):
        px = px.to_frame(syms[0])
    spy = px['SPY'].dropna()
    s1m = ret(spy, 21)
    stats = {}
    for s in syms:
        if s not in px:
            continue
        c = px[s].dropna()
        if len(c) < 30:
            continue
        d1, w1, m1, m3 = ret(c, 1), ret(c, 5), ret(c, 21), ret(c, 63)
        hi = c.iloc[-252:].max()
        stats[s] = {'p': r(c.iloc[-1], 2), 'd1': r(d1), 'w1': r(w1), 'm1': r(m1), 'm3': r(m3),
                    'hi': r((c.iloc[-1] / hi - 1) * 100), 'vs': r(None if m1 is None or s1m is None else m1 - s1m),
                    'sc': r(0.5 * (m3 or 0) + 0.3 * (m1 or 0) + 0.2 * (w1 or 0))}
    out = {}
    for t, lst in H.items():
        rows = [{**h, **stats[h['t']]} for h in lst if h['t'] in stats and not h.get('fb')]
        if len(rows) < 8:
            extra = [{**h, **stats[h['t']]} for h in lst if h['t'] in stats and h.get('fb')]
            rows += extra[:10 - len(rows)]
            if extra and t not in NOTE:
                NOTE[t] = 'Yahoo даёт неполный состав этого ETF, поэтому список дополнен главными компаниями темы (без доли).'
        for x in rows:
            x.pop('fb', None)
        rows.sort(key=lambda x: -(x['sc'] or -999))
        if rows:
            out[t] = rows
    for rows in out.values():
        for h in rows:
            if h['n'] == h['t']:
                try:
                    h['n'] = yf.Ticker(h['t']).info.get('shortName') or h['t']
                except Exception:  # noqa: BLE001
                    pass
    data = {'v': 1, 'asOf': str(spy.index[-1].date()),
            'generatedAt': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
            'source': 'Yahoo Finance · расчёт Bastion Cipher', 'etf': out, 'note': NOTE}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print('ok', data['asOf'], len(out), 'etf', sum(len(v) for v in out.values()), 'rows')


if __name__ == '__main__':
    main()
