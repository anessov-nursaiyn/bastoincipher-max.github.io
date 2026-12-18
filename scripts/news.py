"""Bastion Cipher news robot: builds data/news.json (10 key US-market events + daily summary).

1. Collects headlines from public RSS feeds (CNBC, MarketWatch, Yahoo Finance).
2. Ranks them by our own rules: market-moving topics, how many outlets carry the story,
   freshness, and drops personal-finance / opinion noise.
3. If the ANTHROPIC_API_KEY secret is set, Claude picks the final 10 and writes the card
   text (Russian + Kazakh): title, short summary, «Влияние», tone and impact level,
   plus a «Главное для рынка США» paragraph.
   Without the key the rules alone pick the 10 and the text stays as the outlet wrote it.
"""
import html, json, math, os, re, sys, time, datetime as dt
import urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

ROOT = os.path.join(os.path.dirname(__file__), '..', 'data')
OUT = os.path.join(ROOT, 'news.json')
MODEL = os.environ.get('NEWS_MODEL') or 'claude-opus-5-5'

FEEDS = [
    ('CNBC', 'https://www.cnbc.com/id/100003114/device/rss/rss.html'),   # top news
    ('CNBC', 'https://www.cnbc.com/id/15839069/device/rss/rss.html'),    # investing
    ('CNBC', 'https://www.cnbc.com/id/20910258/device/rss/rss.html'),    # economy
    ('CNBC', 'https://www.cnbc.com/id/15839135/device/rss/rss.html'),    # earnings
    ('CNBC', 'https://www.cnbc.com/id/19854910/device/rss/rss.html'),    # technology
    ('MarketWatch', 'https://feeds.content.dowjones.io/public/rss/mw_topstories'),
    ('MarketWatch', 'https://feeds.content.dowjones.io/public/rss/mw_marketpulse'),
    ('MarketWatch', 'https://feeds.content.dowjones.io/public/rss/mw_realtimeheadlines'),
    ('Yahoo Finance', 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=SPY,QQQ,DIA,NVDA,AAPL,MSFT,AMZN,GOOGL,META,TSLA&region=US&lang=en-US'),
]
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'}

# ---------- rules ----------
TOPICS = [  # (key, weight, words)
    ('macro', 3.0, r"\bfed\b|federal reserve|powell|fomc|rate cut|rate hike|interest rate|\bcpi\b|inflation|\bpce\b|jobs report|payrolls|unemployment|jobless|\bgdp\b|recession|treasury yield|10-year|bond yield|tariff|trade war|retail sales|consumer confidence|\bism\b|ppi"),
    ('earn', 2.6, r"earnings|revenue|quarterly|quarter|results|guidance|forecast|outlook|beats|misses|eps\b|profit"),
    ('deal', 1.8, r"acquir|merger|takeover|buyout|\bdeal\b|to buy |stake in|ipo\b|spinoff|spin-off"),
    ('mega', 1.6, r"nvidia|apple|microsoft|amazon|alphabet|google|meta\b|tesla|broadcom|netflix|\bamd\b|micron|oracle|palantir|jpmorgan|berkshire|eli lilly|openai|\bai\b|chip|semiconductor"),
    ('index', 1.2, r"s&p 500|s&p|nasdaq|dow\b|dow jones|stock market|wall street|stocks|russell 2000|\bvix\b|futures"),
    ('energy', 1.0, r"\boil\b|crude|opec|natural gas|gold|bitcoin|dollar"),
    ('reg', 1.0, r"\bsec\b|antitrust|ftc|doj|lawsuit|probe|investigation|ban|sanction|export control"),
]
MOVE = r"soar|surge|plunge|tumble|jump|sink|slump|rall(y|ies)|record|crash|spike|skyrocket|plummet|sell-?off|rebound|biggest"
NOISE = r"\bopinion\b|investing club|homestretch|weekend reads|here.s the setup|moneyist|here's how|how to |should you|\bi'm\b|\bmy \b|retire|retirement|social security|mortgage|credit card|savings account|\bcd rates|personal finance|quiz|podcast|\bwatch\b:|video|recipe|travel|best .* to buy now|horoscope|celebrity|dear |ask an advisor|\b401\(k\)|real estate agent|wedding|divorce|inherit"
POS = r"beat|beats|surge|soar|jump|rall(y|ies)|rise|rises|gain|gains|record high|upgrade|raises|boost|tops|strong|rebound|cools|cooling|cut rates|rate cut|eases|approval|approved|wins"
NEG = r"at risk|risk|fears?|concern|still drops|miss|misses|plunge|tumble|fall|falls|drop|drops|sink|slump|cut(s)? (guidance|forecast|jobs)|downgrade|warn|warning|layoff|lawsuit|probe|recession|hotter|sell-?off|crash|weak|slows|tariff|ban|sanction|default|bankrupt|lower guidance|loss"
STOP = set('the a an of to in on for and or with at by from as is are be was were its it this that after over into amid new says say said will could may than more how why what who us u.s. stock stocks shares market'.split())


def get(url, timeout=20):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def clean(s):
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))
    return re.sub(r'\s+', ' ', s).strip()


