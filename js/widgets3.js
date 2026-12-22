/* Widgets for interview prep, soft skills and B2B */
(() => {
const {esc, clamp, num, money, slider} = WH;
D.cls = D.cls || {};

/* =============== Fermi estimation =============== */
const FERMI = [
  {q: 'Сколько чашек кофе в день продают кофейни Москвы?', f: [['Население Москвы', 13000000, 5000000, 20000000, 500000, 'n'], ['Доля тех, кто покупает кофе вне дома в обычный день', 25, 1, 80, 1, 'pct'], ['Чашек в день на такого человека', 1.2, 0.5, 4, 0.1, 'n']], u: 'чашек в день', lo: 2e6, hi: 6e6,
    why: 'Проверка снизу: в Москве порядка 10–15 тыс. точек с кофе. Если каждая продаёт 200–400 чашек в день, выходит 2–6 млн. Две независимые оценки сошлись, значит, порядок верный.'},
  {q: 'Каков объём рынка онлайн-изучения английского для взрослых в России, ₽ в год?', f: [['Взрослых 18–45 лет', 55000000, 20000000, 70000000, 1000000, 'n'], ['Доля изучающих английский', 20, 1, 60, 1, 'pct'], ['Доля готовых платить за онлайн-обучение', 15, 1, 60, 1, 'pct'], ['Средние траты в год, ₽', 6000, 500, 40000, 500, 'n']], u: '₽ в год', lo: 5e9, hi: 2.5e10,
    why: 'Это TAM, весь рынок. Для бизнес-плана дальше считают SAM (до кого реально дотянемся) и SOM (какую долю реально возьмём за 2–3 года). Сверка: у крупных игроков выручка в миллиарды рублей.'},
  {q: 'Сколько курьеров нужно сервису доставки еды в городе на 1 млн жителей?', f: [['Жителей', 1000000, 100000, 5000000, 50000, 'n'], ['Доля, кто заказывает через сервис', 10, 1, 50, 1, 'pct'], ['Заказов в неделю на клиента', 1, 0.2, 5, 0.1, 'n'], ['Дней в неделе', 7, 7, 7, 1, 'div'], ['Заказов на курьера за смену', 20, 5, 40, 1, 'div']], u: 'курьеров в день', lo: 400, hi: 1200,
    why: 'Учтите пики: обед и ужин дают большую часть заказов, поэтому в пиковые часы нужно больше курьеров, чем в среднем за день. Хороший ответ на собеседовании упоминает это сам.'}
];
W.fermi = (el, key) => {
  const st = WS[key] = WS[key] || {i: 0, v: FERMI.map(t => t.f.map(f => f[1])), show: false};
  const calc = () => {
    const t = FERMI[st.i], v = st.v[st.i];
    let r = 1; t.f.forEach((f, j) => { const x = f[5] === 'pct' ? v[j] / 100 : v[j]; r = f[5] === 'div' ? r / x : r * x; });
    const chain = t.f.map((f, j) => (j && f[5] === 'div' ? '÷ ' : j ? '× ' : '') + (f[5] === 'pct' ? v[j] + '%' : money(v[j]))).join(' ');
    const ok = r >= t.lo && r <= t.hi;
    el.querySelector('.formula').innerHTML = `${chain} = <b>${money(r)}</b> ${esc(t.u)}`;
    el.querySelector('#fwhy').innerHTML = st.show ? `<div class="why"><b class="${ok ? 'ok">В разумном диапазоне.' : 'no">Вне ориентира.'}</b> Ориентир: ${money(t.lo)}–${money(t.hi)} ${esc(t.u)}. ${esc(t.why)}</div>` : '';
    el.querySelector('[data-a="show"]').textContent = st.show ? 'Скрыть проверку' : 'Сравнить с разумным диапазоном';
  };
  const render = () => {
    const t = FERMI[st.i], v = st.v[st.i];
    el.innerHTML = `<h5>Тренажёр оценки (Fermi)</h5>
<div class="chips" style="margin-bottom:10px">${FERMI.map((x, i) => `<button class="chip ${i === st.i ? 'on' : ''}" data-a="t" data-i="${i}">Задача ${i + 1}</button>`).join('')}</div>
<p style="font-weight:600;font-size:17px;margin:0 0 8px">${esc(t.q)}</p>
<p class="muted" style="margin:0 0 8px">Разбейте вопрос на множители, оцените каждый и перемножьте. Двигайте ползунки под свои допущения.</p>
${t.f.map((f, j) => f[2] === f[3] ? '' : slider('fm' + j, esc(f[0]), f[2], f[3], f[4], v[j], x => f[5] === 'pct' ? x + '%' : money(+x))).join('')}
<div class="formula" style="background:var(--bg)"></div>
<div class="row"><button class="btn sm acc" data-a="show"></button></div><div id="fwhy"></div>`;
    calc();
  };
  el.addEventListener('input', e => { const m = e.target.id.match(/^fm(\d+)$/); if (!m) return; const j = +m[1], f = FERMI[st.i].f[j]; st.v[st.i][j] = +e.target.value; el.querySelector('#fm' + j + '-o').textContent = f[5] === 'pct' ? e.target.value + '%' : money(+e.target.value); calc(); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 't') { st.i = +b.dataset.i; st.show = false; render(); } else { st.show = !st.show; calc(); } });
  render();
};

/* =============== STAR answer checker =============== */
W.star = (el, key) => {
  const st = WS[key] = WS[key] || {s: '', t: '', a: '', r: '', res: null};
  const F = [['s', 'S: Ситуация', 'Контекст: компания, продукт, что происходило. Коротко.'], ['t', 'T: Задача', 'Ваша цель и зона ответственности.'], ['a', 'A: Действия', 'Что сделали лично вы, по шагам. Самая длинная часть.'], ['r', 'R: Результат', 'Чем закончилось, в цифрах. Чему научились.']];
  el.innerHTML = `<h5>Соберите ответ по STAR</h5>
<p class="muted" style="margin:0 0 10px">Вопрос: <b>«Расскажите о случае, когда вам пришлось принять решение без достаточных данных».</b> Напишите свой ответ, а тренажёр проверит структуру.</p>
${F.map(([k, l, h]) => `<label style="display:block;margin:8px 0"><b>${l}</b> <span class="muted" style="font-size:13px">${h}</span><textarea data-k="${k}" rows="${k === 'a' ? 4 : 2}" class="ta">${esc(st[k])}</textarea></label>`).join('')}
<div class="row"><button class="btn sm acc" data-a="check">Проверить</button><button class="btn sm ghost" data-a="ex">Показать пример</button></div><div id="stres"></div>`;
  const check = () => {
    const L = k => st[k].trim().length, words = (st.a + ' ' + st.r).toLowerCase();
    const I = (words.match(/(^|[^а-яё])(я|мной|мне|меня)([^а-яё]|$)/g) || []).length, We = (words.match(/(^|[^а-яё])(мы|нам|нас)([^а-яё]|$)/g) || []).length;
    const rows = [
      [F.every(([k]) => L(k) > 20), 'Заполнены все четыре части'],
      [L('a') >= Math.max(L('s'), L('t')), 'Действиям уделено больше места, чем контексту'],
      [I >= We, 'Говорите о своих действиях («я сделал»), а не только «мы»'],
      [/\d/.test(st.r), 'В результате есть цифры: метрика, срок, деньги'],
      [/(научил|вывод|урок|сделал бы|понял)/i.test(st.r), 'Есть вывод: чему научились или что сделали бы иначе'],
      [(L('s') + L('t') + L('a') + L('r')) < 1600, 'Ответ укладывается в 2–3 минуты речи']
    ];
    el.querySelector('#stres').innerHTML = `<div class="why">${rows.map(([ok, t]) => `<div><b class="${ok ? 'ok">✓' : 'no">✗'}</b> ${t}</div>`).join('')}<p class="note">Проверка формальная, она не оценивает смысл. Прочитайте ответ вслух и засеките время.</p></div>`;
  };
  el.addEventListener('input', e => { const k = e.target.dataset.k; if (k) st[k] = e.target.value; });
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'check') check();
    else { Object.assign(st, {s: 'В fintech-стартапе мы запускали кредитную карту, и за две недели до релиза партнёр-банк поменял условия по лимитам.', t: 'Я отвечал за онбординг и должен был решить, запускаться ли в срок с упрощённым сценарием без данных о его конверсии.', a: 'Я собрал три варианта и оценил риски каждого с аналитиком и юристом. Провёл 6 быстрых интервью с клиентами из листа ожидания, чтобы понять, критичен ли лимит. Предложил запуск на 10% трафика с заранее записанными критериями отката и договорился о них с CEO.', r: 'Запустились в срок, конверсия в выпуск карты была 31% против плана 25%, откат не понадобился. Вывод: при нехватке данных я снижаю риск через маленький запуск и заранее согласованные критерии.'});
      el.querySelectorAll('textarea[data-k]').forEach(t => { t.value = st[t.dataset.k]; }); el.querySelector('#stres').innerHTML = ''; }
  });
};

