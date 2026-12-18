"""Bastion Cipher · Telegram notifications from the market robot.

Runs after "Market data" (GitHub Actions) and on Sunday evening.
Needs GitHub secret TELEGRAM_BOT_TOKEN (same token as in Supabase). Without it: does nothing.
Messages go through the Supabase Edge Function "telegram", which knows who subscribed to what.
"""
import hashlib, html, json, os, sys, urllib.request
from datetime import datetime, timezone
from pathlib import Path

TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
FN = os.environ.get("NOTIFY_URL", "https://ohjofgwqealafhdmroxh.supabase.co/functions/v1/telegram")
SITE = "https://bastoincipher-max.github.io"
DATA = Path("data")
STATE = DATA / "notify-state.json"
DRY = "--dry" in sys.argv
SILENT = False  # night messages (after the US close = night in Almaty) arrive without sound
KEY = hashlib.sha256(("bastion-robot:" + TOKEN).encode()).hexdigest()
e = lambda s: html.escape(str(s if s is not None else ""), quote=False)


def load(name):
    p = DATA / name
    try:
        return json.loads(p.read_text("utf-8")) if p.exists() else None
    except Exception:
        return None


def call(payload):
    if DRY:
        print("----", payload.get("action"), payload.get("topic", ""), "\n" + payload.get("text", json.dumps(payload)[:300]))
        return {"ok": True, "tickers": []}
    req = urllib.request.Request(FN, data=json.dumps(payload).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "x-bastion-key": KEY})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            out = json.loads(r.read())
    except Exception as ex:  # never fail the robot because of Telegram
        print("notify error:", ex)
        return {}
    print(payload.get("action"), payload.get("topic", ""), out)
    return out


def broadcast(topic, text):
    if text:
        call({"action": "broadcast", "topic": topic, "text": text[:4000], "silent": SILENT})


def pct(x, d=1):
    try:
        return f"{'+' if x >= 0 else ''}{x:.{d}f}%"
    except Exception:
        return "—"


MODE = {"on": "🟢 ON — можно покупать", "neu": "🟡 NEUTRAL — осторожно, малые позиции", "off": "🔴 OFF — защита капитала"}
ST = {"leader": "Лидер", "pullback": "Лидер на откате", "turning": "Разворот со дна", "basing": "Формирует дно"}


def digest(m, news):
    r = m.get("regime") or {}
    out = [f"<b>☀️ BASTION CIPHER · Дайджест {e(m.get('asOf'))}</b>", "",
           f"Режим рынка: <b>{MODE.get(r.get('mode'), e(r.get('mode')))}</b> ({r.get('score', '?')} из {r.get('of', 6)})"]
    for s in (r.get("signs") or [])[:6]:
        out.append(("✅ " if s.get("ok") else "▫️ ") + e(s.get("t")))
    mac = [x for x in (m.get("macro") or []) if x.get("v") is not None][:4]
    if mac:
        out += ["", "<b>Макро</b>"] + [f"• {e(x['n'])}: {x['v']}{e(x.get('unit',''))}" + (f" (было {x['prev']})" if x.get("prev") is not None else "") for x in mac]
    rad = sorted({x["t"]: x for x in (m.get("radar") or []) + (m.get("themes") or []) if x.get("t")}.values(), key=lambda x: (x.get("st") != "leader", -((x.get("ret") or {}).get("1M") or 0)))
    if rad:
        out += ["", "<b>Сильнее всех сейчас</b>"] + [f"• {e(x['t'])} {e(x.get('n'))}: месяц {pct((x.get('ret') or {}).get('1M', 0))}" for x in rad[:3]]
    items = news.get("items") if isinstance(news, dict) else news
    if items:
        out += ["", "<b>Новости</b>"]
        for n in items[:5]:
            t = n.get("title") or n.get("t") or ""
            u = n.get("url") or n.get("link") or n.get("u")
            out.append(f"• <a href=\"{e(u)}\">{e(t)}</a>" if u else f"• {e(t)}")
    out += ["", f"<a href=\"{SITE}/#market\">Рынок сегодня →</a>"]
    return "\n".join(out)


def sectors(m, st):
    prev = st.get("sectors") or {}
    now = {x["t"]: x.get("st") for x in (m.get("radar") or []) + (m.get("themes") or []) if x.get("t")}
    names = {x["t"]: x.get("n", "") for x in (m.get("radar") or []) + (m.get("themes") or []) if x.get("t")}
    st["sectors"] = now
    if not prev:
        return None
    ch = [(t, prev[t], s) for t, s in now.items() if t in prev and prev[t] != s]
    if not ch:
        return None
    up = {"leader": 3, "pullback": 2, "turning": 1}
    ch.sort(key=lambda c: -up.get(c[2], 0))
    out = [f"<b>🔄 Ротация секторов · {e(m.get('asOf'))}</b>", ""]
    for t, a, b in ch[:12]:
        arrow = "⬆️" if up.get(b, 0) > up.get(a, 0) else "⬇️"
        out.append(f"{arrow} <b>{e(t)}</b> {e(names.get(t))}: {e(ST.get(a, a))} → <b>{e(ST.get(b, b))}</b>")
    out += ["", f"<a href=\"{SITE}/#money\">Куда идут деньги →</a>"]
    return "\n".join(out)


