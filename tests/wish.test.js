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