def parse_feed(src, url):
    out = []
    try:
        root = ET.fromstring(get(url))
    except Exception as e:  # one feed down is fine
        print('feed fail', url, e, file=sys.stderr)
        return out
    for it in root.iter('item'):
        t = clean(it.findtext('title'))
        link = (it.findtext('link') or '').strip()
        if not t or not link.startswith('http'):
            continue
        d = clean(it.findtext('description'))[:500]
        ts = None
        pd = it.findtext('pubDate')
        if pd:
            try:
                ts = parsedate_to_datetime(pd).astimezone(dt.timezone.utc)
            except Exception:
                ts = None
        out.append({'src': src, 't': t, 'd': d, 'u': link, 'ts': ts})
    return out


def words(s):
    return {w for w in re.findall(r"[a-z0-9&']+", s.lower()) if len(w) > 2 and w not in STOP}


def score_items(items, now):
    for x in items:
        text = (x['t'] + ' ' + x['d']).lower()
        head = x['t'].lower()
        s, cats = 0.0, []
        for key, w, rx in TOPICS:
            if re.search(rx, head):
                s += w; cats.append(key)
            elif re.search(rx, text):
                s += w * 0.4
        if re.search(MOVE, head):
            s += 1.0
        if re.search(NOISE, text):
            s -= 4.0
        if re.search(r'\d+(\.\d+)?%', x['t']):
            s += 0.5
        age = (now - x['ts']).total_seconds() / 3600 if x['ts'] else 18
        s += max(0.0, 2.0 - age / 12)            # fresher first, fades over a day
        x['cat'] = cats[0] if cats else 'other'
        x['base'] = s
        x['age'] = age
        p, n = len(re.findall(POS, text)), len(re.findall(NEG, text))
        x['tone'] = 'pos' if p > n else 'neg' if n > p else 'neu'
    return items


def cluster(items):
    """Same story from several outlets -> one item with a higher score."""
    items.sort(key=lambda x: -x['base'])
    groups = []
    for x in items:
        wx = words(x['t'])
        for g in groups:
            wg = g['w']
            inter = len(wx & wg)
            if inter >= 3 and inter / max(1, min(len(wx), len(wg))) >= 0.5:
                g['srcs'].add(x['src']); g['n'] += 1
                break
        else:
            x['w'] = wx; x['srcs'] = {x['src']}; x['n'] = 1
            groups.append(x)
    for g in groups:
        g['score'] = g['base'] + 1.5 * (len(g['srcs']) - 1) + 0.4 * (g['n'] - 1)
    groups.sort(key=lambda g: -g['score'])
    return groups


def pick(groups, k=10, per_cat=4):
    out, cnt = [], {}
    for g in groups:
        if g['score'] < 1.0:
            continue
        c = g['cat']
        if cnt.get(c, 0) >= per_cat:
            continue
        cnt[c] = cnt.get(c, 0) + 1
        out.append(g)
        if len(out) == k:
            break
    return out


def level(score):
    return 'high' if score >= 5.5 else 'mid' if score >= 3.5 else 'low'


