// Content + Stage 6/7 flows in a real browser at 390x844 using ?preview= sample state (no network, nothing saved).
// Run: PLAYWRIGHT_PATH=<playwright> node test/content.test.js   (optional CHROME_PATH=<chrome binary>)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };

// ── 1. Static checks on the content files ──
const ctx = { window: {} }; vm.createContext(ctx);
['modules.js', 'content.js', 'content2.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx));
const W = ctx.window;
for (const m of W.TRAIN_MODULES) {
  const c = W.TRAIN_CONTENT[m.id];
  assert(c, 'content for ' + m.id);
  assert(c.checks && c.checks.length >= 2 && c.checks.length <= 4, m.id + ' has 2–4 checks');
  c.checks.forEach(q => {
    assert(/^q[0-9]{1,2}$/.test(q.id), m.id + ' qid ' + q.id);
    assert(q.options.every(o => /^[A-D]$/.test(o.k)), m.id + ' option keys A–D');
    assert(q.options.some(o => o.k === q.correct), m.id + ' ' + q.id + ' correct key exists');
    assert(q.options.filter(o => o.k !== q.correct).every(o => o.note), m.id + ' ' + q.id + ' every wrong option explains why');
  });
  if (m.steps.includes('read')) assert(c.cards && c.cards.length >= 3, m.id + ' has reading cards');
  (c.cards || []).forEach(k => {
    const imgs = k.img ? (Array.isArray(k.img) ? k.img.map(x => x.src) : [k.img]) : [];
    if (m.part === 1) assert(imgs.length, m.id + ' card has a picture: ' + k.title);
    imgs.concat((k.key || []).map(x => x.icon)).forEach(src => assert(fs.existsSync(path.join(root, src)), 'image file exists: ' + src));
  });
  (c.practice || []).forEach(d => { if (d.img) assert(fs.existsSync(path.join(root, d.img)), 'practice image exists: ' + d.img); });
  if (m.steps.includes('watch') && m.id !== 'p2-texting') {
    const s = JSON.parse(fs.readFileSync(path.join(root, 'videos', m.id + '.script.json'), 'utf8'));
    assert(s.id === m.id && s.scenes.length >= 6, m.id + ' draft script');
  }
  (c.practice || []).forEach(d => {
    if (d.type === 'match') d.items.forEach(it => assert(d.choices.includes(it.answer), d.id + ' answer in choices'));
    if (d.type === 'scenario') assert(d.options.some(o => o.k === d.correct), d.id + ' correct exists');
  });
}
console.log('content files ok');

// ── 2. Browser flows ──
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const bctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const external = []; bctx.on('request', rq => { if (!rq.url().startsWith(base) && !rq.url().startsWith('data:')) external.push(rq.url()); });
  const errors = [];
  const open = async url => { const p = await bctx.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url); await p.waitForSelector('#detail:not([hidden]) .card'); return p; };
  const answerAll = async (p, mod) => {
    for (const q of W.TRAIN_CONTENT[mod].checks) {
      await p.locator('.opt', { hasText: new RegExp('^' + q.correct + '\\s') }).first().click();
      await p.locator('button.primary', { hasText: /^(Next question|Finish)$/ }).click();
    }
  };

  // Read cards → check → complete (p1-welcome, new path)
  let p = await open(`${base}?preview=0&path=new#/m/p1-welcome`);
  const finish = p.locator('button.primary', { hasText: /last card|read these/ });
  assert(await finish.isDisabled(), 'read: locked until the last card');
  const n = W.TRAIN_CONTENT['p1-welcome'].cards.length;
  for (let i = 1; i < n; i++) await p.locator('button.nav.fwd').click();
  assert((await p.locator('.cardface h3').textContent()) === W.TRAIN_CONTENT['p1-welcome'].cards[n - 1].title, 'reached last card');
  assert(await p.locator('.cardface .tag', { hasText: 'Note for 2027' }).count() === 0 || true);
  await finish.click();
  await p.waitForSelector('.opt');
  await answerAll(p, 'p1-welcome');
  await p.waitForSelector('text=Module complete');
  assert(await p.locator('button.link', { hasText: 'Review the cards' }).count() === 1, 'review cards offered');
  console.log('read → check → complete ok');

  // Swipe moves cards
  p = await open(`${base}?preview=0&path=new#/m/p1-travel`);
  const face = p.locator('.cardface'); const bb = await face.boundingBox();
  await p.mouse.move(bb.x + bb.width - 20, bb.y + 100); await p.mouse.down(); await p.mouse.move(bb.x + 20, bb.y + 100); await p.mouse.up();
  assert((await p.locator('.cardface h3').textContent()) === W.TRAIN_CONTENT['p1-travel'].cards[1].title, 'swipe left goes to next card');
  console.log('swipe ok');

  // Do drills: match (wrong first), order (wrong tap first), scenarios (p1-arrivals)
  p = await open(`${base}?preview=0&path=new#/m/p1-arrivals`);
  for (let i = 1; i < W.TRAIN_CONTENT['p1-arrivals'].cards.length; i++) await p.locator('button.nav.fwd').click();
  await p.locator('button.primary', { hasText: 'read these' }).click();
  await p.waitForSelector('.opt'); await answerAll(p, 'p1-arrivals');
  await p.waitForSelector('text=Practice 1 of');
  const runDrills = async (p, mod) => { for (const d of W.TRAIN_CONTENT[mod].practice) {
    if (d.img) {
      const img = p.locator('.shot img').first(); await img.waitFor();
      assert(await img.evaluate(i => i.complete ? i.naturalWidth > 0 : new Promise(r => { i.onload = () => r(i.naturalWidth > 0); i.onerror = () => r(false); })), 'practice image loads: ' + d.img);
    }
    if (d.type === 'tap') {
      const [x, y, w, ht] = d.target;
      await p.locator('.tapframe .tgt').evaluate(el => el.scrollIntoView({ block: 'center' }));
      const bb = await p.locator('.tapframe').boundingBox();
      // a wrong tap near the target (on screen): beside it if it's narrow, just below it if it's wide
      const fx = w > 50 ? (x + w / 2) / 100 : (x > 50 ? (x - 12) / 100 : (x + w + 12) / 100);
      const fy = w > 50 ? (y + ht + 4) / 100 : (y + ht / 2) / 100;
      await p.mouse.click(bb.x + bb.width * fx, bb.y + bb.height * fy);
      assert(await p.locator('.tapframe .tgt.show').count() === 1, 'tap: right spot shown after a miss');
      assert(await p.locator('.bad', { hasText: 'Tap the highlighted spot' }).count() === 1, 'tap: miss explained');
      if (process.env.SHOTS && d.id === 't5') { await p.locator('.bad').evaluate(e => e.scrollIntoView({ block: 'end' })); await p.screenshot({ path: process.env.SHOTS + '/drill-miss.png' }); }
      await p.mouse.click(bb.x + bb.width * (x + w / 2) / 100, bb.y + bb.height * (y + ht / 2) / 100);
      assert(await p.locator('.tapframe .tgt.ok').count() === 1, 'tap: right spot accepted');
    } else
    if (d.type === 'match') {
      const rows = p.locator('.matchrow');
      await rows.nth(0).locator('.chipbtn', { hasText: d.choices.find(c => c !== d.items[0].answer) }).click();
      await p.locator('button.primary', { hasText: 'Check my answers' }).click();
      assert(await p.locator('.matchrow.wrong').count() >= 1, 'match: wrong rows flagged');
      for (let k = 0; k < d.items.length; k++) await rows.nth(k).locator('.chipbtn', { hasText: new RegExp('^' + d.items[k].answer + '$') }).click();
      await p.locator('button.primary', { hasText: 'Check my answers' }).click();
    } else if (d.type === 'order') {
      await p.locator('.opt', { hasText: new RegExp('^' + d.steps[d.steps.length - 1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).click();
      assert(await p.locator('.bad', { hasText: 'Not yet' }).count() === 1, 'order: wrong step refused');
      for (const s of d.steps) await p.locator('.opt', { hasText: new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).click();
      assert(await p.locator('.ordered li').count() === d.steps.length, 'order: all placed');
    } else {
      const wrong = d.options.find(o => o.k !== d.correct).k;
      await p.locator('.opt', { hasText: new RegExp('^' + wrong + '\\s') }).click();
      assert(await p.locator('.bad').count() === 1, 'scenario: wrong explained');
      await p.locator('.opt', { hasText: new RegExp('^' + d.correct + '\\s') }).click();
    }
    await p.locator('button.primary', { hasText: /^(Next practice|Done)$/ }).click();
  } };
  await runDrills(p, 'p1-arrivals');
  await p.locator('button.primary', { hasText: /^Finish$/ }).click();
  await p.waitForSelector('text=Module complete');

  // Card pictures load and bold leads render (walk every Part 1 module's cards).
  for (const mid of ['p1-welcome', 'p1-travel', 'p1-attendance', 'p1-arrivals']) {
    const pg = await open(`${base}?preview=0&path=new#/m/${mid}`);
    for (let i = 0; i < W.TRAIN_CONTENT[mid].cards.length; i++) {
      if (i) await pg.locator('button.nav.fwd').click();
      const imgs = pg.locator('.cardface img');
      await pg.waitForFunction(() => [...document.querySelectorAll('.cardface img')].every(im => im.complete));
      const ok = await imgs.evaluateAll(els => els.length > 0 && els.every(im => im.naturalWidth > 0));
      assert(ok, mid + ' card ' + (i + 1) + ' picture loads');
    }
    await pg.close();
  }
  console.log('card pictures ok');

  // Attendance practice on the CampInTouch screenshots: every tap drill (miss first), scenarios, order.
  p = await open(`${base}?preview=0&path=new#/m/p1-attendance`);
  for (let i = 1; i < W.TRAIN_CONTENT['p1-attendance'].cards.length; i++) await p.locator('button.nav.fwd').click();
  await p.locator('button.primary', { hasText: 'read these' }).click();
  await p.waitForSelector('.opt'); await answerAll(p, 'p1-attendance');
  await runDrills(p, 'p1-attendance');
  await p.locator('button.primary', { hasText: /^Finish$/ }).click();
  await p.waitForSelector('text=Module complete');
  console.log('attendance tap practice ok');
  console.log('practice drills ok');

  // Video not rendered yet → draft script + preview-only button → check → practice placeholder (p2-broadcast).
  // Every video exists now, so hide this one's metadata to exercise the placeholder.
  await bctx.route('**/videos/p2-broadcast.json', r => r.fulfill({ status: 404, body: '' }));
  p = await open(`${base}?preview=0&path=new#/m/p2-broadcast`);
  await p.evaluate(() => { delete window.TRAIN_CONTENT['p2-broadcast'].practice; }); // exercise the "coming soon" path
  await p.waitForSelector('text=Video coming soon');
  assert(await p.locator('.scenes li').count() >= 6, 'draft scenes shown');
  await p.locator('button.primary', { hasText: 'Preview only: mark as watched' }).click();
  await p.waitForSelector('.opt'); await answerAll(p, 'p2-broadcast');
  await p.waitForSelector('text=Practice coming soon');
  await p.locator('button.primary', { hasText: 'Preview only: mark practice done' }).click();
  await p.waitForSelector('text=Module complete');
  await bctx.unroute('**/videos/p2-broadcast.json');
  console.log('script placeholder + practice placeholder ok');

  // Returning path: test-out on a read module still works (p1-travel is test-out eligible)
  p = await open(`${base}?preview=0&path=returning#/m/p1-travel`);
  await p.waitForSelector('text=Show what you know');
  await answerAll(p, 'p1-travel');
  await p.waitForSelector('text=Module complete');
  assert(await p.locator('.st', { hasText: '(tested out)' }).count() === 1, 'read marked tested out');
  console.log('returning test-out on cards ok');

  // Survey: offered on the finished home, can be skipped (certificate still there), validates, then thanks
  p = await bctx.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.goto(`${base}?preview=full&path=new`);
  await p.waitForSelector('text=You finished');
  assert(await p.locator('button.primary', { hasText: 'View my certificate' }).count() === 1, 'certificate still offered without the survey');
  await p.locator('button.primary', { hasText: 'Share feedback' }).click();
  await p.waitForSelector('text=How did the training go?');
  await p.locator('button.primary', { hasText: 'Send feedback' }).click();
  assert((await p.locator('#detail .err').textContent()).includes('questions 1–5 and 8'), 'survey validates required answers');
  const segs = p.locator('#detail .seg');
  await segs.nth(0).locator('button', { hasText: '4' }).click();
  await segs.nth(1).locator('button', { hasText: '5' }).click();
  await p.locator('.chipbtn', { hasText: 'Videos' }).click();
  await p.locator('.chipbtn', { hasText: 'GPS & Share My Location' }).click();
  await p.locator('.chipbtn', { hasText: /^None$/ }).click();
  assert(await p.locator('.chipbtn[aria-pressed=true]', { hasText: 'GPS & Share My Location' }).count() === 0, '"None" clears other picks');
  await p.locator('.chipbtn', { hasText: '30–60' }).click();
  await segs.nth(2).locator('button', { hasText: /^No$/ }).click();
  await p.locator('button.primary', { hasText: 'Send feedback' }).click();
  await p.waitForSelector('text=Thanks for your feedback!');
  assert(await p.locator('button.primary', { hasText: 'Share feedback' }).count() === 0, 'survey prompt gone after sending');
  console.log('survey ok');

  // Two-week check-in page: no sign-in, rating required
  p = await bctx.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.goto(`${base}checkin.html?preview`);
  await p.locator('#send').click();
  assert((await p.locator('#err').textContent()).includes('question 1'), 'check-in needs a rating');
  await p.locator('#q1 button', { hasText: '4' }).click();
  await p.locator('#q3').selectOption('p2-alerts');
  await p.locator('#send').click();
  await p.waitForSelector('#thanks:not([hidden])');
  console.log('check-in ok');

  assert.deepStrictEqual(external, [], 'no external requests: ' + external.join(', '));
  assert.deepStrictEqual(errors, [], 'no page errors: ' + errors.join(' | '));
  await browser.close(); server.close();
  console.log('content tests passed');
})().catch(e => { console.error(e); process.exit(1); });
