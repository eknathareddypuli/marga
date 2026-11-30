  // ------------------------------------------------------------ round 54: landing page, SEO, static pages
  await test('landing and SEO: no-JavaScript hero with live counts, preview card, structured data, static skill, lab and plan pages, sitemap', async () => {
    const fs = require('fs'), path = require('path');
    const D = process.env.DIST || path.join(__dirname, '..', '..', 'dist');
    const read = (f) => fs.readFileSync(path.join(D, f), 'utf8');
    const html = read('index.html');
    ok(/<meta name="description" content="Free, offline DevOps, cloud and SRE training with no sign-up: \d+ lessons, \d+ real Linux labs/.test(html), 'description states free, offline and the counts');
    ok(html.includes('<meta name="twitter:card" content="summary_large_image">') && /og:image" content="[^"]+\/og\.png"/.test(html), 'large preview card with an image');
    const og = fs.readFileSync(path.join(D, 'og.png')); eq(og.readUInt32BE(16), 1200, 'og.png width'); eq(og.readUInt32BE(20), 630, 'og.png height');
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    ok(ld['@graph'].some((n) => n['@type'] === 'WebSite') && ld['@graph'].some((n) => n['@type'] === 'Organization'), 'WebSite and Organization structured data');
    const ctx = await browser.newContext({ javaScriptEnabled: false }); const page = await ctx.newPage();
    await page.goto(BASE + '/');
    const t = await page.innerText('main');
    ok(new RegExp('Free\\. Offline\\. No sign-up\\. ' + data.modules.length + ' skills and ' + Object.keys(data.lessons).length + ' lessons').test(t), 'hero shows the live module and lesson counts without JavaScript');
    ok(t.includes(data.vmlabs.length + ' Real Linux labs'), 'hero shows the Real Linux lab count');
    for (const href of ['skills/', 'linux-labs/', 'plans/', 'cheatsheets/']) ok(await page.locator('main a[href="' + href + '"]').count() >= 1, 'hero links to ' + href);
    await page.goto(BASE + '/skills/');
    eq(await page.locator('.sheet-list li').count(), data.modules.length, 'skills index lists every module');
    await page.goto(BASE + '/skills/linux/');
    eq(await page.locator('ol.sheet-list li').count(), Object.keys(data.lessons).filter((k) => k.startsWith('linux/')).length, 'skill page lists every lesson');
    ok(/"@type":"Course"/.test(await page.content()), 'skill page has Course structured data');
    ok((await page.locator('.topnav a').first().isVisible()), 'top links are visible without JavaScript');
    await page.goto(BASE + '/linux-labs/');
    eq(await page.locator('.sheet-list li').count(), data.vmlabs.length, 'every Real Linux lab is listed');
    await page.goto(BASE + '/plans/');
    eq(await page.locator('.sheet-list li').count(), data.plans.length, 'every plan is listed');
    await ctx.close();
    const sm = read('sitemap.xml'); const locs = (sm.match(/<loc>/g) || []).length;
    ok(locs >= 70 + 66, 'sitemap lists the static pages: ' + locs);
    ok(sm.includes('/skills/linux/') && sm.includes('/linux-labs/') && sm.includes('/plans/'), 'sitemap includes skills, labs and plans');
    for (const m of data.modules) ok(fs.existsSync(path.join(D, 'skills', m.id, 'index.html')), 'static page for ' + m.id);
    const c2 = await open(); await go(c2.page, '/');
    ok(/real Linux labs/.test(await c2.page.title()), 'the app sets the new title');
    eq(c2.issues.length, 0, c2.issues.slice(0, 3).join(' | '));
    await c2.ctx.close();
  });

  // ------------------------------------------------------------ round 54: nine new Real Linux labs
  await test('nine new Real Linux labs (ping off, static ARP, route source, ip rule, sysctl typo, IPv6, rp_filter, two diagnose): listed, typed fix, answers and lesson links', async () => {
    const NEW = ['icmp-echo-ignored', 'static-arp-wrong-mac', 'route-source-hint', 'ip-rule-hijack', 'sysctl-typo', 'ipv6-address-missing', 'rp-filter-asymmetric', 'default-metric-winner', 'which-table-wins'];
    const { ctx, page, issues } = await open(); await go(page, '/linux?level=All');
    const labs = await page.evaluate(() => window.ACADEMY.vmlabs);
    eq(labs.length, 158, '158 Real Linux labs');
    for (const id of NEW) {
      const x = labs.find((l) => l.id === id); ok(x, id + ' is listed');
      ok(vmFixes[id] && vmFixes[id].length, id + ' has a typed fix');
      ok(x.why && x.why.o.length === 3, id + ' has a why question');
    }
    for (const id of ['default-metric-winner', 'which-table-wins']) ok(vmAnswers[id] && vmAnswers[id].good && vmAnswers[id].bad, id + ' has answers');
    await go(page, '/linux/default-metric-winner'); await page.waitForSelector('#vm-ans');
    await page.fill('#vm-ans', '10.7.1.1'); await page.click('#vm-submit'); ok(/Not yet/.test(await page.textContent('#vm-result')), 'wrong gateway refused');
    await page.fill('#vm-ans', '10.7.2.1'); await page.click('#vm-submit'); ok(/Correct/.test(await page.textContent('#vm-result')), 'right gateway accepted');
    await go(page, '/lesson/networking/ipv6-essentials'); await page.waitForSelector('h1');
    ok(await page.locator('a[href^="#/linux"]').count() >= 1, 'the IPv6 lesson links to the Real Linux labs');
    await go(page, '/linux/ipv6-address-missing'); await page.waitForSelector('#vm-start'); ok((await page.locator('body').innerText()).includes('fd00:6::10'), 'the IPv6 lab page shows its story');
    eq(issues.filter((i) => !/favicon/.test(i)).length, 0, 'no console errors: ' + issues.join(' | ')); await ctx.close();
  });

  // ------------------------------------------------------------ round 54: AI agents and MCP in production
  await test('AI agents and MCP in production: content, path, widgets, game, explainers, cheat sheet and pages', async () => {
    const id = 'agent-platforms';
    const { ctx, page, issues } = await open(); await go(page, '/');
    const m = data.modules.find((x) => x.id === id); ok(m, id + ' is registered'); eq(m.level, 'Advanced', 'level');
    eq(Object.keys(data.lessons).filter((k) => k.startsWith(id + '/')).length, 6, 'six lessons');
    ok(data.games.filter((g) => g.module === id).length >= 1, 'a game'); ok(data.widgets.filter((w) => w.module === id).length >= 4, 'four widgets');
    ok(data.glossary.filter((g) => g.module === id).length >= 4, 'glossary terms');
    const ai = data.paths.live.find((p) => p.id === 'ai').modules;
    ok(ai.includes(id) && ai.indexOf('mcp') < ai.indexOf(id), 'on the AI path after MCP');
    await nav(page, '/module/' + id); await page.waitForSelector('.jobs li'); eq(await page.locator('.jobs li').count(), 6, 'module page lists six lessons');
    await nav(page, '/lesson/' + id + '/mcp-in-the-enterprise-registry-gateway-and-identity'); await page.waitForFunction(() => /MCP in the enterprise/i.test(document.body.innerText), null, { timeout: 15000 });
    ok(true, 'lesson page opens');
    await go(page, '/cheatsheet/' + id); await page.waitForSelector('h1');
    ok(await page.locator('.callout-warning, .callout-danger, .callout-caution').count() >= 4, 'cheat sheet warnings'); ok(await page.locator('.code pre').count() >= 6, 'cheat sheet commands');
    eq(issues.filter((i) => !/favicon/.test(i) && !/404/.test(i)).length, 0, 'no console errors: ' + issues.join(' | ')); await ctx.close();
    const fs = require('fs'), path = require('path'); const D = process.env.DIST || path.join(__dirname, '..', '..', 'dist');
    ok(fs.existsSync(path.join(D, 'skills', id, 'index.html')), 'static skill page exists');
  });
