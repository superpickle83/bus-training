// Practice bus app runner. Loads the real Bus Comms counselor app (practice/app/bus/index.html) or the
// Share My Location app (practice/app/gps/index.html), unedited copies, into a same-site frame with
// practice/app/shim.js running first. The copies on disk are never changed; only the in-memory page text
// gets the shim and a few path fixes at load time (local Leaflet instead of unpkg, local icons).
// Used by player.js (drill type 'app'). Events from the shim arrive as postMessage { dkPractice }.
(function () {
  'use strict';
  const here = new URL('practice/app/', document.baseURI).href;
  // Two apps: 'bus' = Bus Comms counselor app (practice/app/bus/), 'gps' = Share My Location (practice/app/gps/).
  const appText = {}; let shimText = null, roadUrl = null;
  const load = app => Promise.all([
    appText[app] || fetch(here + app + '/index.html', { cache: 'no-cache' }).then(r => r.text()).then(t => (appText[app] = t)),
    shimText || fetch(here + 'shim.js', { cache: 'no-cache' }).then(r => r.text()).then(t => (shimText = t)),
    app !== 'bus' || roadUrl || loadRoad(),
  ]);
  // Bus Comms 2.0 (road.js) is loaded by the app as a script, so its font paths can't be fixed in the page
  // text. The runner fetches it once, points its fonts at the local copy and hands the app a blob: URL.
  // The file on disk is unchanged.
  const loadRoad = () => fetch(here + 'bus/road.js', { cache: 'no-cache' }).then(r => r.text()).then(t => {
    roadUrl = URL.createObjectURL(new Blob([t.replace(/url\(\/fonts\//g, 'url(' + here + 'bus/fonts/')], { type: 'text/javascript' }));
  });

  // Root-absolute paths in the app point at the live server; in practice they point at the local copy.
  function pageFor(cfg) {
    const conf = JSON.stringify(cfg).replace(/</g, '\\u003c');
    const head = `<base href="${here}${cfg.app}/"><script>window.__PRACTICE=${conf};</script><script>${shimText}\n</script>`;
    return appText[cfg.app]
      .replace('<head>', '<head>' + head)
      .replace('href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"', 'href="../vendor/leaflet/leaflet.css"')
      .replace('src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"', 'src="../vendor/leaflet/leaflet.js"')
      .replace(/href="\/gps-pwa\/(manifest\.json|icon-192\.png)"/g, 'href="icon.svg"')
      .replace("const WHATIF_JS = '/whatif.js", "const WHATIF_JS = 'whatif.js")
      .replace("const GAMEBOX_JS = '/gamebox.js", "const GAMEBOX_JS = 'gamebox.js")
      .replace(/const ROAD_JS = '\/road\.js[^']*'/, () => 'const ROAD_JS = ' + JSON.stringify(roadUrl || 'road.js'))
      .replace(/url\(\/fonts\//g, 'url(fonts/')
      .replace(/href="\/(manifest\.json|icon-192\.png)"/g, 'href="icon.svg"')
      .replace(/src="https:\/\/typewriter\.imgix\.net\/[^"]*"/, 'src="icon.svg"');
  }

  // start(host, task, onEvent) → { stop, frame, win() }
  async function start(host, task, onEvent) {
    const app = (task.setup && task.setup.app) || 'bus';
    await load(app);
    const frame = document.createElement('iframe');
    frame.className = 'pbframe';
    frame.title = 'Practice Bus Comms app';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-modals');
    const cfg = Object.assign({ app, bus: '21', session: true, whatifCards: here + '../whatif-cards.json' }, task.setup || {});
    const onMsg = e => {
      if (e.source !== frame.contentWindow || !e.data || !e.data.dkPractice) return;
      onEvent(e.data.type, e.data.data || {});
    };
    window.addEventListener('message', onMsg);
    frame.srcdoc = pageFor(cfg);
    frame.addEventListener('load', () => {
      const w = frame.contentWindow;
      // Personal-link sign-in screen (/bus/21) for the sign-in task.
      if (app === 'bus' && !cfg.session && w && typeof w.showDirectPinScreen === 'function') w.showDirectPinScreen(cfg.bus);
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
