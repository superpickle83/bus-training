// Stage 8 dashboard: access rule, event folding, counts that reconcile with the T_ tabs, CSV safety,
// and the page itself rendered in a real browser with a stubbed google.script.run (no Google, no network).
// Run: PLAYWRIGHT_PATH=<playwright> [CHROME_PATH=<chrome>] node test/dashboard.test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

// ── Apps Script side (pure functions) ─────────────────────
const gs = vm.createContext({ console });
for (const f of ['apps-script/Roster.gs', 'apps-script/Api.gs', 'apps-script/Dashboard.gs']) vm.runInContext(read(f), gs);
const allowed = (e, l) => { gs.__e = e; gs.__l = l; return vm.runInContext('dashAllowed_(__e, __l)', gs); };
const LIST = 'boss@deerkilldaycamp.com, Second@DeerkillDayCamp.com';
assert.strictEqual(allowed('boss@deerkilldaycamp.com', LIST), true);
assert.strictEqual(allowed('SECOND@deerkilldaycamp.com', LIST), true, 'case-insensitive');
assert.strictEqual(allowed('other@deerkilldaycamp.com', LIST), false, 'camp account not on the list');
assert.strictEqual(allowed('boss@gmail.com', 'boss@gmail.com'), false, 'outside the camp domain, even if listed');
assert.strictEqual(allowed('', LIST), false, 'nobody signed in (public API deployment)');
assert.strictEqual(allowed('boss@deerkilldaycamp.com', ''), false, 'not configured');
assert.strictEqual(allowed('boss@deerkilldaycamp.com.evil.org', 'boss@deerkilldaycamp.com.evil.org'), false);

const EV = [
  ['s1', 'signin', '', '2027-06-01T13:00:00.000Z', ''],
  ['s1', 'open', '', '2027-06-01T13:00:05.000Z', ''],
  ['s1', 'step', 'p2-login', '2027-06-01T13:05:00.000Z', 'watch'],
  ['s1', 'answer', 'p2-login', '2027-06-01T13:06:00.000Z', 'q1:B:0'],
  ['s1', 'answer', 'p2-login', '2027-06-01T13:06:10.000Z', 'q1:A:1'],
  ['s1', 'open', '', '2027-06-03T13:00:00.000Z', ''],
  ['gone', 'open', '', '2027-06-04T13:00:00.000Z', ''],
  ['s1', 'practice', 'p2-games', '2027-06-01T13:10:00.000Z', 'a-games:2:1:0:95'],
  ['s1', 'practice', 'p2-games', '2027-06-02T13:05:00.000Z', 'a-games:0:0:0:40'],
];
gs.__ev = EV;
const act = vm.runInContext('dashActivity_(__ev, { s1: true })', gs);
assert.deepStrictEqual(Object.keys(act), ['s1'], 'removed people are left out');
assert.strictEqual(act.s1.visits, 2);
assert.strictEqual(act.s1.firstOpened, '2027-06-01T13:00:05.000Z');
assert.strictEqual(act.s1.lastActive, '2027-06-03T13:00:00.000Z');
assert.strictEqual(act.s1.lastSignin, '2027-06-01T13:00:00.000Z');
assert.deepStrictEqual(JSON.parse(JSON.stringify(act.s1.missed)), { 'p2-login:q1': 1 });
assert.strictEqual(act.s1.history[0].at, '2027-06-03T13:00:00.000Z', 'newest first');
assert.ok(act.s1.history.every(h => h.type !== 'answer'), 'answers are not listed as visits');
assert.deepStrictEqual(JSON.parse(JSON.stringify(act.s1.practice)), { 'p2-games:a-games': { misses: 2, hint: true, restarts: 0, secs: 95 } }, 'practice: the first run is kept');
assert.ok(act.s1.history.every(h => h.type !== 'practice'), 'practice rows are not listed as visits');

