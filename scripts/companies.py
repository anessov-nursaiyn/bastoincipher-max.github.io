"""Bastion Cipher: company cards -> data/companies.json.

For every ticker the site shows (ETF holdings, screener lists, data/tickers.txt) we keep a card:
what the company does, sector/industry, market cap, valuation, growth, margins, debt, analysts'
target, next earnings date and an approximate halal check.

Source of the numbers: Yahoo Finance (yfinance Ticker.info, the same data as the Statistics /
Profile pages on finance.yahoo.com). Description: Yahoo's English business summary, rewritten
in Russian and Kazakh by Claude when the ANTHROPIC_API_KEY secret is set (cached, once per
company), otherwise machine-translated by Google Translate.
Cards are cached: each run refreshes the oldest ones first within a time budget.
"""
import json, os, re, sys, time, hashlib, datetime as dt
import urllib.request, urllib.parse
import yfinance as yf

sys.path.insert(0, os.path.dirname(__file__))
from industries import IND as IND_FIXED  # noqa: E402

HERE = os.path.dirname(__file__)
DATA = os.path.join(HERE, '..', 'data')
OUT = os.path.join(DATA, 'companies.json')
MODEL = os.environ.get('COMPANY_MODEL') or 'claude-opus-5-5'
BUDGET_S = float(os.environ.get('CO_BUDGET_S') or 900)   # seconds for Yahoo requests per run
MAX_AGE_H = 20                                           # refresh numbers older than this
DROP_DAYS = 30                                           # forget tickers not shown for a month

NOT_HALAL_IND = ['bank', 'insurance', 'asset management', 'capital markets', 'credit services', 'mortgage',
                 'financial conglomerates', 'financial data', 'shell companies', 'reit', 'real estate services',
                 'tobacco', 'brewers', 'distillers', 'wineries', 'alcohol', 'casino', 'gambling', 'resorts',
                 'restaurants', 'aerospace & defense', 'cannabis']

SEC_RU = {
    'Technology': ['Технологии', 'Технологиялар'], 'Healthcare': ['Здравоохранение', 'Денсаулық сақтау'],
    'Financial Services': ['Финансы', 'Қаржы'], 'Consumer Cyclical': ['Потребительские товары (цикличные)', 'Тұтыну тауарлары (циклдік)'],
    'Consumer Defensive': ['Товары первой необходимости', 'Күнделікті тауарлар'], 'Industrials': ['Промышленность', 'Өнеркәсіп'],
    'Energy': ['Энергетика', 'Энергетика'], 'Basic Materials': ['Сырьё и материалы', 'Шикізат пен материалдар'],
    'Utilities': ['Коммунальные услуги', 'Коммуналдық қызметтер'], 'Real Estate': ['Недвижимость', 'Жылжымайтын мүлік'],
    'Communication Services': ['Связь и медиа', 'Байланыс және медиа'],
}
REC = {'strong_buy': 'strong_buy', 'buy': 'buy', 'hold': 'hold', 'underperform': 'sell', 'sell': 'sell', 'strong_sell': 'sell'}
TV_EX = {'NMS': 'NASDAQ', 'NGM': 'NASDAQ', 'NCM': 'NASDAQ', 'NAS': 'NASDAQ', 'NYQ': 'NYSE', 'NYS': 'NYSE',
         'ASE': 'AMEX', 'PCX': 'AMEX', 'BTS': 'CBOE'}
UA = {'User-Agent': 'Mozilla/5.0 (compatible; BastionCipherBot/1.0)'}


def now():
    return dt.datetime.now(dt.timezone.utc)


def iso(t):
    return t.strftime('%Y-%m-%dT%H:%M:%SZ')


def num(x, n=2):
    try:
        x = float(x)
    except (TypeError, ValueError):
        return None
    if x != x or x in (float('inf'), float('-inf')):
        return None
    return round(x, n)


def pct(x, n=1):
    v = num(x, 6)
    return None if v is None else round(v * 100, n)


def load_json(p, d):
    try:
        with open(p, encoding='utf-8') as f:
            return json.load(f)
    except Exception:  # noqa: BLE001
        return d


