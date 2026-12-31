/* Widgets for the statistics modules: basics for PM and advanced (analyst level) */
(() => {
const {esc, clamp, rng, gauss, num, money, slider, fitW, lineChart, legend} = WH;

/* ---------- math helpers (shared with widgets6 via WH) ---------- */
const erf = x => { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x);
  return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
const invPhi = p => {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
    b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
    c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) return -invPhi(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
};
const pTwo = z => Math.max(0, 2 * (1 - Phi(Math.abs(z))));
const fp = p => p < 0.001 ? '< 0,001' : num(p, 3);
const pct = (v, d = 1) => num(v * 100, d) + '%';
const sgn = v => (v > 0 ? '+' : '') ;
const gamma = (r, k) => {
  if (k < 1) return gamma(r, k + 1) * Math.pow(r() || 1e-12, 1 / k);
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) { let x, v; do { x = gauss(r); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r();
    if (u < 1 - 0.0331 * x ** 4) return d * v; if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; }
};
const betaR = (r, a, b) => { const x = gamma(r, a); return x / (x + gamma(r, b)); };
const lgam = x => { const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgam(1 - x);
  x -= 1; let a = c[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); };
const mean = a => { let s = 0; for (const v of a) s += v; return s / a.length; };
const sd = a => { const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / (a.length - 1)); };
const quant = (a, q) => { const s = Float64Array.from(a).sort(), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
const poisson = (r, l) => { if (l > 30) return Math.max(0, Math.round(l + Math.sqrt(l) * gauss(r))); const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; };
const binom = (r, n, p) => { if (n * p > 20 && n * (1 - p) > 20) return Math.max(0, Math.min(n, Math.round(n * p + Math.sqrt(n * p * (1 - p)) * gauss(r)))); let k = 0; for (let i = 0; i < n; i++) if (r() < p) k++; return k; };

/* histogram as SVG. series: [{data, c, op}] */
const hist = ({data, series, lo, hi, bins = 40, w = 640, h = 190, marks = [], fmt = v => num(v), band}) => {
  w = fitW(w); series = series || [{data, c: 'var(--acc)'}];
  if (lo == null || hi == null) { let a = Infinity, b = -Infinity; for (const s of series) for (const v of s.data) { if (v < a) a = v; if (v > b) b = v; } if (lo == null) lo = a; if (hi == null) hi = b; }
  if (hi - lo < 1e-9) { hi = lo + 1; }
  const P = {l: 12, r: 12, t: 16 + 14 * Math.min(2, marks.length), b: 26}, X = v => P.l + (v - lo) / (hi - lo) * (w - P.l - P.r), bw = (w - P.l - P.r) / bins;
  const counts = series.map(s => { const c = new Array(bins).fill(0); for (const v of s.data) { let i = Math.floor((v - lo) / (hi - lo) * bins); if (i === bins && v <= hi) i = bins - 1; if (i >= 0 && i < bins) c[i]++; } return c; });
  let mx = 1; for (const c of counts) for (const v of c) if (v > mx) mx = v;
  const H = h - P.t - P.b; let g = '';
  if (band) g += `<rect x="${X(band[0])}" y="${P.t}" width="${Math.max(0, X(band[1]) - X(band[0]))}" height="${H}" fill="var(--soft)"/>`;
  counts.forEach((c, si) => c.forEach((v, i) => { if (!v) return; const hh = v / mx * H; g += `<rect x="${(P.l + i * bw + 0.5).toFixed(1)}" y="${(h - P.b - hh).toFixed(1)}" width="${Math.max(0.5, bw - 1).toFixed(1)}" height="${hh.toFixed(1)}" fill="${series[si].c}" opacity="${series[si].op || 0.9}"/>`; }));
  g += `<line x1="${P.l}" x2="${w - P.r}" y1="${h - P.b}" y2="${h - P.b}" stroke="var(--line)"/>`;
  for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; g += `<text x="${X(v)}" y="${h - 7}" text-anchor="${k === 0 ? 'start' : k === 4 ? 'end' : 'middle'}" font-size="12" fill="var(--mute)">${esc(fmt(v))}</text>`; }
  marks.forEach((m, i) => { if (m.x < lo || m.x > hi) return; const x = X(m.x), right = x > w * 0.7; g += `<line x1="${x}" x2="${x}" y1="${P.t - 2}" y2="${h - P.b}" stroke="${m.c || 'var(--ink)'}" stroke-width="2" ${m.dash ? 'stroke-dasharray="4 3"' : ''}/>${m.t ? `<text x="${x + (right ? -4 : 4)}" y="${12 + 14 * (i % 3)}" text-anchor="${right ? 'end' : 'start'}" font-size="12" font-weight="600" fill="${m.c || 'var(--ink)'}">${esc(m.t)}</text>` : ''}`; });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;max-height:${h}px" aria-hidden="true">${g}</svg>`;
};
const stats = items => `<div class="stats">${items.map(([v, t]) => `<div class="stat"><b>${v}</b><span>${t}</span></div>`).join('')}</div>`;
const chips = (name, list, cur) => `<div class="chips" style="margin:8px 0">${list.map(([v, t]) => `<button class="chip ${String(cur) === String(v) ? 'on' : ''}" data-${name}="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
Object.assign(WH, {Phi, invPhi, pTwo, fp, pct, gamma, betaR, lgam, mean, sd, quant, poisson, binom, hist, stats, chips});

/* =============== 1. Distributions =============== */
const DISTS = {
  norm: ['Нормальное', 'Рост людей в см, время ответа стабильного сервиса, ошибки измерений. Симметрично: среднее почти равно медиане.', 'Стандартное отклонение, см', 2, 20, 1, 8],
  binom: ['Биномиальное', 'Сколько из 20 визитов закончились покупкой у каждого пользователя. Сумма событий «да или нет», как конверсия.', 'Конверсия визита, %', 1, 60, 1, 15],
  pois: ['Пуассона', 'Число событий за период: заказов в месяц у клиента, обращений в поддержку в час. Только целые значения от нуля.', 'Среднее число событий λ', 0.5, 15, 0.5, 3],
  logn: ['Логнормальное', 'Средний чек, выручка, время в приложении: длинный правый хвост. Среднее заметно больше медианы.', 'Разброс σ (сила хвоста)', 0.2, 1.6, 0.1, 0.8],
  pareto: ['Степенное (Парето)', 'Продажи товаров, траты «китов», подписчики авторов: немногие дают большую часть суммы. Среднее неустойчиво.', 'Хвост α (меньше значит тяжелее)', 1.1, 3, 0.1, 1.5]
};
W.dist = (el, key) => {
  const st = WS[key] = WS[key] || {d: 'logn', p: {}};
  const render = () => {
    const D0 = DISTS[st.d], pv = st.p[st.d] != null ? st.p[st.d] : D0[6];
    el.innerHTML = `<h5>Как выглядят распределения</h5><p class="muted" style="margin:0 0 6px">3000 случайных значений. Сравните, где среднее, а где медиана.</p>
${chips('d', Object.entries(DISTS).map(([k, v]) => [k, v[0]]), st.d)}
<p style="margin:6px 0">${esc(D0[1])}</p>
${slider('ds-p', D0[2], D0[3], D0[4], D0[5], pv)}
<div id="ds-c"></div><div id="ds-s"></div>`;
    calc();
  };
  const calc = () => {
    const d = st.d, p = st.p[d] != null ? st.p[d] : DISTS[d][6], r = rng(7), N = 3000, a = new Float64Array(N);
    for (let i = 0; i < N; i++) a[i] = d === 'norm' ? 170 + p * gauss(r) : d === 'binom' ? binom(r, 20, p / 100) : d === 'pois' ? poisson(r, p) : d === 'logn' ? 1500 * Math.exp(p * gauss(r)) : 100 / Math.pow(1 - r(), 1 / p);
    const m = mean(a), med = quant(a, 0.5), s = sd(a), hiQ = quant(a, 0.99), disc = d === 'binom' || d === 'pois';
    const srt = Float64Array.from(a).sort(); let top = 0, tot = 0; for (let i = 0; i < N; i++) { tot += srt[i]; if (i >= N * 0.9) top += srt[i]; }
    const lo = disc ? -0.5 : d === 'norm' ? quant(a, 0.001) : 0, hi = disc ? Math.max(...a) + 0.5 : hiQ;
    const f = v => d === 'logn' || d === 'pareto' ? money(v) : num(v, 1);
    el.querySelector('#ds-c').innerHTML = hist({data: a, lo, hi, bins: disc ? Math.round(hi - lo) : 50, marks: [{x: m, t: 'среднее ' + f(m), c: 'var(--acc)'}, {x: med, t: 'медиана ' + f(med), c: 'var(--ink)', dash: true}], fmt: f}) + (disc ? '' : '<p class="note" style="margin:2px 0 0">Самый дальний 1% хвоста на графике обрезан.</p>');
    el.querySelector('#ds-s').innerHTML = stats([[f(m), 'среднее'], [f(med), 'медиана'], [f(s), 'стандартное отклонение']]) +
      `<div class="why">Топ-10% значений дают <b>${pct(top / tot, 0)}</b> суммы. ${top / tot > 0.3 ? 'Хвост тяжёлый: несколько больших значений двигают среднее и сильно мешают A/B-тестам по такой метрике.' : 'Значения распределены довольно равномерно, среднее устойчиво.'}</div>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { st.d = b.dataset.d; render(); } });
  el.addEventListener('input', e => { if (e.target.id !== 'ds-p') return; st.p[st.d] = +e.target.value; el.querySelector('#ds-p-o').textContent = e.target.value; calc(); });
  render();
};

/* =============== 2. Mean vs median and outliers =============== */
const ORDERS = [890, 1200, 1350, 1500, 1650, 1700, 1800, 1950, 2100, 2200, 2300, 2500, 2700, 2900, 3100, 3400, 3900, 4500, 5200];
W.outlier = (el, key) => {
  const st = WS[key] = WS[key] || {whale: false, bug: false};
  const render = () => {
    const a = ORDERS.slice(); if (st.whale) a.push(150000); if (st.bug) a.push(9999999);
    const s = a.slice().sort((x, y) => x - y), n = s.length, cut = Math.max(1, Math.round(n * 0.05));
    const trim = mean(s.slice(cut, n - cut)), cap = quant(s, 0.95), wins = mean(s.map(v => Math.min(v, cap)));
    const cw = fitW(640), X = v => 20 + (Math.log10(v) - 2.5) / (7.2 - 2.5) * (cw - 40);
    const dots = s.map((v, i) => `<circle cx="${X(v).toFixed(1)}" cy="${40 + (i % 3) * 9}" r="6" fill="${v > 20000 ? 'var(--bad)' : 'var(--acc)'}" opacity=".85"/>`).join('');
    const ticks = [[1000, '1 тыс.'], [10000, '10 тыс.'], [100000, '100 тыс.'], [1000000, '1 млн'], [10000000, '10 млн']].map(([v, t]) => `<text x="${X(v)}" y="92" font-size="12" text-anchor="middle" fill="var(--mute)">${t}</text><line x1="${X(v)}" x2="${X(v)}" y1="25" y2="76" stroke="var(--line)"/>`).join('');
    const mk = (v, t, c, y) => `<line x1="${X(v)}" x2="${X(v)}" y1="18" y2="76" stroke="${c}" stroke-width="2"/><text x="${X(v) + 4}" y="${y}" font-size="12" font-weight="600" fill="${c}">${t}</text>`;
    el.innerHTML = `<h5>Среднее, медиана и выбросы</h5><p class="muted" style="margin:0 0 8px">Чеки 19 заказов интернет-магазина. Добавьте один необычный заказ и посмотрите, что станет со статистиками. Шкала логарифмическая.</p>
<div class="row"><button class="chip ${st.whale ? 'on' : ''}" data-t="whale">+ оптовый заказ на 150 000 ₽</button><button class="chip ${st.bug ? 'on' : ''}" data-t="bug">+ баг логирования: 9 999 999 ₽</button></div>
<svg viewBox="0 0 ${cw} 114" width="100%" style="display:block" aria-hidden="true">${ticks}${dots}${mk(mean(s), 'среднее', 'var(--ink)', 14)}${mk(quant(s, 0.5), 'медиана', 'var(--ok)', 109)}</svg>
${stats([[money(mean(s)) + ' ₽', 'среднее'], [money(quant(s, 0.5)) + ' ₽', 'медиана'], [money(trim) + ' ₽', 'усечённое среднее (без 5% с краёв)']])}
${stats([[money(wins) + ' ₽', 'винзоризация: всё выше 95-го перцентиля заменено на него'], [money(quant(s, 0.9)) + ' ₽', '90-й перцентиль'], [n, 'заказов']])}
<div class="why">${st.bug ? '<b class="no">Одна ошибка в данных сделала среднее бессмысленным.</b> Перед анализом всегда смотрите на максимум, минимум и подозрительно круглые значения.' : st.whale ? '<b>Один крупный заказ подвинул среднее, а медиана почти не изменилась.</b> Если в A/B-тесте такой заказ случайно попадёт в одну группу, «победит» она. Поэтому выручку часто винзоризируют или смотрят медиану и перцентили.' : 'Без выбросов среднее и медиана близки. Нажмите кнопки выше.'}</div>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { st[b.dataset.t] = !st[b.dataset.t]; render(); } });
  render();
};