def screener(sc):
    def row(x, extra=""):
        h = " ☪️" if x.get("halal") == "OK" else ""
        return f"• <b>{e(x['t'])}</b> {x.get('close')} · RS {x.get('rs')}{extra}{h}"
    out = [f"<b>🔎 Скринер · {e(sc.get('asOf'))}</b>", f"Проверено {sc.get('universe', '?')} акций, RS≥80: {sc.get('rs80n', '?')}"]
    L, F, D = sc.get("leaders") or [], sc.get("flags") or [], sc.get("dips") or []
    if L:
        out += ["", "<b>Лидеры</b>"] + [row(x, f" · {e(x.get('setup'))}" if x.get("setup") else "") for x in L[:5]]
    if F:
        out += ["", "<b>Флаги у точки входа</b>"] + [row(x, f" · вход {x.get('pivot')}, стоп {x.get('stop')}") for x in F[:5]]
    if D:
        out += ["", "<b>Откат к поддержке</b>"] + [row(x, f" · {e(x.get('sup'))}, R:R {x.get('rr')}") for x in D[:5]]
    out += ["", f"<a href=\"{SITE}/#screener\">Открыть скринер →</a>"]
    return "\n".join(out)


def new_ideas(sc, st):
    best = [x for x in (sc.get("flags") or [])[:8] + (sc.get("dips") or [])[:8]]
    seen = set(st.get("ideas") or [])
    st["ideas"] = [x["t"] for x in best]
    if not seen:
        return None
    fresh = [x for x in best if x["t"] not in seen]
    if not fresh:
        return None
    out = [f"<b>💡 Новые идеи · {e(sc.get('asOf'))}</b>", ""]
    for x in fresh[:6]:
        entry = x.get("pivot") or x.get("close")
        tgt = f", цель {x['target']}" if x.get("target") else ""
        out.append(f"• <b>{e(x['t'])}</b> {e(x.get('n'))}\n   вход ~{entry}, стоп {x.get('stop')}{tgt}")
    out += ["", f"<a href=\"{SITE}/#ideas\">Все идеи →</a>"]
    return "\n".join(out)


def week(m, cal):
    out = [f"<b>📅 Неделя впереди</b>", ""]
    ev = cal.get("events") if isinstance(cal, dict) else cal
    if ev:
        for x in ev[:15]:
            d = x.get("date") or x.get("d") or ""
            t = x.get("title") or x.get("t") or x.get("event") or ""
            out.append(f"• {e(d)} {e(t)}")
    else:
        out.append("Календарь событий пока не подключён. Итоги прошлой недели:")
    rad = sorted(m.get("radar") or [], key=lambda x: -((x.get("ret") or {}).get("5D") or 0))
    if rad:
        out += ["", "<b>Неделя по секторам (5 дней)</b>"]
        out += [f"⬆️ {e(x['t'])} {e(x.get('n'))} {pct(x['ret']['5D'])}" for x in rad[:3]]
        out += [f"⬇️ {e(x['t'])} {e(x.get('n'))} {pct(x['ret']['5D'])}" for x in rad[-3:]]
    r = m.get("regime") or {}
    out += ["", f"Режим: <b>{MODE.get(r.get('mode'), '—')}</b>", f"<a href=\"{SITE}/#today\">Открыть Bastion Cipher →</a>"]
    return "\n".join(out)


def my_levels(asof):
    res = call({"action": "tickers"})
    tick = res.get("tickers") or []
    if not tick:
        return
    try:
        import yfinance as yf
        df = yf.download(tick, period="5d", progress=False, threads=False, auto_adjust=False)["Close"]
        last = df.ffill().iloc[-1]
        prices = {t: float(last[t]) for t in tick if t in last and last[t] == last[t]} if len(tick) > 1 else {tick[0]: float(last)}
    except Exception as ex:
        print("prices error:", ex)
        return
    call({"action": "alerts", "prices": prices, "asOf": asof, "silent": SILENT})


def main():
    if not TOKEN and not DRY:
        print("TELEGRAM_BOT_TOKEN not set: skipping notifications")
        return
    now = datetime.now(timezone.utc)
    kind = os.environ.get("NOTIFY_KIND") or ("week" if now.weekday() >= 5 else "morning" if now.hour < 18 else "close")
    global SILENT
    SILENT = kind == "close"
    st = json.loads(STATE.read_text()) if STATE.exists() else {}
    m = load("market.json") or {}
    sc = load("screener.json")
    if kind == "week":
        broadcast("calendar", week(m, load("calendar.json") or {}))
    elif kind == "morning":
        if st.get("digest") != m.get("generatedAt"):
            broadcast("digest", digest(m, load("news.json") or {}))
            st["digest"] = m.get("generatedAt")
    else:
        broadcast("sectors", sectors(m, st))
        if sc and st.get("screener") != sc.get("asOf"):
            broadcast("screener", screener(sc))
            broadcast("ideas", new_ideas(sc, st))
            st["screener"] = sc.get("asOf")
        my_levels(m.get("asOf") or now.strftime("%Y-%m-%d"))
    if not DRY:
        STATE.write_text(json.dumps(st, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