IMPACT_RU = {
    'macro': 'Касается всего рынка: ставки, доходности облигаций и оценки акций роста.',
    'earn': 'Прямо влияет на акции компании и может задать тон всему её сектору.',
    'deal': 'Сделка меняет оценку участников; часто тянет за собой похожие компании сектора.',
    'mega': 'Крупная компания с большим весом в индексах: движение отражается на S&P 500 и Nasdaq.',
    'index': 'Показывает настроение рынка в целом.',
    'energy': 'Сырьё и валюта влияют на инфляцию и на энергетический сектор.',
    'reg': 'Регуляторный риск для компании и её отрасли.',
    'other': 'Следить: может повлиять на настроение рынка.',
}
IMPACT_KK = {
    'macro': 'Бүкіл нарыққа әсер етеді: мөлшерлеме, облигация кірістілігі және өсу акцияларының бағасы.',
    'earn': 'Компания акциясына тікелей әсер етеді, бүкіл секторға бағыт беруі мүмкін.',
    'deal': 'Мәміле қатысушылардың бағасын өзгертеді; сектордағы ұқсас компанияларға да әсер етеді.',
    'mega': 'Индекстегі салмағы үлкен компания: қозғалысы S&P 500 мен Nasdaq-қа әсер етеді.',
    'index': 'Жалпы нарық көңіл-күйін көрсетеді.',
    'energy': 'Шикізат пен валюта инфляцияға және энергетика секторына әсер етеді.',
    'reg': 'Компания мен саласы үшін реттеу тәуекелі.',
    'other': 'Бақылау керек: нарық көңіл-күйіне әсер етуі мүмкін.',
}


def market_context():
    try:
        m = json.load(open(os.path.join(ROOT, 'market.json')))
    except Exception:
        return None, ''
    rows = []
    for c in m.get('charts', []):
        if c.get('chg') is not None:
            rows.append((c['n'], c['last'], c['chg']))
    txt = '; '.join(f"{n}: {l} ({c:+.2f}% за день)" for n, l, c in rows)
    mac = '; '.join(f"{x.get('n')}: {x.get('v')} {x.get('unit','')} (пред. {x.get('prev')})" for x in m.get('macro', []))
    return m, txt + ('. Макро: ' + mac if mac else '')


def rules_summary(m):
    if not m:
        return None
    ch = {c['t']: c for c in m.get('charts', [])}
    def part(t, n):
        c = ch.get(t)
        if not c or c.get('chg') is None:
            return None
        return f"{n} {'вырос' if c['chg'] >= 0 else 'снизился'} на {abs(c['chg']):.2f}%"
    parts = [p for p in (part('SPY', 'S&P 500'), part('QQQ', 'Nasdaq 100'), part('DIA', 'Dow Jones')) if p]
    g = m.get('regime') or {}
    mode = {'on': 'ON (рынок растёт)', 'neu': 'NEUTRAL (без явного перевеса)', 'off': 'OFF (рынок слабый)'}.get(g.get('mode'), '')
    ru = 'Последняя сессия: ' + ', '.join(parts) + '.' if parts else ''
    if mode:
        ru += f" Режим рынка: {mode}, признаков {g.get('score')} из {g.get('of')}."
    if g.get('vix') is not None:
        ru += f" VIX {g['vix']}."
    return {'ru': ru.strip(), 'kk': ''}


# ---------- free machine translation (no-key mode) ----------
def gtx(text, tl, sl='en', tries=2):
    """Free translation, no key: three public endpoints in turn (Google rate-limits busy runner IPs)."""
    last = None
    for fn in (_gtx, _chrome, _mymemory):
        for k in range(tries):
            try:
                out = fn(text, tl, sl)
                if out:
                    return out
            except Exception as e:
                last = e
                time.sleep(1.5 * (k + 1))
    raise last or RuntimeError('no translation')


def _gtx(text, tl, sl):
    q = urllib.parse.urlencode({'client': 'gtx', 'sl': sl, 'tl': tl, 'dt': 't', 'q': text})
    j = json.loads(get('https://translate.googleapis.com/translate_a/single?' + q).decode())
    return ''.join(p[0] for p in j[0] if p and p[0]).strip()


def _chrome(text, tl, sl):
    q = urllib.parse.urlencode({'client': 'dict-chrome-ex', 'sl': sl, 'tl': tl, 'q': text})
    j = json.loads(get('https://clients5.google.com/translate_a/t?' + q).decode())
    while isinstance(j, list) and j and isinstance(j[0], list):
        j = j[0]
    return (j[0] if isinstance(j, list) and j else j if isinstance(j, str) else '').strip()


