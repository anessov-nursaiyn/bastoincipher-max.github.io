"""Bastion Cipher market robot: builds data/market.json once a day.

Sources: Yahoo Finance (yfinance) for prices, FRED (fredgraph.csv, no key) for macro.
Everything is computed here so the app only reads one static file.
"""
import io, json, math, os, sys, datetime as dt
import urllib.request
import pandas as pd
import yfinance as yf

OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'market.json')

BENCH = ['SPY', 'QQQ', 'DIA', 'RSP', 'IWM', '^VIX']
SECTORS = {
    'XLK': 'Технологии', 'XLF': 'Финансы', 'XLV': 'Здравоохранение', 'XLE': 'Энергетика',
    'XLI': 'Промышленность', 'XLB': 'Материалы', 'XLP': 'Товары первой необходимости',
    'XLU': 'Коммунальные услуги', 'XLY': 'Потребительские товары', 'XLC': 'Связь и медиа',
    'XLRE': 'Недвижимость',
}
THEMES = {
    'SMH': 'Полупроводники', 'IGV': 'Программное обеспечение', 'SKYY': 'Облачные сервисы',
    'CIBR': 'Кибербезопасность', 'BOTZ': 'ИИ и робототехника', 'ITA': 'Оборона и аэрокосмос',
    'URA': 'Уран и атомная энергия', 'COPX': 'Медь', 'XBI': 'Биотехнологии', 'TAN': 'Солнечная энергетика',
    'GLD': 'Золото', 'IWM': 'Малые компании', 'RSP': 'S&P 500 равновзвешенный',
}
CHARTS = [  # mini charts on the market screen
    ('SPY', 'S&P 500', 'AMEX:SPY'), ('QQQ', 'Nasdaq 100', 'NASDAQ:QQQ'), ('DIA', 'Dow Jones', 'AMEX:DIA'),
    ('CL=F', 'Нефть WTI', 'NYMEX:CL1!'), ('^TNX', 'Доходность 10Y', 'TVC:US10Y'), ('BTC-USD', 'Bitcoin', 'BITSTAMP:BTCUSD'),
]
FRED = [  # id, label, kind
    ('CPIAUCNS', 'Инфляция CPI', 'yoy'), ('DFEDTARU', 'Ставка ФРС', 'level'), ('PAYEMS', 'Рабочие места · NFP', 'diff'),
    ('UNRATE', 'Безработица', 'level'), ('ICSA', 'Заявки на пособие', 'k'), ('A191RL1Q225SBEA', 'ВВП США', 'level'),
]


def r(x, n=2):
    return None if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))) else round(float(x), n)


def ema(s, n):
    return s.ewm(span=n, adjust=False).mean()


def ret(s, n):
    s = s.dropna()
    return (s.iloc[-1] / s.iloc[-1 - n] - 1) * 100 if len(s) > n else None


def load_prices():
    tickers = sorted(set(BENCH + list(SECTORS) + list(THEMES) + [c[0] for c in CHARTS]))
    df = yf.download(tickers, period='14mo', interval='1d', auto_adjust=True, progress=False, group_by='column', threads=False)
    close = df['Close'].copy()
    # retry tickers that came back empty (Yahoo hiccups), one by one
    for t in tickers:
        if t not in close or close[t].dropna().empty:
            for _ in range(3):
                try:
                    one = yf.download(t, period='14mo', interval='1d', auto_adjust=True, progress=False, threads=False)['Close']
                    one = one.iloc[:, 0] if hasattr(one, 'columns') else one
                    if not one.dropna().empty:
                        close[t] = one
                        break
                except Exception as e:
                    print('retry fail', t, e, file=sys.stderr)
    missing = [t for t in BENCH if t not in close or close[t].dropna().empty]
    if missing:
        raise SystemExit(f'benchmarks missing: {missing}; keeping the previous market.json')
    return close.dropna(how='all')


def regime(c, sectors_above):
    spy, qqq = c['SPY'].dropna(), c['QQQ'].dropna()
    vix = c['^VIX'].dropna().iloc[-1]
    rsp_vs = ret(c['RSP'], 21) - ret(spy, 21)
    iwm_vs = ret(c['IWM'], 21) - ret(spy, 21)
    signs = [
        (bool(spy.iloc[-1] > ema(spy, 50).iloc[-1]), 'S&P 500 (SPY) выше EMA50', 'S&P 500 (SPY) ниже EMA50'),
        (bool(qqq.iloc[-1] > ema(qqq, 50).iloc[-1]), 'Nasdaq 100 (QQQ) выше EMA50', 'Nasdaq 100 (QQQ) ниже EMA50'),
        (rsp_vs > 0, f'Широта: средняя акция сильнее SPY за месяц ({rsp_vs:+.1f} п.п.)', f'Широта: средняя акция слабее SPY за месяц ({rsp_vs:+.1f} п.п.)'),
        (iwm_vs > 0, f'Малые компании сильнее SPY за месяц ({iwm_vs:+.1f} п.п.)', f'Малые компании слабее SPY за месяц ({iwm_vs:+.1f} п.п.)'),
        (vix < 20, f'VIX {vix:.1f}: рынок спокоен', f'VIX {vix:.1f}: повышенная нервозность'),
        (sectors_above >= 6, f'Выше EMA50: {sectors_above} из 11 секторов', f'Выше EMA50 только {sectors_above} из 11 секторов'),
    ]
    score = sum(1 for s in signs if s[0])
    below200 = bool(spy.iloc[-1] < spy.rolling(200).mean().iloc[-1])
    mode = 'on' if score >= 5 and not below200 else 'neu' if score >= 3 else 'off'
    hist = []  # last 20 sessions of the SPY/QQQ part, to show how long the regime holds
    return {
        'mode': mode, 'score': score, 'of': 6, 'spyBelow200': below200,
        'signs': [{'ok': bool(ok), 't': a if ok else b} for ok, a, b in signs],
        'vix': r(vix, 1),
    }


