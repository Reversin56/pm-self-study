/* Widgets for the module "Math for ML and AI: intuition" */
(() => {
const {esc, clamp, rng, num, money, slider, fitW, lineChart, legend, fitCanvas, invPhi, Phi, pct, stats, chips} = WH;

/* =============== 1. Embedding map and cosine similarity =============== */
const EMB = [
  ['яблоко', 'Еда', 20, 0.9], ['груша', 'Еда', 26, 0.6], ['банан', 'Еда', 12, 0.75], ['салат', 'Еда', 38, 0.5],
  ['кофе', 'Напитки', 68, 0.85], ['чай', 'Напитки', 76, 0.55], ['какао', 'Напитки', 58, 0.7],
  ['самокат', 'Транспорт', 150, 0.8], ['велосипед', 'Транспорт', 160, 0.55], ['такси', 'Транспорт', 172, 0.9], ['метро', 'Транспорт', 182, 0.65],
  ['кредит', 'Финансы', 248, 0.9], ['вклад', 'Финансы', 262, 0.6], ['ипотека', 'Финансы', 232, 0.72],
  ['бег', 'Спорт', 318, 0.85], ['йога', 'Спорт', 334, 0.55], ['футбол', 'Спорт', 300, 0.68]
].map(([w, g, a, r]) => ({w, g, x: r * Math.cos(a * Math.PI / 180), y: r * Math.sin(a * Math.PI / 180)}));
/* labels that would hit a neighbour or the edge: [dx, dy, anchor] */
const LAB = {'яблоко': [0, -.06, 'middle'], 'салат': [-.04, .02, 'end'], 'футбол': [0, .11, 'middle'], 'ипотека': [-.04, .02, 'end']};
const cos = (a, b) => (a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y) || 1);
W.embed = (el, key) => {
  const st = WS[key] = WS[key] || {q: {x: 0.55, y: 0.45, w: 'запрос'}};
  el.innerHTML = `<h5>Карта эмбеддингов</h5><p class="muted" style="margin:0 0 8px">Настоящие эмбеддинги имеют сотни и тысячи измерений, здесь их 2, чтобы было видно. Нажмите на любое место карты или на слово: это будет запрос. Ближайшие по косинусу подсветятся.</p>
<svg id="em-s" viewBox="-1.1 -1.1 2.2 2.2" width="100%" style="display:block;max-height:440px;background:var(--bg);border-radius:10px;cursor:crosshair;touch-action:manipulation" role="img" aria-label="Карта эмбеддингов"></svg><div id="em-r"></div>`;
  const svg = el.querySelector('#em-s');
  const draw = () => {
    const q = st.q, top = EMB.filter(e => e !== q).map(e => [e, cos(q, e), Math.hypot(e.x - q.x, e.y - q.y)]).sort((a, b) => b[1] - a[1]), near = new Set(top.slice(0, 3).map(t => t[0]));
    const eu = top.slice().sort((a, b) => a[2] - b[2])[0][0];
    let g = `<defs><marker id="em-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--acc)"/></marker></defs>
<line x1="-1.05" x2="1.05" y1="0" y2="0" stroke="var(--line)" stroke-width=".006"/><line y1="-1.05" y2="1.05" x1="0" x2="0" stroke="var(--line)" stroke-width=".006"/>`;
    for (const t of top.slice(0, 3)) g += `<line x1="0" y1="0" x2="${t[0].x}" y2="${-t[0].y}" stroke="var(--ok)" stroke-width=".01" opacity=".6"/>`;
    g += `<line x1="0" y1="0" x2="${q.x}" y2="${-q.y}" stroke="var(--acc)" stroke-width=".016" marker-end="url(#em-a)"/>`;
    for (const e of EMB) { const on = near.has(e), me = e === q; g += `<g data-w="${esc(e.w)}" style="cursor:pointer"><circle cx="${e.x}" cy="${-e.y}" r="${me ? .035 : .025}" fill="${me ? 'var(--acc)' : on ? 'var(--ok)' : 'var(--mute)'}"/><text x="${LAB[e.w] ? e.x + LAB[e.w][0] : e.x + .04}" y="${-e.y + (LAB[e.w] ? LAB[e.w][1] : .02)}" text-anchor="${LAB[e.w] ? LAB[e.w][2] : 'start'}" font-size=".075" font-weight="${on || me ? 700 : 400}" fill="var(--ink)">${esc(e.w)}</text></g>`; }
    if (!EMB.includes(q)) g += `<circle cx="${q.x}" cy="${-q.y}" r=".035" fill="var(--acc)"/>`;
    svg.innerHTML = g;
    el.querySelector('#em-r').innerHTML = `<table class="res"><thead><tr><th>Ближайшие к «${esc(q.w)}»</th><th>Косинус</th></tr></thead><tbody>${top.slice(0, 5).map(t => `<tr><td>${esc(t[0].w)} <span class="muted">(${esc(t[0].g)})</span></td><td>${num(t[1], 3)}</td></tr>`).join('')}</tbody></table>
<div class="why">Косинус смотрит на направление вектора, а не на длину: 1 значит «смотрят в одну сторону», 0 перпендикулярны, −1 противоположны. Ближайший по обычному расстоянию сейчас «${esc(eu.w)}»${eu === top[0][0] ? ', совпадает с косинусом.' : ', а по косинусу «' + esc(top[0][0].w) + '». Длина вектора часто отражает частоту слова или длину текста, поэтому для смысла берут косинус.'} Так работают семантический поиск, RAG и рекомендации «похожие товары».</div>`;
  };
  svg.addEventListener('click', e => {
    const t = e.target.closest('[data-w]');
    if (t) { st.q = EMB.find(x => x.w === t.dataset.w); draw(); return; }
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = p.matrixTransform(svg.getScreenCTM().inverse());
    if (Math.hypot(m.x, m.y) < 0.05) return; st.q = {x: m.x, y: -m.y, w: 'запрос'}; draw();
  });
  draw();
};

/* =============== 2. Dot product recommender =============== */
const neg = v => v < 0 ? `(${num(v, 1)})` : num(v, 1);
const DIMS = ['Экшен', 'Комедия', 'Романтика'];
const MOVIES = [['Погоня в Токио', [2, 0.5, -1]], ['Свадебный переполох', [-1, 2, 1.5]], ['Последний рубеж', [2, -1, 0]], ['Летний роман', [-1.5, 0.5, 2]], ['Шпионы на пенсии', [1, 1.5, 0]], ['Ночной патруль', [1.5, 1, 0.5]], ['Письма из прошлого', [-1, -0.5, 2]], ['Стендап-тур', [-1, 2, -1]]];
W.dotrec = (el, key) => {
  const st = WS[key] = WS[key] || {u: [1.5, 1, -0.5]};
  el.innerHTML = `<h5>Рекомендации через скалярное произведение</h5><p class="muted" style="margin:0 0 8px">У каждого фильма вектор признаков, у пользователя вектор вкусов. Оценка = сумма попарных произведений. В реальных системах эти векторы модель выучивает сама из истории просмотров.</p>
${DIMS.map((d, i) => slider('dr-' + i, 'Вкус пользователя: ' + d, -2, 2, 0.5, st.u[i], v => num(+v, 1))).join('')}<div id="dr-r"></div>`;
  const calc = () => {
    const sc = MOVIES.map(([t, v]) => [t, v, v.reduce((s, x, i) => s + x * st.u[i], 0)]).sort((a, b) => b[2] - a[2]), mx = Math.max(...sc.map(s => Math.abs(s[2])), 1);
    const [t0, v0, s0] = sc[0];
    el.querySelector('#dr-r').innerHTML = `<div class="bars">${sc.map(([t, v, s]) => `<div><span>${esc(t)}<br><small class="muted">[${v.map(x => num(x, 1)).join('; ')}]</small></span><i style="width:${clamp(Math.abs(s) / mx * 100, 2, 100)}%;${s < 0 ? 'background:var(--mute)' : ''}">${num(s, 2)}</i></div>`).join('')}</div>
<p class="formula">«${esc(t0)}»: ${v0.map((x, i) => `${neg(st.u[i])} × ${neg(x)}`).join(' + ')} = ${num(s0, 2)}</p>
<div class="why">Скалярное произведение большое, когда большие значения совпадают по знаку. Это та же операция, что внутри нейрона (входы × веса) и в механизме внимания трансформера (запрос × ключ). Если векторы нормировать, получится косинусная близость из прошлого урока.</div>`;
  };
  el.addEventListener('input', e => { const m = e.target.id.match(/^dr-(\d)$/); if (!m) return; st.u[+m[1]] = +e.target.value; el.querySelector('#' + e.target.id + '-o').textContent = num(st.u[+m[1]], 1); calc(); });
  calc();
};

/* =============== 3. Base rates and Bayes =============== */
W.baserate = (el, key) => {
  const st = WS[key] = WS[key] || {pr: 2, se: 90, sp: 95};
  const PR = [0.1, 0.5, 1, 2, 5, 10, 20, 30, 50], SP = [80, 90, 95, 98, 99, 99.5, 99.9];
  el.innerHTML = `<h5>Теорема Байеса на 1000 транзакциях</h5><p class="muted" style="margin:0 0 8px">Антифрод-модель. Чувствительность: какую долю мошенников она ловит. Специфичность: какую долю честных не трогает. Сколько срабатываний окажутся настоящим мошенничеством?</p>
${slider('br-pr', 'Доля мошенничества среди транзакций', 0, PR.length - 1, 1, PR.indexOf(st.pr), i => PR[i] + '%')}
${slider('br-se', 'Чувствительность (recall)', 50, 99, 1, st.se, v => v + '%')}
${slider('br-sp', 'Специфичность', 0, SP.length - 1, 1, SP.indexOf(st.sp), i => SP[i] + '%')}
<div id="br-r"></div>`;
  const calc = () => {
    const N = 1000, pos = st.pr / 100 * N, tp = pos * st.se / 100, fn = pos - tp, fpE = (N - pos) * (1 - st.sp / 100), ppv = tp / (tp + fpE || 1);
    const cTP = Math.round(tp), cFN = Math.round(pos) - cTP, cFP = Math.round(fpE), cells = [];
    for (let i = 0; i < N; i++) cells.push(i < cTP ? 'tp' : i < cTP + cFN ? 'fn' : i < cTP + cFN + cFP ? 'fp' : 'tn');
    const col = {tp: 'var(--acc)', fn: 'var(--bad)', fp: 'var(--ink)', tn: 'var(--line)'};
    const g = cells.map((c, i) => `<rect x="${(i % 50) * 12.8}" y="${Math.floor(i / 50) * 12.8}" width="10.8" height="10.8" rx="2" fill="${col[c]}"${c === 'fn' ? ' opacity=".55"' : ''}/>`).join('');
    el.querySelector('#br-r').innerHTML = `<svg viewBox="0 0 640 256" width="100%" style="display:block;margin-top:8px" aria-hidden="true">${g}</svg>
${legend([['var(--acc)', `Пойманные мошенники: ${cTP}`], ['var(--bad)', `Пропущенные: ${cFN}`], ['var(--ink)', `Ложные тревоги: ${cFP}`], ['var(--line)', 'Честные без тревоги']])}
${stats([[pct(ppv), 'срабатываний это настоящий фрод (precision)'], [cTP + cFP, 'срабатываний на 1000 транзакций'], [pct(st.se / 100, 0), 'мошенников поймано']])}
<div class="why">${ppv < 0.5 ? `<b class="no">Большинство тревог ложные</b>, хотя модель «точная на ${st.sp}%». Когда событие редкое, честных транзакций так много, что даже маленький процент ошибок на них перевешивает. ` : '<b class="ok">Большинство тревог настоящие.</b> '}Формула Байеса: P(фрод | тревога) = P(тревога | фрод) × P(фрод) / P(тревога). Для PM вывод: при редких событиях заранее считайте, сколько ложных срабатываний увидят пользователи и поддержка.</div>`;
  };
  el.addEventListener('input', e => { const m = e.target.id.match(/^br-(\w+)$/); if (!m) return; const v = +e.target.value; st[m[1]] = m[1] === 'pr' ? PR[v] : m[1] === 'sp' ? SP[v] : v; el.querySelector('#' + e.target.id + '-o').textContent = st[m[1]] + '%'; calc(); });
  calc();
};

/* =============== 4. Softmax, temperature, top-p =============== */
const CTX = [
  ['Столица Франции это', [['Париж', 9], ['город', 5.6], ['Лион', 4.6], ['красивый', 4.2], ['не', 3.5], ['Марсель', 3.2]]],
  ['Назовём новую кофейню', [['«Зерно»', 4.2], ['«Утро»', 4], ['«Пенка»', 3.8], ['«Бариста»', 3.6], ['«Ковчег»', 3.1], ['«Луна»', 3], ['«Синтаксис»', 2.4]]],
  ['Клиент пишет: «Где мой заказ?». Ответ начинается со слова', [['Здравствуйте', 6], ['Извините', 5.2], ['Ваш', 4.6], ['Заказ', 4.1], ['Спасибо', 3.3], ['Привет', 2]]]
];
W.softmax = (el, key) => {
  const st = WS[key] = WS[key] || {c: 0, T: 1, p: 1, gen: [], seed: 1};
  el.innerHTML = `<h5>Софтмакс, температура и top-p</h5><p class="muted" style="margin:0 0 8px">Модель выдаёт для каждого следующего токена число (логит). Софтмакс превращает логиты в вероятности, потом из них выбирают токен.</p>
<div id="sm-ctx"></div>
${slider('sm-T', 'Температура', 0.1, 2, 0.1, st.T, v => num(+v, 1))}
${slider('sm-p', 'top-p (оставляем самые вероятные, пока их сумма не дойдёт до p)', 0.5, 1, 0.05, st.p, v => num(+v, 2))}
<div id="sm-r"></div><div class="row"><button class="btn sm acc" id="sm-go">Сгенерировать 10 раз</button></div><div id="sm-g"></div>`;
  const probs = () => { const L = CTX[st.c][1], z = L.map(([, l]) => l / st.T), mx = Math.max(...z), e = z.map(v => Math.exp(v - mx)), s = e.reduce((a, b) => a + b, 0); const p = e.map(v => v / s);
    const ord = p.map((v, i) => i).sort((a, b) => p[b] - p[a]); let cum = 0; const keep = new Set(); for (const i of ord) { keep.add(i); cum += p[i]; if (cum >= st.p - 1e-9) break; }
    const ks = [...keep].reduce((a, i) => a + p[i], 0); return L.map(([w, l], i) => ({w, l, p: p[i], q: keep.has(i) ? p[i] / ks : 0})); };
  const calc = () => {
    el.querySelector('#sm-ctx').innerHTML = chips('c', CTX.map((c, i) => [i, c[0] + ' …']), st.c);
    const P = probs();
    el.querySelector('#sm-r').innerHTML = `<div class="bars">${P.map(x => `<div><span>${esc(x.w)} <small class="muted">логит ${num(x.l, 1)}</small></span><i style="width:${clamp(x.q * 100, 1, 100)}%;${x.q ? '' : 'background:var(--line);color:var(--mute)'}">${x.q ? pct(x.q) : 'отсечён top-p'}</i></div>`).join('')}</div>
<p class="formula">p(токен) = e<sup>логит / T</sup> / Σ e<sup>логит / T</sup></p>`;
    el.querySelector('#sm-g').innerHTML = st.gen.length ? `<div class="chips">${st.gen.map(w => `<span class="chip">${esc(w)}</span>`).join('')}</div>` : '';
    el.querySelector('#sm-g').insertAdjacentHTML('beforeend', `<div class="why">${st.T < 0.4 ? 'Низкая температура: почти всегда самый вероятный токен. Хорошо для извлечения данных и классификации.' : st.T > 1.4 ? 'Высокая температура: распределение выравнивается, растёт шанс странных вариантов. Для фактов опасно, для мозгового штурма иногда полезно.' : 'Средняя температура: баланс между предсказуемостью и разнообразием.'} Top-p отрезает длинный хвост маловероятных токенов, даже если температура высокая.</div>`);
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { st.c = +b.dataset.c; st.gen = []; calc(); return; }
    if (e.target.id === 'sm-go') { const P = probs(), r = rng(st.seed++ * 7919); st.gen = Array.from({length: 10}, () => { let u = r(), i = 0; for (; i < P.length - 1; i++) { u -= P[i].q; if (u <= 0) break; } return P[i].w; }); calc(); } });
  el.addEventListener('input', e => { const m = e.target.id.match(/^sm-(T|p)$/); if (!m) return; st[m[1]] = +e.target.value; el.querySelector('#' + e.target.id + '-o').textContent = num(st[m[1]], m[1] === 'T' ? 1 : 2); st.gen = []; calc(); });
  calc();
};