def _mymemory(text, tl, sl):
    q = urllib.parse.urlencode({'q': text[:480], 'langpair': sl + '|' + tl})
    j = json.loads(get('https://api.mymemory.translated.net/get?' + q).decode())
    out = (j.get('responseData') or {}).get('translatedText') or ''
    return '' if 'MYMEMORY WARNING' in out or j.get('responseStatus') not in (200, '200') else html.unescape(out).strip()


def old_translations():
    try:
        old = json.load(open(OUT))
    except Exception:
        return {}
    return {x['u']: x for x in old.get('items', []) if x.get('mt')}


def translate_items(items):
    cache, n = old_translations(), 0
    for x in items:
        c = cache.get(x['u'])
        if c and c.get('orig') == x['orig']:
            x['ru']['t'], x['ru']['s'], x['kk']['t'], x['kk']['s'] = c['ru']['t'], c['ru']['s'], c['kk']['t'], c['kk']['s']
            x['mt'] = True
            continue
        src = x['orig'] + '\n' + (x['ru']['s'] or '')
        try:
            for L in ('ru', 'kk'):
                tr = gtx(src, L).split('\n', 1)
                x[L]['t'] = tr[0].strip() or x[L]['t']
                if len(tr) > 1 and tr[1].strip():
                    x[L]['s'] = tr[1].strip()
                time.sleep(1.0)
            x['mt'] = True; n += 1
        except Exception as e:
            print('translate fail', x['orig'][:60], e, file=sys.stderr)
    print('translated', n)


# ---------- AI step ----------
SCHEMA = {
    'type': 'object',
    'properties': {
        'summary_ru': {'type': 'string'},
        'summary_kk': {'type': 'string'},
        'items': {'type': 'array', 'items': {
            'type': 'object',
            'properties': {
                'id': {'type': 'integer'},
                'tone': {'type': 'string', 'enum': ['pos', 'neg', 'neu']},
                'level': {'type': 'string', 'enum': ['high', 'mid', 'low']},
                'title_ru': {'type': 'string'}, 'text_ru': {'type': 'string'}, 'impact_ru': {'type': 'string'},
                'title_kk': {'type': 'string'}, 'text_kk': {'type': 'string'}, 'impact_kk': {'type': 'string'},
            },
            'required': ['id', 'tone', 'level', 'title_ru', 'text_ru', 'impact_ru', 'title_kk', 'text_kk', 'impact_kk'],
            'additionalProperties': False,
        }},
    },
    'required': ['summary_ru', 'summary_kk', 'items'],
    'additionalProperties': False,
}

PROMPT = """Ты редактор утренней сводки для частного инвестора в акции США (свинг-трейдинг, покупка лидеров на откатах).
Ниже кандидаты: свежие заголовки из CNBC, MarketWatch и Yahoo Finance, уже отсортированные правилами по важности (id, источник, сколько изданий пишут, заголовок, описание).

Задача:
1. Выбери ровно 10 событий, которые сильнее всего влияют на рынок США и на акции: ставка ФРС и макро-данные, отчёты и прогнозы крупных компаний, крупные сделки, регуляторы, сырьё. Не бери советы по личным финансам, мнения, рекламу и повторы одного события. Порядок: от самого важного.
2. Для каждого: tone (pos — позитивно для рынка/акции, neg — негативно, neu — нейтрально), level (high/mid/low — сила влияния), заголовок (до 90 знаков), суть в 1–2 предложениях (только факты из описания, без выдумок и без цифр, которых нет в тексте) и «Влияние» — одно предложение: на какой сектор/акции и в какую сторону.
3. summary — «Главное для рынка США»: 4–6 предложений связным текстом: как закрылись индексы (данные ниже), что двигало рынок, на что смотреть дальше.
Пиши по-русски (поля _ru) и по-казахски, кириллицей, простым языком (поля _kk). Тикеры и названия компаний оставляй латиницей.

Данные рынка: {ctx}

Кандидаты:
{cands}"""


