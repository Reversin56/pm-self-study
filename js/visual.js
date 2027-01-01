/* Visual layer for lessons: animated SVG diagrams, metric cards, "main in 30 seconds",
   collapsible sections, term cards and lesson illustrations.
   Lesson bodies reference diagrams with <div data-dia="name"></div> and metric cards with <div data-mc="ltv,cac"></div>. */
(() => {
const D = window.D;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const plain = s => String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const REG = {}; let uid = 0;
const reg = items => { const id = 'v' + (++uid); REG[id] = items; return id; };
const f1 = n => Math.round(n * 10) / 10;

/* split a label into at most two lines */
const lines = (s, max = 13) => {
  if (s.length <= max || !s.includes(' ')) return [s];
  const mid = s.length / 2; let best = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return [s.slice(0, best), s.slice(best + 1)];
};
const tspan = (s, x, y, max, lh = 22) => { const L = lines(s, max); return L.map((t, i) => `<tspan x="${x}" y="${f1(y + (i - (L.length - 1) / 2) * lh)}">${esc(t)}</tspan>`).join(''); };

/* smooth path through points (Catmull-Rom → cubic Bézier) */
const smooth = P => { let d = `M${f1(P[0][0])},${f1(P[0][1])}`; for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2; d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])},${f1(p2[1])}`; } return d; };

const shell = (spec, art, type) => {
  const id = reg(spec.items), first = spec.items[0];
  return `<figure class="dia dia-${type}" data-reg="${id}">${spec.title ? `<figcaption><b>${esc(spec.title)}</b><span>Нажмите на элемент схемы</span></figcaption>` : ''}
<div class="dia-art">${art}</div>
<div class="dia-desc" aria-live="polite">${descHtml(first)}</div></figure>`;
};
const descHtml = it => it ? `<b>${esc(it.k)}</b>${it.s ? ` <span class="muted">· ${esc(it.s)}</span>` : ''}<div>${it.d || ''}</div>` : '';

/* ---------- diagram types ---------- */
const T = {};

T.funnel = s => {
  const n = s.items.length, W = 600, H = n * 62 + 4, top = 600, bot = 230;
  const w = i => top - (top - bot) * i / n;
  const art = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.title || 'Воронка')}">${s.items.map((it, i) => {
    const y = i * 62 + 2, a = w(i), b = w(i + 1);
    return `<g class="di seg" data-i="${i}" style="--d:${i * .12}s" tabindex="0"><path d="M${f1(300 - a / 2)},${y} L${f1(300 + a / 2)},${y} L${f1(300 + b / 2)},${y + 56} L${f1(300 - b / 2)},${y + 56}Z"/><text x="300" y="${y + 35}" text-anchor="middle"><tspan class="tb">${esc(it.k)}</tspan>${it.s && b > 330 ? `<tspan class="ts"> · ${esc(it.s)}</tspan>` : ''}</text></g>`;
  }).join('')}<circle class="drop" r="6" cx="300" cy="0"><animate attributeName="cy" from="0" to="${H}" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0" dur="2.4s" repeatCount="indefinite"/></circle></svg>`;
  return shell(s, art, 'funnel');
};

T.cycle = s => {
  const n = s.items.length, cx = 280, cy = 225, rx = 190, ry = 160;
  const pos = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; };
  const ring = `M${cx},${cy - ry} A${rx},${ry} 0 1,1 ${cx - .01},${cy - ry} Z`;
  const arrows = s.items.map((_, i) => { const a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / n, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a), ang = Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)) * 180 / Math.PI; return `<path class="arr" d="M-7,-6 L5,0 L-7,6" transform="translate(${f1(x)},${f1(y)}) rotate(${f1(ang)})"/>`; }).join('');
  const art = `<svg viewBox="0 0 560 450" role="img" aria-label="${esc(s.title || 'Цикл')}"><path class="ring" d="${ring}"/>${arrows}
<circle class="runner" r="9"><animateMotion dur="${n * 1.4}s" repeatCount="indefinite" path="${ring}"/></circle>
${s.center ? `<text class="cen" x="${cx}" y="${cy}" text-anchor="middle">${tspan(s.center, cx, cy - (s.sub ? 10 : 0), 14, 26)}</text>${s.sub ? `<text class="ts" text-anchor="middle">${tspan(s.sub, cx, cy + 34, 16, 22)}</text>` : ''}` : ''}
${s.items.map((it, i) => { const [x, y] = pos(i); return `<g class="di node" data-i="${i}" style="--d:${i * .1}s" tabindex="0"><rect x="${f1(x - 82)}" y="${f1(y - 28)}" width="164" height="56" rx="14"/><text x="${f1(x)}" y="${f1(y + 7)}" text-anchor="middle">${tspan(it.k, f1(x), y + 7, 13, 21)}</text></g>`; }).join('')}</svg>`;
  return shell(s, art, 'cycle');
};

