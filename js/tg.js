/* Telegram Mini App integration. Does nothing when the page is opened outside Telegram. */
(() => {
  const inTg = /tgWebApp/.test(location.hash + location.search) || !!window.TelegramWebviewProxy ||
    (() => { try { return !!sessionStorage.getItem('__telegram__initParams'); } catch (e) { return false; } })();
  if (!inTg) return;
  const sc = document.createElement('script');
  sc.src = 'https://telegram.org/js/telegram-web-app.js';
  sc.onload = () => { const tg = window.Telegram && Telegram.WebApp; if (tg && tg.initData) init(tg); };
  document.head.appendChild(sc);

  function init(tg) {
    const root = document.documentElement;
    root.classList.add('tg');
    const at = v => tg.isVersionAtLeast && tg.isVersionAtLeast(v);
    tg.ready();
    tg.expand();
    if (at('7.7') && tg.disableVerticalSwipes) tg.disableVerticalSwipes();

    /* theme: follow Telegram's light/dark, paint Telegram's header and background in the app colors */
    const hex = c => { const m = c.match(/\d+/g); return m ? '#' + m.slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('') : null; };
    const theme = () => {
      root.dataset.theme = tg.colorScheme === 'dark' ? 'dark' : 'light';
      const bg = hex(getComputedStyle(document.body).backgroundColor);
      if (!bg) return;
      try { if (at('6.1')) { tg.setHeaderColor(bg); tg.setBackgroundColor(bg); } if (at('7.10') && tg.setBottomBarColor) tg.setBottomBarColor(bg); } catch (e) {}
    };
    theme();
    tg.onEvent('themeChanged', theme);

    /* back button: walk back through the screens opened in this session, else to home */
    const clean = () => (/^#tgWebApp/.test(location.hash) ? '#home' : location.hash || '#home');
    const stack = [clean()];
    const syncBack = () => { if (!at('6.1')) return; clean() === '#home' ? tg.BackButton.hide() : tg.BackButton.show(); };
    addEventListener('hashchange', () => {
      const h = clean();
      if (stack.length > 1 && stack[stack.length - 2] === h) stack.pop(); else if (stack[stack.length - 1] !== h) stack.push(h);
      syncBack();
    });
    if (at('6.1')) tg.BackButton.onClick(() => { if (stack.length > 1) history.back(); else location.hash = '#home'; });
    syncBack();

    /* light haptics on answers and actions, external links open in the browser */
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="http"]');
      if (a) { e.preventDefault(); tg.openLink(a.href); return; }
      if (at('6.1') && e.target.closest('[data-act],.opt,.btn,.chip')) try { tg.HapticFeedback.impactOccurred('light'); } catch (err) {}
    }, true);

    /* progress sync through Telegram CloudStorage (values are capped at 4096 chars, so the JSON is split into chunks) */
    if (!at('6.9') || !window.PM) return;
    const cs = tg.CloudStorage, SIM = 'pm-sim-v1', N = 3500;
    const sync = document.getElementById('sync');
    if (sync) sync.textContent = 'Прогресс сохраняется в Telegram';
    const readLocalSim = () => { try { return localStorage.getItem(SIM); } catch (e) { return null; } };
    const snapshot = () => JSON.stringify({pm: PM.S(), sim: readLocalSim()});
    let last = null, busy = false;
    const pushNow = () => {
      const s = snapshot();
      if (s === last || busy) return;
      busy = true;
      const parts = [];
      for (let i = 0; i < s.length; i += N) parts.push(s.slice(i, i + N));
      let left = parts.length;
      const done = ok => {
        if (!ok) { busy = false; return; }
        if (--left > 0) return;
        cs.setItem('p_n', String(parts.length), err => { busy = false; if (!err) last = s; });
      };
      parts.forEach((p, i) => cs.setItem('p_' + i, p, err => done(!err)));
    };
    cs.getItem('p_n', (err, n) => {
      n = parseInt(n, 10);
      if (err || !n) { last = null; pushNow(); return start(); }
      const keys = [...Array(n).keys()].map(i => 'p_' + i);
      cs.getItems(keys, (err2, vals) => {
        try {
          if (err2) throw err2;
          const cloud = JSON.parse(keys.map(k => vals[k] || '').join(''));
          if (cloud && cloud.pm) {
            PM.set(PM.merge(PM.S(), cloud.pm));
            if (cloud.sim && !readLocalSim()) try { localStorage.setItem(SIM, cloud.sim); } catch (e) {}
            dispatchEvent(new HashChangeEvent('hashchange'));
          }
        } catch (e) {}
        start();
      });
    });
    function start() {
      setInterval(pushNow, 4000);
      document.addEventListener('visibilitychange', () => { if (document.hidden) pushNow(); });
    }
  }
})();