/* =============== 5. Loss functions =============== */
const DELIV = [25, 28, 30, 31, 33, 35, 36, 38, 40];
W.losses = (el, key) => {
  const st = WS[key] = WS[key] || {tab: 'log', y: 1, p: 0.8, out: false};
  const render = () => {
    el.innerHTML = `<h5>Что на самом деле оптимизирует модель</h5>${chips('t', [['log', 'Log loss (классификация)'], ['reg', 'MSE и MAE (регрессия)']], st.tab)}<div id="ls-b"></div>`;
    const b = el.querySelector('#ls-b');
    if (st.tab === 'log') {
      b.innerHTML = `<p class="muted" style="margin:4px 0 8px">Модель оценивает вероятность, что письмо спам. Log loss = −log(вероятность, которую модель дала правильному ответу).</p>
<div class="row"><span>Правильный ответ:</span>${chips('y', [[1, 'спам'], [0, 'не спам']], st.y)}</div>${slider('ls-p', 'Модель говорит: вероятность спама', 0.01, 0.99, 0.01, st.p, v => pct(+v, 0))}<div id="ls-r"></div>`;
    } else {
      b.innerHTML = `<p class="muted" style="margin:4px 0 8px">Время доставки 9 заказов, минут. Модель без признаков должна выбрать одно число-прогноз для всех. Какое число лучшее, зависит от функции потерь.</p>
<div class="row"><button class="chip ${st.out ? 'on' : ''}" data-o="1">+ заказ, который ехал 180 минут (пробка, ДТП)</button></div><div id="ls-r"></div>`;
    }
    calc();
  };
  const calc = () => {
    const r = el.querySelector('#ls-r'); if (!r) return;
    if (st.tab === 'log') {
      const pc = st.y ? st.p : 1 - st.p, L = -Math.log(pc), G = 98, xs = Array.from({length: G + 1}, (v, i) => 0.01 + 0.98 * i / G);
      r.innerHTML = stats([[num(L, 3), 'log loss на этом примере'], [pct(pc, 0), 'вероятность правильного ответа'], [num((1 - pc) ** 2, 3), 'Brier score (квадрат ошибки)']]) +
        lineChart({h: 190, series: [{v: xs.map(x => -Math.log(st.y ? x : 1 - x)), c: 'var(--acc)'}], yMin: 0, yMax: 4.6, n: G + 1, xl: i => pct(xs[i], 0), ticks: 10, marks: [{i: Math.round((st.p - 0.01) / 0.98 * G), t: 'сейчас'}]}) +
        `<div class="why">${pc < 0.1 ? '<b class="no">Уверенная ошибка стоит очень дорого.</b> ' : ''}Log loss почти не штрафует за 80% вместо 100%, но резко растёт, когда модель уверенно ошибается. Поэтому модели, обученные на log loss, обычно выдают осмысленные вероятности (калибровка), и порог можно выбрать под бизнес-задачу.</div>`;
    } else {
      const a = DELIV.concat(st.out ? [180] : []), m = a.reduce((s, v) => s + v, 0) / a.length, s = a.slice().sort((x, y) => x - y), med = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
      const cs = Array.from({length: 61}, (v, i) => 20 + i * (st.out ? 2 : 0.5)), mse = c => a.reduce((t, v) => t + (v - c) ** 2, 0) / a.length, mae = c => a.reduce((t, v) => t + Math.abs(v - c), 0) / a.length;
      const nm = v => v.map((x, i, arr) => x / Math.max(...arr));
      r.innerHTML = stats([[num(m, 1) + ' мин', 'лучший прогноз по MSE = среднее'], [num(med, 1) + ' мин', 'лучший прогноз по MAE = медиана'], [st.out ? num(m - DELIV.reduce((t, v) => t + v, 0) / DELIV.length, 1) + ' мин' : '0', 'насколько выброс сдвинул MSE-прогноз']]) +
        lineChart({h: 180, series: [{v: nm(cs.map(mse)), c: 'var(--acc)'}, {v: nm(cs.map(mae)), c: 'var(--ink)'}], yMin: 0, yMax: 1, fmt: () => '', n: cs.length, xl: i => cs[i], ticks: 10}) +
        legend([['var(--acc)', 'MSE в зависимости от прогноза (нормировано)'], ['var(--ink)', 'MAE']]) +
        `<div class="why">MSE возводит ошибки в квадрат, поэтому один выброс тянет прогноз к себе. MAE устойчивее. Продуктовый вопрос: что хуже для пользователя, редкая большая ошибка или частые маленькие? Ответ определяет функцию потерь. А для бизнеса важна не она, а метрика вроде «доля заказов, приехавших позже обещанного».</div>`;
    }
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-t],[data-y],[data-o]'); if (!b) return; if (b.dataset.t) { st.tab = b.dataset.t; render(); return; } if (b.dataset.y) { st.y = +b.dataset.y; el.querySelectorAll('[data-y]').forEach(x => x.classList.toggle('on', +x.dataset.y === st.y)); } if (b.dataset.o) { st.out = !st.out; b.classList.toggle('on', st.out); } calc(); });
  el.addEventListener('input', e => { if (e.target.id !== 'ls-p') return; st.p = +e.target.value; el.querySelector('#ls-p-o').textContent = pct(st.p, 0); calc(); });
  render();
};