T.flow = s => {
  const art = `<div class="flow ${s.packets ? 'pk' : ''}">${s.items.map((it, i) => `${i ? '<span class="fa" aria-hidden="true"><i></i></span>' : ''}<button class="di fs" data-i="${i}" style="--d:${i * .15}s"><span class="fn">${it.icon || i + 1}</span><b>${esc(it.k)}</b>${it.s ? `<small>${esc(it.s)}</small>` : ''}</button>`).join('')}</div>`;
  return shell(s, art, 'flow');
};

T.tree = s => {
  let i = 0; const items = [];
  const node = (it, cls) => { items.push(it); return `<button class="di tn ${cls}" data-i="${i++}" style="--d:${(i - 1) * .06}s"><b>${esc(it.k)}</b>${it.s ? `<small>${esc(it.s)}</small>` : ''}</button>`; };
  const root = node(s.root, 'root');
  const cols = s.kids.map(c => `<div class="tcol">${node(c, 'mid')}${c.kids ? `<div class="tleaf">${c.kids.map(l => node(l, 'leaf')).join('')}</div>` : ''}</div>`).join('');
  const sp = {...s, items};
  return shell(sp, `<div class="tree"><div class="troot">${root}</div><div class="tkids">${cols}</div></div>`, 'tree');
};

T.pyramid = s => {
  const n = s.items.length;
  const art = `<div class="pyr">${s.items.map((it, i) => `<button class="di pl" data-i="${i}" style="--w:${Math.round(42 + 58 * i / Math.max(1, n - 1))}%;--d:${(n - i) * .1}s"><b>${esc(it.k)}</b>${it.s ? `<small>${esc(it.s)}</small>` : ''}</button>`).join('')}</div>`;
  return shell(s, art, 'pyramid');
};

T.stairs = s => {
  const n = s.items.length;
  const art = `<div class="stairs${n > 4 ? ' many' : ''}">${s.items.map((it, i) => `<button class="di st" data-i="${i}" style="--h:${Math.round(22 + 78 * (i + 1) / n)}%;--n:${f1((22 + 78 * (i + 1) / n)) / 100};--d:${i * .12}s"><span class="sv">${esc(it.v && it.v !== it.k ? it.v : '')}</span><i></i><b>${esc(it.k)}</b></button>`).join('')}</div>${s.axis ? `<div class="saxis"><span>${esc(s.axis[0])}</span><span>${esc(s.axis[1])}</span></div>` : ''}`;
  return shell(s, art, 'stairs');
};

T.eq = s => {
  const art = `<div class="eq">${s.items.map((it, i) => `${it.op ? `<span class="op">${esc(it.op)}</span>` : ''}<button class="di eb ${it.res ? 'res' : ''}" data-i="${i}" style="--d:${i * .12}s"><b>${esc(it.k)}</b>${it.s ? `<small>${esc(it.s)}</small>` : ''}</button>`).join('')}</div>`;
  return shell(s, art, 'eq');
};

T.nested = s => {
  const R = [185, 125, 68], n = s.items.length;
  const art = `<svg viewBox="0 0 600 385" role="img" aria-label="${esc(s.title || '')}">${s.items.map((it, i) => { const r = R[i] || 50, cy = 378 - r; return `<g class="di ring${i}" data-i="${i}" style="--d:${i * .18}s" tabindex="0"><circle cx="300" cy="${cy}" r="${r}"/><text x="300" y="${cy - r + (i === n - 1 ? r + 8 : 38)}" text-anchor="middle"><tspan class="tb">${esc(it.k)}</tspan></text>${it.s && i < n - 1 ? `<text class="ts" x="300" y="${cy - r + 60}" text-anchor="middle">${esc(it.s)}</text>` : ''}</g>`; }).join('')}</svg>`;
  return shell(s, art, 'nested');
};

