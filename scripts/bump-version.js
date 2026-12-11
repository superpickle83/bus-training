#!/usr/bin/env node
// Gives the site a new version so phones stop using a cached copy (GitHub Pages lets browsers keep files ~10 min).
// Rewrites window.TRAIN_V and every ?v= on the script tags in index.html, and version.json, which the page checks
// on every open (see the top of index.html). Run by the pre-commit hook (scripts/install-hooks.sh); safe to run by hand.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const d = new Date(), pad = n => String(n).padStart(2, '0');
const v = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
const idx = path.join(root, 'index.html');
let html = fs.readFileSync(idx, 'utf8');
const before = html;
html = html.replace(/window\.TRAIN_V = '[^']*';/, `window.TRAIN_V = '${v}';`)
  .replace(/(<script src="[^"?]+\.js)(\?v=[^"]*)?(")/g, `$1?v=${v}$3`);
if (html === before || !html.includes(`window.TRAIN_V = '${v}'`)) { console.error('bump-version: index.html markers not found'); process.exit(1); }
fs.writeFileSync(idx, html);
fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ v }) + '\n');
console.log('bump-version:', v);
