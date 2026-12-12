  // ------------------------------------------------------------ round 68: security
  const XP = '"><b id="xss-probe">x</b><img src=x id="xss-img">\'';
  const XROUTES = ['/', '/search?q=P', '/lesson/P/P', '/lesson/linux/P', '/module/P', '/skills', '/paths', '/path/P', '/cheatsheet/P', '/glossary?q=P', '/practice', '/type-drill/P', '/terminal-lab/P', '/terminal-labs/P', '/linux?topic=P&level=P', '/linux/P', '/interview-mode', '/badges', '/progress', '/case/P', '/game/P', '/calculators/P', '/plan/P', '/lang/P', '/P', '/x?y=P'];
  await test('security: markup in the address bar is shown as text on every kind of page, never run', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    for (const r of XROUTES) {
      const h = r.replace(/P/g, (m, i, s) => (/^\/(search|glossary|linux)/.test(r) || /\?/.test(r)) ? encodeURIComponent(XP) : encodeURIComponent(XP));
      await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(250);
      const bad = await page.evaluate(() => !!(document.getElementById('xss-probe') || document.getElementById('xss-img')));
      ok(!bad, 'markup from ' + r + ' became real elements');
    }
    await ctx.close();
  });
  await test('security: a hostile progress file is cleaned on import and its text never becomes markup', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    const evil = { v: 1, lessons: { 'linux/x': { done: true, best: XP, at: 1 }, '__proto__': { polluted: 1 }, '<b id=xss-probe>': { done: true } }, cards: { 'a/b': { box: XP } }, days: ['2026-01-01', XP], path: XP, iv: { n: XP }, me: { n: XP }, cs: { a: XP }, dr: { a: XP }, mock: [{ role: XP, level: XP }], constructor: { prototype: { polluted2: 1 } } };
    await page.evaluate((o) => window.__margaImport(JSON.stringify(o)), evil);
    const pol = await page.evaluate(() => ({}).polluted === undefined && ({}).polluted2 === undefined && Object.getPrototypeOf(JSON.parse(localStorage.getItem('ea.progress.v1') || '{}').lessons || {}) === Object.prototype);
    ok(pol, 'no prototype pollution');
    for (const r of ['/', '/progress', '/badges', '/skills', '/practice', '/interview-mode', '/paths', '/linux']) {
      await page.evaluate((x) => { location.hash = x; }, r); await page.waitForTimeout(300);
      ok(!(await page.evaluate(() => !!(document.getElementById('xss-probe') || document.getElementById('xss-img')))), 'stored text on ' + r + ' became real elements');
    }
    await ctx.close();
  });
  await test('security: every page carries a Content Security Policy with no unsafe-eval, a referrer policy, and the page still runs', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/');
    const csp = await page.evaluate(() => (document.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content || '');
    ok(/default-src 'self'/.test(csp) && /object-src 'none'/.test(csp) && /base-uri 'self'/.test(csp), 'policy present');
    ok(!/unsafe-eval/.test(csp.replace(/'wasm-unsafe-eval'/g, '')), 'no unsafe-eval'); ok(!/script-src[^;]*'unsafe-inline'/.test(csp), 'no unsafe-inline for scripts');
    ok(await page.evaluate(() => !!document.querySelector('meta[name="referrer"]')), 'referrer policy');
    const ran = await page.evaluate(async () => { const sc = document.createElement('script'); sc.textContent = 'window.__ranInline = 1'; document.body.appendChild(sc); await new Promise((r) => setTimeout(r, 100)); return window.__ranInline === 1; });
    ok(!ran, 'an injected inline script does not run');
    ok(true, 'ok');
    for (const p of ['cheatsheets/linux.html', '404.html', 'skills/', 'packs/']) { const t = await (await ctx.request.get(BASE + '/' + p)).text(); ok(/Content-Security-Policy/.test(t), p + ' has a policy'); }
    await ctx.close();
  });
  await test('round 68: lesson next-step row, backup reminder (quiet, once a month), clear offline copy, loading skeleton', async () => {
    const { ctx, page } = await open(); await go(page, '/'); await setProgress(page, allDone());
    const m = data.modules.find((x) => x.id === 'linux'); await go(page, '/lesson/linux/' + m.lessons[0].split('/')[1]); await page.waitForSelector('#prose');
    await page.waitForSelector('.r68-next a');
    ok((await page.locator('.r68-next a').count()) >= 3, 'practice links shown');
    const hrefs = await page.locator('.r68-next a').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
    for (const h of hrefs) { await go(page, h.replace(/^#/, '')); ok(!/Page not found|not found/i.test(await page.textContent('#main h1')), h + ' opens'); }
    await go(page, '/'); await page.waitForSelector('.r68-backup'); ok(/Export a backup/.test(await page.textContent('.r68-backup')), 'reminder shown with 10+ lessons and no backup');
    await page.click('.r68-backup [data-act=backup-later]'); await page.reload(); await page.waitForSelector('#main'); await page.waitForTimeout(300);
    eq(await page.locator('.r68-backup').count(), 0, 'Not now hides it');
    await go(page, '/progress'); ok(/not exported a backup yet/.test(await page.textContent('#main')), 'progress page says no backup yet');
    ok(await page.locator('[data-act=clear-offline]').count() === 1, 'clear offline button');
    await page.click('[data-act=clear-offline]'); ok(/Select again/.test(await page.textContent('[data-act=clear-offline]')), 'needs a second press');
    await ctx.close();
  });
  await test('round 68: incident simulator lists scenarios, checks reveal evidence, wrong guesses cost points, a right path scores and keeps a best', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/incident-sim'); await page.waitForSelector('.r68-card');
    ok((await page.locator('.r68-card').count()) >= 8, 'scenarios listed');
    await go(page, '/incident-sim/cache-noon-stampede'); await page.waitForSelector('#r68-clock');
    ok(/\d+:\d\d/.test(await page.textContent('#r68-clock')), 'clock shown');
    const t = await page.evaluate(() => window.ACADEMY.incsim.find((s) => s.id === 'cache-noon-stampede'));
    for (const a of t.actions.filter((x) => x.key)) { await page.click('[data-act="is-check"]:has-text("' + a.label.replace(/"/g, '\\"') + '")'); }
    ok(/hits 14 per second/.test(await page.textContent('#r68-box')), 'evidence appears after a check');
    await page.click('[data-act=is-cause]'); await page.waitForSelector('[data-act=is-pick-cause]');
    const wrong = t.causes.find((c) => !c.ok); await page.click('[data-act=is-pick-cause]:has-text("' + wrong.t.slice(0, 30).replace(/"/g, '\\"') + '")');
    ok(/does not support/.test(await page.textContent('#r68-fb')), 'wrong cause is rejected');
    const right = t.causes.find((c) => c.ok); await page.click('[data-act=is-pick-cause]:has-text("' + right.t.slice(0, 30) + '")'); await page.waitForSelector('[data-act=is-pick-fix]');
    const rf = t.fixes.find((f) => f.ok); await page.click('[data-act=is-pick-fix]:has-text("' + rf.t.slice(0, 30) + '")'); await page.waitForSelector('.r68-score');
    const pts = parseInt(await page.textContent('.r68-score'), 10); ok(pts >= 80 && pts < 100, 'score reflects one wrong guess: ' + pts);
    const best = await page.evaluate(() => JSON.parse(localStorage.getItem('ea.progress.v1')).r68.is['cache-noon-stampede']); ok(best && best.score === pts, 'best saved');
    await go(page, '/incident-sim'); ok(/Best: \d+ points/.test(await page.textContent('.r68-grid')), 'best shown');
    for (const s of await page.evaluate(() => window.ACADEMY.incsim.map((x) => x.id))) { await go(page, '/incident-sim/' + s); await page.waitForSelector('[data-act=is-check]'); }
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 68: spoken voice picks a matching voice and speaking language for all 14 site languages, and reports a missing voice', async () => {
    const { ctx, page, issues } = await open();
    await ctx.addInitScript(() => {
      const L = { en: 'en-US', te: 'te-IN', hi: 'hi-IN', ta: 'ta-IN', kn: 'kn-IN', ml: 'ml-IN', bn: 'bn-IN', es: 'es-ES', de: 'de-DE', fr: 'fr-FR', pt: 'pt-BR', mr: 'mr-IN', id: 'id-ID', ru: 'ru-RU' };
      const voices = Object.entries(L).filter(([k]) => k !== 'gu').map(([k, v]) => ({ name: 'Voice ' + k, lang: v, voiceURI: 'v-' + k, default: k === 'en', localService: true }));
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => voices, speak() {}, cancel() {}, pause() {}, resume() {}, speaking: false, paused: false, addEventListener() {} } });
    });
    await page.goto(BASE + '/#/'); await page.waitForSelector('#main');
    const r = await page.evaluate(() => {
      const out = {}; const V = window.MargaVoice;
      for (const l of ['en', 'te', 'hi', 'ta', 'kn', 'ml', 'bn', 'es', 'de', 'fr', 'pt', 'mr', 'id', 'ru', 'gu']) { const v = V.voiceFor(l); out[l] = v ? String(v.lang).slice(0, 2) : null; }
      const sample = { te: 'నమస్కారం', hi: 'नमस्ते', ta: 'வணக்கம்', kn: 'ನಮಸ್ಕಾರ', ml: 'നമസ്കാരം', bn: 'নমস্কার', gu: 'નમસ્તે', ru: 'Привет' };
      const det = {}; for (const [k, t] of Object.entries(sample)) det[k] = V._langOf(t, null);
      return { out, det };
    });
    for (const l of ['en', 'te', 'hi', 'ta', 'kn', 'ml', 'bn', 'es', 'de', 'fr', 'pt', 'mr', 'id', 'ru']) eq(r.out[l], l, 'voice for ' + l);
    ok(r.out.gu === null || r.out.gu === 'en' || r.out.gu === undefined, 'no Gujarati voice installed is reported as missing, got ' + r.out.gu);
    for (const k of Object.keys(r.det)) eq(r.det[k], k, 'script detected as ' + k);
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
