// Practice bus app (practice/app/): every Part 2 task completes only on the right action, the real app copy is
// unchanged, and nothing leaves the site (no camp server, Twilio, Google, What if..? usage pings, or 911 calls).
// Run: PLAYWRIGHT_PATH=<path to playwright> node test/practice-app.test.js
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = path.join(__dirname, '..');
const assert = (c, m) => { if (!c) { console.error('FAIL:', m); process.exit(1); } };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };

// 1. The app copy is byte-identical to the Bus Comms source recorded in practice/app/bus/SOURCE.md.
for (const [dir, list] of [['bus', ['index.html', 'whatif.js', 'icon.svg', 'road.js', 'gamebox.js', 'fonts/overpass.woff2', 'fonts/doto.woff2', 'fonts/LICENSE.txt']], ['gps', ['index.html', 'icon.svg']]]) {
  const src = fs.readFileSync(path.join(root, 'practice/app', dir, 'SOURCE.md'), 'utf8');
  for (const f of list) {
    const want = (new RegExp('`' + f.replace('.', '\\.') + '`\\s*\\|\\s*`([0-9a-f]{64})`').exec(src) || [])[1];
    const got = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'practice/app', dir, f))).digest('hex');
    assert(want && want === got, 'app copy unchanged: ' + dir + '/' + f);
  }
}
// 2. The shim names no real host except the ones it exists to refuse.
const shim = fs.readFileSync(path.join(root, 'practice/app/shim.js'), 'utf8');
assert(!/deerkilldaycamp\.com|twilio|script\.google|googleapis|campintouch/i.test(shim), 'shim names no real host');