/* =============== 3. Central limit theorem =============== */
W.clt = (el, key) => {
  const st = WS[key] = WS[key] || {n: 30, seed: 1};
  const r0 = rng(42), POP = new Float64Array(20000);
  for (let i = 0; i < POP.length; i++) POP[i] = r0() < 0.7 ? 0 : 1500 * Math.exp(gauss(r0));
  const mu = mean(POP), sig = sd(POP), NS = [1, 2, 5, 10, 30, 100, 300, 1000];
  el.innerHTML = `<h5>Центральная предельная теорема</h5><p class="muted" style="margin:0 0 8px">Выручка на пользователя: 70% ничего не купили, у остальных чек с длинным хвостом. Берём 1000 случайных выборок по n пользователей и считаем среднее в каждой.</p>
<b style="font-size:14px">Исходные данные (одна генеральная совокупность)</b><div id="cl-p"></div>
${slider('cl-n', 'Размер выборки n', 0, NS.length - 1, 1, NS.indexOf(st.n), i => NS[i])}
<div class="row"><button class="btn sm acc" id="cl-go">Ещё 1000 выборок</button></div>
<b style="font-size:14px">Распределение 1000 выборочных средних</b><div id="cl-c"></div><div id="cl-s"></div>`;
  el.querySelector('#cl-p').innerHTML = hist({data: POP, lo: 0, hi: quant(POP, 0.98), bins: 50, h: 130, fmt: money, marks: [{x: mu, t: 'среднее ' + money(mu), c: 'var(--ink)'}]});
  const calc = () => {
    const r = rng(st.seed * 977 + st.n), M = new Float64Array(1000);
    for (let k = 0; k < 1000; k++) { let s = 0; for (let i = 0; i < st.n; i++) s += POP[(r() * POP.length) | 0]; M[k] = s / st.n; }
    const se = sig / Math.sqrt(st.n), lo = st.n < 10 ? 0 : mu - 4.2 * se, hi = st.n < 10 ? quant(M, 0.98) : mu + 4.2 * se;
    el.querySelector('#cl-c').innerHTML = hist({data: M, lo: Math.max(0, lo), hi, bins: 45, fmt: money, marks: [{x: mu, t: 'истинное среднее', c: 'var(--ink)'}]});
    el.querySelector('#cl-s').innerHTML = stats([[money(sig), 'σ одного пользователя'], [money(se), 'стандартная ошибка σ/√n'], [money(sd(M)), 'разброс средних в симуляции']]) +
      `<div class="why">${st.n < 10 ? 'При маленьком n средние повторяют кривую исходных данных. Увеличьте n.' : st.n < 100 ? 'Распределение средних уже похоже на колокол, хотя исходные данные совсем не нормальные. Это и есть ЦПТ.' : '<b class="ok">Колокол.</b> Именно поэтому A/B-тесты на средних работают даже для выручки с длинным хвостом, если выборка большая. Чтобы сузить разброс вдвое, n нужно увеличить вчетверо.'}</div>`;
  };
  el.addEventListener('input', e => { if (e.target.id !== 'cl-n') return; st.n = NS[+e.target.value]; el.querySelector('#cl-n-o').textContent = st.n; calc(); });
  el.querySelector('#cl-go').onclick = () => { st.seed++; calc(); };
  calc();
};

