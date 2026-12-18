"""Bastion Cipher: top holdings of each sector/theme ETF with their % moves -> data/holdings.json.

Holdings: the FULL list from the fund issuer (SPDR xlsx, iShares csv, First Trust, Global X), else
stockanalysis.com, else Yahoo Finance fund data (top 10 only). Rows past the top 10 by weight carry
"x": 1 (no price-history files for them, to keep the repo small). Huge funds are cut to MAX_ROWS by weight.
Prices: Yahoo Finance daily closes.
Each stock gets returns for 1 day, 1 week, 1 month, 3 months, its gap to the 52-week high,
and a strength score (0.5*3M + 0.3*1M + 0.2*1W); the list inside each ETF is sorted by it.
"""
import io, json, math, os, re, sys, time, datetime as dt
import urllib.request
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


MAX_ROWS = 150
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
      'Accept': '*/*', 'Accept-Language': 'en-US,en;q=0.9'}
SPDR = {'XLK', 'XLF', 'XLV', 'XLE', 'XLI', 'XLB', 'XLP', 'XLU', 'XLY', 'XLC', 'XLRE', 'XBI', 'SPY'}
ISHARES = {'IGV': (239771, 'ishares-north-american-techsoftware-etf'), 'ITA': (239502, 'ishares-us-aerospace-defense-etf'),
           'IWM': (239710, 'ishares-russell-2000-etf')}
FIRST_TRUST = {'CIBR', 'SKYY'}
GLOBAL_X = {'BOTZ', 'URA', 'COPX'}
TICK = re.compile(r'^[A-Z]{1,5}(-[A-Z]{1,2})?$')


def get(url, n=3):
    for a in range(n):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            err = e
            time.sleep(2 + a * 3)
    print('  get fail', url[:90], err)
    return None


def fnum(x):
    try:
        return float(str(x).replace('%', '').replace(',', '').strip())
    except Exception:  # noqa: BLE001
        return None


def clean(rows):
    out, seen = [], set()
    for sym, name, w in rows:
        sym = str(sym or '').strip().upper().replace('.', '-').replace('/', '-')
        if not TICK.match(sym) or sym in seen:
            continue
        seen.add(sym)
        out.append({'t': sym, 'n': str(name or sym).strip()[:80], 'w': r(w, 2) if w is not None else None})
    out.sort(key=lambda h: -(h['w'] or 0))
    return out


def table(df, tcol, ncol, wcol):
    cols = {str(c).strip().lower(): c for c in df.columns}
    pick = lambda keys: next((cols[k] for k in cols if any(x in k for x in keys)), None)
    tc, nc, wc = pick(tcol), pick(ncol), pick(wcol)
    if tc is None:
        return []
    return [(row[tc], row[nc] if nc is not None else '', fnum(row[wc]) if wc is not None else None) for _, row in df.iterrows()]


def from_spdr(t):
    b = get(f'https://www.ssga.com/us/en/intermediary/library-content/products/fund-data/etfs/us/holdings-daily-us-en-{t.lower()}.xlsx')
    if not b:
        return []
    raw = pd.read_excel(io.BytesIO(b), header=None)
    hdr = next(i for i, row in raw.iterrows() if any(str(v).strip() == 'Ticker' for v in row.values))
    df = raw.iloc[hdr + 1:].copy()
    df.columns = [str(v).strip() for v in raw.iloc[hdr].values]
    return table(df, ['ticker'], ['name'], ['weight'])


def from_ishares(t):
    pid, slug = ISHARES[t]
    b = get(f'https://www.ishares.com/us/products/{pid}/{slug}/1467271812596.ajax?fileType=csv&fileName={t}_holdings&dataType=fund')
    if not b:
        return []
    lines = b.decode('utf-8-sig', 'ignore').splitlines()
    i = next(k for k, l in enumerate(lines) if l.startswith('Ticker'))
    df = pd.read_csv(io.StringIO('\n'.join(lines[i:])), on_bad_lines='skip')
    if 'Asset Class' in df.columns:
        df = df[df['Asset Class'].astype(str).str.contains('Equity')]
    return table(df, ['ticker'], ['name'], ['weight'])