// practice_ API: validated, then one T_Events row.
{
  const logged = [];
  gs.verifySession_ = t => (t === 'good' ? { staffId: 's1' } : null);
  gs.logEvent_ = (...a) => logged.push(a);
  const call = r => { gs.__r = r; return JSON.parse(JSON.stringify(vm.runInContext('practice_(__r)', gs))); };
  assert.deepStrictEqual(call({ session: 'bad', moduleId: 'p2-games', drillId: 'a-games', misses: 0, restarts: 0, secs: 5 }), { ok: false, error: 'session' });
  for (const bad of [{ misses: -1 }, { misses: 100 }, { secs: 1.5 }, { restarts: 21 }, { drillId: 'A B' }, { moduleId: 'x' }])
    assert.strictEqual(call(Object.assign({ session: 'good', moduleId: 'p2-games', drillId: 'a-games', misses: 0, restarts: 0, secs: 5 }, bad)).error, 'bad_request');
  assert.deepStrictEqual(call({ session: 'good', moduleId: 'p2-games', drillId: 'a-games', misses: 3, hint: true, restarts: 1, secs: 120 }), { ok: true });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(logged)), [['s1', 'practice', 'p2-games', 'a-games:3:1:1:120']]);
}

// The dashboard never sends anonymous feedback times (they could be matched to activity).
const dashSrc = read('apps-script/Dashboard.gs');
assert.ok(!/fbModule[\s\S]{0,200}r\[0\]/.test(dashSrc), 'module ratings go out without their time');
assert.ok(!/fbSurvey[\s\S]{0,200}r\[0\]/.test(dashSrc), 'survey rows go out without their date');
assert.ok(/name: String\(r\[8\]\) === 'Yes'/.test(dashSrc), 'a survey name only when follow-up = Yes');

// ── Page logic ────────────────────────────────────────────
const page = vm.createContext({ window: {}, console });
vm.runInContext(read('modules.js'), page);
const logicSrc = read('apps-script/DashLogic.html').replace(/<\/?script>/g, '');
vm.runInContext(logicSrc + '\nthis.DashLogic = DashLogic;', page);
const { DashLogic } = page;
const catalog = { modules: page.window.TRAIN_MODULES, whatsnew: page.window.TRAIN_WHATSNEW };
const req = path => (path === 'returning' ? [catalog.whatsnew] : []).concat(catalog.modules).filter(m => !m.bonus);
const allSteps = (id, path) => req(path).flatMap(m => m.steps.map(step => ({ staffId: id, moduleId: m.id, step, status: 'done', testedOut: '', score: step === 'check' ? 100 : null, attempts: 1, completedAt: '' })));