/* =============== 4. Confidence intervals coverage =============== */
W.ci = (el, key) => {
  const st = WS[key] = WS[key] || {n: 500, lvl: 95, seed: 1, tot: 0, cov: 0};
  const P = 0.1;
  el.innerHTML = `<h5>Что значит «95% доверительный интервал»</h5><p class="muted" style="margin:0 0 8px">Истинная конверсия 10% (в жизни её никто не знает). Проводим 50 одинаковых исследований по n пользователей и строим интервал в каждом. Красные интервалы не накрыли правду.</p>
<div class="row"><span>n:</span>${chips('n', [100, 500, 2000, 10000].map(v => [v, money(v)]), st.n)}</div>
<div class="row"><span>Уровень:</span>${chips('l', [80, 90, 95, 99].map(v => [v, v + '%']), st.lvl)}</div>
<div class="row"><button class="btn sm acc" id="ci-go">Ещё 50 исследований</button></div><div id="ci-c"></div><div id="ci-s"></div>`;
  const calc = (add) => {
    const r = rng(st.seed * 131 + st.n + st.lvl), z = invPhi(0.5 + st.lvl / 200), se0 = Math.sqrt(P * (1 - P) / st.n), lo = P - 4 * se0, hi = P + 4 * se0;
    const cw = fitW(640), X = v => 20 + (clamp(v, lo, hi) - lo) / (hi - lo) * (cw - 40); let g = '', cov = 0;
    for (let k = 0; k < 50; k++) {
      const ph = binom(r, st.n, P) / st.n, se = Math.sqrt(Math.max(ph * (1 - ph), 1e-9) / st.n), a = ph - z * se, b = ph + z * se, ok = a <= P && P <= b; if (ok) cov++;
      const y = 8 + k * 6; g += `<line x1="${X(a)}" x2="${X(b)}" y1="${y}" y2="${y}" stroke="${ok ? 'var(--mute)' : 'var(--bad)'}" stroke-width="${ok ? 2 : 3}"/><circle cx="${X(ph)}" cy="${y}" r="2.2" fill="${ok ? 'var(--ink)' : 'var(--bad)'}"/>`;
    }
    g += `<line x1="${X(P)}" x2="${X(P)}" y1="2" y2="312" stroke="var(--acc)" stroke-width="2"/>`;
    for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; g += `<text x="${X(v)}" y="326" font-size="12" text-anchor="middle" fill="var(--mute)">${num(v * 100, 1)}%</text>`; }
    if (add) { st.tot += 50; st.cov += cov; }
    el.querySelector('#ci-c').innerHTML = `<svg viewBox="0 0 ${cw} 332" width="100%" style="display:block;max-height:332px" aria-hidden="true">${g}</svg>`;
    el.querySelector('#ci-s').innerHTML = stats([[`${cov} из 50`, 'интервалов накрыли 10%'], ['±' + num(z * se0 * 100, 2) + ' п.п.', 'типичная полуширина'], [st.tot ? pct(st.cov / st.tot) : '—', `накрыли за все нажатия (${st.tot})`]]) +
      `<div class="why">Уровень ${st.lvl}% говорит про метод, а не про один интервал: если повторять исследование много раз, примерно ${st.lvl}% интервалов накроют правду. Выше уровень доверия, значит шире интервал. Больше n, значит уже.</div>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-n],[data-l]'); if (!b) return; if (b.dataset.n) st.n = +b.dataset.n; else st.lvl = +b.dataset.l; st.tot = st.cov = 0; el.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', +x.dataset.n === st.n)); el.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', +x.dataset.l === st.lvl)); calc(true); });
  el.querySelector('#ci-go').onclick = () => { st.seed++; calc(true); };
  calc(!st.tot);
};

/* =============== 5. A/B test calculator =============== */
W.abcalc = (el, key) => {
  const st = WS[key] = WS[key] || {mode: 'p', p: [10000, 1000, 10000, 1080], m: [1500, 2400, 5000, 1580, 2500, 5000]};
  const inp = (i, v, lbl) => `<label style="display:grid;gap:2px;font-size:13px"><span class="muted">${lbl}</span><input class="ni" type="number" min="0" step="any" data-i="${i}" value="${v}"></label>`;
  const render = () => {
    const P = st.mode === 'p';
    el.innerHTML = `<h5>Калькулятор A/B-теста</h5><p class="muted" style="margin:0 0 6px">Введите результаты своего теста. Калькулятор посчитает эффект, доверительный интервал, p-value и проверит сплит.</p>
${chips('m', [['p', 'Конверсия'], ['m', 'Среднее (чек, время)']], st.mode)}
<div class="abgrid"><b></b><b>A, контроль</b><b>B, тест</b>
${P ? `<span>Пользователей</span>${inp(0, st.p[0], '')}${inp(2, st.p[2], '')}<span>Конверсий</span>${inp(1, st.p[1], '')}${inp(3, st.p[3], '')}`
    : `<span>Среднее</span>${inp(0, st.m[0], '')}${inp(3, st.m[3], '')}<span>Станд. отклонение</span>${inp(1, st.m[1], '')}${inp(4, st.m[4], '')}<span>Пользователей</span>${inp(2, st.m[2], '')}${inp(5, st.m[5], '')}`}</div>
<div id="ab-r"></div>`;
    calc();
  };
  const calc = () => {
    let a, b, se, seP, nA, nB, f;
    if (st.mode === 'p') { const [n1, x1, n2, x2] = st.p; nA = n1; nB = n2; a = x1 / n1; b = x2 / n2; se = Math.sqrt(a * (1 - a) / n1 + b * (1 - b) / n2); const pp = (x1 + x2) / (n1 + n2); seP = Math.sqrt(pp * (1 - pp) * (1 / n1 + 1 / n2)); f = v => num(v * 100, 2) + '%'; }
    else { const [m1, s1, n1, m2, s2, n2] = st.m; nA = n1; nB = n2; a = m1; b = m2; se = seP = Math.sqrt(s1 * s1 / n1 + s2 * s2 / n2); f = v => num(v, 1); }
    const out = el.querySelector('#ab-r');
    if (!(nA > 1 && nB > 1 && se > 0 && isFinite(se) && a > 0)) { out.innerHTML = '<p class="muted">Проверьте введённые числа.</p>'; return; }
    const d = b - a, z = d / seP, p = pTwo(z), lo = d - 1.96 * se, hi = d + 1.96 * se, N = nA + nB, srm = pTwo((nA - N / 2) / Math.sqrt(N / 4));
    const fd = v => st.mode === 'p' ? (v > 0 ? '+' : '') + num(v * 100, 2) + ' п.п.' : (v > 0 ? '+' : '') + num(v, 1);
    const cw = fitW(640), X = v => 40 + (v - Math.min(lo, -Math.abs(hi)) * 1.15) / ((Math.max(hi, -lo) * 1.15) - Math.min(lo, -Math.abs(hi)) * 1.15) * (cw - 80);
    const sig = p < 0.05;
    out.innerHTML = stats([[f(a) + ' → ' + f(b), 'A → B'], [(d > 0 ? '+' : '') + pct(d / a), 'относительный эффект'], [fp(p), 'p-value']]) +
      `<b style="font-size:14px">95% доверительный интервал разницы: ${fd(lo)} … ${fd(hi)} (${(lo > 0 ? '+' : '') + pct(lo / a)} … ${(hi > 0 ? '+' : '') + pct(hi / a)})</b>
<svg viewBox="0 0 ${cw} 50" width="100%" style="display:block" aria-hidden="true"><line x1="${X(0)}" x2="${X(0)}" y1="4" y2="44" stroke="var(--mute)" stroke-dasharray="3 3"/><text x="${X(0) + 4}" y="14" font-size="12" fill="var(--mute)">0</text><line x1="${X(lo)}" x2="${X(hi)}" y1="28" y2="28" stroke="${sig ? 'var(--ok)' : 'var(--ink)'}" stroke-width="6" stroke-linecap="round"/><circle cx="${X(d)}" cy="28" r="7" fill="var(--acc)"/></svg>
<div class="why">${srm < 0.001 ? `<b class="no">Внимание, SRM.</b> Группы ${money(nA)} и ${money(nB)} при плане 50/50 разошлись неслучайно (p сплита ${fp(srm)}). Сначала найдите баг в разбиении, результату верить нельзя. ` : ''}${sig ? `<b class="ok">Статистически значимо.</b> Интервал не включает ноль. Проверьте guardrail-метрики и практическую значимость: окупает ли ${fd(lo)} в худшем случае затраты на фичу?` : `<b>Не значимо.</b> Интервал включает ноль (от ${fd(lo)} до ${fd(hi)}). Это не доказательство, что эффекта нет. Если интервал широкий, тесту не хватило мощности.`}</div>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { st.mode = b.dataset.m; render(); } });
  el.addEventListener('input', e => { const i = e.target.dataset.i; if (i == null) return; (st.mode === 'p' ? st.p : st.m)[+i] = +e.target.value; calc(); });
  render();
};