T.venn = s => {
  const C = [[228, 155], [372, 155], [300, 278]], L = [[175, 120], [425, 120], [300, 345]];
  const art = `<svg viewBox="0 0 600 420" role="img" aria-label="${esc(s.title || '')}">${s.items.slice(0, 3).map((it, i) => `<g class="di vc vc${i}" data-i="${i}" style="--d:${i * .15}s" tabindex="0"><circle cx="${C[i][0]}" cy="${C[i][1]}" r="128"/><text x="${L[i][0]}" y="${L[i][1]}" text-anchor="middle" class="tb">${esc(it.k)}</text></g>`).join('')}
<g class="di vcen" data-i="3" tabindex="0"><circle cx="300" cy="198" r="38"/><text x="300" y="206" text-anchor="middle" class="tb">${esc(s.items[3].k)}</text></g></svg>`;
  return shell(s, art, 'venn');
};

/* line chart with optional bands; items = bands or series */
T.curve = s => {
  const X0 = 56, X1 = 584, Y0 = 26, Y1 = 290, sx = x => X0 + (X1 - X0) * x, sy = y => Y1 - (Y1 - Y0) * y;
  const items = s.bands || s.series;
  const bands = (s.bands || []).map((b, i) => `<g class="di band" data-i="${i}" tabindex="0"><rect x="${f1(sx(b.from))}" y="${Y0}" width="${f1(sx(b.to) - sx(b.from))}" height="${Y1 - Y0}"/><circle cx="${f1((sx(b.from) + sx(b.to)) / 2)}" cy="${Y0 + 18}" r="13"/><text x="${f1((sx(b.from) + sx(b.to)) / 2)}" y="${Y0 + 24}" text-anchor="middle">${i + 1}</text></g>`).join('');
  const series = s.series.map((se, i) => `<path class="ln c-${se.c || 'acc'} ${s.bands ? '' : 'di'}" ${s.bands ? '' : `data-i="${i}"`} pathLength="1" style="--d:${i * .35}s" d="${smooth(se.pts.map(p => [sx(p[0]), sy(p[1])]))}"/>`).join('');
  const mid = s.center ? `<line class="ax0" x1="${X0}" x2="${X1}" y1="${sy(.5)}" y2="${sy(.5)}"/>` : '';
  const art = `<svg viewBox="0 0 600 330" role="img" aria-label="${esc(s.title || '')}">${bands}${mid}<path class="axis" d="M${X0},${Y0 - 6} V${Y1} H${X1 + 6}"/>
<text class="al" x="${X1}" y="${Y1 + 26}" text-anchor="end">${esc(s.x || '')}</text><text class="al" transform="translate(${X0 - 14},${Y0}) rotate(-90)" text-anchor="end">${esc(s.y || '')}</text>${series}</svg>
<div class="chips dchips">${items.map((it, i) => `<button class="chip di" data-i="${i}">${s.bands ? `<em>${i + 1}</em>` : `<i class="sw c-${it.c || 'acc'}"></i>`}${esc(it.k)}</button>`).join('')}</div>`;
  return shell({...s, items}, art, 'curve');
};

/* A/B: users flow, random split, two variants, comparison */
T.ab = s => {
  const pA = 'M176,165 C230,165 230,85 300,85', pB = 'M176,165 C230,165 230,245 300,245';
  const dots = [0, .4, .8, 1.2, 1.6, 2, 2.4].map((b, i) => `<circle class="${i % 2 ? 'dB' : 'dA'}" r="7"><animateMotion dur="2.8s" begin="${b}s" repeatCount="indefinite" path="${i % 2 ? pB : pA}"/></circle>`).join('');
  const art = `<svg viewBox="0 0 640 330" role="img" aria-label="${esc(s.title || 'A/B-тест')}">
<path class="wire" d="${pA}"/><path class="wire" d="${pB}"/><path class="wire" d="M420,85 C470,85 470,165 510,165 M420,245 C470,245 470,165 510,165"/>
<g class="di" data-i="0" tabindex="0"><circle class="abox" cx="56" cy="165" r="50"/><text x="56" y="171" text-anchor="middle" class="tb">Трафик</text></g>
<g class="di" data-i="1" tabindex="0"><rect class="abox acc" x="132" y="147" width="36" height="36" rx="6" transform="rotate(45 150 165)"/><text x="150" y="216" text-anchor="middle" class="ts">50/50</text></g>
<g class="di" data-i="2" tabindex="0"><rect class="abox" x="300" y="52" width="120" height="66" rx="12"/><text x="360" y="82" text-anchor="middle" class="tb">A</text><text x="360" y="104" text-anchor="middle" class="ts">контроль</text></g>
<g class="di" data-i="3" tabindex="0"><rect class="abox accs" x="300" y="212" width="120" height="66" rx="12"/><text x="360" y="242" text-anchor="middle" class="tb">B</text><text x="360" y="264" text-anchor="middle" class="ts">новая версия</text></g>
<g class="di" data-i="4" tabindex="0"><rect class="abox" x="510" y="80" width="118" height="170" rx="12"/><rect class="abar bA" x="532" y="150" width="32" height="80"/><rect class="abar bB" x="574" y="140" width="32" height="90"/><text x="548" y="244" text-anchor="middle" class="ts" dy="0">A</text><text x="590" y="244" text-anchor="middle" class="ts">B</text><text x="569" y="110" text-anchor="middle" class="tb">${esc(s.res || 'Метрика')}</text></g>
${dots}</svg>`;
  return shell(s, art, 'ab');
};

