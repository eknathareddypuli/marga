  // Round 71: looks, calm page changes, completion moment, incident of the day, prefetch, scroll restore
  await test('r71: looks apply, force light or dark, persist, and keep the page free of axe errors', async () => {
    const { ctx, page } = await open();
    try {
      await go(page, '/');
      for (const [look, theme] of [['paper', 'light'], ['terminal', 'dark'], ['midnight', 'dark']]) {
        await page.click('[data-act=a11y]');
        await page.selectOption('#a11y-look', look);
        eq(await page.getAttribute('html', 'data-a-look'), look, look + ' attr');
        eq(await page.getAttribute('html', 'data-theme'), theme, look + ' forces ' + theme);
        const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        ok(bg && bg !== 'rgba(0, 0, 0, 0)', look + ' paints a background');
        await page.reload(); await page.waitForSelector('#main');
        eq(await page.getAttribute('html', 'data-a-look'), look, look + ' persists');
        for (const r of ['/', '/skills', '/lesson/' + FIRSTL]) {
        await go(page, r); await page.waitForSelector('#main h1');
        await page.evaluate(AXE + '\n;0');
        const bad = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'], runOnly: ['color-contrast'] })).violations.map((v) => v.nodes.slice(0, 2).map((n) => n.html.slice(0, 90)).join(' | ')));
        eq(bad.length, 0, look + ' contrast on ' + r + ': ' + bad.join(' ## '));
      }
      }
      await page.click('[data-act=a11y]');
      await page.selectOption('#a11y-look', 'standard');
      ok(!(await page.getAttribute('html', 'data-a-look')), 'standard removes the attr');
    } finally { await ctx.close(); }
  });
  
  await test('r71: page change animates only when motion is allowed', async () => {
    const { ctx, page } = await open({ motion: true });
    try {
      await go(page, '/');
      await page.evaluate(() => { window.__seen = false; new MutationObserver(() => { if (document.querySelector('#main').classList.contains('r71-in')) window.__seen = true; }).observe(document.querySelector('#main'), { attributes: true }); location.hash = '#/skills'; });
      await page.waitForTimeout(600);
      ok(await page.evaluate(() => window.__seen), 'enter class was applied');
      ok(!(await page.evaluate(() => document.querySelector('#main').classList.contains('r71-in'))), 'class removed after');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.evaluate(() => { window.__seen = false; location.hash = '#/today'; });
      await page.waitForTimeout(600);
      ok(!(await page.evaluate(() => window.__seen)), 'no class under reduced motion');
    } finally { await ctx.close(); }
  });
  
  await test('r71: incident of the day shows on Today with a working link', async () => {
    const { ctx, page } = await open();
    try {
      await go(page, '/today');
      await page.waitForSelector('.r71-inc');
      const id = await page.evaluate(() => window.__r71inc());
      const href = await page.getAttribute('.r71-inc a.btn-primary', 'href');
      eq(href, '#/incident-sim/' + id, 'link matches today');
      await page.click('.r71-inc a.btn-primary');
      await page.waitForFunction(() => location.hash.indexOf('#/incident-sim/') === 0);
    } finally { await ctx.close(); }
  });
  
  await test('r71: completion moment card renders, is a status region, and closes', async () => {
    const { ctx, page } = await open();
    try {
      await go(page, '/');
      const id = await page.evaluate(() => window.ACADEMY.modules[0].id);
      await page.evaluate((i) => window.__r71moment(i), id);
      await page.waitForSelector('.r71-moment');
      eq(await page.getAttribute('.r71-moment', 'role'), 'status', 'status role');
      ok(await page.locator('.r71-moment a[href="#/skills"]').count() === 1, 'skill tree link');
      await page.click('.r71-x');
      eq(await page.locator('.r71-moment').count(), 0, 'closes');
    } finally { await ctx.close(); }
  });
  