def etf_row(t, name, c, spy):
    s = c[t].dropna()
    if len(s) < 70:
        return None
    rs = (s / spy.reindex(s.index)).dropna()
    ex = {k: r(ret(s, n) - ret(spy, n), 1) for k, n in (('3M', 63), ('1M', 21), ('5D', 5))}
    e10, e21, e50 = ema(s, 10).iloc[-1], ema(s, 21).iloc[-1], ema(s, 50).iloc[-1]
    rs50 = rs.rolling(50).mean().iloc[-1]
    slope10 = (rs.iloc[-1] / rs.iloc[-11] - 1) * 100
    low63 = s.iloc[-63:]
    days_since_low = len(low63) - 1 - int(low63.values.argmin())
    last = s.iloc[-1]
    if ex['3M'] > 0 and ex['1M'] > 0 and rs.iloc[-1] > rs50 and last > e21:
        st = 'leader'
    elif ex['3M'] > 0:
        st = 'pullback'
    elif days_since_low >= 5 and ex['5D'] > 0 and slope10 > 0 and last > e10:
        st = 'turning'
    elif days_since_low >= 5:
        st = 'basing'
    else:
        st = 'lagging'
    # RRG-style coordinates (JdK-like): ratio vs its 50d mean, momentum = 10d change of ratio
    ratio = 100 * rs / rs.rolling(50).mean()
    mom = 100 * ratio / ratio.shift(10)
    trail = [[r(ratio.iloc[i], 2), r(mom.iloc[i], 2)] for i in range(-21, 0, 5)] + [[r(ratio.iloc[-1], 2), r(mom.iloc[-1], 2)]]
    return {
        't': t, 'n': name, 'st': st, 'close': r(last), 'ex': ex,
        'ret': {'1D': r(ret(s, 1)), '5D': r(ret(s, 5)), '1M': r(ret(s, 21)), '3M': r(ret(s, 63))},
        'aboveE21': bool(last > e21), 'aboveE50': bool(last > e50), 'rsSlope10': r(slope10, 2),
        'lowDays': days_since_low, 'ext21': r((last / e21 - 1) * 100, 1),
        'score': r(0.5 * ex['3M'] + 0.3 * ex['1M'] + 0.2 * ex['5D'], 2),
        'rrg': trail, 'spark': [r(x) for x in (s.iloc[-63:] / s.iloc[-63] * 100).tolist()],
        'sparkSpy': [r(x) for x in (spy.reindex(s.index).iloc[-63:] / spy.reindex(s.index).iloc[-63] * 100).tolist()],
    }


def http(url, timeout=40, ua=None, data=None, headers=None):
    h = dict(headers or {})
    if ua:
        h['User-Agent'] = ua
    req = urllib.request.Request(url, headers=h, data=data)
    with urllib.request.urlopen(req, timeout=timeout) as f:
        return f.read().decode()


