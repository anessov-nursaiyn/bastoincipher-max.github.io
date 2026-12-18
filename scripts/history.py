"""Bastion Cipher: daily price history for the position chart -> data/px/<TICKER>.json.

The position page draws candles with the trader's own levels (TP1-3, average entry, stop,
current price) on top. Browsers can't read Yahoo Finance directly (CORS), so the robot saves
one year of daily candles for every ticker the site knows (company cards, ETF holdings,
screener, data/tickers.txt). Add a ticker to data/tickers.txt to get its chart.

File: {"t": "BKNG", "asOf": "2026-12-18", "c": [["2026-01-02", open, high, low, close], ...]}
Source: Yahoo Finance daily candles (yfinance), split-adjusted.
"""
import json, math, os, re, sys, time, datetime as dt
import yfinance as yf

ROOT = os.path.join(os.path.dirname(__file__), '..')
DATA = os.path.join(ROOT, 'data')
OUT = os.path.join(DATA, 'px')
BUDGET = 900  # seconds


def load(p, d):
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception:  # noqa: BLE001
        return d


def tickers():
    T = set()
    # rows past an ETF's top 10 ('x' in holdings, only 'etfx' in company cards) get no chart file: keeps the repo small
    T.update(t for t, c in ((load(os.path.join(DATA, 'companies.json'), {}).get('co') or {}).items()) if set(c.get('in') or []) != {'etfx'})
    for rows in (load(os.path.join(DATA, 'holdings.json'), {}).get('etf') or {}).values():
        T.update(x['t'] for x in rows if not x.get('x'))
    s = load(os.path.join(DATA, 'screener.json'), {})
    for k in ('leaders', 'flags', 'dips', 'rs80'):
        T.update(x['t'] for x in s.get(k) or [])
    m = load(os.path.join(DATA, 'market.json'), {})
    for k in ('charts', 'radar', 'themes'):
        T.update(x['t'] for x in m.get(k) or [] if x.get('t'))
    p = os.path.join(DATA, 'tickers.txt')
    if os.path.exists(p):
        for t in re.split(r'[\s,;]+', open(p, encoding='utf-8').read().upper()):
            if re.fullmatch(r'[A-Z][A-Z0-9.\-]{0,9}', t):
                T.add(t.replace('.', '-'))
    return sorted(t for t in T if re.fullmatch(r'[A-Z][A-Z0-9\-]{0,9}', t))


def rnd(x):
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return None
    x = float(x)
    return round(x, 2) if abs(x) >= 10 else round(x, 4)


def main():
    os.makedirs(OUT, exist_ok=True)
    T = tickers()
    print(len(T), 'tickers')
    t0, ok, today = time.time(), 0, dt.date.today().isoformat()
    for i in range(0, len(T), 60):
        if time.time() - t0 > BUDGET:
            print('time budget reached')
            break
        chunk = T[i:i + 60]
        try:
            df = yf.download(chunk, period='1y', interval='1d', auto_adjust=True, progress=False,
                             threads=True, group_by='ticker')
        except Exception as e:  # noqa: BLE001
            print('download failed', chunk[0], e)
            continue
        for t in chunk:
            try:
                d = df[t] if len(chunk) > 1 else df
                d = d.dropna(subset=['Close'])
                rows = []
                for ix, r in d.iterrows():
                    c = rnd(r['Close'])
                    o, h, l = rnd(r['Open']) or c, rnd(r['High']) or c, rnd(r['Low']) or c
                    rows.append([ix.strftime('%Y-%m-%d'), o, max(h, o, c), min(l, o, c), c])
                if len(rows) < 5:
                    continue
                json.dump({'t': t, 'asOf': rows[-1][0], 'gen': today, 'src': 'Yahoo Finance', 'c': rows},
                          open(os.path.join(OUT, t + '.json'), 'w', encoding='utf-8'), separators=(',', ':'))
                ok += 1
            except Exception as e:  # noqa: BLE001
                print('skip', t, e)
        time.sleep(1)
    print('written', ok)


if __name__ == '__main__':
    sys.exit(main())