const dia = k => { const s = D.dia && D.dia[k]; if (!s || !T[s.t]) return ''; try { return T[s.t](s); } catch (e) { console.error('dia', k, e); return ''; } };

/* ---------- metric cards ---------- */
const V = {};
V.decay = m => { const p = [[0, 1], [.08, .62], [.18, .45], [.35, .34], [.6, .29], [1, .27]].map(([x, y]) => [8 + x * 184, 8 + (1 - y) * 64]); const d = smooth(p); return `<path class="mf" d="${d} L192,72 L8,72Z"/><path class="ml" pathLength="1" d="${d}"/><circle class="mp" cx="${p[4][0]}" cy="${p[4][1]}" r="5"/>`; };
V.up = m => { const v = m.data || [3, 4, 4.5, 5.5, 6, 7.2, 8, 9.4]; const mx = Math.max(...v); return v.map((x, i) => `<rect class="mb" style="--d:${i * .06}s" x="${8 + i * 23}" y="${f1(72 - x / mx * 60)}" width="16" height="${f1(x / mx * 60)}" rx="3"/>`).join(''); };
V.area = m => { const p = [0, .3, .52, .68, .79, .87, .92, .95, .97, .98].map((y, i) => [8 + i * 20.4, 72 - y * 60]); const d = smooth(p); return `<path class="mf" d="${d} L192,72 L8,72Z"/><path class="ml" pathLength="1" d="${d}"/>`; };
V.gauge = m => { const [lo, hi] = m.range || [0, 6], t = Math.min(1, Math.max(0, (m.at - lo) / (hi - lo))), a = Math.PI * (1 - t), x = 100 + 52 * Math.cos(a), y = 72 - 52 * Math.sin(a);
  const arc = (f0, f1_, c) => { const a0 = Math.PI * (1 - f0), a1 = Math.PI * (1 - f1_); return `<path class="${c}" d="M${f1(100 + 60 * Math.cos(a0))},${f1(72 - 60 * Math.sin(a0))} A60,60 0 0,1 ${f1(100 + 60 * Math.cos(a1))},${f1(72 - 60 * Math.sin(a1))}"/>`; };
  const z = m.zones || [[0, .17, 'zb'], [.17, .5, 'zm'], [.5, 1, 'zg']];
  return `${z.map(q => arc(q[0], q[1], 'gz ' + q[2])).join('')}<line class="needle" x1="100" y1="72" x2="${f1(x)}" y2="${f1(y)}"/><circle cx="100" cy="72" r="5" class="mp"/>`; };
