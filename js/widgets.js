/* Interactive widgets inside lessons. A lesson body contains <div data-widget="name" data-key="..."></div>;
   app.js calls mountWidgets() after every render. Widget state lives in WS[key], so re-renders keep it. */
(() => {
const W = window.W = {}, WS = window.WS = {};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = r => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
const color = v => { const p = document.createElement('i'); p.style.color = `var(${v})`; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; };
const rgb = c => (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
const isDark = () => { const [r, g, b] = rgb(color('--bg')); return r + g + b < 300; };
const C1 = () => isDark() ? [255, 106, 64] : [255, 74, 28];   // class 1 / positive
const C0 = () => isDark() ? [106, 160, 255] : [37, 99, 235];  // class 0 / negative
const css = a => `rgb(${a[0]},${a[1]},${a[2]})`;
const fitCanvas = (cv, h) => {
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || 300;
  h = h || w;
  cv.style.height = h + 'px';
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return {ctx, w, h};
};
const num = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('ru-RU', {maximumFractionDigits: d});
const money = v => Math.round(v).toLocaleString('ru-RU');

/* chart width in px: narrower on phones, so labels are not scaled down */
const fitW = w => Math.max(250, Math.min(w, document.documentElement.clientWidth - 76));

/* SVG line chart. series: [{v:[...], c:'var(--acc)', dash}] */
const lineChart = ({w = 640, h = 220, series, yMin, yMax, fmt = v => num(v), n, xl = i => i + 1, marks = [], ticks = 12}) => {
  w = fitW(w); ticks = Math.min(ticks, Math.floor((w - 76) / 44));
  const all = series.flatMap(s => s.v).filter(v => isFinite(v));
  let lo = yMin != null ? yMin : Math.min(...all, 0), hi = yMax != null ? yMax : Math.max(...all, 1);
  if (!all.length) { lo = 0; hi = 1; }
  if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
  const P = {l: fmt(hi) === '' ? 16 : 62, r: 14, t: 12, b: 26}, N = n || Math.max(2, ...series.map(s => s.v.length));
  const X = i => P.l + i * (w - P.l - P.r) / (N - 1), Y = v => P.t + (hi - v) / (hi - lo) * (h - P.t - P.b);
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4, y = Y(v); g += `<line x1="${P.l}" x2="${w - P.r}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${P.l - 8}" y="${y + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${esc(fmt(v))}</text>`; }
  const step = Math.max(1, Math.ceil(N / ticks));
  for (let i = 0; i < N; i += step) g += `<text x="${X(i)}" y="${h - 6}" text-anchor="middle" font-size="12" fill="var(--mute)">${esc(xl(i))}</text>`;
  for (const m of marks) g += `<line x1="${X(m.i)}" x2="${X(m.i)}" y1="${P.t}" y2="${h - P.b}" stroke="var(--mute)" stroke-dasharray="3 3"/><text x="${X(m.i) + 4}" y="${P.t + 12}" font-size="12" fill="var(--mute)">${esc(m.t)}</text>`;
  const lines = series.map(s => { const pts = s.v.map((v, i) => isFinite(v) ? [X(i), Y(clamp(v, lo, hi))] : null).filter(Boolean); if (!pts.length) return '';
    return `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('')}" fill="none" stroke="${s.c}" stroke-width="${s.wd || 2.5}" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="6 4"' : ''}/>` + (s.dots ? pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${s.c}"/>`).join('') : ''); }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;max-height:${h}px" aria-hidden="true">${g}${lines}</svg>`;
};
const legend = items => `<div class="legend">${items.map(([c, t, dash]) => `<span><i style="background:${c}${dash ? ';opacity:.6' : ''}"></i>${esc(t)}</span>`).join('')}</div>`;
window.WH = {esc, clamp, rng, gauss, color, rgb, css, C0, C1, isDark, fitCanvas, num, money, fitW, lineChart, legend};

window.mountWidgets = root => {
  root.querySelectorAll('[data-widget]').forEach(el => {
    const f = W[el.dataset.widget];
    if (!f || el.dataset.on) return;
    el.dataset.on = '1'; el.classList.add('wg');
    try { f(el, el.dataset.key || el.dataset.widget); } catch (e) { console.error(e); el.innerHTML = '<p class="muted">Не удалось запустить интерактив в этом браузере.</p>'; }
  });
};
/* run cb every animation frame while el is in the document */
const loop = (el, cb) => { const f = t => { if (!el.isConnected) return; if (cb(t) !== false) requestAnimationFrame(f); }; requestAnimationFrame(f); };
WH.loop = loop;
const slider = (id, label, min, max, step, val, fmt) => `<label class="sl"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output id="${id}-o">${fmt ? fmt(val) : val}</output></label>`;
WH.slider = slider;

/* =============== 1. Single neuron =============== */
const USERS = [[8, 4, 1], [6, 5, 1], [9, 2, 1], [4, 7, 1], [7, 6, 1], [3, 8, 1], [9, 5, 1], [2, 5.5, 1],
  [1, 1, 0], [2, 3, 0], [5, 1, 0], [3, 2, 0], [6, 0.5, 0], [1, 6, 0], [4, 3, 0]];
const sig = z => 1 / (1 + Math.exp(-z));
W.neuron = (el, key) => {
  const st = WS[key] = WS[key] || {w1: 0.5, w2: -0.5, b: 0, px: 5, py: 5, anim: 0};
  el.innerHTML = `<h5>Нейрон своими руками</h5>
<p class="muted" style="margin:0 0 10px">Нейрон предсказывает, купит ли пользователь подписку. Вход x₁: сколько раз открыл приложение за неделю, x₂: сколько минут провёл на странице тарифов. Двигайте веса так, чтобы оранжевая зона («купит») накрыла оранжевые точки. Или нажмите «Обучить», и нейрон подберёт веса сам.</p>
<div class="two"><div><canvas id="nc"></canvas><p class="note">● купил &nbsp; ○ не купил &nbsp; Нажмите на поле, чтобы проверить своего пользователя.</p></div>
<div>${slider('nw1', 'w₁', -2, 2, 0.05, st.w1)}${slider('nw2', 'w₂', -2, 2, 0.05, st.w2)}${slider('nb', 'b', -16, 6, 0.1, st.b)}
<div class="formula" id="nf" style="background:var(--bg)"></div>
<div class="kpis"><div class="kpi"><b id="nacc"></b><span>верных ответов</span></div><div class="kpi"><b id="nloss"></b><span>ошибка (log loss)</span></div></div>
<div class="row"><button class="btn sm acc" id="ntrain">Обучить градиентным спуском</button><button class="btn sm ghost" id="nreset">Сбросить</button></div></div></div>`;
  const cv = el.querySelector('#nc');
  const stats = () => { let ok = 0, L = 0; for (const [a, b, y] of USERS) { const p = sig(st.w1 * a + st.w2 * b + st.b); ok += (p > 0.5) === !!y; L -= y ? Math.log(Math.max(p, 1e-9)) : Math.log(Math.max(1 - p, 1e-9)); } return [ok, L / USERS.length]; };
  const draw = () => {
    const {ctx, w, h} = fitCanvas(cv, Math.min(cv.clientWidth, 320)), c1 = C1(), c0 = C0(), G = 40;
    const img = ctx.createImageData(G, G);
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const x = (i + 0.5) / G * 10, y = (1 - (j + 0.5) / G) * 10, p = sig(st.w1 * x + st.w2 * y + st.b), o = (j * G + i) * 4, c = p > 0.5 ? c1 : c0, a = Math.abs(p - 0.5) * 2;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 30 + a * 90; }
    const off = document.createElement('canvas'); off.width = G; off.height = G; off.getContext('2d').putImageData(img, 0, 0);
    ctx.clearRect(0, 0, w, h); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, w, h);
    const X = v => v / 10 * w, Y = v => h - v / 10 * h;
    ctx.strokeStyle = color('--line'); ctx.lineWidth = 1; ctx.font = '12px system-ui'; ctx.fillStyle = color('--mute');
    ctx.fillText('x₁ открытий →', w - 92, h - 6); ctx.save(); ctx.translate(12, 100); ctx.rotate(-Math.PI / 2); ctx.fillText('x₂ мин. на тарифах →', -30, 0); ctx.restore();
    for (const [a, b, y] of USERS) { ctx.beginPath(); ctx.arc(X(a), Y(b), 7, 0, 7); ctx.lineWidth = 2.5; ctx.strokeStyle = css(y ? c1 : c0); if (y) { ctx.fillStyle = css(c1); ctx.fill(); } else { ctx.fillStyle = color('--bg'); ctx.fill(); } ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(X(st.px) - 8, Y(st.py)); ctx.lineTo(X(st.px) + 8, Y(st.py)); ctx.moveTo(X(st.px), Y(st.py) - 8); ctx.lineTo(X(st.px), Y(st.py) + 8); ctx.strokeStyle = color('--ink'); ctx.lineWidth = 2.5; ctx.stroke();
  };
  const upd = () => {
    for (const k of ['w1', 'w2', 'b']) { const i = el.querySelector('#n' + k); i.value = st[k]; el.querySelector('#n' + k + '-o').textContent = num(st[k]); }
    const z = st.w1 * st.px + st.w2 * st.py + st.b, p = sig(z), [ok, L] = stats();
    el.querySelector('#nf').innerHTML = `z = ${num(st.w1)}·${num(st.px, 1)} + ${st.w2 < 0 ? `(${num(st.w2)})` : num(st.w2)}·${num(st.py, 1)} + (${num(st.b)}) = <b>${num(z)}</b><br>σ(z) = <b>${num(p)}</b> → ${p > 0.5 ? 'купит' : 'не купит'}`;
    el.querySelector('#nacc').textContent = ok + '/' + USERS.length;
    el.querySelector('#nloss').textContent = num(L);
    draw();
  };
  for (const k of ['w1', 'w2', 'b']) el.querySelector('#n' + k).addEventListener('input', e => { st[k] = +e.target.value; st.anim = 0; upd(); });
  cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(); st.px = clamp((e.clientX - r.left) / r.width * 10, 0, 10); st.py = clamp((1 - (e.clientY - r.top) / r.height) * 10, 0, 10); upd(); });
  el.querySelector('#nreset').onclick = () => { Object.assign(st, {w1: 0.5, w2: -0.5, b: 0, anim: 0}); upd(); };
  el.querySelector('#ntrain').onclick = () => {
    st.anim = 160;
    loop(el, () => {
      if (st.anim <= 0) return false;
      for (let it = 0; it < 25; it++) { let g1 = 0, g2 = 0, gb = 0; for (const [a, b, y] of USERS) { const d = sig(st.w1 * a + st.w2 * b + st.b) - y; g1 += d * a; g2 += d * b; gb += d; }
        const n = USERS.length; st.w1 = clamp(st.w1 - 0.03 * g1 / n, -2, 2); st.w2 = clamp(st.w2 - 0.03 * g2 / n, -2, 2); st.b = clamp(st.b - 0.25 * gb / n, -16, 6); }
      st.anim--; upd();
    });
  };
  upd();
  new ResizeObserver(() => el.isConnected && draw()).observe(cv);
};

/* =============== 2. Gradient descent =============== */
const LF = w => 0.25 * w ** 4 - 1.2 * w * w + 0.4 * w + 2.2, DLF = w => w ** 3 - 2.4 * w + 0.4;
W.gd = (el, key) => {
  const st = WS[key] = WS[key] || {w0: 2.6, lr: 0.05, path: [2.6], run: 0};
  const lrs = [0.005, 0.02, 0.05, 0.1, 0.2, 0.35, 0.5];
  el.innerHTML = `<h5>Градиентный спуск</h5>
<p class="muted" style="margin:0 0 10px">Кривая это функция потерь: чем ниже, тем точнее модель. Шарик делает шаг против наклона (градиента). Размер шага задаёт learning rate. Нажмите на кривую, чтобы выбрать стартовую точку.</p>
<canvas id="gc"></canvas>
<div class="row">${slider('glr', 'Learning rate', 0, lrs.length - 1, 1, lrs.indexOf(st.lr), i => lrs[i])}</div>
<div class="row"><button class="btn sm" id="gstep">Шаг</button><button class="btn sm acc" id="grun">20 шагов</button><button class="btn sm ghost" id="greset">Сначала</button><span id="gmsg" class="muted"></span></div>`;
  const cv = el.querySelector('#gc'), R = [-2.6, 2.6];
  const draw = () => {
    const {ctx, w, h} = fitCanvas(cv, 240), X = v => (v - R[0]) / (R[1] - R[0]) * w, Y = v => h - 16 - v / 5.2 * (h - 30);
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath(); for (let i = 0; i <= 200; i++) { const v = R[0] + (R[1] - R[0]) * i / 200; ctx[i ? 'lineTo' : 'moveTo'](X(v), Y(LF(v))); }
    ctx.strokeStyle = color('--ink'); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = color('--mute'); ctx.font = '12px system-ui'; ctx.fillText('вес w →', w - 52, h - 2); ctx.fillText('потери', 4, 12);
    const p = st.path, acc = color('--acc');
    ctx.strokeStyle = acc; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath();
    p.forEach((v, i) => { const vv = clamp(v, R[0], R[1]); ctx[i ? 'lineTo' : 'moveTo'](X(vv), Y(Math.min(LF(vv), 5.2))); }); ctx.stroke(); ctx.setLineDash([]);
    p.forEach((v, i) => { if (Math.abs(v) > R[1]) return; ctx.beginPath(); ctx.arc(X(v), Y(LF(v)), i === p.length - 1 ? 8 : 3.5, 0, 7); ctx.fillStyle = acc; ctx.globalAlpha = i === p.length - 1 ? 1 : .55; ctx.fill(); ctx.globalAlpha = 1; });
  };
  const msg = () => {
    const p = st.path, w = p[p.length - 1], m = el.querySelector('#gmsg');
    if (!isFinite(w) || Math.abs(w) > R[1]) m.innerHTML = '<b style="color:var(--bad)">Разошлось:</b> шаг слишком большой, вес улетел.';
    else if (p.length > 3 && Math.abs(DLF(w)) < 0.02) m.innerHTML = (w > 0 ? '<b>Застрял в локальном минимуме.</b> Справа не самая низкая точка. Попробуйте другой старт или больший шаг.' : '<b style="color:var(--ok)">Глобальный минимум найден.</b>') + ` Шагов: ${p.length - 1}`;
    else if (p.length > 4 && Math.sign(p[p.length - 1] - p[p.length - 2]) !== Math.sign(p[p.length - 2] - p[p.length - 3])) m.textContent = `Шаг ${p.length - 1}: шарик скачет через яму, learning rate великоват.`;
    else m.textContent = `Шаг ${p.length - 1}: w = ${num(w)}, потери = ${num(LF(w))}`;
  };
  const step = () => { const w = st.path[st.path.length - 1]; if (!isFinite(w) || Math.abs(w) > R[1]) return; st.path.push(w - st.lr * DLF(w)); if (st.path.length > 400) st.path.shift(); draw(); msg(); };
  el.querySelector('#glr').oninput = e => { st.lr = lrs[+e.target.value]; el.querySelector('#glr-o').textContent = st.lr; };
  el.querySelector('#gstep').onclick = step;
  el.querySelector('#grun').onclick = () => { let k = 20, t = 0; loop(el, ts => { if (ts - t < 90) return; t = ts; step(); return --k > 0; }); };
  el.querySelector('#greset').onclick = () => { st.path = [st.w0]; draw(); msg(); };
  cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(); st.w0 = R[0] + (e.clientX - r.left) / r.width * (R[1] - R[0]); st.path = [st.w0]; draw(); msg(); });
  draw(); msg();
  new ResizeObserver(() => el.isConnected && draw()).observe(cv);
};

/* =============== 3. Neural network playground =============== */
const makeNet = (sizes, r) => sizes.slice(1).map((n, i) => { const m = sizes[i], s = Math.sqrt(1 / m) * 1.2; return {W: Array.from({length: n}, () => Array.from({length: m}, () => gauss(r) * s)), b: new Array(n).fill(0)}; });
const fwd = (net, x) => { const acts = [x]; let a = x; net.forEach((L, li) => { const last = li === net.length - 1; a = L.W.map((row, j) => { let z = L.b[j]; for (let k = 0; k < row.length; k++) z += row[k] * a[k]; return last ? sig(z) : Math.tanh(z); }); acts.push(a); }); return acts; };
const trainBatch = (net, batch, lr) => {
  const gW = net.map(L => L.W.map(r => r.map(() => 0))), gb = net.map(L => L.b.map(() => 0));
  for (const [x, y] of batch) {
    const acts = fwd(net, x); let delta = [acts[acts.length - 1][0] - y];
    for (let li = net.length - 1; li >= 0; li--) {
      const L = net[li], ain = acts[li];
      for (let j = 0; j < L.W.length; j++) { gb[li][j] += delta[j]; for (let k = 0; k < ain.length; k++) gW[li][j][k] += delta[j] * ain[k]; }
      if (li > 0) { const nd = new Array(ain.length).fill(0); for (let k = 0; k < ain.length; k++) { let s = 0; for (let j = 0; j < L.W.length; j++) s += L.W[j][k] * delta[j]; nd[k] = s * (1 - ain[k] * ain[k]); } delta = nd; }
    }
  }
  const m = batch.length;
  net.forEach((L, li) => { L.W.forEach((r, j) => { for (let k = 0; k < r.length; k++) r[k] -= lr * gW[li][j][k] / m; }); for (let j = 0; j < L.b.length; j++) L.b[j] -= lr * gb[li][j] / m; });
};
const evalNet = (net, data) => { let L = 0, ok = 0; for (const [x, y] of data) { const p = fwd(net, x).pop()[0]; L -= y ? Math.log(Math.max(p, 1e-7)) : Math.log(Math.max(1 - p, 1e-7)); ok += (p > 0.5) === !!y; } return [L / data.length, ok / data.length]; };
const genData = (ds, n, noise, r) => {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const l = i % 2; let x, y;
    if (ds === 'circle') { const rad = l ? r() * 0.42 : 0.62 + r() * 0.33, a = r() * 2 * Math.PI; x = rad * Math.cos(a); y = rad * Math.sin(a); }
    else if (ds === 'xor') { x = r() * 1.8 - 0.9; y = r() * 1.8 - 0.9; x += x > 0 ? 0.06 : -0.06; y += y > 0 ? 0.06 : -0.06; if ((x * y > 0) !== !!l) x = -x; }
    else if (ds === 'spiral') { const t = (Math.floor(i / 2) + r() * 0.5) / (n / 2), rad = 0.1 + t * 0.82, a = t * 3.2 * Math.PI + (l ? Math.PI : 0); x = rad * Math.cos(a); y = rad * Math.sin(a); }
    else { const c = l ? 0.42 : -0.42; x = c + gauss(r) * 0.22; y = c + gauss(r) * 0.22; }
    x += gauss(r) * noise; y += gauss(r) * noise;
    pts.push([[clamp(x, -1, 1), clamp(y, -1, 1)], l]);
  }
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const cut = Math.round(pts.length * 0.7);
  return {train: pts.slice(0, cut), val: pts.slice(cut)};
};
const LAYERS = {'2': [2], '4': [4], '8': [8], '4,4': [4, 4], '8,8': [8, 8], '16,16': [16, 16]};
const DS = {gauss: 'Два облака', circle: 'Круг', xor: 'XOR', spiral: 'Спираль'};
W.playground = (el, key) => {
  const st = WS[key] = WS[key] || Object.assign({ds: 'circle', n: 200, noise: 0.05, layers: '4', lr: 0.3, seed: 7, running: false}, el.dataset.cfg ? JSON.parse(el.dataset.cfg) : {});
  const reset = (newData) => {
    if (newData) st.seed++;
    const r = rng(st.seed * 9973);
    st.data = genData(st.ds, st.n, st.noise, r);
    st.net = makeNet([2, ...LAYERS[st.layers], 1], rng(st.seed * 31 + st.layers.length));
    st.epoch = 0; st.hist = {tr: [], va: []}; st.best = {v: Infinity, e: 0};
    record();
  };
  const record = () => { const [lt, at] = evalNet(st.net, st.data.train), [lv, av] = evalNet(st.net, st.data.val); st.cur = {lt, at, lv, av}; st.hist.tr.push(lt); st.hist.va.push(lv); if (lv < st.best.v - 1e-4) st.best = {v: lv, e: st.epoch}; if (st.hist.tr.length > 300) { st.hist.tr = st.hist.tr.filter((_, i) => i % 2 === 0); st.hist.va = st.hist.va.filter((_, i) => i % 2 === 0); st.hist.k = (st.hist.k || 1) * 2; } };
  const params = () => st.net.reduce((s, L) => s + L.W.length * (L.W[0].length + 1), 0);
  const opt = (id, o, cur, lab) => `<label class="sel"><span>${lab}</span><select id="${id}">${Object.entries(o).map(([k, v]) => `<option value="${k}" ${String(k) === String(cur) ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`;
  el.innerHTML = `<h5>Песочница: обучите нейросеть</h5>
<p class="muted" style="margin:0 0 10px">Сеть получает координаты точки и учится угадывать её цвет. Фон показывает, что сеть предсказывает в каждой точке поля. 70% точек используются для обучения (train), 30% для проверки (validation, обведены).</p>
<div class="row">${opt('pds', DS, st.ds, 'Данные')}${opt('pl', Object.fromEntries(Object.keys(LAYERS).map(k => [k, k.split(',').map(x => x + ' нейр.').join(' → ')])), st.layers, 'Скрытые слои')}${opt('plr', {0.03: '0.03', 0.1: '0.1', 0.3: '0.3', 1: '1', 3: '3', 10: '10'}, st.lr, 'Learning rate')}${opt('pn', {40: '40', 100: '100', 200: '200', 400: '400'}, st.n, 'Точек')}${opt('pno', {0: 'нет', 0.05: 'мало', 0.15: 'средне', 0.3: 'много'}, st.noise, 'Шум')}</div>
<div class="row"><button class="btn sm acc" id="pplay"></button><button class="btn sm" id="pstep">+10 эпох</button><button class="btn sm ghost" id="preset">Новые веса</button><button class="btn sm ghost" id="pnew">Новые данные</button></div>
<div class="two"><div><canvas id="pc"></canvas></div><div>
<div class="kpis"><div class="kpi"><b id="pep"></b><span>эпоха</span></div><div class="kpi"><b id="pat"></b><span>точность train</span></div><div class="kpi"><b id="pav"></b><span>точность validation</span></div><div class="kpi"><b id="ppar"></b><span>параметров</span></div></div>
<div id="pchart" style="margin-top:10px"></div>${legend([['var(--acc)', 'ошибка на train'], ['var(--ink)', 'ошибка на validation']])}
<p id="pmsg" class="note" style="min-height:3em"></p><div id="pnet"></div></div></div>`;
  const cv = el.querySelector('#pc');
  const drawField = () => {
    const {ctx, w, h} = fitCanvas(cv, Math.min(cv.clientWidth, 340)), G = 48, c1 = C1(), c0 = C0();
    const img = ctx.createImageData(G, G);
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const p = fwd(st.net, [(i + 0.5) / G * 2 - 1, 1 - (j + 0.5) / G * 2]).pop()[0], o = (j * G + i) * 4, c = p > 0.5 ? c1 : c0;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 25 + Math.abs(p - 0.5) * 2 * 110; }
    const off = document.createElement('canvas'); off.width = G; off.height = G; off.getContext('2d').putImageData(img, 0, 0);
    ctx.clearRect(0, 0, w, h); ctx.drawImage(off, 0, 0, w, h);
    const X = v => (v + 1) / 2 * w, Y = v => (1 - v) / 2 * h, bg = color('--bg');
    for (const [[x, y], l] of st.data.train) { ctx.beginPath(); ctx.arc(X(x), Y(y), 4, 0, 7); ctx.fillStyle = css(l ? c1 : c0); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = bg; ctx.stroke(); }
    for (const [[x, y], l] of st.data.val) { ctx.beginPath(); ctx.arc(X(x), Y(y), 4.5, 0, 7); ctx.fillStyle = css(l ? c1 : c0); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = color('--ink'); ctx.stroke(); }
  };
  const drawNet = () => {
    const sizes = [2, ...LAYERS[st.layers], 1], W2 = 300, H = 130, cols = sizes.length, X = i => 16 + i * (W2 - 32) / (cols - 1), Y = (j, n) => n === 1 ? H / 2 : 10 + j * (H - 20) / (n - 1);
    let s = '';
    st.net.forEach((L, li) => L.W.forEach((row, j) => row.forEach((wt, k) => { s += `<line x1="${X(li)}" y1="${Y(k, sizes[li])}" x2="${X(li + 1)}" y2="${Y(j, sizes[li + 1])}" stroke="${wt > 0 ? 'var(--acc)' : css(C0())}" stroke-width="${(0.3 + Math.min(3, Math.abs(wt))).toFixed(2)}" opacity="${(0.25 + Math.min(0.75, Math.abs(wt) / 2)).toFixed(2)}"/>`; })));
    sizes.forEach((n, i) => { for (let j = 0; j < n; j++) s += `<circle cx="${X(i)}" cy="${Y(j, n)}" r="${n > 8 ? 3.5 : 5.5}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/>`; });
    el.querySelector('#pnet').innerHTML = `<svg viewBox="0 0 ${W2} ${H}" width="100%" style="max-width:340px;display:block" aria-hidden="true">${s}</svg><p class="note">Связи: оранжевые положительные, синие отрицательные, толщина это величина веса.</p>`;
  };
  const stats = () => {
    const c = st.cur;
    el.querySelector('#pep').textContent = st.epoch; el.querySelector('#pat').textContent = Math.round(c.at * 100) + '%'; el.querySelector('#pav').textContent = Math.round(c.av * 100) + '%'; el.querySelector('#ppar').textContent = params();
    const k = st.hist.k || 1;
    el.querySelector('#pchart').innerHTML = lineChart({w: 360, h: 150, series: [{v: st.hist.tr, c: 'var(--acc)'}, {v: st.hist.va, c: 'var(--ink)'}], yMin: 0, yMax: Math.max(0.8, Math.min(2, Math.max(...st.hist.va, ...st.hist.tr))), xl: i => i * k, n: Math.max(st.hist.tr.length, 2), ticks: 4});
    let m = '';
    if (st.epoch > 60 && c.lv > st.best.v * 1.15 + 0.02 && c.lt < c.lv) m = `<b style="color:var(--bad)">Переобучение:</b> на train ошибка падает, а на validation растёт с эпохи ${st.best.e}. Сеть запоминает шум вместо закономерности. Лучшая точка для остановки (early stopping) была на эпохе ${st.best.e}.`;
    else if (st.epoch > 150 && c.at < 0.8) m = 'Сеть не справляется. Попробуйте больше нейронов, другой learning rate или больше эпох.';
    else if (st.epoch > 20 && c.av > 0.95) m = '<b style="color:var(--ok)">Отлично:</b> сеть нашла закономерность и хорошо работает на новых точках.';
    else if (st.epoch === 0) m = 'Нажмите «Обучать». Подсказка: для переобучения возьмите 40 точек, много шума и 16 → 16 нейронов.';
    el.querySelector('#pmsg').innerHTML = m;
    el.querySelector('#pplay').textContent = st.running ? 'Пауза' : 'Обучать';
  };
  const epoch = () => { const tr = st.data.train, bs = 10; const idx = tr.map((_, i) => i).sort(() => Math.random() - 0.5); for (let i = 0; i < idx.length; i += bs) trainBatch(st.net, idx.slice(i, i + bs).map(j => tr[j]), st.lr); st.epoch++; record(); };
  const render = () => { drawField(); stats(); };
  let frame = 0;
  const start = () => loop(el, () => { if (!st.running) return false; epoch(); epoch(); if (++frame % 2 === 0) render(); if (frame % 20 === 0) drawNet(); if (st.epoch >= 3000) { st.running = false; render(); drawNet(); return false; } });
  el.querySelector('#pplay').onclick = () => { st.running = !st.running; if (st.running) start(); stats(); };
  el.querySelector('#pstep').onclick = () => { for (let i = 0; i < 10; i++) epoch(); render(); drawNet(); };
  el.querySelector('#preset').onclick = () => { st.running = false; reset(false); render(); drawNet(); };
  el.querySelector('#pnew').onclick = () => { st.running = false; reset(true); render(); drawNet(); };
  const bind = (id, k, f) => { el.querySelector(id).onchange = e => { st[k] = f(e.target.value); st.running = false; reset(false); render(); drawNet(); }; };
  bind('#pds', 'ds', String); bind('#pl', 'layers', String); bind('#pn', 'n', Number); bind('#pno', 'noise', Number);
  el.querySelector('#plr').onchange = e => { st.lr = +e.target.value; };
  if (!st.net) reset(false);
  render(); drawNet();
  if (st.running) start();
  new ResizeObserver(() => el.isConnected && drawField()).observe(cv);
};

/* =============== 4. Next token & temperature =============== */
const NEXT = [
  {p: 'Главная задача продакт-менеджера —', t: [['понять', 2.6], ['находить', 2.0], ['создавать', 1.7], ['решать', 1.5], ['управлять', 1.0], ['приоритизировать', 0.7], ['писать', -0.2], ['пить', -1.6], ['спорить', -2.2]]},
  {p: 'Чтобы проверить гипотезу, команда запустила', t: [['A/B-тест', 3.0], ['опрос', 1.6], ['пилот', 1.3], ['MVP', 1.2], ['интервью', 0.9], ['рекламу', -0.3], ['ракету', -2.5], ['кофемашину', -3.0]]}
];
W.tokens = (el, key) => {
  const st = WS[key] = WS[key] || {i: 0, T: 1, topk: 0, out: []};
  el.innerHTML = `<h5>Как LLM выбирает следующее слово</h5>
<p class="muted" style="margin:0 0 10px">Модель выдаёт оценку (logit) каждому возможному следующему токену. Softmax превращает оценки в вероятности, а температура меняет их «остроту». Ниже упрощённый пример с несколькими кандидатами (у настоящей модели их десятки тысяч).</p>
<div class="row"><label class="sel"><span>Начало текста</span><select id="tp">${NEXT.map((n, i) => `<option value="${i}" ${i === st.i ? 'selected' : ''}>${esc(n.p)}</option>`).join('')}</select></label></div>
<div class="row">${slider('tT', 'Температура', 0.1, 2, 0.1, st.T, v => num(v, 1))}<label class="sel"><span>Top-k</span><select id="tk"><option value="0">все</option><option value="3">3</option><option value="1">1 (жадно)</option></select></label></div>
<div id="tbars" class="bars"></div>
<div class="row"><button class="btn sm acc" id="tgen">Сгенерировать 10 раз</button><button class="btn sm ghost" id="tclr">Очистить</button></div>
<div id="tout" class="chips"></div><p class="note" id="tnote"></p>`;
  el.querySelector('#tk').value = st.topk;
  const probs = () => { const n = NEXT[st.i].t, idx = n.map((_, i) => i).sort((a, b) => n[b][1] - n[a][1]), keep = new Set(st.topk ? idx.slice(0, st.topk) : idx), ex = n.map(([, l], i) => keep.has(i) ? Math.exp(l / st.T) : 0), s = ex.reduce((a, b) => a + b, 0); return ex.map(e => e / s); };
  const upd = () => {
    const n = NEXT[st.i].t, p = probs();
    el.querySelector('#tbars').innerHTML = n.map(([w], i) => `<div><span>${esc(w)}</span><span style="display:flex;align-items:center;gap:8px"><i style="width:${(p[i] * 85).toFixed(1)}%;min-width:2px;padding:0;height:16px"></i><small class="muted">${num(p[i] * 100, 1)}%</small></span></div>`).join('');
    el.querySelector('#tout').innerHTML = st.out.map(w => `<span class="chip">${esc(NEXT[st.i].p.split(' ').slice(-1)[0])} <b>${esc(w)}</b></span>`).join('');
    const uniq = new Set(st.out).size;
    el.querySelector('#tnote').textContent = st.out.length ? `Разных вариантов: ${uniq} из ${st.out.length}. ${st.T < 0.4 || st.topk === 1 ? 'Низкая температура: ответы почти одинаковые и предсказуемые.' : st.T > 1.4 ? 'Высокая температура: больше разнообразия, но появляются странные слова.' : ''}` : '';
  };
  el.querySelector('#tp').onchange = e => { st.i = +e.target.value; st.out = []; upd(); };
  el.querySelector('#tT').oninput = e => { st.T = +e.target.value; el.querySelector('#tT-o').textContent = num(st.T, 1); upd(); };
  el.querySelector('#tk').onchange = e => { st.topk = +e.target.value; upd(); };
  el.querySelector('#tgen').onclick = () => { const n = NEXT[st.i].t, p = probs(); st.out = []; for (let k = 0; k < 10; k++) { let r = Math.random(), i = 0; while (i < p.length - 1 && (r -= p[i]) > 0) i++; st.out.push(n[i][0]); } upd(); };
  el.querySelector('#tclr').onclick = () => { st.out = []; upd(); };
  upd();
};
})();