def wanted():
    """Tickers shown on the site, with where they appear."""
    T = {}
    h = load_json(os.path.join(DATA, 'holdings.json'), {})
    for etf, rows in (h.get('etf') or {}).items():
        for x in rows:
            T.setdefault(x['t'], set()).add('etfx' if x.get('x') else 'etf')
    s = load_json(os.path.join(DATA, 'screener.json'), {})
    for k in ('leaders', 'flags', 'dips', 'rs80'):
        for x in s.get(k) or []:
            T.setdefault(x['t'], set()).add('scr')
    p = os.path.join(DATA, 'tickers.txt')   # optional: extra tickers, one per line or comma separated
    if os.path.exists(p):
        for t in re.split(r'[\s,;]+', open(p, encoding='utf-8').read().upper()):
            if re.fullmatch(r'[A-Z][A-Z0-9.\-]{0,9}', t):
                T.setdefault(t.replace('.', '-'), set()).add('list')
    return T


def halal(ind, cap, debt, cash):
    i = (ind or '').lower()
    if any(k in i for k in NOT_HALAL_IND):
        return 'NO', 'отрасль'
    if not cap:
        return '?', 'нет данных'
    if debt / cap >= 0.33:
        return 'NO', f'долг {debt / cap * 100:.0f}% капитализации'
    if cash / cap >= 0.33:
        return 'DOUBT', f'кэш {cash / cap * 100:.0f}% капитализации'
    return 'OK', f'долг {debt / cap * 100:.0f}%, кэш {cash / cap * 100:.0f}% капитализации'


def card(t):
    inf = yf.Ticker(t).info or {}
    if not inf.get('longName') and not inf.get('shortName'):
        return None
    cap = inf.get('marketCap') or 0
    debt, cash = inf.get('totalDebt') or 0, inf.get('totalCash') or 0
    hl, hw = halal(inf.get('industry'), cap, debt, cash)
    ern = inf.get('earningsTimestampStart') or inf.get('earningsTimestamp')
    ern = dt.datetime.fromtimestamp(ern, dt.timezone.utc).strftime('%Y-%m-%d') if ern else None
    tgt, px = num(inf.get('targetMeanPrice')), num(inf.get('currentPrice') or inf.get('regularMarketPrice'))
    ex = TV_EX.get(inf.get('exchange') or '', '')
    c = {
        'n': inf.get('longName') or inf.get('shortName'), 'sec': inf.get('sector'), 'ind': inf.get('industry'),
        'cty': inf.get('country'), 'city': inf.get('city'), 'web': inf.get('website'), 'emp': inf.get('fullTimeEmployees'),
        'tv': f'{ex}:{t.replace("-", ".")}' if ex else t.replace('-', '.'),
        'px': px, 'cap': cap or None, 'ev': inf.get('enterpriseValue'),
        'pe': num(inf.get('trailingPE'), 1), 'fpe': num(inf.get('forwardPE'), 1), 'peg': num(inf.get('trailingPegRatio') or inf.get('pegRatio')),
        'ps': num(inf.get('priceToSalesTrailing12Months'), 1), 'pb': num(inf.get('priceToBook'), 1),
        'eps': num(inf.get('trailingEps')), 'feps': num(inf.get('forwardEps')),
        'rev': inf.get('totalRevenue'), 'revG': pct(inf.get('revenueGrowth')), 'epsG': pct(inf.get('earningsQuarterlyGrowth') or inf.get('earningsGrowth')),
        'gm': pct(inf.get('grossMargins')), 'om': pct(inf.get('operatingMargins')), 'pm': pct(inf.get('profitMargins')),
        'roe': pct(inf.get('returnOnEquity')), 'de': num(inf.get('debtToEquity'), 0), 'debt': debt or None, 'cash': cash or None,
        'fcf': inf.get('freeCashflow'), 'beta': num(inf.get('beta')), 'div': round(inf['dividendRate'] / px * 100, 2) if inf.get('dividendRate') and px else None,
        'hi52': num(inf.get('fiftyTwoWeekHigh')), 'lo52': num(inf.get('fiftyTwoWeekLow')),
        'tgt': tgt, 'tgtLo': num(inf.get('targetLowPrice')), 'tgtHi': num(inf.get('targetHighPrice')),
        'up': round((tgt / px - 1) * 100, 1) if tgt and px else None,
        'rec': REC.get(inf.get('recommendationKey') or ''), 'nAn': inf.get('numberOfAnalystOpinions'),
        'ern': ern, 'short': pct(inf.get('shortPercentOfFloat')), 'inst': pct(inf.get('heldPercentInstitutions'), 0),
        'halal': hl, 'halalWhy': hw,
        'en': (inf.get('longBusinessSummary') or '').strip(),
    }
    c['eh'] = hashlib.md5(c['en'].encode()).hexdigest()[:8]
    return {k: v for k, v in c.items() if v not in (None, '', [])}