/* =============== 6. Gradient descent in 2D =============== */
W.grad2d = (el, key) => {
  const st = WS[key] = WS[key] || {k: 10, lr: 0.16, path: [[-2.3, 1.2]], mom: false};
  const LR = [0.01, 0.03, 0.05, 0.08, 0.12, 0.16, 0.2];
  el.innerHTML = `<h5>Градиентный спуск по двум весам</h5><p class="muted" style="margin:0 0 8px">Цвет это значение функции потерь для пары весов (w₁, w₂): чем светлее, тем меньше ошибка. Нажмите на карту, чтобы выбрать старт. Стрелка показывает антиградиент, направление самого быстрого спуска.</p>
<canvas id="g2-c" style="cursor:crosshair"></canvas>
${slider('g2-k', 'Вытянутость «оврага»', 1, 15, 1, st.k)}
${slider('g2-lr', 'Learning rate', 0, LR.length - 1, 1, LR.indexOf(st.lr), i => LR[i])}
<div class="row"><button class="btn sm" id="g2-s">Шаг</button><button class="btn sm acc" id="g2-r">30 шагов</button><button class="chip ${st.mom ? 'on' : ''}" id="g2-m">Моментум</button><button class="btn sm ghost" id="g2-0">Сначала</button><span id="g2-i" class="muted"></span></div><div id="g2-n"></div>`;
  const cv = el.querySelector('#g2-c'), R = 3, C = [0.6, -0.4];
  const f = (x, y) => 0.5 * ((x - C[0]) ** 2 + st.k * (y - C[1]) ** 2), gr = (x, y) => [x - C[0], st.k * (y - C[1])];
  let vel = [0, 0];
  const draw = () => {
    const {ctx, w, h} = fitCanvas(cv, Math.min(360, cv.clientWidth * 0.75)), S = 90, img = document.createElement('canvas'); img.width = S; img.height = Math.round(S * h / w);
    const ic = img.getContext('2d'), id = ic.createImageData(img.width, img.height), dark = WH.isDark(), Rx = R, Ry = R * h / w, mx = f(-Rx, Ry);
    for (let j = 0; j < img.height; j++) for (let i = 0; i < S; i++) { const x = -Rx + 2 * Rx * i / (S - 1), y = Ry - 2 * Ry * j / (img.height - 1), v = Math.sqrt(f(x, y) / mx), band = Math.floor(v * 12) % 2 ? 0.86 : 1, o = (j * S + i) * 4;
      const t = clamp(v, 0, 1) * band; if (dark) { id.data[o] = 30 + 200 * t; id.data[o + 1] = 22 + 60 * t; id.data[o + 2] = 18 + 30 * t; } else { id.data[o] = 255; id.data[o + 1] = 245 - 125 * t; id.data[o + 2] = 235 - 175 * t; } id.data[o + 3] = 255; }
    ic.putImageData(id, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(img, 0, 0, w, h);
    const X = x => (x + Rx) / (2 * Rx) * w, Y = y => (Ry - y) / (2 * Ry) * h, ink = WH.color('--ink');
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); st.path.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X(clamp(p[0], -9, 9)), Y(clamp(p[1], -9, 9)))); ctx.stroke();
    ctx.fillStyle = ink; st.path.forEach(p => { ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 2.5, 0, 7); ctx.fill(); });
    ctx.fillStyle = WH.color('--ok'); ctx.beginPath(); ctx.arc(X(C[0]), Y(C[1]), 6, 0, 7); ctx.fill();
    const [px, py] = st.path[st.path.length - 1], g = gr(px, py), gl = Math.hypot(...g) || 1;
    if (Math.abs(px) < Rx && Math.abs(py) < Ry && gl > 1e-3) { const ax = X(px) - g[0] / gl * 40, ay = Y(py) + g[1] / gl * 40; ctx.strokeStyle = WH.color('--acc'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(px), Y(py)); ctx.lineTo(ax, ay); ctx.stroke(); }
    const L = f(px, py), div = !isFinite(L) || L > 1e4 || Math.abs(px) > 9 || Math.abs(py) > 9;
    el.querySelector('#g2-i').textContent = `шагов: ${st.path.length - 1}, потери: ${div ? 'улетели' : num(L, 4)}`;
    el.querySelector('#g2-n').innerHTML = `<div class="why">${div || st.lr * st.k > 2 ? '<b class="no">Learning rate слишком большой для крутого направления:</b> по w₂ шаги перелетают дно и раскачиваются. ' : st.k > 6 && !st.mom ? 'В вытянутом овраге спуск зигзагом идёт поперёк и медленно ползёт вдоль. ' : ''}Градиент это вектор из производных по каждому весу: насколько вырастут потери, если чуть-чуть увеличить этот вес. Моментум накапливает скорость вдоль постоянного направления и гасит зигзаги, на этой идее построен оптимизатор Adam. В нейросети таких весов миллиарды, но принцип тот же.</div>`;
  };
  const step = n => { for (let i = 0; i < n; i++) { const [x, y] = st.path[st.path.length - 1]; if (!isFinite(x) || Math.abs(x) > 1e3 || Math.abs(y) > 1e3) break; const g = gr(x, y);
    vel = st.mom ? [0.8 * vel[0] - st.lr * g[0], 0.8 * vel[1] - st.lr * g[1]] : [-st.lr * g[0], -st.lr * g[1]]; st.path.push([x + vel[0], y + vel[1]]); } draw(); };
  cv.addEventListener('click', e => { const b = cv.getBoundingClientRect(), Ry = R * b.height / b.width; st.path = [[-R + 2 * R * (e.clientX - b.left) / b.width, Ry - 2 * Ry * (e.clientY - b.top) / b.height]]; vel = [0, 0]; draw(); });
  el.addEventListener('input', e => { if (e.target.id === 'g2-k') { st.k = +e.target.value; el.querySelector('#g2-k-o').textContent = st.k; } else if (e.target.id === 'g2-lr') { st.lr = LR[+e.target.value]; el.querySelector('#g2-lr-o').textContent = st.lr; } else return; st.path = [st.path[0]]; vel = [0, 0]; draw(); });
  el.querySelector('#g2-s').onclick = () => step(1); el.querySelector('#g2-r').onclick = () => step(30);
  el.querySelector('#g2-m').onclick = e => { st.mom = !st.mom; e.target.classList.toggle('on', st.mom); st.path = [st.path[0]]; vel = [0, 0]; draw(); };
  el.querySelector('#g2-0').onclick = () => { st.path = [st.path[0]]; vel = [0, 0]; draw(); };
  draw();
  if (window.ResizeObserver) { let w0 = cv.clientWidth; new ResizeObserver(() => { if (cv.isConnected && Math.abs(cv.clientWidth - w0) > 2) { w0 = cv.clientWidth; draw(); } }).observe(cv); }
};