def from_first_trust(t):
    b = get(f'https://www.ftportfolios.com/Retail/Etf/EtfHoldings.aspx?Ticker={t}')
    if not b:
        return []
    for df in pd.read_html(io.StringIO(b.decode('utf-8', 'ignore'))):
        rows = table(df, ['identifier', 'ticker'], ['security name', 'name'], ['weight'])
        if len(rows) > 10:
            return rows
    return []


def from_global_x(t):
    d = dt.date.today()
    for k in range(8):
        day = d - dt.timedelta(days=k)
        if day.weekday() > 4:
            continue
        b = get(f'https://assets.globalxetfs.com/funds/holdings/{t.lower()}_full-holdings_{day:%Y%m%d}.csv', 1)
        if b:
            lines = b.decode('utf-8-sig', 'ignore').splitlines()
            i = next((k2 for k2, l in enumerate(lines) if '% of Net Assets' in l or 'Ticker' in l), None)
            if i is not None:
                df = pd.read_csv(io.StringIO('\n'.join(lines[i:])), on_bad_lines='skip')
                return table(df, ['ticker'], ['name'], ['% of net', 'weight'])
    return []


def from_stockanalysis(t):
    b = get(f'https://stockanalysis.com/etf/{t.lower()}/holdings/')
    if not b:
        return []
    for df in pd.read_html(io.StringIO(b.decode('utf-8', 'ignore'))):
        rows = table(df, ['symbol', 'ticker'], ['name'], ['weight'])
        if rows:
            return rows
    return []


def full_holdings(t):
    """Every stock in the fund, by weight; (rows, source)."""
    tries = []
    if t in SPDR:
        tries.append(('SPDR', from_spdr))
    if t in ISHARES:
        tries.append(('iShares', from_ishares))
    if t in FIRST_TRUST:
        tries.append(('First Trust', from_first_trust))
    if t in GLOBAL_X:
        tries.append(('Global X', from_global_x))
    tries.append(('stockanalysis.com', from_stockanalysis))
    for name, fn in tries:
        try:
            rows = clean(fn(t))
        except Exception as e:  # noqa: BLE001
            print('  full fail', t, name, e)
            rows = []
        if len(rows) > 10:
            print('  full', t, name, len(rows))
            return rows, name
    return [], ''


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
    SRC = {}
    for t in etfs:
        src = PROXY[t][0] if t in PROXY else t
        lst, how = full_holdings(src)
        if lst:
            if len(lst) > MAX_ROWS:
                NOTE.setdefault(t, f'В фонде {len(lst)} акций; показаны {MAX_ROWS} крупнейших по весу.')
            lst = lst[:MAX_ROWS]
            for i, h in enumerate(lst):
                if i >= 10:
                    h['x'] = 1
            SRC[t] = how
        else:
            lst = holdings(src)
            SRC[t] = 'Yahoo top-10'
        if src in FALLBACK:
            have = {h['t'] for h in lst}
            lst += [{'t': x, 'n': x, 'w': None, 'fb': 1} for x in FALLBACK[src] if x not in have]
        H[t] = lst
        if t in PROXY:
            NOTE[t] = PROXY[t][1]
    syms = sorted({h['t'] for v in H.values() for h in v} | {'SPY'})
    print(len(syms), 'symbols')
    px = yf.download(syms, period='1y', interval='1d', auto_adjust=True, progress=False, threads=True)['Close']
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
            'source': 'Yahoo Finance · расчёт Bastion Cipher', 'etf': out, 'note': NOTE, 'src': SRC}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print('ok', data['asOf'], len(out), 'etf', sum(len(v) for v in out.values()), 'rows')
    for t, v in out.items():
        print(' ', t, len(v), SRC.get(t))


if __name__ == '__main__':
    main()
