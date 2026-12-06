#!/usr/bin/env node
/* Fails when lesson text mentions an out-of-date tool or version without saying it is retired.
 * Rules live in src/freshness.json ("watch"). Run: node tools/freshness.js */
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'src');
const F = JSON.parse(fs.readFileSync(path.join(SRC, 'freshness.json'), 'utf8'));
const bad = [];
(function walk(d) {
  for (const n of fs.readdirSync(d)) {
    const p = path.join(d, n);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.md$/.test(n)) {
      const t = fs.readFileSync(p, 'utf8');
      for (const w of F.watch) {
        const m = t.match(new RegExp(w.re, 'i'));
        if (m && !(w.ok !== 'NEVER' && new RegExp(w.ok, 'i').test(t))) bad.push(path.relative(SRC, p) + ': "' + m[0] + '" (' + w.why + ')');
      }
    }
  }
})(path.join(SRC, 'content'));
if (!/^\d{4}-\d{2}-\d{2}$/.test(F.reviewed)) bad.push('freshness.json: reviewed must be YYYY-MM-DD');
if (bad.length) { console.error('Outdated content:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('freshness ok: ' + F.watch.length + ' rules, reviewed ' + F.reviewed);