def first_sentences(s, limit=700):
    out = ''
    for part in re.split(r'(?<=[.!?])\s+', s):
        if out and len(out) + len(part) > limit:
            break
        out += (' ' if out else '') + part
    return out[:limit + 200]


def gtx(text, tl):
    q = urllib.parse.urlencode({'client': 'gtx', 'sl': 'en', 'tl': tl, 'dt': 't', 'q': text})
    req = urllib.request.Request('https://translate.googleapis.com/translate_a/single?' + q, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as f:
        j = json.loads(f.read().decode())
    return ''.join(p[0] for p in j[0] if p and p[0]).strip()


AI_SCHEMA = {
    'type': 'object', 'additionalProperties': False, 'required': ['items'],
    'properties': {'items': {'type': 'array', 'items': {
        'type': 'object', 'additionalProperties': False, 'required': ['t', 'ru', 'kk', 'ind_ru', 'ind_kk'],
        'properties': {'t': {'type': 'string'}, 'ru': {'type': 'string'}, 'kk': {'type': 'string'},
                       'ind_ru': {'type': 'string'}, 'ind_kk': {'type': 'string'}}}}},
}
AI_PROMPT = """Ты пишешь карточки компаний для приложения трейдера (акции США).
Для каждой компании ниже напиши простым языком 2–4 предложения: чем компания зарабатывает деньги,
главные продукты и клиенты, чем она известна. Без воды, без оценок «купить/продать», без цифр, которых нет в тексте.
ru — по-русски. kk — то же по-казахски (финансовые термины можно оставить по-русски).
ind_ru / ind_kk — короткое название отрасли (industry) по-русски и по-казахски.
Верни JSON {{"items":[{{"t":тикер,"ru":…,"kk":…,"ind_ru":…,"ind_kk":…}}]}} для всех компаний.

{rows}"""


def ai_batch(client, rows):
    import anthropic
    text = '\n\n'.join(f"[{t}] {c.get('n', '')} · industry: {c.get('ind', '')}\n{first_sentences(c.get('en', ''), 1500)}" for t, c in rows)
    try:
        resp = client.messages.create(model=MODEL, max_tokens=16000,
                                      output_config={'effort': 'low', 'format': {'type': 'json_schema', 'schema': AI_SCHEMA}},
                                      messages=[{'role': 'user', 'content': AI_PROMPT.format(rows=text)}])
    except anthropic.APIError as e:
        print('claude error', getattr(e, 'status_code', ''), e, file=sys.stderr)
        return {}
    if resp.stop_reason != 'end_turn':
        print('claude stop', resp.stop_reason, file=sys.stderr)
        return {}
    try:
        data = json.loads(next(b.text for b in resp.content if b.type == 'text'))
    except Exception:  # noqa: BLE001
        return {}
    return {x['t'].upper(): x for x in data.get('items', []) if x.get('ru')}


def describe(C, IND):
    """Fill ru/kk descriptions. Claude (if key) > Google Translate > English only."""
    todo = [(t, c) for t, c in C.items() if c.get('en') and c.get('dsrc') != 'ai']
    key = os.environ.get('ANTHROPIC_API_KEY')
    done_ai = 0
    if key and todo:
        try:
            import anthropic
            client = anthropic.Anthropic()
            # companies with no Russian text first, then the machine-translated ones
            todo.sort(key=lambda x: 0 if not x[1].get('ru') else 1)
            for i in range(0, min(len(todo), int(os.environ.get('CO_AI_MAX') or 300)), 15):
                res = ai_batch(client, todo[i:i + 15])
                for t, c in todo[i:i + 15]:
                    a = res.get(t)
                    if a:
                        c.update(ru=a['ru'].strip(), kk=a['kk'].strip(), dsrc='ai', dh=c.get('eh'))
                        if c.get('ind') and a.get('ind_ru'):
                            IND[c['ind']] = [a['ind_ru'].strip(), (a.get('ind_kk') or a['ind_ru']).strip()]
                        done_ai += 1
        except ImportError:
            print('anthropic package missing', file=sys.stderr)
    # Google Translate rate-limits GitHub's servers quickly: a small, slow batch per run, ETF stocks first
    done_tr = 0
    rest = sorted((t for t, c in C.items() if c.get('en') and not c.get('ru')), key=lambda t: 'etf' not in C[t].get('in', []))
    for t in rest[:int(os.environ.get('CO_TR_MAX') or 60)]:
        c = C[t]
        try:
            src = first_sentences(c['en'])
            c['ru'] = gtx(src, 'ru')
            time.sleep(1.5)
            c['kk'] = gtx(src, 'kk')
            c['dsrc'], c['dh'] = 'tr', c.get('eh')
            done_tr += 1
            time.sleep(1.5)
        except Exception as e:  # noqa: BLE001
            print('translate fail', t, e, file=sys.stderr)
            c.pop('ru', None)
            break
    for ind in sorted({c.get('ind') for c in C.values() if c.get('ind')} - set(IND)):
        try:
            IND[ind] = [gtx(ind, 'ru'), gtx(ind, 'kk')]
            time.sleep(0.2)
        except Exception:  # noqa: BLE001
            break
    print('descriptions: ai', done_ai, 'translated', done_tr)


def main():
    old = load_json(OUT, {})
    C, IND = old.get('co') or {}, {**(old.get('ind') or {}), **IND_FIXED}
    W = wanted()
    t0, today = time.time(), iso(now())
    for t, where in W.items():
        C.setdefault(t, {})['seen'] = today[:10]
        C[t]['in'] = sorted(where)
    cutoff = (now() - dt.timedelta(days=DROP_DAYS)).strftime('%Y-%m-%d')
    C = {t: c for t, c in C.items() if c.get('seen', '') >= cutoff}

    def age(c):
        u = c.get('upd')
        return 1e9 if not u else (now() - dt.datetime.strptime(u, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=dt.timezone.utc)).total_seconds() / 3600

    queue = sorted((t for t in C if age(C[t]) >= MAX_AGE_H), key=lambda t: -age(C[t]))
    ok = fail = 0
    for t in queue:
        if time.time() - t0 > BUDGET_S:
            break
        try:
            c = card(t)
        except Exception as e:  # noqa: BLE001
            print('info fail', t, e, file=sys.stderr)
            c = None
            time.sleep(2)
        if c:
            keep = {k: C[t][k] for k in ('seen', 'in', 'ru', 'kk', 'dsrc', 'dh') if k in C[t]}
            if keep.get('dh') and keep['dh'] != c.get('eh'):   # Yahoo changed the summary: write it again
                for k in ('ru', 'kk', 'dsrc', 'dh'):
                    keep.pop(k, None)
            C[t] = {**c, **keep, 'upd': iso(now())}
            ok += 1
        else:
            fail += 1
        time.sleep(0.15)
    print('yahoo: refreshed', ok, 'failed', fail, 'queue', len(queue), 'total', len(C))
    describe(C, IND)
    for c in C.values():   # English summary is long; keep the start only (the full text is on Yahoo)
        if c.get('en'):
            c['en'] = first_sentences(c['en'], 600)
    data = {'v': 1, 'generatedAt': iso(now()),
            'source': 'Yahoo Finance (показатели, профиль) · описание: ' + ('Claude' if os.environ.get('ANTHROPIC_API_KEY') else 'Google Translate'),
            'sec': SEC_RU, 'ind': IND, 'co': dict(sorted(C.items()))}
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print('ok', len(C), 'companies', os.path.getsize(OUT) // 1024, 'KB')


if __name__ == '__main__':
    main()
