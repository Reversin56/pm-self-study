D.sql = {
schema: [
['users', 'Пользователи', [['user_id', 'id пользователя'], ['signup_date', 'дата регистрации, YYYY-MM-DD'], ['country', 'RU, KZ, BY, AM'], ['platform', 'ios, android, web'], ['channel', 'organic, ads, referral']]],
['events', 'События в продукте', [['user_id', 'id пользователя'], ['event_date', 'дата события'], ['event_name', 'app_open, view_item, add_to_cart, purchase']]],
['orders', 'Заказы', [['order_id', 'id заказа'], ['user_id', 'id пользователя'], ['order_date', 'дата заказа'], ['amount', 'сумма, ₽'], ['status', 'paid или cancelled']]]
],
/* deterministic sample data */
build() {
  let seed = 42;
  const r = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = (arr, w) => { const x = r(); let a = 0; for (let i = 0; i < arr.length; i++) { a += w[i]; if (x < a) return arr[i]; } return arr[arr.length - 1]; };
  const day = (base, n) => { const d = new Date(Date.UTC(2026, 9, 1 + base + n)); return d.toISOString().slice(0, 10); };
  const END = 45; // 2026-11-15
  const users = [], events = [], orders = [];
  let oid = 1000;
  for (let u = 1; u <= 300; u++) {
    const sd = Math.floor(r() * 30);
    const country = pick(['RU', 'KZ', 'BY', 'AM'], [0.6, 0.2, 0.12, 0.08]);
    const platform = pick(['ios', 'android', 'web'], [0.35, 0.45, 0.2]);
    const channel = pick(['organic', 'ads', 'referral'], [0.4, 0.45, 0.15]);
    users.push([u, day(sd, 0), country, platform, channel]);
    const loyal = r() < (channel === 'referral' ? 0.45 : channel === 'organic' ? 0.32 : 0.2) + (platform === 'ios' ? 0.08 : 0);
    for (let n = 0; sd + n <= END; n++) {
      const p = n === 0 ? 1 : loyal ? 0.45 : 0.25 / Math.sqrt(n);
      if (r() > p) continue;
      const dt = day(sd, n);
      events.push([u, dt, 'app_open']);
      if (r() < 0.7) {
        events.push([u, dt, 'view_item']);
        if (r() < (loyal ? 0.5 : 0.3)) {
          events.push([u, dt, 'add_to_cart']);
          if (r() < 0.55) {
            events.push([u, dt, 'purchase']);
            const amt = Math.round((300 + r() * r() * 5200) / 10) * 10;
            orders.push([oid++, u, dt, amt, r() < 0.9 ? 'paid' : 'cancelled']);
          }
        }
      }
    }
  }
  return {users, events, orders};
},
tasks: [
{id: 's1', lvl: 'Основы', t: 'Пользователи из России', d: 'Выведите user_id, signup_date и platform первых 10 пользователей из России (country = \'RU\'), отсортировав по дате регистрации, а при равенстве по user_id.', h: 'WHERE для фильтра, ORDER BY по двум колонкам, LIMIT 10.', sol: "SELECT user_id, signup_date, platform\nFROM users\nWHERE country = 'RU'\nORDER BY signup_date, user_id\nLIMIT 10;", ord: true},
{id: 's2', lvl: 'Основы', t: 'Пользователи по платформам', d: 'Посчитайте число пользователей на каждой платформе. Колонки: platform, users. Отсортируйте по убыванию users.', h: 'GROUP BY platform и COUNT(*).', sol: "SELECT platform, COUNT(*) AS users\nFROM users\nGROUP BY platform\nORDER BY users DESC;", ord: true},
{id: 's3', lvl: 'Основы', t: 'Выручка по оплаченным заказам', d: 'Посчитайте число оплаченных заказов (status = \'paid\') и их общую выручку. Две колонки: orders, revenue.', h: 'COUNT(*) и SUM(amount) с фильтром WHERE.', sol: "SELECT COUNT(*) AS orders, SUM(amount) AS revenue\nFROM orders\nWHERE status = 'paid';", ord: false},
{id: 's4', lvl: 'Основы', t: 'Средний чек', d: 'Посчитайте средний чек (AOV) оплаченных заказов, округлив до целого рубля. Одна колонка aov.', h: 'ROUND(AVG(amount)).', sol: "SELECT ROUND(AVG(amount)) AS aov\nFROM orders\nWHERE status = 'paid';", ord: false},
{id: 's5', lvl: 'JOIN', t: 'Выручка по странам', d: 'Посчитайте выручку оплаченных заказов по странам пользователей. Колонки: country, revenue. Сортировка по убыванию выручки.', h: 'JOIN orders с users по user_id, затем GROUP BY country.', sol: "SELECT u.country, SUM(o.amount) AS revenue\nFROM orders o\nJOIN users u ON u.user_id = o.user_id\nWHERE o.status = 'paid'\nGROUP BY u.country\nORDER BY revenue DESC;", ord: true},
{id: 's6', lvl: 'Метрики', t: 'DAU за первую неделю ноября', d: 'Посчитайте DAU (уникальных пользователей с любым событием) за каждый день с 2026-11-01 по 2026-11-07. Колонки: event_date, dau. Сортировка по дате.', h: 'COUNT(DISTINCT user_id), фильтр BETWEEN по датам.', sol: "SELECT event_date, COUNT(DISTINCT user_id) AS dau\nFROM events\nWHERE event_date BETWEEN '2026-11-01' AND '2026-11-07'\nGROUP BY event_date\nORDER BY event_date;", ord: true},
{id: 's7', lvl: 'Метрики', t: 'Воронка покупки', d: 'Посчитайте одним запросом число уникальных пользователей, у которых было событие view_item, add_to_cart и purchase. Три колонки: viewed, carted, bought.', h: 'COUNT(DISTINCT CASE WHEN event_name = ... THEN user_id END).', sol: "SELECT\n  COUNT(DISTINCT CASE WHEN event_name = 'view_item' THEN user_id END) AS viewed,\n  COUNT(DISTINCT CASE WHEN event_name = 'add_to_cart' THEN user_id END) AS carted,\n  COUNT(DISTINCT CASE WHEN event_name = 'purchase' THEN user_id END) AS bought\nFROM events;", ord: false},
{id: 's8', lvl: 'JOIN', t: 'Пользователи без заказов', d: 'Сколько пользователей не сделали ни одного заказа (в любом статусе)? Одна колонка: users.', h: 'LEFT JOIN users → orders и условие o.order_id IS NULL. Или NOT IN с подзапросом.', sol: "SELECT COUNT(*) AS users\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.user_id\nWHERE o.order_id IS NULL;", ord: false},
{id: 's9', lvl: 'Метрики', t: 'Конверсия в покупку по каналам', d: 'Для каждого канала привлечения посчитайте число пользователей и долю (в %, округлить до 1 знака) тех, у кого есть хотя бы один оплаченный заказ. Колонки: channel, users, buyers_pct. Сортировка по channel.', h: 'LEFT JOIN к подзапросу с покупателями или COUNT(DISTINCT CASE ...). Не забудьте 100.0 для дробного деления.', sol: "SELECT u.channel,\n  COUNT(DISTINCT u.user_id) AS users,\n  ROUND(100.0 * COUNT(DISTINCT o.user_id) / COUNT(DISTINCT u.user_id), 1) AS buyers_pct\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.user_id AND o.status = 'paid'\nGROUP BY u.channel\nORDER BY u.channel;", ord: true},
{id: 's10', lvl: 'Метрики', t: 'Лояльные покупатели', d: 'Найдите пользователей с тремя и более оплаченными заказами. Колонки: user_id, orders, revenue. Сортировка по orders по убыванию, затем по user_id.', h: 'GROUP BY user_id и HAVING COUNT(*) >= 3.', sol: "SELECT user_id, COUNT(*) AS orders, SUM(amount) AS revenue\nFROM orders\nWHERE status = 'paid'\nGROUP BY user_id\nHAVING COUNT(*) >= 3\nORDER BY orders DESC, user_id;", ord: true},
{id: 's11', lvl: 'Продвинутый', t: 'Retention D7 по платформам', d: 'Посчитайте retention D7 по платформам: доля пользователей (в %, 1 знак), у которых было событие ровно через 7 дней после регистрации. Учитывайте только тех, кто зарегистрировался не позже 2026-11-08 (иначе 7 дней ещё не прошло). Колонки: platform, users, d7. Сортировка по platform.', h: "LEFT JOIN events с условием e.event_date = DATE(u.signup_date, '+7 day') в ON. В SQLite даты прибавляют функцией DATE(дата, '+7 day').", sol: "SELECT u.platform,\n  COUNT(DISTINCT u.user_id) AS users,\n  ROUND(100.0 * COUNT(DISTINCT e.user_id) / COUNT(DISTINCT u.user_id), 1) AS d7\nFROM users u\nLEFT JOIN events e\n  ON e.user_id = u.user_id\n AND e.event_date = DATE(u.signup_date, '+7 day')\nWHERE u.signup_date <= '2026-11-08'\nGROUP BY u.platform\nORDER BY u.platform;", ord: true},
{id: 's12', lvl: 'Продвинутый', t: 'Первый заказ против повторных', d: 'Сравните средний чек первого оплаченного заказа пользователя и всех последующих оплаченных заказов. Колонки: order_type (\'first\' или \'repeat\'), orders, aov (округлить до целого). Сортировка по order_type.', h: 'CTE с ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY order_date, order_id), затем CASE WHEN n = 1.', sol: "WITH numbered AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY order_date, order_id) AS n\n  FROM orders\n  WHERE status = 'paid'\n)\nSELECT CASE WHEN n = 1 THEN 'first' ELSE 'repeat' END AS order_type,\n  COUNT(*) AS orders,\n  ROUND(AVG(amount)) AS aov\nFROM numbered\nGROUP BY order_type\nORDER BY order_type;", ord: true},
{id: 's13', lvl: 'Продвинутый', t: 'Дни между заказами', d: 'Посчитайте среднее число дней между последовательными оплаченными заказами одного пользователя (по всем парам «заказ и предыдущий заказ»), округлив до 1 знака. Одна колонка: avg_days.', h: 'LAG(order_date) OVER (PARTITION BY user_id ORDER BY order_date, order_id), разница дат в SQLite: julianday(a) - julianday(b).', sol: "WITH g AS (\n  SELECT user_id, order_date,\n    LAG(order_date) OVER (PARTITION BY user_id ORDER BY order_date, order_id) AS prev\n  FROM orders\n  WHERE status = 'paid'\n)\nSELECT ROUND(AVG(julianday(order_date) - julianday(prev)), 1) AS avg_days\nFROM g\nWHERE prev IS NOT NULL;", ord: false}
]
};
