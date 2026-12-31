/* 12-week program (#plan) and the open part of the final exam (widget on #exam).
   Plan state: S.plan = {start}. Week items link to lessons, big cases, AI mentor, tasks, capstone steps and field tasks;
   their status comes from the rest of the progress. Open exam: S.exo[id] = {a, ai, r}, graded by Claude through PMR. */
(() => {
const {esc} = WH;
const DAY = 864e5;
const WEEKS = [
  {t: 'Роль PM и продукт', goal: 'Понимать, за что отвечает PM, и уметь описать продукт и его PMF.', can: 'Объяснить, чем PM отличается от менеджера проекта, и оценить PMF продукта по удержанию и опросу Эллиса.',
    it: [['m', 'role'], ['t', 'role-3'], ['f', 'role'], ['p', 'p1']]},
  {t: 'Стратегия и приоритеты', goal: 'Отличать стратегию от списка целей и приоритизировать по допущениям.', can: 'Написать ядро стратегии на одной странице, OKR на квартал и таблицу RICE с источниками уверенности.',
    it: [['m', 'strategy'], ['t', 'str-1'], ['t', 'str-3'], ['f', 'strategy']]},
  {t: 'Исследования', goal: 'Проводить интервью о прошлом опыте и превращать их в инсайты.', can: 'Провести 3 интервью без наводящих вопросов, сформулировать работу клиента и карточку инсайта.',
    it: [['m', 'discovery'], ['t', 'dis-1'], ['t', 'dis-2'], ['f', 'discovery'], ['p', 'p2'], ['p', 'p3']]},
  {t: 'UX и работа с дизайном', goal: 'Видеть проблемы удобства и ставить задачу дизайнеру через проблему.', can: 'Провести юзабилити-тест на 5 человек и написать бриф для дизайнера.',
    it: [['m', 'ux'], ['f', 'ux'], ['mt', 'iv-sense']]},
  {t: 'Метрики и диагностика', goal: 'Строить дерево метрик и разбираться, почему метрика изменилась.', can: 'Выбрать North Star с контрметриками и провести диагностику падения по разрезам.',
    it: [['m', 'analytics'], ['t', 'an-1'], ['lab', 'drop'], ['p', 'p4'], ['f', 'analytics']]},
  {t: 'SQL и инструменты', goal: 'Самостоятельно отвечать на простые вопросы данными.', can: 'Написать запрос с JOIN и CTE для воронки и retention и проверить результат на здравый смысл.',
    it: [['m', 'tools'], ['lab', 'act'], ['f', 'tools']]},
  {t: 'Статистика и эксперименты', goal: 'Планировать A/B-тесты и честно читать их результаты.', can: 'Рассчитать размер выборки, интерпретировать интервал и p-value и не попасться на подглядывание.',
    it: [['m', 'stats'], ['t', 'an-3'], ['t', 'an-4'], ['lab', 'sub'], ['p', 'p7'], ['f', 'stats']]},
  {t: 'Делать продукт', goal: 'Доводить фичу от требований до безопасного релиза.', can: 'Написать PRD, оценить риски и зависимости, спланировать раскатку и разговаривать с разработкой о техдолге.',
    it: [['m', 'delivery'], ['m', 'tech'], ['t', 'del-2'], ['p', 'p6'], ['mt', 'prd'], ['mt', 'rp-dev']]},
  {t: 'Люди и коммуникация', goal: 'Договариваться со стейкхолдерами и говорить «нет» без потери доверия.', can: 'Написать письмо с решением в первой строке и провести трудный разговор с CEO, продажами или дизайнером.',
    it: [['m', 'soft'], ['t', 'sf-2'], ['t', 'sf-4'], ['mt', 'rp-ceo'], ['mt', 'rp-sales'], ['mt', 'rp-design'], ['f', 'soft']]},
  {t: 'Рост', goal: 'Видеть рычаги роста: активацию, удержание, петли и маркетплейсы.', can: 'Найти aha-момент в данных, посчитать петлю роста и диагностировать ликвидность маркетплейса.',
    it: [['m', 'growth'], ['t', 'gr-2'], ['t', 'gr-4'], ['lab', 'ret'], ['lab', 'mkt'], ['p', 'p5'], ['f', 'growth']]},
  {t: 'Выход на рынок и деньги', goal: 'Позиционировать продукт, выбирать модель монетизации и цену.', can: 'Сформулировать позиционирование, план запуска и решение о цене по выручке на посетителя.',
    it: [['m', 'gtm'], ['lab', 'price'], ['lab', 'prio'], ['mt', 'iv-strat'], ['p', 'p8'], ['f', 'gtm']]},
  {t: 'Итог и экзамен', goal: 'Собрать портфолио-кейс и подтвердить уровень.', can: 'Показать итоговый проект на собеседовании и пройти обе части экзамена.',
    it: [['p', 'p10'], ['mt', 'iv-metric'], ['mt', 'iv-est'], ['ex', 'test'], ['ex', 'open']]}
];

const S = () => PM.S();
const mod = id => D.modules.find(m => m.id === id);
const fieldMin = t => { const n = parseFloat(String(t).replace(',', '.')) || 60; return /час/.test(t) ? n * 60 : n; };
/* every item: {label, sub, href, min, done (0..1)} */
const item = ([k, id]) => {
  const s = S();
  if (k === 'm') { const m = mod(id); if (!m) return null; const n = m.lessons.filter(l => s.done[l.id]).length; return {kind: 'Уроки', label: m.title, sub: `${m.lessons.length} уроков`, href: '#m-' + id, min: m.lessons.reduce((a, l) => a + (l.min || 10), 0), done: n / m.lessons.length, prog: `${n} из ${m.lessons.length}`}; }
  if (k === 't') { const l = D.modules.flatMap(m => m.lessons).find(x => x.id === id), st = (s.tasks || {})[id] || {}; if (!l) return null; return {kind: 'Задание', label: l.title, href: '#l-' + id, min: 25, done: (st.a || '').trim().length > 20 ? 1 : 0, prog: st.ai ? 'есть разбор' : ''}; }
  if (k === 'lab') { const c = (D.lab || []).find(x => x.id === id); if (!c) return null; const n = Object.keys(((s.lab || {})[id] || {}).done || {}).length; return {kind: 'Большой кейс', label: c.t, href: '#lab-' + id, min: 90, done: n / c.stages.length, prog: n ? `${n} из ${c.stages.length} этапов` : ''}; }
  if (k === 'mt') { const c = (D.mentor || []).find(x => x.id === id); if (!c) return null; const st = (s.mentor || {})[id] || {}; return {kind: 'AI-ментор', label: c.t, href: '#mentor-' + id, min: 20, done: st.done ? 1 : (st.turns || []).length ? .5 : 0}; }
  if (k === 'p') { const r = W.projectStep && W.projectStep(id); if (!r) return null; return {kind: 'Итоговый проект', label: r[2], href: '#project', min: 45, done: r[0] / r[1], prog: r[0] ? `критериев ${r[0]} из ${r[1]}` : ''}; }
  if (k === 'f') { const f = (D.field || {})[id]; if (!f) return null; return {kind: 'Задание в поле', label: f.t, href: '#m-' + id, min: fieldMin(f.time), done: ((s.field || {})[id] || {}).d ? 1 : 0}; }
  if (k === 'ex' && id === 'test') return {kind: 'Экзамен', label: 'Тестовая часть: 30 вопросов', href: '#exam', min: 30, done: s.exam && s.exam.best >= 80 ? 1 : s.exam && s.exam.best ? .5 : 0, prog: s.exam && s.exam.best ? `лучший ${s.exam.best}%` : ''};
  if (k === 'ex' && id === 'open') { const sc = openScore(); return {kind: 'Экзамен', label: 'Открытая часть: 6 ситуаций, проверяет Claude', href: '#exam-open', min: 90, done: sc && sc.pct >= 70 ? 1 : sc ? sc.n / OPEN.length * .9 : 0, prog: sc ? `${sc.pct}% по ${sc.n} из ${OPEN.length}` : ''}; }
  return null;
};
const weekInfo = w => { const its = w.it.map(item).filter(Boolean); const min = its.reduce((a, x) => a + x.min, 0); const done = its.reduce((a, x) => a + x.min * Math.min(1, x.done), 0); return {its, min, pct: min ? Math.round(done / min * 100) : 0}; };
const hrs = m => { const h = m / 60; return h < 1 ? Math.round(m) + ' мин' : (Math.round(h * 2) / 2).toString().replace('.', ',') + ' ч'; };
const curWeek = () => { const p = S().plan; if (!p || !p.start) return 0; return Math.min(12, Math.max(1, Math.floor((Date.now() - p.start) / (7 * DAY)) + 1)); };
const fmt = t => new Date(t).toLocaleDateString('ru-RU', {day: 'numeric', month: 'long'});

W.plan = el => {
  const render = () => {
    const s = S(), cw = curWeek(), infos = WEEKS.map(weekInfo), total = infos.reduce((a, x) => a + x.min, 0);
    const doneW = infos.filter(x => x.pct >= 90).length, behind = cw ? infos.slice(0, cw - 1).filter(x => x.pct < 70).length : 0;
    el.innerHTML = `<h1>Программа на 12 недель</h1>
<p class="muted" style="max-width:780px">Основной путь курса по неделям: уроки, задания с разбором от Claude, большие кейсы на данных, тренировки с AI-ментором, шаги итогового проекта и задания в поле с живыми людьми. В сумме около ${Math.round(total / 60)} часов, в среднем ${hrs(total / 12)} в неделю. Отметки ставятся сами, по вашему прогрессу в приложении.</p>
<div class="stats"><div class="stat"><b>${doneW} из 12</b><span>недель закрыто</span></div><div class="stat"><b>${cw ? cw : '—'}</b><span>${cw ? 'текущая неделя' : 'старт не выбран'}</span></div><div class="stat"><b>${Math.round(infos.reduce((a, x) => a + x.min * x.pct / 100, 0) / 60)} ч</b><span>из ${Math.round(total / 60)} ч пройдено</span></div></div>
${cw ? `<p class="note">Старт ${fmt(s.plan.start)}, финиш ${fmt(s.plan.start + 84 * DAY)}. ${behind ? `Недель с отставанием: ${behind}. Не страшно: сдвиньте старт или возьмите на этой неделе одну из них.` : 'Идёте по графику.'} <button class="btn sm ghost" data-p="restart">Сдвинуть старт на сегодня</button></p>` : `<div class="wg" style="max-width:760px"><p style="margin:0 0 10px">Выберите день старта, и программа будет показывать текущую неделю и отставание. Можно начать и без этого.</p><button class="btn acc" data-p="start">Начать сегодня</button></div>`}
<div class="plan">${WEEKS.map((w, i) => { const f = infos[i], on = cw === i + 1; return `<details class="pweek ${on ? 'on' : ''} ${f.pct >= 90 ? 'ok' : ''}" ${on || (!cw && i === 0) ? 'open' : ''}><summary><span class="pn">${i + 1}</span><span class="pt"><b>${esc(w.t)}</b><span class="muted">${esc(w.goal)}</span></span><span class="pp"><span class="pbar"><i style="width:${f.pct}%"></i></span><span class="muted">${f.pct}% · ${hrs(f.min)}</span></span></summary>
<div class="pitems">${f.its.map(x => `<a class="pitem" href="${x.href}"><span class="dot ${x.done >= 1 ? 'done' : x.done > 0 ? 'half' : ''}"></span><span><span class="muted" style="font-size:13px">${esc(x.kind)} · ${hrs(x.min)}${x.prog ? ' · ' + esc(x.prog) : ''}</span><br><b>${esc(x.label)}</b></span></a>`).join('')}</div>
<p class="pcan"><b>Контрольная точка.</b> К концу недели вы можете ${esc(w.can[0].toLowerCase() + w.can.slice(1))}</p></details>`; }).join('')}</div>
<p class="note" style="max-width:780px">Трек AI PM, углубления и подготовка к собеседованиям в программу не входят: берите их после основы или параллельно, если работаете с AI-продуктами.</p>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const s = S(); s.plan = Object.assign({}, s.plan, {start: new Date(new Date().toDateString()).getTime()}); PM.save(); render(); });
  render();
};

/* ---------- open part of the exam ---------- */
const OPEN = [
  {id: 'o1', t: 'Диагностика', q: 'Вы PM сервиса доставки продуктов. Конверсия из регистрации в первый заказ за неделю упала с 12% до 9%. Релизов приложения не было, маркетинг запустил новую рекламу. Опишите, как будете разбираться и что сделаете в первые два дня.',
    r: ['Сначала проверяет корректность данных и трекинга', 'Разбивает падение по разрезам: источник трафика, платформа, город, новые когорты', 'Ставит гипотезы в порядке вероятности и стоимости проверки, учитывает смену микса трафика', 'Оценивает масштаб ущерба и предлагает конкретные действия и коммуникацию'],
    ex: 'Сначала сверю события регистрации и заказа с серверными логами. Затем разобью конверсию по источникам: если новая реклама привела много нецелевых людей, внутри старых каналов конверсия не изменится, это эффект микса. Проверю платформы и города. Посчитаю потерю: около 3 п.п. от N регистраций в день. Если дело в рекламе, договорюсь с маркетингом о смене таргетинга и отдельной метрике качества трафика.'},
  {id: 'o2', t: 'Приоритизация', q: 'Цель квартала: повторные заказы новичков с 18% до 22%. У команды ресурс на одну крупную инициативу. Варианты: программа лояльности (3 месяца разработки), кнопка «Повторить заказ» на главной (3 недели), персональные рекомендации на ML (4 месяца). Что выберете и как обоснуете?',
    r: ['Связывает выбор с целью квартала и сроками', 'Оценивает охват, влияние, уверенность и усилия явно', 'Предлагает дешёвую проверку до больших вложений', 'Явно говорит, от чего отказывается и почему'],
    ex: 'Беру кнопку повтора: она успевает повлиять на метрику в этом квартале, а по интервью 41% новичков не находят повтор. RICE у неё выше всех из-за низких усилий и подтверждённой уверенности. Лояльность и ML откладываю: они не успеют дать эффект до конца квартала, а уверенность в их влиянии низкая. Параллельно проверю спрос на лояльность лендингом.'},
  {id: 'o3', t: 'Эксперимент', q: 'Вы хотите проверить новую страницу тарифов, где годовой план показан первым. Опишите дизайн A/B-теста и правило принятия решения.',
    r: ['Формулирует гипотезу с ожидаемым эффектом и причиной', 'Выбирает основную метрику и контрметрики', 'Учитывает размер выборки, MDE и длительность в полных неделях', 'Задаёт правило решения заранее и не подглядывает'],
    ex: 'Гипотеза: годовой план первым увеличит долю годовых подписок, потому что экономия заметнее. Основная метрика: выручка на посетителя страницы за 30 дней. Контрметрики: конверсия в любую подписку, возвраты. MDE 5%, считаю выборку, тест 2–3 полные недели, рандомизация по пользователю. Катим, если выручка выросла значимо и конверсия не упала больше чем на 1 п.п.'},
  {id: 'o4', t: 'Исследование', q: 'Малый бизнес не продлевает подписку на ваш сервис после первого года: продлевают 45%. Спланируйте исследование, которое объяснит причины.',
    r: ['Определяет, кого и сколько опрашивать, включая ушедших', 'Задаёт вопросы о прошлом поведении, а не о гипотетическом', 'Сочетает качественное и количественное: интервью и данные или опрос', 'Описывает, как синтезировать и какие решения зависят от результата'],
    ex: 'Поговорю с 8 ушедшими и 5 продлившими клиентами похожего размера. Вопросы о прошлом: когда последний раз пользовались, что делали вместо сервиса, как принимали решение не продлевать. Параллельно сравню использование в последние 3 месяца у ушедших и продлевающих. Синтез в карточки инсайтов с числом подтверждений. От результата зависит, чиним ли мы ценность, онбординг или цену.'},
  {id: 'o5', t: 'Стейкхолдер', q: 'CEO пишет: «Конкурент запустил AI-ассистента, нам нужен такой же к концу месяца». У команды квартальная цель по онбордингу, где теряется треть новых клиентов. Напишите ответ CEO.',
    r: ['Признаёт тревогу CEO и выясняет её причину', 'Показывает цену решения: что отложится и как это скажется на цели', 'Предлагает альтернативу или быструю проверку', 'Письмо структурное: вывод в начале, конкретный следующий шаг'],
    ex: 'Предлагаю не строить ассистента к концу месяца, а за 2 недели проверить спрос, и вот почему. Понимаю риск: клиенты могут уйти к конкуренту. Но полноценный ассистент займёт команду на 2 месяца, и онбординг, где мы теряем треть новичков, сдвинется на квартал. Предлагаю: продажи узнают у 10 клиентов, нужен ли им ассистент, а мы сделаем простой прототип на одном сценарии. Давайте обсудим результаты 15-го.'},
  {id: 'o6', t: 'Цена', q: 'Подписка стоит 590 ₽ в месяц. Отдел продаж предлагает снизить цену до 390 ₽, чтобы ускорить рост. Как вы примете решение?',
    r: ['Считает экономику: выручку на посетителя, а не только конверсию', 'Учитывает сегменты и удержание, а не только привлечение', 'Предлагает проверить экспериментом с правильной метрикой', 'Называет риски: обесценивание, реакция текущих клиентов, контрметрики'],
    ex: 'Снижение на 34% окупится, только если конверсия вырастет больше чем в 1,5 раза при том же удержании. Посчитаю выручку на посетителя пейволла, а не число подписок. Проверю тест на новых посетителях на 4 недели с метрикой выручки на посетителя и удержанием второго месяца. Текущих клиентов не трогаю, иначе они сами перейдут на дешёвую цену. Альтернатива: дешёвый годовой план без снижения месячной цены.'}
];
const openScore = () => { const x = S().exo || {}; const g = OPEN.filter(q => x[q.id] && x[q.id].ai); if (!g.length) return null; const ok = g.reduce((a, q) => a + x[q.id].ai.criteria.filter(c => c.ok).length, 0), tot = g.reduce((a, q) => a + q.r.length, 0); return {n: g.length, pct: Math.round(ok / tot * 100)}; };
W.openScore = openScore;
const args = q => ({task: `Итоговый экзамен курса Product Manager, открытый вопрос «${q.t}». ${q.q}`, rubric: q.r, example: q.ex, answer: ((S().exo || {})[q.id] || {}).a || ''});

W.examopen = el => {
  const st = id => { const s = S(); s.exo = s.exo || {}; return s.exo[id] = Object.assign({a: ''}, s.exo[id]); };
  const box = q => { const x = st(q.id), has = x.a.trim().length > 40; return PMR.controls('exo:' + q.id, has, x.ai, a => `data-o="${a}" data-id="${q.id}"`) + PMR.view(x.ai, q.r); };
  const render = () => {
    const sc = openScore();
    el.innerHTML = `<h2 style="margin-top:44px">Открытая часть экзамена</h2>
<p class="muted" style="max-width:780px">Шесть рабочих ситуаций без вариантов ответа. Напишите, что сделаете, как на работе: 8–15 предложений. Claude оценит каждый ответ по 4 критериям. Часть сдана, если выполнено 70% критериев по всем шести ответам. Ориентир по времени 90 минут, можно в несколько подходов: ответы сохраняются.</p>
${sc ? `<div class="stats"><div class="stat"><b>${sc.pct}%</b><span>критериев выполнено</span></div><div class="stat"><b>${sc.n} из ${OPEN.length}</b><span>ответов проверено</span></div><div class="stat"><b>${sc.n === OPEN.length && sc.pct >= 70 ? 'Сдано ✓' : 'Пока нет'}</b><span>порог 70% по всем шести</span></div></div>` : ''}
${PMR.state() === 'none' ? '<div class="tip">Проверка от Claude работает в версии приложения внутри Claude. Здесь можно скопировать запрос с критериями для любого AI-чата или проверить себя по критериям.</div>' : ''}
${OPEN.map((q, i) => { const x = st(q.id); return `<div class="task" id="exo-${q.id}"><span class="muted" style="font-size:14px">Ситуация ${i + 1} из ${OPEN.length} · ${esc(q.t)}</span><h3 style="margin:4px 0 8px">${esc(q.q)}</h3>
<textarea class="ta" rows="7" data-oa="${q.id}" placeholder="Ваш ответ">${esc(x.a)}</textarea>
<div data-ow="${q.id}">${box(q)}</div>
<details style="margin-top:8px"><summary>Критерии${x.ai ? ' и пример сильного ответа' : ''}</summary><ul>${q.r.map(r => `<li>${esc(r)}</li>`).join('')}</ul>${x.ai ? `<p><b>Пример:</b> ${esc(q.ex)}</p>` : '<p class="note">Пример сильного ответа откроется после разбора.</p>'}</details></div>`; }).join('')}`;
  };
  const refresh = id => { const q = OPEN.find(x => x.id === id), w = el.querySelector(`[data-ow="${id}"]`); if (w) w.innerHTML = box(q); };
  let tm;
  el.addEventListener('input', e => { const id = e.target.dataset.oa; if (!id) return; const x = st(id), had = x.a.trim().length > 40; x.a = e.target.value; clearTimeout(tm); tm = setTimeout(() => PM.save(), 500); if (had !== x.a.trim().length > 40) refresh(id); });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-o]'); if (!b) return; const q = OPEN.find(x => x.id === b.dataset.id);
    if (b.dataset.o === 'copy') return PMR.copy('exo:' + q.id, args(q));
    const p = PMR.run('exo:' + q.id, args(q)); refresh(q.id);
    p.then(res => { if (res) { st(q.id).ai = res; PM.save(); render(); } else refresh(q.id); });
  });
  render();
  if (location.hash === '#exam-open') setTimeout(() => el.scrollIntoView({block: 'start'}), 50);
};
D.plan = WEEKS;
D.examOpen = OPEN;
})();