V.donut = m => { const t = m.at, r = 30, c = 2 * Math.PI * r; return `<circle cx="100" cy="42" r="${r}" class="dt"/><circle cx="100" cy="42" r="${r}" class="dv" style="--c:${f1(c)};--v:${f1(c * (1 - t))}" stroke-dasharray="${f1(c)}" transform="rotate(-90 100 42)"/><text x="100" y="48" text-anchor="middle" class="mt">${Math.round(t * 100)}%</text>`; };
V.cal = m => { const on = m.days || [1, 4, 5, 9, 12, 15, 18, 22, 26]; return Array.from({length: 30}, (_, i) => `<rect x="${12 + (i % 10) * 18}" y="${8 + Math.floor(i / 10) * 21}" width="14" height="16" rx="3" class="${on.includes(i) ? 'con' : 'cof'}" style="--d:${i * .02}s"/>`).join(''); };
V.payback = m => { const N = m.months || 5, mx = 10; const p = Array.from({length: mx + 1}, (_, i) => [10 + i * 18, 40 - (i / N) * 30]); return `<line class="z0" x1="10" x2="192" y1="40" y2="40"/><path class="ml" pathLength="1" d="M10,70 L${f1(10 + N * 18)},40 L192,${f1(40 - (mx - N) / N * 30)}"/><circle class="mp" cx="${f1(10 + N * 18)}" cy="40" r="5"/><text x="${f1(14 + N * 18)}" y="62" class="mt sm">${N} мес</text>`; };
V.water = m => { const v = m.data || [100, 18, -4, -6]; let acc = 0; const sc = 0.42; const bars = v.map((x, i) => { const y0 = acc; acc += x; const top = Math.max(y0, acc), h = Math.abs(x); const cls = i === 0 ? 'mb' : x > 0 ? 'mb up' : 'mb dn'; return `<rect class="${cls}" style="--d:${i * .1}s" x="${8 + i * 38}" y="${f1(74 - top * sc)}" width="28" height="${f1(h * sc)}" rx="3"/>`; }).join(''); return bars + `<rect class="mb res" style="--d:.5s" x="${8 + v.length * 38}" y="${f1(74 - acc * sc)}" width="28" height="${f1(acc * sc)}" rx="3"/>`; };
V.nps = m => { const [c, p, pr] = m.data || [18, 32, 50]; return `<rect class="nc" x="8" y="26" width="${f1(184 * c / 100)}" height="24" rx="4"/><rect class="np" x="${f1(8 + 184 * c / 100)}" y="26" width="${f1(184 * p / 100)}" height="24"/><rect class="npr" x="${f1(8 + 184 * (c + p) / 100)}" y="26" width="${f1(184 * pr / 100)}" height="24" rx="4"/><text x="8" y="68" class="mt sm">критики ${c}%</text><text x="192" y="68" text-anchor="end" class="mt sm">промоутеры ${pr}%</text>`; };
V.bar2 = m => { const [a, b] = m.data; const mx = Math.max(a[1], b[1]); return [a, b].map((x, i) => `<rect class="mb ${i ? 'res' : ''}" style="--d:${i * .15}s" x="${40 + i * 70}" y="${f1(70 - x[1] / mx * 52)}" width="46" height="${f1(x[1] / mx * 52)}" rx="4"/><text x="${63 + i * 70}" y="${f1(64 - x[1] / mx * 52)}" text-anchor="middle" class="mt sm">${esc(x[0])}</text>`).join(''); };

const mcard = k => { const m = D.mc && D.mc[k]; if (!m) return '';
  return `<div class="mc"><div class="mch"><b>${esc(m.n)}</b><span>${esc(m.full || '')}</span></div>
<div class="mcv">${esc(m.v)}<small>${esc(m.vn || 'пример')}</small></div>
<svg class="mviz" viewBox="0 0 200 80" preserveAspectRatio="xMinYMid meet" aria-hidden="true">${V[m.viz] ? V[m.viz](m) : ''}</svg>
<div class="mceq">${m.eq.map(x => /^[\/×+−=Σ]$/.test(x) ? `<span class="op">${esc(x)}</span>` : `<i>${esc(x)}</i>`).join('')}</div>
<p>${m.d}</p>${m.b ? `<p class="mcb"><b>Ориентир:</b> ${m.b}</p>` : ''}</div>`; };
const mcards = ks => `<div class="mcards">${ks.map(mcard).join('')}</div>`;