/* =============== 6. Power and sample size =============== */
W.power = (el, key) => {
  const st = WS[key] = WS[key] || {p: 5, mde: 5, a: 0.05, pw: 0.8, tr: 4000};
  const TR = [500, 1000, 2000, 4000, 8000, 15000, 30000, 60000, 100000];
  el.innerHTML = `<h5>Калькулятор размера выборки и мощности</h5><p class="muted" style="margin:0 0 8px">Сколько пользователей и дней нужно, чтобы заметить эффект? Тест 50/50, двусторонний.</p>
${slider('pw-p', 'Базовая конверсия', 0.5, 50, 0.5, st.p, v => v + '%')}
${slider('pw-mde', 'MDE, относительный эффект', 1, 30, 1, st.mde, v => '+' + v + '%')}
${slider('pw-tr', 'Пользователей в день в тесте (обе группы)', 0, TR.length - 1, 1, TR.indexOf(st.tr), i => money(TR[i]))}
<div class="row"><span>α:</span>${chips('a', [[0.01, '0,01'], [0.05, '0,05'], [0.1, '0,10']], st.a)}</div><div class="row"><span>Мощность:</span>${chips('w', [[0.8, '80%'], [0.9, '90%']], st.pw)}</div>
<div id="pw-s"></div><b style="font-size:14px">Кривая мощности: шанс заметить эффект разного размера при таком n</b><div id="pw-c"></div><div id="pw-n"></div>`;
  const calc = () => {
    const p1 = st.p / 100, p2 = p1 * (1 + st.mde / 100), za = invPhi(1 - st.a / 2), zb = invPhi(st.pw), d = p2 - p1;
    const n = Math.ceil((za + zb) ** 2 * (p1 * (1 - p1) + p2 * (1 - p2)) / (d * d)), days = Math.ceil(2 * n / st.tr);
    const pts = [], E = 40; for (let i = 0; i <= E; i++) { const rel = st.mde * 2 * i / E / 100, q2 = p1 * (1 + rel), se = Math.sqrt((p1 * (1 - p1) + q2 * (1 - q2)) / n); pts.push(i ? Phi(p1 * rel / se - za) : st.a / 2); }
    const n14 = st.tr * 14 / 2, mde14 = (za + zb) * Math.sqrt(2 * p1 * (1 - p1) / n14) / p1;
    el.querySelector('#pw-s').innerHTML = stats([[money(n), 'пользователей на группу'], [money(2 * n), 'всего'], [days + ' ' + (days % 10 === 1 && days % 100 !== 11 ? 'день' : days % 10 >= 2 && days % 10 <= 4 && (days % 100 < 10 || days % 100 >= 20) ? 'дня' : 'дней'), 'длительность при вашем трафике']]);
    el.querySelector('#pw-c').innerHTML = lineChart({series: [{v: pts, c: 'var(--acc)'}, {v: pts.map(() => st.pw), c: 'var(--mute)', dash: true}], yMin: 0, yMax: 1, fmt: v => pct(v, 0), n: E + 1, xl: i => '+' + num(st.mde * 2 * i / E, 1) + '%', ticks: 8, marks: [{i: E / 2, t: 'MDE'}]});
    el.querySelector('#pw-n').innerHTML = `<div class="why">${days > 28 ? '<b class="no">Больше 4 недель.</b> Варианты: взять более крупный MDE, метрику ближе к изменению (клик вместо покупки), снизить дисперсию (CUPED) или отказаться от теста в пользу другого способа проверки. ' : days < 7 ? '<b class="ok">Хватает меньше недели</b>, но всё равно держите тест минимум 7 дней, чтобы захватить недельный цикл. ' : ''}За 14 дней при таком трафике вы заметите эффект от <b>+${num(mde14 * 100, 1)}%</b>. Эффект вдвое меньше потребует в 4 раза больше пользователей.</div>`;
  };
  el.addEventListener('input', e => { const m = e.target.id.match(/^pw-(\w+)$/); if (!m) return; const v = +e.target.value; if (m[1] === 'tr') st.tr = TR[v]; else st[m[1]] = v; el.querySelector('#' + e.target.id + '-o').textContent = m[1] === 'tr' ? money(st.tr) : m[1] === 'p' ? v + '%' : '+' + v + '%'; calc(); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-a],[data-w]'); if (!b) return; if (b.dataset.a) st.a = +b.dataset.a; else st.pw = +b.dataset.w; el.querySelectorAll('[data-a]').forEach(x => x.classList.toggle('on', +x.dataset.a === st.a)); el.querySelectorAll('[data-w]').forEach(x => x.classList.toggle('on', +x.dataset.w === st.pw)); calc(); });
  calc();
};

/* =============== 7. Peeking simulator (A/A tests) =============== */
W.peek = (el, key) => {
  const st = WS[key] = WS[key] || {days: 14, seed: 3};
  el.innerHTML = `<h5>Симулятор подглядывания</h5><p class="muted" style="margin:0 0 8px">400 A/A-тестов: в обеих группах одна и та же версия, эффекта нет. Каждый день аналитик смотрит p-value и останавливает тест, как только p &lt; 0,05.</p>
${slider('pk-d', 'Сколько дней смотрим на результат', 1, 30, 1, st.days)}
<div class="row"><button class="btn sm acc" id="pk-go">Новые 400 тестов</button></div>
<div id="pk-s"></div><b style="font-size:14px">z-статистика 8 тестов по дням (за пунктиром p &lt; 0,05)</b><div id="pk-z"></div><b style="font-size:14px">Доля тестов, которые хоть раз «стали значимыми»</b><div id="pk-c"></div><div id="pk-n"></div>`;
  const calc = () => {
    const r = rng(st.seed * 71), T = 400, D = st.days, NPD = 300, P = 0.1, ever = new Array(D).fill(0), ex = []; let fin = 0;
    for (let t = 0; t < T; t++) {
      let xa = 0, xb = 0, n = 0, hit = false; const zs = [];
      for (let d = 0; d < D; d++) {
        n += NPD; xa += binom(r, NPD, P); xb += binom(r, NPD, P);
        const pa = xa / n, pb = xb / n, pp = (xa + xb) / (2 * n), z = (pb - pa) / Math.sqrt(pp * (1 - pp) * 2 / n); zs.push(z);
        if (Math.abs(z) > 1.96) hit = true; if (hit) ever[d]++;
        if (d === D - 1 && Math.abs(z) > 1.96) fin++;
      }
      if (t < 8) ex.push(zs);
    }
    const cols = ['var(--acc)', 'var(--ink)', 'var(--ok)', 'var(--mute)'];
    el.querySelector('#pk-s').innerHTML = stats([[pct(ever[D - 1] / T), 'ложных «побед» при ежедневной проверке'], [pct(fin / T), 'если смотреть только в конце'], ['5%', 'обещанный уровень α']]);
    el.querySelector('#pk-z').innerHTML = lineChart({h: 200, series: [...ex.map((v, i) => ({v, c: cols[i % 4], wd: 1.5})), {v: new Array(D).fill(1.96), c: 'var(--bad)', dash: true}, {v: new Array(D).fill(-1.96), c: 'var(--bad)', dash: true}], yMin: -3.5, yMax: 3.5, n: Math.max(2, D), xl: i => 'д' + (i + 1), ticks: 10});
    el.querySelector('#pk-c').innerHTML = lineChart({h: 180, series: [{v: ever.map(v => v / T), c: 'var(--acc)'}, {v: ever.map(() => 0.05), c: 'var(--mute)', dash: true}], yMin: 0, yMax: Math.max(0.1, ever[D - 1] / T * 1.2), fmt: v => pct(v, 0), n: Math.max(2, D), xl: i => 'д' + (i + 1), ticks: 10});
    el.querySelector('#pk-n').innerHTML = `<div class="why">${D === 1 ? 'Одна проверка в конце даёт честные 5% ложных срабатываний. Увеличьте число дней.' : `<b class="no">Подглядывание раздувает ошибку в ${num(ever[D - 1] / T / 0.05, 1)} раза.</b> z-статистика случайно гуляет и рано или поздно выходит за порог. Решения: заранее зафиксировать длительность, смотреть только на SRM и guardrails, или использовать последовательные методы из продвинутого модуля.`}</div>`;
  };
  el.addEventListener('input', e => { if (e.target.id !== 'pk-d') return; st.days = +e.target.value; el.querySelector('#pk-d-o').textContent = st.days; calc(); });
  el.querySelector('#pk-go').onclick = () => { st.seed++; calc(); };
  calc();
};

/* =================== ADVANCED =================== */

/* =============== 8. Ratio metrics and delta method =============== */
W.ratio = (el, key) => {
  const st = WS[key] = WS[key] || {h: 2, s: 8, seed: 1};
  const HET = [['0', 'одинаковые', 0], ['1', 'немного разные', 60], ['2', 'разные', 12], ['3', 'очень разные', 2.5]];
  el.innerHTML = `<h5>CTR в A/A-тесте: наивный тест против дельта-метода</h5><p class="muted" style="margin:0 0 8px">Метрика CTR = клики / показы. Сплит по пользователям, у каждого много показов. 300 A/A-тестов по 1000 пользователей, эффекта нет. Сколько раз тест ошибочно найдёт разницу?</p>
<div class="row"><span>Пользователи по склонности кликать:</span></div>${chips('h', HET.map(x => [x[0], x[1]]), st.h)}
${slider('rt-s', 'Показов на пользователя в среднем', 1, 25, 1, st.s)}
<div class="row"><button class="btn sm acc" id="rt-go">Перезапустить</button></div><div id="rt-r"></div>`;
  const calc = () => {
    const r = rng(st.seed * 313 + st.h * 7 + st.s), kap = HET[st.h][2], T = 300, U = 500; let fN = 0, fD = 0;
    for (let t = 0; t < T; t++) {
      const g = [0, 1].map(() => { let C = 0, S = 0, cc = 0, ss = 0, cs = 0;
        for (let u = 0; u < U; u++) { const pu = kap ? betaR(r, 0.1 * kap, 0.9 * kap) : 0.1, s = 1 + poisson(r, st.s - 1), c = binom(r, s, pu); C += c; S += s; cc += c * c; ss += s * s; cs += c * s; }
        const mc = C / U, ms = S / U, R = C / S, vc = cc / U - mc * mc, vs = ss / U - ms * ms, cv = cs / U - mc * ms;
        return {R, naive: R * (1 - R) / S, delta: (vc - 2 * R * cv + R * R * vs) / (U * ms * ms)}; });
      const d = g[1].R - g[0].R;
      if (Math.abs(d / Math.sqrt(g[0].naive + g[1].naive)) > 1.96) fN++;
      if (Math.abs(d / Math.sqrt(g[0].delta + g[1].delta)) > 1.96) fD++;
    }
    el.querySelector('#rt-r').innerHTML = stats([[pct(fN / T), 'ложных срабатываний: наивный тест по показам'], [pct(fD / T), 'ложных срабатываний: дельта-метод'], ['5%', 'должно быть']]) +
      `<div class="bars"><div><span>Наивный тест</span><i style="width:${clamp(fN / T * 250, 2, 100)}%;${fN / T > 0.08 ? 'background:var(--bad)' : ''}">${pct(fN / T)}</i></div><div><span>Дельта-метод</span><i style="width:${clamp(fD / T * 250, 2, 100)}%;background:var(--ok)">${pct(fD / T)}</i></div></div>
<div class="why">${fN / T > 0.08 ? `<b class="no">Наивный тест врёт.</b> Он считает каждый показ независимым, но показы одного человека похожи между собой. Настоящая дисперсия больше, и «значимые» различия появляются из шума. Дельта-метод (или бутстрап по пользователям) учитывает, что единица рандомизации это пользователь.` : 'Когда пользователи одинаковы или у каждого один показ, наивный тест почти не ошибается. Сделайте пользователей разными и добавьте показов.'}</div>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; st.h = +b.dataset.h; el.querySelectorAll('[data-h]').forEach(x => x.classList.toggle('on', +x.dataset.h === st.h)); calc(); });
  el.addEventListener('input', e => { if (e.target.id !== 'rt-s') return; st.s = +e.target.value; el.querySelector('#rt-s-o').textContent = st.s; calc(); });
  el.querySelector('#rt-go').onclick = () => { st.seed++; calc(); };
  calc();
};

/* =============== 9. Bootstrap =============== */
W.boot = (el, key) => {
  const st = WS[key] = WS[key] || {stat: 'mean', seed: 1, B: 2000};
  const SS = {mean: ['ARPU (среднее)', mean], med: ['Медианный чек платящих', a => quant(a.filter(v => v > 0), 0.5)], p90: ['90-й перцентиль', a => quant(a, 0.9)], conv: ['Доля платящих', a => a.filter(v => v > 0).length / a.length]};
  el.innerHTML = `<h5>Бутстрап своими руками</h5><p class="muted" style="margin:0 0 8px">Выборка 300 пользователей: 60% ничего не заплатили. Для медианы и перцентиля нет простой формулы ошибки. Бутстрап: 2000 раз тянем 300 пользователей из этой же выборки с возвращением и пересчитываем метрику.</p>
${chips('s', Object.entries(SS).map(([k, v]) => [k, v[0]]), st.stat)}
<div class="row"><button class="btn sm ghost" id="bt-new">Новая выборка</button></div><div id="bt-r"></div>`;
  const calc = () => {
    const r = rng(st.seed * 17), N = 300, a = new Float64Array(N);
    for (let i = 0; i < N; i++) a[i] = r() < 0.6 ? 0 : Math.round(900 * Math.exp(0.9 * gauss(r)));
    const f = SS[st.stat][1], est = f(a), B = st.B, res = new Float64Array(B), s = new Float64Array(N), rb = rng(st.seed * 29 + 5);
    for (let b = 0; b < B; b++) { for (let i = 0; i < N; i++) s[i] = a[(rb() * N) | 0]; res[b] = f(s); }
    const lo = quant(res, 0.025), hi = quant(res, 0.975), fm = st.stat === 'conv' ? v => pct(v) : v => money(v) + ' ₽';
    const norm = st.stat === 'mean' ? ` Формула для среднего даёт ${money(est - 1.96 * sd(a) / Math.sqrt(N))}…${money(est + 1.96 * sd(a) / Math.sqrt(N))} ₽: почти то же самое, бутстрап с ней согласен.` : st.stat === 'med' || st.stat === 'p90' ? ' Гистограмма «зубчатая»: медиана и перцентили принимают только значения из выборки. Это нормально.' : '';
    el.querySelector('#bt-r').innerHTML = stats([[fm(est), 'оценка по выборке'], [fm(lo) + ' … ' + fm(hi), '95% интервал (2,5% и 97,5% перцентили)'], [money(B), 'бутстрап-выборок']]) +
      hist({data: res, bins: 45, fmt: st.stat === 'conv' ? v => pct(v, 0) : money, band: [lo, hi], marks: [{x: est, t: 'оценка', c: 'var(--ink)'}]}) +
      `<div class="why">Закрашенная зона это 95% бутстрап-распределения, она и есть доверительный интервал.${norm} Для сравнения групп в A/B делают то же самое: ресэмплят пользователей в каждой группе и смотрят распределение разницы.</div>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; st.stat = b.dataset.s; el.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x.dataset.s === st.stat)); calc(); });
  el.querySelector('#bt-new').onclick = () => { st.seed++; calc(); };
  calc();
};