const NOW = '2027-06-10T16:00:00.000Z';
const DATA = {
  now: NOW, dueDate: '2027-06-19',
  staff: [
    { staffId: 'a', name: 'Ann Adams', bus: '7', path: 'new' },
    { staffId: 'b', name: 'Bo Brown', bus: '64', path: 'returning', surveySubmitted: true },
    { staffId: 'c', name: 'Cy Cole', bus: '', path: 'new' },
    { staffId: 'd', name: 'Di Diaz', bus: '7', path: 'returning' },
  ],
  progress: [
    ...allSteps('a', 'new'),
    ...allSteps('b', 'returning').filter(r => !(r.moduleId === 'p2-help' && r.step === 'check')),
    { staffId: 'd', moduleId: 'whatsnew', step: 'read', status: 'done', testedOut: '', score: null, attempts: 0, completedAt: '' },
    { staffId: 'd', moduleId: 'p2-login', step: 'check', status: 'done', testedOut: '', score: 100, attempts: 1, completedAt: '' },
    { staffId: 'd', moduleId: 'p2-login', step: 'watch', status: 'done', testedOut: 'Yes', score: null, attempts: 0, completedAt: '' },
  ],
  activity: {
    a: { firstOpened: '2027-06-01T13:00:00.000Z', lastActive: '2027-06-09T13:00:00.000Z', lastSignin: '2027-06-01T13:00:00.000Z', visits: 4, history: [], missed: {},
      practice: { 'p2-games:a-games': { misses: 0, hint: false, restarts: 0, secs: 60 } } },
    b: { firstOpened: '2027-05-20T13:00:00.000Z', lastActive: '2027-06-08T13:00:00.000Z', lastSignin: '2027-05-20T13:00:00.000Z', visits: 3, history: [], missed: {} },
    d: { firstOpened: '2027-05-25T13:00:00.000Z', lastActive: '2027-06-01T13:00:00.000Z', lastSignin: '2027-05-25T13:00:00.000Z', visits: 1, history: [], missed: { 'p2-login:q2': 2 },
      practice: { 'p2-games:a-games': { misses: 2, hint: true, restarts: 0, secs: 90 }, 'p2-login:a-login': { misses: 0, hint: false, restarts: 0, secs: 30 } } },
  },
  fbModule: [{ moduleId: 'p2-gps', clear: 'No', comment: '=HYPERLINK("x")' }, { moduleId: 'p2-gps', clear: 'Yes', comment: '' }, { moduleId: 'p2-login', clear: 'Yes', comment: 'Easy' }],
  fbSurvey: [{ q1: 4, q2: 5, q3: 'Videos', q4: 'p2-gps,p2-games', q5: '30–60', q6: 'Radio codes', q7: '', followUp: 'Yes', name: 'Bo Brown' },
             { q1: 3, q2: 4, q3: 'Videos', q4: 'None', q5: 'Under 30 min', q6: '', q7: 'Shorter', followUp: 'No', name: '' }],
  fbCheckin: [{ date: '2027-07-12', q1: 4, q2: 'A camper got sick', q3: 'p2-whatif' }],
};
const S = DashLogic.summarize(DATA, catalog);
const by = id => S.people.find(p => p.staffId === id);
assert.strictEqual(by('a').status, 'finished');
assert.strictEqual(by('a').doneN, req('new').length);
assert.strictEqual(by('b').status, 'progress', 'one missing step keeps a module open');
assert.strictEqual(by('b').doneN, req('returning').length - 1);
assert.strictEqual(by('c').status, 'notstarted');
assert.strictEqual(by('d').status, 'progress');
assert.strictEqual(by('d').inactive, true, 'idle 9 days');
assert.strictEqual(by('b').inactive, false, 'idle 2 days');
assert.strictEqual(by('d').testedOutN, 1);
assert.strictEqual(by('d').openedWhatsNew, true);
assert.strictEqual(by('b').score, 100);
const c = S.counts;
assert.strictEqual(c.finished + c.progress + c.notstarted, c.total, 'every person is in exactly one status');
assert.deepStrictEqual([c.total, c.finished, c.progress, c.notstarted, c.inactive], [4, 1, 2, 1, 1]);
assert.deepStrictEqual([c.newPath, c.returning, c.newFinished, c.returningFinished, c.openedWhatsNew], [2, 2, 1, 0, 2]);
assert.strictEqual(S.daysLeft, 9);

assert.deepStrictEqual(DashLogic.view(S.people, 'all', 'lastActive').map(p => p.staffId), ['c', 'd', 'b', 'a'], 'never-active first, then oldest');
assert.deepStrictEqual(DashLogic.view(S.people, 'all', 'bus').map(p => p.staffId), ['a', 'd', 'b', 'c'], 'no bus last');
assert.deepStrictEqual(DashLogic.view(S.people, 'inactive', 'name').map(p => p.staffId), ['d']);
assert.deepStrictEqual(JSON.parse(JSON.stringify(DashLogic.reminders(S.people))), { notstarted: ['Cy Cole'], inactive: ['Di Diaz'] });

const F = DashLogic.feedback(DATA, catalog, c.finished);
assert.strictEqual(F.responseRate, 100, 'capped at 100%');
assert.strictEqual(F.prepared, 3.5);
assert.strictEqual(F.modules[0].id, 'p2-gps', 'most "Not really" + mentions first');
assert.strictEqual(F.modules[0].no + F.modules[0].mentions, 2);
assert.deepStrictEqual(F.followUps.map(x => x.name), ['Bo Brown']);

const PR = JSON.parse(JSON.stringify(DashLogic.practice(DashLogic.summarize(DATA, catalog).people)));
assert.deepStrictEqual(PR.map(r => r.moduleId + ':' + r.drillId), ['p2-games:a-games', 'p2-login:a-login'], 'hardest task first');
assert.deepStrictEqual(PR[0], { moduleId: 'p2-games', drillId: 'a-games', n: 2, firstTry: 50, avgMisses: 1, hint: 50, restarts: 0, medianSecs: 75 });

const csv = DashLogic.csv([['a', '=SUM(1)', 'x,y', 'say "hi"'], ['+1', '-2', '@me', 'ok']]);
assert.strictEqual(csv, `a,'=SUM(1),"x,y","say ""hi"""\r\n'+1,'-2,'@me,ok`, 'formula cells are neutralized');
console.log('dashboard logic: ok');

