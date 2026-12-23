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

  const api = { YEAR, MAX, C, valid, get, set, example, filled, _EX: EX };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BCBoard = api;
})(typeof self !== 'undefined' ? self : this);