def ai_step(groups, ctx):
    key = os.environ.get('ANTHROPIC_API_KEY')
    if not key:
        return None
    try:
        import anthropic
    except ImportError:
        print('anthropic package missing', file=sys.stderr)
        return None
    cands = groups[:30]
    lines = '\n'.join(f"[{i}] {g['src']} · изданий: {len(g['srcs'])} · {g['t']} — {g['d'][:300]}" for i, g in enumerate(cands))
    client = anthropic.Anthropic()
    try:
        resp = client.messages.create(
            model=MODEL,
            max_tokens=16000,
            output_config={'effort': 'low', 'format': {'type': 'json_schema', 'schema': SCHEMA}},
            messages=[{'role': 'user', 'content': PROMPT.format(ctx=ctx or 'нет', cands=lines)}],
        )
    except anthropic.APIStatusError as e:
        print('claude api error', e.status_code, e.message, file=sys.stderr)
        return None
    except anthropic.APIConnectionError as e:
        print('claude connection error', e, file=sys.stderr)
        return None
    if resp.stop_reason not in ('end_turn', 'stop_sequence'):
        print('claude stop', resp.stop_reason, file=sys.stderr)
        return None
    text = next((b.text for b in resp.content if b.type == 'text'), '')
    try:
        data = json.loads(text)
    except ValueError:
        return None
    items, seen = [], set()
    for a in data.get('items', []):
        i = a.get('id')
        if not isinstance(i, int) or i < 0 or i >= len(cands) or i in seen:
            continue
        seen.add(i)
        g = cands[i]
        items.append({
            'tone': a['tone'], 'lvl': a['level'], 'src': g['src'], 'srcs': sorted(g['srcs']), 'u': g['u'],
            'ts': g['ts'].isoformat() if g['ts'] else None, 'orig': g['t'],
            'ru': {'t': a['title_ru'], 's': a['text_ru'], 'i': a['impact_ru']},
            'kk': {'t': a['title_kk'], 's': a['text_kk'], 'i': a['impact_kk']},
        })
    if len(items) < 5:
        return None
    return {'items': items[:10], 'summary': {'ru': data.get('summary_ru', ''), 'kk': data.get('summary_kk', '')}}


def main():
    now = dt.datetime.now(dt.timezone.utc)
    raw = []
    for src, url in FEEDS:
        raw += parse_feed(src, url)
    seen, items = set(), []
    for x in raw:
        k = x['u'].split('?')[0]
        if k in seen:
            continue
        seen.add(k)
        if x['ts'] and (now - x['ts']).total_seconds() > 48 * 3600:
            continue
        items.append(x)
    print('headlines', len(raw), 'fresh unique', len(items))
    if len(items) < 5:
        print('too few headlines, keeping old file', file=sys.stderr)
        return
    groups = cluster(score_items(items, now))
    m, ctx = market_context()
    res = ai_step(groups, ctx)
    mode = 'ai'
    if not res:
        mode = 'rules'
        top = pick(groups)
        res = {'items': [{
            'tone': g['tone'], 'lvl': level(g['score']), 'src': g['src'], 'srcs': sorted(g['srcs']), 'u': g['u'],
            'ts': g['ts'].isoformat() if g['ts'] else None, 'orig': g['t'],
            'ru': {'t': g['t'], 's': g['d'][:280], 'i': IMPACT_RU[g['cat']]},
            'kk': {'t': g['t'], 's': g['d'][:280], 'i': IMPACT_KK[g['cat']]},
        } for g in top], 'summary': rules_summary(m)}
        translate_items(res['items'])
        sm = res.get('summary')
        if sm and sm.get('ru') and not sm.get('kk'):
            try:
                sm['kk'] = gtx(sm['ru'], 'kk', 'ru')
            except Exception as e:
                print('translate fail summary', e, file=sys.stderr)
    out = {'v': 1, 'mode': mode, 'model': MODEL if mode == 'ai' else None,
           'generatedAt': now.strftime('%Y-%m-%dT%H:%M:%SZ'),
           'sources': sorted({s for s, _ in FEEDS}), 'count': len(items), **res}
    os.makedirs(ROOT, exist_ok=True)
    with open(OUT, 'w') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('wrote', OUT, mode, len(res['items']))


if __name__ == '__main__':
    main()