/* =============== 10. CUPED =============== */
W.cuped = (el, key) => {
  const st = WS[key] = WS[key] || {rho: 0.7, eff: 2, seed: 1};
  el.innerHTML = `<h5>CUPED: тот же тест, меньше шума</h5><p class="muted" style="margin:0 0 8px">Метрика: траты за 2 недели теста (в среднем 100 у.е.). Ковариата: траты тех же людей за 2 недели до теста. 200 повторов эксперимента по 2000 человек в группе.</p>
${slider('cp-rho', 'Корреляция «до» и «после» ρ', 0, 0.95, 0.05, st.rho, v => num(+v, 2))}
${slider('cp-eff', 'Истинный эффект, у.е.', 0, 6, 0.5, st.eff, v => '+' + num(+v, 1))}
<div class="row"><button class="btn sm acc" id="cp-go">Повторить 200 экспериментов</button></div><div id="cp-r"></div>`;
  const calc = () => {
    const r = rng(st.seed * 53), R = 200, N = 2000, rho = st.rho, q = Math.sqrt(1 - rho * rho), plain = [], cup = []; let sP = 0, sC = 0;
    for (let k = 0; k < R; k++) {
      const X = [new Float64Array(N), new Float64Array(N)], Y = [new Float64Array(N), new Float64Array(N)];
      let mx = 0, my = 0;
      for (let g = 0; g < 2; g++) for (let i = 0; i < N; i++) { const z1 = gauss(r), z2 = gauss(r); Y[g][i] = 100 + 30 * z1 + (g ? st.eff : 0); X[g][i] = 100 + 30 * (rho * z1 + q * z2); mx += X[g][i]; my += Y[g][i]; }
      mx /= 2 * N; my /= 2 * N; let cxy = 0, vx = 0;
      for (let g = 0; g < 2; g++) for (let i = 0; i < N; i++) { cxy += (X[g][i] - mx) * (Y[g][i] - my); vx += (X[g][i] - mx) ** 2; }
      const th = cxy / vx, m = [0, 0], mc = [0, 0];
      for (let g = 0; g < 2; g++) { for (let i = 0; i < N; i++) { m[g] += Y[g][i]; mc[g] += Y[g][i] - th * (X[g][i] - mx); } m[g] /= N; mc[g] /= N; }
      plain.push(m[1] - m[0]); cup.push(mc[1] - mc[0]);
    }
    const se1 = sd(plain), se2 = sd(cup), sig = a => a.filter(v => Math.abs(v) > 1.96 * 30 * Math.sqrt(2 / N) * (a === cup ? q : 1)).length / R;
    const lo = Math.min(st.eff - 4 * se1, -1), hi = st.eff + 4 * se1;
    el.querySelector('#cp-r').innerHTML = stats([[pct(1 - rho * rho, 0), 'дисперсии остаётся после CUPED (1 − ρ²)'], ['×' + num(1 / Math.max(0.01, 1 - rho * rho), 1), 'меньше пользователей нужно для той же мощности'], [pct(sig(plain), 0) + ' → ' + pct(sig(cup), 0), st.eff ? 'мощность: обычный тест → CUPED' : 'ложных срабатываний (эффекта нет)']]) +
      hist({series: [{data: plain, c: 'var(--mute)', op: 0.55}, {data: cup, c: 'var(--acc)', op: 0.85}], lo, hi, bins: 50, fmt: v => num(v, 1), marks: [{x: st.eff, t: 'истинный эффект', c: 'var(--ink)'}]}) +
      legend([['var(--mute)', 'Оценки обычного теста'], ['var(--acc)', 'Оценки с CUPED']]) +
      `<div class="why">Оценки CUPED собраны плотнее вокруг правды, а среднее у них то же: метод не сдвигает эффект, а убирает шум, который объясняется прошлым поведением. ${rho < 0.3 ? 'При слабой корреляции выигрыш маленький: ищите ковариату, сильнее связанную с метрикой.' : 'Новичкам без истории подставляют среднее значение или используют другие ковариаты (страна, платформа).'}</div>`;
  };
  el.addEventListener('input', e => { const m = e.target.id.match(/^cp-(\w+)$/); if (!m) return; st[m[1]] = +e.target.value; el.querySelector('#' + e.target.id + '-o').textContent = m[1] === 'rho' ? num(st.rho, 2) : '+' + num(st.eff, 1); calc(); });
  el.querySelector('#cp-go').onclick = () => { st.seed++; calc(); };
  calc();
};

