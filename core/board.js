/* Bastion Cipher — доска целей на год (9×9): главная цель → 8 сфер → 8 действий в каждой.
 * Чистая логика без DOM. Примеры — только подсказки: в данные пользователя не попадают.
 * Блоки и клетки нумеруются 0..8 построчно; клетка 4 блока = название сферы, блок 4 = главная цель. */
(function (root) {
  'use strict';
  const YEAR = 2027, MAX = 80, C = 4;

  const EX = {
    ru: { goal: 'Мой план на 2027 год', s: [
      ['Читать ежедневно', 'Тренировки', 'Планировать заранее', 'Гулять без телефона', 'Привычки', 'Сон по режиму', 'Учиться ежедневно', 'Дневник по неделям', 'Итоги месяца'],
      ['Главный проект', 'Действия каждый день', 'Чёткие цели', 'Следить за прогрессом', 'Цели', 'Этапы', 'Фокус', 'Завершать задачи', 'Итоги месяца'],
      ['Новый навык', 'Онлайн-курс', 'Практика каждый день', 'Реальные проекты', 'Навыки', 'Применять знания', 'Обратная связь', 'Больше читать', 'Любопытство'],
      ['Листать ленту', 'Излишние раздумья', 'Отвлечения', 'Время у экрана', 'Меньше в 2027', 'Лишние обязательства', 'Прокрастинация', 'Угождать другим', 'Тратить время зря'],
      null,
      ['Больше путешествий', 'Пробовать новое', 'Живые события', 'Поездки в одиночку', 'Впечатления', 'Прогулки на природе', 'Новые хобби', 'Создавать воспоминания', 'Список желаний'],
      ['Денежные цели', 'Финансовая подушка', 'Больше дохода', 'Учёт расходов', 'Финансы', 'Копить ежемесячно', 'Разумные траты', 'Регулярно инвестировать', 'Финансовая свобода'],
      ['Время с семьёй', 'Крепкая дружба', 'Старые связи', 'Глубокие разговоры', 'Отношения', 'Благодарность', 'Быть в моменте', 'Здоровые границы', 'Время вместе'],
      ['Уверенность в себе', 'Физическая сила', 'Ясность мыслей', 'Держать обещания', 'Гордость', 'Больше учиться', 'Постоянство', 'Брать ответственность', 'Без сожалений']] },
    kk: { goal: '2027 жылға жоспарым', s: [
      ['Күнде кітап оқу', 'Жаттығу', 'Алдын ала жоспарлау', 'Телефонсыз серуен', 'Әдеттер', 'Ұйқы тәртібі', 'Күнде үйрену', 'Апталық күнделік', 'Ай қорытындысы'],
      ['Басты жоба', 'Күнделікті әрекет', 'Нақты мақсаттар', 'Прогресті бақылау', 'Мақсаттар', 'Кезеңдер', 'Фокус', 'Істі аяқтау', 'Ай қорытындысы'],
      ['Жаңа дағды', 'Онлайн курс', 'Күнде практика', 'Нақты жобалар', 'Дағдылар', 'Білімді қолдану', 'Кері байланыс', 'Көбірек оқу', 'Қызығушылық'],
      ['Лента ақтару', 'Артық ойлану', 'Алаңдау', 'Экран уақыты', '2027-де азайту', 'Артық міндеттер', 'Кейінге қалдыру', 'Өзгеге жағыну', 'Уақытты босқа өткізу'],
      null,
      ['Көбірек саяхат', 'Жаңаны байқап көру', 'Жанды іс-шаралар', 'Жалғыз сапар', 'Әсерлер', 'Табиғатта серуен', 'Жаңа хобби', 'Естелік жинау', 'Тілектер тізімі'],
      ['Ақша мақсаты', 'Қаржы қоры', 'Көбірек табыс', 'Шығын есебі', 'Қаржы', 'Ай сайын жинау', 'Ақылмен жұмсау', 'Тұрақты инвестиция', 'Қаржылық еркіндік'],
      ['Отбасымен уақыт', 'Берік достық', 'Ескі байланыс', 'Терең әңгіме', 'Қарым-қатынас', 'Алғыс айту', 'Осы сәтте болу', 'Сау шекара', 'Бірге уақыт'],
      ['Өзіне сенім', 'Дене күші', 'Ой айқындығы', 'Уәдеде тұру', 'Мақтаныш', 'Көбірек үйрену', 'Тұрақтылық', 'Жауапкершілік алу', 'Өкінбеу']] },
    en: { goal: 'My plan for 2027', s: [
      ['Read daily', 'Workouts', 'Plan ahead', 'Walk without phone', 'Habits', 'Sleep on schedule', 'Learn daily', 'Weekly journal', 'Monthly review'],
      ['Main project', 'Action every day', 'Clear goals', 'Track progress', 'Goals', 'Milestones', 'Focus', 'Finish tasks', 'Monthly review'],
      ['New skill', 'Online course', 'Daily practice', 'Real projects', 'Skills', 'Apply knowledge', 'Feedback', 'Read more', 'Curiosity'],
      ['Scrolling the feed', 'Overthinking', 'Distractions', 'Screen time', 'Less in 2027', 'Extra commitments', 'Procrastination', 'Pleasing others', 'Wasting time'],
      null,
      ['More travel', 'Try new things', 'Live events', 'Solo trips', 'Experiences', 'Walks in nature', 'New hobbies', 'Make memories', 'Wish list'],
      ['Money goals', 'Safety cushion', 'More income', 'Track expenses', 'Finance', 'Save monthly', 'Smart spending', 'Invest regularly', 'Financial freedom'],
      ['Time with family', 'Strong friendship', 'Old connections', 'Deep talks', 'Relationships', 'Gratitude', 'Be present', 'Healthy boundaries', 'Time together'],
      ['Self-confidence', 'Physical strength', 'Clear mind', 'Keep promises', 'Pride', 'Keep learning', 'Consistency', 'Take responsibility', 'No regrets']] }
  };

  /* путь: 'g' — главная цель; 'b.c' — клетка c блока b (b ≠ 4) */
  function valid(path) { return path === 'g' || (/^[0-8]\.[0-8]$/.test(path) && path[0] !== String(C)); }
  function get(board, path) { const v = valid(path) && board && board[path]; return typeof v === 'string' ? v : ''; }
  /* новая доска с изменённой клеткой; пустой текст удаляет клетку, исходный объект не меняется */
  function set(board, path, text) {
    const out = Object.assign({}, board);
    if (!valid(path)) return out;
    const v = String(text == null ? '' : text).replace(/\s*\n\s*/g, ' ').slice(0, MAX);
    if (v.trim()) out[path] = v; else delete out[path];
    return out;
  }
  function example(lang, path) {
    const x = EX[lang] || EX.ru;
    return path === 'g' ? x.goal : valid(path) ? x.s[+path[0]][+path[2]] : '';
  }
  /* сколько действий (без названия сферы) вписано: в блоке b или на всей доске */
  function filled(board, b) {
    let n = 0;
    for (let i = 0; i < 9; i++) if (i !== C && (b === undefined || b === i))
      for (let c = 0; c < 9; c++) if (c !== C && get(board, i + '.' + c).trim()) n++;
    return n;
  }

  /* ---------- трекинг: trk = {log:{'YYYY-MM-DD':[путь]}, cfg:{путь:{from, d:[дни недели 0..6], off}}} ----------
   * Отслеживаются только вписанные владельцем действия; по умолчанию каждый день, считая с дня записи (from). */
  const ACTIONS = [];
  for (let b = 0; b < 9; b++) if (b !== C) for (let c = 0; c < 9; c++) if (c !== C) ACTIONS.push(b + '.' + c);
  const utc = s => { const p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); };
  const addDays = (s, n) => { const d = utc(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const cfgOf = (trk, p) => (trk && has(trk.cfg, p) && trk.cfg[p]) || {};

  /* новым действиям ставит дату начала, у стёртых убирает настройки; без изменений возвращает тот же объект */
  function sync(board, trk, today) {
    const cfg = Object.assign({}, trk && trk.cfg); let ch = false;
    for (const p of ACTIONS) {
      if (get(board, p).trim()) { if (!cfg[p] || !cfg[p].from) { cfg[p] = Object.assign({}, cfg[p], { from: today }); ch = true; } }
      else if (has(cfg, p)) { delete cfg[p]; ch = true; }
    }
    return ch ? { log: (trk && trk.log) || {}, cfg } : trk;
  }
  function tracked(board, trk) { return ACTIONS.filter(p => get(board, p).trim() && !cfgOf(trk, p).off); }
  function due(trk, p, day) {
    const c = cfgOf(trk, p);
    return !c.off && !!c.from && day >= c.from && (!c.d || !c.d.length || c.d.includes(utc(day).getUTCDay()));
  }
  function done(trk, p, day) { return !!(trk && has(trk.log, day) && trk.log[day].includes(p)); }
  function toggle(trk, p, day) {
    const log = Object.assign({}, trk && trk.log), a = (log[day] || []).slice(), i = a.indexOf(p);
    if (i >= 0) a.splice(i, 1); else a.push(p);
    if (a.length) log[day] = a; else delete log[day];
    return { log, cfg: (trk && trk.cfg) || {} };
  }
  function config(trk, p, patch) {
    return { log: (trk && trk.log) || {}, cfg: Object.assign({}, trk && trk.cfg, { [p]: Object.assign({}, cfgOf(trk, p), patch) }) };
  }
  /* итог дня: {due, done, pct}; pct = null, если на день ничего не запланировано */
  function dayStat(trk, paths, day) {
    const d = paths.filter(p => due(trk, p, day)), n = d.filter(p => done(trk, p, day)).length;
    return { due: d.length, done: n, pct: d.length ? Math.round(n / d.length * 100) : null };
  }
  /* серия дней по расписанию; сегодняшний неотмеченный день серию не прерывает */
  function streak(trk, p, today) {
    let s = done(trk, p, today) ? today : addDays(today, -1), n = 0;
    const from = cfgOf(trk, p).from || '9';
    for (; s >= from; s = addDays(s, -1)) if (due(trk, p, s)) { if (done(trk, p, s)) n++; else break; }
    return n;
  }
  /* месяц 'YYYY-MM': пропуск = прошедший день по расписанию без отметки (сегодня ещё не пропуск) */
  function month(trk, p, ym, today) {
    const y = +ym.slice(0, 4), m = +ym.slice(5), days = new Date(Date.UTC(y, m, 0)).getUTCDate(), cells = [];
    let ok = 0, miss = 0;
    for (let i = 1; i <= days; i++) {
      const s = ym + '-' + String(i).padStart(2, '0');
      if (!due(trk, p, s)) cells.push(''); else if (s > today) cells.push('hf');
      else if (done(trk, p, s)) { ok++; cells.push('hd'); } else if (s < today) { miss++; cells.push('hx'); } else cells.push('hf');
    }
    return { done: ok, miss, due: ok + miss, pct: ok + miss ? Math.round(ok / (ok + miss) * 100) : null, cells };
  }
  /* первый день, когда можно ставить отметки */
  function firstDay(trk, paths) { return paths.map(p => cfgOf(trk, p).from).filter(Boolean).sort()[0] || null; }

  const api = { ACTIONS, addDays, cfgOf, sync, tracked, due, done, toggle, config, dayStat, streak, month, firstDay, YEAR, MAX, C, valid, get, set, example, filled, _EX: EX };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BCBoard = api;
})(typeof self !== 'undefined' ? self : this);
