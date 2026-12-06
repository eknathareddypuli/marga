  // ------------------------------------------------------------ round 59: freshness and main-page ideas
  await test('round 59: freshness: no retired tool or old version in lessons, reviewed stamp, What changed', async () => {
    const fs = require('fs'), path = require('path');
    const F = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'freshness.json'), 'utf8'));
    ok(F.changes.length >= 5 && /^\d{4}-\d{2}-\d{2}$/.test(F.reviewed), 'freshness data');
    const all = Object.keys(data.lessons).map((k) => (data.lessons[k].html || '') + (data.lessons[k].text || '')).join('\n');
    ok(!/node:20/.test(all), 'no node:20'); ok(!/actions\/checkout@v4/.test(all), 'no checkout v4');
    const { ctx, page } = await open(); await go(page, '/changes');
    eq(await page.locator('.chg li').count(), F.changes.length, 'every change listed');
    ok(await page.locator('.foot-fresh').count() === 1, 'footer says when content was reviewed');
    await ctx.close();
  });
  await test('round 59: three-question path picker, library tabs, trust line, phone Continue bar', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    ok(await page.locator('.hero-by').count() === 0, 'no author line on the landing page (kept by design)');
    await page.click('[data-act="rq-open"]');
    ok(await page.locator('.rq-opt').count() >= 4, 'goal options');
    await page.locator('.rq-opt').first().click(); await page.locator('.rq-opt').nth(1).click(); await page.locator('.rq-opt').nth(0).click();
    ok(/weeks? at 2 hours/.test(await page.textContent('#rq-quiz')), 'plan states weeks at the chosen hours');
    ok(await page.locator('#rq-quiz a[href="#/placement"]').count() === 1, 'experienced answer offers the placement check');
    const tabs = page.locator('.lib-tabs .tab'); eq(await tabs.count(), 3, 'three library tabs');
    await tabs.nth(1).click(); ok(await page.locator('#lib-1').isVisible() && !(await page.locator('#lib-0').isVisible()), 'tab switches panel');
    await tabs.nth(1).press('ArrowRight'); ok((await tabs.nth(2).getAttribute('aria-selected')) === 'true', 'arrow keys move between tabs');
    await ctx.close();
    const m = await open({ viewport: { width: 390, height: 844 } }); await go(m.page, '/');
    await m.page.evaluate(() => window.scrollTo(0, 1500)); await m.page.waitForTimeout(400);
    ok(await m.page.locator('#cbar:not([hidden])').count() === 1, 'Continue bar shows after the hero scrolls away');
    await m.page.evaluate(() => window.scrollTo(0, 0)); await m.page.waitForTimeout(400);
    ok(await m.page.locator('#cbar[hidden]').count() === 1, 'and hides at the top');
    await m.ctx.close();
  });
  await test('round 59: search offers Go to entries', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    await page.keyboard.press('Control+k'); await page.fill('#sq', 'what changed'); await page.waitForSelector('#sres li');
    ok(/What changed/.test(await page.textContent('#sres')), 'What changed is findable');
    await ctx.close();
  });
