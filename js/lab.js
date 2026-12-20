/* «Большие кейсы»: case engine for D.lab (js/labdata.js). Routes #lab (list) and #lab-<id> (case).
   Each case gets its own in-browser SQLite database (sql.js from vendor/). State: S.lab[id] = {cur, done, tries, pick, dec, ans, drafts, memo, ai}. */
(() => {
const {esc} = WH;
const CASES = D.lab || [];
const st = id => { const S = PM.S(); S.lab = S.lab || {}; return S.lab[id] = Object.assign({cur: 0, done: {}, tries: {}, pick: {}, dec: {}, ans: {}, drafts: {}, memo: '', ai: null}, S.lab[id]); };
const progress = c => { const s = (PM.S().lab || {})[c.id]; return s ? Object.keys(s.done || {}).length : 0; };

/* ---------- sql.js loading, one database per case ---------- */
let sqlP = null;
const loadSQL = () => sqlP || (sqlP = new Promise((res, rej) => {
  const ready = () => initSqlJs({locateFile: f => 'vendor/' + f}).then(res, rej);
  if (window.initSqlJs) return ready();
  let sc = document.querySelector('script[src="vendor/sql-wasm.js"]');
  if (!sc) { sc = document.createElement('script'); sc.src = 'vendor/sql-wasm.js'; document.body.appendChild(sc); }
  let n = 0; const t = setInterval(() => { if (window.initSqlJs) { clearInterval(t); ready(); } else if (++n > 150) { clearInterval(t); rej(new Error('sql.js')); } }, 100);
}));
const dbs = {};
const openCase = c => dbs[c.id] || (dbs[c.id] = loadSQL().then(SQL => {
  const db = new SQL.Database(), data = c.build();
  db.run(c.ddl);
  for (const [t, rows] of Object.entries(data)) {
    if (!rows.length) continue;
    const q = db.prepare('INSERT INTO ' + t + ' VALUES (' + rows[0].map(() => '?').join(',') + ')');
    db.run('BEGIN'); rows.forEach(r => q.run(r)); db.run('COMMIT'); q.free();
  }
  const exp = {};
  c.stages.forEach((s, i) => { if (s.k !== 'sql') return; if (s.expect != null) { exp[i] = s.expect; return; } const r = db.exec(s.check || s.sol).pop(); exp[i] = s.pickRow ? s.pickRow(r.values) : r.values[0][0]; });
  return {db, exp, facts: c.facts ? c.facts(data) : {}};
}));
const run = (db, q) => { const r = db.exec(q); return r.length ? r[r.length - 1] : {columns: [], values: []}; };
const fmt = x => typeof x === 'number' && !Number.isInteger(x) ? Math.round(x * 100) / 100 : x;
const table = r => !r.columns.length ? '<p class="muted">Запрос выполнен, строк нет.</p>'
  : `<div class="scroll"><table class="res"><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.values.slice(0, 50).map(v => `<tr>${v.map(x => `<td>${x === null ? '<span class="muted">NULL</span>' : esc(fmt(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${r.values.length > 50 ? `<p class="note">Показаны первые 50 строк из ${r.values.length}.</p>` : ''}`;
const parseNum = v => { const x = parseFloat(String(v).replace(/\s/g, '').replace(',', '.').replace(/[%₽]/g, '')); return isNaN(x) ? null : x; };
const okNum = (s, u, e) => Math.abs(u - e) <= (s.abs != null ? s.abs : Math.max(0.05, Math.abs(e) * (s.tol || 0.02)));
const shown = (s, e) => s.ans === 'num' ? `${fmt(e)}${s.unit ? ' ' + s.unit : ''}` : esc(e);

/* ---------- list ---------- */
const list = el => {
  el.innerHTML = `<h1>Большие кейсы</h1>
<p class="muted" style="max-width:780px">Кейсы как в работе: расплывчатая задача от руководителя, своя база данных, промежуточные решения и итоговая записка. На каждый уходит 1–2 часа. Числа вы находите сами SQL-запросами, а записку разбирает Claude по критериям.</p>
<div class="labgrid">${CASES.map(c => { const n = progress(c), t = c.stages.length; return `<a class="labcard" href="#lab-${c.id}">${c.img ? `<img src="${c.img}" alt="" loading="lazy">` : ''}<div class="lc"><span class="muted" style="font-size:14px">${esc(c.lvl)} · ${esc(c.time)}</span><h3>${esc(c.t)}</h3><p>${esc(c.sum)}</p><span class="muted" style="font-size:14px">Роль: ${esc(c.role)}</span>
<div class="prog" style="margin-top:10px"><i style="width:${Math.round(n / t * 100)}%"></i></div><span class="note">${n === t ? 'Пройден ✓' : n ? `Этап ${n + 1} из ${t}` : `${t} этапов`}</span></div></a>`; }).join('')}</div>
<p class="note" style="margin-top:18px">Нужен SQL на уровне SELECT, WHERE, GROUP BY и JOIN. Если пока сложно, сначала пройдите <a href="#sql">SQL-тренажёр</a>. На каждом шаге есть подсказка, а после двух попыток можно посмотреть решение.</p>`;
};

/* ---------- case ---------- */
const view = (el, c) => {
  const s = st(c.id);
  let env = null, out = {}, fb = {};
  const save = () => PM.save();
  const firstOpen = () => { const i = c.stages.findIndex((_, k) => !s.done[k]); return i < 0 ? c.stages.length - 1 : i; };
  const canGo = i => i <= firstOpen() || s.done[i];
  if (!canGo(s.cur)) s.cur = firstOpen();
  const schema = open => `<details class="schema" ${open ? 'open' : ''}><summary>Схема базы</summary>${c.schema.map(t => `<p style="margin:10px 0 4px"><b>${t[0]}</b> <span class="muted">${esc(t[1])}</span></p><ul style="margin:0">${t[2].map(x => `<li><code>${x[0]}</code> <span class="muted">${esc(x[1])}</span></li>`).join('')}</ul>`).join('')}</details>`;
  const next = i => i < c.stages.length - 1 ? `<button class="btn acc" data-l="go" data-i="${i + 1}">Дальше: ${esc(c.stages[i + 1].t)} →</button>` : '';
  const findings = () => c.stages.map((x, i) => x.k === 'sql' && s.done[i] && env ? `<li>${esc(x.t)}: <b>${shown(x, env.exp[i])}</b></li>` : '').join('');
  const stage = i => {
    const x = c.stages[i], done = !!s.done[i];
    if (x.k === 'read') return `<div class="lbody">${x.body}</div><div class="row">${done ? next(i) : `<button class="btn acc" data-l="read" data-i="${i}">Понятно, начинаем →</button>`}</div>`;
    if (x.k === 'pick') {
      const sel = s.pick[i] || {}, n = Object.keys(sel).length;
      return `<p class="lq">${esc(x.q)}</p><div class="opts">${x.opts.map((o, j) => { const on = !!sel[j]; const cls = done ? (o[1] ? 'right' : on ? 'wrong' : '') : on ? 'sel' : ''; return `<button class="opt ${cls}" data-l="pk" data-i="${i}" data-j="${j}" ${done ? 'disabled' : ''}>${on ? '☑' : '☐'} ${esc(o[0])}${done ? `<span class="why2">${esc(o[2])}</span>` : ''}</button>`; }).join('')}</div>
${done ? `<p class="note">Совпало с рекомендацией: ${x.opts.filter((o, j) => o[1] && sel[j]).length} из ${x.opts.filter(o => o[1]).length}. Зелёным отмечены проверки, с которых стоит начать.</p><div class="row">${next(i)}</div>`
  : `<div class="row"><button class="btn acc" data-l="pkok" data-i="${i}" ${n === x.max ? '' : 'disabled'}>Проверить выбор</button><span class="note">Выбрано ${n} из ${x.max}</span></div>`}`;
    }
    if (x.k === 'decide') {
      const p = s.dec[i];
      return `<p class="lq">${esc(x.q)}</p><div class="opts">${x.opts.map((o, j) => { const cls = p == null ? '' : j === x.a && done ? 'right' : j === p ? 'wrong' : ''; return `<button class="opt ${cls}" data-l="dc" data-i="${i}" data-j="${j}" ${done ? 'disabled' : ''}>${esc(o[0])}</button>`; }).join('')}</div>
${p != null ? `<div class="why"><b class="${p === x.a ? 'ok">Верно.' : 'no">Не лучший вариант.'}</b> ${esc(p === x.a ? x.why : x.opts[p][1])}${p !== x.a && !done ? ' Попробуйте ещё раз.' : ''}</div>` : ''}${done ? `<div class="row">${next(i)}</div>` : ''}`;
    }
    if (x.k === 'sql') {
      const draft = s.drafts[i] != null ? s.drafts[i] : `SELECT *\nFROM ${c.schema[1] ? c.schema[1][0] : c.schema[0][0]}\nLIMIT 5;`;
      const tries = s.tries[i] || 0, got = s.ans[i] != null ? s.ans[i] : '';
      return `<p class="lq">${esc(x.q)}</p><details class="hint"><summary>Подсказка</summary><p>${esc(x.hint)}</p></details>
<textarea class="labed" data-ed="${i}" spellcheck="false" aria-label="SQL-запрос">${esc(draft)}</textarea>
<div class="sqlbar"><button class="btn" data-l="run" data-i="${i}" ${env ? '' : 'disabled'}>Запустить <span class="muted" style="font-weight:400">Ctrl+Enter</span></button>${env ? '' : '<span class="note">Загружаем базу…</span>'}</div>
<div class="labout">${out[i] || ''}</div>
<div class="ansrow"><label>Ваш ответ${x.unit ? `, ${esc(x.unit)}` : ''}: <input class="ta" data-ans="${i}" value="${esc(got)}" ${done ? 'disabled' : ''} inputmode="${x.ans === 'num' ? 'decimal' : 'text'}" style="width:160px"></label>${done ? '' : `<button class="btn acc" data-l="chk" data-i="${i}" ${env ? '' : 'disabled'}>Проверить ответ</button>`}${!done && tries >= 2 ? `<button class="btn ghost" data-l="reveal" data-i="${i}">Показать решение</button>` : ''}</div>
${fb[i] ? `<div class="why">${fb[i]}</div>` : ''}
${done ? `<div class="why"><b class="ok">${s.done[i] === 2 ? 'Решение открыто.' : 'Верно.'}</b> Ответ: ${env ? shown(x, env.exp[i]) : ''}. ${esc(x.after)}</div><details class="hint"><summary>Наш запрос</summary><pre class="code">${esc(x.sol)}</pre></details><div class="row">${next(i)}</div>` : ''}
${schema(i === c.stages.findIndex(y => y.k === 'sql'))}`;
    }
    if (x.k === 'memo') {
      const f = env ? env.facts : null, fl = findings();
      return `<p class="lq">${esc(x.q)}</p>${fl ? `<div class="wg"><h5>Ваши находки</h5><ul>${fl}</ul></div>` : ''}
<textarea class="ta" data-memo rows="10" placeholder="Ваша записка. Сохраняется автоматически.">${esc(s.memo)}</textarea>
<div data-aiw>${memoAI()}</div>
<details class="hint"><summary>Пример сильной записки</summary><p style="white-space:pre-wrap">${f ? esc(x.ex(f)) : 'Загружаем данные…'}</p></details>
<div class="row">${done ? '<span class="pill">Кейс пройден ✓</span> <a class="btn ghost" href="#lab">Ко всем кейсам</a>' : `<button class="btn acc" data-l="fin" data-i="${i}" ${s.memo.trim().length > 40 ? '' : 'disabled'}>Завершить кейс</button>`}</div>`;
    }
    return '';
  };
  const memoX = () => c.stages.find(x => x.k === 'memo');
  const memoArgs = () => { const x = memoX(); return {task: `Кейс «${c.t}». Роль: ${c.role}. ${c.sum} ${x.q}${env ? '\nНайденные в данных факты: ' + c.stages.map((y, i) => y.k === 'sql' ? `${y.t}: ${env.exp[i]}${y.unit ? ' ' + y.unit : ''}` : '').filter(Boolean).join('; ') : ''}`, rubric: x.rubric, example: env ? x.ex(env.facts) : '', answer: s.memo}; };
  const memoAI = () => window.PMR ? PMR.controls('lab:' + c.id, s.memo.trim().length > 40, s.ai, a => `data-l="ai-${a}"`) + PMR.view(s.ai, memoX().rubric) : '';
  const render = () => {
    const i = s.cur, x = c.stages[i];
    el.innerHTML = `<div class="crumbs"><a href="#lab">Большие кейсы</a><span>/</span><span>${esc(c.t)}</span></div>
<div class="labhead"><div><h1 style="margin:0">${esc(c.t)}</h1><p class="muted" style="margin:6px 0 0">Роль: ${esc(c.role)} · ${esc(c.lvl)} · ${esc(c.time)}</p></div></div>
<div class="labwrap"><aside class="side"><div class="box">${c.stages.map((y, k) => `<a class="li ${k === i ? 'cur' : ''} ${canGo(k) ? '' : 'off'}" href="#lab-${c.id}" data-l="go" data-i="${k}"><span class="dot ${s.done[k] ? 'done' : ''}"></span><span>${k + 1}. ${esc(y.t)}</span></a>`).join('')}</div></aside>
<section class="labstage"><h2 style="margin-top:0">Этап ${i + 1}. ${esc(x.t)}</h2>${stage(i)}</section></div>`;
  };
  const rer = () => { const y = scrollY; render(); scrollTo(0, y); };
  openCase(c).then(e => { env = e; if (el.isConnected) rer(); }, () => { fb[s.cur] = '<b class="no">Не удалось загрузить базу в этом браузере.</b>'; if (el.isConnected) rer(); });
  const doRun = i => {
    const ed = el.querySelector(`[data-ed="${i}"]`); if (!ed || !env) return;
    s.drafts[i] = ed.value; save();
    try { out[i] = table(run(env.db, ed.value)); } catch (err) { out[i] = `<div class="why"><b class="no">Ошибка SQL.</b> ${esc(err.message)}</div>`; }
    const o = el.querySelector('.labout'); if (o) o.innerHTML = out[i];
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-l]'); if (!b) return;
    const a = b.dataset.l, i = +b.dataset.i;
    if (a === 'go') { e.preventDefault(); if (canGo(i)) { s.cur = i; save(); render(); el.querySelector('h2').scrollIntoView({block: 'start'}); } return; }
    if (a === 'read') { s.done[i] = 1; s.cur = i + 1; save(); render(); el.querySelector('h2').scrollIntoView({block: 'start'}); }
    else if (a === 'pk') { const sel = s.pick[i] = s.pick[i] || {}, j = b.dataset.j; if (sel[j]) delete sel[j]; else if (Object.keys(sel).length < c.stages[i].max) sel[j] = 1; save(); rer(); }
    else if (a === 'pkok') { s.done[i] = 1; save(); rer(); }
    else if (a === 'dc') { const x = c.stages[i], j = +b.dataset.j; s.dec[i] = j; if (j === x.a) s.done[i] = 1; save(); rer(); }
    else if (a === 'run') doRun(i);
    else if (a === 'chk') {
      const x = c.stages[i], inp = el.querySelector(`[data-ans="${i}"]`), v = inp ? inp.value.trim() : '';
      s.ans[i] = v; s.tries[i] = (s.tries[i] || 0) + 1;
      const e2 = env.exp[i];
      let ok = false, msg = '';
      if (x.ans === 'num') { const u = parseNum(v); if (u == null) msg = 'Введите число.'; else { ok = okNum(x, u, e2); if (!ok && okNum(x, -u, e2)) msg = 'Почти: проверьте знак.'; else if (!ok) msg = u > e2 ? 'Многовато. Проверьте фильтры и период.' : 'Маловато. Проверьте фильтры, период и пользователей без заказов.'; } }
      else { ok = v.toLowerCase().replace(/\s/g, '').includes(String(e2).toLowerCase()); if (!ok) msg = 'Не то. Посмотрите на результат запроса ещё раз.'; }
      if (ok) { s.done[i] = 1; fb[i] = ''; } else fb[i] = `<b class="no">Пока нет.</b> ${esc(msg)}${s.tries[i] >= 2 ? ' Можно открыть решение.' : ''}`;
      save(); rer();
    }
    else if (a === 'reveal') { s.done[i] = 2; fb[i] = ''; const ed = el.querySelector(`[data-ed="${i}"]`); if (ed) s.drafts[i] = c.stages[i].sol; save(); rer(); doRun(i); }
    else if (a === 'fin') { s.done[i] = 1; save(); rer(); }
    else if (a === 'ai-run') {
      const p = PMR.run('lab:' + c.id, memoArgs()), box = () => el.querySelector('[data-aiw]');
      if (box()) box().innerHTML = memoAI();
      p.then(res => { if (res) { s.ai = res; save(); } if (el.isConnected) { const bx = box(); if (bx) bx.innerHTML = memoAI(); } });
    }
    else if (a === 'ai-copy') PMR.copy('lab:' + c.id, memoArgs());
  });
  el.addEventListener('keydown', e => { const t = e.target; if (t.dataset && t.dataset.ed != null && (e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); doRun(+t.dataset.ed); } });
  el.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.ed != null) { s.drafts[t.dataset.ed] = t.value; clearTimeout(view.tm); view.tm = setTimeout(save, 500); }
    else if (t.dataset.memo != null) { s.memo = t.value; clearTimeout(view.tm); view.tm = setTimeout(save, 500);
      const fin = el.querySelector('[data-l="fin"]'); if (fin) fin.disabled = s.memo.trim().length <= 40;
      const ab = el.querySelector('[data-aiw] button'); if (ab) ab.disabled = s.memo.trim().length <= 40; }
  });
  render();
};

W.lab = (el, key) => {
  const id = key.startsWith('lab-') ? key.slice(4) : null, c = id && CASES.find(x => x.id === id);
  if (c) view(el, c); else list(el);
};
W.labStats = () => ({done: CASES.filter(c => progress(c) === c.stages.length).length, total: CASES.length});
})();
