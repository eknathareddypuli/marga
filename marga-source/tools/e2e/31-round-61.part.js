  // ------------------------------------------------------------ round 61
  await test('round 61: daily puzzle: pick, check, result, streak, practice another', async () => {
    const { ctx, page } = await open({ motion: 'no-preference' }); await go(page, '/puzzle');
    const n = await page.locator('.pz-line').count(); ok(n >= 3, 'code lines shown (' + n + ')');
    await page.click('[data-act="pz-check"]'); ok(/Pick a line first/.test(await page.textContent('#toast')), 'asks to pick a line');
    const bug = await page.evaluate(() => { const D = window.ACADEMY.puzzles; const k = new Date(); const key = k.getFullYear() + '-' + ('0' + (k.getMonth() + 1)).slice(-2) + '-' + ('0' + k.getDate()).slice(-2); const m = key.split('-'); const dn = Math.floor(Date.UTC(+m[0], +m[1] - 1, +m[2]) / 86400000); return D[dn % D.length].bug; });
    await page.locator('.pz-line').nth(bug).click(); await page.click('[data-act="pz-check"]');
    ok(/Found it/.test(await page.textContent('#pz-body')), 'right line is accepted');
    ok(await page.locator('.cf-box').count() >= 1, 'a small celebration plays');
    ok(await page.locator('.pz-line:disabled').count() === n, 'lines lock after answering');
    eq((await page.textContent('#pz-stats')).replace(/\s+/g, ' ').match(/Puzzle streak ?(\d+)/)[1], '1', 'puzzle streak is 1');
    await page.reload(); await page.waitForSelector('#pz-body'); ok(/Found it/.test(await page.textContent('#pz-body')), 'answer is remembered after reload');
    await page.click('[data-act="pz-more"]'); ok(await page.locator('[data-act="pz-check"]').count() === 1, 'another puzzle is offered');
    await ctx.close();
  });
  await test('round 61: 30 day series: list, mark done, progress and transfer data', async () => {
    const { ctx, page } = await open(); await go(page, '/series');
    eq(await page.locator('.row').count(), 2, 'two series');
    await go(page, '/series/k8s-30');
    eq(await page.locator('.sr-day').count(), 30, 'thirty days');
    await page.locator('[data-act="sr-toggle"]').first().click();
    ok(/1 of 30 days done/.test(await page.textContent('#sr-count')), 'count updates');
    ok(await page.locator('.sr-day.done').count() === 1 && await page.locator('.sr-day.next').count() === 1, 'one done and a next day marked');
    const sr = await page.evaluate(() => JSON.parse(localStorage.getItem('ea.progress.v1')).sr);
    ok(sr && sr['k8s-30'] && sr['k8s-30']['1'] === 1, 'saved with progress so export and transfer carry it');
    await ctx.close();
  });
  await test('round 61: skill map shows every skill, fills with progress, and filters by path', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    await setProgress(page, allDone()); await go(page, '/map');
    eq(await page.locator('.mp-n').count(), data.modules.length, 'one box per skill');
    eq(await page.locator('.mp-n.done').count(), data.modules.length, 'all complete when everything is passed');
    await page.selectOption('#mp-path', 'devops'); ok(await page.locator('.mp-n').count() < data.modules.length, 'path filter narrows the map');
    await setProgress(page, emptyProgress()); await go(page, '/progress'); await go(page, '/map');
    ok(await page.locator('.mp-n.next').count() === 1, 'one next-up skill glows');
    ok(await page.locator('.mp-n.lock').count() > 0, 'locked skills are shown');
    await ctx.close();
  });
  await test('round 61: hero trust row and watch button, path stats with level, grouped menu', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    ok(await page.locator('.trust li').count() === 5, 'five trust items');
    ok(await page.locator('.hero-copy a[href="#/watch/kubernetes/debugging-kubernetes-workloads"]').count() === 1, 'watch a real run button');
    await go(page, '/paths'); ok(/Beginner|Intermediate|Advanced/.test(await page.locator('.row-lv').first().textContent()), 'row shows level');
    ok(/skills?/.test(await page.locator('.row-stat').first().textContent()), 'row shows skill count');
    await go(page, '/path/devops'); ok(/Level/.test(await page.textContent('.facts')), 'path page shows level');
    await go(page, '/watch/kubernetes/debugging-kubernetes-workloads'); ok(await page.locator('#main h1').count() >= 1, 'watch page opens');
    await ctx.close();
  });
