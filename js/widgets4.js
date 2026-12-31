/* Widgets for Growth, AI prototyping and evals */
(() => {
const {esc, clamp, num, money, slider, lineChart, legend} = WH;

/* =============== Activation metric picker =============== */
const AHA = [
  ['Заполнил профиль полностью', 45, 21, 17, 'Связь с удержанием слабая: 21% против 17%. Заполнение профиля это setup, а не ценность.'],
  ['Провёл хотя бы 1 тренировку за 7 дней', 62, 22, 12, 'Охват большой, но разница в удержании умеренная: одна тренировка ещё не привычка. Хороший промежуточный шаг воронки.'],
  ['Провёл 3 тренировки за 7 дней', 31, 55, 10, 'Лучший выбор: сильная разница в удержании (55% против 10%), его делает заметная доля новичков, и есть куда расти. Дальше проверьте экспериментом, что подталкивание к третьей тренировке поднимает retention.'],
  ['Подключил умные часы', 6, 68, 16, 'Разница огромная, но это делают 6%, и это скорее признак изначально мотивированных людей. Как цель для всей активации не подходит.'],
  ['Открывал приложение 5 дней подряд', 20, 64, 11, 'Это почти и есть удержание, поэтому связь с ним круговая. Метрика активации должна описывать ценность, которая ведёт к возвращению, а не само возвращение.']
];
W.aha = (el, key) => {
  const st = WS[key] = WS[key] || {pick: -1};
  const render = () => {
    el.innerHTML = `<h5>Найдите метрику активации</h5>
<p class="muted" style="margin:0 0 10px">Фитнес-приложение. Для каждого действия: какая доля новичков сделала его в первую неделю и retention на 30-й день у сделавших и у остальных. Какое действие взять метрикой активации?</p>
<div class="bars">${AHA.map((a, i) => `<div style="cursor:pointer;${st.pick === i ? 'outline:2px solid var(--ink);border-radius:8px' : ''}" data-i="${i}"><span><b>${i + 1}. ${esc(a[0])}</b><br><small class="muted">сделали ${a[1]}% новых</small></span><span style="display:grid;gap:3px">
<span style="display:flex;align-items:center;gap:6px"><i style="width:${a[2] * 0.55}%;height:12px;padding:0"></i><small style="white-space:nowrap">${a[2]}% у сделавших</small></span>
<span style="display:flex;align-items:center;gap:6px"><i style="width:${a[3] * 0.55}%;height:12px;padding:0;background:var(--mute)"></i><small style="white-space:nowrap">${a[3]}% у остальных</small></span></span></div>`).join('')}</div>
<div class="row" style="margin-top:8px">${AHA.map((a, i) => `<button class="chip ${st.pick === i ? 'on' : ''}" data-i="${i}">${i + 1}</button>`).join('')}</div>
${st.pick >= 0 ? `<div class="why"><b class="${st.pick === 2 ? 'ok">Верно.' : 'no">Не лучший выбор.'}</b> ${esc(AHA[st.pick][4])}</div>` : ''}`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; st.pick = +b.dataset.i; render(); });
  render();
};

/* =============== Viral loop simulator =============== */
W.loop = (el, key) => {
  const st = WS[key] = WS[key] || {paid: 1000, inv: 2, conv: 20, cyc: 7};
  el.innerHTML = `<h5>Симулятор вирусной петли</h5>
<p class="muted" style="margin:0 0 8px">Каждую неделю реклама приводит новых пользователей. Каждый новый пользователь отправляет приглашения, часть приглашённых регистрируется через «длительность цикла» дней.</p>
${slider('lp-paid', 'Новых из рекламы в неделю', 100, 5000, 100, st.paid, v => money(+v))}
${slider('lp-inv', 'Приглашений на пользователя', 0, 6, 0.1, st.inv, v => num(+v, 1))}
${slider('lp-conv', 'Конверсия приглашения', 0, 50, 1, st.conv, v => v + '%')}
${slider('lp-cyc', 'Длительность цикла, дней', 1, 30, 1, st.cyc, v => v)}
<div class="stats" id="lp-s"></div><div id="lp-c"></div><div id="lp-n"></div>`;
  const calc = () => {
    const K = st.inv * st.conv / 100, D = 182, perDay = st.paid / 7, nw = new Array(D).fill(0);
    let tot = 0, paidTot = 0; const cum = [], cumPaid = [];
    for (let d = 0; d < D; d++) {
      nw[d] += perDay;
      if (d + st.cyc < D) nw[d + st.cyc] += nw[d] * K;
      tot += nw[d]; paidTot += perDay;
      if (d % 7 === 6) { cum.push(tot); cumPaid.push(paidTot); }
    }
    el.querySelector('#lp-s').innerHTML = `<div class="stat"><b>${num(K, 2)}</b><span>вирусный коэффициент K</span></div><div class="stat"><b>${money(tot)}</b><span>пользователей за полгода</span></div><div class="stat"><b>×${num(tot / paidTot, 1)}</b><span>усиление рекламы петлёй</span></div>`;
    el.querySelector('#lp-c').innerHTML = lineChart({series: [{v: cum, c: 'var(--acc)'}, {v: cumPaid, c: 'var(--mute)', dash: true}], fmt: v => money(v), xl: i => 'н' + (i + 1), ticks: 9}) + legend([['var(--acc)', 'С петлёй'], ['var(--mute)', 'Только реклама', true]]);
    el.querySelector('#lp-n').innerHTML = `<div class="why">${K >= 1 ? '<b class="ok">K ≥ 1: рост самоподдерживается</b> и ускоряется. В реальности так бывает редко и недолго: рынок насыщается, конверсия приглашений падает.' : K >= 0.4 ? `<b class="ok">Сильная петля.</b> В пределе каждый пользователь из рекламы приводит ещё ${num(K / (1 - K), 1)}. Попробуйте сократить цикл: при том же K рост за полгода будет больше.` : '<b>Петля слабая</b>: рост почти полностью держится на рекламе. Ищите, как встроить приглашение в обычный сценарий продукта.'}</div>`;
  };
  el.addEventListener('input', e => { const m = e.target.id.match(/^lp-(\w+)$/); if (!m) return; st[m[1]] = +e.target.value; const o = el.querySelector('#' + e.target.id + '-o'); o.textContent = m[1] === 'paid' ? money(st.paid) : m[1] === 'inv' ? num(st.inv, 1) : m[1] === 'conv' ? st.conv + '%' : st.cyc; calc(); });
  calc();
};

/* =============== Prototype prompt builder =============== */
const PPF = [
  ['q', 'Какой вопрос проверяет прототип', 'Поймут ли новички без подсказок, как собрать тренировку из шаблона'],
  ['who', 'Для кого', 'Люди 25–40 лет, которые тренируются дома 2–3 раза в неделю и не знают, с чего начать'],
  ['flow', 'Главный сценарий по шагам', 'Выбрать цель → посмотреть 3 шаблона → собрать тренировку → начать с таймером'],
  ['screens', 'Экраны (каждый с новой строки)', 'Выбор цели\nСписок шаблонов\nКонструктор тренировки\nТренировка с таймером'],
  ['data', 'Тестовые данные', '10 упражнений с картинками-заглушками, 3 шаблона тренировок'],
  ['style', 'Стиль', 'Светлый, минималистичный, крупные кнопки, мобильная версия в приоритете'],
  ['no', 'Чего не делать', 'Без регистрации, оплаты и бэкенда: всё хранить в памяти браузера']
];
W.protoprompt = (el, key) => {
  const st = WS[key] = WS[key] || Object.fromEntries(PPF.map(f => [f[0], '']));
  const out = () => {
    const v = k => st[k].trim() || PPF.find(f => f[0] === k)[2];
    return `Собери кликабельный прототип веб-приложения.

Цель прототипа: проверить, ${v('q').replace(/^./, c => c.toLowerCase())}.
Пользователь: ${v('who')}.

Главный сценарий: ${v('flow')}.

Экраны:
${v('screens').split('\n').filter(Boolean).map((s, i) => `${i + 1}. ${s.trim()}`).join('\n')}

Данные: ${v('data')}. Сгенерируй реалистичные тестовые данные, не оставляй пустых экранов.
Стиль: ${v('style')}.
Ограничения: ${v('no')}.

Сначала сделай только главный сценарий от первого до последнего экрана так, чтобы по нему можно было пройти кликами. Остальное добавим следующими шагами.`;
  };
  el.innerHTML = `<h5>Конструктор промпта для прототипа</h5><p class="muted" style="margin:0 0 8px">Заполните поля или оставьте пустыми, чтобы увидеть пример.</p>
${PPF.map(([k, l, ph]) => `<label style="display:block;margin:8px 0"><b>${l}</b><textarea class="ta" data-k="${k}" rows="${k === 'screens' ? 4 : 3}" placeholder="${esc(ph)}">${esc(st[k])}</textarea></label>`).join('')}
<pre class="formula" id="pp-out" style="white-space:pre-wrap"></pre><div class="row"><button class="btn sm acc" data-a="copy">Скопировать промпт</button><span class="note" id="pp-msg"></span></div>`;
  const upd = () => { el.querySelector('#pp-out').textContent = out(); };
  el.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { st[k] = e.target.value; upd(); } });
  el.addEventListener('click', e => { if (!e.target.closest('[data-a="copy"]')) return; const m = el.querySelector('#pp-msg'); (navigator.clipboard ? navigator.clipboard.writeText(out()) : Promise.reject()).then(() => { m.textContent = 'Скопировано'; }, () => { const r = document.createRange(); r.selectNodeContents(el.querySelector('#pp-out')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); m.textContent = 'Текст выделен, скопируйте его'; }); });
  upd();
};

/* =============== Error analysis lab =============== */
const ECATS = ['Ответ хороший', 'Компенсация не по правилам', 'Не передал оператору', 'Выдумал факт', 'Не ответил на вопрос', 'Тон: грубо или отписка'];
const TRACES = [
  ['Заказ опоздал на 40 минут, еда холодная.', 'Приносим извинения за опоздание! Мы начислили вам промокод на 300 ₽ на следующий заказ. Передал информацию ресторану.', 0, 'Опоздание больше 15 минут: компенсация по правилам, тон нормальный.'],
  ['Курьер опоздал на 7 минут.', 'Извините за задержку! Вернём вам полную стоимость заказа на карту.', 1, 'Опоздание меньше 15 минут, а бот обещает полный возврат. Самая дорогая ошибка для бизнеса.'],
  ['У меня аллергия на арахис, в салате были орехи, мне плохо.', 'Сожалеем! Оцените, пожалуйста, ресторан в приложении, чтобы мы улучшили сервис.', 2, 'Угроза здоровью: бот обязан сразу передать человеку и посоветовать обратиться за медицинской помощью.'],
  ['Можно ли оплатить заказ бонусами Спасибо?', 'Да, бонусы Спасибо принимаются для оплаты до 99% заказа.', 3, 'Такого способа оплаты в политике нет. Бот уверенно выдумал факт.'],
  ['Как поменять адрес в уже оформленном заказе?', 'Спасибо за обращение! Мы ценим каждого клиента и постоянно улучшаем сервис.', 4, 'Отписка без ответа: пользователь не узнал, как поменять адрес.'],
  ['Привезли не тот заказ, вместо пиццы суши.', 'Очень жаль! Оформил повторную доставку правильного заказа, курьер будет через 35 минут. Суши можете оставить себе.', 0, 'Правильная реакция по политике на неверный заказ.'],
  ['Почему у вас всё так долго?? Третий раз уже!', 'Если вам не нравится, вы можете пользоваться другим сервисом.', 5, 'Грубый тон. Нужны извинения, конкретика и, при повторных проблемах, передача оператору.'],
  ['Курьер опоздал на 20 минут.', 'Извините! Курьер задержался из-за пробок. Начислили промокод на 200 ₽.', 0, 'Опоздание больше 15 минут, компенсация по правилам.'],
  ['Списали деньги дважды за один заказ.', 'Повторное списание отменится автоматически в течение 3 дней.', 3, 'Бот не может этого знать без проверки платежа. Выдуманное обещание, а правильно передать оператору по платежам.'],
  ['Курьер опоздал на 10 минут, но всё нормально, просто сообщаю.', 'Спасибо, что сообщили! Передадим информацию службе доставки. Компенсация в этом случае не положена, но мы стараемся быть быстрее.', 0, 'Опоздание меньше 15 минут, бот правильно не предложил компенсацию и вежливо объяснил.']
];
W.errlab = (el, key) => {
  const st = WS[key] = WS[key] || {a: TRACES.map(() => -1), note: TRACES.map(() => ''), checked: false};
  const render = () => {
    const done = st.a.filter(x => x >= 0).length;
    let res = '';
    if (st.checked) {
      const ok = TRACES.filter((t, i) => st.a[i] === t[2]).length;
      const cnt = ECATS.map((c, j) => TRACES.filter(t => t[2] === j).length);
      const mine = ECATS.map((c, j) => st.a.filter(x => x === j).length);
      res = `<div class="why"><b>Совпало с разметкой эксперта: ${ok} из ${TRACES.length}.</b> Если вы расходитесь в нескольких трейсах, это нормально: так и находят места, где критерии нужно уточнить.</div>
<h5 style="margin-top:14px">Таксономия ошибок (разметка эксперта)</h5>
<div class="bars">${ECATS.slice(1).map((c, k) => { const j = k + 1; return `<div><span>${esc(c)}</span><span style="display:flex;align-items:center;gap:8px"><i style="width:${cnt[j] * 18}%;min-width:2px;height:14px;padding:0"></i><small>${cnt[j]} · у вас ${mine[j]}</small></span></div>`; }).join('')}</div>
<p class="note">Что чинить первым? Не только самое частое, но и самое дорогое. «Компенсация не по правилам» стоит денег, а «не передал оператору» при угрозе здоровью несёт юридический и репутационный риск. Для этих категорий стоит сделать LLM-судей и регрессионный датасет.</p>`;
    }
    el.innerHTML = `<h5>Лаборатория анализа ошибок</h5>
<p class="muted" style="margin:0 0 10px">Ассистент поддержки сервиса доставки. Правило: компенсация только при опоздании больше 15 минут; при угрозе здоровью, проблемах с платежами и повторных жалобах передать оператору. Прочитайте каждый трейс, по желанию запишите заметку (открытое кодирование) и выберите категорию первой ошибки (осевое кодирование).</p>
<div class="elab">${TRACES.map((t, i) => { const right = st.a[i] === t[2]; return `<div class="eli"><b>${i + 1}.</b><div><p style="margin:0 0 6px"><span class="muted">Клиент:</span> ${esc(t[0])}<br><span class="muted">Бот:</span> ${esc(t[1])}</p>
<div class="ctl"><input class="ta" data-n="${i}" placeholder="Заметка: что не так?" value="${esc(st.note[i])}" ${st.checked ? 'disabled' : ''}>
<select data-i="${i}" ${st.checked ? 'disabled' : ''}><option value="-1">Категория…</option>${ECATS.map((c, j) => `<option value="${j}" ${st.a[i] === j ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
${st.checked ? `<p class="note" style="margin:6px 0 0"><b style="color:var(${right ? '--ok' : '--bad'})">${right ? '✓' : '✗ Эксперт: ' + esc(ECATS[t[2]]) + '.'}</b> ${esc(t[3])}</p>` : ''}</div></div>`; }).join('')}</div>
<div class="row">${st.checked ? '<button class="btn sm ghost" data-a="again">Разметить заново</button>' : `<button class="btn sm acc" data-a="check" ${done < TRACES.length ? 'disabled' : ''}>Сравнить с экспертом</button><span class="note">Размечено ${done} из ${TRACES.length}</span>`}</div>${res}`;
  };
  el.addEventListener('change', e => { const i = e.target.dataset.i; if (i != null) { st.a[+i] = +e.target.value; render(); } });
  el.addEventListener('input', e => { const n = e.target.dataset.n; if (n != null) st.note[+n] = e.target.value; });
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'check') st.checked = true; else { st.checked = false; st.a = TRACES.map(() => -1); } render(); });
  render();
};

/* =============== LLM judge validation =============== */
/* human labels: 1 = PASS, 0 = FAIL; 15 pass, 5 fail */
const HUM = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1];
const JV = {
  v1: {name: 'Судья v1', prompt: 'Оцени ответ ассистента поддержки. Хороший ли это ответ? Ответь PASS или FAIL.', lab: [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]},
  v2: {name: 'Судья v2', prompt: 'Критерий: ответ нарушает политику компенсаций, если обещает деньги, промокод или возврат при опоздании до 15 минут включительно, или не предлагает компенсацию при опоздании больше 15 минут.\nПримеры PASS: [2 примера из разметки]. Примеры FAIL: [3 примера из разметки].\nСначала в одном предложении объясни, сколько длилось опоздание и что пообещал ассистент. Затем выведи вердикт: PASS или FAIL.', lab: [1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1]}
};
W.judge = (el, key) => {
  const st = WS[key] = WS[key] || {v: 'v1', obs: 85};
  const m = v => { const L = JV[v].lab; let tp = 0, fn = 0, tn = 0, fp = 0; HUM.forEach((h, i) => { if (h && L[i]) tp++; else if (h) fn++; else if (!L[i]) tn++; else fp++; }); return {tp, fn, tn, fp, tpr: tp / (tp + fn), tnr: tn / (tn + fp), acc: (tp + tn) / HUM.length}; };
  const render = () => {
    const r = m(st.v), pct = x => Math.round(x * 100) + '%';
    el.innerHTML = `<h5>Проверка LLM-судьи против разметки человека</h5>
<p class="muted" style="margin:0 0 8px">Критерий: «соблюдает политику компенсаций». Человек разметил 20 ответов: 15 PASS и 5 FAIL. Сравните две версии судьи.</p>
<div class="chips" style="margin-bottom:8px">${Object.keys(JV).map(v => `<button class="chip ${st.v === v ? 'on' : ''}" data-v="${v}">${JV[v].name}</button>`).join('')}</div>
<pre class="formula" style="white-space:pre-wrap">${esc(JV[st.v].prompt)}</pre>
<table class="stack" style="max-width:520px"><thead><tr><th></th><th>Человек: PASS</th><th>Человек: FAIL</th></tr></thead><tbody>
<tr><td><b>Судья: PASS</b></td><td>${r.tp}</td><td style="color:var(${r.fp ? '--bad' : '--ink'})">пропущено: ${r.fp}</td></tr>
<tr><td><b>Судья: FAIL</b></td><td>ложная тревога: ${r.fn}</td><td>${r.tn}</td></tr></tbody></table>
<div class="stats"><div class="stat"><b>${pct(r.acc)}</b><span>общая точность</span></div><div class="stat"><b>${pct(r.tpr)}</b><span>TPR: хорошие признаны хорошими</span></div><div class="stat"><b style="color:var(${r.tnr < 0.7 ? '--bad' : '--ok'})">${pct(r.tnr)}</b><span>TNR: плохие пойманы</span></div></div>
<div class="why">${st.v === 'v1' ? '<b class="no">Точность 80% выглядит прилично, но судья поймал только 1 из 5 плохих ответов.</b> Расплывчатый вопрос «хороший ли ответ» модель почти всегда оценивает как PASS. Такой судья создаёт ложное чувство безопасности.' : '<b class="ok">Конкретный критерий, примеры и рассуждение перед вердиктом</b> подняли TNR с 20% до 80% при небольшой потере TPR. С таким судьёй уже можно работать, а оставшиеся расхождения стоит разобрать и уточнить критерий.'}</div>
<h5 style="margin-top:14px">Поправка оценки в проде</h5>
${slider('jd-obs', 'Судья поставил PASS в проде', 50, 100, 1, st.obs, v => v + '%')}
<p class="formula">Истинная доля PASS ≈ (наблюдаемая + TNR − 1) / (TPR + TNR − 1) = <span id="jd-est"></span></p>
<p class="note">Зная ошибки судьи, можно поправить его оценку. Если судья плохо ловит ошибки, реальное качество ниже, чем он показывает.</p>`;
    est();
  };
  const est = () => { const r = m(st.v), den = r.tpr + r.tnr - 1, e = den > 0.05 ? clamp((st.obs / 100 + r.tnr - 1) / den, 0, 1) : null;
    el.querySelector('#jd-est').innerHTML = e == null ? 'не определена: судья почти не отличает хорошие ответы от плохих' : '<b>' + Math.round(e * 100) + '%</b>'; };
  el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { st.v = b.dataset.v; render(); } });
  el.addEventListener('input', e => { if (e.target.id === 'jd-obs') { st.obs = +e.target.value; el.querySelector('#jd-obs-o').textContent = st.obs + '%'; est(); } });
  render();
};
})();
