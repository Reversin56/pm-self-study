D.modules.push({
id: 'tools', title: 'Инструменты PM', short: 'SQL, продуктовая аналитика, BI, трекеры, Figma, API и AI-инструменты',
lessons: [
{id: 'tl-1', title: 'Какие инструменты сейчас ценятся', min: 6, body: `
<p>Инструменты меняются быстрее, чем навыки. Работодатели ценят не знание конкретной кнопки, а умение <b>самостоятельно достать данные, проверить гипотезу и быстро показать идею</b>. Но некоторые инструменты встречаются в вакансиях постоянно.</p>
<h4>Что чаще всего просят в вакансиях</h4>
<div class="bars">
<div><span>Анализ данных (навык)</span><i style="width:76%">76%</i></div>
<div><span>Требования: PRD, user stories</span><i style="width:63%">63%</i></div>
<div><span>AI/LLM: промпты, агенты, evals</span><i style="width:49%">49%</i></div>
<div><span>A/B-тесты</span><i style="width:45%">45%</i></div>
<div><span>SQL</span><i style="width:39%">39%</i></div>
<div><span>AI-ассистенты</span><i style="width:30%">30%</i></div>
<div><span>API / Postman</span><i style="width:21%">21%</i></div>
<div><span>Jira</span><i style="width:13%">13%</i></div>
<div><span>Figma</span><i style="width:13%">13%</i></div>
<div><span>Amplitude, Mixpanel, PostHog</span><i style="width:11%">11%</i></div>
</div>
<p class="note">Доля из 71 англоязычной вакансии PM, по разбору <a href="https://nextleap.app/blog/hiring-trends/product-manager-skills-2027-what-job-descriptions-ask-for/">NextLeap</a> (2026). На российском рынке, по данным <a href="https://career.habr.com/professions/menedzher-produkta">Хабр Карьеры</a>, SQL упоминается примерно в каждой восьмой вакансии менеджера продукта, чаще в сочетании с Agile, Jira и продуктовой аналитикой.</p>
<h4>Карта инструментов PM</h4>
<table class="stack"><thead><tr><th>Задача</th><th>Инструменты</th></tr></thead><tbody>
<tr><td>Достать и посчитать данные</td><td>SQL (ClickHouse, PostgreSQL, BigQuery), Excel / Google Sheets, Python (Jupyter)</td></tr>
<tr><td>Продуктовая аналитика</td><td>Amplitude, Mixpanel, PostHog, AppMetrica, Яндекс Метрика, Google Analytics 4</td></tr>
<tr><td>Дашборды (BI)</td><td>Yandex DataLens, Superset, Metabase, Tableau, Power BI, Looker</td></tr>
<tr><td>Задачи и бэклог</td><td>Jira, Яндекс Трекер, YouGile, Linear, Asana</td></tr>
<tr><td>Документы и знания</td><td>Confluence, Notion, Google Docs</td></tr>
<tr><td>Дизайн и доски</td><td>Figma, FigJam, Miro</td></tr>
<tr><td>Эксперименты и флаги</td><td>Встроенные A/B-платформы, GrowthBook, LaunchDarkly, Statsig</td></tr>
<tr><td>Техника</td><td>Postman, Swagger, логи, мониторинг ошибок (Sentry)</td></tr>
<tr><td>AI</td><td>ChatGPT, Claude, Gemini; прототипы в Lovable, v0, Cursor, Claude Code; автоматизация в n8n, Make, Zapier</td></tr>
</tbody></table>
<div class="tip"><b>Приоритет для изучения:</b> SQL → продуктовая аналитика и таблицы → один трекер и Figma на уровне пользователя → AI-инструменты для прототипов и автоматизации. Конкретный сервис можно освоить за неделю на новой работе, а SQL и аналитическое мышление нет.</div>`,
q: [
['Какой из технических навыков чаще всего упоминается в вакансиях PM?', ['Знание Photoshop', 'SQL и анализ данных', 'Программирование на C++', 'Администрирование серверов'], 1, 'Анализ данных и SQL стабильно в топе требований к PM.']
]},
{id: 'tl-2', title: 'SQL: основы выборки', min: 10, body: `
<p><b>SQL</b> это язык запросов к базам данных. PM с SQL не ждёт аналитика неделями: сам проверяет гипотезу, смотрит воронку, считает метрику фичи. Решайте задачи в <a href="#sql">SQL-тренажёре</a>: там настоящая база с пользователями, событиями и заказами.</p>
<h4>Структура запроса</h4>
<pre class="formula">SELECT   колонки        -- что показать
FROM     таблица        -- откуда
WHERE    условие        -- фильтр строк
GROUP BY колонки        -- группировка
HAVING   условие        -- фильтр групп
ORDER BY колонка DESC   -- сортировка
LIMIT    10;            -- сколько строк</pre>
<p>Порядок <b>выполнения</b> отличается от порядка записи: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. Поэтому в WHERE нельзя использовать псевдоним из SELECT.</p>
<h4>Фильтры</h4>
<pre class="formula">SELECT user_id, country, platform
FROM users
WHERE country = 'RU'
  AND platform IN ('ios', 'android')
  AND signup_date >= '2026-10-01';</pre>
<ul>
<li><code>=, &lt;&gt;, &gt;, &lt;, &gt;=, &lt;=</code>: сравнения.</li>
<li><code>IN (...)</code>: одно из значений. <code>BETWEEN a AND b</code>: диапазон включительно.</li>
<li><code>LIKE 'promo%'</code>: шаблон строки, <code>%</code> это любые символы.</li>
<li><code>IS NULL / IS NOT NULL</code>: проверка на пустое значение. <code>= NULL</code> не работает!</li>
</ul>
<h4>Агрегаты</h4>
<pre class="formula">SELECT platform,
       COUNT(*)                AS users,
       COUNT(DISTINCT country) AS countries
FROM users
GROUP BY platform
HAVING COUNT(*) > 50
ORDER BY users DESC;</pre>
<ul>
<li><code>COUNT(*)</code> считает строки, <code>COUNT(DISTINCT x)</code> уникальные значения. Для DAU нужен именно DISTINCT user_id.</li>
<li><code>SUM, AVG, MIN, MAX</code>. Агрегаты игнорируют NULL.</li>
<li>Все колонки в SELECT, кроме агрегатов, должны быть в GROUP BY.</li>
<li><code>WHERE</code> фильтрует строки до группировки, <code>HAVING</code> группы после неё.</li>
</ul>
<h4>CASE: условная логика</h4>
<pre class="formula">SELECT order_id, amount,
  CASE WHEN amount >= 3000 THEN 'крупный'
       WHEN amount >= 1000 THEN 'средний'
       ELSE 'малый' END AS bucket
FROM orders;</pre>`,
q: [
['Чем WHERE отличается от HAVING?', ['HAVING фильтрует строки до группировки, WHERE после', 'WHERE фильтрует строки до группировки, HAVING после', 'WHERE работает с числами, а HAVING с текстом и датами', 'HAVING быстрее, поэтому его лучше ставить вместо WHERE'], 1, 'Фильтр по агрегату (COUNT(*) > 50) возможен только в HAVING.'],
['Как правильно посчитать DAU за день по таблице событий?', ['COUNT(*) по событиям за день', 'COUNT(DISTINCT user_id)', 'COUNT(user_id) по событиям', 'COUNT(DISTINCT event_name)'], 1, 'COUNT(*) посчитает события, а не уникальных пользователей.'],
['Как найти строки, где промокод не указан?', ['WHERE promo = NULL', "WHERE promo = ''", 'WHERE promo IS NULL', 'WHERE NOT promo'], 2, 'Сравнение с NULL через = всегда даёт «неизвестно», нужен IS NULL.']
]},
{id: 'tl-3', title: 'SQL: JOIN, подзапросы и CTE', min: 10, body: `
<h4>JOIN: соединение таблиц</h4>
<pre class="formula">SELECT u.channel, COUNT(o.order_id) AS orders
FROM users u
LEFT JOIN orders o ON o.user_id = u.user_id
GROUP BY u.channel;</pre>
<ul>
<li><b>INNER JOIN</b>: только строки, у которых есть пара в обеих таблицах.</li>
<li><b>LEFT JOIN</b>: все строки левой таблицы, а где пары нет, справа будут NULL. Главный JOIN для продуктовой аналитики: «все пользователи и их заказы, включая тех, у кого заказов нет».</li>
<li><b>FULL JOIN</b>: все строки обеих таблиц.</li>
<li>Осторожно: если у пользователя 5 заказов, после JOIN он превратится в 5 строк. Поэтому после JOIN часто нужен <code>COUNT(DISTINCT ...)</code>.</li>
</ul>
<h4>Подзапросы</h4>
<pre class="formula">SELECT * FROM users
WHERE user_id IN (SELECT user_id FROM orders WHERE status = 'paid');</pre>
<h4>CTE (WITH): читаемые запросы</h4>
<p>CTE позволяет разбить сложный запрос на именованные шаги. Аналитики пишут так почти всегда.</p>
<pre class="formula">WITH buyers AS (
  SELECT user_id, COUNT(*) AS n
  FROM orders WHERE status = 'paid'
  GROUP BY user_id
)
SELECT
  COUNT(*) AS buyers,
  SUM(CASE WHEN n >= 2 THEN 1 ELSE 0 END) AS repeat_buyers
FROM buyers;</pre>
<h4>Частые ошибки</h4>
<ul>
<li>Фильтр по правой таблице в WHERE после LEFT JOIN превращает его в INNER JOIN. Переносите условие в <code>ON</code>.</li>
<li>Деление целых чисел: <code>5/2 = 2</code> во многих СУБД. Умножайте на <code>1.0</code>: <code>100.0 * a / b</code>.</li>
<li>Дубли после JOIN завышают суммы.</li>
</ul>`,
q: [
['Нужно получить всех пользователей, включая тех, у кого нет заказов. Какой JOIN?', ['INNER JOIN users и orders', 'LEFT JOIN от users к orders', 'RIGHT JOIN от users к orders', 'FULL JOIN с фильтром по orders'], 1, 'LEFT JOIN сохраняет все строки левой таблицы.'],
['Почему SELECT 100 * 3 / 4 может вернуть 75, а 3 / 4 * 100 вернуть 0?', ['СУБД округляет результат до целого в конце', 'Целочисленное деление: 3 / 4 = 0', 'Умножение выполняется раньше деления всегда', 'Числа больше 100 переводятся в дробные'], 1, 'Используйте 100.0 * a / b, чтобы получить дробный результат.']
]},
{id: 'tl-4', title: 'SQL для продуктовых метрик', min: 12, body: `
<p>Типовые запросы, которые PM пишет чаще всего. Названия функций дат отличаются между СУБД (PostgreSQL, ClickHouse, SQLite), но логика одна.</p>
<h4>DAU по дням</h4>
<pre class="formula">SELECT event_date, COUNT(DISTINCT user_id) AS dau
FROM events
GROUP BY event_date
ORDER BY event_date;</pre>
<h4>Конверсия воронки</h4>
<pre class="formula">SELECT
  COUNT(DISTINCT CASE WHEN event_name = 'view_item' THEN user_id END) AS viewed,
  COUNT(DISTINCT CASE WHEN event_name = 'add_to_cart' THEN user_id END) AS carted,
  COUNT(DISTINCT CASE WHEN event_name = 'purchase' THEN user_id END) AS bought
FROM events;</pre>
<p>Приём <code>COUNT(DISTINCT CASE WHEN ... THEN user_id END)</code> позволяет посчитать несколько шагов одним запросом.</p>
<h4>Retention D7 по когортам</h4>
<pre class="formula">SELECT u.signup_date AS cohort,
  COUNT(DISTINCT u.user_id) AS size,
  COUNT(DISTINCT e.user_id) AS returned_d7,
  ROUND(100.0 * COUNT(DISTINCT e.user_id) / COUNT(DISTINCT u.user_id), 1) AS d7
FROM users u
LEFT JOIN events e
  ON e.user_id = u.user_id
 AND e.event_date = DATE(u.signup_date, '+7 day')   -- в PostgreSQL: u.signup_date + 7
GROUP BY u.signup_date;</pre>
<h4>Оконные функции</h4>
<p>Считают значения по «окну» строк, не схлопывая их, как GROUP BY.</p>
<pre class="formula">-- номер заказа пользователя: первый, второй...
SELECT user_id, order_date, amount,
  ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY order_date) AS n
FROM orders;

-- выручка нарастающим итогом
SELECT order_date, SUM(amount) OVER (ORDER BY order_date) AS running
FROM orders;</pre>
<ul>
<li><code>ROW_NUMBER, RANK</code>: нумерация внутри группы (первый заказ, топ-3 товара в категории).</li>
<li><code>LAG / LEAD</code>: значение предыдущей или следующей строки (дней между заказами, изменение к прошлому дню).</li>
<li><code>SUM(...) OVER (...)</code>: нарастающие итоги, доли от общего.</li>
</ul>
<div class="tip">Проверяйте себя: посчитайте одну и ту же метрику двумя способами или сверьте с дашбордом. Расхождение почти всегда означает дубли после JOIN или неверный фильтр.</div>`,
q: [
['Какая оконная функция поможет найти первый заказ каждого пользователя?', ['SUM(amount) OVER (PARTITION BY user_id)', 'ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY order_date)', 'COUNT(*) OVER (PARTITION BY user_id ORDER BY order_date ROWS UNBOUNDED PRECEDING)', 'MAX(order_date) OVER (PARTITION BY user_id)'], 1, 'Нумеруем заказы внутри пользователя и берём n = 1.'],
['Чем оконная функция отличается от GROUP BY?', ['Она работает только с датами и сортировкой', 'Считает по группе, но не схлопывает строки', 'Она схлопывает строки, но без GROUP BY', 'Ничем, это просто другой синтаксис'], 1, 'Каждая строка остаётся, а рядом появляется значение по её окну.']
]},
{id: 'tl-5', title: 'Продуктовая аналитика, BI и таблицы', min: 9, body: `
<h4>Системы продуктовой аналитики</h4>
<p><b>Amplitude, Mixpanel, PostHog, AppMetrica</b> собирают события из продукта и позволяют без SQL строить воронки, когорты, retention, пути пользователей и сегменты. PostHog популярен в стартапах (open source, есть записи сессий и feature flags), AppMetrica и Яндекс Метрика распространены в России, GA4 для веба и маркетинга.</p>
<h4>План трекинга (tracking plan)</h4>
<p>Таблица событий, которые размечает разработка. Без него данные превращаются в хаос.</p>
<table class="stack"><thead><tr><th>Событие</th><th>Когда</th><th>Параметры</th></tr></thead><tbody>
<tr><td>signup_completed</td><td>Успешная регистрация</td><td>method, channel</td></tr>
<tr><td>item_viewed</td><td>Открыта карточка товара</td><td>item_id, category, price, source</td></tr>
<tr><td>order_paid</td><td>Оплата подтверждена</td><td>order_id, amount, payment_type, is_first</td></tr>
</tbody></table>
<ul>
<li>Единый стиль имён: <code>объект_действие</code> в прошедшем времени.</li>
<li>Параметры вместо множества похожих событий: одно <code>button_clicked</code> с параметром <code>name</code> лучше десяти событий.</li>
<li>Свойства пользователя (тариф, страна) отдельно от свойств события.</li>
<li>Проверяйте разметку до релиза: включите в Definition of Done.</li>
</ul>
<h4>BI и дашборды</h4>
<p><b>DataLens, Superset, Metabase, Tableau, Power BI</b> строят дашборды поверх SQL-хранилища. Хороший дашборд PM: North Star и 3–5 input-метрик, динамика к прошлому периоду, разбивка по ключевым сегментам, ссылки на определения метрик.</p>
<h4>Excel и Google Sheets</h4>
<ul>
<li><b>Сводные таблицы</b>: быстрые срезы без SQL.</li>
<li><b>XLOOKUP / VLOOKUP / INDEX+MATCH</b>: подтянуть данные из другой таблицы (аналог JOIN).</li>
<li><b>SUMIFS / COUNTIFS</b>: суммы и счёт по условиям.</li>
<li>Финансовые модели: юнит-экономика, прогноз выручки, сценарии «что если».</li>
</ul>`,
q: [
['Что лучше для трекинга кликов по 10 кнопкам на экране?', ['10 событий: по одному на каждую кнопку', 'Одно событие с параметром name', 'Трекать только самую важную кнопку', 'Записывать экран целиком и смотреть видео'], 1, 'Параметры делают схему событий компактной и удобной для анализа.']
]},
{id: 'tl-6', title: 'Трекеры, документы, Figma и API', min: 8, body: `
<h4>Таск-трекеры</h4>
<ul>
<li><b>Jira</b>: стандарт в крупных компаниях. Нужно уметь: эпики, задачи, подзадачи, спринты, доски, фильтры (JQL), связи задач.</li>
<li><b>Яндекс Трекер, YouGile, Kaiten</b>: распространены в России. <b>Linear</b>: быстрый трекер, популярен в стартапах.</li>
<li>Хорошая задача: понятный заголовок, контекст и цель, критерии приёмки, ссылки на макеты и PRD, приоритет.</li>
</ul>
<h4>Документы и база знаний</h4>
<p><b>Confluence, Notion, Google Docs</b>: PRD, решения (decision log), результаты исследований и экспериментов. Ценность в том, чтобы через полгода можно было найти, <b>почему</b> приняли решение.</p>
<h4>Figma для PM</h4>
<ul>
<li>Смотреть и комментировать макеты, переключаться между фреймами, открывать прототип.</li>
<li>Режим разработчика: отступы, цвета, экспорт.</li>
<li>Собрать простой вайрфрейм из готовых компонентов, чтобы объяснить идею.</li>
<li><b>FigJam / Miro</b>: CJM, story mapping, ретро, воркшопы.</li>
</ul>
<h4>Технические основы и API</h4>
<ul>
<li><b>Клиент-сервер</b>: приложение (клиент) отправляет запрос на сервер, тот обращается к базе и возвращает ответ.</li>
<li><b>API</b>: договорённость о том, как системы обмениваются данными. Чаще всего REST: методы <code>GET</code> (получить), <code>POST</code> (создать), <code>PUT/PATCH</code> (изменить), <code>DELETE</code> (удалить).</li>
<li><b>JSON</b>: формат данных в ответах API.</li>
<li><b>Коды ответов</b>: 2xx успех, 4xx ошибка клиента (400 неверный запрос, 401 не авторизован, 404 не найдено), 5xx ошибка сервера.</li>
<li><b>Postman / Swagger</b>: посмотреть документацию API и отправить тестовый запрос самому.</li>
<li><b>Sentry, логи, мониторинг</b>: найти, сколько пользователей затронула ошибка.</li>
</ul>`,
q: [
['Пользователи жалуются, что экран не открывается, API возвращает код 503. Где проблема?', ['На стороне клиента: пользователь ввёл неверные данные', 'На стороне сервера', 'В дизайне', 'В аналитике'], 1, 'Коды 5xx означают ошибку сервера, 4xx ошибку в запросе клиента.']
]},
{id: 'tl-7', title: 'AI-инструменты в работе PM', min: 9, body: `
<p>AI-инструменты стали одним из самых быстрорастущих требований: работодатели ждут, что PM ускоряет с их помощью собственную работу и умеет быстро прототипировать.</p>
<h4>Где AI-ассистенты (ChatGPT, Claude, Gemini) экономят время</h4>
<ul>
<li><b>Исследования</b>: кластеризация сотен отзывов и обращений по темам, черновики гайдов для интервью, суммаризация транскриптов.</li>
<li><b>Документы</b>: первый черновик PRD, user stories и критериев приёмки, release notes, проверка текста на пробелы и противоречия.</li>
<li><b>Аналитика</b>: помощь в написании и отладке SQL, объяснение чужого запроса, анализ выгрузки.</li>
<li><b>Подготовка</b>: прогон презентации, вопросы «от скептичного CFO», роль пользователя для проверки сценария.</li>
</ul>
<h4>Прототипирование: «PM, который строит»</h4>
<ul>
<li><b>Lovable, v0, Bolt</b>: кликабельный прототип или простое веб-приложение из текстового описания за час.</li>
<li><b>Cursor, Claude Code</b>: работа с кодом с помощью AI, внутренние инструменты, скрипты, быстрые эксперименты.</li>
<li><b>Figma AI / Make</b>: генерация макетов и интерактивных прототипов.</li>
<li>Зачем PM: показать идею вместо описания, проверить её на пользователях до разработки, собрать Wizard-of-Oz MVP.</li>
</ul>
<h4>Автоматизация</h4>
<p><b>n8n, Make, Zapier</b>: связать сервисы без программирования. Пример: новые отзывы из стора → LLM классифицирует → сводка в рабочий чат раз в неделю.</p>
<h4>Python для PM (по желанию)</h4>
<p>Базовый Python в Jupyter или Google Colab с библиотекой <b>pandas</b> пригодится для анализа выгрузок, которые неудобно считать в Excel, и для статистики A/B-тестов. С AI-ассистентом порог входа сильно снизился.</p>
<h4>Правила безопасности</h4>
<ul>
<li>Не загружайте во внешние AI-сервисы персональные данные клиентов и конфиденциальные документы без разрешения компании.</li>
<li>Проверяйте факты и цифры: AI может уверенно ошибаться.</li>
<li>Используйте корпоративные версии инструментов, если они есть.</li>
</ul>`,
q: [
['Какое применение AI-ассистента в работе PM наиболее рискованно?', ['Черновик release notes по списку задач', 'Выгрузка с персональными данными в публичный сервис', 'Кластеризация обезличенных отзывов пользователей по темам и тональности', 'Помощь в написании и проверке SQL-запроса'], 1, 'Персональные и конфиденциальные данные требуют разрешений и защищённых инструментов.'],
['Зачем PM уметь делать прототип в Lovable или v0?', ['Чтобы передать прототип в прод вместо разработки', 'Чтобы проверить идею на пользователях до разработки', 'Чтобы не тратить время дизайнера на макеты и согласования экранов', 'Чтобы оценить сроки разработки точнее команды'], 1, 'Прототип за час дешевле любого обсуждения и даёт реальную обратную связь.']
]}
]});

