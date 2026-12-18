// Bastion Cipher · Telegram bot (Supabase Edge Function "telegram")
// Deploy with "Verify JWT" OFF (Telegram webhook has no JWT; we check auth ourselves).
// Secrets (Supabase → Edge Functions → Secrets): TELEGRAM_BOT_TOKEN
// SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY are provided automatically.
import { createClient } from "npm:@supabase/supabase-js@2";

const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = "https://bastoincipher-max.github.io";
const SELF = SB_URL + "/functions/v1/telegram";
const TOPICS = ["ideas", "trades", "digest", "sectors", "screener", "calendar"];
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-bastion-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

async function sha(s: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// Robot key = sha256("bastion-robot:" + token); webhook secret = sha256("bastion-hook:" + token)[0..48]
const robotKey = () => sha("bastion-robot:" + TOKEN);
const hookKey = async () => (await sha("bastion-hook:" + TOKEN)).slice(0, 48);

async function tg(method: string, body: Record<string, unknown>) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return await r.json();
}
const send = (chat: number | string, text: string, silent = false) =>
  tg("sendMessage", { chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, disable_notification: silent });
const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

let me: { username?: string; first_name?: string } | null = null;
async function botInfo() {
  if (me) return me;
  const r = await tg("getMe", {});
  me = r.ok ? r.result : null;
  // make sure Telegram sends updates to this function
  const wi = await tg("getWebhookInfo", {});
  if (!wi.ok || wi.result.url !== SELF) {
    await tg("setWebhook", { url: SELF, secret_token: await hookKey(), allowed_updates: ["message"], drop_pending_updates: true });
    await tg("setMyCommands", { commands: [
      { command: "start", description: "Подключить уведомления" },
      { command: "status", description: "Что включено" },
      { command: "stop", description: "Отключить уведомления" },
    ] });
  }
  return me;
}

async function userFrom(req: Request) {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await admin.auth.getUser(jwt);
  return data.user ?? null;
}

const TITLES: Record<string, string> = {
  ideas: "Инвестиционные идеи", trades: "Мои сделки и идеи: цели и стопы", digest: "Ежедневный дайджест",
  sectors: "Ротация секторов", screener: "Скринер", calendar: "Календарь недели",
};

