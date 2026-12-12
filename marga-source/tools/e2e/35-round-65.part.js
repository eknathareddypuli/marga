  // ------------------------------------------------------------ round 65
  const NEW65 = ['policy-as-code', 'k8s-autoscaling', 'k8s-dr', 'devsecops-pipeline', 'k8s-databases', 'cloud-networking', 'linux-perf'];
  await test('round 65: seven new skills exist with six lessons each and open', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/');
    const info = await page.evaluate((ids) => ids.map((id) => { const m = window.ACADEMY.modules.find((x) => x.id === id); return m ? [id, m.lessons.length] : [id, -1]; }), NEW65);
    for (const [id, n] of info) eq(n, 6, id + ' has six lessons');
    await setProgress(page, allDone());
    for (const id of NEW65) { await go(page, '/module/' + id); await page.waitForSelector('.jobs'); eq(await page.locator('.jobs > li').count(), 6, id + ' lists six lessons'); }
    await go(page, '/lesson/policy-as-code/kyverno-validate-mutate-and-generate'); await page.waitForSelector('#prose'); ok((await page.textContent('#prose')).length > 2500, 'lesson text renders');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 65: new tracks Cloud Security and AI Infrastructure list real skills', async () => {
    const { ctx, page } = await open(); await go(page, '/'); await setProgress(page, allDone());
    for (const [t, n] of [['cloud-security', 8], ['ai-infrastructure', 7]]) {
      await go(page, '/learning-tracks/' + t); await page.waitForSelector('.trk-st'); eq(await page.locator('.trk-st').count(), n, t + ' stages');
      ok(await page.locator('.trk-st a[href^="#/module/"]').count() >= n, t + ' stages link to skills');
    }
    await go(page, '/learning-tracks/cloud-security'); ok(/policy-as-code|Policy as code/i.test(await page.textContent('#main')), 'cloud security includes policy as code');
    await ctx.close();
  });
  await test('round 65: skill card page draws the card, name and theme change it, PNG downloads', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); const p = emptyProgress(); p.lessons = doneMap(MODS['linux'].lessons.slice(0, 2)); await setProgress(page, p);
    await go(page, '/module/linux'); await page.waitForSelector('#sc-entry'); await page.click('#sc-entry'); await page.waitForSelector('#sc-art svg');
    const t0 = await page.textContent('#sc-art svg'); ok(/2 of \d+ lessons passed/.test(t0), 'card shows lessons passed'); ok(/Not a certification/.test(t0), 'card says it is not a certification');
    ok(!/Eknatha Test/.test(t0), 'no name yet'); await page.fill('#sc-name', 'Eknatha Test'); ok(/Eknatha Test/.test(await page.textContent('#sc-art svg')), 'name appears on card');
    eq(await page.evaluate(() => JSON.parse(localStorage.getItem('ea.progress.v1')).skillcard.name), 'Eknatha Test', 'name saved locally only');
    const bg1 = await page.evaluate(() => document.querySelector('#sc-art svg rect').getAttribute('fill')); await page.selectOption('#sc-theme', 'dark');
    const bg2 = await page.evaluate(() => document.querySelector('#sc-art svg rect').getAttribute('fill')); ok(bg1 !== bg2, 'theme changes the card colours');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="sc-png"]')]); ok(/marga-skill-card-linux\.png$/.test(dl.suggestedFilename()), 'png file name');
    const path = await dl.path(); const sz = require('fs').statSync(path).size; ok(sz > 8000, 'png has content (' + sz + ' bytes)');
    const head = require('fs').readFileSync(path).slice(0, 8).toString('hex'); eq(head, '89504e470d0a1a0a', 'file is a PNG');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 65: skill cards list shows started skills only and handles an empty state and a bad id', async () => {
    const { ctx, page } = await open(); await go(page, '/skill-cards'); await page.waitForSelector('#main h1');
    ok(/not passed a lesson yet/.test(await page.textContent('#main')), 'empty state'); eq(await page.locator('.sc-grid a').count(), 0, 'no cards listed yet');
    const p = emptyProgress(); p.lessons = doneMap([MODS['linux'].lessons[0], MODS['git'].lessons[0]]); await setProgress(page, p); await go(page, '/skill-cards');
    eq(await page.locator('.sc-grid a').count(), 2, 'two started skills listed');
    await go(page, '/skill-card/not-a-skill'); ok(/Skill not found/.test(await page.textContent('#main')), 'bad id handled'); await ctx.close();
  });
  await test('round 65: skill card page fits a phone and passes accessibility checks in both themes', async () => {
    for (const theme of ['light', 'dark']) {
      const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, dark: theme === 'dark' });
      await go(page, '/'); const p = emptyProgress(); p.lessons = doneMap(MODS['kubernetes'].lessons.slice(0, 3)); await setProgress(page, p);
      for (const r of ['/skill-card/kubernetes', '/skill-cards']) {
        await go(page, r); await page.waitForSelector('#main h1');
        const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, theme + ' ' + r + ': page is ' + w + ' px too wide');
        await page.evaluate(AXE + '\n;0'); const v = (await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id + ' ' + x.nodes.length))); eq(v.length, 0, theme + ' ' + r + ' axe: ' + v.join(', '));
      }
      await ctx.close();
    }
  });
  await test('round 65: translated titles for the new skills show in Spanish and Tamil', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    for (const [lang, re] of [['es', /Política como código/], ['ta', /பாலிசி அஸ் கோட்/]]) {
      await page.evaluate((l) => localStorage.setItem('ea.lang', l), lang); await page.reload(); await page.waitForSelector('#main'); await go(page, '/module/policy-as-code'); await page.waitForTimeout(400);
      ok(re.test(await page.textContent('#main h1')), lang + ' title translated');
    }
    await ctx.close();
  });