/* =============== 7. Confidence for eval results =============== */
W.evalci = (el, key) => {
  const st = WS[key] = WS[key] || {a: 82, b: 86, n: 100};
  const NS = [20, 50, 100, 200, 500, 1000, 3000];
  el.innerHTML = `<h5>Модель B лучше модели A на eval-датасете?</h5><p class="muted" style="margin:0 0 8px">Доля правильных ответов двух версий AI-фичи на одном и том же наборе примеров. Насколько можно верить разнице?</p>
${slider('ev-a', 'Модель A, доля верных', 50, 99, 1, st.a, v => v + '%')}
${slider('ev-b', 'Модель B, доля верных', 50, 99, 1, st.b, v => v + '%')}
${slider('ev-n', 'Примеров в датасете', 0, NS.length - 1, 1, NS.indexOf(st.n), i => NS[i])}<div id="ev-r"></div>`;
  const calc = () => {
    const a = st.a / 100, b = st.b / 100, n = st.n, sa = Math.sqrt(a * (1 - a) / n), sb = Math.sqrt(b * (1 - b) / n), d = b - a, sd = Math.sqrt(sa * sa + sb * sb), z = d / sd, p = 2 * (1 - Phi(Math.abs(z)));
    const need = d ? Math.ceil((1.96 + 0.84) ** 2 * (a * (1 - a) + b * (1 - b)) / (d * d)) : Infinity;
    const cw = fitW(640), X = v => 30 + (v - 0.45) / 0.55 * (cw - 60), bar = (v, s, c, y, t) => `<line x1="${X(clamp(v - 1.96 * s, 0.45, 1))}" x2="${X(clamp(v + 1.96 * s, 0.45, 1))}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="8" stroke-linecap="round" opacity=".55"/><circle cx="${X(v)}" cy="${y}" r="7" fill="${c}"/><text x="${X(v)}" y="${y - 12}" font-size="13" text-anchor="middle" font-weight="600" fill="var(--ink)">${t}</text>`;
    el.querySelector('#ev-r').innerHTML = `<svg viewBox="0 0 ${cw} 110" width="100%" style="display:block" aria-hidden="true">${[0.5, 0.6, 0.7, 0.8, 0.9, 1].map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="10" y2="92" stroke="var(--line)"/><text x="${X(v)}" y="106" font-size="12" text-anchor="middle" fill="var(--mute)">${v * 100}%</text>`).join('')}${bar(a, sa, 'var(--mute)', 36, 'A')}${bar(b, sb, 'var(--acc)', 76, 'B')}</svg>
${stats([['±' + num(1.96 * sa * 100, 1) + ' п.п.', '95% интервал для A'], [(d > 0 ? '+' : '') + num(d * 100, 0) + ' п.п., p = ' + (p < 0.001 ? '< 0,001' : num(p, 3)), 'разница B − A'], [isFinite(need) ? money(need) : '—', 'примеров нужно, чтобы надёжно увидеть такую разницу']])}
<div class="why">${p < 0.05 ? '<b class="ok">Разница больше шума.</b>' : '<b class="no">Разница может быть случайной.</b>'} На 50 примерах интервал около ±10 п.п.: улучшение на 4 п.п. там не видно. Поскольку обе модели отвечают на одни и те же примеры, точнее сравнивать попарно: смотреть только примеры, где модели разошлись (тест Макнемара). Перед тем как радоваться новой версии промпта, проверьте, хватает ли примеров.</div>`;
  };
  el.addEventListener('input', e => { const m = e.target.id.match(/^ev-(\w)$/); if (!m) return; const v = +e.target.value; st[m[1]] = m[1] === 'n' ? NS[v] : v; el.querySelector('#' + e.target.id + '-o').textContent = m[1] === 'n' ? st.n : v + '%'; calc(); });
  calc();
};
})();
