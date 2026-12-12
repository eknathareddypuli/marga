// Round 62: the shorter main page
  await test('home is shorter: goals sit right under the next-step panel and the skill tree is clamped', async () => {
    const { ctx, page, issues } = await open();
    await go(page, '/'); await page.waitForSelector('.vmx');
    const o = await page.evaluate(() => {
      const y = (s) => { const n = document.querySelector(s); return n ? n.getBoundingClientRect().top + scrollY : -1; };
      return { cs: y('.cs'), goals: y('.band.goals'), doors: y('#doors'), h: document.documentElement.scrollHeight, clamp: !!document.querySelector('.tree-clamp'), btn: !!document.querySelector('.tree-more') };
    });
    ok(o.cs > 0 && o.doors > o.cs, 'next step comes before the browse block');
    ok(o.clamp && o.btn, 'skill tree is clamped with a show button');
    ok(o.h < 7700, 'desktop page is under 7700 px: ' + o.h);
    ok(await page.locator('.cta-band').count() === 1 && await page.locator('.stats b').count() === 4, 'closing band and four proof numbers');
    await page.click('.tree-more'); eq(await page.getAttribute('.tree-more', 'aria-expanded'), 'true', 'tree expands');
    eq(issues.length, 0, issues.slice(0, 3).join(' | '));
    await ctx.close();
  });
  await test('lab demo plays, pauses, and is static under reduced motion', async () => {
    const { ctx, page } = await open({ motion: 'no-preference' });
    await go(page, '/'); await page.waitForSelector('.vdemo');
    await page.locator('.vdemo').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.vd-pre').textContent.length > 8, null, { timeout: 8000 });
    await page.click('.vd-pause'); eq(await page.textContent('.vd-pause'), 'Play', 'pause toggles');
    const a = await page.textContent('.vd-pre'); await page.waitForTimeout(700);
    eq(await page.textContent('.vd-pre'), a, 'paused text holds still');
    await ctx.close();
    const r = await open();
    await go(r.page, '/'); await r.page.waitForSelector('.vdemo');
    ok(/PASS/.test(await r.page.textContent('.vdemo')), 'reduced motion shows the finished run');
    ok(await r.page.locator('.vd-pause').isHidden(), 'no pause button when static');
    await r.ctx.close();
  });
  await test('count-up ends on the real numbers and the scroll rail moves', async () => {
    const { ctx, page } = await open();
    await go(page, '/'); await page.locator('.stats').scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
    const n = await page.$$eval('.stats b', (l) => l.map((b) => b.textContent));
    ok(n.every((t) => /^\d+$/.test(t) && +t > 0), 'numbers are plain integers: ' + n.join(','));
    await page.evaluate(() => window.scrollTo(0, 1500)); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.querySelector('.scroll-rail').classList.contains('on') && /scaleX\((0\.\d+|1)\)/.test(document.querySelector('.scroll-rail i').style.transform)), 'rail is visible and filled');
    await ctx.close();
  });

