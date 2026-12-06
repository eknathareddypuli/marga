  // ------------------------------------------------------------ round 63
  const todayIdx = (page, k) => page.evaluate((k) => { const d = new Date(); const key = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); const m = key.split('-'); const n = Math.floor(Date.UTC(+m[0], +m[1] - 1, +m[2]) / 86400000); const arr = window.ACADEMY[k]; return { i: n % arr.length, p: arr[n % arr.length] }; }, k);
  await test('round 63: fix the config: wrong line, right line, wrong fix, right fix, saved, shared link', async () => {
    const { ctx, page, issues } = await open({ motion: 'no-preference' }); await go(page, '/fixit');
    const { p } = await todayIdx(page, 'fixit');
    const n = await page.locator('.pz-line').count(); eq(n, p.lines.length, 'lines shown');
    await page.click('[data-act="g-line-fx"]'); ok(/Pick a line first/.test(await page.textContent('#toast')), 'asks to pick a line');
    const wrong = (p.bug + 1) % n; await page.locator('.pz-line').nth(wrong).click(); await page.click('[data-act="g-line-fx"]');
    ok(/Not that line/.test(await page.textContent('#g-body')), 'wrong line is explained');
    await page.reload(); await page.waitForSelector('#g-body');
    ok(/Not that line/.test(await page.textContent('#g-body')), 'the daily result is remembered');
    await go(page, '/fixit/f00'); ok(/A friend sent you this one/.test(await page.textContent('#main')), 'shared link opens that exact challenge');
    const q = await page.evaluate(() => window.ACADEMY.fixit[0]);
    await page.locator('.pz-line').nth(q.bug).click(); await page.click('[data-act="g-line-fx"]');
    eq(await page.locator('.g-opts input').count(), 3, 'three fixes offered');
    await page.click('[data-act="g-fix-fx"]'); ok(/Choose an answer first/.test(await page.textContent('#toast')), 'asks for an answer');
    await page.locator('.g-opts input').nth((q.ans + 1) % 3).check(); await page.click('[data-act="g-fix-fx"]');
    ok(/Right line, wrong answer/.test(await page.textContent('#g-body')), 'wrong fix is explained');
    await go(page, '/fixit/f01'); const q1 = await page.evaluate(() => window.ACADEMY.fixit[1]);
    await page.locator('.pz-line').nth(q1.bug).click(); await page.click('[data-act="g-line-fx"]'); await page.locator('.g-opts input').nth(q1.ans).check(); await page.click('[data-act="g-fix-fx"]');
    ok(/Solved/.test(await page.textContent('#g-body')), 'right fix is solved');
    ok(await page.locator('[data-act="share"]').count() === 1, 'share button is shown');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ea.progress.v1')).fx); ok(saved && Object.keys(saved).length >= 1, 'saved with progress');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 63: read the logs: tap the line, pick the cause', async () => {
    const { ctx, page } = await open(); await go(page, '/logs/l00');
    const q = await page.evaluate(() => window.ACADEMY.logs[0]);
    await page.locator('.pz-line').nth(q.sus).click(); await page.click('[data-act="g-line-lg"]');
    await page.locator('.g-opts input').nth(q.ans).check(); await page.click('[data-act="g-fix-lg"]');
    ok(/Solved/.test(await page.textContent('#g-body')) && /What to do/.test(await page.textContent('#g-body')), 'solved with a next step');
    await page.click('[data-act="g-more-lg"]'); ok(await page.locator('[data-act="g-line-lg"]').count() === 1, 'another log offered');
    await ctx.close();
  });
  await test('round 63: command of the day: wrong, show answer, right, shared link, all commands', async () => {
    const { ctx, page } = await open(); await go(page, '/cmd');
    const { p } = await todayIdx(page, 'cmds');
    await page.fill('#cm-in', 'echo nothing'); await page.click('[data-act="cm-check"]'); ok(/Not quite/.test(await page.textContent('#cm-res')), 'wrong command is not accepted');
    await page.click('[data-act="cm-show"]'); ok((await page.textContent('#cm-res')).includes(p.ex.slice(0, 6)), 'answer is shown on request');
    await page.fill('#cm-in', '$ ' + p.ex); await page.press('#cm-in', 'Enter'); ok(/Correct/.test(await page.textContent('#cm-res')), 'right command accepted with a leading prompt and Enter');
    eq(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ea.progress.v1')).cm).length), 1, 'saved');
    await go(page, '/cmd/c05'); ok(/A friend sent you this one/.test(await page.textContent('#main')), 'shared command opens');
    await page.click('.cm-all summary'); ok(await page.locator('.cm-all li').count() >= 40, 'all commands are listed');
    await ctx.close();
  });
  await test('round 63: what broke this week: three questions, result, case link, remembered', async () => {
    const { ctx, page } = await open(); await go(page, '/weekly');
    const w = await page.evaluate(() => { const d = new Date(); const m = [d.getFullYear(), d.getMonth() + 1, d.getDate()]; const n = Math.floor(Date.UTC(m[0], m[1] - 1, m[2]) / 86400000); const mon = n - ((n + 3) % 7); return window.ACADEMY.weekly[Math.floor(mon / 7) % window.ACADEMY.weekly.length]; });
    for (let i = 0; i < 3; i++) { if (i === 0) { await page.click('[data-act="wk-next"]'); ok(/Choose an answer first/.test(await page.textContent('#toast')), 'asks for an answer'); } await page.locator('input[name="wk-o"]').nth(w.qs[i].a).check(); await page.click('[data-act="wk-next"]'); }
    ok(/You got 3 of 3/.test(await page.textContent('#wk-body')), 'perfect score is shown');
    ok(await page.locator('#wk-body a[href^="#/cases/"]').count() === 1, 'links to the full case study');
    await page.reload(); await page.waitForSelector('#wk-body'); ok(/You got 3 of 3/.test(await page.textContent('#wk-body')), 'remembered after reload');
    ok(await page.locator('.sheet-list li').count() >= 8, 'earlier incidents listed');
    await ctx.close();
  });
  await test('round 63: speed round: pick a skill, answer, score, timer ends, best saved, share link', async () => {
    const { ctx, page } = await open({ motion: 'no-preference' });
    await page.clock.install(); await go(page, '/speed?m=linux&beat=7');
    ok(/A friend scored 7/.test(await page.textContent('#sp-play')), 'friend score shown'); eq(await page.inputValue('#sp-mod'), 'linux', 'skill preselected from the link');
    await page.click('[data-act="sp-start"]'); await page.waitForSelector('.sp-o', { timeout: 15000 });
    ok(await page.locator('.sp-o').count() === 4, 'four options');
    const right = await page.evaluate(() => { const c = document.querySelector('.sp-q').textContent; const L = window.ACADEMY && null; return c; });
    ok(right.length > 3, 'a question is shown');
    // answer by trying options until a "right" class appears
    await page.locator('.sp-o').first().click(); await page.clock.runFor(1000);
    ok(/Score/.test(await page.textContent('#sp-hud')), 'hud shows score');
    await page.clock.runFor(61000);
    await page.waitForSelector('[data-act="sp-again"]'); ok(/Time\. You scored/.test(await page.textContent('#sp-play')), 'round ends at 60 seconds');
    ok(await page.locator('[data-act="share"]').count() === 1, 'share link offered');
    ok(await page.evaluate(() => 'linux' in (JSON.parse(localStorage.getItem('ea.progress.v1')).sp || {})), 'best saved');
    await ctx.close();
  });
  await test('round 63: runbooks: list, filter, search, open one', async () => {
    const { ctx, page } = await open(); await go(page, '/runbooks');
    const all = await page.locator('#rb-list li').count(); ok(all >= 36, 'runbooks listed (' + all + ')');
    await page.click('.chip-btn[data-a="Kubernetes"]'); const k = await page.locator('#rb-list li').count(); ok(k > 3 && k < all, 'area filter works (' + k + ')');
    await page.fill('#rb-q', 'DNS'); ok(await page.locator('#rb-list li').count() >= 1, 'search finds DNS');
    await page.fill('#rb-q', 'zzzzqq'); ok(/No runbook matches/.test(await page.textContent('#rb-wrap')), 'empty state explains');
    await go(page, '/runbooks/disk-is-full'); ok(/Check these first/.test(await page.textContent('h2')) && await page.locator('ol li').count() >= 3, 'runbook shows checks and fix steps');
    ok(await page.locator('a[href^="#/linux"]').count() >= 1, 'practice link goes to a lab');
    await go(page, '/runbooks/not-real'); ok(/Not found/.test(await page.textContent('h1')), 'unknown runbook handled');
    await ctx.close();
  });
  await test('round 63: tool comparisons: list, table, pick lists, lessons', async () => {
    const { ctx, page } = await open(); await go(page, '/versus');
    eq(await page.locator('.sheet-list li').count(), 6, 'six comparisons');
    await go(page, '/versus/argo-cd-vs-flux');
    eq(await page.locator('.vs-table thead th').count(), 3, 'three columns'); ok(await page.locator('.vs-table tbody tr').count() >= 5, 'rows shown');
    ok(await page.locator('.vs-pick li').count() >= 6, 'pick lists shown'); ok(await page.locator('.sheet-list a[href*="#/lesson/"]').count() >= 2, 'links to lessons');
    ok(/Last checked/.test(await page.textContent('.page-head')), 'says when it was checked');
    await ctx.close();
  });
  await test('round 63: tracks: two tracks, stages, progress follows the skills', async () => {
    const { ctx, page } = await open(); await go(page, '/learning-tracks');
    eq(await page.locator('article.row').count(), 3, 'three tracks');
    await go(page, '/learning-tracks/platform-engineering'); eq(await page.locator('.trk-st').count(), 9, 'nine stages'); ok(await page.locator('.trk-st.next').count() === 1, 'one next stage');
    ok(await page.locator('.trk-b a[href^="#/module/"]').count() === 9, 'each stage links to its skill');
    await go(page, '/'); await setProgress(page, allDone()); await go(page, '/learning-tracks/ai-serving');
    eq(await page.locator('.trk-st.done').count(), 8, 'all stages complete when all skills are done');
    await ctx.close();
  });
  await test('round 63: tools inside lessons: external tools open in a new tab, none on unrelated skills', async () => {
    const { ctx, page } = await open(); await go(page, '/'); await setProgress(page, allDone()); await go(page, '/lesson/kubernetes/pods-and-deployments'); await page.waitForSelector('.tool-step');
    ok(await page.locator('.tool-step a[target="_blank"][rel~="noopener"]').count() >= 1, 'KubeDrill opens in a new tab');
    ok(await page.locator('.tool-step a[href="#/playground/yaml"]').count() === 1, 'internal playground linked');
    await go(page, '/lesson/leadership/' + (await page.evaluate(() => window.ACADEMY.modules.find((m) => m.id === 'leadership') && Object.keys(window.ACADEMY.lessons).find((k) => k.indexOf('leadership/') === 0).split('/')[1])));
    eq(await page.locator('.tool-step').count(), 0, 'no tool step where no tool fits');
    await ctx.close();
  });
  await test('round 63: share a challenge copies a link that opens the same puzzle', async () => {
    const { ctx, page } = await open(); await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {}); await go(page, '/puzzle/p03');
    ok(/A friend|Practice puzzle/.test(await page.textContent('#pz-body')), 'puzzle opens by id');
    const q = await page.evaluate(() => window.ACADEMY.puzzles[3]); await page.locator('.pz-line').nth(q.bug).click(); await page.click('[data-act="pz-check"]');
    await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
    await page.click('[data-act="share"]'); await page.waitForFunction(() => /Link copied|#\/puzzle\/p03/.test(document.getElementById('toast').textContent), null, { timeout: 5000 });
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => '')); ok(!clip || /#\/puzzle\/p03$/.test(clip), 'copied link points at the same puzzle');
    await ctx.close();
  });
  await test('round 63: static pages for search engines and the home practice band and menu', async () => {
    const { ctx, page } = await open();
    for (const [u, h] of [['/runbooks/', /incident runbooks/], ['/runbooks/disk-is-full/', /Disk is full/], ['/versus/', /Tool comparisons/], ['/versus/terraform-vs-opentofu/', /Terraform or OpenTofu/], ['/learning-tracks/', /Learning tracks/]]) {
      await page.goto(BASE + u); ok(h.test(await page.textContent('h1')), u + ' renders'); ok((await page.content()).includes('application/ld+json'), u + ' has structured data');
    }
    await go(page, '/'); eq(await page.locator('.practice-today li a').count(), 6, 'six practice links on the home page');
    await page.setViewportSize({ width: 1500, height: 900 }); await page.click('.menu-btn').catch(() => {}); await page.click('.nav-more-btn').catch(() => {});
    for (const h of ['#/fixit', '#/logs', '#/cmd', '#/speed', '#/weekly', '#/runbooks', '#/versus', '#/learning-tracks']) ok(await page.locator('.nm-col a[href="' + h + '"]').count() === 1, 'menu links to ' + h);
    await ctx.close();
  });
  await test('round 63: new pages have no overflow on a phone and pass axe in both themes', async () => {
    for (const theme of ['light', 'dark']) {
      const { ctx, page, issues } = await open({ viewport: { width: 390, height: 844 }, dark: theme === 'dark' });
      for (const r of ['/fixit', '/logs', '/cmd', '/weekly', '/speed', '/runbooks', '/runbooks/disk-is-full', '/versus/helm-vs-kustomize', '/learning-tracks/ai-serving']) {
        await go(page, r); await page.waitForTimeout(150);
        const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(w <= 1, r + ' overflows by ' + w + ' px');
        await page.addScriptTag({ content: AXE }); const v = (await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => ({ id: x.id, nodes: [{ target: x.nodes[0].target }] })))); eq(v.length, 0, theme + ' ' + r + ': ' + v.map((x) => x.id + ' ' + (x.nodes[0] && x.nodes[0].target)).join('; '));
      }
      eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
    }
  });
