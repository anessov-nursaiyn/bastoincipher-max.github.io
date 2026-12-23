/* Bastion Cipher — карта желаний: «Моя мечта» в центре и 8 сфер вокруг: название, желание, аффирмация и до 4 фото.
 * Чистая логика без DOM. Данные: {номер клетки 0..8: {n?, t?, a?, ph?:[{id,url}]}}, 4 = центр. Примеры в данные не попадают.
 * Инструменты под картой (meta-ключ wtool): {wh:{сфера: 1..10}, hab:{n, m:{'ГГГГ-ММ':[дни]}}, now:[{t,d}], goals:{'ГГГГ-ММ':[{t,d}]}}. */
(function (root) {
  'use strict';
  const C = 4, MAX_PH = 4, MAX_N = 40, MAX_T = 140, MAX_A = 90, LINES = 5, MAX_L = 80;
  const RING = [3, 7, 6, 8, 1, 0, 5, 2]; /* сферы по часовой стрелке от верхнего луча */
  const ICONS = ['money', 'work', 'family', 'health', 'me', 'home', 'study', 'trip', 'soul'];
  const EX = {
    ru: [['Финансы', 'Капитал, который работает на меня'], ['Дело', 'Своя сильная компания'], ['Семья', 'Больше времени с родными'], ['Здоровье', 'Сильное тело и энергия'], ['Моя мечта', 'Моё лучшее фото и главная мечта'], ['Дом', 'Дом моей мечты'], ['Знания', 'Свободный английский'], ['Путешествия', 'Новые страны'], ['Духовность', 'Хадж или умра']],
    kk: [['Қаржы', 'Маған жұмыс істейтін капитал'], ['Іс', 'Өзімнің мықты компаниям'], ['Отбасы', 'Жақындарыммен көбірек уақыт'], ['Денсаулық', 'Мықты дене, көп қуат'], ['Менің арманым', 'Ең жақсы суретім және басты арманым'], ['Үй', 'Арманымдағы үй'], ['Білім', 'Еркін ағылшын тілі'], ['Саяхат', 'Жаңа елдер'], ['Руханият', 'Қажылық немесе умра']],
    en: [['Finance', 'Capital that works for me'], ['Business', 'A strong company of my own'], ['Family', 'More time with loved ones'], ['Health', 'Strong body and energy'], ['My dream', 'My best photo and main dream'], ['Home', 'My dream home'], ['Knowledge', 'Fluent English'], ['Travel', 'New countries'], ['Faith', 'Hajj or Umrah']]
  };
  /* готовые названия сфер и аффирмации: подсказки, в данные попадают только после выбора */
  const NAMES = {
    ru: ['Семья', 'Здоровье', 'Путешествия', 'Хобби', 'Отношения', 'Карьера', 'Подарки', 'Спорт'],
    kk: ['Отбасы', 'Денсаулық', 'Саяхат', 'Хобби', 'Қарым-қатынас', 'Мансап', 'Сыйлықтар', 'Спорт'],
    en: ['Family', 'Health', 'Travel', 'Hobbies', 'Relationships', 'Career', 'Gifts', 'Sport']
  };
  const AFF = {
    ru: [['Мой капитал растёт с каждым месяцем', 'Я спокойно управляю деньгами', 'Я трачу меньше, чем зарабатываю'], ['Моё дело растёт и приносит пользу', 'Я довожу важное до конца', 'Рядом со мной сильная команда'], ['Моя семья здорова и счастлива', 'Дома меня ждут и любят', 'Я нахожу время для близких каждый день'], ['Моё тело сильное и полно энергии', 'Я высыпаюсь и хорошо себя чувствую', 'Каждый день я забочусь о здоровье'], ['Я шаг за шагом иду к своей мечте', 'Я достоин того, о чём мечтаю', 'Этот год станет моим лучшим годом'], ['Я живу в доме своей мечты', 'В моём доме тепло и спокойно', 'Мой дом полон света'], ['Я учусь каждый день', 'Мне легко даётся новое', 'Мои знания открывают двери'], ['Мир открыт для меня', 'Я легко отправляюсь в новые места', 'Каждая поездка делает меня богаче'], ['Я благодарен за каждый день', 'В моей душе покой', 'Я живу по своим ценностям']],
    kk: [['Капиталым ай сайын өсіп келеді', 'Мен ақшаны сабырмен басқарамын', 'Мен тапқанымнан аз жұмсаймын'], ['Ісім өсіп, пайда әкеледі', 'Мен маңызды істі соңына дейін жеткіземін', 'Қасымда мықты команда бар'], ['Отбасым аман әрі бақытты', 'Үйде мені күтеді, жақсы көреді', 'Мен күнде жақындарыма уақыт табамын'], ['Денем мықты, қуатым мол', 'Мен ұйқымды қандырып, жақсы жүремін', 'Мен күн сайын денсаулығымды күтемін'], ['Мен арманыма қадам сайын жақындаймын', 'Мен арманыма лайықпын', 'Бұл жыл ең жақсы жылым болады'], ['Мен арманымдағы үйде тұрамын', 'Үйім жылы әрі тыныш', 'Үйім жарыққа толы'], ['Мен күн сайын үйренемін', 'Маған жаңа нәрсе оңай беріледі', 'Білімім жаңа есіктер ашады'], ['Әлем маған ашық', 'Мен жаңа жерлерге оңай шығамын', 'Әр сапар мені байыта түседі'], ['Мен әр күнге шүкір етемін', 'Жаным тыныш', 'Мен өз құндылықтарыммен өмір сүремін']],
    en: [['My capital grows every month', 'I manage money calmly', 'I spend less than I earn'], ['My business grows and helps people', 'I finish what matters', 'I have a strong team'], ['My family is healthy and happy', 'I am loved at home', 'I make time for family every day'], ['My body is strong and full of energy', 'I sleep well and feel good', 'I care for my health every day'], ['Step by step I reach my dream', 'I deserve what I dream of', 'This will be my best year'], ['I live in my dream home', 'My home is warm and calm', 'My home is full of light'], ['I learn every day', 'New things come easily to me', 'My knowledge opens doors'], ['The world is open to me', 'I travel to new places with ease', 'Every trip makes me richer'], ['I am grateful for every day', 'My soul is at peace', 'I live by my values']]
  };
  const valid = i => Number.isInteger(i) && i >= 0 && i < 9;
  const line = (v, max) => String(v == null ? '' : v).replace(/\s*\n\s*/g, ' ').trim().slice(0, max);

  function get(w, i) {
    const c = (valid(i) && w && w[i]) || {};
    return { n: c.n || '', t: c.t || '', a: c.a || '', ph: Array.isArray(c.ph) ? c.ph : [] };
  }
  function example(lang, i) { const x = (EX[lang] || EX.ru)[i]; return { n: x[0], t: x[1] }; }
  /* тема фото-примеров (wishpics/<тема>-<0..3>.jpg, у центра одно). Нет своих фото и название известно = тема, иначе null */
  const THEMES = ['family', 'health', 'trip', 'hobby', 'love', 'work', 'gift', 'sport'];
  function theme(w, i) {
    const c = get(w, i);
    if (!valid(i) || c.ph.length) return null;
    if (!c.n || i === C) return ICONS[i];
    const n = c.n.toLowerCase();
    for (const l of Object.keys(NAMES)) {
      const k = NAMES[l].findIndex(x => x.toLowerCase() === n); if (k >= 0) return THEMES[k];
      const e = EX[l].findIndex(x => x[0].toLowerCase() === n); if (e >= 0) return ICONS[e];
    }
    return null;
  }
  function put(w, i, cell) {
    const out = Object.assign({}, w), c = {};
    if (!valid(i)) return out;
    if (cell.n) c.n = cell.n; if (cell.t) c.t = cell.t; if (cell.a) c.a = cell.a; if (cell.ph.length) c.ph = cell.ph;
    if (Object.keys(c).length) out[i] = c; else delete out[i];
    return out;
  }
  function text(w, i, n, t, a) { const c = get(w, i); return put(w, i, Object.assign(c, { n: line(n, MAX_N), t: line(t, MAX_T), a: a === undefined ? c.a : line(a, MAX_A) })); }
  function addPhoto(w, i, p) {
    const c = get(w, i);
    if (!p || !/^https:\/\//.test(p.url || '') || c.ph.length >= MAX_PH) return Object.assign({}, w);
    return put(w, i, Object.assign(c, { ph: c.ph.concat([{ id: p.id, url: p.url }]) }));
  }
  function dropPhoto(w, i, id) { const c = get(w, i); return put(w, i, Object.assign(c, { ph: c.ph.filter(p => p.id !== id) })); }
  /* клетка заполнена, если есть фото или своё желание (одно название не считается) */
  function filled(w) { let k = 0; for (let i = 0; i < 9; i++) { const c = get(w, i); if (c.ph.length || c.t) k++; } return k; }

  /* --- инструменты --- */
  const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
  const copy = x => Object.assign({}, x);
  const daysIn = ym => { const p = ym.split('-').map(Number); return new Date(p[0], p[1], 0).getDate(); };
  /* колесо: повторное нажатие на ту же оценку убирает её; нет оценки = null, не 0 */
  function score(T, i) { const v = T && T.wh && T.wh[i]; return Number.isInteger(v) && v >= 1 && v <= 10 ? v : null; }
  function setScore(T, i, v) {
    if (!valid(i) || i === C) return copy(T);
    const wh = copy(T && T.wh);
    if (!Number.isInteger(v) || v < 1 || v > 10 || wh[i] === v) delete wh[i]; else wh[i] = v;
    return Object.assign(copy(T), { wh });
  }
  function habit(T, ym) { const h = (T && T.hab) || {}, d = h.m && h.m[ym]; return { n: h.n || '', days: Array.isArray(d) ? d : [] }; }
  function habitName(T, n) { return Object.assign(copy(T), { hab: Object.assign(copy(T && T.hab), { n: line(n, MAX_L) }) }); }
  /* будущие дни отметить нельзя */
  function habitDay(T, ym, d, today) {
    if (!YM.test(ym) || !Number.isInteger(d) || d < 1 || d > daysIn(ym) || ym + '-' + String(d).padStart(2, '0') > today) return copy(T);
    const h = copy(T && T.hab), m = copy(h.m), cur = habit(T, ym).days, next = cur.includes(d) ? cur.filter(x => x !== d) : cur.concat(d).sort((a, b) => a - b);
    if (next.length) m[ym] = next; else delete m[ym];
    return Object.assign(copy(T), { hab: Object.assign(h, { m }) });
  }
  const norm = a => Array.from({ length: LINES }, (_, k) => { const x = (Array.isArray(a) && a[k]) || {}; return { t: x.t || '', d: x.t && x.d ? 1 : 0 }; });
  /* list: 'now' (Важно сейчас) или 'goals' (по месяцам) */
  function lines(T, list, ym) { return norm(list === 'now' ? T && T.now : T && T.goals && T.goals[ym]); }
  function setLine(T, list, ym, k, ch) {
    if (!(k >= 0 && k < LINES) || (list !== 'now' && !(list === 'goals' && YM.test(ym)))) return copy(T);
    const L = lines(T, list, ym), x = L[k];
    if ('t' in ch) { const t = line(ch.t, MAX_L); if (t !== x.t) L[k] = { t, d: t ? x.d : 0 }; }
    if ('d' in ch) L[k] = { t: L[k].t, d: L[k].t && ch.d ? 1 : 0 };
    if (list === 'now') return Object.assign(copy(T), { now: L });
    const g = copy(T && T.goals); if (L.some(y => y.t)) g[ym] = L; else delete g[ym];
    return Object.assign(copy(T), { goals: g });
  }

  const api = { theme, THEMES, MAX_A, LINES, MAX_L, RING, NAMES, AFF, daysIn, score, setScore, habit, habitName, habitDay, lines, setLine, C, MAX_PH, MAX_N, MAX_T, ICONS, get, example, text, addPhoto, dropPhoto, filled, _EX: EX };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BCWish = api;
})(typeof self !== 'undefined' ? self : this);
