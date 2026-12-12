  // ------------------------------------------------------------ round 68
  await test('round 68: K3s and caching modules open, list five lessons, render a lesson with code, and show in the cheat sheet list', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); await setProgress(page, allDone());
    for (const id of ['k3s-edge', 'caching']) {
      const m = data.modules.find((x) => x.id === id); ok(m, id + ' exists'); eq(m.lessons.length, 5, id + ' lessons');
      await go(page, '/module/' + id); await page.waitForSelector('#main h1');
      ok(await page.locator('a[href*="#/lesson/' + id + '/"]').count() >= 5, id + ' lesson links');
      await go(page, '/lesson/' + id + '/' + m.lessons[0].split('/')[1]); await page.waitForSelector('#main h1'); await page.waitForTimeout(800); ok(await page.locator('#prose').count() > 0, (await page.textContent('#main')).slice(0, 200));
      ok(await page.locator('#prose').innerText().then((t) => t.length > 1500), id + ' lesson has body');
      await go(page, '/cheatsheet/' + id); await page.waitForSelector('.code pre');
      ok(await page.locator('.code pre').count() >= 6, id + ' sheet code blocks');
      ok(data.drills.filter((d) => d.module === id).length >= 5 && data.games.filter((g) => g.module === id).length >= 1, id + ' drills and game');
    }
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