def fred(series):
    """FRED csv. Cloud runners are sometimes tar-pitted, so try a few variants, then BLS / NY Fed."""
    start = (dt.date.today() - dt.timedelta(days=900)).isoformat()
    key = os.environ.get('FRED_KEY')
    tries = []
    if key:
        tries.append(('api', f'https://api.stlouisfed.org/fred/series/observations?series_id={series}&api_key={key}&file_type=json&observation_start={start}'))
    tries += [('csv', f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}&cosd={start}'),
              ('csv', f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}')]
    for kind, url in tries:
        for ua in (None, 'curl/8.5.0'):
            try:
                txt = http(url, timeout=25, ua=ua)
                if kind == 'api':
                    obs = json.loads(txt)['observations']
                    df = pd.DataFrame([{'date': o['date'], 'v': o['value']} for o in obs])
                else:
                    df = pd.read_csv(io.StringIO(txt))
                    df.columns = ['date', 'v']
                df['v'] = pd.to_numeric(df['v'], errors='coerce')
                df = df.dropna()
                if len(df):
                    return df
            except Exception as e:
                print('FRED try fail', series, kind, ua, e, file=sys.stderr)
    return fallback(series)


BLS = {'CPIAUCNS': 'CUUR0000SA0', 'CPILFENS': 'CUUR0000SA0L1E', 'PAYEMS': 'CES0000000001', 'UNRATE': 'LNS14000000'}


def fallback(series):
    if series in BLS:
        y = dt.date.today().year
        body = json.dumps({'seriesid': [BLS[series]], 'startyear': str(y - 2), 'endyear': str(y)}).encode()
        j = json.loads(http('https://api.bls.gov/publicAPI/v1/timeseries/data/', data=body, headers={'Content-Type': 'application/json'}))
        rows = [{'date': f"{d['year']}-{d['period'][1:]}-01", 'v': float(d['value'])} for d in j['Results']['series'][0]['data'] if d['period'].startswith('M') and d['period'] != 'M13']
        df = pd.DataFrame(rows).sort_values('date').reset_index(drop=True)
        print('BLS ok', series, len(df), file=sys.stderr)
        return df
    if series == 'DFEDTARU':
        j = json.loads(http('https://markets.newyorkfed.org/api/rates/unsecured/effr/last/250.json'))
        rows = [{'date': x['effectiveDate'], 'v': float(x['targetRateTo'])} for x in j['refRates'] if x.get('targetRateTo') is not None]
        df = pd.DataFrame(rows).sort_values('date').reset_index(drop=True)
        print('NYFed ok', len(df), file=sys.stderr)
        return df
    raise RuntimeError('no source for ' + series)


def macro():
    out = []
    for sid, label, kind in FRED:
        try:
            d = fred(sid)
            if kind == 'yoy':
                v = (d.v.iloc[-1] / d.v.iloc[-13] - 1) * 100
                p = (d.v.iloc[-2] / d.v.iloc[-14] - 1) * 100
                unit = '%'
            elif kind == 'diff':
                v, p, unit = d.v.iloc[-1] - d.v.iloc[-2], d.v.iloc[-2] - d.v.iloc[-3], 'тыс.'
            elif kind == 'k':
                v, p, unit = d.v.iloc[-1] / 1000, d.v.iloc[-2] / 1000, 'тыс.'
            else:
                if sid == 'DFEDTARU':  # daily series: previous = last different value
                    ch = d[d.v != d.v.iloc[-1]]
                    p = ch.v.iloc[-1] if len(ch) else d.v.iloc[-1]
                    v = d.v.iloc[-1]
                else:
                    v, p = d.v.iloc[-1], d.v.iloc[-2]
                unit = '%'
            item = {'id': sid, 'n': label, 'v': r(v, 2), 'prev': r(p, 2), 'unit': unit, 'date': d.date.iloc[-1],
                    'url': f'https://fred.stlouisfed.org/series/{sid}'}
            if sid == 'CPIAUCNS':
                try:
                    cc = fred('CPILFENS')
                    item['core'] = r((cc.v.iloc[-1] / cc.v.iloc[-13] - 1) * 100, 2)
                except Exception:
                    pass
            out.append(item)
        except Exception as e:
            print('FRED fail', sid, e, file=sys.stderr)
    return out


def main():
    c = load_prices()
    spy = c['SPY'].dropna()
    sec_rows = [x for x in (etf_row(t, n, c, spy) for t, n in SECTORS.items()) if x]
    theme_rows = [x for x in (etf_row(t, n, c, spy) for t, n in THEMES.items()) if x]
    above = sum(1 for x in sec_rows if x['aboveE50'])
    reg = regime(c, above)
    radar = sorted(sec_rows + [x for x in theme_rows if x['t'] not in ('IWM', 'RSP')], key=lambda x: -x['score'])
    # theme focus: month and week both up, then by week; skip extended ones (>8% over EMA21)
    focus = [x['t'] for x in sorted(theme_rows, key=lambda x: -(x['ret']['5D'] or -99))
             if (x['ret']['1M'] or 0) > 0 and (x['ret']['5D'] or 0) > 0][:3]
    charts = []
    for t, n, tv in CHARTS:
        if t not in c:
            continue
        s = c[t].dropna()
        charts.append({'t': t, 'n': n, 'tv': tv, 'last': r(s.iloc[-1]), 'chg': r(ret(s, 1)), 'm1': r(ret(s, 21)),
                       'spark': [r(x) for x in s.iloc[-63:].tolist()]})
    data = {
        'v': 1,
        'asOf': str(spy.index[-1].date()),
        'generatedAt': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'source': 'Yahoo Finance · FRED · расчёт Bastion Cipher',
        'regime': reg,
        'macro': macro(),
        'charts': charts,
        'radar': radar,
        'themes': theme_rows,
        'focus': focus,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print('ok', data['asOf'], reg['mode'], reg['score'], len(radar), 'etf', len(data['macro']), 'macro')


if __name__ == '__main__':
    main()
