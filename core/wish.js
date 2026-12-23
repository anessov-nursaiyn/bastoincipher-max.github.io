/* Bastion Cipher — карта желаний: 9 клеток (8 сфер + «Я» в центре), в каждой название, желание и до 4 фото.
 * Чистая логика без DOM. Данные: {номер клетки 0..8: {n?, t?, ph?:[{id,url}]}}. Примеры в данные не попадают. */
(function (root) {
  'use strict';
  const C = 4, MAX_PH = 4, MAX_N = 40, MAX_T = 140;
  const ICONS = ['money', 'work', 'family', 'health', 'me', 'home', 'study', 'trip', 'soul'];
  const EX = {
    ru: [['Финансы', 'Капитал, который работает на меня'], ['Дело', 'Своя сильная компания'], ['Семья', 'Больше времени с родными'], ['Здоровье', 'Сильное тело и энергия'], ['Я в 2027', 'Моё лучшее фото и главная мечта'], ['Дом', 'Дом моей мечты'], ['Знания', 'Свободный английский'], ['Путешествия', 'Новые страны'], ['Духовность', 'Хадж или умра']],
    kk: [['Қаржы', 'Маған жұмыс істейтін капитал'], ['Іс', 'Өзімнің мықты компаниям'], ['Отбасы', 'Жақындарыммен көбірек уақыт'], ['Денсаулық', 'Мықты дене, көп қуат'], ['Мен 2027 жылы', 'Ең жақсы суретім және басты арманым'], ['Үй', 'Арманымдағы үй'], ['Білім', 'Еркін ағылшын тілі'], ['Саяхат', 'Жаңа елдер'], ['Руханият', 'Қажылық немесе умра']],
    en: [['Finance', 'Capital that works for me'], ['Business', 'A strong company of my own'], ['Family', 'More time with loved ones'], ['Health', 'Strong body and energy'], ['Me in 2027', 'My best photo and main dream'], ['Home', 'My dream home'], ['Knowledge', 'Fluent English'], ['Travel', 'New countries'], ['Faith', 'Hajj or Umrah']]
  };
  const valid = i => Number.isInteger(i) && i >= 0 && i < 9;
  const line = (v, max) => String(v == null ? '' : v).replace(/\s*\n\s*/g, ' ').trim().slice(0, max);

  function get(w, i) {
    const c = (valid(i) && w && w[i]) || {};
    return { n: c.n || '', t: c.t || '', ph: Array.isArray(c.ph) ? c.ph : [] };
  }
  function example(lang, i) { const x = (EX[lang] || EX.ru)[i]; return { n: x[0], t: x[1] }; }
  function put(w, i, cell) {
    const out = Object.assign({}, w), c = {};
    if (!valid(i)) return out;
    if (cell.n) c.n = cell.n; if (cell.t) c.t = cell.t; if (cell.ph.length) c.ph = cell.ph;
    if (Object.keys(c).length) out[i] = c; else delete out[i];
    return out;
  }
  function text(w, i, n, t) { return put(w, i, Object.assign(get(w, i), { n: line(n, MAX_N), t: line(t, MAX_T) })); }
  function addPhoto(w, i, p) {
    const c = get(w, i);
    if (!p || !/^https:\/\//.test(p.url || '') || c.ph.length >= MAX_PH) return Object.assign({}, w);
    return put(w, i, Object.assign(c, { ph: c.ph.concat([{ id: p.id, url: p.url }]) }));
  }
  function dropPhoto(w, i, id) { const c = get(w, i); return put(w, i, Object.assign(c, { ph: c.ph.filter(p => p.id !== id) })); }
  /* клетка заполнена, если есть фото или своё желание (одно название не считается) */
  function filled(w) { let k = 0; for (let i = 0; i < 9; i++) { const c = get(w, i); if (c.ph.length || c.t) k++; } return k; }

  const api = { C, MAX_PH, MAX_N, MAX_T, ICONS, get, example, text, addPhoto, dropPhoto, filled, _EX: EX };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BCWish = api;
})(typeof self !== 'undefined' ? self : this);
