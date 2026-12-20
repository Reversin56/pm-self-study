/* Big data cases («Большие кейсы»): a vague problem, its own SQLite database, staged questions and a memo.
   Each case: {id, t, role, lvl, time, sum, brief, schema, ddl, build() -> {table: rows}, facts(data) -> numbers for texts, stages[]}.
   Stage kinds: read (info), pick (choose what to check first), sql (answer with a query; checked against sol), decide (one option), memo (written answer, AI review).
   sql stage: {k:'sql', t, q, hint, sol, ans:'num'|'text', tol (relative, default .02), unit, after (insight shown once solved)}. */
window.D = window.D || {modules: []};
(() => {
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (r, arr, w) => { const x = r(); let a = 0; for (let i = 0; i < arr.length; i++) { a += w[i]; if (x < a) return arr[i]; } return arr[arr.length - 1]; };
const dayFrom = (y, m, d) => n => new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
const logn = (r, med, s) => { let u = 0; while (!u) u = r(); return med * Math.exp(s * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r())); };
const round10 = x => Math.round(x / 10) * 10;

D.lab = [
/* =================================================================== 1 */
{id: 'drop', t: 'Выручка доставки упала', role: 'PM приложения доставки еды', lvl: 'Базовый', time: '60–90 минут', img: 'img/l/an-4.webp',
sum: 'Выручка за неделю просела, директор ждёт ответа к вечеру. Найдите причину в данных, оцените ущерб и предложите план.',
schema: [
  ['users', 'Пользователи', [['user_id', 'id'], ['signup_date', 'дата регистрации'], ['city', 'Москва, Казань, Екатеринбург'], ['platform', 'ios, android, web']]],
  ['sessions', 'Сессии: до какого шага воронки дошёл пользователь', [['session_id', 'id'], ['user_id', 'id пользователя'], ['dt', 'дата, YYYY-MM-DD'], ['platform', 'ios, android, web'], ['app_version', 'версия приложения: 8.4 (iOS), 5.1 или 5.2 (Android), web'], ['step', 'дальний шаг: menu, cart, checkout, paid']]],
  ['orders', 'Оплаченные заказы', [['order_id', 'id'], ['user_id', 'id пользователя'], ['dt', 'дата'], ['platform', 'платформа'], ['amount', 'сумма, ₽']]]
],
ddl: 'CREATE TABLE users(user_id INTEGER PRIMARY KEY, signup_date TEXT, city TEXT, platform TEXT); CREATE TABLE sessions(session_id INTEGER PRIMARY KEY, user_id INTEGER, dt TEXT, platform TEXT, app_version TEXT, step TEXT); CREATE TABLE orders(order_id INTEGER PRIMARY KEY, user_id INTEGER, dt TEXT, platform TEXT, amount INTEGER);',
build() {
  const r = rng(7), day = dayFrom(2026, 10, 5), REL = 28, END = 41; // 2026-10-05 … 2026-11-15, Android 5.2 on 2026-11-02
  const users = [], sessions = [], orders = [];
  let sid = 1, oid = 1;
  for (let u = 1; u <= 2600; u++) {
    const platform = pick(r, ['ios', 'android', 'web'], [0.38, 0.5, 0.12]);
    const city = pick(r, ['Москва', 'Казань', 'Екатеринбург'], [0.6, 0.2, 0.2]);
    const sd = Math.floor(r() * 120) - 90;
    users.push([u, day(sd), city, platform]);
    const freq = 0.05 + r() * 0.12, upd = r() < 0.9 ? REL + Math.floor(-Math.log(1 - r()) * 2.5) : 999;
    for (let n = Math.max(0, sd); n <= END; n++) {
      const wk = n % 7 >= 4 ? 1.25 : 0.9;
      if (r() > freq * wk) continue;
      const ver = platform === 'ios' ? '8.4' : platform === 'web' ? 'web' : (n >= upd ? '5.2' : '5.1');
      let step = 'menu';
      if (r() < 0.56) { step = 'cart'; if (r() < 0.74) { step = 'checkout'; if (r() < (ver === '5.2' ? 0.43 : 0.83)) step = 'paid'; } }
      sessions.push([sid++, u, day(n), platform, ver, step]);
      if (step === 'paid') orders.push([oid++, u, day(n), platform, round10(logn(r, 1250, 0.45))]);
    }
  }
  return {users, sessions, orders};
},
stages: [
{k: 'read', t: 'Ситуация', body: `<p>Понедельник, 16 ноября. Утром в общем чате директор по продукту пишет:</p>
<div class="chat"><b>Ольга, директор по продукту:</b> Выручка за прошлую неделю заметно ниже, чем неделей раньше. Маркетинг говорит, что они ничего не меняли. Разберись, пожалуйста, что происходит, и к вечеру дай короткий ответ: что случилось, насколько всё плохо и что делаем.</div>
<p>Вы PM основного приложения. В вашем распоряжении база с пользователями, сессиями и оплаченными заказами за 6 недель. Неделя считается с понедельника по воскресенье: последняя полная неделя 9–15 ноября, предыдущая 2–8 ноября, перед ней 26 октября – 1 ноября.</p>
<div class="tip">В реальной работе первые 30 минут уходят на то, чтобы не броситься чинить первое, что пришло в голову. Начните с того, что проверить в первую очередь.</div>`},
{k: 'pick', t: 'Что проверить первым', q: 'Выберите три проверки, с которых стоит начать. Важно не что вероятнее, а что дешевле проверить и сильнее сузит поиск.', max: 3,
  opts: [
    ['Разложить выручку на число заказов и средний чек', 1, 'Самый быстрый способ понять, где искать: в спросе и конверсии или в ценах и ассортименте.'],
    ['Проверить, не сломан ли сбор данных или дашборд', 1, 'Резкое изменение часто оказывается багом в данных. Проверка занимает минуты и экономит дни.'],
    ['Посмотреть, что выпускали и меняли за последние две недели', 1, 'Релизы, эксперименты и изменения цен самая частая причина резких сдвигов.'],
    ['Изучить акции конкурентов за ноябрь', 0, 'Возможно, но проверить сложно и долго. Сначала исключите внутренние причины.'],
    ['Провести интервью с пользователями, которые перестали заказывать', 0, 'Полезно позже, когда понятно, кого спрашивать. Сейчас это слишком медленно.'],
    ['Запустить промокод, чтобы вернуть выручку', 0, 'Это решение без диагноза. Можно потратить бюджет и не устранить причину.']
  ]},
{k: 'sql', t: 'Насколько упала выручка', q: 'Посчитайте выручку за неделю 9–15 ноября и за неделю 26 октября – 1 ноября. На сколько процентов изменилась выручка? Введите число со знаком, например -8.5.',
  hint: 'Сгруппируйте заказы по неделе через CASE WHEN dt BETWEEN … и посчитайте SUM(amount). Изменение = (новое − старое) / старое × 100.',
  sol: `SELECT ROUND(100.0 * (SUM(CASE WHEN dt BETWEEN '2026-11-09' AND '2026-11-15' THEN amount END) - SUM(CASE WHEN dt BETWEEN '2026-10-26' AND '2026-11-01' THEN amount END))
  / SUM(CASE WHEN dt BETWEEN '2026-10-26' AND '2026-11-01' THEN amount END), 1) AS change_pct
FROM orders;`, ans: 'num', tol: 0.08, unit: '%',
  after: 'Падение заметное. Важно сравнивать с неделей до возможной причины, а не только с соседней: так виден масштаб.'},
{k: 'sql', t: 'Заказы или средний чек', q: 'Выручка = заказы × средний чек. Посчитайте средний чек за те же две недели. На сколько процентов он изменился?',
  hint: 'AVG(amount) для каждой недели, затем то же сравнение в процентах.',
  sol: `SELECT ROUND(100.0 * (AVG(CASE WHEN dt BETWEEN '2026-11-09' AND '2026-11-15' THEN amount END) - AVG(CASE WHEN dt BETWEEN '2026-10-26' AND '2026-11-01' THEN amount END))
  / AVG(CASE WHEN dt BETWEEN '2026-10-26' AND '2026-11-01' THEN amount END), 1) AS avg_check_change_pct
FROM orders;`, ans: 'num', abs: 1.5, unit: '%',
  after: 'Средний чек почти не изменился. Значит, упало число заказов: проблема в спросе или в воронке, а не в ценах и ассортименте.'},
{k: 'sql', t: 'Где ломается воронка', q: 'Посчитайте конверсию из checkout в оплату (доля сессий со step = paid среди сессий, дошедших до checkout или paid) за 9–15 ноября в разрезе платформы и версии приложения. У какой версии она резко ниже? Введите номер версии.',
  hint: 'WHERE step IN (\'checkout\', \'paid\') AND dt BETWEEN …, GROUP BY platform, app_version, конверсия = AVG(step = \'paid\').',
  sol: `SELECT platform, app_version, COUNT(*) AS checkouts,
  ROUND(AVG(step = 'paid') * 100, 1) AS conv_pct
FROM sessions
WHERE step IN ('checkout', 'paid') AND dt BETWEEN '2026-11-09' AND '2026-11-15'
GROUP BY platform, app_version
ORDER BY conv_pct;`, ans: 'text', expect: '5.2',
  after: 'На Android 5.2 из checkout оплачивают вдвое реже, чем на 5.1 и на других платформах. Версия вышла 2 ноября и быстро раскатилась на большинство Android-пользователей.'},
{k: 'sql', t: 'Сколько мы теряем', q: 'Оцените, сколько заказов за неделю 9–15 ноября потеряно из-за версии 5.2: число checkout на 5.2 × (конверсия на 5.1 − конверсия на 5.2) за ту же неделю. Введите число заказов.',
  hint: 'Посчитайте checkout и конверсию по версиям 5.1 и 5.2 в одном запросе через подзапрос или CTE.',
  sol: `WITH v AS (
  SELECT app_version, COUNT(*) AS n, AVG(step = 'paid') AS conv
  FROM sessions
  WHERE platform = 'android' AND step IN ('checkout', 'paid') AND dt BETWEEN '2026-11-09' AND '2026-11-15'
  GROUP BY app_version)
SELECT ROUND((SELECT n FROM v WHERE app_version = '5.2') * ((SELECT conv FROM v WHERE app_version = '5.1') - (SELECT conv FROM v WHERE app_version = '5.2'))) AS lost_orders;`,
  ans: 'num', tol: 0.12, unit: 'заказов',
  after: 'Почти всё падение заказов объясняется одной версией. Умножив на средний чек, получаем потерянную выручку в неделю: это аргумент для срочного исправления.'},
{k: 'decide', t: 'Что делаем', q: 'Причина почти наверняка в релизе Android 5.2. Что сделать сегодня?',
  opts: [
    ['Запустить промокод на скидку 20% для Android, чтобы вернуть заказы', 'Скидка не чинит оплату: люди всё так же не смогут заплатить, а бюджет уйдёт.'],
    ['Остановить раскатку 5.2, срочно выпустить исправление, а до него показать на 5.2 запасной способ оплаты и предупредить поддержку', ''],
    ['Подождать ещё неделю, чтобы убедиться, что это не случайность', 'Данные уже однозначны, а каждая неделя ожидания стоит сотни заказов.'],
    ['Откатить все изменения за ноябрь на всех платформах', 'Слишком широко: проблема только в одной версии Android, откат остального добавит рисков.']
  ], a: 1, why: 'Сначала остановить ущерб и дать обходной путь, затем исправить причину. Решение адресное: только версия, где сломано.'},
{k: 'memo', t: 'Записка директору', q: 'Напишите Ольге ответ на 5–8 предложений: что случилось, масштаб в цифрах, причина и как вы её нашли, что делаете сегодня, как предотвратить такое в будущем.',
  rubric: ['Начинается с вывода, а не с хронологии анализа', 'Есть масштаб в цифрах: падение выручки и потерянные заказы', 'Причина подтверждена данными: конверсия на версии 5.2', 'Конкретные действия на сегодня с ответственными или сроками', 'Есть мера на будущее: алерт на конверсию по версиям, поэтапная раскатка, kill criteria'],
  ex: f => `Ольга, кратко: выручка за 9–15 ноября упала на ${f.dropPct}% к неделе 26 октября – 1 ноября из-за бага оплаты в Android-версии 5.2.\n\nСредний чек не изменился, упало число заказов. В версии 5.2, вышедшей 2 ноября, из checkout оплачивают ${f.conv52}% против ${f.conv51}% на 5.1. Это около ${f.lost} потерянных заказов в неделю, примерно ${f.lostRub} тыс. ₽.\n\nСегодня: остановили раскатку 5.2, Android-команда готовит исправление к среде, до этого на 5.2 показываем оплату картой через веб-форму, поддержка предупреждена и отвечает по шаблону.\n\nНа будущее: добавим алерт на конверсию checkout → оплата по версиям приложения и будем раскатывать релизы поэтапно с порогом отката.`}
],
facts(d) {
  const sum = (a, b) => d.orders.filter(o => o[2] >= a && o[2] <= b).reduce((s, o) => s + o[4], 0);
  const w0 = sum('2026-10-26', '2026-11-01'), w2 = sum('2026-11-09', '2026-11-15');
  const conv = v => { const s = d.sessions.filter(x => x[4] === v && (x[5] === 'checkout' || x[5] === 'paid') && x[2] >= '2026-11-09' && x[2] <= '2026-11-15'); return [s.length, s.filter(x => x[5] === 'paid').length / s.length]; };
  const [n52, c52] = conv('5.2'), [, c51] = conv('5.1');
  const lost = Math.round(n52 * (c51 - c52)), avg = w2 / d.orders.filter(o => o[2] >= '2026-11-09' && o[2] <= '2026-11-15').length;
  return {dropPct: Math.round((w0 - w2) / w0 * 100), conv52: Math.round(c52 * 100), conv51: Math.round(c51 * 100), lost, lostRub: Math.round(lost * avg / 1000)};
}},

/* =================================================================== 2 */
{id: 'sub', t: 'Запускать ли подписку', role: 'PM монетизации в сервисе доставки продуктов', lvl: 'Средний', time: '90 минут', img: 'img/l/del-4.webp',
sum: 'Тест подписки на бесплатную доставку показал рост заказов. Команда хочет раскатить на всех. Проверьте, зарабатывает ли на этом компания.',
schema: [
  ['users', 'Участники теста', [['user_id', 'id'], ['grp', 'control или test'], ['segment', 'new (до 2 заказов в прошлом) или regular'], ['city', 'город']]],
  ['subs', 'Купленные подписки (только в test)', [['user_id', 'id'], ['start_date', 'дата покупки'], ['fee', 'цена подписки, ₽ (299)']]],
  ['orders', 'Заказы за 4 недели теста', [['order_id', 'id'], ['user_id', 'id'], ['dt', 'дата'], ['amount', 'сумма корзины, ₽'], ['delivery_fee', 'плата за доставку, ₽ (0 у подписчиков)']]]
],
ddl: 'CREATE TABLE users(user_id INTEGER PRIMARY KEY, grp TEXT, segment TEXT, city TEXT); CREATE TABLE subs(user_id INTEGER, start_date TEXT, fee INTEGER); CREATE TABLE orders(order_id INTEGER PRIMARY KEY, user_id INTEGER, dt TEXT, amount INTEGER, delivery_fee INTEGER);',
build() {
  const r = rng(27), day = dayFrom(2026, 10, 1);
  const users = [], subs = [], orders = [];
  let oid = 1;
  for (let u = 1; u <= 10000; u++) {
    const grp = r() < 0.5 ? 'control' : 'test', segment = r() < 0.55 ? 'new' : 'regular';
    users.push([u, grp, segment, pick(r, ['Москва', 'Санкт-Петербург', 'Новосибирск'], [0.55, 0.3, 0.15])]);
    const base = segment === 'new' ? 0.9 : 3.1;
    const own = base * (0.6 + r() * 0.8);
    let sub = false, sday = 0;
    if (grp === 'test' && r() < (segment === 'new' ? 0.12 : 0.38) * (segment === 'regular' ? own / base : 1)) { sub = true; sday = Math.floor(r() * 6); subs.push([u, day(sday), 299]); }
    const lam = own * (sub ? (segment === 'new' ? 1.8 : 1.08) : 1);
    for (let n = 0; n < 28; n++) {
      if (r() < lam / 28) orders.push([oid++, u, day(n), round10(logn(r, 1450, 0.35)), sub && n >= sday ? 0 : 149]);
    }
  }
  return {users, subs, orders};
},
stages: [
{k: 'read', t: 'Ситуация', body: `<p>Месяц назад команда запустила A/B-тест подписки «Плюс»: 299 ₽ в месяц за бесплатную доставку. Половина пользователей видит предложение (test), половина нет (control).</p>
<div class="chat"><b>Тимур, руководитель команды:</b> Заказов на пользователя в тесте больше, чем в контроле, подписка явно работает. Предлагаю на следующей неделе раскатить на 100%. Посмотришь цифры перед решением?</div>
<p>Экономика одного заказа для компании (вклад в прибыль):</p>
<p class="formula">вклад заказа = 20% от суммы корзины + плата за доставку − 180 ₽ на курьера</p>
<p>Подписка добавляет 299 ₽ с каждого подписчика. Тест длился 4 недели, подписка оплачивается один раз за этот период.</p>
<div class="tip">Рост заказов ещё не значит рост прибыли. Подписка на доставку отдаёт клиенту деньги, которые он раньше платил за доставку, особенно тем, кто и так заказывал часто.</div>`},
{k: 'sql', t: 'Проверка сплита', q: 'Сначала убедитесь, что тест честный. Какая доля пользователей попала в группу test? Введите процент, например 49.6.',
  hint: 'AVG(grp = \'test\') * 100 по таблице users.',
  sol: `SELECT grp, COUNT(*) AS users, ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM users), 1) AS share_pct
FROM users GROUP BY grp;`, ans: 'num', abs: 0.3, unit: '%', pickRow: r => r.find(x => x[0] === 'test')[2],
  after: 'Доля близка к 50%, сильного перекоса (SRM) нет. Можно сравнивать группы.'},
{k: 'sql', t: 'Сколько купили подписку', q: 'Какая доля пользователей группы test купила подписку? Посчитайте отдельно для segment = new и regular. Введите процент для regular.',
  hint: 'LEFT JOIN subs к users по user_id, WHERE grp = \'test\', GROUP BY segment, доля = AVG(subs.user_id IS NOT NULL).',
  sol: `SELECT u.segment, ROUND(100.0 * AVG(s.user_id IS NOT NULL), 1) AS sub_pct
FROM users u LEFT JOIN subs s ON s.user_id = u.user_id
WHERE u.grp = 'test'
GROUP BY u.segment;`, ans: 'num', abs: 1.5, unit: '%', pickRow: r => r.find(x => x[0] === 'regular')[1],
  after: 'Подписку чаще берут постоянные клиенты, и это логично: им доставка обходится дороже всего. Запомните это, пригодится через шаг.'},
{k: 'sql', t: 'Рост заказов', q: 'Посчитайте среднее число заказов на пользователя в test и control за 4 недели. На сколько процентов test выше control?',
  hint: 'Сначала число заказов на каждого пользователя (LEFT JOIN, включая пользователей без заказов), потом среднее по группе.',
  sol: `WITH per AS (
  SELECT u.user_id, u.grp, COUNT(o.order_id) AS n
  FROM users u LEFT JOIN orders o ON o.user_id = u.user_id
  GROUP BY u.user_id)
SELECT ROUND(100.0 * (AVG(CASE WHEN grp = 'test' THEN n END) / AVG(CASE WHEN grp = 'control' THEN n END) - 1), 1) AS orders_uplift_pct
FROM per;`, ans: 'num', abs: 1.5, unit: '%',
  after: 'Тимур прав, заказов больше. Частая ошибка: не учесть пользователей без заказов, тогда среднее завышено в обеих группах.'},
{k: 'sql', t: 'А что с прибылью', q: 'Посчитайте средний вклад в прибыль на пользователя в каждой группе: сумма по заказам (0.2 × amount + delivery_fee − 180) плюс плата за подписку. Насколько test отличается от control в рублях на пользователя? Введите разницу test − control.',
  hint: 'Посчитайте вклад заказов на пользователя и прибавьте fee из subs через LEFT JOIN. Не забудьте пользователей без заказов.',
  sol: `WITH o AS (
  SELECT user_id, SUM(0.2 * amount + delivery_fee - 180) AS c FROM orders GROUP BY user_id),
per AS (
  SELECT u.user_id, u.grp, u.segment, COALESCE(o.c, 0) + COALESCE(s.fee, 0) AS contrib
  FROM users u LEFT JOIN o ON o.user_id = u.user_id LEFT JOIN subs s ON s.user_id = u.user_id)
SELECT ROUND(AVG(CASE WHEN grp = 'test' THEN contrib END) - AVG(CASE WHEN grp = 'control' THEN contrib END)) AS diff_rub
FROM per;`, ans: 'num', abs: 6, unit: '₽',
  after: 'Вот главный поворот: заказов больше, а прибыли на пользователя почти столько же или меньше. Нужно понять, где подписка зарабатывает, а где теряет.'},
{k: 'sql', t: 'Кто приносит, кто съедает', q: 'Повторите расчёт вклада на пользователя test − control отдельно для сегментов new и regular. Введите разницу для regular (в рублях, со знаком).',
  hint: 'Тот же запрос, но GROUP BY segment.',
  sol: `WITH o AS (
  SELECT user_id, SUM(0.2 * amount + delivery_fee - 180) AS c FROM orders GROUP BY user_id),
per AS (
  SELECT u.grp, u.segment, COALESCE(o.c, 0) + COALESCE(s.fee, 0) AS contrib
  FROM users u LEFT JOIN o ON o.user_id = u.user_id LEFT JOIN subs s ON s.user_id = u.user_id)
SELECT segment, ROUND(AVG(CASE WHEN grp = 'test' THEN contrib END) - AVG(CASE WHEN grp = 'control' THEN contrib END)) AS diff_rub
FROM per GROUP BY segment;`, ans: 'num', abs: 8, unit: '₽', pickRow: r => r.find(x => x[0] === 'regular')[1],
  after: 'Новым клиентам подписка помогает: они заказывают заметно чаще. Постоянные клиенты в основном перестают платить за доставку, которую и так заказывали, и компания теряет на них.'},
{k: 'decide', t: 'Решение', q: 'Что вы предложите Тимуру?',
  opts: [
    ['Раскатить на всех: заказы растут, а это главное для роста', 'Рост заказов за счёт потери прибыли на самом ценном сегменте. Чем больше постоянных клиентов купят подписку, тем хуже.'],
    ['Закрыть подписку: она не зарабатывает', 'Слишком резко: на новых клиентах подписка работает, есть что спасать.'],
    ['Предлагать подписку новым клиентам и протестировать для постоянных другую упаковку: цену выше или минимальную сумму заказа', ''],
    ['Раскатить на всех и поднять цену доставки для неподписчиков, чтобы подтолкнуть к подписке', 'Ухудшение для всех без проверки, риск оттока и негатива.']
  ], a: 2, why: 'Решение опирается на сегменты: там, где подписка создаёт новые заказы, она выгодна; где лишь отменяет оплату доставки, нужна другая упаковка и новый тест.'},
{k: 'memo', t: 'Ответ Тимуру', q: 'Напишите Тимуру 5–8 предложений: согласны ли раскатывать, что показал анализ в цифрах, что предлагаете вместо этого и как проверите.',
  rubric: ['Чёткая позиция в первом предложении', 'Отделяет рост заказов от роста прибыли и приводит обе цифры', 'Объясняет разницу между сегментами new и regular', 'Предлагает конкретный следующий шаг с тестом и метрикой успеха', 'Тон партнёрский: признаёт, что заказы действительно выросли'],
  ex: f => `Тимур, на всех раскатывать пока не стоит, но для новых клиентов подписка выглядит выгодной.\n\nЗаказов на пользователя в тесте действительно больше, на ${f.uplift}%. Но вклад в прибыль на пользователя изменился на ${f.diff} ₽: постоянные клиенты берут подписку в ${f.subReg}% случаев, почти не заказывают чаще и просто перестают платить за доставку (${f.diffReg} ₽ на пользователя). У новых клиентов наоборот: ${f.diffNew > 0 ? '+' : ''}${f.diffNew} ₽.\n\nПредлагаю: показывать подписку новым клиентам уже сейчас, а для постоянных запустить тест упаковки, например 399 ₽ или бесплатная доставка от 1500 ₽. Метрика успеха: вклад в прибыль на пользователя, контрметрика: отток постоянных.`}
],
facts(d) {
  const g = {}; d.users.forEach(u => { g[u[0]] = {grp: u[1], seg: u[2], n: 0, c: 0}; });
  d.orders.forEach(o => { const x = g[o[1]]; x.n++; x.c += 0.2 * o[3] + o[4] - 180; });
  d.subs.forEach(s => { g[s[0]].c += s[2]; g[s[0]].sub = 1; });
  const avg = (f, k) => { const a = Object.values(g).filter(f); return a.reduce((s, x) => s + x[k], 0) / a.length; };
  const diff = seg => Math.round(avg(x => x.grp === 'test' && (!seg || x.seg === seg), 'c') - avg(x => x.grp === 'control' && (!seg || x.seg === seg), 'c'));
  const subReg = Object.values(g).filter(x => x.grp === 'test' && x.seg === 'regular'), sr = subReg.filter(x => x.sub).length / subReg.length;
  return {uplift: Math.round((avg(x => x.grp === 'test', 'n') / avg(x => x.grp === 'control', 'n') - 1) * 100), diff: diff(), diffReg: diff('regular'), diffNew: diff('new'), subReg: Math.round(sr * 100)};
}},

/* =================================================================== 3 */
{id: 'act', t: 'Найти метрику активации B2B', role: 'PM онбординга в B2B-сервисе задач для команд', lvl: 'Средний', time: '90 минут', img: 'img/l/b2-1.webp',
sum: 'Из пробного периода в оплату переходит мало компаний. Найдите поведение, которое отличает платящих, и предложите, как его проверить.',
schema: [
  ['accounts', 'Компании, начавшие 14-дневный пробный период', [['account_id', 'id'], ['signup_date', 'дата регистрации'], ['size', 'размер: 1-10, 11-50, 51+'], ['source', 'organic, ads, partner']]],
  ['events', 'Действия в первые 14 дней', [['account_id', 'id'], ['day_n', 'день пробного периода, 0–13'], ['event', 'project_created, member_invited, integration_connected, task_completed']]],
  ['payments', 'Первая оплата после пробного периода', [['account_id', 'id'], ['paid_date', 'дата'], ['mrr', 'ежемесячный платёж, ₽']]]
],
ddl: 'CREATE TABLE accounts(account_id INTEGER PRIMARY KEY, signup_date TEXT, size TEXT, source TEXT); CREATE TABLE events(account_id INTEGER, day_n INTEGER, event TEXT); CREATE TABLE payments(account_id INTEGER, paid_date TEXT, mrr INTEGER);',
build() {
  const r = rng(99), day = dayFrom(2026, 8, 1);
  const accounts = [], events = [], payments = [];
  for (let a = 1; a <= 2400; a++) {
    const size = pick(r, ['1-10', '11-50', '51+'], [0.6, 0.3, 0.1]), source = pick(r, ['organic', 'ads', 'partner'], [0.45, 0.4, 0.15]);
    const sd = Math.floor(r() * 90);
    accounts.push([a, day(sd), size, source]);
    const team = r() < (size === '1-10' ? 0.28 : size === '11-50' ? 0.42 : 0.5) + (source === 'partner' ? 0.1 : 0); // latent: they want it for a team
    const proj = r() < 0.93 ? 1 + Math.floor(r() * 4) : 0;
    for (let i = 0; i < proj; i++) events.push([a, Math.floor(r() * (i ? 10 : 2)), 'project_created']);
    const inv = team ? Math.floor(r() * 7) : (r() < 0.25 ? 1 + Math.floor(r() * 2) : 0);
    for (let i = 0; i < inv; i++) events.push([a, Math.min(13, Math.floor(-Math.log(1 - r()) * (team ? 3 : 6))), 'member_invited']);
    const integ = r() < (team ? 0.35 : 0.2);
    if (integ) events.push([a, Math.floor(r() * 14), 'integration_connected']);
    const tasks = Math.floor(r() * (team ? 40 : 18));
    for (let i = 0; i < tasks; i++) events.push([a, Math.floor(r() * 14), 'task_completed']);
    const inv7 = events.filter(e => e[0] === a && e[2] === 'member_invited' && e[1] < 7).length;
    const p = 0.04 + (team ? 0.16 : 0) + (inv7 >= 2 ? 0.16 : 0) + (integ ? 0.04 : 0) + (size === '51+' ? 0.04 : 0);
    if (proj && r() < p) payments.push([a, day(sd + 14 + Math.floor(r() * 4)), size === '1-10' ? 1990 : size === '11-50' ? 6990 : 19990]);
  }
  return {accounts, events, payments};
},
stages: [
{k: 'read', t: 'Ситуация', body: `<p>Вы PM онбординга в сервисе задач для команд. Компании получают 14 дней бесплатно, потом платят помесячно.</p>
<div class="chat"><b>Марина, Head of Product:</b> Конверсия из пробного периода в оплату низкая, и у нас нет понятной метрики активации. Найди, какое поведение в первые дни отличает тех, кто платит, и предложи, что с этим делать. Только без «давайте заставим всех делать X», мы это уже проходили.</div>
<p>В базе 2400 компаний за 3 месяца: их размер, источник, действия в пробный период и первые оплаты.</p>
<div class="tip">Хорошая метрика активации это действие с порогом и сроком, например «пригласили 2+ коллег за 7 дней». Она должна быть сильно связана с оплатой, достижима для заметной доли новичков и поддаваться влиянию продукта.</div>`},
{k: 'sql', t: 'Базовая конверсия', q: 'Какая доля компаний перешла в оплату? Введите процент.',
  hint: 'LEFT JOIN payments к accounts и AVG(payments.account_id IS NOT NULL).',
  sol: `SELECT ROUND(100.0 * AVG(p.account_id IS NOT NULL), 1) AS paid_pct
FROM accounts a LEFT JOIN payments p ON p.account_id = a.account_id;`, ans: 'num', abs: 0.6, unit: '%',
  after: 'Это базовая линия. Каждый кандидат в метрики активации сравниваем с ней.'},
{k: 'pick', t: 'Кандидаты в метрики', q: 'Какие кандидаты стоит проверить первыми? Выберите три.', max: 3,
  opts: [
    ['Пригласили коллег в первые 7 дней', 1, 'Сервис для команд ценен, когда в нём работает команда. Сильный кандидат.'],
    ['Подключили интеграцию', 1, 'Интеграция встраивает продукт в процесс. Стоит проверить.'],
    ['Выполнили много задач', 1, 'Показывает реальное использование, хотя может быть следствием, а не причиной.'],
    ['Создали первый проект', 0, 'Делают почти все, поэтому такой признак ничего не различает.'],
    ['Пришли из рекламы', 0, 'Это характеристика канала, а не поведение в продукте: на неё не повлиять онбордингом.'],
    ['Открыли страницу тарифов', 0, 'Скорее сигнал намерения купить, чем ценности. Полезно для продаж, но не для активации.']
  ]},
{k: 'sql', t: 'Приглашения коллег', q: 'Сравните конверсию в оплату у компаний, пригласивших 2 и больше коллег в первые 7 дней (day_n < 7), и у остальных. Введите конверсию для группы 2+ в процентах.',
  hint: 'Сначала для каждой компании посчитайте число member_invited c day_n < 7 (LEFT JOIN, включая нули), затем сгруппируйте по условию «2 и больше».',
  sol: `WITH inv AS (
  SELECT a.account_id, COUNT(e.event) AS n
  FROM accounts a LEFT JOIN events e ON e.account_id = a.account_id AND e.event = 'member_invited' AND e.day_n < 7
  GROUP BY a.account_id)
SELECT CASE WHEN n >= 2 THEN '2+' ELSE '0-1' END AS invited, COUNT(*) AS accounts,
  ROUND(100.0 * AVG(p.account_id IS NOT NULL), 1) AS paid_pct
FROM inv LEFT JOIN payments p ON p.account_id = inv.account_id
GROUP BY invited;`, ans: 'num', abs: 1.5, unit: '%', pickRow: r => r.find(x => x[0] === '2+')[2],
  after: 'Разница в несколько раз и при этом группа 2+ не крошечная. Это сильный кандидат. Интеграции и число задач тоже связаны с оплатой, но заметно слабее: можете проверить сами.'},
{k: 'sql', t: 'Достижимость', q: 'Какая доля всех компаний приглашает 2+ коллег в первые 7 дней? Введите процент.',
  hint: 'Тот же CTE, доля = AVG(n >= 2).',
  sol: `WITH inv AS (
  SELECT a.account_id, COUNT(e.event) AS n
  FROM accounts a LEFT JOIN events e ON e.account_id = a.account_id AND e.event = 'member_invited' AND e.day_n < 7
  GROUP BY a.account_id)
SELECT ROUND(100.0 * AVG(n >= 2), 1) AS reach_pct FROM inv;`, ans: 'num', abs: 1, unit: '%',
  after: 'Метрика достижима, но большинство пока до неё не доходит. Значит, есть пространство для роста, если продукт поможет пригласить коллег.'},
{k: 'decide', t: 'Причина или совпадение', q: 'Марина спрашивает: «Значит, если мы заставим всех приглашать коллег, конверсия вырастет в несколько раз?» Что ответить?',
  opts: [
    ['Да, данные это прямо показывают, можно ставить план по росту оплат', 'Корреляция не доказывает причину: компании, которые изначально хотят инструмент для команды, и приглашают, и платят.'],
    ['Связь сильная, но часть её объясняется тем, что командные компании и так чаще платят. Проверим экспериментом: улучшим приглашения в онбординге для половины новичков', ''],
    ['Нет, приглашения ни при чём, это просто совпадение', 'Слишком категорично: связь сильная и логичная, её стоит проверить, а не отбрасывать.'],
    ['Нужно сначала собрать данные ещё за полгода', 'Данных достаточно, чтобы сформулировать гипотезу. Ответ даст эксперимент, а не ещё полгода наблюдений.']
  ], a: 1, why: 'Метрика активации из данных это гипотеза. Причинность проверяют экспериментом: помогаем приглашать и смотрим, растёт ли оплата, а не только приглашения.'},
{k: 'memo', t: 'Предложение Марине', q: 'Напишите Марине предложение на 6–10 предложений: метрика активации с порогом и сроком, цифры, почему это не просто корреляция, какой эксперимент запускаем и по какой метрике судим.',
  rubric: ['Метрика сформулирована с порогом и сроком', 'Есть цифры: базовая конверсия, конверсия в группе метрики, доля достигающих', 'Явно сказано про корреляцию и возможную обратную причинность', 'Предложен эксперимент с изменением в продукте, а не принуждением', 'Метрика успеха эксперимента это оплата, приглашения только промежуточная'],
  ex: f => `Марина, предлагаю метрику активации «2+ приглашённых коллеги за первые 7 дней».\n\nСейчас в оплату переходят ${f.base}% компаний. Среди пригласивших 2+ коллег за неделю ${f.inv}%, среди остальных ${f.rest}%. До порога доходят ${f.reach}% компаний, так что запас для роста большой. Интеграции и число задач связаны с оплатой слабее.\n\nВажно: часть связи объясняется тем, что компании, которые изначально ищут инструмент для команды, и приглашают, и платят. Поэтому предлагаю не план, а эксперимент: для половины новичков приглашение коллег становится шагом онбординга с подсказкой «кого позвать» и шаблоном сообщения, без блокировки работы.\n\nМетрика успеха: конверсия в оплату за 30 дней, промежуточная: доля 2+ приглашений за 7 дней. Контрметрика: доля компаний, бросивших онбординг.`}
],
facts(d) {
  const inv = {}; d.events.forEach(e => { if (e[2] === 'member_invited' && e[1] < 7) inv[e[0]] = (inv[e[0]] || 0) + 1; });
  const paid = new Set(d.payments.map(p => p[0])), A = d.accounts.map(a => a[0]);
  const rate = f => { const x = A.filter(f); return Math.round(x.filter(a => paid.has(a)).length / x.length * 1000) / 10; };
  return {base: rate(() => true), inv: rate(a => (inv[a] || 0) >= 2), rest: rate(a => (inv[a] || 0) < 2), reach: Math.round(A.filter(a => (inv[a] || 0) >= 2).length / A.length * 1000) / 10};
}}
];
})();