/* =============== 11. Multiple testing =============== */
const MT = ['Конверсия в покупку', 'Средний чек', 'Выручка на пользователя', 'Retention D7', 'Клики по баннеру', 'Время в приложении', 'Число сессий', 'Добавления в корзину', 'Обращения в поддержку', 'Отписки от рассылки'];
W.multi = (el, key) => {
  const st = WS[key] = WS[key] || {p: [0.003, 0.008, 0.012, 0.021, 0.034, 0.041, 0.18, 0.27, 0.49, 0.73], m: 'none', k: 10};
  const M = [['none', 'Без поправки'], ['bonf', 'Бонферрони'], ['holm', 'Холм'], ['bh', 'Бенджамини–Хохберг (FDR)']];
  el.innerHTML = `<h5>10 метрик в одном тесте</h5><p class="muted" style="margin:0 0 8px">p-values можно менять. Выберите поправку и посмотрите, какие метрики останутся значимыми при α = 0,05.</p>
${chips('m', M, st.m)}<div id="mt-t"></div>
${slider('mt-k', 'Сколько независимых метрик проверяем', 1, 50, 1, st.k)}<div id="mt-k-r"></div>`;
  const calc = () => {
    const p = st.p, m = p.length, a = 0.05, ord = p.map((v, i) => i).sort((x, y) => p[x] - p[y]), thr = new Array(m), rej = new Array(m).fill(false);
    if (st.m === 'none') ord.forEach(i => { thr[i] = a; rej[i] = p[i] <= a; });
    if (st.m === 'bonf') ord.forEach(i => { thr[i] = a / m; rej[i] = p[i] <= a / m; });
    if (st.m === 'holm') { let stop = false; ord.forEach((i, j) => { thr[i] = a / (m - j); if (!stop && p[i] <= thr[i]) rej[i] = true; else stop = true; }); }
    if (st.m === 'bh') { let kmax = -1; ord.forEach((i, j) => { thr[i] = (j + 1) / m * a; if (p[i] <= thr[i]) kmax = j; }); ord.forEach((i, j) => { rej[i] = j <= kmax; }); }
    const tb = el.querySelector('#mt-t');
    if (!tb.firstChild) tb.innerHTML = `<div class="scroll"><table class="res"><thead><tr><th>Метрика</th><th>p-value</th><th>Порог</th><th>Итог</th></tr></thead><tbody>${p.map((v, i) => `<tr><td>${esc(MT[i])}</td><td><input class="ni" style="width:90px" type="number" min="0" max="1" step="0.001" data-i="${i}" value="${v}"></td><td data-th="${i}"></td><td data-rj="${i}"></td></tr>`).join('')}</tbody></table></div>`;
    p.forEach((v, i) => { tb.querySelector(`[data-th="${i}"]`).textContent = num(thr[i], 4); tb.querySelector(`[data-rj="${i}"]`).innerHTML = rej[i] ? '<b style="color:var(--ok)">значимо</b>' : '<span class="muted">нет</span>'; });
    const k = st.k;
    el.querySelector('#mt-k-r').innerHTML = `<div class="why">Значимых: <b>${rej.filter(Boolean).length} из ${m}</b>. ${st.m === 'none' ? 'Без поправки шанс хотя бы одной ложной «победы» среди 10 метрик около 40%.' : st.m === 'bonf' ? 'Бонферрони самый строгий: надёжно, но теряет реальные эффекты.' : st.m === 'holm' ? 'Холм контролирует ту же вероятность ошибки, что и Бонферрони, но всегда находит не меньше.' : 'FDR разрешает, что среди найденных около 5% ложных. Подходит для разведки по многим метрикам.'}<br>При ${k} проверках без поправки P(хотя бы одно ложное срабатывание) = 1 − 0,95<sup>${k}</sup> = <b>${pct(1 - Math.pow(0.95, k), 0)}</b>.</div>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; st.m = b.dataset.m; el.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x.dataset.m === st.m)); calc(); });
  el.addEventListener('input', e => { if (e.target.dataset.i != null) { const v = +e.target.value; if (v >= 0 && v <= 1) { st.p[+e.target.dataset.i] = v; calc(); } } if (e.target.id === 'mt-k') { st.k = +e.target.value; el.querySelector('#mt-k-o').textContent = st.k; calc(); } });
  calc();
};

/* =============== 12. Sequential testing =============== */
W.seq = (el, key) => {
  const st = WS[key] = WS[key] || {K: 5, e: 1};
  el.innerHTML = `<h5>Последовательный тест: можно смотреть, но по правилам</h5><p class="muted" style="margin:0 0 8px">Тест рассчитан на 80% мощности при эффекте размера MDE. Смотрим на результат K раз через равные промежутки и останавливаемся, если статистика пересекла границу. 4000 симуляций.</p>
<div class="row"><span>Число проверок K:</span>${chips('k', [1, 2, 3, 5, 10, 20].map(v => [v, v]), st.K)}</div>
<div class="row"><span>Истинный эффект:</span>${chips('e', [[0, 'нет (A/A)'], [0.5, 'половина MDE'], [1, 'равен MDE'], [1.5, '1,5 × MDE']], st.e)}</div>
<div id="sq-r"></div>`;
  const calc = () => {
    const K = st.K, M = 4000, za = 1.96, drift = (za + invPhi(0.8)) * st.e;
    const sim = (dr, seed) => { const r = rng(seed), P = []; for (let m = 0; m < M; m++) { let S = 0; const z = []; for (let k = 1; k <= K; k++) { S += dr / K + gauss(r) / Math.sqrt(K); z.push(S / Math.sqrt(k / K)); } P.push(z); } return P; };
    const H0 = sim(0, 99 + K), cP = quant(H0.map(z => Math.max(...z.map(Math.abs))), 0.95), cO = quant(H0.map(z => Math.max(...z.map((v, k) => Math.abs(v) * Math.sqrt((k + 1) / K)))), 0.95);
    const B = {naive: () => za, poc: () => cP, obf: k => cO / Math.sqrt((k + 1) / K)}, paths = st.e ? sim(drift, 7 + K) : sim(0, 7 + K);
    const run = f => { let rej = 0, used = 0; for (const z of paths) { let s = K; for (let k = 0; k < K; k++) if (Math.abs(z[k]) > f(k)) { s = k + 1; rej++; break; } used += s / K; } return [rej / M, used / M]; };
    const fixed = paths.filter(z => Math.abs(z[K - 1]) > za).length / M, rN = run(B.naive), rP = run(B.poc), rO = run(B.obf);
    const lbl = st.e ? 'мощность (нашли эффект)' : 'ложные срабатывания';
    const row = (n, rr, note) => `<tr><td>${n}</td><td><b style="color:${!st.e && rr[0] > 0.07 ? 'var(--bad)' : 'inherit'}">${pct(rr[0])}</b></td><td>${pct(rr[1], 0)}</td><td class="muted">${note}</td></tr>`;
    el.querySelector('#sq-r').innerHTML = `<div class="scroll"><table class="res"><thead><tr><th>Подход</th><th style="min-width:110px">${lbl}</th><th style="min-width:130px">Средняя доля выборки до остановки</th><th></th></tr></thead><tbody>
${row('Один раз в конце', [fixed, 1], 'классический тест')}${row('Каждый раз порог 1,96', rN, 'подглядывание')}${row('Покок', rP, 'порог ' + num(cP, 2) + ' на всех проверках')}${row('О’Брайен–Флеминг', rO, 'строгий в начале, ≈1,96 в конце')}</tbody></table></div>
<b style="font-size:14px;display:block;margin-top:12px">Границы остановки по |z|</b>
${lineChart({h: 190, series: [{v: Array.from({length: K}, () => za), c: 'var(--mute)', dash: true}, {v: Array.from({length: K}, () => cP), c: 'var(--ink)'}, {v: Array.from({length: K}, (x, k) => cO / Math.sqrt((k + 1) / K)), c: 'var(--acc)'}], yMin: 0, yMax: Math.min(10, Math.max(4, cO * Math.sqrt(K) * 1.05)), n: Math.max(2, K), xl: i => 'пр. ' + (i + 1), ticks: 10})}
${legend([['var(--mute)', 'Наивный порог 1,96', true], ['var(--ink)', 'Покок'], ['var(--acc)', 'О’Брайен–Флеминг']])}
<div class="why">${K === 1 ? 'При одной проверке все подходы совпадают. Выберите больше проверок.' : st.e ? 'Правильные границы держат мощность почти как у классического теста, но при сильном эффекте позволяют остановиться раньше и сэкономить трафик. О’Брайен–Флеминг почти не теряет мощность в конце.' : `Наивное подглядывание даёт ${pct(rN[0], 0)} ложных побед вместо 5%. Покок и О’Брайен–Флеминг повышают порог так, что общая ошибка остаётся 5%.`}</div>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-k],[data-e]'); if (!b) return; if (b.dataset.k) st.K = +b.dataset.k; else st.e = +b.dataset.e; el.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', +x.dataset.k === st.K)); el.querySelectorAll('[data-e]').forEach(x => x.classList.toggle('on', +x.dataset.e === st.e)); calc(); });
  calc();
};

