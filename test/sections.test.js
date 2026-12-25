// Sections tab: who takes each training section (all bus counselors, or new staff only).
// Run: PLAYWRIGHT_PATH=<playwright> node test/sections.test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), http = require('http'), assert = require('assert');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const plain = x => JSON.parse(JSON.stringify(x));

// ── Apps Script side ──────────────────────────────────────
const gs = vm.createContext({ console });
for (const f of ['Roster.gs', 'Api.gs', 'Dashboard.gs']) vm.runInContext(read('apps-script/' + f), gs);
const site = vm.createContext({ window: {} });
vm.runInContext(read('modules.js'), site);
const { TRAIN_MODULES, TRAIN_WHATSNEW } = site.window;
assert.deepStrictEqual(plain(gs.TRAIN_SECTIONS), plain(TRAIN_MODULES.map(m => [m.id, m.part, m.title])), 'TRAIN_SECTIONS matches modules.js');

const all = plain(gs.missingSectionRows_([]));
assert.strictEqual(all.length, TRAIN_MODULES.length);
assert.ok(all.every(r => r[2] === 'All bus counselors'), 'everything starts as All bus counselors');
assert.deepStrictEqual(plain(gs.newOnlyIds_(all)), []);
const row = (who, id) => ['Part 2', 'x', who, id];
assert.deepStrictEqual(plain(gs.newOnlyIds_([row('New staff only', 'p2-login'), row(' new staff only ', ' p2-gps '), row('', 'p2-games'),
  row('Nobody', 'p2-help'), row('New staff only', '')])), ['p2-login', 'p2-gps'], 'blank or unknown = everyone');
assert.strictEqual(gs.missingSectionRows_(all.slice(1)).length, 1, 'only the missing row is added');

const tabs = {};
gs.ss_ = () => ({ getSheetByName: n => tabs[n] || null });
assert.deepStrictEqual(plain(gs.readSectionRows_()), [], 'no tab yet = everyone takes everything');
tabs.Sections = { getLastRow: () => 2, getRange: () => ({ getValues: () => [row('New staff only', 'p2-login')] }) };
gs.verifySession_ = () => ({ staffId: 's1', displayName: 'Ann Adams', path: 'returning', bus: '7' });
gs.readConfig_ = () => ({ dueDate: '2027-06-19', whatsnew: [] });
gs.readProgress_ = () => [];
assert.deepStrictEqual(plain(gs.home_({})).newOnly, ['p2-login'], 'the site gets the marks');

// ── Dashboard counts agree with the site ──────────────────
vm.runInContext(read('apps-script/DashLogic.html').replace(/<\/?script>/g, '') + '\nthis.DashLogic = DashLogic;', site);
const sum = newOnly => site.DashLogic.summarize({ now: '2027-06-10T16:00:00.000Z', dueDate: '2027-06-19', progress: [], activity: {}, newOnly,
  staff: [{ staffId: 'n', name: 'New', path: 'new' }, { staffId: 'r', name: 'Ret', path: 'returning' }] },
  { modules: TRAIN_MODULES, whatsnew: TRAIN_WHATSNEW }).people.map(p => p.reqN);
const N = TRAIN_MODULES.filter(m => !m.bonus).length;
assert.deepStrictEqual(plain(sum(undefined)), [N, N + 1], 'older data without marks');
assert.deepStrictEqual(plain(sum(['p2-login', 'p1-welcome'])), [N, N - 1]);
console.log('sections logic: ok');

// ── The site in a browser ─────────────────────────────────
(async () => {
  const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
  const server = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  const open = async (q, sel) => { await p.goto('about:blank'); await p.goto(base + q); await p.waitForSelector(sel || '#home:not([hidden])'); };
  const required = () => p.locator('#progText').innerText();
  const MARK = '&newonly=p2-login,p1-welcome';

  await open('?preview=0&path=new' + MARK);
  assert.strictEqual(await required(), `0 of ${N} required`, 'new staff still get everything');
  await open('?preview=0&path=returning' + MARK);
  assert.strictEqual(await required(), `0 of ${N - 1} required`);
  await p.locator('button.partline', { hasText: 'Part 2' }).click();
  const list = await p.locator('#homeBody').innerText();
  assert.ok(!/logging in/.test(list) && /Bus Games/.test(list), 'marked section gone, others stay');
  if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'returning-marked.png') });

  await open('?preview=0&path=returning' + MARK + '#/m/whatsnew', '#detail:not([hidden])');
  const absence = p.locator('.wn', { hasText: 'Staff absence procedure' });
  assert.strictEqual(await absence.count(), 1, 'the change is still listed');
  assert.strictEqual(await absence.locator('button').count(), 0, 'no link to a section they do not have');
  assert.ok(await p.locator('.wn button').count() > 0, 'other links stay');
  await open('?preview=0&path=returning' + MARK + '#/m/p2-login');

  await open('?preview=full&path=returning' + MARK + '#/certificate', '.cert');
  assert.match(await p.locator('.cert').innerText(), new RegExp(`${N - 1} of ${N - 1}`));
  await open('?preview=full&path=returning' + MARK + '#/survey', '#sv6');
  const survey = await p.locator('#detail').innerText();
  assert.ok(!/logging in/.test(survey) && !/What's new since/.test(survey) && /Bus Games/.test(survey), 'survey lists only their sections');

  assert.deepStrictEqual(errors, []);
  await browser.close(); server.close();
  console.log('sections on the site: ok');
})().catch(e => { console.error(e); process.exit(1); });
