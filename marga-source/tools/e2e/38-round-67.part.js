  // ------------------------------------------------------------ round 67
  await test('round 67: speed drills list groups, accept a correct answer in any flag order, count misses, and keep a best', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/type-drill'); ok(await page.locator('.r67-cat').count() >= 7, 'groups listed');
    await go(page, '/type-drill/all'); await page.waitForSelector('#r67-in');
    for (let i = 0; i < 10; i++) {
      await page.waitForSelector('#r67-in');
      const ex = await page.evaluate(() => { const t = document.querySelector('.r67-task').textContent; const it = window.ACADEMY.typedrill.find((x) => x.task === t); return it.ex; });
      if (i === 0) { await page.fill('#r67-in', 'zzz'); await page.keyboard.press('Enter'); ok(/Not quite/.test(await page.textContent('#r67-fb')), 'wrong answer says so'); }
      if (i === 1) { await page.click('[data-act="td-show"]'); ok(/counts as a miss/.test(await page.textContent('#r67-fb')), 'show answer counts as a miss'); }
      await page.fill('#r67-in', '  ' + ex.replace(/ /g, '   ') + ' '); await page.keyboard.press('Enter');
    }
    await page.waitForSelector('.r67-score'); ok(/8 of 10 right on the first try \(80%\)/.test(await page.textContent('.r67-score')), await page.textContent('.r67-score'));
    const o = await page.evaluate(() => JSON.parse(localStorage.getItem('ea.progress.v1')).r67.td.all); ok(o && o.acc === 80 && o.ms > 0, 'best saved');
    await go(page, '/type-drill'); ok(/Best: .* 80% first try/.test(await page.textContent('.r67-grid')), 'best shown');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 67: capstone tickets are listed, hints stay locked until three checks, then unlock', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); const caps = await page.evaluate(() => window.ACADEMY.termlabs.filter((l) => /^cap-/.test(l.id)).map((l) => l.id)); eq(caps.length, 7, 'seven capstone tickets');
    await go(page, '/terminal-labs/multi'); ok(/Capstone \| Advanced/.test(await page.textContent('#main')), 'marked as capstone in the list');
    await go(page, '/terminal-lab/cap-ticket-backup'); await page.waitForSelector('#tl-hint'); await page.waitForFunction(() => document.querySelector('#tl-out') && /Simulated terminal/.test(document.querySelector('#tl-out').textContent));
    ok(await page.isDisabled('#tl-hint'), 'hint locked at the start'); ok(/unlock after 3 checks/.test(await page.textContent('#tl-hint')), 'says why');
    for (let i = 0; i < 3; i++) { await page.click('#tl-check'); await page.waitForFunction((n) => document.querySelectorAll('#tl-res .drill-res').length === 1 && /checks? passed|All checks/.test(document.querySelector('#tl-res').textContent), null); await page.waitForTimeout(150); }
    ok(!(await page.isDisabled('#tl-hint')), 'hint unlocked after three checks'); await page.click('#tl-hint'); eq(await page.locator('#tl-hints li').count(), 1, 'first hint shown');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
