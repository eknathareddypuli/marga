  /* The service worker saves the core on install and the rest in the background; wait until every file is saved. */
  const swWarm = async (page) => {
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      const ask = () => new Promise((res) => { const on = (e) => { if (e.data && e.data.type === 'status') { navigator.serviceWorker.removeEventListener('message', on); res(e.data); } }; navigator.serviceWorker.addEventListener('message', on); reg.active.postMessage({ type: 'status' }); });
      reg.active.postMessage({ type: 'warm' });
      for (let i = 0; i < 200; i++) { const s = await ask(); if (s.cached >= s.total) return; await new Promise((r) => setTimeout(r, 300)); }
      throw new Error('offline copy did not finish');
    });
  };
  // ------------------------------------------------------------ offline
  await test('service worker installs and the site works offline after one visit', async () => {
    const { ctx, page } = await open({ sw: true });
    await page.goto(BASE + '/');
    await page.waitForSelector('#main h1');
    await swWarm(page);
    await page.reload(); await page.waitForSelector('#main h1');
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('#main h1', { timeout: 8000 });
    ok(/Learn to fix production/.test(await page.textContent('#main h1')), 'home renders offline');
    await page.goto(BASE + '/cheatsheets/docker.html');
    ok(/Docker/.test(await page.title()), 'cheat sheet page available offline');
    await page.goto(BASE + '/never-saved-page.html');
    ok(/not saved on this device/i.test(await page.textContent('h1')), 'an unsaved page shows the offline page, not an error');
    await page.goto(BASE + '/#/module/linux'); await page.waitForSelector('#main h1');
    await nav(page, '/lesson/' + allLessons[0]); await page.waitForSelector('#prose h2');
    ok(await page.locator('#prose h2').count() >= 4, 'a lesson opens offline');
    await ctx.setOffline(false);
    await ctx.close();
  });

  // ------------------------------------------------------------ every page: errors, git, overflow, structure
  const unlockedAll = () => { const p = emptyProgress(); p.lessons = doneMap(allLessons); return p; };
  for (const vp of [{ name: 'desktop', viewport: { width: 1280, height: 900 } }, { name: 'mobile', viewport: { width: 390, height: 844 } }]) {
    await test(`all ${allLessons.length} lessons, modules and views render cleanly on ${vp.name}`, async () => {
      const { ctx, page, issues } = await open({ viewport: vp.viewport });
      await go(page, '/');
      await setProgress(page, unlockedAll());
      const routes = ['/', '/paths', ...data.paths.live.map((p) => `/path/${p.id}`), ...data.modules.map((m) => `/module/${m.id}`), '/cheatsheets', ...Object.keys(data.sheets).map((s) => `/cheatsheet/${s}`), '/review', '/labs', '/progress', '/interview', '/practice', '/cases', '/architecture', ...data.arch.map((a) => `/architecture/${a.id}`), '/calculators', '/drills', ...data.modules.map((m) => `/drills/${m.id}`), '/interview/mock', '/flashcards', '/today', '/daily', '/glossary', '/glossary/inode', '/placement', '/skills', '/build-path', '/build-path/interview', '/testout/git', '/playground/go', '/playground/hcl', '/playground/sql', '/skill-lab', ...['header', 'description', 'secret', 'script', 'size', 'scratch'].map((x) => `/skill-lab/${x}`), '/explainers', ...EXPL_IDS.map((x) => `/explainers/${x}`), '/subnet', '/playground/yaml', '/playground/python', '/games', '/reading', '/license', '/capstones', '/badges', '/badge-check', '/badge/stage-linux', '/badge/stage-ansible', '/badge/path-devops', '/badge/path-devsecops', '/walkthroughs', ...data.walkthroughs.map((w) => `/walkthrough/${w.id}`), ...data.games.map((g) => `/game/${g.id}`), ...data.capstones.map((c) => `/capstone/${c.id}`), ...allLessons.map((l) => `/lesson/${l}`)];
      const problems = [];
      for (const r of routes) {
        await nav(page, r);
        await page.waitForSelector('#main h1');
        const info = await page.evaluate(() => ({
          h1: document.querySelectorAll('#main h1').length,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          text: document.body.innerText,
          emptyBtn: [...document.querySelectorAll('button')].filter((b) => !((b.textContent || '').trim() || b.getAttribute('aria-label'))).length,
          imgNoAlt: [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length,
          hash: location.hash
        }));
        if (info.hash !== '#' + r) problems.push(`${r}: ended at ${info.hash}`);
        if (info.h1 !== 1) problems.push(`${r}: ${info.h1} h1 elements`);
        if (info.overflow > 1) problems.push(`${r}: horizontal overflow ${info.overflow}px`);
        if (/\bgit(ops|leaks|ea)/i.test(info.text)) problems.push(`${r}: mentions git`);
        if (info.emptyBtn) problems.push(`${r}: ${info.emptyBtn} unnamed buttons`);
        if (info.imgNoAlt) problems.push(`${r}: image without alt`);
        if (/undefined|\[object Object\]|NaN/.test(info.text)) problems.push(`${r}: shows undefined/NaN/[object Object]`);
        if (r.startsWith('/lesson/')) {
          const l = data.lessons[r.slice(8)];
          const h2 = await page.locator('#prose h2').count();
          if (h2 < 4) problems.push(`${r}: only ${h2} sections`);
          if (!(await page.locator('#qstart').count())) problems.push(`${r}: no quiz start button`);
          if (!(await page.locator('#card').count())) problems.push(`${r}: no flashcards`);
          void l;
        }
      }
      eq(problems.length, 0, '\n' + problems.slice(0, 25).join('\n'));
      eq(issues.length, 0, issues.slice(0, 5).join(' | '));
      await ctx.close();
    });
  }

  await test('mobile navigation menu opens and links work', async () => {
    const { ctx, page } = await open({ viewport: { width: 390, height: 844 } });
    await page.goto(BASE + '/');
    await page.waitForSelector('#main h1');
    ok(!(await page.isVisible('#topnav a[data-nav="paths"]')), 'nav hidden before opening');
    await page.click('[data-act="menu"]');
    ok(await page.isVisible('#topnav a[data-nav="paths"]'), 'nav visible after opening');
    eq(await page.getAttribute('[data-act="menu"]', 'aria-expanded'), 'true', 'aria-expanded');
    await page.click('#topnav a[data-nav="cheatsheets"]');
    await page.waitForSelector('#sheet-list');
    ok(!(await page.isVisible('#topnav a[data-nav="paths"]')), 'menu closes after navigation');
    await ctx.close();
  });


  await test('round 73: install saves only the core; the rest is saved in the background; saved files are not re-checked on every request', async () => {
    const { ctx, page } = await open({ sw: true });
    const sw = await (await page.request.get(BASE + '/sw.js')).text();
    const list = (n) => JSON.parse(new RegExp('const ' + n + ' = (\\[.*\\]);').exec(sw)[1]);
    const core = list('CORE'), rest = list('REST');
    ok(!core.some((u) => /assets\/lessons\//.test(u)) && rest.some((u) => /assets\/lessons\//.test(u)), 'lesson chunks are saved in the background');
    ok(core.includes('offline.html') && core.includes('assets/data.js'), 'offline page and data are in the core');
    const bytes = async (a) => { let t = 0; for (const u of a) { const r = await page.request.get(BASE + '/' + (u === './' ? '' : u)); if (r.ok()) t += (await r.body()).length; } return t; };
    const cb = await bytes(core), rb = await bytes(rest);
    ok(cb < 20e6 && cb < rb, 'core is ' + Math.round(cb / 1e6) + ' MB and the background part is ' + Math.round(rb / 1e6) + ' MB');
    ok(!/no-cache/.test(sw), 'saved files are not re-validated on every request');
    await go(page, '/'); await page.evaluate(() => navigator.serviceWorker.ready);
    await swWarm(page);
    await go(page, '/install'); await page.waitForSelector('#inst-off .inst-state');
    ok(/Offline: ready/.test(await page.textContent('#inst-off')), 'the install page says ready once everything is saved');
    await ctx.close();
  });

  await test('round 73: design review marks real flaws and sound choices, explains each, and remembers the best score', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/design-review'); await page.waitForSelector('.prac li');
    eq(await page.locator('.prac li').count(), data.dreview.length, 'every review is listed'); ok(data.dreview.length >= 8, 'eight or more reviews');
    const r = data.dreview[0]; await nav(page, '/design-review/' + r.id); await page.waitForSelector('.dr-item');
    eq(await page.locator('.dr-item').count(), r.statements.length, 'every statement shows');
    for (const s of r.statements.filter((x) => x.flaw)) await page.locator('.dr-item', { hasText: s.text }).locator('input').check();
    await page.click('[data-act=dr-check]'); await page.waitForSelector('#dr-out .result');
    ok(new RegExp(r.statements.length + ' of ' + r.statements.length + ' judged correctly').test(await page.textContent('#dr-out')), 'all flaws ticked gives full marks');
    eq(await page.locator('.dr-item.dr-ok').count(), r.statements.length, 'every statement is marked correct');
    ok((await page.locator('.dr-res').first().textContent()).length > 40, 'each statement has a reason');
    await nav(page, '/design-review'); ok(/Best score/.test(await page.textContent('.prac')), 'best score is remembered');
    await nav(page, '/design-review/' + r.id);
    await page.click('[data-act=dr-check]'); ok(!/^0 of/.test(await page.textContent('#dr-out')), 'a result shows with nothing ticked');
    eq(issues.filter((x) => !/goatcounter|abacus/i.test(x)).length, 0, issues.join(' | ')); await ctx.close();
  });

  await test('round 73: prove it needs three labs done after the start, with no solution shown and at most one hint', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/prove'); await page.waitForSelector('.prac li');
    ok(await page.locator('.prac li').count() >= 10, 'skills with a practical are listed');
    await nav(page, '/prove/linux'); await page.waitForSelector('.pv');
    eq(await page.locator('.pv .steps li').count(), 3, 'three labs'); ok(/not a certification/i.test(await page.textContent('#main')), 'says it is self-reported');
    const ids = await page.$$eval('.pv .steps a', (as) => as.map((a) => a.getAttribute('href').split('/').pop()));
    await page.click('[data-act=pv-start]'); await page.waitForSelector('[data-act=pv-refresh]');
    const set = async (tl, start) => { const p = emptyProgress(); p.pv = { linux: { start } }; p.tl = tl; await setProgress(page, p); await nav(page, '/prove/linux'); await page.waitForSelector('.pv'); };
    const good = {}; ids.forEach((i) => (good[i] = { l: '2099-01-01', d: '2099-01-01', h: 1, s: 0 }));
    await set(Object.assign({}, good, { [ids[0]]: { l: '2099-01-01', d: '2099-01-01', h: 0, s: 1 } }), '2000-01-01');
    ok(!/Passed on/.test(await page.textContent('.pv')), 'a shown solution does not count');
    await set(Object.assign({}, good, { [ids[1]]: { l: '2099-01-01', d: '2099-01-01', h: 3, s: 0 } }), '2000-01-01');
    ok(!/Passed on/.test(await page.textContent('.pv')), 'too many hints do not count');
    await set(Object.assign({}, good, { [ids[2]]: { l: '1999-01-01', d: '1999-01-01', h: 0, s: 0 } }), '2000-01-01');
    ok(!/Passed on/.test(await page.textContent('.pv')), 'a lab done before the start does not count');
    await set(good, '2000-01-01');
    ok(/Passed on/.test(await page.textContent('.pv')), 'three clean labs pass'); ok(/not a certification/i.test(await page.textContent('#pv-proof')), 'the summary says it is not a certification');
    eq(issues.filter((x) => !/goatcounter|abacus/i.test(x)).length, 0, issues.join(' | ')); await ctx.close();
  });

  await test('round 73: size and speed budget on an emulated low-end phone (4x slower CPU, 360 px wide)', async () => {
    const zlib = require('zlib'), fs = require('fs'), path = require('path');
    const D = process.env.DIST || path.join(__dirname, '..', '..', 'dist');
    const sw = fs.readFileSync(path.join(D, 'sw.js'), 'utf8');
    const core = JSON.parse(/const CORE = (\[.*\]);/.exec(sw)[1]);
    let gz = 0; for (const u of core) { const f = path.join(D, u === './' ? 'index.html' : u); if (fs.existsSync(f) && fs.statSync(f).isFile()) gz += zlib.gzipSync(fs.readFileSync(f)).length; }
    ok(gz < 4.6e6, 'first visit downloads ' + (gz / 1e6).toFixed(2) + ' MB compressed (budget 4.6 MB)');
    const { ctx, page } = await open({ viewport: { width: 360, height: 740 } });
    const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const t0 = Date.now(); await page.goto(BASE + '/'); await page.waitForSelector('#main h1'); const ms = Date.now() - t0;
    ok(ms < 12000, 'home page ready in ' + ms + ' ms with a 4x slower CPU (budget 12000 ms)');
    eq(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) <= 1, true, 'no sideways scrolling at 360 px');
    await ctx.close();
  });
