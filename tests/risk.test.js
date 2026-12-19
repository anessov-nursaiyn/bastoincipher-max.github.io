// Unit tests for core/risk.js — acceptance vectors from docs/ACCEPTANCE_TESTS.md.
// Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../core/risk.js');
const V = require('../qa/vectors.json');

test('reference risk vectors T01/T03/T21 (qa/vectors.json)', () => {
  for (const v of V.risk) {
    const r = R.size({ equity: v.equity, riskAmount: v.budget, entry: v.entry, stop: v.stop,
      fees: v.fee, slip: v.slip, buyingPower: v.power });
    assert.equal(r.ok, true, v.id);
    assert.equal(r.qty, v.qty, v.id + ' qty');
    assert.equal(Number(r.loss), Number(v.loss), v.id + ' loss');
    assert.equal(r.certified, true, v.id + ' next lot must break a constraint');
  }
});

test('T01: 10000, 1%, long 50/48, no costs → 50 sh, notional 2500, risk 100', () => {
  const r = R.size({ equity: 10000, riskPct: 1, entry: 50, stop: 48 });
  assert.equal(r.qty, '50'); assert.equal(r.notional, '2500'); assert.equal(r.loss, '100');
  assert.equal(r.binding, 'risk'); assert.equal(r.status, 'OK'); assert.equal(r.executable, true);
});

test('T02: entry=stop, wrong stop side, negative price → validation error, no divide by zero', () => {
  assert.deepEqual(R.size({ equity: 10000, riskPct: 1, entry: 50, stop: 50 }).errors, ['STOP_EQUALS_ENTRY']);
  assert.deepEqual(R.size({ equity: 10000, riskPct: 1, entry: 50, stop: 52 }).errors, ['STOP_WRONG_SIDE']);
  assert.deepEqual(R.size({ equity: 10000, riskPct: 1, entry: 50, stop: 48, side: 'short' }).errors, ['STOP_WRONG_SIDE']);
  assert.ok(R.size({ equity: 10000, riskPct: 1, entry: -50, stop: 48 }).errors.includes('ENTRY_INVALID'));
  assert.ok(R.size({ equity: 10000, riskPct: 1, entry: '', stop: 48 }).errors.includes('ENTRY_INVALID'));
  assert.ok(R.size({ equity: 0, riskPct: 1, entry: 50, stop: 48 }).errors.includes('EQUITY_INVALID'));
  assert.ok(R.size({ equity: 10000, riskPct: 1, entry: 'abc', stop: 48 }).errors.includes('ENTRY_INVALID'));
});

test('T03: fixed fees 4 + slippage .10/share → 45 sh, risk 98.50; 46 would be 100.60', () => {
  const r = R.size({ equity: 10000, riskPct: 1, entry: 50, stop: 48, fees: 4, slip: '0.10' });
  assert.equal(r.qty, '45'); assert.equal(r.loss, '98.5');
  assert.equal(46 * 2.1 + 4 > 100, true);
});

test('T21: buying power 1000 binds → 20 sh, risk 40', () => {
  const r = R.size({ equity: 10000, riskAmount: 100, entry: 50, stop: 48, buyingPower: 1000 });
  assert.equal(r.qty, '20'); assert.equal(r.loss, '40'); assert.equal(r.binding, 'power');
});

test('T22: short 50/52 → theoretical 50 sh, executable blocked', () => {
  const r = R.size({ equity: 10000, riskPct: 1, entry: 50, stop: 52, side: 'short', buyingPower: 100 });
  assert.equal(r.qty, '50'); assert.equal(r.status, 'THEORETICAL'); assert.equal(r.executable, false);
  assert.ok(r.reasons.includes('SHORT_MARGIN_UNVERIFIED'));
});

test('T23: 10 sh, lot .5, allocations 4@54 + 6@56 from 50 → reward 52; bad sum invalid', () => {
  const ok = R.reward({ entry: 50, qty: 10, allocations: [{ price: 54, qty: 4 }, { price: 56, qty: 6 }] });
  assert.equal(ok.ok, true); assert.equal(ok.net, '52');
  const bad = R.reward({ entry: 50, qty: 10, allocations: [{ price: 54, qty: 4 }, { price: 56, qty: 5.5 }] });
  assert.deepEqual(bad.errors, ['ALLOCATION_SUM_MISMATCH']);
  const lot = R.size({ equity: 10000, riskAmount: 21, entry: 50, stop: 48, lotStep: '0.5' });
  assert.equal(lot.qty, '10.5');
});

test('T46: inconsistent USD/% budget and invalid targets → specific errors', () => {
  assert.deepEqual(R.size({ equity: 10000, riskPct: 1, riskAmount: 150, entry: 50, stop: 48 }).errors, ['RISK_BUDGET_MISMATCH']);
  assert.equal(R.size({ equity: 10000, riskPct: 1, riskAmount: 100, entry: 50, stop: 48 }).qty, '50');
  assert.deepEqual(R.size({ equity: 10000, riskAmount: 20000, entry: 50, stop: 48 }).errors, ['RISK_EXCEEDS_EQUITY']);
  assert.deepEqual(R.reward({ entry: 50, qty: 10, allocations: [{ price: 49, qty: 10 }] }).errors, ['TARGET_WRONG_SIDE']);
});

test('regression: float rounding no longer loses a share (50.10/49.90, 1.10/1.00, 12.30/12.10)', () => {
  assert.equal(R.size({ equity: 10000, riskPct: 1, entry: 50.1, stop: 49.9 }).qty, '500');
  assert.equal(R.size({ equity: 1000, riskPct: 1, entry: 1.1, stop: 1.0 }).qty, '100');
  assert.equal(R.size({ equity: 30000, riskPct: 0.7, entry: 12.3, stop: 12.1 }).qty, '1050');
});

test('costs larger than budget → qty 0 with reason, never negative', () => {
  const r = R.size({ equity: 10000, riskAmount: 5, entry: 50, stop: 48, fees: 10 });
  assert.equal(r.qty, '0'); assert.equal(r.loss, '0'); assert.deepEqual(r.reasons, ['COSTS_EXCEED_BUDGET']);
  assert.equal(r.executable, false);
});

test('deterministic: same input → identical output', () => {
  const i = { equity: '25000.55', riskPct: '0.75', entry: '187.42', stop: '181.07', fees: '2', slip: '0.03', buyingPower: '5000' };
  assert.deepEqual(R.size(i), R.size({ ...i }));
});
