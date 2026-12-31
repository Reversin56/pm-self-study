/* AI review of written answers (open tasks and capstone steps).
   Inside Claude the page asks Claude through the `sample` capability; elsewhere (GitHub Pages, Telegram)
   the learner can copy a ready prompt into any AI chat. Results are stored by the caller. */
window.PMR = (() => {
  let sample = null, st = 'wait';
  const subs = [], busy = {}, err = {};
  const ready = () => subs.splice(0).forEach(f => { try { f(); } catch (e) {} });
  (async () => {
    try {
      if (!window.claude || !claude.use) { st = 'none'; return ready(); }
      sample = await claude.use('sample');
      st = sample ? 'ok' : 'none';
    } catch (e) { st = 'none'; }
    ready();
  })();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const prompt = ({task, rubric, answer, example}) => `Ты опытный продуктовый менеджер и строгий, но доброжелательный ментор. Студент проходит самоучитель для Product Manager и прислал письменный ответ на задание. Оцени ответ честно: не хвали слабое, не придирайся к мелочам, пиши по-русски, коротко и конкретно, обращайся на «ты».

ЗАДАНИЕ:
${task}

КРИТЕРИИ (оцени каждый отдельно, по порядку):
${rubric.map((r, i) => `${i + 1}. ${r}`).join('\n')}

ПРИМЕР СИЛЬНОГО ОТВЕТА (ориентир, не единственно верный вариант):
${example || 'нет'}

ОТВЕТ СТУДЕНТА:
${answer}

Верни только JSON такого вида:
{"criteria":[{"ok":true,"note":"одно предложение: что именно выполнено или чего не хватает"}],"strengths":["до 2 пунктов"],"fix":["до 3 самых важных правок, каждая начинается с глагола"],"next":"одно предложение: что сделать, чтобы ответ стал сильным"}
В criteria ровно ${rubric.length} элементов в порядке критериев. ok=true только если критерий выполнен полностью.`;
  const run = async (key, args) => {
    if (st !== 'ok' || busy[key]) return null;
    busy[key] = 1; delete err[key];
    try {
      const r = await sample.json(prompt(args), {modelTier: 'default'});
      if (!r || !Array.isArray(r.criteria)) throw {code: 'invalid_json'};
      return {at: Date.now(), criteria: r.criteria.slice(0, args.rubric.length).map(c => ({ok: !!c.ok, note: String(c.note || '')})), strengths: (r.strengths || []).map(String).slice(0, 3), fix: (r.fix || []).map(String).slice(0, 4), next: String(r.next || '')};
    } catch (e) {
      const c = e && e.code;
      if (c === 'not_granted' || c === 'sampling_disabled' || c === 'not_declared' || c === 'capability_disabled' || c === 'capability_removed') st = 'none';
      err[key] = c === 'rate_limited' ? 'Слишком много запросов. Попробуйте через несколько минут.' : c === 'cancelled' ? '' : st === 'none' ? 'Разбор от Claude недоступен в этом окне. Можно скопировать запрос и вставить в любой AI-чат.' : 'Не получилось получить разбор. Попробуй ещё раз.';
      return null;
    } finally { delete busy[key]; }
  };
  const view = (res, rubric) => {
    if (!res) return '';
    const ok = res.criteria.filter(c => c.ok).length;
    return `<div class="aires"><h5>Разбор от Claude · ${ok} из ${rubric.length} критериев</h5>
<ul class="aicrit">${res.criteria.map((c, i) => `<li class="${c.ok ? 'ok' : 'no'}"><b>${c.ok ? '✓' : '✗'} ${esc(rubric[i] || '')}</b><span>${esc(c.note)}</span></li>`).join('')}</ul>
${res.strengths.length ? `<p><b>Получилось:</b> ${res.strengths.map(esc).join(' ')}</p>` : ''}
${res.fix.length ? `<p><b>Что поправить:</b></p><ol>${res.fix.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
${res.next ? `<p class="note">${esc(res.next)}</p>` : ''}</div>`;
  };
  /* controls: key identifies the answer; act prefix lets each host wire its own click handler */
  const controls = (key, hasAnswer, res, attrs) => {
    const e = err[key];
    if (busy[key]) return `<div class="aibar"><span class="aispin" aria-hidden="true"></span><span class="note">Claude читает ответ. Обычно это 15–60 секунд…</span></div>`;
    if (st === 'ok') return `<div class="aibar"><button class="btn sm acc" ${attrs('run')} ${hasAnswer ? '' : 'disabled title="Сначала напишите ответ"'}>${res ? 'Проверить ещё раз' : 'Разбор от Claude'}</button><span class="note">${e ? esc(e) : 'Честная оценка по критериям и что поправить'}</span></div>`;
    if (st === 'wait') return '';
    return `<div class="aibar"><button class="btn sm ghost" ${attrs('copy')} ${hasAnswer ? '' : 'disabled'}>Скопировать запрос для AI-проверки</button><span class="note" data-aimsg="${esc(key)}">${e ? esc(e) : 'Вставьте в Claude или другой AI-чат, чтобы получить разбор по критериям'}</span></div>`;
  };
  const copy = (key, args) => {
    const msg = document.querySelector(`[data-aimsg="${key}"]`);
    (navigator.clipboard ? navigator.clipboard.writeText(prompt(args)) : Promise.reject()).then(() => { if (msg) msg.textContent = 'Запрос скопирован. Вставьте его в AI-чат.'; }, () => { if (msg) msg.textContent = 'Не удалось скопировать.'; });
  };
  /* multi-turn chat for the AI mentor: turns = [{role, content}] starting and ending on user */
  const chat = async (turns, onText, signal) => {
    if (st !== 'ok') throw {code: 'not_granted'};
    try { const r = await sample(turns, {cache: false, onText, signal, modelTier: 'default'}); return r.text; }
    catch (e) { const c = e && e.code; if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(c)) st = 'none'; throw e; }
  };
  return {chat, state: () => st, onReady: f => (st === 'wait' ? subs.push(f) : f()), run, view, controls, copy, isBusy: k => !!busy[k]};
})();