/* =============== Mock interview =============== */
const MOCK = {
  'Product sense': {r: ['Уточнил цель и контекст (компания, продукт, ограничения)', 'Выбрал конкретный сегмент пользователей и обосновал', 'Назвал 2–3 проблемы сегмента и выбрал главную', 'Предложил несколько решений, а не одно', 'Приоритизировал решения по ценности и усилиям', 'Назвал метрику успеха и риски'],
    q: ['Как бы вы улучшили Яндекс Карты?', 'Придумайте продукт для владельцев собак.', 'Как бы вы улучшили опыт ожидания в поликлинике?', 'Спроектируйте приложение для пожилых людей, которые хотят общаться с внуками.', 'Ваш любимый продукт: что бы вы в нём изменили?']},
  'Оценка рынка': {r: ['Уточнил, что именно считаем (единицы, период, география)', 'Разбил на понятные множители', 'Озвучил допущения вслух', 'Проверил результат другим способом или здравым смыслом', 'Объяснил, какие допущения влияют сильнее всего'],
    q: ['Сколько стиральных машин продаётся в России за год?', 'Какова выручка всех автомоек Москвы за месяц?', 'Сколько поисковых запросов «погода» делают в день в России?', 'Оцените рынок онлайн-курсов для PM в России.']},
  'Аналитика': {r: ['Проверил данные: не сломан ли трекинг', 'Уточнил масштаб и сроки падения', 'Разбил метрику на составляющие (воронка, формула)', 'Сегментировал: платформа, версия, регион, канал, новые / старые', 'Проверил внешние факторы: сезонность, конкуренты, праздники', 'Предложил действия и как проверить гипотезу'],
    q: ['DAU упал на 15% за неделю. Ваши действия?', 'Средний чек вырос, а выручка упала. Почему так может быть?', 'Как измерить успех новой функции «Истории» в банковском приложении?', 'Конверсия в регистрацию выросла после редизайна, а retention упал. Что делать?']},
  'Стратегия': {r: ['Описал рынок и ключевых игроков', 'Назвал сильные стороны компании и как их использовать', 'Рассмотрел несколько вариантов, включая «ничего не делать»', 'Учёл риски и экономику', 'Дал чёткую рекомендацию и первые шаги'],
    q: ['Стоит ли маркетплейсу запускать собственный банк?', 'Как ответить на выход сильного конкурента на ваш рынок?', 'Стоит ли сервису такси запускать доставку продуктов?']},
  'Behavioral': {r: ['Ответ по структуре STAR', 'Говорил о своих действиях, а не только «мы»', 'Есть измеримый результат', 'Есть вывод и чему научился', 'Уложился в 2–3 минуты'],
    q: ['Расскажите о провале и чему он вас научил.', 'Расскажите о конфликте с разработчиком или дизайнером.', 'Как вы говорили «нет» важному стейкхолдеру?', 'Расскажите о решении, которое вы приняли на основе данных.', 'Расскажите о самом сложном запуске.']}
};
W.mock = (el, key) => {
  const st = WS[key] = WS[key] || {type: 'Product sense', q: null, min: 5, end: 0, rub: false, ck: {}};
  let timer = null;
  const pick = () => { const qs = MOCK[st.type].q; let q; do { q = qs[Math.floor(Math.random() * qs.length)]; } while (qs.length > 1 && q === st.q); st.q = q; st.end = 0; st.rub = false; st.ck = {}; };
  if (!st.q) pick();
  const left = () => Math.max(0, Math.round((st.end - Date.now()) / 1000));
  const render = () => {
    const m = MOCK[st.type], got = Object.values(st.ck).filter(Boolean).length;
    el.innerHTML = `<h5>Мок-интервью</h5>
<div class="chips" style="margin-bottom:10px">${Object.keys(MOCK).map(k => `<button class="chip ${k === st.type ? 'on' : ''}" data-a="type" data-v="${k}">${k}</button>`).join('')}</div>
<div class="agent-task" style="font-size:19px;font-weight:600">${esc(st.q)}</div>
<div class="row"><label class="sel"><span>Время на ответ</span><select data-a="min">${[2, 3, 5, 10, 15].map(x => `<option ${x === st.min ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
<button class="btn sm acc" data-a="go">${st.end ? 'Заново' : 'Старт таймера'}</button><button class="btn sm ghost" data-a="next">Другой вопрос</button><span class="big" id="mt" style="font-size:44px;font-variant-numeric:tabular-nums">${st.end ? fmtT(left()) : fmtT(st.min * 60)}</span></div>
<p class="note">Отвечайте вслух, как на настоящем собеседовании. Лучше записать себя на диктофон. Потом оцените ответ по критериям.</p>
<button class="btn sm" data-a="rub">${st.rub ? 'Скрыть критерии' : 'Оценить ответ по критериям'}</button>
${st.rub ? `<div class="why">${m.r.map((r, i) => `<label class="ck"><input type="checkbox" data-a="ck" data-i="${i}" ${st.ck[i] ? 'checked' : ''}> ${esc(r)}</label>`).join('')}<p style="margin:8px 0 0"><b>${got} из ${m.r.length}</b> ${got === m.r.length ? 'Отличный ответ.' : got >= m.r.length - 2 ? 'Хорошо, подтяните пропущенное.' : 'Перечитайте урок по этому типу вопросов и попробуйте ещё раз.'}</p></div>` : ''}`;
  };
  const fmtT = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const tick = () => { clearInterval(timer); timer = setInterval(() => { const t = el.querySelector('#mt'); if (!el.isConnected || !t) return clearInterval(timer); const l = left(); t.textContent = fmtT(l); if (!l) { clearInterval(timer); t.style.color = 'var(--bad)'; } }, 500); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT') return; const a = b.dataset.a;
    if (a === 'type') { st.type = b.dataset.v; pick(); render(); }
    else if (a === 'next') { pick(); render(); }
    else if (a === 'go') { st.end = Date.now() + st.min * 60000; render(); tick(); }
    else if (a === 'rub') { st.rub = !st.rub; render(); if (st.end) tick(); }
    else if (a === 'ck') { st.ck[b.dataset.i] = b.checked; render(); if (st.end) tick(); } });
  el.addEventListener('change', e => { if (e.target.dataset.a === 'min') { st.min = +e.target.value; st.end = 0; render(); } });
  render(); if (st.end && left()) tick();
};

/* =============== Generic classify exercise (data in D.cls[key]) =============== */
W.classify = (el, key) => {
  const d = D.cls[key]; if (!d) return;
  const st = WS[key] = WS[key] || {a: d.items.map(() => -1), checked: false};
  const render = () => {
    const ok = d.items.filter((it, i) => st.a[i] === it[1]).length;
    el.innerHTML = `<h5>${esc(d.title)}</h5><p class="muted" style="margin:0 0 10px">${esc(d.intro)}</p>
<div class="uc">${d.items.map((it, i) => { const right = st.a[i] === it[1]; return `<div><b>${i + 1}.</b><span>${esc(it[0])}</span><span><select data-i="${i}" ${st.checked ? 'disabled' : ''}><option value="-1">Выберите…</option>${d.cats.map((c, j) => `<option value="${j}" ${st.a[i] === j ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>${st.checked ? ` <b class="${right ? 'ok' : 'no'}" style="color:var(${right ? '--ok' : '--bad'})">${right ? '✓' : '✗ ' + esc(d.cats[it[1]])}</b>` : ''}</span>${st.checked ? `<p class="note" style="margin:2px 0 0">${esc(it[2])}</p>` : ''}</div>`; }).join('')}</div>
<div class="row">${st.checked ? `<b>${ok} из ${d.items.length}</b><button class="btn sm ghost" data-a="again">Ещё раз</button>` : `<button class="btn sm acc" data-a="check" ${st.a.includes(-1) ? 'disabled' : ''}>Проверить</button>`}</div>`;
  };
  el.addEventListener('change', e => { const i = e.target.dataset.i; if (i != null) { st.a[+i] = +e.target.value; render(); } });
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'check') st.checked = true; else { st.checked = false; st.a = d.items.map(() => -1); } render(); });
  render();
};

/* =============== B2B SaaS metrics =============== */
W.saas = (el, key) => {
  const st = WS[key] = WS[key] || {arr: 100, exp: 20, con: 5, churn: 10, newarr: 40, cac: 600, acv: 1200, gm: 80, margin: -10};
  const F = [['arr', 'ARR на начало года, млн ₽', 10, 1000, 10], ['newarr', 'Новый ARR от новых клиентов за год, млн ₽', 0, 500, 5], ['exp', 'Расширение (апсейл, доп. места), % от ARR', 0, 60, 1], ['con', 'Сокращение (даунгрейд), % от ARR', 0, 30, 1], ['churn', 'Отток клиентов, % ARR', 0, 50, 1], ['acv', 'Средний чек клиента в год, тыс. ₽', 50, 10000, 50], ['cac', 'CAC: затраты на привлечение клиента, тыс. ₽', 10, 10000, 10], ['gm', 'Валовая маржа, %', 30, 95, 1], ['margin', 'Операционная прибыль (EBITDA) маржа, %', -60, 40, 1]];
  el.innerHTML = `<h5>Калькулятор метрик B2B SaaS</h5><p class="muted" style="margin:0 0 10px">Подвигайте параметры и посмотрите, как меняется здоровье бизнеса. Ориентиры условные, они зависят от стадии и сегмента.</p>
<div class="two"><div>${F.map(([k, l, a, b, s]) => slider('sa' + k, l, a, b, s, st[k], v => money(+v))).join('')}</div><div><div class="kpis" id="sak"></div><div id="sat" class="why" style="margin-top:12px"></div></div></div>`;
  const upd = () => {
    const nrr = 100 + st.exp - st.con - st.churn, grr = 100 - st.con - st.churn, end = st.arr * nrr / 100 + st.newarr, growth = (end / st.arr - 1) * 100;
    const payback = st.cac / (st.acv / 12 * st.gm / 100), life = st.churn > 0 ? 100 / st.churn : 20, ltv = st.acv * st.gm / 100 * Math.min(life, 10) * (nrr > 100 ? 1 + (nrr - 100) / 100 * 2 : 1), r40 = growth + st.margin;
    const k = (v, l, good) => `<div class="kpi ${good ? '' : 'warn'}"><b>${v}</b><span>${l}</span></div>`;
    el.querySelector('#sak').innerHTML = k(Math.round(nrr) + '%', 'NRR', nrr >= 100) + k(Math.round(grr) + '%', 'GRR', grr >= 85) + k(num(end, 0), 'ARR на конец года', growth > 0) + k(Math.round(growth) + '%', 'рост ARR', growth >= 20) + k(num(payback, 1) + ' мес.', 'окупаемость CAC', payback <= 18) + k(num(ltv / st.cac, 1), 'LTV : CAC', ltv / st.cac >= 3) + k(Math.round(r40), 'Rule of 40', r40 >= 40);
    const t = [];
    t.push(nrr >= 120 ? 'NRR выше 120%: существующие клиенты растут быстрее, чем уходят. Это признак сильного продукта с расширением.' : nrr >= 100 ? 'NRR выше 100%: даже без новых продаж выручка растёт.' : 'NRR ниже 100%: база клиентов «тает». Сначала разберитесь с оттоком и расширением, потом заливайте продажи.');
    t.push(payback <= 12 ? 'CAC окупается быстрее года, можно активнее инвестировать в продажи.' : payback <= 24 ? 'Окупаемость CAC допустимая для enterprise, но следите за денежным потоком.' : 'CAC окупается слишком долго: пересмотрите каналы, цену или цикл продаж.');
    t.push(r40 >= 40 ? 'Rule of 40 выполняется: рост плюс маржа не меньше 40%.' : 'Rule of 40 не выполняется: нужно либо расти быстрее, либо стать эффективнее.');
    el.querySelector('#sat').innerHTML = t.map(x => '<p style="margin:0 0 6px">' + esc(x) + '</p>').join('') + '<p class="note" style="margin:0">LTV здесь упрощённый: валовая прибыль с клиента за время жизни (не больше 10 лет) с поправкой на расширение.</p>';
  };
  F.forEach(([k]) => el.querySelector('#sa' + k).addEventListener('input', e => { st[k] = +e.target.value; el.querySelector('#sa' + k + '-o').textContent = money(st[k]); upd(); }));
  upd();
};
})();
