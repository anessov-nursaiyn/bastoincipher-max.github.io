// Unit tests for core/board.js — 2027 goal board (goal → 8 spheres → 64 actions).
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../core/board.js');

test('examples: 8 spheres × 9 non-empty cells in every language, centre block empty', () => {
  for (const l of ['ru', 'kk', 'en']) {
    const x = B._EX[l];
    assert.ok(x.goal, l);
    assert.equal(x.s.length, 9);
    x.s.forEach((s, i) => i === B.C ? assert.equal(s, null)
      : (assert.equal(s.length, 9), s.forEach(t => assert.ok(t && t.length <= B.MAX))));
  }
  assert.equal(B.example('xx', '0.4'), 'Привычки');
});

test('set is immutable, trims to one line and limit, empty text removes the cell', () => {
  const a = {}, b = B.set(a, '0.1', 'Бег\n5 км');
  assert.deepEqual(a, {});
  assert.equal(B.get(b, '0.1'), 'Бег 5 км');
  assert.equal(B.get(B.set(b, '0.2', 'x'.repeat(500)), '0.2').length, B.MAX);
  assert.deepEqual(B.set(b, '0.1', '  '), {});
});

test('invalid paths are ignored', () => {
  for (const p of ['4.0', '9.1', '1.9', '__proto__', '']) assert.deepEqual(B.set({}, p, 'x'), {}, p);
  assert.equal(B.get(null, 'g'), '');
});

test('filled counts actions only, not examples, goal or sphere names', () => {
  let b = B.set(B.set({}, 'g', 'Цель'), '0.4', 'Спорт');
  assert.equal(B.filled(b), 0);
  b = B.set(B.set(b, '0.0', 'Бег'), '8.8', 'Сон');
  assert.equal(B.filled(b), 2);
  assert.equal(B.filled(b, 0), 1);
  for (let i = 0; i < 9; i++) for (let c = 0; c < 9; c++) b = B.set(b, i + '.' + c, 'x');
  assert.equal(B.filled(b), 64);
});

const D = '2027-01-15'; // Friday
const mk = (cells, from) => { let b = {}; for (const p of cells) b = B.set(b, p, 'x'); return [b, B.sync(b, null, from)]; };

test('tracking: only written actions, start date set once, cleared cell drops its settings', () => {
  const [b, t] = mk(['0.0', '0.4', 'g', '8.8'], '2027-01-10');
  assert.deepEqual(B.tracked(b, t), ['0.0', '8.8']);
  assert.equal(B.sync(b, t, D), t);
  assert.equal(B.due(t, '0.0', '2027-01-09'), false);
  assert.equal(B.sync(B.set(b, '0.0', ''), t, D).cfg['0.0'], undefined);
  assert.equal(B.firstDay(t, ['0.0']), '2027-01-10');
});

test('toggle is immutable and reversible; day stat is null when nothing is due', () => {
  const [, t] = mk(['0.0', '0.1'], '2027-01-10');
  const t2 = B.toggle(t, '0.0', D);
  assert.equal(B.done(t, '0.0', D), false);
  assert.deepEqual(B.dayStat(t2, ['0.0', '0.1'], D), { due: 2, done: 1, pct: 50 });
  assert.deepEqual(B.toggle(t2, '0.0', D).log, {});
  assert.equal(B.dayStat(t, ['0.0'], '2027-01-01').pct, null);
});

test('streak: today pending keeps it, weekday schedule skips free days, a miss breaks it', () => {
  let [, t] = mk(['0.0'], '2027-01-01');
  for (const d of ['2027-01-12', '2027-01-13', '2027-01-14']) t = B.toggle(t, '0.0', d);
  assert.equal(B.streak(t, '0.0', D), 3);
  assert.equal(B.streak(B.toggle(t, '0.0', D), '0.0', D), 4);
  assert.equal(B.streak(t, '0.0', '2027-01-16'), 0);
  let [, w] = mk(['0.0'], '2027-01-01');
  w = B.config(w, '0.0', { d: [1, 4] }); // Mon, Thu
  for (const d of ['2027-01-07', '2027-01-11', '2027-01-14']) w = B.toggle(w, '0.0', d);
  assert.equal(B.streak(w, '0.0', D), 3);
});

test('month: today is not a miss, future and off actions are not counted', () => {
  let [b, t] = mk(['0.0'], '2027-01-13');
  t = B.toggle(t, '0.0', '2027-01-13');
  const m = B.month(t, '0.0', '2027-01', D);
  assert.deepEqual([m.done, m.miss, m.pct, m.cells.length], [1, 1, 50, 31]);
  assert.deepEqual([m.cells[11], m.cells[12], m.cells[13], m.cells[14]], ['', 'hd', 'hx', 'hf']);
  t = B.config(t, '0.0', { off: 1 });
  assert.deepEqual(B.tracked(b, t), []);
  assert.equal(B.month(t, '0.0', '2027-01', D).pct, null);
  assert.equal(B.addDays('2028-02-28', 1), '2028-02-29');
});