/* =============== 13. Bayesian A/B =============== */
W.bayes = (el, key) => {
  const st = WS[key] = WS[key] || {v: [4000, 400, 4000, 440]};
  const inp = (i, l) => `<label style="display:grid;gap:2px;font-size:13px"><span class="muted">${l}</span><input class="ni" type="number" min="0" step="1" data-i="${i}" value="${st.v[i]}"></label>`;
  el.innerHTML = `<h5>Байесовский A/B-тест</h5><p class="muted" style="margin:0 0 8px">Вместо p-value получаем ответ на вопрос бизнеса: какова вероятность, что B лучше, и сколько мы теряем, если выберем B и ошибёмся. Априорное распределение Beta(1, 1), то есть «ничего не знаем».</p>
<div class="abgrid"><b></b><b>A</b><b>B</b><span>Пользователей</span>${inp(0, '')}${inp(2, '')}<span>Конверсий</span>${inp(1, '')}${inp(3, '')}</div><div id="by-r"></div>`;
  const calc = () => {
    const [nA, xA, nB, xB] = st.v, out = el.querySelector('#by-r');
    if (!(nA > 0 && nB > 0 && xA >= 0 && xB >= 0 && xA <= nA && xB <= nB)) { out.innerHTML = '<p class="muted">Проверьте числа: конверсий не больше, чем пользователей.</p>'; return; }
    const r = rng(11), S = 20000, aA = 1 + xA, bA = 1 + nA - xA, aB = 1 + xB, bB = 1 + nB - xB, up = new Float64Array(S); let win = 0, lossB = 0, lossA = 0;
    for (let i = 0; i < S; i++) { const pa = betaR(r, aA, bA), pb = betaR(r, aB, bB); if (pb > pa) win++; lossB += Math.max(pa - pb, 0); lossA += Math.max(pb - pa, 0); up[i] = pb / pa - 1; }
    const mA = aA / (aA + bA), mB = aB / (aB + bB), sA = Math.sqrt(mA * (1 - mA) / (aA + bA + 1)), sB = Math.sqrt(mB * (1 - mB) / (aB + bB + 1));
    const lo = Math.max(0, Math.min(mA - 4.5 * sA, mB - 4.5 * sB)), hi = Math.min(1, Math.max(mA + 4.5 * sA, mB + 4.5 * sB)), G = 80;
    const pdf = (x, a, b) => x <= 0 || x >= 1 ? 0 : Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + lgam(a + b) - lgam(a) - lgam(b));
    const xs = Array.from({length: G + 1}, (v, i) => lo + (hi - lo) * i / G), P = win / S;
    out.innerHTML = stats([[pct(P), 'вероятность, что B лучше A'], [(quant(up, 0.025) > 0 ? '+' : '') + pct(quant(up, 0.025)) + ' … ' + (quant(up, 0.975) > 0 ? '+' : '') + pct(quant(up, 0.975)), '95% достоверный интервал uplift'], [num(lossB / S * 100, 3) + ' п.п.', 'ожидаемые потери, если выбрать B']]) +
      lineChart({h: 190, series: [{v: xs.map(x => pdf(x, aA, bA)), c: 'var(--mute)'}, {v: xs.map(x => pdf(x, aB, bB)), c: 'var(--acc)'}], yMin: 0, n: G + 1, xl: i => num(xs[i] * 100, 1) + '%', ticks: 8, fmt: () => ''}) +
      legend([['var(--mute)', 'Апостериорное распределение конверсии A'], ['var(--acc)', 'То же для B']]) +
      `<div class="why">${P > 0.95 ? '<b class="ok">B почти наверняка лучше.</b>' : P < 0.05 ? '<b class="no">B почти наверняка хуже.</b>' : '<b>Неопределённость.</b>'} Правило решения задают заранее, например: «выкатываем, если ожидаемые потери меньше 0,05 п.п.» (сейчас ${lossB / S * 100 < 0.05 ? 'выполнено' : 'не выполнено'}). Байесовский подход не спасает от подглядывания магически и зависит от априорного распределения, но его выводы проще объяснить бизнесу.</div>`;
  };
  el.addEventListener('input', e => { const i = e.target.dataset.i; if (i == null) return; st.v[+i] = Math.round(+e.target.value); calc(); });
  calc();
};

/* =============== 14. Difference-in-differences =============== */
W.did = (el, key) => {
  const st = WS[key] = WS[key] || {eff: 10, seas: 15, tr: 0};
  el.innerHTML = `<h5>Разность разностей (diff-in-diff)</h5><p class="muted" style="margin:0 0 8px">Запустили новую доставку в Казани с 9-й недели, Самара осталась без изменений. A/B-тест невозможен: фича работает на весь город. Одновременно начался сезонный рост спроса.</p>
${slider('dd-eff', 'Истинный эффект запуска', -10, 25, 1, st.eff, v => (v > 0 ? '+' : '') + v + '%')}
${slider('dd-seas', 'Сезонный рост в обоих городах после 9-й недели', 0, 30, 1, st.seas, v => '+' + v + '%')}
${slider('dd-tr', 'Различие трендов до запуска (Казань росла быстрее)', -2, 2, 0.25, st.tr, v => (v > 0 ? '+' : '') + num(+v, 2) + '% в неделю')}
<div id="dd-r"></div>`;
  const calc = () => {
    const r = rng(5), W0 = 16, L = 8, T = [], C = [], CF = [];
    for (let t = 0; t < W0; t++) { const s = t >= L ? 1 + st.seas / 100 * Math.min(1, (t - L + 1) / 3) : 1, n1 = 1 + 0.015 * gauss(r), n2 = 1 + 0.015 * gauss(r), base = 800 * (1 + st.tr / 100 * (t - L)) * s;
      CF.push(base); T.push(base * (t >= L ? 1 + st.eff / 100 : 1) * n1); C.push(1000 * s * n2); }
    const avg = (a, f, t) => mean(a.slice(f, t)), Tb = avg(T, 0, L), Ta = avg(T, L, W0), Cb = avg(C, 0, L), Ca = avg(C, L, W0);
    const naive = Ta / Tb - 1, did = (Ta / Tb) / (Ca / Cb) - 1, cross = Ta / Ca / (Tb / Cb) - 1;
    const bad = Math.abs(did * 100 - st.eff) > 2.5;
    el.querySelector('#dd-r').innerHTML = lineChart({h: 220, series: [{v: C, c: 'var(--mute)'}, {v: T, c: 'var(--acc)'}, {v: CF.map((v, i) => i >= L - 1 ? v : NaN), c: 'var(--acc)', dash: true, wd: 1.5}], yMin: 0, fmt: money, n: W0, xl: i => 'н' + (i + 1), ticks: 16, marks: [{i: L, t: 'запуск'}]}) +
      legend([['var(--mute)', 'Самара, контроль'], ['var(--acc)', 'Казань, запуск'], ['var(--acc)', 'Казань без запуска (неизвестно в жизни)', true]]) +
      stats([[(naive > 0 ? '+' : '') + pct(naive), '«до и после» в Казани'], [(did > 0 ? '+' : '') + pct(did), 'diff-in-diff'], [(st.eff > 0 ? '+' : '') + st.eff + '%', 'истинный эффект']]) +
      `<div class="why">«До и после» смешивает эффект запуска с сезонностью. Diff-in-diff вычитает изменение в контрольном городе: (Казань после / до) / (Самара после / до) − 1. ${bad ? '<b class="no">Но тренды до запуска не параллельны</b>, поэтому DiD тоже ошибается. Перед анализом постройте графики за несколько недель до запуска: линии должны идти параллельно.' : '<b class="ok">Тренды параллельны, оценка близка к правде.</b> Попробуйте сдвинуть третий ползунок.'}</div>`;
  };
  el.addEventListener('input', e => { const m = e.target.id.match(/^dd-(\w+)$/); if (!m) return; st[m[1]] = +e.target.value; const v = st[m[1]]; el.querySelector('#' + e.target.id + '-o').textContent = m[1] === 'tr' ? (v > 0 ? '+' : '') + num(v, 2) + '% в неделю' : m[1] === 'seas' ? '+' + v + '%' : (v > 0 ? '+' : '') + v + '%'; calc(); });
  calc();
};

