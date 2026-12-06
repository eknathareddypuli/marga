  // ------------------------------------------------------------ round 60
  await test('round 60: new skills, incident cases and the keeping-up lesson exist', async () => {
    for (const id of ['cilium-ebpf', 'ai-serving-k8s', 'delivery-tooling']) {
      const m = data.modules.find((x) => x.id === id); ok(m && m.lessons.length >= 6, id + ' has lessons');
      ok(data.interview.filter((q) => q.module === id).length >= 5, id + ' has interview questions');
    }
    ok(!!data.lessons['k8s-lifecycle/keeping-up-release-rhythm-and-what-changed-in-2026'], 'keeping-up lesson');
    ok(data.cases.filter((c) => c.year === 2026).length >= 6, 'at least six 2026 case studies');
  });
  await test('round 60: static pages: error pages with FAQ data, comparison, sitemap', async () => {
    const fs = require('fs'), path = require('path');
    const errs = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'errors.json'), 'utf8'));
    ok(errs.length >= 12, 'twelve error pages');
    const root = process.env.DIST || path.join(__dirname, '..', 'dist');
    for (const x of errs) {
      const h = fs.readFileSync(path.join(root, 'errors', x.id, 'index.html'), 'utf8');
      ok(/"@type":"FAQPage"/.test(h) && /<h1>/.test(h), x.id + ' has FAQ data');
    }
    ok(fs.existsSync(path.join(root, 'compare', 'index.html')), 'comparison page');
    const sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
    ok(/\/errors\/crashloopbackoff\//.test(sm) && /\/compare\//.test(sm), 'sitemap lists them');
  });
  await test('round 60: transfer code moves progress between devices without an account', async () => {
    const a = await open(); await go(a.page, '/');
    await setProgress(a.page, allDone());
    await go(a.page, '/progress');
    await a.page.click('[data-act="code-make"]');
    await a.page.waitForFunction(() => document.querySelector('#code-out') && document.querySelector('#code-out').value.length > 20);
    const code = await a.page.inputValue('#code-out');
    ok(/^MARGA[01]\./.test(code), 'code has the MARGA prefix');
    await a.ctx.close();
    const b = await open(); await go(b.page, '/progress');
    await b.page.fill('#code-in', 'not a code'); await b.page.click('[data-act="code-apply"]');
    ok(/not a MARGA transfer code/.test(await b.page.textContent('body')), 'bad code is refused clearly');
    await b.page.fill('#code-in', code); await b.page.click('[data-act="code-apply"]');
    await b.page.waitForFunction(() => /Progress imported/.test(document.body.textContent));
    const done = await b.page.evaluate(() => { var s = JSON.parse(localStorage.getItem('ea.progress.v1') || '{}'); return Object.values(s.lessons || {}).filter((l) => l.done).length; });
    ok(done > 500, 'lessons arrived on the second device (' + done + ')');
    await b.ctx.close();
  });
  await test('round 60: install and offline status show on the progress page and the footer links work', async () => {
    const { ctx, page } = await open(); await go(page, '/progress');
    ok(/offline/i.test(await page.textContent('#r60-transfer')), 'offline status shown');
    ok(await page.locator('.foot-links a[href="errors/"]').count() === 1 && await page.locator('.foot-links a[href="compare/"]').count() === 1, 'footer links to errors and compare');
    await ctx.close();
  });
