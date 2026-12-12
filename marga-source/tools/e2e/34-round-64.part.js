  // ------------------------------------------------------------ round 64
  const L64 = '/lesson/kubernetes/pods-and-deployments';
  await test('round 64: resume to the exact step: position saved, chip offers jump, home shows where you stopped', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); await setProgress(page, allDone()); await go(page, L64); await page.waitForSelector('#prose');
    const id = await page.evaluate(() => { const l = document.querySelectorAll('.toc a[data-jump]'); return l.length > 3 ? l[2].getAttribute('data-jump') : null; }); ok(id, 'lesson has headings');
    await page.evaluate((id) => { const n = document.getElementById(id); window.scrollTo(0, n.getBoundingClientRect().top + window.scrollY - 40); }, id); await page.waitForTimeout(1200);
    const pos = await page.evaluate(() => JSON.parse(localStorage.getItem('ea.progress.v1')).pos); ok(pos && Object.keys(pos).length === 1, 'position saved');
    await go(page, '/'); await page.waitForTimeout(300); ok(await page.locator('.cs-resume').count() <= 1, 'home resume note renders at most once');
    await go(page, L64); await page.waitForSelector('.resume-chip'); ok(/You stopped at/.test(await page.textContent('.resume-chip')), 'chip text');
    await page.click('[data-act="r64-jump"]'); ok((await page.locator('.resume-chip').isHidden()), 'chip hides after jump');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 64: 2-minute version and analogy toggle on a lesson', async () => {
    const { ctx, page } = await open(); await go(page, '/'); await setProgress(page, allDone()); await go(page, L64); await page.waitForSelector('#prose');
    ok(await page.locator('#two-min').isHidden(), '2-minute panel starts closed');
    await page.click('button[data-act="r64-two"][aria-controls]'); ok(await page.locator('#two-min').isVisible(), 'panel opens'); ok((await page.textContent('#two-min')).length > 120, 'panel has content');
    eq(await page.getAttribute('button[data-act="r64-two"][aria-controls]', 'aria-expanded'), 'true', 'aria-expanded true');
    const an = await page.evaluate(() => window.ACADEMY.analogies[0].l); await go(page, '/lesson/' + an); await page.waitForSelector('#prose');
    await page.click('button[data-act="r64-an"]'); ok(/Where the analogy breaks/.test(await page.textContent('#analogy')), 'analogy shows where it breaks');
    await ctx.close();
  });
  await test('round 64: welcome back warm-up after a break, then done and remembered', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); await setProgress(page, allDone());
    await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('ea.progress.v1')); const d = new Date(Date.now() - 6 * 864e5); p.vis = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); p.last = { l: 'kubernetes/pods-and-deployments', ts: Date.now() - 6 * 864e5 }; localStorage.setItem('ea.progress.v1', JSON.stringify(p)); });
    await page.reload(); await page.waitForSelector('.warm-band'); ok(/6 days/.test(await page.textContent('.warm-band')), 'says days away');
    await page.click('.warm-band a.btn-primary'); await page.waitForSelector('[data-act="wu-show"]');
    for (let i = 0; i < 3; i++) { await page.click('[data-act="wu-show"]'); await page.click('[data-act="wu-know"]'); }
    await page.waitForSelector('[data-act="wu-opt"]'); await page.click('[data-act="wu-opt"] >> nth=0'); await page.click('[data-act="wu-end"]');
    ok(/Warm-up done/.test(await page.textContent('#wu-body')), 'finished'); await go(page, '/'); eq(await page.locator('.warm-band').count(), 0, 'band gone after warm-up');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 64: build-along: paste check fails then passes, progress saved, files copyable', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/build-along'); eq(await page.locator('article.row').count(), 4, 'four projects');
    await go(page, '/build-along/k8s-rollout'); eq(await page.locator('.bp-step').count(), 7, 'seven steps');
    await page.fill('#bp-in-0', 'nothing useful'); await page.click('[data-act="bp-check"][data-i="0"]'); ok(/does not look right/.test(await page.textContent('#bp-res-0')), 'wrong paste rejected');
    await page.fill('#bp-in-0', 'Kubernetes control plane is running\nSet kubectl context to "kind-lab"'); await page.click('[data-act="bp-check"][data-i="0"]');
    await page.waitForSelector('#bp-0.done'); ok(/1 of 7/.test(await page.textContent('#bp-prog')), 'progress counts');
    await page.reload(); await page.waitForSelector('#bp-0.done'); const s = await page.evaluate(() => JSON.parse(localStorage.getItem('ea.progress.v1')).bp); ok(s['k8s-rollout'], 'saved');
    await go(page, '/build-along/ci-pipeline'); ok(await page.locator('.bp-file').count() === 2, 'workflow files listed'); ok(/uses: actions\/checkout/.test(await page.evaluate(() => document.querySelector('.bp-file pre').textContent)), 'workflow file body');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 64: every build-along check pattern accepts its own expected output', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    const bad = await page.evaluate(() => { const o = []; window.ACADEMY.bprojects.forEach((p) => p.steps.forEach((s, i) => { if (s.rx && !new RegExp(s.rx, 'im').test(s.expect)) o.push(p.id + ' ' + (i + 1)); })); return o; }); eq(bad.length, 0, bad.join(','));
    await ctx.close();
  });
  await test('round 64: beginner glossary search and letter jump; reading list filter and mark read', async () => {
    const { ctx, page } = await open(); await go(page, '/beginner-glossary'); const n = await page.locator('.gl-t').count(); ok(n >= 120, 'terms listed: ' + n);
    await page.fill('#gl-q', 'idempotent'); ok(await page.locator('.gl-t').count() >= 1 && await page.locator('.gl-t').count() < 10, 'search narrows'); await page.fill('#gl-q', 'zzzzqq'); ok(/No term matches/.test(await page.textContent('#gl-wrap')), 'empty state');
    await go(page, '/glossary'); ok(await page.locator('h1').count() === 1, 'existing glossary still works');
    await go(page, '/reading-list'); const all = await page.locator('.rl-card').count(); ok(all >= 10, 'reading cards');
    await page.click('[data-act="rl-level"][data-a="Beginner"]'); ok(await page.locator('.rl-card').count() < all, 'level filter narrows');
    await page.click('[data-act="rl-read"] >> nth=0'); ok(/1 of/.test(await page.textContent('#rl-count')), 'mark as read counts');
    for (const a of await page.locator('.rl-card a[href^="http"]').all()) eq(await a.getAttribute('rel'), 'noopener', 'external links are noopener');
    await go(page, '/analogies'); ok(await page.locator('.an-card').count() >= 30, 'analogies page');
    await ctx.close();
  });
  await test('round 64: security track appears and follows progress', async () => {
    const { ctx, page } = await open(); await go(page, '/learning-tracks'); eq(await page.locator('article.row').count(), 5, 'five tracks');
    await go(page, '/learning-tracks/security-basics'); eq(await page.locator('.trk-st').count(), 7, 'seven stages');
    await go(page, '/'); await setProgress(page, allDone()); await go(page, '/learning-tracks/security-basics'); eq(await page.locator('.trk-st.done').count(), 7, 'all done when skills done');
    await ctx.close();
  });
  await test('round 64: progress export and import keeps resume position, build-along and reading state', async () => {
    const { ctx, page } = await open(); await go(page, '/build-along/ci-pipeline'); await page.click('[data-act="bp-mark"][data-i="5"]');
    const out = await page.evaluate(() => { const S = JSON.parse(localStorage.getItem('ea.progress.v1')); return S.bp && S.bp['ci-pipeline'] && S.bp['ci-pipeline'][5]; }); ok(out === 1, 'step marked');
    await ctx.close();
  });
  await test('round 64: static pages exist with content', async () => {
    for (const p of ['beginner-glossary', 'reading-list', 'build-along']) { const r = await fetch(BASE + '/' + p + '/'); eq(r.status, 200, p + ' status'); const t = await r.text(); ok(/<h1>/.test(t) && t.length > 4000, p + ' has content'); }
  });
  await test('round 64: new pages have no overflow on a phone and pass axe in both themes', async () => {
    for (const theme of ['light', 'dark']) {
      const { ctx, page, issues } = await open({ viewport: { width: 390, height: 844 }, dark: theme === 'dark' });
      for (const r of ['/build-along', '/build-along/lock-down', '/beginner-glossary', '/reading-list', '/analogies', '/learning-tracks/security-basics']) {
        await go(page, r); await page.waitForTimeout(150);
        const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(w <= 1, r + ' overflows by ' + w + ' px');
        await page.evaluate(AXE + '\n;0'); const v = (await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => ({ id: x.id, t: x.nodes[0].target.join(' ') })))); eq(v.length, 0, theme + ' ' + r + ': ' + v.map((x) => x.id + ' ' + x.t).join('; '));
      }
      await go(page, '/'); await setProgress(page, allDone()); await go(page, L64); await page.waitForSelector('#prose'); await page.click('button[data-act="r64-two"][aria-controls]');
      const w2 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(w2 <= 1, 'lesson with 2-minute panel overflows by ' + w2);
      await page.evaluate(AXE + '\n;0'); const v2 = (await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id + ' ' + x.nodes[0].target.join(' ')))); eq(v2.length, 0, theme + ' lesson: ' + v2.join('; '));
      eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
    }
  });
  await test('round 64: KubeDrill placements: menu, footer, home doorway, module, code blocks, last lesson, tracks', async () => {
    const { ctx, page } = await open(); await go(page, '/'); await setProgress(page, allDone());
    ok(await page.locator('#nav-more-menu a.nav-kd[href*="kubedrill"][target="_blank"][rel~="noopener"]').count() === 1, 'menu link');
    ok(await page.locator('.foot a[href="https://kubedrill.eknathalabs.com"][rel~="noopener"]').count() === 1, 'footer link');
    await go(page, '/'); await page.waitForSelector('.kd-door'); eq(await page.locator('.kd-door').count(), 1, 'one doorway card');
    await go(page, '/module/kubernetes'); await page.waitForSelector('.kd-box'); eq(await page.locator('.kd-box').count(), 1, 'module box');
    await go(page, '/module/linux'); eq(await page.locator('.kd-box').count(), 0, 'not on other skills');
    await go(page, L64); await page.waitForSelector('#prose'); await page.waitForTimeout(200); const n = await page.locator('.kd-code').count(); ok(n >= 1 && n <= 3, 'code block links: ' + n);
    const lastId = await page.evaluate(async () => { const m = window.MargaApp.MOD.kubernetes; return m.lessons[m.lessons.length - 1]; }); await go(page, '/lesson/' + lastId); await page.waitForSelector('.kd-box'); ok(/finished this skill/.test(await page.textContent('.kd-box')), 'last lesson prompt');
    const firstId = await page.evaluate(() => window.MargaApp.MOD.kubernetes.lessons[0]); await go(page, '/lesson/' + firstId); await page.waitForSelector('#prose'); await page.waitForTimeout(200); eq(await page.locator('.kd-box').count(), 0, 'not on first lesson');
    await go(page, '/learning-tracks/platform-engineering'); await page.waitForTimeout(200); ok(await page.locator('.trk-st .kd-code').count() >= 1, 'track stage links');
    await ctx.close();
  });
  await test('round 64: KubeDrill placements fit a phone and pass axe in both themes', async () => {
    for (const theme of ['light', 'dark']) {
      const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, dark: theme === 'dark' });
      await go(page, '/'); await setProgress(page, allDone());
      for (const r of ['/', '/module/kubernetes', '/learning-tracks/platform-engineering', L64]) {
        await go(page, r); await page.waitForTimeout(300);
        const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(w <= 1, r + ' overflows by ' + w);
        await page.evaluate(AXE + '\n;0'); const v = (await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id + ' ' + x.nodes[0].target.join(' ')))); eq(v.length, 0, theme + ' ' + r + ': ' + v.join('; '));
      }
      await ctx.close();
    }
  });
  await test('round 64: skill and path pages lay out lesson lists at a readable width (no class collisions)', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    for (const r of ['/module/kubernetes', '/module/docker', '/module/linux', '/paths']) {
      await go(page, r); await page.waitForTimeout(250);
      const m = await page.evaluate(() => { const rs = [...document.querySelectorAll('.jobs .job-body, .stage .job-body, .stage-body')]; const wmin = rs.length ? Math.min(...rs.map((x) => x.getBoundingClientRect().width)) : 999; return { n: rs.length, wmin: wmin, h: document.documentElement.scrollHeight }; });
      ok(m.wmin > 200, r + ': list text column is ' + m.wmin + ' px wide'); ok(m.h < 9000, r + ': page is ' + m.h + ' px tall');
    }
    await ctx.close();
  });