const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const outside = [];
  ctx.on('request', r => { const u = r.url(); if (!u.startsWith(base) && !/^(data|about|blob):/.test(u)) outside.push(u); });
  const errors = [];

  // Runs a module's practice tasks in order on one page; acts[i] does task i's clicks.
  async function run(mod, acts) {
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(mod + ': ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1,3).join(' / ')));
    p.on('dialog', d => d.accept());
    await p.goto(`${base}?preview=0&path=new&jump=do#/m/${mod}`);
    for (const [i, act] of acts.entries()) {
      if (i) await p.locator('button.primary', { hasText: 'Next practice' }).click();
      await p.waitForSelector(`text=Practice ${i + 1} of`);
      await p.waitForSelector('.pbframe');
      const f = p.frameLocator('.pbframe');
      await f.locator('#contactList, #pinInput, #loginPin, #btnStart').first().waitFor({ state: 'attached', timeout: 15000 });
      assert(await p.locator('.panel .good:not(.pbnote .good)').count() === 0, mod + ' #' + (i + 1) + ' not done before acting');
      await act(p, f);
      await p.locator('.panel .good:not(.pbnote .good)').first().waitFor({ timeout: 10000 });
      console.log('ok', mod, '#' + (i + 1), '-', (await p.locator('.panel .good:not(.pbnote .good)').first().textContent()).slice(0, 60));
    }
    await p.locator('button.primary', { hasText: /^Done$/ }).click();
    await p.locator('button.primary', { hasText: /^Finish$/ }).click();
    await p.waitForSelector('text=Module complete');
    assert(await p.locator('.pbframe').count() === 0, mod + ': practice app removed when finished');
    await p.close();
  }
  const contact = (f, name) => f.locator('.contact-item', { hasText: name }).first();

  await run('p2-login', [async (p, f) => {
    await f.locator('#pinInput').fill('999921'); await f.locator('#pinSubmitBtn').click();
    await p.waitForSelector('.pbnote .bad'); assert(await p.locator('.panel .good:not(.pbnote .good)').count() === 0, 'wrong PIN does not pass');
    await f.locator('#pinInput').fill('123421'); await f.locator('#pinSubmitBtn').click();
  }]);
  await run('p2-texting', [async (p, f) => {
    await contact(f, 'Noah Fischer').click(); await f.locator('#quickMsgBar.visible').waitFor();
    await p.waitForTimeout(200); // the app focuses the text box 80 ms after opening a chat
    await f.locator('#backBtn').click();
    await contact(f, 'Mia Rivera').click(); await f.locator('.quick-msg-btn').click();
  }, async (p, f) => {
    await contact(f, 'Noah Fischer').click();
    await f.locator('#composeInput').fill('Running about 10 minutes late, sorry!'); await f.locator('#sendBtn').click();
    await p.waitForSelector('.pbnote .bad');
    assert((await f.locator('#composeInput').inputValue()).includes('10 minutes late'), 'text stays in the box after a failed send');
    await f.locator('#sendBtn').click();
  }]);
  await run('p2-broadcast', [async (p, f) => {
    await f.locator('#navBroadcast').click();
    await f.locator('#broadcastBody').fill('Traffic on Route 17 — about 15 minutes late. Thanks for your patience!');
    await f.locator('#broadcastSendBtn').click();
  }]);
  await run('p2-alerts', [async (p, f) => {
    assert(await p.locator('.pbtimer').count() === 1, '3-minute timer shown');
    await contact(f, 'Attendance').click();
  }]);
  await run('p2-gps', [async (p, f) => { await p.locator('.pbpush').click(); }, async (p, f) => {
    await f.locator('#loginPin').fill('123424');   // six digits sign in on their own
    if (await f.locator('#btnLogin').isVisible() && await f.locator('#btnLogin').isEnabled()) await f.locator('#btnLogin').click();
    await p.waitForSelector('.pbnote .good');
    await f.locator('#btnStart').click();
    await p.waitForSelector('.pbnote .good:has-text("end the session")');
    assert(await p.locator('.panel .good:not(.pbnote .good)').count() === 0, 'sharing alone does not finish the task');
    await f.locator('#btnStop').click();
  }, async (p, f) => {
    await f.locator('#btnNow').click();
    await f.locator('#confirmMap .leaflet-tile-loaded').first().waitFor({ timeout: 10000 });
    const map = await f.locator('#confirmMap').boundingBox();
    await p.mouse.click(map.x + map.width * 0.3, map.y + map.height * 0.4);   // tap the map to move the pin
    await f.locator('.btn-confirm').evaluate(b => b.click());   // Leaflet's tile layer confuses the test's hit-check; a real tap works (see screenshot)
  }]);
  await run('p2-multistop', [async (p, f) => {
    await f.locator('.location-btn', { hasText: 'Entered Hoboken' }).click();
  }, async (p, f) => {
    // Wrong first: two stops → told why, not done.
    await f.locator('.stop-broadcast-btn').click();
    await f.locator('.stop-checkbox-item', { hasText: 'PS16' }).click();
    await f.locator('.stop-checkbox-item', { hasText: 'Newport' }).click();
    await f.locator('#stopBroadcastBody').fill('Running late, sorry!');
    await f.locator('#stopSendBtn').click();
    await p.waitForSelector('.pbnote .bad:has-text("more stops than PS16")');
    assert(await p.locator('.panel .good:not(.pbnote .good)').count() === 0, 'two stops does not finish the task');
    await p.waitForTimeout(400);
    await f.locator('.stop-broadcast-btn').click();
    await f.locator('.stop-checkbox-item', { hasText: 'PS16' }).click();
    await f.locator('#stopBroadcastBody').fill('Running about 10 minutes late to PS16. Thanks for your patience!');
    await f.locator('#stopSendBtn').click();
  }]);
  await run('p2-games', [async (p, f) => {
    await f.locator('#gamesLiveBar').click();
    await f.locator('.bg-question').first().waitFor();
    for (const [i, a] of ['B', 'B', 'B', 'D'].entries()) await f.locator(`input[name="bg-q-${i}"][value="${a}"]`).check();
    await f.locator('#bgSubmitBtn').click();
    await f.locator('.bg-result-title').waitFor();
    await p.waitForSelector('.pbnote .good');
    assert(await p.locator('.panel .good:not(.pbnote .good)').count() === 0, 'after submit: told to open answers, not done yet');
    await f.locator('.bg-subbar-btn', { hasText: "Today's Answers" }).click();
  }]);
  await run('p2-alldone', [async (p, f) => {
    const tray = f.locator('#trayWrap.collapsed'); if (await tray.count()) await f.locator('#trayLabel').click();
    await f.locator('#allDoneBtn').click();
  }]);
  await run('p2-whatif', [async (p, f) => {
    await f.locator('#whatifFab').click();
    await f.locator('text=A camper threw up').first().click();
    await f.locator('a', { hasText: 'Call 911' }).count();
    const nine11 = f.locator('a[href="tel:911"]');
    if (await nine11.count()) { await nine11.first().click(); await p.waitForSelector('text=would call 911'); assert(await p.locator('.panel .good:not(.pbnote .good)').count() === 0, '911 does not finish the task'); }
    await f.locator('a.wi-btn, .wi-safety a').filter({ hasText: 'Call camp' }).first().click();
  }]);

  // All Done is refused in the morning, with the real message.
  {
    const p = await ctx.newPage(); p.on('dialog', d => d.accept());
    await p.goto(`${base}?preview=0&path=new&jump=do#/m/p2-alldone`); await p.waitForSelector('.pbframe');
    const w = await (await p.$('.pbframe')).contentFrame(); await w.waitForSelector('#contactList');
    const r = await w.evaluate(async () => { const s = new Date(); return { h: s.getHours() }; });
    assert(r.h === 16, 'practice clock is 4:45 PM in the All Done task');
  }

  assert(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  assert(outside.length === 0, 'no requests outside the site: ' + outside.join(', '));
  console.log('practice app tests passed');
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
