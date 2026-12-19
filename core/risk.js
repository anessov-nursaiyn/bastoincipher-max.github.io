/* Bastion Cipher — Trading Core: position risk sizing (FINANCIAL_ENGINE v3.0, "Position risk").
 * Pure, deterministic, no DOM, no network. Money/prices use exact scaled-BigInt decimals,
 * never binary floats, so 50.10/49.90 at 1% of 10 000 gives 500 shares (float math gave 499).
 * Works in the browser (window.BCRisk) and in Node (module.exports) for unit tests.
 * Produces a PLAN, never an order. */
(function (root) {
  'use strict';
  const METHOD = 'risk-size/3.0.0';
  const DP = 12;                       // internal decimal places
  const S = 10n ** BigInt(DP);

  /* ---------- exact decimal helpers (value = BigInt scaled by 10^DP) ---------- */
  function dec(x) {
    if (x === null || x === undefined || x === '') return null;
    if (typeof x === 'bigint') return x * S;
    let s;
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) return null;
      s = Math.abs(x) < 1e-6 && x !== 0 ? x.toFixed(DP) : String(x);
      if (/e/i.test(s)) s = x.toFixed(DP);
    } else s = String(x).trim().replace(/\s/g, '').replace(',', '.');
    const m = /^([+-])?(\d*)(?:\.(\d*))?$/.exec(s);
    if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) return null;
    const frac = (m[3] || '').slice(0, DP).padEnd(DP, '0');
    const v = BigInt(m[2] || '0') * S + BigInt(frac || '0');
    return m[1] === '-' ? -v : v;
  }
  const mul = (a, b) => (a * b) / S;                 // truncation below 1e-12 only
  const fromInt = n => BigInt(n) * S;
  function str(v, maxDp) {
    if (v === null || v === undefined) return null;
    const neg = v < 0n; let a = neg ? -v : v;
    if (maxDp !== undefined && maxDp < DP) {       // round half up for display
      const f = 10n ** BigInt(DP - maxDp); a = ((a + f / 2n) / f) * f;
    }
    const i = a / S, f = (a % S).toString().padStart(DP, '0').replace(/0+$/, '');
    return (neg && a !== 0n ? '-' : '') + i.toString() + (f ? '.' + f : '');
  }
  const num = v => (v === null || v === undefined ? null : Number(str(v)));

  /* ---------- position sizing ----------
   * in: equity, riskPct | riskAmount, entry, stop, side ('long'|'short'),
   *     fees  = total known fixed costs for entry + stop exit (USD, default 0),
   *     slip  = total slippage per share, entry + stop (USD, default 0),
   *     buyingPower = cash basis cap for a long (optional; absent = not capped),
   *     lotStep (default 1).
   * planned loss(q) = q*|P−S| + fees + q*slip; long buying power used = q*P + fees + q*slip
   * (conservative: all known costs reserved). Monotone in q → closed form floor, then
   * verified that q+lot breaks a constraint. */
  function size(inp) {
    const e = [], side = inp.side === 'short' ? 'short' : 'long';
    const E = dec(inp.equity), P = dec(inp.entry), St = dec(inp.stop);
    const pct = dec(inp.riskPct), amt = dec(inp.riskAmount);
    const fees = dec(inp.fees) ?? 0n, slip = dec(inp.slip) ?? 0n;
    const L = dec(inp.lotStep) ?? S;
    const BP = dec(inp.buyingPower);

    if (P === null || P <= 0n) e.push('ENTRY_INVALID');
    if (St === null || St <= 0n) e.push('STOP_INVALID');
    if (P !== null && St !== null && P > 0n && St > 0n) {
      if (P === St) e.push('STOP_EQUALS_ENTRY');
      else if (side === 'long' && St > P) e.push('STOP_WRONG_SIDE');
      else if (side === 'short' && St < P) e.push('STOP_WRONG_SIDE');
    }
    if (E === null || E <= 0n) e.push('EQUITY_INVALID');
    if (fees < 0n || slip < 0n) e.push('COSTS_NEGATIVE');
    if (L <= 0n) e.push('LOT_STEP_INVALID');
    if (BP !== null && BP < 0n) e.push('BUYING_POWER_INVALID');

    let B = null;
    if (pct === null && amt === null) e.push('RISK_REQUIRED');
    else if (E !== null && E > 0n) {
      const byPct = pct !== null ? (E * pct) / (100n * S) : null;
      if (pct !== null && pct <= 0n) e.push('RISK_INVALID');
      if (amt !== null && amt <= 0n) e.push('RISK_INVALID');
      if (byPct !== null && amt !== null && byPct !== amt) e.push('RISK_BUDGET_MISMATCH');
      B = amt !== null ? amt : byPct;
      if (B !== null && B > E) e.push('RISK_EXCEEDS_EQUITY');
    }
    if (e.length) return { ok: false, status: 'INVALID', errors: [...new Set(e)], method: METHOD };

    const per = side === 'long' ? P - St : St - P;
    const unitLoss = per + slip;                       // per-share loss incl. slippage
    // both operands scaled by 10^DP → integer quotient = whole lots (floor, positives)
    const lots = (budget, unit) => { if (budget <= 0n) return 0n; const d = mul(unit, L); return d > 0n ? budget / d : 0n; };
    const kRisk = lots(B - fees, unitLoss);
    let kPow = null;
    if (side === 'long' && BP !== null) kPow = lots(BP - fees, P + slip);
    let k = kPow === null ? kRisk : (kPow < kRisk ? kPow : kRisk);
    if (k < 0n) k = 0n;
    const q = k * L;                                    // scaled
    const lossOf = qq => mul(qq, unitLoss) + (qq > 0n ? fees : 0n);
    const loss = lossOf(q), notional = mul(q, P);
    // certification: next lot must violate a constraint
    const qn = q + L;
    const nextBreaks = lossOf(qn) > B || (kPow !== null && mul(qn, P + slip) + fees > BP);
    const reasons = [];
    if (k === 0n) reasons.push(B - fees <= 0n ? 'COSTS_EXCEED_BUDGET' : 'QTY_ZERO');
    if (side === 'short') reasons.push('SHORT_MARGIN_UNVERIFIED');
    const binding = k === 0n ? 'none' : kPow !== null && kPow < kRisk ? 'power' : 'risk';
    const out = {
      ok: true, method: METHOD,
      status: side === 'short' ? 'THEORETICAL' : 'OK',
      executable: side === 'long' && k > 0n,
      side, reasons, binding, certified: nextBreaks,
      qty: str(q), budget: str(B), loss: str(loss), notional: str(notional),
      perShare: str(per), stopPct: str((per * 100n * S) / P, 4),
      allocPct: str((notional * 100n * S) / E, 4),
      byRisk: str(kRisk * L), byPower: kPow === null ? null : str(kPow * L)
    };
    out.n = { qty: num(q), loss: num(loss), notional: num(notional), budget: num(B), perShare: num(per),
      byRisk: num(kRisk * L), byPower: kPow === null ? Infinity : num(kPow * L) };
    return out;
  }

  /* ---------- reward for allocated targets (T23) ----------
   * allocations: [{price, qty}], sum qty must equal plan qty; costs total (fees) subtracted. */
  function reward(inp) {
    const P = dec(inp.entry), Q = dec(inp.qty), sgn = inp.side === 'short' ? -1n : 1n;
    const fees = dec(inp.fees) ?? 0n, slip = dec(inp.slip) ?? 0n;
    const al = (inp.allocations || []).map(a => ({ p: dec(a.price), q: dec(a.qty) }));
    const e = [];
    if (P === null || P <= 0n) e.push('ENTRY_INVALID');
    if (Q === null || Q <= 0n) e.push('QTY_INVALID');
    if (!al.length || al.some(a => a.p === null || a.p <= 0n || a.q === null || a.q <= 0n)) e.push('TARGET_INVALID');
    if (!e.length && al.some(a => sgn * (a.p - P) <= 0n)) e.push('TARGET_WRONG_SIDE');
    if (!e.length && al.reduce((s, a) => s + a.q, 0n) !== Q) e.push('ALLOCATION_SUM_MISMATCH');
    if (e.length) return { ok: false, status: 'INCOMPLETE', errors: e, method: METHOD };
    const gross = al.reduce((s, a) => s + mul(a.q, sgn * (a.p - P)), 0n);
    const net = gross - fees - mul(Q, slip);
    return { ok: true, method: METHOD, gross: str(gross), net: str(net) };
  }

  /* ---------- whole lots affordable with a cash cap: floor(cash / (price*lot)) * lot ---------- */
  function maxQty(cash, price, lotStep) {
    const C = dec(cash), P = dec(price), L = dec(lotStep) ?? S;
    if (C === null || P === null || P <= 0n || L <= 0n) return null;
    if (C <= 0n) return 0;
    return num((C / mul(P, L)) * L);
  }

  const api = { size, reward, maxQty, METHOD, _dec: { dec, str } };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BCRisk = api;
})(typeof self !== 'undefined' ? self : this);
