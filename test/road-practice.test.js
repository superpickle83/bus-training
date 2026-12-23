// Bus Comms 2.0 (the road screen) in the practice bus app: it shows only for a task with setup.road, its texts
// reach the made-up server (and only after the 4-second Undo), staff texts and central stop signs work, the fonts
// load from the local copy, and nothing leaves the site.
// Run: PLAYWRIGHT_PATH=<path to playwright> node test/road-practice.test.js
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = path.join(__dirname, '..');
const assert = (c, m) => { if (!c) { console.error('FAIL:', m); process.exit(1); } };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const HOST = '<!doctype html><html><head><style>body{margin:0}.pbframe{width:390px;height:844px;border:0}</style></head>' +
  '<body><div id="host"></div><script src="practice/app/runner.js"></script></body></html>';

const missing = [];
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__road.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(HOST); }
  const f = path.join(root, u);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { missing.push(u); r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const outside = [], errors = [], fonts = [];
  ctx.on('request', r => {
    const u = r.url();
    if (!u.startsWith(base) && !/^(data|about|blob):/.test(u)) outside.push(u);
    if (/\.woff2$/.test(u)) fonts.push(u);
  });

  async function open(setup) {
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(base + '__road.html');
    await p.evaluate(cfg => { window.ev = []; return PracticeBus.start(document.getElementById('host'), { setup: cfg }, (t, d) => window.ev.push([t, d])).then(() => 0); }, setup);
    await p.waitForFunction(() => window.ev.some(e => e[0] === 'ready'));
    return { p, f: p.frameLocator('.pbframe'), events: type => p.evaluate(t => window.ev.filter(e => e[0] === t).map(e => e[1]), type) };
  }
  const tap = (f, act) => f.locator(`#road [data-a="${act}"]`).first().click();

  // 1. No setup.road: the app keeps the Bus Comms 1.0 screen, so the current practice tasks are unchanged.
  {
    const { p, f } = await open({ clock: '2027-07-07T07:40:00' });
    await f.locator('.contact-item', { hasText: 'Mia Rivera' }).first().waitFor();
    assert(await f.locator('#road:not([hidden])').count() === 0, 'no road without setup.road');
    await p.close();
  }

  // 2. Bus 21 morning road: stops in order, the stop text waits for Undo, and Undo sends nothing.
  {
    const { p, f, events } = await open({ road: true, clock: '2027-07-07T07:40:00' });
    await f.locator('#road .rd-sign', { hasText: 'To camp' }).waitFor();
    const stops = await f.locator('#road [data-a^="at:"], #road [data-a^="text:"]').evaluateAll(n => n.map(x => x.dataset.a));
    assert(stops.join(' ') === 'at:jordan text:maple at:birch at:oak at:cedar at:willow', 'morning stops in order: ' + stops.join(' '));
    const text = await f.locator('#road').innerText();
    assert(/Zoe Okafor[\s\S]*NOT RIDING/.test(text), 'an absent camper is marked NOT RIDING');
    assert(fonts.length >= 1 && fonts.every(u => u.startsWith(base + 'practice/app/bus/fonts/')), 'fonts come from the local copy: ' + fonts.join(', '));

    await tap(f, 'text:maple');
    await f.locator('#road .rd-sign', { hasText: 'Sending in' }).waitFor();
    await tap(f, 'undo');
    await f.locator('#road .rd-sign', { hasText: 'Nothing was sent' }).waitFor();
    await p.waitForTimeout(4500);
    assert((await events('quick')).length === 0, 'Undo sends nothing');

    await tap(f, 'text:maple');
    await p.waitForFunction(() => window.ev.filter(e => e[0] === 'quick').length === 2, null, { timeout: 8000 });
    const quick = (await events('quick')).map(x => x.family).sort();
    assert(quick.join('|') === 'Leo Chen & Ava Chen|Mia Rivera', 'the stop text reached both families at Maple Ave: ' + quick.join('|'));
    await f.locator('#road .rd-sign', { hasText: 'Sent' }).waitFor();

    // A staff member at their own stop: a ready text, after the Undo wait.
    await tap(f, 'at:jordan');
    await f.locator('#road [data-a^="crew"]').first().waitFor();
    const crewAct = await f.locator('#road [data-a^="crew"]').first().getAttribute('data-a');
    if (crewAct.startsWith('crewfive:')) await tap(f, crewAct);
    else { await tap(f, crewAct); await f.locator('#road [data-a$=":late"]').first().click(); }
    await p.waitForFunction(() => window.ev.some(e => e[0] === 'staff'), null, { timeout: 8000 });
    const staff = (await events('staff'))[0];
    assert(staff.name === 'Jordan P.' && ['five', 'late'].includes(staff.kind), 'staff text sent: ' + JSON.stringify(staff));
    await p.close();
  }

  // 3. Bus 70 afternoon: central stops. The Hoboken sign texts every riding family through the location text.
  {
    const { p, f, events } = await open({ road: true, bus: '70', clock: '2027-07-07T16:30:00' });
    await f.locator('#road .rd-sign', { hasText: 'Homeward' }).waitFor();
    await tap(f, 'tell:c-hoboken');
    await p.waitForFunction(() => window.ev.some(e => e[0] === 'location'), null, { timeout: 8000 });
    const loc = (await events('location'))[0];
    assert(loc.id === 'hoboken' && loc.sent === 8, 'Hoboken sign sent: ' + JSON.stringify(loc));
    await tap(f, 'tell:c-0~here');
    await p.waitForFunction(() => window.ev.some(e => e[0] === 'broadcast'), null, { timeout: 8000 });
    const here = (await events('broadcast'))[0];
    assert(here.stops === 'Newport' && /arrived at Newport/.test(here.body), 'arrival text only to Newport: ' + JSON.stringify(here));
    await p.close();
  }

  // 4. The video fake server (video/fakeserver.js) with { road: true } films Bus 58 on Bus Comms 2.0.
  {
    const { createFakeServer } = require('../video/fakeserver');
    const fake = createFakeServer(path.join(root, 'practice/app/bus'), { road: true });
    await new Promise(r => fake.server.listen(0, r));
    const vbase = `http://localhost:${fake.server.address().port}`;
    const vctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York', serviceWorkers: 'block' });
    await vctx.route(u => !u.href.startsWith(vbase), r => { // the header logo, as render.js does
      if (/typewriter\.imgix\.net/.test(r.request().url())) return r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' });
      outside.push(r.request().url()); r.abort();
    });
    await vctx.addInitScript(() => localStorage.setItem('dkSession', JSON.stringify({
      busNumber: '58', token: 'practice-token', loginKey: 'practice-login', staffName: 'Sam', role: 'Counselor', loginExpiry: Date.now() + 9e10 })));
    const p = await vctx.newPage();
    p.on('pageerror', e => errors.push('video: ' + e.message));
    await p.clock.setFixedTime(new Date('2027-07-14T07:45:00-04:00'));
    await p.goto(vbase + '/');
    await p.locator('#road .rd-sign', { hasText: 'To camp' }).waitFor();
    await p.locator('#road [data-a="text:oak"]').click();
    await p.waitForFunction(() => document.querySelector('#road .rd-sign')?.textContent.includes('Sending in'));
    await p.clock.setFixedTime(new Date('2027-07-14T07:45:06-04:00')); // render.js fixes the clock, so move it past the Undo wait
    await p.locator('#road .rd-sign', { hasText: 'Sent' }).waitFor();
    const got = Object.entries(fake.state.sent).filter(([, m]) => m.some(x => /5 minutes/.test(x.body))).map(([id]) => id).sort();
    assert(got.join(',') === 'fam01,fam06', 'video server: the Oak Ave stop text reached its two families: ' + got.join(','));
    assert(!fake.state.unknown.length, 'video server answered every call: ' + fake.state.unknown.join(', '));
    await vctx.close(); fake.server.close();
  }

  assert(!outside.length, 'nothing leaves the site: ' + outside.join(', '));
  assert(!missing.length, 'no missing files: ' + missing.join(', '));
  assert(!errors.length, 'no page errors: ' + errors.join(' | '));
  console.log('road practice tests passed');
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