/* =============== 15. Confounder and regression =============== */
W.confound = (el, key) => {
  const st = WS[key] = WS[key] || {eff: 3, conf: 1.5};
  el.innerHTML = `<h5>Конфаундер: почему «пользователи фичи удерживаются лучше» ещё ничего не значит</h5><p class="muted" style="margin:0 0 8px">3000 пользователей. Вовлечённые люди чаще пробуют новую фичу и сами по себе лучше удерживаются. Сравним наивную разницу и регрессию, которая учитывает вовлечённость.</p>
${slider('cf-eff', 'Истинный эффект фичи на retention', 0, 10, 0.5, st.eff, v => '+' + num(+v, 1) + ' п.п.')}
${slider('cf-conf', 'Насколько вовлечённость влияет на использование фичи', 0, 3, 0.25, st.conf, v => num(+v, 2))}
<div id="cf-r"></div>`;
  const calc = () => {
    const r = rng(21), N = 3000, E = [], F = [], Y = [];
    for (let i = 0; i < N; i++) { const e = gauss(r), f = r() < 1 / (1 + Math.exp(-st.conf * e)) ? 1 : 0; E.push(e); F.push(f); Y.push(30 + st.eff * f + 8 * e + 10 * gauss(r)); }
    let s1 = 0, n1 = 0, s0 = 0, n0 = 0; F.forEach((f, i) => { if (f) { s1 += Y[i]; n1++; } else { s0 += Y[i]; n0++; } });
    const naive = s1 / n1 - s0 / n0;
    // OLS y = b0 + b1 F + b2 E via normal equations
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
    for (let i = 0; i < N; i++) { const x = [1, F[i], E[i]]; for (let j = 0; j < 3; j++) { b[j] += x[j] * Y[i]; for (let k = 0; k < 3; k++) A[j][k] += x[j] * x[k]; } }
    for (let c = 0; c < 3; c++) { for (let rr = c + 1; rr < 3; rr++) { const f = A[rr][c] / A[c][c]; for (let k = c; k < 3; k++) A[rr][k] -= f * A[c][k]; b[rr] -= f * b[c]; } }
    const beta = [0, 0, 0]; for (let c = 2; c >= 0; c--) { let s = b[c]; for (let k = c + 1; k < 3; k++) s -= A[c][k] * beta[k]; beta[c] = s / A[c][c]; }
    const mx = Math.max(naive, beta[1], st.eff, 1) * 1.1, w = v => clamp(v / mx * 100, 1, 100);
    el.querySelector('#cf-r').innerHTML = `<div class="bars"><div><span>Наивная разница</span><i style="width:${w(naive)}%;${Math.abs(naive - st.eff) > 1.5 ? 'background:var(--bad)' : ''}">+${num(naive, 1)} п.п.</i></div><div><span>Регрессия с контролем вовлечённости</span><i style="width:${w(beta[1])}%;background:var(--ok)">+${num(beta[1], 1)} п.п.</i></div><div><span>Истинный эффект</span><i style="width:${w(st.eff)}%;background:var(--ink);color:var(--bg)">+${num(st.eff, 1)} п.п.</i></div></div>
<p class="formula">retention = ${num(beta[0], 1)} + ${num(beta[1], 1)} × фича + ${num(beta[2], 1)} × вовлечённость</p>
<div class="why">Фичей пользуются ${pct(n1 / N, 0)} людей. ${st.conf > 0 ? 'Наивная разница завышена: в ней смешаны эффект фичи и то, что её выбирают более вовлечённые. Регрессия сравнивает людей с одинаковой вовлечённостью.' : 'Когда вовлечённость не влияет на выбор фичи, наивная разница честная, как в рандомизированном эксперименте.'} Важно: регрессия убирает только те конфаундеры, которые вы измерили. Неизмеренные (мотивация, доход) остаются, поэтому A/B-тест надёжнее.</div>`;
  };
  el.addEventListener('input', e => { const m = e.target.id.match(/^cf-(\w+)$/); if (!m) return; st[m[1]] = +e.target.value; el.querySelector('#' + e.target.id + '-o').textContent = m[1] === 'eff' ? '+' + num(st.eff, 1) + ' п.п.' : num(st.conf, 2); calc(); });
  calc();
};

/* =============== 16. Cohort heatmap and LTV =============== */
W.cohort = (el, key) => {
  const st = WS[key] = WS[key] || {m1: 45, pl: 15, imp: 8, from: 6, arpu: 400};
  el.innerHTML = `<h5>Когорты, кривая удержания и LTV</h5><p class="muted" style="margin:0 0 8px">Подписочный сервис. 12 месячных когорт. С некоторой когорты вышло улучшение онбординга. Видно ли его в таблице?</p>
${slider('ch-m1', 'Retention 1-го месяца', 15, 80, 1, st.m1, v => v + '%')}
${slider('ch-pl', 'Плато, куда выходит кривая', 0, 40, 1, st.pl, v => v + '%')}
${slider('ch-imp', 'Улучшение плато у новых когорт', 0, 15, 1, st.imp, v => '+' + v + ' п.п.')}
${slider('ch-from', 'С какой когорты улучшение', 2, 12, 1, st.from, v => v + '-я')}
${slider('ch-arpu', 'Выручка с активного пользователя в месяц, ₽', 100, 2000, 50, st.arpu, v => money(v))}
<div id="ch-r"></div>`;
  const ret = (m, pl) => m === 0 ? 1 : Math.min(1, pl + (st.m1 / 100 - pl) * Math.pow(0.6, m - 1));
  const calc = () => {
    const K = 12, mon = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'], r = rng(9);
    let g = `<div class="scroll"><table class="res heat"><thead><tr><th>Когорта</th>${Array.from({length: K}, (v, m) => `<th>М${m}</th>`).join('')}</tr></thead><tbody>`;
    for (let c = 0; c < K; c++) { const pl = Math.min(st.m1 / 100, (st.pl + (c + 1 >= st.from ? st.imp : 0)) / 100); g += `<tr><td>${mon[c]}</td>`;
      for (let m = 0; m < K; m++) { if (c + m >= K) { g += '<td></td>'; continue; } const v = clamp(ret(m, pl) * (m ? 1 + 0.04 * gauss(r) : 1), 0, 1); g += `<td style="background:color-mix(in srgb, var(--acc) ${Math.round(Math.sqrt(v) * 90 + 5)}%, var(--bg));color:light-dark(#111111,#ffffff)">${Math.round(v * 100)}</td>`; }
      g += '</tr>'; }
    g += '</tbody></table></div>';
    const plO = Math.min(st.m1, st.pl) / 100, plN = Math.min(st.m1, st.pl + st.imp) / 100, M = 24;
    const cO = Array.from({length: M}, (v, m) => ret(m, plO)), cN = Array.from({length: M}, (v, m) => ret(m, plN));
    const ltv = c => c.reduce((s, v) => s + v, 0) * st.arpu;
    el.querySelector('#ch-r').innerHTML = g + `<p class="note">Цифры это % когорты, активных в месяц М. Новые когорты видны только в левом нижнем углу: у них ещё мало месяцев.</p>` +
      lineChart({h: 190, series: [{v: cO, c: 'var(--mute)'}, {v: cN, c: 'var(--acc)'}], yMin: 0, yMax: 1, fmt: v => pct(v, 0), n: M, xl: i => 'М' + i, ticks: 12}) +
      legend([['var(--mute)', 'Старые когорты'], ['var(--acc)', 'Новые когорты']]) +
      stats([[money(ltv(cO)) + ' ₽', 'LTV за 24 месяца, старые когорты'], [money(ltv(cN)) + ' ₽', 'LTV за 24 месяца, новые'], [(ltv(cN) / ltv(cO) - 1 > 0 ? '+' : '') + pct(ltv(cN) / ltv(cO) - 1, 0), 'рост LTV']]) +
      `<div class="why">LTV по когортам = выручка с активного × сумма точек кривой удержания. Плато важнее первого месяца: оно определяет хвост, где копится большая часть LTV. Но плато новых когорт вы увидите только через несколько месяцев, поэтому ранние сигналы (активация, M1) нужно проверять на связь с будущим плато.</div>`;
  };
  const lab = {m1: v => v + '%', pl: v => v + '%', imp: v => '+' + v + ' п.п.', from: v => v + '-я', arpu: money};
  el.addEventListener('input', e => { const m = e.target.id.match(/^ch-(\w+)$/); if (!m) return; st[m[1]] = +e.target.value; el.querySelector('#' + e.target.id + '-o').textContent = lab[m[1]](st[m[1]]); calc(); });
  calc();
};
})();