// ── The page in a browser ─────────────────────────────────
(async () => {
  const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
  const html = read('apps-script/DashboardPage.html')
    .replace(/<\?= siteBase \?>/g, '/site/')
    .replace(/<\?= new Date\(\)\.getTime\(\) \?>/g, '1')
    .replace("<?!= include_('DashLogic') ?>", read('apps-script/DashLogic.html'));
  assert.ok(!/<\?/.test(html), 'every template tag was filled');
  const stub = `<script>window.google = { script: { run: (function mk(ok, fail) { return {
    withSuccessHandler: f => mk(f, fail), withFailureHandler: f => mk(ok, f),
    dashboardData: () => setTimeout(() => window.__fail ? fail(new Error('not_allowed')) : ok(${JSON.stringify(DATA)}), 10) }; })() } };</script>`;
  const server = http.createServer((q, r) => {
    if (q.url === '/' || q.url.startsWith('/?')) { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(html.replace('<head>', '<head>' + stub)); }
    const f = path.join(root, q.url.replace(/^\/site\//, '/').split('?')[0]);
    if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': 'text/javascript' }); r.end(fs.readFileSync(f));
  }).listen(0);
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route(u => !u.href.startsWith(base), r => r.abort());
  await p.goto(base + '/');
  await p.waitForSelector('table tbody tr.p');
  const tile = async k => (await p.locator('.tile', { hasText: k }).first().locator('.v').innerText()).split(/\s/)[0];
  assert.strictEqual(await tile('Finished'), '1'); assert.strictEqual(await tile('Not started'), '1');
  assert.strictEqual(await tile('In progress'), '2'); assert.strictEqual(await tile('Inactive'), '1');
  assert.deepStrictEqual(await p.locator('tbody tr.p td:first-child b').allInnerTexts(), ['Cy Cole', 'Di Diaz', 'Bo Brown', 'Ann Adams']);
  assert.match(await p.locator('#due').innerText(), /9 days left/);
  if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'dash-people.png'), fullPage: true });

  await p.locator('.tile', { hasText: 'Not started' }).click();
  assert.deepStrictEqual(await p.locator('tbody tr.p td:first-child b').allInnerTexts(), ['Cy Cole']);
  await p.locator('.chip', { hasText: 'All' }).click();
  await p.locator('.chip', { hasText: 'By bus' }).click();
  assert.deepStrictEqual(await p.locator('tr.group').allInnerTexts(), ['Bus 7 · 1 of 2 finished', 'Bus 64 · 0 of 1 finished', 'No bus yet · 0 of 1 finished']);

  await p.locator('tr.p', { hasText: 'Di Diaz' }).click();
  const drawer = p.locator('#drawer');
  await drawer.waitFor();
  assert.match(await drawer.innerText(), /missed 2 times/);
  assert.match(await drawer.innerText(), /tested out/);
  assert.match(await drawer.innerText(), /Play today’s Bus Games — 2 wrong tries, opened the hint/, 'person panel lists practice that took extra tries');
  if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'dash-person.png') });
  await p.keyboard.press('Escape');
  assert.strictEqual(await p.locator('#drawer').count(), 0);

  await p.click('#tabPractice');
  await p.waitForSelector('text=Practice tasks, hardest first');
  assert.deepStrictEqual(await p.locator('main tbody tr td:nth-child(2)').allInnerTexts(), ['Play today’s Bus Games', 'Sign in to your bus']);
  assert.match(await p.locator('main tbody tr').first().innerText(), /50%/);

  await p.click('#tabFeedback');
  await p.waitForSelector('text=Modules that need work');
  const fbText = await p.locator('main').textContent();
  assert.match(fbText, /Bo Brown/);
  assert.match(fbText, /HYPERLINK/, 'comments shown as plain text');
  assert.strictEqual(await p.locator('main a[href*="x"]').count(), 0, 'comments never become links or markup');
  if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'dash-feedback.png'), fullPage: true });

  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Export module ratings (CSV)')]);
  const got = fs.readFileSync(await dl.path(), 'utf8');
  assert.match(got, /'=HYPERLINK/, 'exported formula is neutralized');

  await p.evaluate(() => { window.__fail = true; }); await p.click('#refresh');
  await p.waitForSelector('text=this account isn’t allowed');
  assert.deepStrictEqual(errors, []);
  await browser.close(); server.close();
  console.log('dashboard page: ok');
})().catch(e => { console.error(e); process.exit(1); });
