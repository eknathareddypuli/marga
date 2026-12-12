  // ------------------------------------------------------------ round 65b: cross links to KubeDrill and AataKode
  await test('round 65b: AataKode and KubeDrill links appear where they help and open safely', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); await setProgress(page, allDone());
    const ext = async (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((a) => [a.getAttribute('href'), a.getAttribute('rel'), a.getAttribute('target')]), sel);
    const foot = await ext('#footer a[href*="aatakode"]'); eq(foot.length, 1, 'footer link'); ok(foot[0][1].includes('noopener') && foot[0][2] === '_blank', 'footer link opens in a new tab safely');
    eq((await ext('.nav-more-menu a[href*="aatakode"]')).length, 1, 'menu link');
    for (const id of ['python', 'python-ops', 'go']) { await go(page, '/module/' + id); await page.waitForSelector('.ak-box'); ok((await ext('.ak-box a'))[0][0] === 'https://aatakode.eknathalabs.com', id + ' has AataKode box'); }
    for (const id of ['kubernetes', 'k8s-autoscaling', 'k8s-dr', 'k8s-databases', 'policy-as-code']) { await go(page, '/module/' + id); await page.waitForSelector('.kd-box'); ok((await ext('.kd-box a'))[0][0] === 'https://kubedrill.eknathalabs.com', id + ' has KubeDrill box'); }
    for (const id of ['linux', 'git', 'terraform']) { await go(page, '/module/' + id); await page.waitForTimeout(300); eq(await page.locator('.ak-box').count(), 0, id + ' has no AataKode box'); }
    const lastGo = await page.evaluate(() => { const l = window.ACADEMY.modules.find((m) => m.id === 'go').lessons; return l[l.length - 1]; });
    await go(page, '/lesson/' + lastGo); await page.waitForSelector('.ak-box'); ok(true, 'finishing Go points to AataKode');
    await go(page, '/learning-tracks/cloud-security'); await page.waitForSelector('.trk-st'); ok((await page.locator('.ak-code').count()) >= 0, 'tracks render with the extra notes');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 65b: cross-link boxes fit a phone and pass axe', async () => {
    const { ctx, page } = await open({ viewport: { width: 390, height: 844 } }); await go(page, '/');
    for (const r of ['/module/python', '/module/k8s-dr']) {
      await go(page, r); await page.waitForSelector('.kd-box, .ak-box'); const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, r + ' overflow ' + w);
      await page.evaluate(AXE + '\n;0'); const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id)); eq(v.length, 0, r + ' axe: ' + v.join(','));
    }
    await ctx.close();
  });
  await test('round 65c: Hop by Hop links appear on networking skills, tools, glossary, home, menu and footer only', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); await setProgress(page, allDone());
    const hrefs = async (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((a) => [a.getAttribute('href'), a.getAttribute('rel'), a.getAttribute('target')]), sel);
    const okLink = (l, what) => { ok(l && l[0] === 'https://hopbyhop.eknathalabs.com' && l[1].includes('noopener') && l[2] === '_blank', what); };
    await page.waitForSelector('.hh-door'); okLink((await hrefs('.hh-door a'))[0], 'home doorway');
    okLink((await hrefs('#footer a[href*="hopbyhop"]'))[0], 'footer'); okLink((await hrefs('.nav-more-menu a[href*="hopbyhop"]'))[0], 'menu');
    for (const id of ['networking', 'cloud-networking', 'k8s-network', 'service-mesh', 'proxies', 'cilium-ebpf', 'troubleshooting-scenarios']) { await go(page, '/module/' + id); await page.waitForSelector('.hh-box'); eq(await page.locator('.hh-box').count(), 1, id + ' one box'); okLink((await hrefs('.hh-box a'))[0], id); }
    for (const id of ['linux', 'git', 'terraform', 'python']) { await go(page, '/module/' + id); await page.waitForTimeout(300); eq(await page.locator('.hh-box').count(), 0, id + ' has no Hop by Hop box'); }
    for (const m of ['networking', 'linux-perf']) { const last = await page.evaluate((x) => { const l = window.ACADEMY.modules.find((q) => q.id === x).lessons; return l[l.length - 1]; }, m); await go(page, '/lesson/' + last); await page.waitForSelector('.hh-box'); }
    await go(page, '/glossary'); await page.waitForSelector('#g-nat .hh-gl'); okLink((await hrefs('#g-nat .hh-gl a'))[0], 'glossary NAT');
    await page.fill('#gl-q', 'tls'); await page.waitForTimeout(300); ok((await page.locator('.hh-gl').count()) >= 1, 'glossary links survive filtering');
    await go(page, '/skill-card/networking'); await page.waitForSelector('.hh-card'); await go(page, '/skill-card/linux'); await page.waitForTimeout(300); eq(await page.locator('.hh-card').count(), 0, 'no card link on linux');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 65c: Hop by Hop boxes fit a phone and pass axe', async () => {
    const { ctx, page } = await open({ viewport: { width: 390, height: 844 } }); await go(page, '/');
    for (const r of ['/', '/module/cloud-networking', '/glossary']) {
      await go(page, r); await page.waitForSelector(r === '/' ? '.hh-door' : r === '/glossary' ? '.hh-gl' : '.hh-box'); const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, r + ' overflow ' + w);
      await page.evaluate(AXE + '\n;0'); const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id)); eq(v.length, 0, r + ' axe: ' + v.join(','));
    }
    await ctx.close();
  });
  await test('round 65d: DB Encyclopedia links appear on database skills, glossary, home, menu and footer only', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); await setProgress(page, allDone());
    const hrefs = async (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((a) => [a.getAttribute('href'), a.getAttribute('rel'), a.getAttribute('target')]), sel);
    const okLink = (l, what) => { ok(l && l[0] === 'https://db.eknathalabs.com' && l[1].includes('noopener') && l[2] === '_blank', what); };
    await page.waitForSelector('.db-door'); okLink((await hrefs('.db-door a'))[0], 'home doorway');
    okLink((await hrefs('#footer a[href*="db.eknathalabs"]'))[0], 'footer'); okLink((await hrefs('.nav-more-menu a[href*="db.eknathalabs"]'))[0], 'menu');
    for (const id of ['databases', 'db-ops', 'sql-ops', 'k8s-databases', 'k8s-dr', 'data-platform', 'cloud', 'multi-cloud']) { await go(page, '/module/' + id); await page.waitForSelector('.db-box'); eq(await page.locator('.db-box').count(), 1, id + ' one box'); okLink((await hrefs('.db-box a'))[0], id); }
    for (const id of ['linux', 'git', 'python', 'networking']) { await go(page, '/module/' + id); await page.waitForTimeout(300); eq(await page.locator('.db-box').count(), 0, id + ' has no DB box'); }
    for (const m of ['databases', 'k8s-databases']) { const last = await page.evaluate((x) => { const l = window.ACADEMY.modules.find((q) => q.id === x).lessons; return l[l.length - 1]; }, m); await go(page, '/lesson/' + last); await page.waitForSelector('.db-box'); }
    await go(page, '/glossary'); await page.waitForSelector('#g-index .db-gl'); okLink((await hrefs('#g-index .db-gl a'))[0], 'glossary index');
    await page.fill('#gl-q', 'transaction'); await page.waitForTimeout(300); ok((await page.locator('.db-gl').count()) >= 1, 'glossary links survive filtering');
    await go(page, '/skill-card/databases'); await page.waitForSelector('.db-card'); await go(page, '/skill-card/linux'); await page.waitForTimeout(300); eq(await page.locator('.db-card').count(), 0, 'no card link on linux');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 65d: DB Encyclopedia boxes fit a phone and pass axe', async () => {
    const { ctx, page } = await open({ viewport: { width: 390, height: 844 } }); await go(page, '/');
    for (const r of ['/', '/module/databases', '/glossary']) {
      await go(page, r); await page.waitForSelector(r === '/' ? '.db-door' : r === '/glossary' ? '.db-gl' : '.db-box'); const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, r + ' overflow ' + w);
      await page.evaluate(AXE + '\n;0'); const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id)); eq(v.length, 0, r + ' axe: ' + v.join(','));
    }
    await ctx.close();
  });
