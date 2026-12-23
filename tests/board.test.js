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
