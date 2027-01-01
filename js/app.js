{
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
if (D.extraTerms) D.terms.push(...D.extraTerms);
/* Learning path: sections in order. kind: core (main path), ai (AI PM track), opt (optional, not in the exam). Unknown modules go to «Специализации». */
const SECTIONS = [
  {id: 'f1', kind: 'core', title: 'Этап 1. Основы', sub: 'Кто такой PM, стратегия, исследования и UX', mods: ['role', 'strategy', 'discovery', 'ux']},
  {id: 'f2', kind: 'core', title: 'Этап 2. Данные', sub: 'Метрики, эксперименты, SQL и статистика', mods: ['analytics', 'tools', 'stats']},
  {id: 'f3', kind: 'core', title: 'Этап 3. Делать продукт', sub: 'Запуск, техническая грамотность и работа с людьми', mods: ['delivery', 'tech', 'soft']},
  {id: 'f4', kind: 'core', title: 'Этап 4. Расти', sub: 'Рост, позиционирование, выход на рынок и монетизация', mods: ['growth', 'gtm']},
  {id: 'ai', kind: 'ai', title: 'Трек AI PM', sub: 'Для работы с ML и AI-продуктами. Начинайте после основы', mods: ['ml', 'ai', 'agent', 'build']},
  {id: 'spec', kind: 'opt', title: 'Углубления', sub: 'По желанию и под конкретные задачи. Не входят в экзамен и основной путь', mods: ['stats2', 'mathml', 'b2b', 'adopt']},
  {id: 'career', kind: 'opt', title: 'Карьера', sub: 'Подготовка к собеседованиям', mods: ['interview']}
];
const KIND = {core: 'Основа PM', ai: 'Трек AI PM', opt: 'Дополнительно'};
const secOf = m => SECTIONS.find(x => x.mods.includes(m.id)) || SECTIONS.find(x => x.id === 'spec');
const trackOf = m => secOf(m).kind;
D.modules = SECTIONS.flatMap(x => x.mods.map(id => D.modules.find(m => m.id === id)).filter(Boolean)).concat(D.modules.filter(m => !SECTIONS.some(x => x.mods.includes(m.id))));
SECTIONS.find(x => x.id === 'spec').mods.push(...D.modules.filter(m => !SECTIONS.some(x => x.mods.includes(m.id))).map(m => m.id));
const MODS = D.modules;
const secMods = x => x.mods.map(id => MODS.find(m => m.id === id)).filter(Boolean);
const bySection = (fn, kinds) => SECTIONS.filter(x => !kinds || kinds.includes(x.kind)).map(x => { const ms = secMods(x); return ms.length ? fn(x, ms) : ''; }).join('');
/* Honest lesson time: reading at ~150 words a minute (body, diagrams, metric cards, summary) plus practice (questions, widgets). */
const wordsOf = h => (h || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const diaWords = sp => !sp ? 0 : wordsOf(sp.title) + [...(sp.items || sp.bands || []), ...(sp.root ? [sp.root] : []), ...(sp.kids || []).flatMap(k => [k, ...(k.kids || [])])].reduce((a, it) => a + wordsOf(it.k) + wordsOf(it.s) + wordsOf(it.d), 0);
const timeOf = l => {
  const b = l.body || '';
  const dia = [...b.matchAll(/data-dia="([^"]+)"/g)].reduce((a, x) => a + diaWords((D.dia || {})[x[1]]), 0);
  const mc = [...b.matchAll(/data-mc="([^"]+)"/g)].reduce((a, x) => a + x[1].split(',').length * 30, 0);
  const tl = ((D.tldr || {})[l.id] || []).reduce((a, x) => a + wordsOf(x), 0);
  const dp = (D.deep || {})[l.id], dw = dp ? wordsOf(JSON.stringify(dp).replace(/["\[\]{},:]/g, ' ')) : 0;
  const read = Math.max(1, Math.round((wordsOf(b) + dia + mc + tl + dw) / 120));
  const prac = Math.round((l.q || []).length + (b.match(/data-widget=/g) || []).length * 3 + (window.PMF ? PMF.ids(l.id).length * 2 : 0));
  return {read, prac, min: read + prac};
};
const LESSONS = MODS.flatMap(m => m.lessons.map(l => { Object.assign(l, timeOf(l)); return {...l, mod: m}; }));
const tmLbl = l => `${l.read} мин чтения${l.prac ? ` · ${l.prac} мин практики` : ''}`;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const perm = (key, n) => { let h = 2166136261; for (const ch of key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 13), 1274126177); const j = Math.abs(h) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c); };
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

/* ---------- state ---------- */
const KEY = 'pm-selfstudy-v1';
const blank = () => ({done: {}, qa: {}, cases: {}, cards: {}, quiz: {}, sql: {}, sim: {}, exam: {}, tasks: {}, field: {}, proj: null, name: '', last: null, t: 0});
let S = blank();
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
/* Dec 2026: OKR moved from str-1 to str-7; move saved answers with it once */
const migrate = st => { if (st.mig >= 1) return st; const t = st.tasks || {}, q = st.qa || {};
  if (t['str-1'] && !t['str-7']) { t['str-7'] = t['str-1']; delete t['str-1']; }
  const q0 = q['str-1:0'], q1 = q['str-1:1']; delete q['str-1:0']; delete q['str-1:1'];
  if (q0 != null && q['str-7:0'] == null) q['str-7:0'] = q0; if (q1 != null) q['str-1:0'] = q1;
  st.mig = 1; return st; };
migrate(S);
let db = null, docRef = null, saveTimer = null, writing = false, pending = false;
const save = () => {
  S.t = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  if (docRef) { clearTimeout(saveTimer); saveTimer = setTimeout(push, 1200); }
};
const push = async () => {
  if (!docRef) return;
  if (writing) { pending = true; return; }
  writing = true;
  try { await docRef.set(JSON.parse(JSON.stringify(S))); setSync('Прогресс синхронизирован с аккаунтом'); }
  catch (e) { setSync('Прогресс сохраняется в этом браузере'); }
  writing = false;
  if (pending) { pending = false; push(); }
};
const setSync = t => { $('#sync').textContent = t; };
const merge = (a, b) => {
  const n = a.t >= b.t ? a : b, o = n === a ? b : a;
  const r = Object.assign(blank(), n);
  r.done = Object.assign({}, o.done, n.done);
  r.qa = Object.assign({}, o.qa, n.qa);
  for (const k in o.cases) if (!r.cases[k] || (o.cases[k].best || 0) > (r.cases[k].best || 0)) r.cases[k] = o.cases[k];
  for (const k in o.quiz) if (!r.quiz[k] || o.quiz[k] > r.quiz[k]) r.quiz[k] = o.quiz[k];
  r.cards = Object.assign({}, o.cards, n.cards);
  r.tasks = Object.assign({}, o.tasks, n.tasks);
  r.field = Object.assign({}, o.field, n.field);
  r.lab = Object.assign({}, o.lab, n.lab);
  r.mentor = Object.assign({}, o.mentor, n.mentor);
  r.exo = Object.assign({}, o.exo, n.exo);
  r.fx = Object.assign({}, o.fx, n.fx);
  r.plan = Object.assign({}, o.plan, n.plan);
  r.sql = Object.assign({}, o.sql, n.sql);
  r.sim = Object.assign({}, o.sim, n.sim, {best: Math.max((o.sim || {}).best || 0, (n.sim || {}).best || 0)});
  r.exam = Object.assign({}, o.exam, n.exam, {best: Math.max((o.exam || {}).best || 0, (n.exam || {}).best || 0)});
  if (n.proj || o.proj) { const a = o.proj || {}, b = n.proj || {}; r.proj = Object.assign({}, a, b, {f: Object.assign({}, a.f, b.f), r: Object.assign({}, a.r, b.r)}); }
  return r;
};
(async () => {
  try {
    if (!window.claude || !claude.use) return;
    const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!d || !u) return;
    const id = await u.id();
    if (!id) return;
    db = d;
    const ref = db.doc('data/users/' + id + '/progress');
    const snap = await ref.get();
    if (snap.exists) { const cd = snap.data() || {}; S = merge(S, cd.mig ? cd : migrate(Object.assign(blank(), cd))); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} route(); }
    docRef = ref;
    setSync('Прогресс синхронизирован с аккаунтом');
    if (!snap.exists && S.t) push();
  } catch (e) {}
})();

window.PM = {S: () => S, save: () => save(), merge: (a, b) => merge(a, b), set: v => { S = v; save(); }};

/* ---------- helpers ---------- */
const modProgress = m => { const n = m.lessons.filter(l => S.done[l.id]).length; return [n, m.lessons.length]; };
const totalDone = () => LESSONS.filter(l => S.done[l.id]).length;
const nextLesson = () => {
  if (S.last) { const i = LESSONS.findIndex(l => l.id === S.last); if (i >= 0 && !S.done[S.last]) return LESSONS[i]; }
  return LESSONS.find(l => !S.done[l.id]) || null;
};
const bar = (a, b) => `<div class="prog" role="progressbar" aria-valuenow="${a}" aria-valuemax="${b}"><i style="width:${b ? Math.round(a / b * 100) : 0}%"></i></div>`;

/* cards deck */
const deckCat = c => ({ML: 'ML', AI: 'AI', 'Метрики': 'Метрики', 'Инструменты': 'Инструменты'}[c] || 'Продукт');
const DECK = [
  ...D.terms.map((t, i) => ({id: 't' + i, f: t[0], b: t[2], k: deckCat(t[1]), src: 'Термин'})),
  ...D.metrics.map((m, i) => ({id: 'm' + i, f: m.n, b: '<span class="formula" style="display:block">' + esc(m.f) + '</span>' + esc(m.d), html: true, k: m.c === 'ML' ? 'ML' : m.c === 'AI' ? 'AI' : 'Метрики', src: 'Метрика'})),
  ...D.frameworks.map((f, i) => ({id: 'f' + i, f: f[0], b: f[2] + ' Когда: ' + f[4], k: 'Продукт', src: 'Фреймворк'}))
];
const INT = [0, 1, 3, 7, 16, 35];
const cardDue = c => { const s = S.cards[c.id]; return !s || s.d <= today(); };
const learned = () => DECK.filter(c => S.cards[c.id] && S.cards[c.id].b >= 3).length;

/* quiz pool */
const POOL = LESSONS.flatMap(l => (l.q || []).map((q, i) => ({q: q[0], o: q[1], a: q[2], w: q[3], mod: l.mod.id, lesson: l})));

/* ---------- views ---------- */
const views = {};

views.home = () => {
  const done = totalDone(), all = LESSONS.length;
  const nx = nextLesson();
  const due = DECK.filter(c => S.cards[c.id] && cardDue(c)).length;
  const coreL = MODS.filter(m => trackOf(m) === 'core').flatMap(m => m.lessons), coreH = Math.round(coreL.reduce((a, l) => a + l.min, 0) / 60);
  const tk = LESSONS.find(l => TASKS[l.id] && S.done[l.id] && !((S.tasks || {})[l.id] || {}).a);
  const pj = window.W && W.projectStats ? W.projectStats() : null;
  const secRow = (x, ms) => { const ls = ms.flatMap(m => m.lessons), a = ls.filter(l => S.done[l.id]).length, cur = nx && ms.includes(nx.mod);
    return `<a class="path ${cur ? 'cur' : ''} ${x.kind}" href="#learn-${x.id}"><span class="pt"><b>${esc(x.title)}</b><span class="muted">${ms.map(m => esc(m.title)).join(' · ')}</span></span><span class="pp">${bar(a, ls.length)}<span class="muted">${a}/${ls.length}</span></span></a>`; };
  return `
<section class="home1">
<div class="hcont">
<img class="heroimg" src="img/hero.webp" alt="" width="1200" height="672">
<h1>Самоучитель Product Manager</h1>
<p class="muted">Основа PM: около ${coreH} ${plural(coreH, 'часа', 'часов', 'часов')} чтения и практики в четырёх этапах, трек AI PM и дополнительные модули. Уроки с живыми симуляциями, задания, кейсы и симулятор.</p>
${nx ? `<a class="next" href="#l-${nx.id}"><span class="muted">${done || S.last ? 'Продолжить' : 'Начать с первого урока'}</span><b>${esc(nx.title)}</b><span class="muted">${esc(nx.mod.title)} · ${tmLbl(nx)}</span><span class="btn acc">${done || S.last ? 'Продолжить' : 'Начать'} →</span></a>` : `<a class="next" href="#exam"><b>Все уроки пройдены</b><span class="btn acc">Сдать итоговый экзамен →</span></a>`}
${due || tk ? `<div class="today">${due ? `<a href="#cards"><b>${due}</b> ${plural(due, 'карточка', 'карточки', 'карточек')} к повторению</a>` : ''}${tk ? `<a href="#l-${tk.id}"><b>Задание</b> к уроку «${esc(tk.title)}»</a>` : ''}</div>` : ''}
</div>
<div class="hpath"><div class="sec" style="margin:0 0 6px"><h2 style="font-size:28px">Ваш путь</h2><span class="muted">${done} из ${all} уроков</span></div>
${bySection(secRow)}
<a class="note" href="#plan">Программа на 12 недель: уроки, кейсы и практика по неделям →</a></div>
</section>
<div class="sec"><h2>Практика</h2><a class="muted" href="#tasks">Задания, квиз, SQL и экзамен →</a></div>
<div class="tools t4">
<a class="tool" href="#sim"><span class="n">${S.sim && S.sim.best ? S.sim.best : '▶'}</span><b>Симулятор</b><span>${S.sim && S.sim.best ? 'лучший результат из 100' : 'год управления продуктом за 15 минут'}</span></a>
<a class="tool" href="#mentor"><span class="n">${(D.mentor || []).length}</span><b>AI-ментор</b><span>собеседования и трудные разговоры в диалоге с Claude</span></a>
<a class="tool" href="#lab"><span class="n">${(D.lab || []).length}</span><b>Большие кейсы</b><span>задача от руководителя, своя база данных и записка</span></a>
<a class="tool" href="#project"><span class="n">${pj && pj.got ? Math.round(pj.got / pj.total * 100) + '%' : '10'}</span><b>Итоговый проект</b><span>${pj && pj.got ? 'кейса для портфолио готово' : 'шагов: кейс для портфолио'}</span></a>
</div>
${recBlock()}
<details class="pmove"><summary>Перенос и сброс прогресса</summary>
<p class="muted">Прогресс хранится в этом браузере. Чтобы перенести его на другое устройство, скачайте файл и загрузите его там.</p>
<div style="display:flex;gap:10px;flex-wrap:wrap" id="reset"><button class="btn ghost sm" data-act="exp">Скачать прогресс</button><label class="btn ghost sm" style="cursor:pointer">Загрузить из файла<input type="file" accept=".json,application/json" id="impf" hidden></label><button class="btn ghost sm" data-act="reset1">Сбросить прогресс</button></div><p class="note" id="impmsg"></p></details>`;
};

const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const LTEXT = LESSONS.map(l => ({l, t: plain(l.body + ' ' + (l.q || []).map(q => q[0]).join(' '))}));
let lq = '';
const lSearch = () => {
  const q = lq.trim().toLowerCase(); if (q.length < 2) return '';
  const r = LTEXT.map(x => { const tl = x.l.title.toLowerCase().includes(q), i = x.t.toLowerCase().indexOf(q); return {x, sc: (tl ? 2 : 0) + (i >= 0 ? 1 : 0), i}; }).filter(o => o.sc).sort((a, b) => b.sc - a.sc).slice(0, 30);
  if (!r.length) return '<p class="muted">Ничего не найдено. Попробуйте другое слово или загляните в <a href="#glossary">глоссарий</a>.</p>';
  return `<p class="note">Найдено уроков: ${r.length}</p><div class="side" style="max-width:760px">${r.map(({x, i}) => { const a = Math.max(0, i - 60), snip = i >= 0 ? (a ? '…' : '') + esc(x.t.slice(a, i)) + '<mark>' + esc(x.t.slice(i, i + q.length)) + '</mark>' + esc(x.t.slice(i + q.length, i + q.length + 90)) + '…' : ''; return `<a class="li" href="#l-${x.l.id}"><span class="dot ${S.done[x.l.id] ? 'done' : ''}"></span><span><b>${esc(x.l.title)}</b> <span class="muted">· ${esc(x.l.mod.title)}</span>${snip ? `<br><span class="muted" style="font-size:14px">${snip}</span>` : ''}</span></a>`; }).join('')}</div>`;
};
const modCard = m => { const i = MODS.indexOf(m), [a, b] = modProgress(m); return `
<a class="mod hasimg m-${m.id}" href="#m-${m.id}">
<img class="mimg" src="img/${m.id}.webp" alt="" loading="lazy" width="800" height="603">
<span class="muted" style="font-size:14px">Модуль ${i + 1} · ${m.lessons.length} ${plural(m.lessons.length, 'урок', 'урока', 'уроков')} · ${m.lessons.reduce((s, l) => s + l.min, 0)} мин</span>
<h3>${esc(m.title)}</h3><p>${esc(m.short)}</p>
${bar(a, b)}<div class="meta"><span>${a} из ${b}</span><span>${a === b ? 'Готово' : a ? 'В процессе' : 'Не начат'}</span></div>
</a>`; };
views.learn = () => `<h1>Уроки</h1><p class="muted" style="margin-top:-4px">Идите по этапам основы сверху вниз. Трек AI PM и дополнительные модули можно брать после основы или параллельно, по интересу. Если удобнее по расписанию, откройте <a href="#plan">программу на 12 недель</a>: там уроки собраны вместе с кейсами и практикой.</p>
<div class="filters" style="margin-top:14px"><input class="search" id="lq" type="search" placeholder="Поиск по урокам: retention, агент, RICE, переговоры…" value="${esc(lq)}" aria-label="Поиск по урокам"></div><div id="lres">${lSearch()}</div>
${bySection((x, ms) => `<div class="sec lsec" id="learn-${x.id}"><h2>${esc(x.title)}${x.kind !== 'core' ? '' : ' <span class="pill">Основа PM</span>'}</h2><span class="muted">${esc(x.sub)}</span></div>
<div class="grid">${ms.map(modCard).join('')}</div>`)}`;

const mNext = m => MODS[MODS.indexOf(m) + 1];
/* field task and reading list for a module (js/extras.js) */
const extrasBlock = m => {
  const fd = (D.field || {})[m.id], rd = (D.reading || {})[m.id];
  if (!fd && !rd) return '';
  const f = (S.field || {})[m.id] || {};
  return `<div class="xgrid">${fd ? `<section class="field ${f.d ? 'fdone' : ''}"><h3>Задание в поле</h3><p class="muted" style="margin:0 0 8px">Не в приложении, а в реальном мире · ${esc(fd.time)}</p><p><b>${esc(fd.t)}</b></p><ol>${fd.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="note">Результат: ${esc(fd.out)}</p>
<textarea class="ta" data-field="${m.id}" rows="4" placeholder="Заметки и выводы. Сохраняются автоматически.">${esc(f.n || '')}</textarea>
<button class="btn sm ${f.d ? 'good' : 'acc'}" data-act="fielddone" data-id="${m.id}">${f.d ? 'Сделано ✓' : 'Отметить выполненным'}</button></section>` : ''}
${rd ? `<section class="reading"><h3>Что почитать дальше</h3><ul>${rd.map(r => `<li><b>${r.u ? `<a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a>` : esc(r.t)}</b>${r.a ? ` <span class="muted">${esc(r.a)}</span>` : ''}<br><span class="note">${esc(r.w)}</span></li>`).join('')}</ul></section>` : ''}</div>`;
};
const freshBlock = m => { const f = D.fresh, ch = f && f.mods[m.id]; if (!ch) return '';
  return `<div class="fresh"><b>Проверено: ${esc(f.checked)}.</b> AI меняется быстро, поэтому этот модуль сверяется с текущим положением дел раз в квартал, следующая проверка: ${esc(f.next)}.<ul>${ch.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`; };
views.m = id => {
  const m = MODS.find(x => x.id === id); if (!m) return views.home();
  const [a, b] = modProgress(m);
  const nxm = m.lessons.find(l => !S.done[l.id]);
  return `<div class="crumbs"><a href="#learn">Уроки</a><span>/</span><span>${esc(m.title)}</span></div>
<div class="mhead"><div>
<p class="muted" style="margin:0 0 6px"><span class="pill ${trackOf(m) === 'core' ? '' : 'acc'}">${esc(secOf(m).title)}</span> Модуль ${MODS.indexOf(m) + 1} из ${MODS.length} · ${m.lessons.length} ${plural(m.lessons.length, 'урок', 'урока', 'уроков')} · ${m.lessons.reduce((s, l) => s + l.min, 0)} мин</p>
<h1>${esc(m.title)}</h1><p class="muted" style="font-size:18px;margin:0">${esc(m.short)}</p>
<div style="max-width:420px;margin:16px 0 18px">${bar(a, b)}<p class="note">${a} из ${b} пройдено</p></div>
<div class="row" style="display:flex;gap:10px;flex-wrap:wrap">${nxm ? `<a class="btn acc" href="#l-${nxm.id}">${a ? 'Продолжить: ' + esc(nxm.title) : 'Начать модуль'} →</a>` : `<a class="btn acc" href="#quiz-${m.id}">Пройти квиз по модулю</a>`}${nxm ? `<a class="btn ghost" href="#quiz-${m.id}">Квиз по модулю</a>` : ''}</div>
</div><img src="img/${m.id}.webp" alt="" width="800" height="603"></div>
<div class="grid">${m.lessons.map((l, i) => `<a class="mod" href="#l-${l.id}"><span class="muted lnum" style="font-size:14px"><span class="dot ${S.done[l.id] ? 'done' : ''}" style="margin:0"></span>Урок ${i + 1} · ${l.min} мин</span><h3 style="font-size:24px">${esc(l.title)}</h3><div class="meta"><span>${(l.q || []).length} ${plural((l.q || []).length, 'вопрос', 'вопроса', 'вопросов')} для проверки</span><span>${S.done[l.id] ? 'Изучен' : ''}</span></div></a>`).join('')}</div>
${freshBlock(m)}
${extrasBlock(m)}
${mNext(m) ? `<div class="nav2"><span></span><a class="btn ghost" href="#m-${mNext(m).id}">Следующий модуль: ${esc(mNext(m).title)} →</a></div>` : ''}`;
};

const qBlock = (key, q, i) => {
  const ans = S.qa[key];
  const opts = perm(key, q[1].length).map(j => { const o = q[1][j];
    let cls = '';
    if (ans != null) { if (j === q[2]) cls = 'right'; else if (j === ans) cls = 'wrong'; }
    return `<button class="opt ${cls}" data-act="qa" data-k="${key}" data-j="${j}" ${ans != null ? 'disabled' : ''}>${esc(o)}</button>`;
  }).join('');
  const why = ans != null ? `<div class="why"><b class="${ans === q[2] ? 'ok">Верно.' : 'no">Не совсем.'}</b> ${esc(q[3])}</div>` : '';
  return `<div class="qcard"><div class="q">${i + 1}. ${esc(q[0])}</div><div class="opts">${opts}</div>${why}</div>`;
};

const TASKS = D.tasks || {};
const taskScore = id => { const k = TASKS[id], st = (S.tasks || {})[id]; if (!k || !st) return 0; return k.r.filter((_, i) => st.r && st.r[i]).length; };
const aiArgs = id => { const k = TASKS[id]; return {task: k.t, rubric: k.r, example: k.ex, answer: ((S.tasks || {})[id] || {}).a || ''}; };
const aiTask = id => { const k = TASKS[id], st = (S.tasks || {})[id] || {}; return PMR.controls('t:' + id, (st.a || '').trim().length > 20, st.ai, a => `data-act="ai${a}" data-id="${id}"`) + PMR.view(st.ai, k.r); };
const aiRefresh = id => { const el = document.querySelector(`[data-aiw="${id}"]`); if (el) el.innerHTML = aiTask(id); };
const taskBlock = id => {
  const k = TASKS[id]; if (!k) return '';
  const st = (S.tasks || {})[id] || {}, open = !!st.open;
  return `<section class="task" id="task-${id}"><h3>Практическое задание</h3><p>${esc(k.t)}</p>
<textarea class="ta" data-task="${id}" rows="6" placeholder="Ваш ответ. Он сохраняется автоматически.">${esc(st.a || '')}</textarea>
${window.PMR ? `<div class="aiw" data-aiw="${id}">${aiTask(id)}</div>` : ''}
${open ? `<div class="wg"><h5>Самопроверка по критериям</h5>${k.r.map((x, i) => `<label class="rub"><input type="checkbox" data-tr="${id}" data-i="${i}" ${st.r && st.r[i] ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}
<p class="note" style="margin:10px 0 0">Выполнено ${taskScore(id)} из ${k.r.length}</p>
<details style="margin-top:10px"><summary>Пример сильного ответа</summary><p style="white-space:pre-wrap;margin:8px 0 0">${esc(k.ex)}</p></details></div>`
  : `<button class="btn sm" style="margin-top:12px" data-act="taskopen" data-id="${id}">Проверить себя по критериям</button>`}</section>`;
};

/* «Глубже»: a real company case, typical mistakes and an annotated document (D.deep, js/deep*.js) */
const deepBlock = id => {
  const d = (D.deep || {})[id]; if (!d) return '';
  const para = t => t.split(/\n\n+/).map(x => `<p>${esc(x)}</p>`).join('');
  return `<section class="deep" aria-label="Глубже"><div class="deeph"><h2>Глубже</h2><span class="muted">кейс компании, типичные ошибки и разбор документа</span></div>
${d.cs ? `<div class="dcase"><span class="dtag">Кейс · ${esc(d.cs.co)}</span><h3>${esc(d.cs.t)}</h3>${para(d.cs.p)}<p class="dtake"><b>Вывод для PM.</b> ${esc(d.cs.take)}</p></div>` : ''}
${d.err ? `<div class="derr"><h3>Типичные ошибки</h3><ul>${d.err.map(e => `<li><span class="dno">✗ ${esc(e[0])}</span><span class="dyes">✓ ${esc(e[1])}</span></li>`).join('')}</ul></div>` : ''}
${d.doc ? `<div class="ddoc"><h3>Разбор документа: ${esc(d.doc.t)}</h3>${d.doc.ctx ? `<p class="muted">${esc(d.doc.ctx)}</p>` : ''}<div class="dlines">${d.doc.lines.map(x => `<div class="dline"><div class="dtxt">${esc(x[0])}</div><div class="dnote">${x[1] ? esc(x[1]) : ''}</div></div>`).join('')}</div></div>` : ''}
</section>`;
};
views.l = id => {
  const idx = LESSONS.findIndex(x => x.id === id); if (idx < 0) return views.home();
  const l = LESSONS[idx], m = l.mod, prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  if (S.last !== id) { S.last = id; save(); }
  const li = m.lessons.findIndex(x => x.id === id);
  const nextHref = next ? (next.mod === m ? '#l-' + next.id : '#m-' + next.mod.id) : '#exam';
  const nextLbl = next ? (next.mod === m ? 'Следующий урок' : 'Следующий модуль') : 'К итоговому экзамену';
  return `<div class="crumbs"><a href="#learn">Уроки</a><span>/</span><a href="#m-${m.id}">${esc(m.title)}</a></div>
<div class="lesson"><article>
<div class="readbar" aria-hidden="true"><i></i></div>
<h1 style="font-size:clamp(32px,5vw,48px)">${esc(l.title)}</h1>
<div class="lmeta"><span>Урок ${li + 1} из ${m.lessons.length}</span><span>·</span><span>${tmLbl(l)}</span>${bar(m.lessons.filter(x => S.done[x.id]).length, m.lessons.length)}</div>
${window.PMV ? PMV.tldr(l) : ''}
<div class="body">${window.PMV ? PMV.enhance(l) : l.body}</div>
${deepBlock(id)}
${window.PMF && PMF.has(id) ? `<div data-widget="fcheck" data-key="fx-${id}"></div>` : ''}
${l.q && l.q.length ? `<section class="check"><h3>Проверь себя</h3>${l.q.map((q, i) => qBlock(l.id + ':' + i, q, i)).join('')}</section>` : ''}
${taskBlock(id)}
<div class="endbar">${prev ? `<a class="btn ghost" href="#l-${prev.id}" title="${esc(prev.title)}">← Назад</a>` : '<span></span>'}<div class="r">${!next || next.mod !== m ? `<a class="btn ghost" href="#quiz-${m.id}">Квиз по модулю</a>` : ''}${S.done[id]
  ? `<button class="btn good" data-act="undone" data-id="${id}" title="Снять отметку">Изучен ✓</button><a class="btn" href="${nextHref}">${nextLbl} →</a>`
  : `<button class="btn acc" data-act="donenext" data-id="${id}" data-go="${nextHref}">Изучено, ${nextLbl.toLowerCase()} →</button>`}</div></div>
${next ? `<p class="note" style="text-align:right">Дальше: ${esc(next.title)}${next.mod !== m ? ' · модуль «' + esc(next.mod.title) + '»' : ''}</p>` : ''}
</article>
<aside class="side"><div class="box"><b style="padding:0 10px">${esc(m.title)}</b>${m.lessons.map(x => `<a class="li ${x.id === id ? 'cur' : ''}" href="#l-${x.id}"><span class="dot ${S.done[x.id] ? 'done' : ''}"></span><span>${esc(x.title)}</span></a>`).join('')}</div></aside>
</div>`;
};

/* recommendations based on exam and quizzes */
const weakMods = () => {
  const by = (S.exam && S.exam.by) || {};
  return MODS.map(m => { const [a, b] = modProgress(m); const ex = by[m.id]; const qa = m.lessons.flatMap(l => (l.q || []).map((q, i) => [S.qa[l.id + ':' + i], q[2]])).filter(x => x[0] != null); const qp = qa.length ? qa.filter(x => x[0] === x[1]).length / qa.length : null;
    const sc = ex != null ? ex : qp; return {m, sc, done: a / b}; }).filter(x => x.sc != null && x.sc < 0.7).sort((a, b) => a.sc - b.sc).slice(0, 3);
};
const recBlock = () => {
  const w = weakMods();
  if (!w.length) return S.exam && S.exam.best ? '' : `<div class="sec"><h2>Итоговый экзамен</h2></div><div class="qcard" style="max-width:760px"><p style="margin:0 0 12px">30 вопросов по основе и треку AI PM. По результату получите разбор слабых тем, а при 80% и выше сертификат.</p><a class="btn acc" href="#exam">Сдать экзамен</a></div>`;
  return `<div class="sec"><h2>Рекомендации</h2><span class="muted">по результатам экзамена и проверочных вопросов</span></div><div class="grid">${w.map(x => { const l = x.m.lessons.find(l => !S.done[l.id]) || x.m.lessons[0]; return `<a class="mod" href="#l-${l.id}"><span class="muted" style="font-size:14px">Верных ответов ${Math.round(x.sc * 100)}%</span><h3>${esc(x.m.title)}</h3><p>Повторите: ${esc(l.title)}</p></a>`; }).join('')}</div>`;
};

/* exam */
let ex = null;
const EXN = 30;
/* optional modules are not part of the exam or the certificate */
const EXMODS = MODS.filter(m => trackOf(m) !== 'opt');
const exStart = () => {
  const per = Math.ceil(EXN / EXMODS.length), picked = [];
  EXMODS.forEach(m => picked.push(...shuffle(POOL.filter(q => q.mod === m.id)).slice(0, per)));
  ex = {items: shuffle(picked).slice(0, EXN).map(q => ({...q, order: shuffle(q.o.map((_, i) => i)), pick: null})), i: 0, done: false};
};
const openPassed = () => { const o = window.W && W.openScore && W.openScore(); return o && o.n === (D.examOpen || []).length && o.pct >= 70; };
views.exam = () => {
  if (!ex) return `<div style="max-width:760px"><h1>Итоговый экзамен</h1><p class="muted">Две части. Тестовая: ${EXN} вопросов из ${EXMODS.length} модулей основы и трека AI PM, порог 80%. Открытая: шесть рабочих ситуаций, ответы проверяет Claude, порог 70%. Сертификат выдаётся за тестовую часть, а сданная открытая часть указывается в нём отдельно.</p><h2 style="font-size:28px;margin:22px 0 6px">Тестовая часть</h2>
${S.exam && S.exam.best ? `<div class="stats"><div class="stat"><b>${S.exam.best}%</b><span>лучший результат</span></div><div class="stat"><b>${S.exam.last}%</b><span>последний</span></div><div class="stat"><b>${S.exam.n || 1}</b><span>попыток</span></div></div>` : ''}
<div class="donebar" style="margin-top:0"><button class="btn acc" data-act="exgo">Начать экзамен</button>${S.exam && S.exam.best >= 80 ? ' <button class="btn ghost" data-act="excert">Показать сертификат</button>' : ''}</div><div id="certbox">${S.exam && S.exam.best >= 80 && exCert ? cert() : ''}</div></div>
<div data-widget="examopen" data-key="exo" class="labw" style="margin-top:36px;max-width:860px"></div>`;
  if (ex.done) return exResult();
  const x = ex.items[ex.i];
  return `<div style="max-width:760px"><h1>Итоговый экзамен</h1><div class="qhead"><span class="muted">Вопрос ${ex.i + 1} из ${ex.items.length} · ${esc(x.lesson.mod.title)}</span><span class="muted">Ответов: ${ex.items.filter(y => y.pick != null).length}</span></div>${bar(ex.i, ex.items.length)}
<div class="qcard"><div class="q">${esc(x.q)}</div><div class="opts">${x.order.map(j => `<button class="opt ${x.pick === j ? 'right' : ''}" style="${x.pick === j ? 'border-color:var(--ink);background:var(--card)' : ''}" data-act="exp1" data-j="${j}">${esc(x.o[j])}</button>`).join('')}</div></div>
<div class="nav2">${ex.i ? '<button class="btn ghost" data-act="exprev">← Назад</button>' : '<span></span>'}<button class="btn ${x.pick != null ? '' : 'ghost'}" data-act="exnext" ${x.pick == null ? 'disabled' : ''}>${ex.i + 1 < ex.items.length ? 'Дальше →' : 'Завершить экзамен'}</button></div></div>`;
};
let exCert = false;
const certText = () => `${EXMODS.length} ${plural(EXMODS.length, 'модуль', 'модуля', 'модулей')}: роль PM, стратегия, исследования, UX, метрики и эксперименты, инструменты и SQL, статистика, разработка и запуск, техническая грамотность, софт-скиллы, рост продукта, позиционирование и монетизация, ML, AI и LLM, AI-агенты, AI-прототипы и evals.`;
const certDate = () => new Date(S.exam.date || Date.now()).toLocaleDateString('ru-RU', {day: 'numeric', month: 'long', year: 'numeric'});
const cert = () => `<div class="cert" id="cert"><div class="logo" style="font-size:28px"><b>PM</b>Самоучитель</div><p class="muted" style="margin:24px 0 4px">Сертификат подтверждает, что</p>
<input id="certname" class="certname" placeholder="Ваше имя" value="${esc(S.name || '')}" aria-label="Имя для сертификата"><p style="font-size:18px">успешно сдал(а) итоговый экзамен курса «Самоучитель Product Manager» с результатом <b>${S.exam.best}%</b>${openPassed() ? ` и открытую часть с письменными ответами на рабочие ситуации с результатом <b>${W.openScore().pct}%</b>` : ''}.</p>
<p class="muted">${certText()}</p>
<p class="muted">${certDate()}</p></div><div class="row noprint" style="margin-top:12px">${PMSave.inClaude ? '<button class="btn" data-act="excertpng">Скачать сертификат (PNG)</button> <span class="note" id="certmsg"></span>' : '<button class="btn" data-act="exprint">Распечатать или сохранить в PDF</button>'}</div>`;
const exResult = () => {
  const n = ex.items.length, ok = ex.items.filter(x => x.pick === x.a).length, pct = Math.round(ok / n * 100);
  const by = {};
  ex.items.forEach(x => { by[x.mod] = by[x.mod] || [0, 0]; by[x.mod][1]++; if (x.pick === x.a) by[x.mod][0]++; });
  const wrong = ex.items.filter(x => x.pick !== x.a);
  return `<div style="max-width:860px"><h1>Результат экзамена</h1>
<div class="takeaway"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div class="score">${pct}%</div><div><h3 style="margin:0">${pct >= 80 ? 'Экзамен сдан!' : pct >= 60 ? 'Почти получилось' : 'Есть пробелы'}</h3><p style="margin:.3em 0 0">${ok} из ${n} верно. ${pct >= 80 ? 'Сертификат доступен ниже.' : 'Для сертификата нужно 80%. Повторите слабые темы и попробуйте снова.'}</p></div></div></div>
<h3 style="margin-top:28px">Результат по модулям</h3>
<div class="bars">${MODS.filter(m => by[m.id]).map(m => { const [a, b] = by[m.id], p = Math.round(a / b * 100); return `<div><span><a href="#m-${m.id}">${esc(m.title)}</a></span><span style="display:flex;align-items:center;gap:8px"><i style="width:${Math.max(p, 2) * 0.8}%;min-width:2px;padding:0;height:16px;${p < 70 ? 'background:var(--bad)' : ''}"></i><small class="muted">${a}/${b}</small></span></div>`; }).join('')}</div>
${wrong.length ? `<h3 style="margin-top:28px">Разбор ошибок</h3>${wrong.map(x => `<div class="qcard"><div class="q">${esc(x.q)}</div><div class="why"><b class="no">Ваш ответ:</b> ${esc(x.o[x.pick])}<br><b class="ok">Верно:</b> ${esc(x.o[x.a])}. ${esc(x.w)}</div><p class="note"><a href="#l-${x.lesson.id}">Урок: ${esc(x.lesson.title)}</a></p></div>`).join('')}` : ''}
${pct >= 80 || (S.exam.best >= 80) ? `<h3 style="margin-top:28px">Сертификат</h3>${cert()}` : ''}
<div class="nav2"><button class="btn acc" data-act="exgo">Пройти заново</button><a class="btn ghost" href="#home">На главную: рекомендации</a></div></div>`;
};

/* glossary */
let gq = '', gc = 'Все';
const gCats = ['Все', ...new Set(D.terms.map(t => t[1]))];
const gList = () => {
  const q = gq.trim().toLowerCase();
  const r = D.terms.filter(t => (gc === 'Все' || t[1] === gc) && (!q || (t[0] + ' ' + t[2]).toLowerCase().includes(q)));
  return r.length ? r.map(t => `<div class="term"><b>${esc(t[0])}</b><span class="tag">${esc(t[1])}</span><p>${esc(t[2])}</p></div>`).join('') : '<p class="muted">Ничего не найдено. Попробуйте другой запрос.</p>';
};
views.glossary = () => `<h1>Глоссарий</h1><p class="muted">${D.terms.length} терминов: продукт, стратегия, исследования, метрики, разработка, ML и AI.</p>
<div class="filters"><input class="search" id="gq" type="search" placeholder="Поиск: retention, RAG, гипотеза…" value="${esc(gq)}" aria-label="Поиск по глоссарию">
<div class="chips">${gCats.map(c => `<button class="chip ${c === gc ? 'on' : ''}" data-act="gc" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
<div class="terms" id="glist">${gList()}</div>`;

/* metrics */
let mq = '', mc = 'Все';
const mCats = ['Все', ...new Set(D.metrics.map(m => m.c))];
const fmt = v => typeof v === 'number' ? (isFinite(v) ? v.toLocaleString('ru-RU', {maximumFractionDigits: 2}) : '—') : v;
const calcRun = i => {
  const m = D.metrics[i]; const box = document.querySelector(`[data-calc="${i}"]`); if (!box) return;
  const vals = m.v.map(v => parseFloat(String(box.querySelector(`[name="${v[0]}"]`).value).replace(',', '.')));
  let out = '—';
  if (vals.every(x => !isNaN(x))) { try { out = fmt(new Function(...m.v.map(v => v[0]), 'return ' + m.fn)(...vals)); } catch (e) {} }
  box.querySelector('.res').textContent = out + (out !== '—' && m.u ? ' ' + m.u : '');
};
const mList = () => {
  const q = mq.trim().toLowerCase();
  const r = D.metrics.map((m, i) => [m, i]).filter(([m]) => (mc === 'Все' || m.c === mc) && (!q || (m.n + ' ' + m.d + ' ' + m.f).toLowerCase().includes(q)));
  return r.length ? r.map(([m, i]) => `<div class="metric"><div><span class="tag" style="margin:0 0 6px">${esc(m.c)}</span></div><h3>${esc(m.n)}</h3>${window.PMV ? PMV.mviz(m.n) : ''}<div class="formula">${esc(m.f)}</div><p>${esc(m.d)}</p><p class="muted"><b>Пример:</b> ${esc(m.e)}</p>
${m.v ? `<details><summary>Калькулятор</summary><div class="calc" data-calc="${i}">${m.v.map(v => `<label>${esc(v[1])}<input type="text" inputmode="decimal" name="${v[0]}" data-act="calc" data-i="${i}"></label>`).join('')}<div>Результат: <span class="res">—</span></div></div></details>` : ''}</div>`).join('') : '<p class="muted">Ничего не найдено.</p>';
};
views.metrics = () => `<h1>Метрики</h1><p class="muted">${D.metrics.length} метрик с формулами, примерами и калькуляторами. Откройте «Калькулятор», чтобы посчитать на своих цифрах.</p>
<div class="filters"><input class="search" id="mq" type="search" placeholder="Поиск: LTV, churn, NPS…" value="${esc(mq)}" aria-label="Поиск по метрикам">
<div class="chips">${mCats.map(c => `<button class="chip ${c === mc ? 'on' : ''}" data-act="mc" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
<div class="mgrid" id="mlist">${mList()}</div>`;

/* frameworks */
let fc = 'Все';
const fCats = ['Все', ...new Set(D.frameworks.map(f => f[1]))];
views.frameworks = () => `<h1>Фреймворки</h1><p class="muted">${D.frameworks.length} инструментов PM: суть, как применять и когда.</p>
<div class="filters"><div class="chips">${fCats.map(c => `<button class="chip ${c === fc ? 'on' : ''}" data-act="fc" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
<div class="mgrid">${D.frameworks.filter(f => fc === 'Все' || f[1] === fc).map(f => `<div class="metric fw"><div><span class="tag" style="margin:0">${esc(f[1])}</span></div><h3>${esc(f[0])}</h3><dl><dt>Суть</dt><dd>${esc(f[2])}</dd><dt>Как применять</dt><dd>${esc(f[3])}</dd><dt>Когда использовать</dt><dd>${esc(f[4])}</dd></dl></div>`).join('')}</div>`;

/* cases */
let cc = 'Все';
const cCats = ['Все', ...new Set(D.cases.map(c => c.a))];
views.cases = () => `<h1>Кейсы</h1><p class="muted">Реальные рабочие ситуации PM. Выбирайте решение на каждом шаге и читайте разбор.</p>
<div class="filters"><div class="chips">${cCats.map(c => `<button class="chip ${c === cc ? 'on' : ''}" data-act="cc" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
<div class="grid">${D.cases.filter(c => cc === 'Все' || c.a === cc).map(c => { const r = S.cases[c.id]; return `<a class="case" href="#c-${c.id}"><div class="meta"><span class="pill acc">${esc(c.a)}</span><span class="pill">${esc(c.lvl)}</span>${r ? `<span class="pill ok">${r.best}/${c.st.length}</span>` : ''}</div><h3>${esc(c.t)}</h3><p class="muted" style="margin:0;font-size:15px">${c.st.length} ${plural(c.st.length, 'шаг', 'шага', 'шагов')}</p></a>`; }).join('')}</div>`;

let run = null; // current case run {id, step, ans:[]}
views.c = id => {
  const c = D.cases.find(x => x.id === id); if (!c) return views.cases();
  if (!run || run.id !== id) run = {id, ans: []};
  const n = run.ans.length;
  const steps = c.st.slice(0, Math.min(n + 1, c.st.length)).map((s, i) => {
    const a = run.ans[i];
    const opts = perm(c.id + i, s[1].length).map(j => { const o = s[1][j]; let cls = ''; if (a != null) { if (j === s[2]) cls = 'right'; else if (j === a) cls = 'wrong'; } return `<button class="opt ${cls}" data-act="cs" data-j="${j}" ${a != null ? 'disabled' : ''}>${esc(o)}</button>`; }).join('');
    const why = a != null ? `<div class="why"><b class="${a === s[2] ? 'ok">Хорошее решение.' : 'no">Есть вариант лучше.'}</b> ${esc(s[3])}</div>` : '';
    return `<div class="qcard cstep"><div class="muted" style="font-size:14px">Шаг ${i + 1} из ${c.st.length}</div><div class="q">${esc(s[0])}</div><div class="opts">${opts}</div>${why}</div>`;
  }).join('');
  const fin = n === c.st.length;
  const score = run.ans.filter((a, i) => a === c.st[i][2]).length;
  const idx = D.cases.indexOf(c), nx = D.cases[idx + 1];
  return `<div class="crumbs"><a href="#cases">Кейсы</a><span>/</span><span>${esc(c.a)}</span></div>
<h1 style="font-size:clamp(32px,5vw,48px)">${esc(c.t)}</h1>
<div class="situ"><b>Ситуация.</b> ${c.s}</div>
${steps}
${fin ? `<div class="takeaway"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div class="score">${score}/${c.st.length}</div><div><h3 style="margin:0">Главный вывод</h3><p style="margin:.3em 0 0">${esc(c.k)}</p></div></div></div>
<div class="nav2"><button class="btn ghost" data-act="crestart">Пройти заново</button>${nx ? `<a class="btn" href="#c-${nx.id}">Следующий кейс: ${esc(nx.t)} →</a>` : '<a class="btn" href="#cases">Все кейсы</a>'}</div>` : ''}`;
};

/* flashcards */
let fcDeck = 'Все', fcQ = null, fcFlip = false;
const fcCats = ['Все', 'Продукт', 'Метрики', 'Инструменты', 'ML', 'AI'];
const fcBuild = () => {
  const pool = DECK.filter(c => fcDeck === 'Все' || c.k === fcDeck);
  const due = pool.filter(cardDue);
  const fresh = due.filter(c => !S.cards[c.id]), rev = due.filter(c => S.cards[c.id]);
  fcQ = [...shuffle(rev), ...shuffle(fresh)].slice(0, 20); fcFlip = false;
};
views.cards = () => {
  if (!fcQ) fcBuild();
  const pool = DECK.filter(c => fcDeck === 'Все' || c.k === fcDeck);
  const lrn = pool.filter(c => S.cards[c.id] && S.cards[c.id].b >= 3).length;
  const seen = pool.filter(c => S.cards[c.id]).length;
  const due = pool.filter(c => S.cards[c.id] && cardDue(c)).length, fresh = pool.length - seen;
  const c = fcQ[0];
  return `<div class="fc-wrap"><h1>Карточки</h1><p class="muted">Интервальное повторение: то, что помните, вернётся через 1, 3, 7, 16 и 35 дней, а то, что забыли, повторится сегодня.</p>
<div class="chips" style="margin-block:14px">${fcCats.map(k => `<button class="chip ${k === fcDeck ? 'on' : ''}" data-act="fdeck" data-c="${k}">${k}</button>`).join('')}</div>
<div class="stats"><div class="stat"><b>${fresh}</b><span>новых</span></div><div class="stat"><b>${due}</b><span>повторить сегодня</span></div><div class="stat"><b>${lrn}/${pool.length}</b><span>выучено</span></div></div>
${c ? (fcFlip ? `<div class="fc back"><div class="muted" style="font-size:13px">${esc(c.src)} · ${esc(c.k)}</div><div class="bk"><b>${esc(c.f)}</b>${c.html ? c.b : esc(c.b)}</div></div>
<div class="fc-act"><button class="btn bad" data-act="fno">Не помню <span class="muted kbdh" style="font-weight:400">(1)</span></button><button class="btn good" data-act="fyes">Помню <span class="muted kbdh" style="font-weight:400">(2)</span></button></div>`
: `<button class="fc" data-act="flip"><span class="hint">${esc(c.src)} · вспомните определение</span><span class="front">${esc(c.f)}</span><span class="hint">Нажмите<span class="kbd"> или пробел</span>, чтобы перевернуть</span></button>`)
+ `<p class="note center">В этой сессии осталось: ${fcQ.length}</p>`
: `<div class="qcard center"><h3>На сегодня всё повторено</h3><p class="muted">Возвращайтесь завтра или выберите другую колоду.</p><button class="btn ghost" data-act="fextra">Повторить ещё 10 случайных</button></div>`}
</div>`;
};

/* quiz */
let qz = null;
const qzStart = scope => {
  const pool = POOL.filter(q => scope === 'all' || q.mod === scope);
  qz = {scope, items: shuffle(pool).slice(0, 10).map(q => { const order = shuffle(q.o.map((_, i) => i)); return {...q, order, pick: null}; }), i: 0};
};
views.quiz = scope => {
  scope = scope || 'all';
  if (!qz || qz.scope !== scope) qzStart(scope);
  const title = scope === 'all' ? 'Итоговый квиз' : 'Квиз: ' + (MODS.find(m => m.id === scope) || {}).title;
  const picker = `<div class="chips scrollx" style="margin:12px 0 20px"><a class="chip ${scope === 'all' ? 'on' : ''}" href="#quiz" style="text-decoration:none;display:inline-flex;align-items:center">Все темы</a>${MODS.map(m => `<a class="chip ${scope === m.id ? 'on' : ''}" href="#quiz-${m.id}" style="text-decoration:none;display:inline-flex;align-items:center">${esc(m.title)}</a>`).join('')}</div>`;
  if (qz.i >= qz.items.length) {
    const sc = qz.items.filter(x => x.pick === x.a).length;
    const wrong = qz.items.filter(x => x.pick !== x.a);
    return `<div style="max-width:760px"><h1>${esc(title)}</h1>${picker}<div class="takeaway"><div class="score">${sc}/${qz.items.length}</div><p>${sc >= 9 ? 'Отличный результат!' : sc >= 7 ? 'Хорошо, осталось подтянуть пару тем.' : 'Стоит повторить уроки по темам ниже.'} Лучший результат: ${S.quiz[scope]}/10.</p></div>
${wrong.length ? `<h3 style="margin-top:28px">Разбор ошибок</h3>${wrong.map(x => `<div class="qcard"><div class="q">${esc(x.q)}</div><div class="why"><b class="ok">Ответ:</b> ${esc(x.o[x.a])}. ${esc(x.w)}</div><p class="note"><a href="#l-${x.lesson.id}">Урок: ${esc(x.lesson.title)}</a></p></div>`).join('')}` : ''}
<div class="nav2"><button class="btn acc" data-act="qznew">Новый квиз</button></div></div>`;
  }
  const x = qz.items[qz.i];
  const opts = x.order.map(j => { let cls = ''; if (x.pick != null) { if (j === x.a) cls = 'right'; else if (j === x.pick) cls = 'wrong'; } return `<button class="opt ${cls}" data-act="qz" data-j="${j}" ${x.pick != null ? 'disabled' : ''}>${esc(x.o[j])}</button>`; }).join('');
  return `<div style="max-width:760px"><h1>${esc(title)}</h1>${picker}
<div class="qhead"><span class="muted">Вопрос ${qz.i + 1} из ${qz.items.length} · ${esc(x.lesson.mod.title)}</span><span class="muted">Верно: ${qz.items.filter(y => y.pick != null && y.pick === y.a).length}</span></div>
${bar(qz.i, qz.items.length)}
<div class="qcard"><div class="q">${esc(x.q)}</div><div class="opts">${opts}</div>${x.pick != null ? `<div class="why"><b class="${x.pick === x.a ? 'ok">Верно.' : 'no">Неверно.'}</b> ${esc(x.w)}</div>` : ''}</div>
${x.pick != null ? `<div class="nav2"><span></span><button class="btn" data-act="qznext" id="qznext">${qz.i + 1 < qz.items.length ? 'Следующий вопрос →' : 'Результат →'}</button></div>` : ''}</div>`;
};

const fieldList = () => {
  const ms = MODS.filter(m => (D.field || {})[m.id]); if (!ms.length) return '';
  const n = ms.filter(m => ((S.field || {})[m.id] || {}).d).length;
  return `<details class="wg" style="max-width:760px"><summary><b>Задания в поле</b> · сделано ${n} из ${ms.length}</summary><div class="side" style="margin-top:10px">${ms.map(m => `<a class="li" href="#m-${m.id}"><span class="dot ${((S.field || {})[m.id] || {}).d ? 'done' : ''}"></span><span><b>${esc(D.field[m.id].t)}</b><br><span class="muted" style="font-size:14px">${esc(m.title)} · ${esc(D.field[m.id].time)}</span></span></a>`).join('')}</div></details>`;
};
views.tasks = () => {
  const ids = LESSONS.filter(l => TASKS[l.id]), done = ids.filter(l => taskScore(l.id) === TASKS[l.id].r.length).length;
  return `<h1>Практические задания</h1><p class="muted">Открытые задания к урокам: напишите ответ и получите разбор от Claude по критериям (или проверьте себя сами и сравните с примером). Это тренирует то, что тест с вариантами проверить не может. Ниже есть и задания в поле: их делают не в приложении, а с реальными людьми и продуктами.</p>
<p class="note">Полностью выполнено: ${done} из ${ids.length}</p>
${fieldList()}
${MODS.filter(m => m.lessons.some(l => TASKS[l.id])).map(m => `<div class="sec" style="margin-top:28px"><h2 style="font-size:28px">${esc(m.title)}</h2></div><div class="side" style="max-width:760px">${m.lessons.filter(l => TASKS[l.id]).map(l => { const sc = taskScore(l.id), n = TASKS[l.id].r.length, st = (S.tasks || {})[l.id]; return `<a class="li" href="#l-${l.id}" data-task-go="${l.id}"><span class="dot ${sc === n ? 'done' : ''}"></span><span><b>${esc(l.title)}</b><br><span class="muted" style="font-size:14px">${esc(TASKS[l.id].t.slice(0, 110))}${TASKS[l.id].t.length > 110 ? '…' : ''}</span><br><span class="muted" style="font-size:13px">${st && st.a ? `Ответ написан · критериев ${sc} из ${n}` : 'Не начато'}</span></span></a>`; }).join('')}</div>`).join('')}`;
};

/* ---------- router ---------- */
const GROUPS = {practice: [['project', 'Проект'], ['lab', 'Большие кейсы'], ['mentor', 'AI-ментор'], ['cases', 'Кейсы'], ['tasks', 'Задания'], ['quiz', 'Квиз'], ['cards', 'Карточки'], ['formulas', 'Формулы'], ['sql', 'SQL-тренажёр'], ['exam', 'Экзамен']], ref: [['glossary', 'Глоссарий'], ['metrics', 'Метрики'], ['frameworks', 'Фреймворки']]};
const lastSub = {};
const readbar = () => { const r = document.querySelector('.readbar i'); if (!r) return; const art = document.querySelector('.lesson article'); const h = art.offsetTop + art.offsetHeight - innerHeight; r.style.width = Math.min(100, Math.max(0, h > 0 ? scrollY / h * 100 : 100)) + '%'; };
addEventListener('scroll', readbar, {passive: true});
function route(keepScroll) {
  const h = (location.hash || '#home').slice(1);
  let html, top = h;
  if (h.startsWith('l-')) { html = views.l(h.slice(2)); top = 'learn'; }
  else if (h.startsWith('learn-')) { html = views.learn(); top = 'learn'; }
  else if (h.startsWith('m-')) { html = views.m(h.slice(2)); top = 'learn'; }
  else if (h.startsWith('c-')) { html = views.c(h.slice(2)); top = 'cases'; }
  else if (h === 'sql') { html = views.sql(); top = 'sql'; }
  else if (h === 'exam' || h === 'exam-open') { html = views.exam(); top = 'exam'; }
  else if (h === 'plan') { html = `<div data-widget="plan" data-key="plan" class="labw"></div>`; top = 'learn'; }
  else if (h === 'sim') { html = '<div data-widget="sim"></div>'; top = 'sim'; }
  else if (h === 'lab' || h.startsWith('lab-')) { html = `<div data-widget="lab" data-key="${h}" class="labw"></div>`; top = 'lab'; }
  else if (h === 'mentor' || h.startsWith('mentor-')) { html = `<div data-widget="mentor" data-key="${h}" class="labw"></div>`; top = 'mentor'; }
  else if (h === 'formulas') { html = '<div data-widget="formulas" data-key="formulas" class="labw"></div>'; top = 'formulas'; }
  else if (h === 'project') { html = '<div data-widget="project" class="projw"></div>'; top = 'project'; }
  else if (h.startsWith('quiz')) { html = views.quiz(h.slice(5) || 'all'); top = 'quiz'; }
  else if (views[h]) html = views[h]();
  else { html = views.home(); top = 'home'; }
  const grp = Object.keys(GROUPS).find(g => GROUPS[g].some(x => x[0] === top));
  if (grp) { lastSub[grp] = h; const exact = GROUPS[grp].some(x => h === x[0] || (x[0] === 'quiz' && h.startsWith('quiz'))); if (exact) html = `<nav class="subnav" aria-label="${grp === 'practice' ? 'Практика' : 'Справочник'}">${GROUPS[grp].map(x => `<a href="#${x[0]}" class="${x[0] === top ? 'on' : ''}">${x[1]}</a>`).join('')}</nav>` + html; }
  app.innerHTML = html;
  if (window.mountWidgets) mountWidgets(app);
  if (window.PMV) PMV.mount();
  const navTop = grp || top;
  document.querySelectorAll('#nav a').forEach(a => { a.classList.toggle('on', a.dataset.r === navTop); if (GROUPS[a.dataset.r]) a.setAttribute('href', '#' + (lastSub[a.dataset.r] || GROUPS[a.dataset.r][0][0])); if (a.dataset.r === navTop) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const pct = Math.round(totalDone() / LESSONS.length * 100), hp = $('#hdrprog');
  if (hp) { hp.style.setProperty('--p', pct); hp.innerHTML = `<span class="ring"></span><span>${pct}%</span>`; hp.title = `Пройдено ${totalDone()} из ${LESSONS.length} уроков`; }
  readbar();
  /* bring the selected tab or chip into view inside sideways lists */
  document.querySelectorAll('.subnav .on,.chips .on,.tasks .cur').forEach(x => { const p = x.parentElement; if (p.scrollWidth > p.clientWidth) p.scrollLeft += x.getBoundingClientRect().left - p.getBoundingClientRect().left - (p.clientWidth - x.offsetWidth) / 2; });
  if (!keepScroll) { const an = h.startsWith('learn-') && document.getElementById(h); if (an) an.scrollIntoView(); else window.scrollTo(0, 0); }
}
const rerender = () => { const y = window.scrollY; route(true); window.scrollTo(0, y); };
if (window.PMR) setTimeout(() => PMR.onReady(() => { const h = location.hash; if (h.startsWith('#l-') || h === '#project' || h === '#tasks' || h.startsWith('#lab-') || h.startsWith('#mentor') || h.startsWith('#exam')) rerender(); }), 0);
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#c-')) run = null; if (location.hash.startsWith('#quiz')) qz = null; if (location.hash === '#exam' && ex && ex.done) ex = null; route(); });

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const act = t.dataset.act;
  if (act === 'qa') { S.qa[t.dataset.k] = +t.dataset.j; save(); rerender(); }
  else if (act === 'airun') {
    const id = t.dataset.id; const p = PMR.run('t:' + id, aiArgs(id)); aiRefresh(id);
    p.then(res => { if (res) { const st = S.tasks[id] = Object.assign({r: {}}, S.tasks[id]); st.ai = res; st.open = 1; st.r = Object.fromEntries(res.criteria.map((c, i) => [i, c.ok ? 1 : 0])); save(); rerender(); } else aiRefresh(id); });
  }
  else if (act === 'aicopy') PMR.copy('t:' + t.dataset.id, aiArgs(t.dataset.id));
  else if (act === 'fielddone') { const id = t.dataset.id; S.field = S.field || {}; const f = S.field[id] = Object.assign({}, S.field[id]); if (f.d) delete f.d; else f.d = Date.now(); save(); rerender(); }
  else if (act === 'taskopen') { const id = t.dataset.id; S.tasks = S.tasks || {}; S.tasks[id] = Object.assign({r: {}}, S.tasks[id], {open: 1}); save(); rerender(); }
  else if (act === 'donenext') { S.done[t.dataset.id] = Date.now(); save(); if (location.hash === t.dataset.go) rerender(); else location.hash = t.dataset.go; }
  else if (act === 'done') { S.done[t.dataset.id] = Date.now(); save(); rerender(); }
  else if (act === 'undone') { delete S.done[t.dataset.id]; save(); rerender(); }
  else if (act === 'gc') { gc = t.dataset.c; rerender(); }
  else if (act === 'mc') { mc = t.dataset.c; rerender(); }
  else if (act === 'fc') { fc = t.dataset.c; rerender(); }
  else if (act === 'cc') { cc = t.dataset.c; rerender(); }
  else if (act === 'cs') {
    const c = D.cases.find(x => x.id === run.id); run.ans.push(+t.dataset.j);
    if (run.ans.length === c.st.length) { const sc = run.ans.filter((a, i) => a === c.st[i][2]).length; const prev = S.cases[c.id]; S.cases[c.id] = {best: Math.max(sc, prev ? prev.best : 0), last: sc}; save(); }
    rerender();
  }
  else if (act === 'crestart') { run = null; route(); }
  else if (act === 'flip') { fcFlip = true; rerender(); }
  else if (act === 'fyes' || act === 'fno') { fcAnswer(act === 'fyes'); }
  else if (act === 'fdeck') { fcDeck = t.dataset.c; fcBuild(); rerender(); }
  else if (act === 'fextra') { const pool = DECK.filter(c => fcDeck === 'Все' || c.k === fcDeck); fcQ = shuffle(pool).slice(0, 10); fcFlip = false; rerender(); }
  else if (act === 'qz') {
    const x = qz.items[qz.i]; x.pick = +t.dataset.j;
    if (qz.i === qz.items.length - 1) { const sc = qz.items.filter(y => y.pick === y.a).length; S.quiz[qz.scope] = Math.max(sc, S.quiz[qz.scope] || 0); save(); }
    rerender(); const b = $('#qznext'); if (b) b.focus({preventScroll: true});
  }
  else if (act === 'qznext') { qz.i++; rerender(); }
  else if (act === 'qznew') { qzStart(qz.scope); route(); }
  else if (act === 'reset1') { $('#reset').innerHTML = '<span>Удалить весь прогресс: уроки, кейсы, карточки и квизы? </span><button class="btn acc sm" data-act="reset2">Да, сбросить</button> <button class="btn ghost sm" data-act="reset0">Отмена</button>'; }
  else if (act === 'reset0') { rerender(); }
  else if (act === 'reset2') { S = blank(); fcQ = null; save(); route(); }
  else if (act === 'exp') {
    let sim = null; try { sim = JSON.parse(localStorage.getItem('pm-sim-v1')); } catch (err) {}
    PMSave.file('pm-progress-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({app: 'pm-selfstudy', v: 1, saved: new Date().toISOString(), progress: S, sim}, null, 1), 'application/json').then(m => { const el = $('#impmsg'); if (el) el.textContent = m; });
  }
  else if (act === 'exgo') { exStart(); exCert = false; route(); }
  else if (act === 'excert') { exCert = true; rerender(); }
  else if (act === 'exp1') { ex.items[ex.i].pick = +t.dataset.j; rerender(); }
  else if (act === 'exprev') { ex.i--; rerender(); }
  else if (act === 'exnext') {
    if (ex.i + 1 < ex.items.length) { ex.i++; route(); return; }
    ex.done = true;
    const n = ex.items.length, ok = ex.items.filter(x => x.pick === x.a).length, pct = Math.round(ok / n * 100), by = {};
    ex.items.forEach(x => { by[x.mod] = by[x.mod] || [0, 0]; by[x.mod][1]++; if (x.pick === x.a) by[x.mod][0]++; });
    const prev = S.exam || {};
    S.exam = {best: Math.max(prev.best || 0, pct), last: pct, n: (prev.n || 0) + 1, date: pct >= (prev.best || 0) ? Date.now() : prev.date, by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v[0] / v[1]]))};
    save(); route();
  }
  else if (act === 'exprint') { window.print(); }
  else if (act === 'excertpng') {
    const say = m => { const el = $('#certmsg'); if (el) el.textContent = m; };
    const name = (S.name || '').trim(); if (!name) { say('Сначала впишите имя в сертификат.'); $('#certname').focus(); return; }
    PMSave.cert({name, pct: S.exam.best, open: openPassed() ? W.openScore().pct : 0, text: certText(), date: certDate()}).then(b => PMSave.file('pm-certificate.png', b)).then(say, () => say('Не получилось создать картинку. Попробуйте ещё раз.'));
  }
});
const fcAnswer = yes => {
  const c = fcQ.shift(); if (!c) return;
  const s = S.cards[c.id] || {b: 0};
  if (yes) { const b = Math.min(s.b + 1, INT.length - 1); S.cards[c.id] = {b, d: addDays(INT[b])}; }
  else { S.cards[c.id] = {b: 0, d: today()}; fcQ.splice(Math.min(3, fcQ.length), 0, c); }
  fcFlip = false; save(); rerender();
};
document.addEventListener('keydown', e => {
  if (!location.hash.startsWith('#cards') || !fcQ || !fcQ.length || e.target.matches('input,textarea')) return;
  if (e.key === ' ' && !fcFlip) { e.preventDefault(); fcFlip = true; rerender(); }
  else if (fcFlip && e.key === '1') fcAnswer(false);
  else if (fcFlip && e.key === '2') fcAnswer(true);
});
document.addEventListener('change', e => {
  if (e.target.dataset && e.target.dataset.tr) { const id = e.target.dataset.tr; S.tasks = S.tasks || {}; const st = S.tasks[id] = Object.assign({r: {}}, S.tasks[id]); st.r = Object.assign({}, st.r, {[e.target.dataset.i]: e.target.checked ? 1 : 0}); save(); rerender(); return; }
  if (e.target.id !== 'impf' || !e.target.files[0]) return;
  const f = e.target.files[0], rd = new FileReader();
  rd.onload = () => {
    const msg = t => { const m = $('#impmsg'); if (m) m.textContent = t; };
    try {
      const d = JSON.parse(rd.result);
      if (!d || d.app !== 'pm-selfstudy' || !d.progress) throw new Error('bad');
      S = merge(Object.assign(blank(), S, {t: 0}), Object.assign(blank(), d.progress, {t: 1}));
      if (d.sim) try { localStorage.setItem('pm-sim-v1', JSON.stringify(d.sim)); } catch (err) {}
      fcQ = null; save(); route(); msg('Прогресс загружен и объединён с текущим.');
    } catch (err) { msg('Не удалось прочитать файл. Нужен файл, скачанный кнопкой «Скачать прогресс».'); }
  };
  rd.readAsText(f);
});
let taskTm = null;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'gq') { gq = t.value; $('#glist').innerHTML = gList(); }
  else if (t.id === 'mq') { mq = t.value; $('#mlist').innerHTML = mList(); }
  else if (t.id === 'certname') { S.name = t.value; save(); }
  else if (t.dataset.field) { const id = t.dataset.field; S.field = S.field || {}; S.field[id] = Object.assign({}, S.field[id], {n: t.value}); clearTimeout(taskTm); taskTm = setTimeout(save, 500); }
  else if (t.dataset.task) { const id = t.dataset.task; S.tasks = S.tasks || {}; S.tasks[id] = Object.assign({r: {}}, S.tasks[id], {a: t.value}); clearTimeout(taskTm); taskTm = setTimeout(save, 500); if (window.PMR) { const btn = document.querySelector(`[data-aiw="${id}"] button`); if (btn && btn.disabled === (t.value.trim().length > 20)) aiRefresh(id); } }
  else if (t.id === 'lq') { lq = t.value; $('#lres').innerHTML = lSearch(); }
  else if (t.dataset.act === 'calc') calcRun(+t.dataset.i);
});

/* ---------- SQL trainer ---------- */
let sqlDb = null, sqlState = 'idle', sqlCur = D.sql.tasks[0].id, sqlOut = '', sqlDraft = {};
const loadSql = () => {
  if (sqlState !== 'idle') return;
  sqlState = 'loading';
  const sc = document.createElement('script');
  sc.src = 'vendor/sql-wasm.js';
  sc.onload = async () => {
    try {
      const SQL = await initSqlJs({locateFile: f => 'vendor/' + f});
      const d = new SQL.Database();
      const data = D.sql.build();
      d.run('CREATE TABLE users(user_id INTEGER PRIMARY KEY, signup_date TEXT, country TEXT, platform TEXT, channel TEXT); CREATE TABLE events(user_id INTEGER, event_date TEXT, event_name TEXT); CREATE TABLE orders(order_id INTEGER PRIMARY KEY, user_id INTEGER, order_date TEXT, amount INTEGER, status TEXT);');
      const ins = (t, rows) => { const st = d.prepare('INSERT INTO ' + t + ' VALUES (' + rows[0].map(() => '?').join(',') + ')'); d.run('BEGIN'); rows.forEach(r => st.run(r)); d.run('COMMIT'); st.free(); };
      ins('users', data.users); ins('events', data.events); ins('orders', data.orders);
      sqlDb = d; sqlState = 'ready';
    } catch (e) { sqlState = 'failed'; }
    if (location.hash === '#sql') rerender();
  };
  sc.onerror = () => { sqlState = 'failed'; if (location.hash === '#sql') rerender(); };
  document.body.appendChild(sc);
};
const runQ = q => { const r = sqlDb.exec(q); return r.length ? r[r.length - 1] : {columns: [], values: []}; };
const tableHtml = r => {
  if (!r.columns.length) return '<p class="muted">Запрос выполнен, строк нет.</p>';
  const rows = r.values.slice(0, 100);
  return `<div class="scroll"><table class="res"><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(v => `<tr>${v.map(x => `<td>${x === null ? '<span class="muted">NULL</span>' : esc(fmtCell(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="note">${r.values.length} ${plural(r.values.length, 'строка', 'строки', 'строк')}${r.values.length > 100 ? ', показаны первые 100' : ''}</p>`;
};
const fmtCell = x => typeof x === 'number' && !Number.isInteger(x) ? Math.round(x * 100) / 100 : x;
const sameVal = (a, b) => { if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 0.051; return String(a) === String(b); };
const key = row => row.map(x => typeof x === 'number' ? (Math.round(x * 10) / 10).toFixed(1) : String(x)).join('|');
const compare = (u, s, ord) => {
  if (u.columns.length !== s.columns.length) return `Нужно ${s.columns.length} ${plural(s.columns.length, 'колонка', 'колонки', 'колонок')}, а в вашем результате ${u.columns.length}.`;
  if (u.values.length !== s.values.length) return `Ожидается ${s.values.length} ${plural(s.values.length, 'строка', 'строки', 'строк')}, а у вас ${u.values.length}.`;
  let a = u.values, b = s.values;
  if (!ord) { a = a.slice().sort((x, y) => key(x) < key(y) ? -1 : 1); b = b.slice().sort((x, y) => key(x) < key(y) ? -1 : 1); }
  for (let i = 0; i < a.length; i++) for (let j = 0; j < a[i].length; j++) if (!sameVal(a[i][j], b[i][j])) return `Значения отличаются в строке ${i + 1}, колонке ${j + 1}: у вас ${a[i][j]}, ожидается ${fmtCell(b[i][j])}.` + (ord ? ' Проверьте и сортировку.' : '');
  return '';
};
views.sql = () => {
  loadSql();
  const t = D.sql.tasks.find(x => x.id === sqlCur);
  const draft = sqlDraft[t.id] != null ? sqlDraft[t.id] : 'SELECT *\nFROM users\nLIMIT 5;';
  const solved = Object.keys(S.sql).length;
  const status = sqlState === 'ready' ? '' : sqlState === 'failed' ? '<div class="tip">Не удалось запустить базу в этом браузере. Задачи и решения доступны, но проверять запросы придётся по эталону.</div>' : '<p class="muted">Загружаю базу данных…</p>';
  return `<h1>SQL-тренажёр</h1>
<p class="muted">Настоящая SQLite-база интернет-магазина: 300 пользователей, их события и заказы за октябрь и ноябрь 2026. Пишите запрос, запускайте и проверяйте. Решено ${solved} из ${D.sql.tasks.length}. Теория в уроках <a href="#l-tl-2">SQL: основы</a>, <a href="#l-tl-3">JOIN и CTE</a>, <a href="#l-tl-4">SQL для метрик</a>.</p>
<p class="note">Данные учебные, сгенерированы для практики.</p>
${status}
<div class="sqlgrid">
<aside class="tasks">${D.sql.tasks.map((x, i) => `<button class="tk ${x.id === sqlCur ? 'cur' : ''}" data-act="stask" data-id="${x.id}"><span class="dot ${S.sql[x.id] ? 'done' : ''}"></span><span><b>${i + 1}. ${esc(x.t)}</b><br><span class="muted">${esc(x.lvl)}</span></span></button>`).join('')}</aside>
<section>
<div class="qcard" style="margin-top:0"><div class="muted" style="font-size:14px">${esc(t.lvl)}${S.sql[t.id] ? ' · решено ✓' : ''}</div><div class="q">${esc(t.t)}</div><p style="margin:0">${esc(t.d)}</p></div>
<textarea id="sqled" spellcheck="false" aria-label="SQL-запрос">${esc(draft)}</textarea>
<div class="sqlbar"><button class="btn" data-act="srun" ${sqlState !== 'ready' ? 'disabled' : ''}>Запустить <span class="muted" style="font-weight:400">Ctrl+Enter</span></button><button class="btn acc" data-act="scheck" ${sqlState !== 'ready' ? 'disabled' : ''}>Проверить</button><button class="btn ghost" data-act="shint">Подсказка</button><button class="btn ghost" data-act="ssol">Решение</button></div>
<div id="sqlout">${sqlOut}</div>
<details class="schema"><summary>Схема базы</summary>${D.sql.schema.map(s => `<p style="margin:10px 0 4px"><b>${s[0]}</b> <span class="muted">${esc(s[1])}</span></p><ul style="margin:0">${s[2].map(c => `<li><code>${c[0]}</code> <span class="muted">${esc(c[1])}</span></li>`).join('')}</ul>`).join('')}</details>
</section></div>`;
};
const sqlSetOut = h => { sqlOut = h; const o = document.getElementById('sqlout'); if (o) o.innerHTML = h; };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, ed = document.getElementById('sqled');
  if (ed) sqlDraft[sqlCur] = ed.value;
  const t = D.sql.tasks.find(x => x.id === sqlCur);
  if (a === 'stask') { sqlCur = b.dataset.id; sqlOut = ''; rerender(); }
  else if (a === 'srun' || a === 'scheck') {
    let u;
    try { u = runQ(ed.value); } catch (err) { sqlSetOut(`<div class="why"><b class="no">Ошибка SQL.</b> ${esc(err.message)}</div>`); return; }
    if (a === 'srun') { sqlSetOut(tableHtml(u)); return; }
    const diff = compare(u, runQ(t.sol), t.ord);
    if (!diff) { const first = !S.sql[t.id]; S.sql[t.id] = 1; save(); const i = D.sql.tasks.indexOf(t), nx = D.sql.tasks[i + 1];
      sqlOut = `<div class="why"><b class="ok">Верно!</b> Результат совпал с эталоном.${nx ? ` <button class="btn sm" data-act="stask" data-id="${nx.id}">Следующая задача →</button>` : ' Все задачи пройдены.'}</div>` + tableHtml(u);
      if (first) rerender(); else sqlSetOut(sqlOut); }
    else sqlSetOut(`<div class="why"><b class="no">Пока не совпадает.</b> ${esc(diff)}</div>` + tableHtml(u));
  }
  else if (a === 'shint') sqlSetOut(`<div class="why"><b>Подсказка.</b> ${esc(t.h)}</div>`);
  else if (a === 'ssol') sqlSetOut(`<div class="why"><b>Эталонное решение</b> (возможны и другие верные варианты):<pre class="formula" style="margin-top:8px">${esc(t.sol)}</pre><button class="btn sm ghost" data-act="sput">Вставить в редактор</button></div>`);
  else if (a === 'sput') { sqlDraft[sqlCur] = t.sol; rerender(); }
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'sqled' && (e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); const r = document.querySelector('[data-act="srun"]'); if (r && !r.disabled) r.click(); }
});

route();
}
