/* Saving files to the learner's device. Inside Claude the viewer blocks ordinary downloads and printing,
   so files go through the artifact capability `downloads`; everywhere else a plain <a download> is used.
   PMSave.file(name, data, type) resolves to a message for the learner ('' when nothing needs saying). */
window.PMSave = (() => {
  const inClaude = !!(window.claude && claude.use);
  const ns = inClaude ? claude.use('downloads').catch(() => null) : null;
  const NO = 'Скачать файл в этом окне нельзя. Откройте приложение в браузере или на компьютере.';
  const ERR = {declined: 'Файл не сохранён.', rate_limited: 'Слишком много запросов подряд. Подождите немного и попробуйте ещё раз.'};
  const file = async (name, data, type) => {
    const blob = data instanceof Blob ? data : new Blob([data], {type});
    if (!inClaude) {
      const a = document.createElement('a'), u = URL.createObjectURL(blob);
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
      return '';
    }
    const d = await ns;
    if (!d) return NO;
    try { await d.save({filename: name, data: blob}); return 'Файл сохранён.'; }
    catch (e) { return ERR[e && e.code] || NO; }
  };
  /* certificate as a picture: replaces printing inside Claude */
  const cert = ({name, pct, open, text, date}) => new Promise((res, rej) => {
    const W = 1600, H = 1130, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = W; c.height = H;
    const head = '"Sofia Sans Condensed", sans-serif', body = '"Instrument Sans", sans-serif';
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(40, 40, W - 80, H - 80);
    x.textAlign = 'center';
    const lines = (t, y, lh, max) => { let l = ''; for (const w of t.split(/\s+/)) { if (l && x.measureText(l + ' ' + w).width > max) { x.fillText(l, W / 2, y); y += lh; l = w; } else l = l ? l + ' ' + w : w; } x.fillText(l, W / 2, y); return y + lh; };
    x.fillStyle = '#ff4a1c'; x.font = `800 64px ${head}`; x.fillText('PM Самоучитель', W / 2, 180);
    x.fillStyle = '#5b5b5b'; x.font = `400 32px ${body}`; x.fillText('Сертификат подтверждает, что', W / 2, 280);
    x.fillStyle = '#111'; let s = 100; do { x.font = `800 ${s}px ${head}`; s -= 4; } while (s > 36 && x.measureText(name).width > W - 240); x.fillText(name, W / 2, 410);
    x.font = `400 38px ${body}`; let y = lines(`успешно сдал(а) итоговый экзамен курса «Самоучитель Product Manager» с результатом ${pct}%${open ? ` и открытую часть с результатом ${open}%` : ''}.`, 510, 54, W - 320);
    x.fillStyle = '#5b5b5b'; x.font = `400 28px ${body}`; y = lines(text, y + 40, 42, W - 320);
    x.fillText(date, W / 2, y + 40);
    c.toBlob(b => b ? res(b) : rej(new Error('png')), 'image/png');
  });
  return {inClaude, file, cert};
})();
