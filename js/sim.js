/* Product management simulator: 12 months of running a subscription habit-tracker app */
(() => {
const {esc, clamp, rng, num, money, lineChart, legend} = WH;
const KEY = 'pm-sim-v1';
const EFF = {act: ['Активация', 'п.п.'], ret: ['Retention', 'п.п.'], conv: ['Конверсия в оплату', 'п.п.'], viral: ['Приток установок', '%']};
const ITEMS = [
  {id: 'onb', n: 'Онбординг-квиз', d: 'Персональный план привычек при первом запуске.', cost: 3, eff: {act: [-4, 10]}},
  {id: 'push', n: 'Умные пуш-напоминания', d: 'Напоминания в удобное для пользователя время. Могут и раздражать.', cost: 2, eff: {ret: [-6, 5]}},
  {id: 'social', n: 'Челленджи с друзьями', d: 'Совместные цели, приглашения и рейтинги.', cost: 5, eff: {ret: [-4, 6], viral: [-2, 10]}},
  {id: 'paywall', n: 'Жёсткий пейвол', d: 'Закрыть большую часть функций за подпиской сразу после онбординга.', cost: 2, eff: {conv: [0.3, 2], ret: [-9, -1]}},
  {id: 'annual', n: 'Годовой тариф со скидкой', d: 'Годовая подписка на 40% дешевле помесячной.', cost: 2, eff: {conv: [-0.6, 1.3], ret: [-1, 2]}},
  {id: 'ai', n: 'AI-коуч', d: 'LLM-ассистент даёт советы по привычкам. Инференс стоит 120 тыс. ₽ в месяц.', cost: 6, eff: {ret: [-4, 8], conv: [-0.6, 1]}, opex: 120000},
  {id: 'redesign', n: 'Редизайн главного экрана', d: 'Новый главный экран по свежим макетам дизайнера.', cost: 4, eff: {act: [-8, 8]}},
  {id: 'health', n: 'Интеграция с Apple Health и Google Fit', d: 'Автоматический учёт шагов и сна.', cost: 4, eff: {ret: [-2.5, 5], act: [-1, 2]}},
  {id: 'ref', n: 'Реферальная программа', d: 'Месяц подписки бесплатно за приглашённого друга.', cost: 3, eff: {viral: [-4, 14]}},
  {id: 'dark', n: 'Тёмная тема', d: 'Давняя просьба пользователей. Команда тоже очень хочет.', cost: 2, eff: {ret: [-0.5, 0.8]}, morale: 6},
  {id: 'widgets', n: 'Виджеты на домашний экран', d: 'Отметить привычку, не открывая приложение.', cost: 3, eff: {ret: [-3, 5]}},
  {id: 'price', n: 'Повысить цену на 20%', d: 'Подписка 699 → 839 ₽ в месяц.', cost: 1, eff: {conv: [-2, -0.2]}, price: 1.2}
];
const TECH = [
  {id: 'debt', n: 'Рефакторинг техдолга', d: 'Техдолг −25: меньше аварий и выше скорость команды.', cost: 3, debt: -25},
  {id: 'tests', n: 'Автотесты и мониторинг', d: 'Техдолг −10 и вдвое меньше риск аварий до конца игры.', cost: 2, debt: -10, once: true},
  {id: 'rest', n: 'Разгрузочный спринт', d: 'Мораль +15: команда закрывает мелочи и отдыхает.', cost: 2, morale: 15}
];
const MKT = [0, 300000, 600000, 1000000];

/* events: each option returns explanation text */
const EVENTS = {
  competitor: {t: 'Конкурент выпустил бесплатный аналог', d: 'Крупный игрок запустил бесплатный трекер привычек с похожими функциями. В отзывах уже спрашивают, зачем платить вам.', o: [
    ['Снизить цену на 30%', s => { s.price = Math.round(s.price * 0.7); s.conv += 1.2; return 'Конверсия выросла, но каждая подписка приносит на 30% меньше. Ценовая война с более богатым конкурентом редко заканчивается хорошо.'; }],
    ['Провести интервью с ушедшими и усилить своё отличие', (s, r) => { const un = ITEMS.filter(i => !s.shipped.includes(i.id) && !s.known[i.id]); for (let k = 0; k < 2 && un.length; k++) s.known[un.splice(Math.floor(r() * un.length), 1)[0].id] = 'res'; s.ret -= 0.5; return 'Хороший ход: вы узнали, за что вас ценят. Оценки двух инициатив в бэклоге стали точнее (бесплатное исследование). Небольшой отток всё же случился.'; }],
    ['Срочно скопировать их ключевые функции', s => { s.pen += 4; s.morale -= 6; return 'Команда месяц догоняет конкурента вместо работы над своим продуктом. В следующем месяце ёмкость −4. Копирование без понимания своих пользователей редко даёт эффект.'; }]]},
  outage: {t: 'Ночью упал сервер синхронизации', d: 'Часть пользователей потеряла отметки привычек за неделю. Пишут гневные отзывы в сторах.', o: [
    ['Чинить всей командой на выходных', s => { s.morale -= 10; s.mau *= 0.99; return 'Починили быстро, потери минимальны, но команда устала. Если такое повторяется, мораль и скорость падают.'; }],
    ['Откатить, написать пользователям честное письмо, провести постмортем', s => { s.mau *= 0.98; s.trust += 4; s.debt -= 5; s.pen += 1; return 'Лучший вариант: прозрачность сохраняет доверие, а постмортем снижает вероятность повторения (техдолг −5).'; }],
    ['Промолчать и чинить в фоне', s => { s.mau *= 0.95; s.trust -= 8; return 'Пользователи узнали о проблеме из отзывов, а не от вас. Отток выше, доверие руководства упало.'; }]]},
  ceo: {t: 'CEO просит срочную фичу для инвесторов', d: 'Через месяц встреча с инвесторами. CEO хочет показать «как у конкурента» AI-функцию, неважно, нужна ли она пользователям.', o: [
    ['Сделать, что просят', s => { s.pen += 4; s.trust += 8; return 'CEO доволен, но месяц работы ушёл на демо без ценности для пользователей (ёмкость −4).'; }],
    ['Показать данные и предложить альтернативу для демо', s => { if (s.trust >= 50) { s.trust += 6; return 'У вас достаточно доверия: CEO согласился показать инвесторам рост retention и план. Так и работает стейкхолдер-менеджмент: данные + альтернатива.'; } s.trust -= 6; return 'Доверия к вам пока мало, и аргументы не сработали. Доверие копится результатами и прозрачностью.'; }],
    ['Отказать: это не в стратегии', s => { s.trust -= 14; return 'Формально вы правы, но отказ без альтернативы и данных портит отношения. Доверие −14.'; }]]},
  partner: {t: 'Фитнес-сеть предлагает партнёрство', d: 'Сеть клубов готова предложить ваше приложение своим 60 тысячам клиентов. Нужна интеграция с их системой.', o: [
    ['Взяться за полную интеграцию', s => { s.pen += 5; s.bonus += 15000; return 'Большая интеграция заняла 5 очков ёмкости, зато в следующем месяце придут 15 тысяч новых установок.'; }],
    ['Предложить пилот в одном клубе', s => { s.pen += 1; s.bonus += 2500; s.trust += 2; return 'Дешёвая проверка гипотезы: 2 500 установок и данные о том, стоит ли масштабировать.'; }],
    ['Отказаться и сфокусироваться на продукте', () => 'Фокус тоже решение. Вы ничего не потеряли, но и не получили канал роста.']]},
  burnout: {t: 'Ведущий разработчик на грани выгорания', d: 'Ваш самый сильный разработчик говорит, что устал и думает об уходе.', o: [
    ['Отправить в отпуск на две недели', s => { s.pen += 2; s.morale += 8; return 'Ёмкость следующего месяца −2, но команда видит, что о людях заботятся. Мораль +8.'; }],
    ['Попросить дотянуть до релиза', (s, r) => { s.morale -= 10; if (r() < 0.5) { s.capMod -= 2; return 'Разработчик ушёл. Ёмкость команды −2 до конца игры, мораль −10. Выгорание дешевле предотвратить.'; } return 'Разработчик остался, но мораль команды −10. Повезло.'; }],
    ['Поднять зарплату', s => { s.cash -= 300000; s.morale += 3; return 'Деньги помогают ненадолго, если причина в нагрузке. Касса −300 тыс. ₽.'; }]]},
  store: {t: 'App Store отклонил обновление', d: 'Ревью сторов считает, что кнопка отмены подписки спрятана слишком глубоко.', o: [
    ['Сразу исправить по требованиям', s => { s.pen += 2; return 'Правильно: правила платформы не обсуждаются. Ёмкость −2 на исправление.'; }],
    ['Спорить с ревью и ждать', s => { s.conv -= 0.6; s.trust -= 4; return 'Пока шёл спор, новая версия не выходила, а конверсия просела. Спорить с платформой обычно дороже, чем исправить.'; }]]},
  viral: {t: 'Блогер-миллионник рассказал о приложении', d: 'Видео набирает просмотры, в ближайшие дни придёт волна новых пользователей.', o: [
    ['Срочно усилить серверы и онбординг', s => { s.cash -= 250000; s.bonus += 20000; return 'Вы потратили 250 тыс. ₽ и приняли 20 тысяч установок без сбоев. Хорошая активация превращает хайп в пользователей.'; }],
    ['Ничего не делать', (s, r) => { s.bonus += 12000; if (r() < 0.6) { s.mau *= 0.97; s.trust -= 5; return 'Серверы не выдержали наплыва: часть новых пользователей ушла сразу, старые тоже пострадали.'; } return 'Повезло: серверы выдержали, хотя часть волны всё равно потерялась.'; }]]},
  metric: {t: 'Аналитик нашёл ошибку в метрике', d: 'Оказалось, retention считался неправильно, и реальный на 3 п.п. ниже, чем в отчётах руководству за прошлые месяцы.', o: [
    ['Честно сообщить руководству и исправить отчёты', s => { s.trust -= 3; return 'Неприятно, но доверие к вашим данным сохранено. Небольшая потеря сейчас.'; }],
    ['Промолчать, тихо поправить формулу', s => { s.later.push({m: s.m + 2, trust: -18, t: 'Финансовый директор сам нашёл расхождение в retention. Доверие −18.'}); return 'Пока никто не заметил…'; }]]}
};

const fresh = seed => {
  const r = rng(seed), truth = {};
  for (const it of ITEMS) { truth[it.id] = {}; for (const [k, [a, b]] of Object.entries(it.eff)) truth[it.id][k] = Math.round((a + r() * (b - a)) * 10) / 10; }
  const evs = Object.keys(EVENTS).sort(() => r() - 0.5).slice(0, 7), months = [2, 3, 5, 6, 8, 9, 11], sched = {};
  months.forEach((m, i) => { sched[m] = evs[i]; });
  const s = {seed, m: 1, M: 12, mau: 18000, act: 40, ret: 70, conv: 5, price: 699, cash: 10000000, debt: 40, morale: 70, trust: 55, mkt: 300000, crunch: false, viral: 0, opex: 0, pen: 0, capMod: 0, bonus: 0, tests: false,
    truth, known: {}, shipped: [], plan: [], sched, event: null, later: [], log: [], last: null, over: false, h: {}};
  s.h = {mau: [s.mau], mrr: [mrr(s)], cash: [s.cash], ret: [s.ret], act: [s.act]};
  s.mrr0 = mrr(s);
  return s;
};
const mrr = s => s.mau * s.conv / 100 * s.price;
const cap = s => Math.max(2, Math.round(12 * (0.55 + s.morale / 220) * (1 - s.debt / 180)) + s.capMod - s.pen + (s.crunch ? 3 : 0));
/* an A/B test already needs a working version, so launching after the test costs less */
const shipCost = (s, it) => s.known[it.id] === 'ab' ? Math.max(1, it.cost - 2) : it.cost;
const used = s => s.plan.reduce((a, p) => a + p.c, 0);
const burn = s => 1000000 + s.mkt + s.opex - mrr(s);
const est = (s, it) => {
  const k = s.known[it.id], t = s.truth[it.id];
  return Object.entries(it.eff).map(([e, [a, b]]) => {
    const [name, u] = EFF[e]; let lo = a, hi = b;
    if (k === 'ab') lo = hi = t[e];
    else if (k === 'res') { const w = (b - a) * 0.15; lo = Math.max(a, t[e] - w); hi = Math.min(b, t[e] + w); }
    const f = v => (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), 1);
    const cls = lo >= 0 ? 'ok' : hi <= 0 ? 'no' : '';
    return `<span class="est ${cls}">${name}: ${lo === hi ? f(lo) : f(lo) + '…' + f(hi)} ${u}</span>`;
  }).join('');
};

let S = null;
const load = () => { try { const raw = localStorage.getItem(KEY); if (raw) { const s = JSON.parse(raw); if (s && s.truth && s.h) return s; } } catch (e) {} return null; };
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

const endMonth = () => {
  const s = S, r = rng(s.seed * 131 + s.m), before = {mau: s.mau, mrr: mrr(s), cash: s.cash, ret: s.ret, act: s.act, conv: s.conv};
  const notes = [];
  for (const p of s.plan) {
    const it = ITEMS.find(i => i.id === p.id), tk = TECH.find(i => i.id === p.id);
    if (tk) { if (tk.debt) s.debt += tk.debt; if (tk.morale) s.morale += tk.morale; if (tk.id === 'tests') s.tests = true; notes.push(tk.n); continue; }
    if (p.k === 'res') { s.known[it.id] = 'res'; notes.push('Исследование: ' + it.n); continue; }
    if (p.k === 'ab') { s.known[it.id] = 'ab'; notes.push('A/B-тест: ' + it.n); continue; }
    const t = s.truth[it.id];
    s.act += t.act || 0; s.ret += t.ret || 0; s.conv += t.conv || 0; s.viral += t.viral || 0;
    if (it.opex) s.opex += it.opex; if (it.morale) s.morale += it.morale; if (it.price) s.price = Math.round(s.price * it.price);
    s.debt += it.cost * 0.9; s.shipped.push(it.id); s.morale += 1;
    notes.push('Запуск: ' + it.n);
  }
  if (s.crunch) { s.morale -= 12; notes.push('Переработки: мораль −12'); }
  s.debt += 3;
  let incident = false;
  if (r() < s.debt / 170 * (s.tests ? 0.5 : 1)) { incident = true; s.mau *= 0.96; s.trust -= 6; s.morale -= 4; }
  s.morale += (62 - s.morale) * 0.08;
  // market
  const installs = 9000 * (1 + s.viral / 100) + s.mkt / 150 * (1 - s.mkt / 4000000) + s.bonus;
  s.bonus = 0;
  s.act = clamp(s.act, 15, 75); s.ret = clamp(s.ret, 40, 90); s.conv = clamp(s.conv, 1, 12);
  const noise = 1 + (r() - 0.5) * 0.02;
  s.mau = Math.round((s.mau * s.ret / 100 + installs * s.act / 100) * noise);
  const m = mrr(s);
  s.cash += m - 1000000 - s.mkt - s.opex;
  const g = (m - before.mrr) / before.mrr;
  s.trust += g > 0.02 ? 4 : g < -0.02 ? -4 : 0;
  for (const l of s.later.filter(x => x.m === s.m)) { s.trust += l.trust; notes.push(l.t); }
  s.later = s.later.filter(x => x.m !== s.m);
  s.debt = clamp(s.debt, 0, 100); s.morale = clamp(s.morale, 0, 100); s.trust = clamp(s.trust, 0, 100);
  s.log.push({m: s.m, plan: s.plan.map(p => p.id + ':' + p.k), notes, incident});
  s.last = {before, incident, notes};
  s.h.mau.push(s.mau); s.h.mrr.push(m); s.h.cash.push(s.cash); s.h.ret.push(s.ret); s.h.act.push(s.act);
  s.plan = []; s.pen = 0; s.crunch = false;
  if (s.cash < 0) { s.over = 'cash'; }
  else if (s.trust <= 0) { s.over = 'trust'; }
  else if (s.m >= s.M) { s.over = 'done'; }
  else { s.m++; const ev = s.sched[s.m]; if (ev) s.event = {id: ev}; }
  if (s.over) finish();
  persist();
};
const score = s => {
  const ratio = mrr(s) / s.mrr0;
  const parts = [
    ['Рост MRR', clamp(Math.round((ratio - 0.8) / 0.9 * 50), 0, 50), 50, `×${num(ratio, 2)} к старту`],
    ['Retention', clamp(Math.round((s.ret - 65) / 15 * 20), 0, 20), 20, num(s.ret, 1) + '%'],
    ['Финансы', s.cash > 0 ? clamp(Math.round(s.cash / 6000000 * 10), 0, 10) : 0, 10, money(s.cash) + ' ₽ в кассе'],
    ['Команда', clamp(Math.round((s.morale - 30) / 50 * 10 - s.debt / 25), 0, 10), 10, `мораль ${Math.round(s.morale)}, техдолг ${Math.round(s.debt)}`],
    ['Доверие', clamp(Math.round(s.trust / 10), 0, 10), 10, Math.round(s.trust) + ' из 100']
  ];
  if (s.over !== 'done') parts[0][1] = Math.min(parts[0][1], 10);
  return parts;
};
const finish = () => {
  const total = score(S).reduce((a, p) => a + p[1], 0);
  if (window.PM) { const st = PM.S(); st.sim = st.sim || {}; st.sim.runs = (st.sim.runs || 0) + 1; st.sim.best = Math.max(st.sim.best || 0, total); st.sim.last = total; PM.save(); }
  S.total = total;
};

/* ---------- render ---------- */
const delta = (a, b, f, good = 1) => { const d = b - a; if (Math.abs(d) < 1e-9) return ''; const up = d > 0; return ` <small style="color:var(${up === (good > 0) ? '--ok' : '--bad'})">${up ? '▲' : '▼'} ${f(Math.abs(d))}</small>`; };
const kpis = s => {
  const l = s.last ? s.last.before : null, m = mrr(s), b = burn(s), runway = b > 0 ? Math.floor(s.cash / b) : Infinity;
  const k = (v, lbl, extra = '', warn) => `<div class="kpi ${warn ? 'warn' : ''}"><b>${v}</b><span>${lbl}${extra}</span></div>`;
  return `<div class="kpis simk">
${k(money(s.mau), 'MAU', l ? delta(l.mau, s.mau, money) : '')}
${k(num(s.act, 1) + '%', 'активация', l ? delta(l.act, s.act, v => num(v, 1)) : '')}
${k(num(s.ret, 1) + '%', 'retention месяца', l ? delta(l.ret, s.ret, v => num(v, 1)) : '')}
${k(num(s.conv, 1) + '%', 'конверсия в оплату', l ? delta(l.conv, s.conv, v => num(v, 1)) : '')}
${k(money(m / 1000) + 'k', 'MRR, ₽', l ? delta(l.mrr, m, v => money(v / 1000) + 'k') : '')}
${k(runway === Infinity ? '∞' : runway + ' мес.', 'runway' + (b > 0 ? `, сжигаем ${money(b / 1000)}k/мес` : ', прибыльны'), '', runway < 6)}
${k(Math.round(s.debt), 'техдолг', '', s.debt > 60)}
${k(Math.round(s.morale), 'мораль команды', '', s.morale < 40)}
${k(Math.round(s.trust), 'доверие CEO', '', s.trust < 25)}
</div>`;
};
const card = (s, it, tech) => {
  const inPlan = k => s.plan.some(p => p.id === it.id && p.k === k), free = cap(s) - used(s);
  const shipped = s.shipped.includes(it.id), done = tech && it.once && s.tests;
  const btn = (k, c, lbl) => { const on = inPlan(k); return `<button class="btn sm ${on ? 'acc' : 'ghost'}" data-sim="plan" data-id="${it.id}" data-k="${k}" data-c="${c}" ${!on && (c > free || (s.plan.some(p => p.id === it.id))) || s.event ? 'disabled' : ''}>${on ? '✓ ' : ''}${lbl} · ${c}</button>`; };
  const k = s.known[it.id];
  return `<div class="simcard ${s.plan.some(p => p.id === it.id) ? 'in' : ''}">
<div class="meta"><span class="pill">${it.cost} ${it.cost === 1 ? 'очко' : it.cost < 5 ? 'очка' : 'очков'}</span>${k === 'ab' ? '<span class="pill ok">A/B-тест проведён</span>' : k === 'res' ? '<span class="pill">исследовано</span>' : ''}</div>
<b>${esc(it.n)}</b><p class="muted">${esc(it.d)}</p>
${tech ? '' : `<div>${est(s, it)}</div>`}
<div class="row" style="margin:4px 0 0">${tech ? (done ? '<span class="muted">Уже сделано</span>' : btn('ship', it.cost, 'В спринт')) : `${btn('ship', shipCost(s, it), 'Запустить')}${k !== 'ab' && k !== 'res' ? btn('res', 1, 'Исследовать') : ''}${k !== 'ab' ? btn('ab', 2, 'A/B-тест') : ''}`}</div></div>`;
};
const charts = s => {
  const xl = i => i ? 'М' + i : 'старт';
  return `<div class="two" style="margin-top:8px"><div><b>MRR, тыс. ₽</b>${lineChart({w: 420, h: 180, series: [{v: s.h.mrr.map(v => v / 1000), c: 'var(--acc)', dots: 1}], n: 13, xl, fmt: v => money(v)})}</div>
<div><b>Пользователи (MAU)</b>${lineChart({w: 420, h: 180, series: [{v: s.h.mau, c: 'var(--ink)', dots: 1}], n: 13, xl, fmt: v => money(v)})}</div></div>`;
};
const review = s => {
  const parts = score(s), total = parts.reduce((a, p) => a + p[1], 0);
  const grade = total >= 80 ? 'Сильный продакт: рост без выжигания команды и денег.' : total >= 60 ? 'Хороший результат. Посмотрите разбор, чтобы найти резервы.' : total >= 40 ? 'Есть над чем поработать: продукт выжил, но рост слабый.' : 'Тяжёлый год. Разбор ниже поможет понять, что пошло не так.';
  const title = s.over === 'cash' ? 'Деньги закончились' : s.over === 'trust' ? 'CEO потерял доверие и сменил продакта' : 'Год позади';
  const shippedRows = s.shipped.map(id => { const it = ITEMS.find(i => i.id === id), t = s.truth[id], v = s.known[id];
    const eff = Object.entries(t).map(([e, x]) => `${EFF[e][0]} ${x > 0 ? '+' : ''}${num(x, 1)} ${EFF[e][1]}`).join(', ');
    const bad = Object.entries(t).some(([e, x]) => x < 0 && e !== 'conv') || (t.conv < 0);
    return `<tr><td>${esc(it.n)}</td><td>${eff}</td><td>${v === 'ab' ? 'A/B-тест' : v === 'res' ? 'исследование' : '<span style="color:var(--bad)">без проверки</span>'}</td><td>${bad ? '<span style="color:var(--bad)">есть вред</span>' : '<span style="color:var(--ok)">польза</span>'}</td></tr>`; }).join('');
  const blind = s.shipped.filter(id => !s.known[id] && Object.values(s.truth[id]).some(x => x < 0)).length;
  const tips = [];
  if (blind) tips.push(`${blind} ${blind === 1 ? 'инициатива навредила' : 'инициативы навредили'} метрикам, и вы запускали их без проверки. Для рискованных изменений (пейвол, пуши, редизайн) A/B-тест окупается.`);
  if (s.debt > 60) tips.push('Техдолг вырос выше 60: аварии и падение скорости съели часть ёмкости. Закладывайте 15–20% ёмкости на техдолг.');
  if (s.morale < 45) tips.push('Мораль команды низкая. Переработки дают +3 очка сейчас, но потом стоят дороже.');
  if (s.trust < 30) tips.push('Доверие CEO низкое. Показывайте данные, предлагайте альтернативы и сообщайте о проблемах первыми.');
  if (s.ret < 70) tips.push('Retention ниже стартового. Без удержания маркетинг наливает воду в дырявое ведро.');
  const unvalidatedUnused = ITEMS.filter(i => !s.shipped.includes(i.id) && Object.values(s.truth[i.id]).every(x => x >= 0) && Object.values(s.truth[i.id]).reduce((a, b) => a + b, 0) > 3);
  if (unvalidatedUnused.length) tips.push('Упущенные возможности: ' + unvalidatedUnused.map(i => '«' + i.n + '»').join(', ') + ' на самом деле давали хороший эффект.');
  if (!tips.length) tips.push('Отличная работа: вы проверяли гипотезы, держали в порядке команду и техдолг.');
  const best = window.PM ? (PM.S().sim || {}).best : null;
  return `<div class="takeaway"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div class="score">${total}</div><div><h3 style="margin:0">${title}</h3><p style="margin:.3em 0 0">${grade}${best != null ? ` Лучший результат: ${best}.` : ''}</p></div></div></div>
<div class="stats" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${parts.map(p => `<div class="stat"><b>${p[1]}/${p[2]}</b><span>${p[0]}: ${p[3]}</span></div>`).join('')}</div>
${charts(s)}
<h3 style="margin-top:28px">Разбор</h3><ul>${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
${shippedRows ? `<h4>Что вы запустили и каким был настоящий эффект</h4><div class="scroll"><table class="res stack"><thead><tr><th>Инициатива</th><th>Настоящий эффект</th><th>Проверка</th><th>Итог</th></tr></thead><tbody>${shippedRows}</tbody></table></div>` : ''}
<div class="nav2"><button class="btn acc" data-sim="new">Сыграть ещё раз</button><a class="btn ghost" href="#l-an-3">Повторить урок про A/B-тесты</a></div>`;
};
const view = () => {
  const s = S;
  if (s.over) return `<img class="banner" src="img/sim.webp" alt="" width="800" height="448"><h1>Продакт-симулятор</h1>${review(s)}`;
  const ev = s.event && EVENTS[s.event.id];
  const free = cap(s) - used(s);
  const shippedList = s.shipped.map(id => ITEMS.find(i => i.id === id).n);
  return `<img class="banner" src="img/sim.webp" alt="" width="800" height="448">
<h1>Продакт-симулятор</h1>
<p class="muted" style="max-width:760px">Вы PM приложения-трекера привычек «Ритм» по подписке за 699 ₽ в месяц. Впереди 12 месяцев. Цель: вырастить выручку (MRR), не потеряв деньги, команду и доверие CEO. Каждый месяц распределяйте ёмкость команды по инициативам. Настоящий эффект фич заранее неизвестен: в карточках указан разброс оценок команды.</p>
<div class="simhead"><span class="big" style="font-size:56px">${s.m}<small style="font-size:24px">/12</small></span><span class="muted">месяц</span></div>
${kpis(s)}
${s.last && !ev ? `<div class="tip"><b>Итоги прошлого месяца.</b> ${s.last.notes.length ? esc(s.last.notes.join('; ')) + '.' : 'Команда ничего не запускала.'}${s.last.incident ? ' <b style="color:var(--bad)">Случилась авария</b>: из-за техдолга упал прод, часть пользователей ушла.' : ''} Обратите внимание: по метрикам сложно понять, какая именно фича сработала, это и есть проблема атрибуции.</div>` : ''}
${ev ? `<div class="qcard simev"><div class="muted" style="font-size:14px">Событие месяца</div><div class="q">${esc(ev.t)}</div><p style="margin-top:0">${esc(ev.d)}</p><div class="opts">${ev.o.map((o, i) => `<button class="opt" data-sim="ev" data-i="${i}">${esc(o[0])}</button>`).join('')}</div></div>` : ''}
${s.evRes ? `<div class="why" style="margin:12px 0;max-width:760px">${esc(s.evRes)}</div>` : ''}
<div class="sec" style="margin-top:28px"><h2 style="font-size:32px">План на месяц</h2><span class="muted">Свободно <b style="color:var(--ink);font-size:20px">${free}</b> из ${cap(s)} очков ёмкости</span></div>
${bar2(used(s), cap(s))}
<div class="row simopts"><label class="ck"><input type="checkbox" data-sim="crunch" ${s.crunch ? 'checked' : ''} ${ev ? 'disabled' : ''}> Переработки: +3 очка, но мораль −12</label>
<span class="muted">Маркетинг в месяц:</span><span class="chips">${MKT.map(v => `<button class="chip ${s.mkt === v ? 'on' : ''}" data-sim="mkt" data-v="${v}" ${ev ? 'disabled' : ''}>${v ? money(v / 1000) + 'k ₽' : '0'}</button>`).join('')}</span></div>
<p class="note">«Исследовать» (1 очко) сужает разброс оценки. «A/B-тест» (2 очка) показывает точный эффект. Запустить фичу можно в следующем месяце, и это на 2 очка дешевле: рабочая версия уже есть. Многие идеи вредят метрикам, поэтому запуск без проверки рискован. Каждая запущенная фича добавляет техдолг. Ёмкость зависит от морали и техдолга.</p>
<h3 style="margin-top:18px">Продуктовый бэклог</h3>
<div class="simgrid">${ITEMS.filter(i => !s.shipped.includes(i.id)).map(i => card(s, i)).join('')}</div>
<h3 style="margin-top:24px">Техника и команда</h3>
<div class="simgrid">${TECH.map(i => card(s, i, true)).join('')}</div>
<div class="nav2" style="position:sticky;bottom:var(--tabh,0px);background:var(--bg);padding:12px 0;border-top:1px solid var(--line)"><button class="btn ghost sm" data-sim="restart">Начать заново</button><button class="btn acc" data-sim="end" ${ev ? 'disabled' : ''}>${ev ? 'Сначала решите событие' : `Завершить месяц ${s.m} →`}</button></div>
${shippedList.length ? `<p class="note">Уже запущено: ${esc(shippedList.join(', '))}</p>` : ''}
${s.m > 1 ? charts(s) : ''}
<div id="simconf"></div>`;
};
const bar2 = (a, b) => `<div class="prog" style="height:12px;margin:4px 0 10px"><i style="width:${Math.min(100, Math.round(a / b * 100))}%"></i></div>`;

W.sim = el => {
  S = S || load() || fresh(Date.now() % 100000);
  const render = (keep) => { const y = window.scrollY; el.innerHTML = view(); if (keep) window.scrollTo(0, y); };
  el.classList.remove('wg');
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-sim]'); if (!b || b.disabled) return;
    const a = b.dataset.sim, s = S;
    if (a === 'plan') {
      const i = s.plan.findIndex(p => p.id === b.dataset.id && p.k === b.dataset.k);
      if (i >= 0) s.plan.splice(i, 1); else s.plan.push({id: b.dataset.id, k: b.dataset.k, c: +b.dataset.c});
      persist(); render(true);
    }
    else if (a === 'mkt') { s.mkt = +b.dataset.v; persist(); render(true); }
    else if (a === 'ev') { const ev = EVENTS[s.event.id], r = rng(s.seed * 7 + s.m); s.evRes = ev.t + ': ' + ev.o[+b.dataset.i][1](s, r); s.log.push({m: s.m, ev: s.event.id, pick: +b.dataset.i}); s.event = null;
      s.debt = clamp(s.debt, 0, 100); s.morale = clamp(s.morale, 0, 100); s.trust = clamp(s.trust, 0, 100);
      while (used(s) > cap(s) && s.plan.length) s.plan.pop();
      if (s.trust <= 0) { s.over = 'trust'; finish(); }
      persist(); render(true); }
    else if (a === 'end') { s.evRes = null; endMonth(); render(); window.scrollTo(0, 0); }
    else if (a === 'restart') { el.querySelector('#simconf').innerHTML = '<div class="tip">Начать новую игру? Текущий прогресс симуляции пропадёт. <button class="btn acc sm" data-sim="new">Да, заново</button> <button class="btn ghost sm" data-sim="cancel">Отмена</button></div>'; el.querySelector('#simconf').scrollIntoView({block: 'center'}); }
    else if (a === 'cancel') render(true);
    else if (a === 'new') { S = fresh(Date.now() % 100000); persist(); render(); window.scrollTo(0, 0); }
  });
  el.addEventListener('change', e => { if (e.target.dataset.sim === 'crunch') { S.crunch = e.target.checked; if (!S.crunch) while (used(S) > cap(S) && S.plan.length) S.plan.pop(); persist(); render(true); } });
  if (S.event == null && S.m === 1 && S.sched[1]) S.event = {id: S.sched[1]};
  render();
};
/* for tests */
window.SIMDBG = {cap, used, shipCost, get: () => S, set: s => { S = s; }, fresh, endMonth, ITEMS, EVENTS};
})();