/* ---------- lesson body enhancement ---------- */
const MEDIA = /data-widget|class="dia|class="mcards|class="limg|class="steps|class="cxl|<table/;
const enhance = l => {
  let b = l.body;
  b = b.replace(/<div data-dia="([\w-]+)"><\/div>/g, (_, k) => dia(k));
  b = b.replace(/<div data-mc="([\w,-]+)"><\/div>/g, (_, ks) => mcards(ks.split(',')));
  b = b.replace(/(<div class="steps">[\s\S]*?<\/div>\s*<\/div>)/g, m => m.replace(/<b>\d+\.\s*/g, '<b>'));
  /* lists of "<b>term</b> explanation" become term cards */
  b = b.replace(/<ul>([\s\S]*?)<\/ul>/g, (m, inner) => {
    const lis = inner.match(/<li>[\s\S]*?<\/li>/g) || [];
    if (lis.length < 3 || lis.length > 10 || /<[uo]l/.test(inner) || !lis.every(x => /^<li><b>[^<]{1,48}<\/b>/.test(x) && plain(x).length < 260)) return m;
    return '<ul class="kc">' + inner.replace(/<li><b>([^<]+)<\/b>\s*[:—,]?\s*/g, '<li><b>$1</b>') + '</ul>';
  });
  /* illustration after the first paragraph */
  if (D.limg && D.limg.includes(l.id)) {
    const img = `<img class="limg" src="img/l/${l.id}.webp" alt="" loading="lazy" decoding="async">`;
    b = /^\s*<p>/.test(b) ? b.replace(/<\/p>/, '</p>' + img) : img + b;
  }
  /* collapsible sections for long lessons */
  const parts = b.split(/(?=<h4>)/);
  if (plain(b).length > 1500 && parts.length > 2) {
    let folded = 0;
    b = parts.map((p, i) => {
      if (i < 2 || !/^<h4>/.test(p) || MEDIA.test(p) || plain(p).length < 280) return p;
      const m = p.match(/^<h4>([\s\S]*?)<\/h4>([\s\S]*)$/); if (!m) return p;
      folded++;
      const min = Math.max(1, Math.round(plain(m[2]).length / 900));
      return `<details class="fold"><summary><span class="ft">${m[1]}</span><span class="fm">~${min} мин</span></summary><div class="fb">${m[2]}</div></details>`;
    }).join('');
    if (folded > 1) b = b.replace('<details class="fold">', '<div class="foldall"><button class="btn ghost sm" data-v="foldall">Развернуть все разделы</button></div><details class="fold">');
  }
  return b;
};

const tldr = l => { const t = D.tldr && D.tldr[l.id]; if (!t) return '';
  return `<aside class="tldr"><div class="tlh"><span class="tli" aria-hidden="true">⏱</span><b>Главное за 30 секунд</b></div><ul>${t.map(x => `<li>${x}</li>`).join('')}</ul></aside>`; };

/* ---------- interactivity ---------- */
const pick = (fig, i) => {
  const items = REG[fig.dataset.reg]; if (!items || !items[i]) return;
  fig.querySelectorAll('.di').forEach(e => e.classList.toggle('on', +e.dataset.i === i));
  fig.querySelector('.dia-desc').innerHTML = descHtml(items[i]);
};
document.addEventListener('click', e => {
  const d = e.target.closest('.dia .di');
  if (d) { pick(d.closest('.dia'), +d.dataset.i); return; }
  const fa = e.target.closest('[data-v="foldall"]');
  if (fa) { const ds = [...document.querySelectorAll('.body details.fold')], open = !ds.every(x => x.open); ds.forEach(x => x.open = open); fa.textContent = open ? 'Свернуть все разделы' : 'Развернуть все разделы'; }
});
document.addEventListener('keydown', e => { const d = e.target.closest && e.target.closest('.dia g.di'); if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(d.closest('.dia'), +d.dataset.i); } });

let io = null;
const mount = () => {
  const els = document.querySelectorAll('.dia:not(.vis), .mcards:not(.vis)');
  els.forEach(f => { const first = f.querySelector('.di[data-i="0"]'); if (first && f.classList.contains('dia')) f.querySelectorAll('.di[data-i="0"]').forEach(x => x.classList.add('on')); });
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(f => f.classList.add('vis')); return; }
  io = io || new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('vis'); io.unobserve(x.target); } }), {threshold: .25});
  els.forEach(f => io.observe(f));
};

/* mini chart for the metrics reference, by metric name */
const REF = {'DAU / WAU / MAU': 'dau', 'Stickiness': 'dau', 'Retention DN': 'retention', 'Churn rate': 'churn', 'Activation rate': 'activation', 'ARPU': 'arpu', 'MRR / ARR': 'mrr', 'Net Revenue Retention': 'nrr', 'CAC': 'cac', 'LTV': 'ltv', 'LTV / CAC': 'ltvcac', 'CAC Payback': 'payback', 'NPS': 'nps'};
const mviz = name => { const m = D.mc && D.mc[REF[name]]; return m && V[m.viz] ? `<svg class="mviz ref" viewBox="0 0 200 80" preserveAspectRatio="xMinYMid meet" aria-hidden="true">${V[m.viz](m)}</svg>` : ''; };

window.PMV = {enhance, tldr, mount, dia, mcard, mcards, mviz};
})();