D.extraTerms = (D.extraTerms || []).concat([
['SQL', 'Инструменты', 'Язык запросов к базам данных. Ключевой технический навык PM для самостоятельного анализа.'],
['LEFT JOIN', 'Инструменты', 'Соединение таблиц, сохраняющее все строки левой таблицы, даже если пары справа нет.'],
['GROUP BY', 'Инструменты', 'Группировка строк для подсчёта агрегатов (COUNT, SUM, AVG) по группам.'],
['HAVING', 'Инструменты', 'Фильтр групп после GROUP BY, например HAVING COUNT(*) > 10.'],
['CTE', 'Инструменты', 'Common Table Expression (WITH ...): именованный шаг запроса для читаемости.'],
['Оконная функция', 'Инструменты', 'Функция вида ROW_NUMBER() OVER (PARTITION BY ...), считает по окну строк, не схлопывая их.'],
['Tracking plan', 'Инструменты', 'План трекинга: список событий продукта с условиями отправки и параметрами.'],
['BI', 'Инструменты', 'Business Intelligence: инструменты дашбордов поверх данных (DataLens, Superset, Tableau, Power BI).'],
['Amplitude / Mixpanel / PostHog', 'Инструменты', 'Системы продуктовой аналитики: воронки, когорты, retention, сегменты по событиям.'],
['API', 'Инструменты', 'Интерфейс обмена данными между системами. REST-методы: GET, POST, PUT/PATCH, DELETE.'],
['HTTP-коды', 'Инструменты', '2xx успех, 4xx ошибка клиента (401, 404), 5xx ошибка сервера (500, 503).'],
['JQL', 'Инструменты', 'Язык фильтров задач в Jira.'],
['Vibe coding', 'Инструменты', 'Создание прототипов и приложений через описание задачи AI-инструменту (Lovable, v0, Cursor, Claude Code).'],
['n8n / Make / Zapier', 'Инструменты', 'Сервисы автоматизации, связывающие приложения без программирования.']
]);