async function onUpdate(u: any) {
  const m = u.message;
  if (!m || !m.chat || m.chat.type !== "private") return;
  const chat = m.chat.id, text = String(m.text ?? "").trim();
  const name = [m.from?.first_name, m.from?.last_name].filter(Boolean).join(" ") || m.from?.username || "";
  if (text.startsWith("/start")) {
    const code = text.split(/\s+/)[1] ?? "";
    if (!/^[a-zA-Z0-9_-]{12,64}$/.test(code)) {
      await send(chat, `👋 Это бот <b>BASTION CIPHER</b>.\n\nЧтобы получать уведомления:\n1. Откройте сайт → Настройки → <b>Telegram</b>\n2. Нажмите «Подключить Telegram»\n3. Здесь откроется бот, нажмите «Start»\n\nПросто написать /start недостаточно: сайт передаёт боту ваш личный код.\n${SITE}/#settings`);
      return;
    }
    const { data: row, error } = await admin.from("tg_links").select("user_id").eq("code", code).maybeSingle();
    if (error) { console.error("tg_links lookup", error); await send(chat, "⚠️ Ошибка сервера, попробуйте через минуту."); return; }
    if (!row) { await send(chat, `Ссылка устарела. Откройте сайт → Настройки → Telegram и нажмите «Подключить Telegram» ещё раз (не пишите /start вручную).\n${SITE}/#settings`); return; }
    await admin.from("tg_links").update({ chat_id: chat, tg_name: name, code: null, linked_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("user_id", row.user_id);
    await send(chat, `✅ <b>Подключено${name ? ": " + esc(name) : ""}</b>\nУведомления BASTION CIPHER будут приходить сюда. Что присылать, выбирается на сайте: Настройки → Telegram.`);
    return;
  }
  const { data: row } = await admin.from("tg_links").select("user_id,prefs").eq("chat_id", chat).maybeSingle();
  if (text.startsWith("/stop")) {
    if (row) await admin.from("tg_links").update({ chat_id: null, tg_name: null, updated_at: new Date().toISOString() }).eq("user_id", row.user_id);
    await send(chat, "🔕 Уведомления отключены. Подключить снова можно на сайте: Настройки → Telegram.");
    return;
  }
  if (!row) { await send(chat, `Этот чат ещё не подключён. Сайт → Настройки → Telegram → «Подключить».\n${SITE}/#settings`); return; }
  const p = row.prefs ?? {};
  await send(chat, "<b>Уведомления</b>\n" + TOPICS.map((t) => (p[t] === false ? "○ " : "● ") + TITLES[t]).join("\n") + `\n\nИзменить: ${SITE}/#settings`);
}

// ---------- per-user alerts: my open positions + my ideas vs closing prices ----------
type Row = { user_id: string; chat_id: number; prefs: any; state: any };
async function userData(uid: string) {
  const base = `data/users/${uid}`;
  const { data } = await admin.from("docs").select("path,data").eq("user_id", uid).or(`path.eq.${base}/profile,path.like.${base}/trades/%`);
  let ideas: any[] = [], trades: any[] = [];
  for (const d of data ?? []) {
    if (d.path === base + "/profile") ideas = Array.isArray(d.data?.ideas) ? d.data.ideas : [];
    else if (d.path.split("/").length === 5) trades.push(d.data);
  }
  // open positions: net qty per ticker (+ account), last buy's stop/targets
  const pos: Record<string, any> = {};
  trades.sort((a, b) => String(a.date + a.ts).localeCompare(String(b.date + b.ts)));
  for (const t of trades) {
    const k = String(t.ticker || "").toUpperCase();
    if (!k) continue;
    const p = pos[k] ??= { t: k, qty: 0, stop: null, target: null };
    const q = +t.qty || 0;
    if (t.side === "sell") p.qty -= q;
    else { p.qty += q; if (+t.stop) p.stop = +t.stop; if (+t.target) p.target = +t.target; }
  }
  return { ideas: ideas.filter((i) => i && i.t && i.s !== "done" && i.s !== "closed"), pos: Object.values(pos).filter((p: any) => p.qty > 0) };
}
const f2 = (x: number) => (Math.abs(x) >= 100 ? x.toFixed(1) : x.toFixed(2));

async function alerts(rows: Row[], prices: Record<string, number>, asOf: string, silent = false) {
  let sent = 0;
  for (const r of rows) {
    if (r.prefs?.trades === false) continue;
    const { ideas, pos } = await userData(r.user_id);
    const st = r.state?.alerts ?? {};
    const lines: string[] = [];
    const hit = (key: string, line: string) => { if (!st[key]) { st[key] = asOf; lines.push(line); } };
    for (const p of pos as any[]) {
      const c = prices[p.t]; if (!c) continue;
      if (p.stop && c <= p.stop) hit(`p:${p.t}:stop:${p.stop}`, `🛑 <b>${p.t}</b> ${f2(c)} — ниже стопа ${f2(p.stop)}. План: выход.`);
      if (p.target && c >= p.target) hit(`p:${p.t}:tgt:${p.target}`, `🎯 <b>${p.t}</b> ${f2(c)} — цель ${f2(p.target)} достигнута.`);
    }
    for (const i of ideas) {
      const t = String(i.t).toUpperCase(), c = prices[t]; if (!c) continue;
      const e = +i.e || 0, s = +i.st || 0, g = +i.g || 0;
      if (g && c >= g) hit(`i:${i.id}:g`, `🎯 Идея <b>${t}</b> ${f2(c)} — цель ${f2(g)} достигнута.`);
      else if (s && c <= s) hit(`i:${i.id}:s`, `🛑 Идея <b>${t}</b> ${f2(c)} — ниже стопа ${f2(s)}, идея сломана.`);
      else if (e && c <= e * 1.02 && c >= (s || 0)) hit(`i:${i.id}:e`, `📍 Идея <b>${t}</b> ${f2(c)} — в зоне входа (${f2(e)}).`);
    }
    // forget alerts older than 30 days so a level can fire again later
    const cut = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    for (const k of Object.keys(st)) if (st[k] < cut) delete st[k];
    if (lines.length) {
      const res = await send(r.chat_id, `<b>BASTION CIPHER · Мои уровни</b> (${esc(asOf)})\n\n` + lines.join("\n") + `\n\n<a href="${SITE}/#fort">Открыть портфель</a>`, silent);
      if (res.ok) sent++;
    }
    await admin.from("tg_links").update({ state: { ...(r.state ?? {}), alerts: st } }).eq("user_id", r.user_id);
  }
  return sent;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!TOKEN) return json({ error: "TELEGRAM_BOT_TOKEN secret is not set" }, 500);
  // 1) Telegram webhook
  const hk = req.headers.get("x-telegram-bot-api-secret-token");
  if (hk !== null) {
    if (hk !== (await hookKey())) return new Response("forbidden", { status: 403 });
    try { await onUpdate(await req.json()); } catch (e) { console.error(e); }
    return new Response("ok");
  }
  let body: any = {};
  try { body = await req.json(); } catch { /* empty */ }
  const action = body.action ?? new URL(req.url).searchParams.get("action");

  // 2) public: bot username for the deep link (also installs the webhook)
  if (action === "info") { const b = await botInfo(); return json({ ok: !!b, username: b?.username ?? null }); }

  // 3) signed-in user: test message
  if (action === "test") {
    const u = await userFrom(req); if (!u) return json({ error: "auth" }, 401);
    const { data: row } = await admin.from("tg_links").select("chat_id").eq("user_id", u.id).maybeSingle();
    if (!row?.chat_id) return json({ ok: false, error: "not_linked" });
    const r = await send(row.chat_id, "🔔 Проверка: уведомления BASTION CIPHER работают.");
    return json({ ok: !!r.ok, error: r.ok ? null : r.description });
  }

  // 4) market robot (GitHub Actions): key = sha256("bastion-robot:" + token)
  if (req.headers.get("x-bastion-key") !== (await robotKey())) return json({ error: "forbidden" }, 403);
  await botInfo();
  const { data: rows } = await admin.from("tg_links").select("user_id,chat_id,prefs,state").not("chat_id", "is", null);
  const list = (rows ?? []) as Row[];
  if (action === "tickers") {
    const set = new Set<string>();
    for (const r of list) {
      if (r.prefs?.trades === false) continue;
      const { ideas, pos } = await userData(r.user_id);
      ideas.forEach((i) => set.add(String(i.t).toUpperCase())); (pos as any[]).forEach((p) => set.add(p.t));
    }
    return json({ ok: true, users: list.length, tickers: [...set] });
  }
  if (action === "alerts") return json({ ok: true, sent: await alerts(list, body.prices ?? {}, body.asOf ?? new Date().toISOString().slice(0, 10), !!body.silent) });
  if (action === "broadcast") {
    const topic = String(body.topic ?? ""), text = String(body.text ?? "");
    if (!TOPICS.includes(topic) || !text) return json({ error: "topic/text" }, 400);
    let sent = 0;
    for (const r of list) {
      if (r.prefs?.[topic] === false) continue;
      const res = await send(r.chat_id, text, !!body.silent);
      if (res.ok) sent++;
      else if (res.error_code === 403) await admin.from("tg_links").update({ chat_id: null }).eq("user_id", r.user_id); // user blocked the bot
      await new Promise((ok) => setTimeout(ok, 40));
    }
    return json({ ok: true, sent, users: list.length });
  }
  return json({ error: "unknown action" }, 400);
});
