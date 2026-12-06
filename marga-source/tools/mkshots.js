/* Regenerates the real screenshots shown on the home page (src/app/shots/*.webp).
   Usage: node tools/build.js && node tools/mkshots.js   (needs playwright chromium and python3 with Pillow) */
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require('playwright');
const DIST = path.join(__dirname, '..', 'dist'), OUT = path.join(__dirname, '..', 'src', 'app', 'shots'), TMP = '/tmp/mkshots';
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gz': 'application/gzip', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((req, res) => { let f = path.join(DIST, decodeURIComponent(req.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(b); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const BASE = 'http://localhost:' + srv.address().port;
  const b = await chromium.launch();
  async function page(w, h, progress) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'no-preference' });
    await ctx.addInitScript(() => { localStorage.setItem('ea.tour', '1'); localStorage.setItem('ea.me', JSON.stringify({ n: 'Asha', c: 0, a: 'i' })); });
    const p = await ctx.newPage(); await p.goto(BASE + '/#/'); await p.waitForTimeout(1500);
    await p.evaluate((mode) => {
      const A = window.ACADEMY, o = { v: 1, lessons: {}, cards: {}, days: [], path: 'devops', iv: {} };
      const d = new Date(); for (let i = 4; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); o.days.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')); }
      const mods = A.paths.live.find((p) => p.id === 'devops').modules; let n = 0;
      Object.keys(A.lessons).forEach((k) => { const m = A.lessons[k].module; if (mode === 'all' || mods.indexOf(m) < (mode === 'some' ? 6 : 0)) o.lessons[k] = { done: true, best: 100, at: 1, attempts: 1 }; });
      localStorage.setItem('ea.progress.v1', JSON.stringify(o));
    }, progress);
    await p.reload(); await p.waitForTimeout(1200); return { ctx, p };
  }
  const shot = async (loc, name) => { await loc.screenshot({ path: path.join(TMP, name + '.png') }); };
  // 1 real Linux lab
  { const { ctx, p } = await page(1280, 820, 'none'); await p.evaluate(() => { location.hash = '#/linux/disk-full'; });
    await p.click('#vm-start');
    await p.waitForFunction(() => /machine is running/i.test((document.querySelector('#vm-status') || {}).textContent || ''), null, { timeout: 180000 });
    await p.waitForTimeout(1500); await p.click('#vm-term'); await p.waitForTimeout(400);
    for (const c of ['df -h /var/log/app', 'ls -lh /var/log/app']) { await p.keyboard.type(c, { delay: 30 }); await p.keyboard.press('Enter'); await p.waitForTimeout(1800); }
    const bb = await p.locator('.vm-right').boundingBox(); await p.screenshot({ path: path.join(TMP, 'lab.png'), clip: { x: bb.x - 8, y: bb.y - 6, width: bb.width + 16, height: 400 } }); await ctx.close(); }
  { const _ = 0; }

  // 2 a diagram in break mode
  { const { ctx, p } = await page(1000, 900, 'all'); await p.evaluate(() => { location.hash = '#/lesson/agent-platforms/agent-architectures-loops-memory-and-limits'; });
    await p.waitForSelector('.dg .jr-bar'); await p.click('[data-act="jr-break"]'); await p.locator('.dg-node').nth(2).click(); await p.waitForTimeout(2200);
    await p.locator('.dg').first().scrollIntoViewIfNeeded(); { const f = await p.locator('.dg .dg-stage').first().boundingBox(), r = await p.locator('.dg .jr-bar').first().boundingBox(); await p.screenshot({ path: path.join(TMP, 'diagram.png'), clip: { x: f.x, y: f.y, width: f.width, height: r.y + r.height - f.y + 6 } }); } await ctx.close(); }
  // 3 the lantern path and Today card
  { const { ctx, p } = await page(1100, 900, 'some'); await p.waitForSelector('.lp-track'); await p.waitForTimeout(800);
    await p.evaluate(() => { const t = document.querySelector('#lp-track'); t.scrollLeft = 0; });
    await shot(p.locator('.lp'), 'path'); await shot(p.locator('.cs'), 'today'); await ctx.close(); }
  await b.close(); srv.close();
  const py = `from PIL import Image\nimport sys\nfor n in ['lab','diagram','path','today']:\n    im=Image.open('${TMP}/'+n+'.png').convert('RGB'); w=900; im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS); im.save('${OUT}/'+n+'.webp','WEBP',quality=72,method=6); print(n, im.size)\n`;
  fs.writeFileSync(TMP + '/c.py', py); console.log(cp.execSync('python3 ' + TMP + '/c.py').toString());
  for (const f of fs.readdirSync(OUT)) console.log(f, fs.statSync(path.join(OUT, f)).size);
})();
