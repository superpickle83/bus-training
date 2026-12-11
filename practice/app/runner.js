// Practice bus app runner. Loads the real Bus Comms counselor app (practice/app/bus/index.html, an
// unedited copy) into a same-site frame, with practice/app/shim.js running first. The copy on disk
// is never changed; only the in-memory page text gets the shim and three path fixes at load time.
// Used by player.js (drill type 'app'). Events from the shim arrive as postMessage { dkPractice }.
(function () {
  'use strict';
  const here = new URL('practice/app/', document.baseURI).href;
  let appText = null, shimText = null;
  const load = () => Promise.all([
    appText || fetch(here + 'bus/index.html', { cache: 'no-cache' }).then(r => r.text()).then(t => (appText = t)),
    shimText || fetch(here + 'shim.js', { cache: 'no-cache' }).then(r => r.text()).then(t => (shimText = t)),
  ]);

  // Root-absolute paths in the app point at the live server; in practice they point at the local copy.
  function pageFor(cfg) {
    const conf = JSON.stringify(cfg).replace(/</g, '\\u003c');
    const head = `<base href="${here}bus/"><script>window.__PRACTICE=${conf};</script><script>${shimText}\n</script>`;
    return appText
      .replace('<head>', '<head>' + head)
      .replace("const WHATIF_JS = '/whatif.js", "const WHATIF_JS = 'whatif.js")
      .replace(/href="\/(manifest\.json|icon-192\.png)"/g, 'href="icon.svg"')
      .replace(/src="https:\/\/typewriter\.imgix\.net\/[^"]*"/, 'src="icon.svg"');
  }

  // start(host, task, onEvent) → { stop, frame, win() }
  async function start(host, task, onEvent) {
    await load();
    const frame = document.createElement('iframe');
    frame.className = 'pbframe';
    frame.title = 'Practice Bus Comms app';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-modals');
    const cfg = Object.assign({ bus: '21', session: true, whatifCards: here + '../whatif-cards.json' }, task.setup || {});
    const onMsg = e => {
      if (e.source !== frame.contentWindow || !e.data || !e.data.dkPractice) return;
      onEvent(e.data.type, e.data.data || {});
    };
    window.addEventListener('message', onMsg);
    frame.srcdoc = pageFor(cfg);
    frame.addEventListener('load', () => {
      const w = frame.contentWindow;
      // Personal-link sign-in screen (/bus/21) for the sign-in task.
      if (!cfg.session && w && typeof w.showDirectPinScreen === 'function') w.showDirectPinScreen(cfg.bus);
      onEvent('ready', {});
    }, { once: true });
    host.append(frame);
    return {
      frame,
      win: () => frame.contentWindow,
      locationRequest: () => { const w = frame.contentWindow; if (w && w.__practiceLocationRequest) w.__practiceLocationRequest(); },
      // Removing the frame drops its in-memory storage, fake server and timers.
      stop: () => { window.removeEventListener('message', onMsg); frame.remove(); },
    };
  }
  window.PracticeBus = { start };
})();
