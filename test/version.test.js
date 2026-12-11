// Version check (top of index.html): a phone holding an older page refreshes once to the live version, and
// never loops. The server here serves a stale page first, like a phone's HTTP cache would.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = path.join(__dirname, '..');
const assert = (c, m) => { if (!c) { console.error('FAIL:', m); process.exit(1); } };
const live = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).v;
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(page.includes(`window.TRAIN_V = '${live}';`), 'index.html and version.json carry the same version (run scripts/bump-version.js)');
const tags = page.match(/<script src="[^"]+"/g) || [];
assert(tags.length >= 5 && tags.every(t => t.includes('?v=' + live)), 'every script tag carries ?v=' + live);
let stale = true, pageLoads = 0;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/' || p === '/index.html') {
    if (q.headers['cache-control'] !== 'no-cache' || !stale) pageLoads++;
    const body = stale ? page.replace(`window.TRAIN_V = '${live}';`, "window.TRAIN_V = 'old';") : page;
    if (q.headers['cache-control'] === 'no-cache') stale = false;   // the refresh fetch: from now on serve the live page
    r.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'max-age=600' }); return r.end(body);
  }
  const f = path.join(root, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch(); const p = await (await b.newContext()).newPage();
  await p.goto(base + '?preview=0&path=new');
  await p.waitForFunction(v => window.TRAIN_V === v, live, { timeout: 15000 });
  await p.waitForTimeout(1500);
  assert(await p.evaluate(() => window.TRAIN_V) === live, 'page refreshed to the live version');
  assert(!stale, 'the refresh asked the server for a fresh copy');
  const n = pageLoads; await p.waitForTimeout(1500);
  assert(pageLoads === n, 'no reload loop');
  console.log('version tests passed'); await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
