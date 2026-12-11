// Saves happen in the background: the next screen appears at once, a "Saving…" pill shows, leaving with
// something unsent triggers the browser's warning, and unsent progress survives a reload and is sent in order.
// Uses a fake training API (no Google). Run: PLAYWRIGHT_PATH=<playwright> [CHROME_PATH=<chrome>] node test/outbox.test.js
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = path.join(__dirname, '..');
const W = {}; global.window = W;
for (const f of ['modules.js', 'content.js', 'content2.js']) eval(fs.readFileSync(path.join(root, f), 'utf8'));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const api = { mode: 'slow', calls: [], bodies: [], progress: [] }; // slow: answers after 2.5 s · down: network error · ok: at once
  await ctx.route('https://script.google.com/**', async route => {
    const body = JSON.parse(route.request().postData() || '{}');
    if (body.action === 'home') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, name: 'Ann', fullName: 'Ann Adams',
      path: 'returning', bus: '7', progress: api.progress, whatsnew: [], dueDate: '2027-06-19', surveySubmitted: false }) });
    if (body.action === 'open') return route.fulfill({ contentType: 'application/json', body: '{"ok":true}' });
    if (api.mode === 'down') return route.abort('internetdisconnected');
    if (api.mode === 'slow') await new Promise(r => setTimeout(r, 2500));
    api.bodies.push(body);
    api.calls.push(body.action + ':' + (body.moduleId || '') + ':' + (body.step || body.qid || '') + (body.testedOut ? ':testedOut' : ''));
    try { await route.fulfill({ contentType: 'application/json', body: '{"ok":true}' }); } catch (e) { /* page went away mid-call */ }
  });
  await ctx.addInitScript(() => { if (!localStorage.getItem('dkTrain_session')) localStorage.setItem('dkTrain_session', JSON.stringify({ token: 'tok-ann', exp: Date.now() + 9e9 })); });
  const errors = [];
  const answerAll = async (p, mod) => {
    for (const q of W.TRAIN_CONTENT[mod].checks) {
      const t0 = Date.now();
      await p.locator('.opt', { hasText: new RegExp('^' + q.correct + '\\s') }).first().click();
      await p.locator('button.primary', { hasText: /^(Next question|Finish)$/ }).click();
      assert(Date.now() - t0 < 1500, 'each question responds at once, not after the 2.5 s save');
    }
  };

  // 1) Slow server: the module completes immediately while saving continues in the background.
  let p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.goto(base + '#/m/p1-travel');
  await p.waitForSelector('text=Show what you know');
  const t0 = Date.now();
  await answerAll(p, 'p1-travel');
  await p.waitForSelector('text=Module complete');
  assert(Date.now() - t0 < 4000, 'module completes without waiting on the server');
  await p.waitForSelector('#savePill:not([hidden])');
  assert.match(await p.locator('#savePill').innerText(), /Saving|saved/i);
  assert(await p.evaluate(() => JSON.parse(localStorage.getItem('dkTrain_outbox') || '[]').length) > 0, 'unsent work is kept on the phone');

  // 2) Leaving with something unsent → the browser asks first.
  let asked = false;
  p.on('dialog', d => { if (d.type() === 'beforeunload') asked = true; d.dismiss(); });
  await p.goto(base + '#/').catch(() => {});
  await p.reload().catch(() => {});
  assert(asked, 'beforeunload warning shown while saves are pending');

  // 3) Let it drain: every save arrives, in order, and the pill confirms.
  api.mode = 'ok';
  await p.waitForFunction(() => !localStorage.getItem('dkTrain_outbox'), null, { timeout: 30000 });
  const steps = api.calls.filter(c => c.startsWith('step:'));
  assert.deepStrictEqual(steps, ['step:p1-travel:check', 'step:p1-travel:read:testedOut'], 'check saved before the tested-out read (the server requires that order)');
  assert.strictEqual(api.calls.filter(c => c.startsWith('answer:p1-travel')).length, W.TRAIN_CONTENT['p1-travel'].checks.length, 'every answer logged once');
  await p.close();

  // 4) No signal: progress still moves on, the pill says so, and a later open sends it.
  api.mode = 'down'; api.calls = [];
  p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(base + '#/m/p2-screen');
  await p.waitForSelector('text=Show what you know');
  await answerAll(p, 'p2-screen');
  await p.waitForSelector('text=Module complete');
  await p.waitForSelector('#savePill.warn');
  assert.match(await p.locator('#savePill').innerText(), /Not saved yet|No signal/);
  await p.close({ runBeforeUnload: false });
  api.mode = 'ok';
  p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.goto(base);
  await p.waitForFunction(() => !localStorage.getItem('dkTrain_outbox'), null, { timeout: 30000 });
  assert.deepStrictEqual(api.calls.filter(c => c.startsWith('step:')), ['step:p2-screen:check', 'step:p2-screen:watch:testedOut'], 'sent on the next open');

  // 5) A finished practice task saves its stats (tries, hint, restarts, time) through the same outbox.
  api.mode = 'ok'; api.calls = []; api.bodies = [];
  api.progress = ['watch', 'check'].map(step => ({ moduleId: 'p2-alldone', step, status: 'done', testedOut: '', score: step === 'check' ? 100 : null, attempts: 1, completedAt: '' }));
  p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(base + '#/m/p2-alldone');
  await p.waitForSelector('.pbframe');
  const f = p.frameLocator('.pbframe');
  await f.locator('#contactList').waitFor({ state: 'attached' });
  await p.locator('.pbhint summary').click();
  await f.locator('#navBroadcast').click();                     // wrong action first: a broadcast
  await f.locator('#broadcastBody').fill('Hi all'); await f.locator('#broadcastSendBtn').click();
  await p.waitForSelector('.pbnote .bad:has-text("isn’t what this task asks")');
  await p.locator('.pbrestart').click();                          // start over: fresh app
  await p.waitForSelector('.pbnote:has-text("Fresh start")');
  await f.locator('#contactList').waitFor({ state: 'attached' });
  const tray = f.locator('#trayWrap.collapsed'); if (await tray.count()) await f.locator('#trayLabel').click();
  await f.locator('#allDoneBtn').click();
  await p.waitForSelector('.panel .good:not(.pbnote .good)');
  await p.waitForFunction(() => !localStorage.getItem('dkTrain_outbox'), null, { timeout: 15000 });
  const pr = api.bodies.filter(b => b.action === 'practice');
  assert.strictEqual(pr.length, 1, 'one practice save per finished task');
  assert.deepStrictEqual({ moduleId: pr[0].moduleId, drillId: pr[0].drillId, misses: pr[0].misses, hint: pr[0].hint, restarts: pr[0].restarts },
    { moduleId: 'p2-alldone', drillId: 'a-alldone', misses: 1, hint: true, restarts: 1 });
  assert(pr[0].secs >= 1 && pr[0].secs < 120, 'time recorded');
  await p.close();
  api.progress = [];

  // 6) Preview mode never sends or stores anything.
  api.calls = [];
  p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.goto(base + '?preview=0&path=returning#/m/p1-travel');
  await p.waitForSelector('text=Show what you know');
  await answerAll(p, 'p1-travel');
  await p.waitForSelector('text=Module complete');
  await p.waitForTimeout(500);
  assert.deepStrictEqual(api.calls, []);
  assert.strictEqual(await p.evaluate(() => localStorage.getItem('dkTrain_outbox')), null);

  assert.deepStrictEqual(errors, []);
  await browser.close(); server.close();
  console.log('outbox tests passed');
})().catch(e => { console.error(e); process.exit(1); });
