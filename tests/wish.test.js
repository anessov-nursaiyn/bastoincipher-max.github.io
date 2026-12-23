// Unit tests for core/wish.js — wish map (9 cells: name, wish, up to 4 photos).
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../core/wish.js');
const ph = i => ({ id: 'p' + i, url: 'https://x.test/' + i + '.jpg', extra: 1 });

test('examples exist for all 9 cells in every language and fit the limits', () => {
  assert.equal(W.ICONS.length, 9);
  for (const l of ['ru', 'kk', 'en']) for (let i = 0; i < 9; i++) {
    const e = W.example(l, i);
    assert.ok(e.n && e.n.length <= W.MAX_N && e.t && e.t.length <= W.MAX_T);
  }
});

test('text is immutable, one line, limited; clearing everything removes the cell', () => {
  const a = {}, b = W.text(a, 5, ' Дом ', 'Дом\nу гор');
  assert.deepEqual(a, {});
  assert.deepEqual(b, { 5: { n: 'Дом', t: 'Дом у гор' } });
  assert.equal(W.get(W.text(b, 5, '', 'x'.repeat(999)), 5).t.length, W.MAX_T);
  assert.deepEqual(W.text(b, 5, '', ''), {});
  assert.deepEqual(W.text({}, 9, 'a', 'b'), {});
});

test('photos: https only, max 4, survive text edits, removable', () => {
  let w = W.text({}, 0, '', 'Капитал');
  for (let i = 0; i < 6; i++) w = W.addPhoto(w, 0, ph(i));
  assert.equal(W.get(w, 0).ph.length, 4);
  assert.deepEqual(W.get(w, 0).ph[0], { id: 'p0', url: 'https://x.test/0.jpg' });
  assert.equal(W.get(W.addPhoto({}, 1, { id: 'a', url: 'javascript:alert(1)' }), 1).ph.length, 0);
  w = W.text(w, 0, 'Деньги', '');
  assert.equal(W.get(w, 0).ph.length, 4);
  assert.deepEqual(W.get(W.dropPhoto(w, 0, 'p1'), 0).ph.map(p => p.id), ['p0', 'p2', 'p3']);
});

test('filled counts cells with a photo or a wish, not a renamed empty cell', () => {
  let w = W.text({}, 0, 'Имя', '');
  assert.equal(W.filled(w), 0);
  w = W.addPhoto(W.text(w, 1, '', 'Цель'), 4, ph(1));
  assert.equal(W.filled(w), 2);
});

test('affirmation is kept by old-style text edits and photos; suggestions fit the limits', () => {
  let w = W.text({}, 2, '', 'Семья', ' Я рядом\nс близкими ');
  assert.equal(W.get(w, 2).a, 'Я рядом с близкими');
  w = W.addPhoto(W.text(w, 2, 'Н', 'т'), 2, ph(1));
  assert.equal(W.get(w, 2).a, 'Я рядом с близкими');
  assert.equal(W.get(W.text(w, 2, '', '', ''), 2).a, '');
  for (const l of ['ru', 'kk', 'en']) {
    assert.equal(W.NAMES[l].length, 8); assert.equal(W.AFF[l].length, 9);
    for (const a of W.AFF[l].flat()) assert.ok(a && a.length <= W.MAX_A);
  }
  assert.deepEqual(W.RING.slice().sort(), [0, 1, 2, 3, 5, 6, 7, 8]);
});

test('data saved by the first version reads unchanged', () => {
  const old = { 5: { n: 'Дом', t: 'Дом у гор', ph: [ph(1)] } };
  assert.deepEqual(W.get(old, 5), { n: 'Дом', t: 'Дом у гор', a: '', ph: [ph(1)] });
});

test('wheel: 1..10, same value clears, no score is null', () => {
  const a = {}, T = W.setScore(a, 0, 7);
  assert.deepEqual(a, {}); assert.equal(W.score(T, 0), 7); assert.equal(W.score(T, 1), null);
  assert.equal(W.score(W.setScore(T, 0, 7), 0), null);
  assert.equal(W.score(W.setScore(T, 0, 11), 0), null);
  assert.deepEqual(W.setScore({}, 4, 5), {});
});

test('habit days: toggle, per month, no future or missing days', () => {
  let T = W.habitName({}, 'Бег');
  T = W.habitDay(T, '2027-02', 3, '2027-02-10');
  T = W.habitDay(T, '2027-02', 1, '2027-02-10');
  assert.deepEqual(W.habit(T, '2027-02'), { n: 'Бег', days: [1, 3] });
  assert.deepEqual(W.habit(T, '2027-03').days, []);
  assert.deepEqual(W.habit(W.habitDay(T, '2027-02', 11, '2027-02-10'), '2027-02').days, [1, 3]);
  assert.deepEqual(W.habit(W.habitDay(T, '2027-02', 29, '2027-12-31'), '2027-02').days, [1, 3]);
  assert.deepEqual(W.habit(W.habitDay(T, '2027-02', 3, '2027-02-10'), '2027-02').days, [1]);
});

test('lines: now is shared, goals are per month, an empty line cannot be done', () => {
  let T = W.setLine({}, 'now', '', 1, { t: 'Отчёт' });
  T = W.setLine(T, 'now', '', 1, { d: 1 });
  assert.deepEqual(W.lines(T, 'now')[1], { t: 'Отчёт', d: 1 });
  assert.equal(W.lines(W.setLine(T, 'now', '', 0, { d: 1 }), 'now')[0].d, 0);
  assert.equal(W.lines(W.setLine(T, 'now', '', 1, { t: '' }), 'now')[1].d, 0);
  T = W.setLine(T, 'goals', '2027-01', 0, { t: 'Цель' });
  assert.equal(W.lines(T, 'goals', '2027-01')[0].t, 'Цель');
  assert.equal(W.lines(T, 'goals', '2027-02')[0].t, '');
  assert.deepEqual(W.setLine(T, 'goals', '2027-01', 0, { t: '' }).goals, {});
  assert.deepEqual(W.setLine({}, 'goals', 'x', 0, { t: 'a' }), {});
});

test('sample photos: match the sphere name, disappear with own photos, every file exists', () => {
  const fs = require('node:fs'), path = require('node:path');
  assert.equal(W.theme({}, 0), 'money');
  assert.equal(W.theme(W.text({}, 5, 'Спорт', ''), 5), 'sport');
  assert.equal(W.theme(W.text({}, 5, 'қарым-қатынас', ''), 5), 'love');
  assert.equal(W.theme(W.text({}, 5, 'Семья', ''), 5), 'family');
  assert.equal(W.theme(W.text({}, 5, 'Моё название', ''), 5), null);
  assert.equal(W.theme(W.text({}, 4, 'Моя цель', ''), 4), 'me');
  assert.equal(W.theme(W.addPhoto({}, 0, ph(1)), 0), null);
  const dir = path.join(__dirname, '..', 'wishpics');
  for (const t of new Set([...W.ICONS, ...W.THEMES])) for (let k = 0; k < (t === 'me' ? 1 : W.MAX_PH); k++)
    assert.ok(fs.existsSync(path.join(dir, `${t}-${k}.jpg`)), `${t}-${k}`);
});
