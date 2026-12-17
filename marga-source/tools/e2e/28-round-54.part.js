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

  // ------------------------------------------------------------ round 55: the guide figure
  await test('guide: small inline SVG, five moods, quiz and result placements, hero, empty state, streak card, 404, switch, reduced motion', async () => {
    const fs = require('fs'), path = require('path'); const D = process.env.DIST || path.join(__dirname, '..', '..', 'dist');
    const src = fs.readFileSync(path.join(D, 'assets', 'guru.js'), 'utf8');
    const svg = src.match(/\/\*SVG\*\/'(.*)'\/\*END\*\//)[1];
    ok(svg.length > 1500 && svg.length < 3600, 'figure is about 3 KB of inline SVG: ' + svg.length);
    ok(!/<image|href=|<script|<foreignObject/.test(svg), 'figure is plain shapes: no images, links or scripts');
    for (const m of ['idle', 'thinking', 'pointing', 'celebrating', 'concerned']) ok(svg.includes('f-' + m), 'face group for ' + m);
    ok(/guru\.js/.test(fs.readFileSync(path.join(D, 'sw.js'), 'utf8')), 'guide script is precached for offline');
    const nf = fs.readFileSync(path.join(D, '404.html'), 'utf8'); ok(nf.includes('class="guru"') && nf.includes('<svg'), '404 page shows the guide');
    const { ctx, page, issues } = await open();
    await go(page, '/');
    await page.waitForSelector('.hg-slot .guru');
    ok(await page.locator('.hg-slot .guru.loop').count() === 1, 'home hero has the calm guide');
    eq(await page.locator('.guru[aria-hidden="true"]').count(), await page.locator('.guru').count(), 'figure is hidden from screen readers');
    // quiz: a wrong answer shows concerned, then points at the why line; a right answer celebrates
    const id = Object.keys(data.lessons)[0], q = data.lessons[id].quiz;
    await nav(page, '/lesson/' + id); await page.waitForSelector('#qstart'); await page.click('#qstart');
    let txt = await page.textContent('.qtext'); let item = q.find((x) => x.q === txt);
    await page.locator('.opt:not([data-oi="' + item.answer + '"])').first().click();
    await page.waitForSelector('#fb .guru');
    eq(await page.getAttribute('#fb .guru', 'data-mood'), 'concerned', 'wrong answer: concerned');
    await page.waitForFunction(() => document.querySelector('#fb .guru') && document.querySelector('#fb .guru').getAttribute('data-mood') === 'pointing', null, { timeout: 4000 });
    ok(true, 'then points at the why line');
    await page.click('#qnext'); txt = await page.textContent('.qtext'); item = q.find((x) => x.q === txt);
    await page.locator('.opt[data-oi="' + item.answer + '"]').click(); await page.waitForSelector('#fb .guru');
    eq(await page.getAttribute('#fb .guru', 'data-mood'), 'celebrating', 'right answer: celebrating');
    // the figure never covers text: it floats inside the feedback box
    const bb = await page.evaluate(() => { const g = document.querySelector('#fb .guru').getBoundingClientRect(), f = document.querySelector('#fb').getBoundingClientRect(); return g.left >= f.left - 1 && g.right <= f.right + 1; });
    ok(bb, 'figure sits inside the feedback box');
    // result
    await page.click('#qnext').catch(() => {});
    // empty state
    await setProgress(page, emptyProgress()); await nav(page, '/review'); await page.waitForSelector('.empty .guru');
    ok(true, 'empty state has the guide');
    // streak milestone card: 7 days in a row, shown once
    const p = emptyProgress(); const d = new Date(); p.days = []; for (let i = 6; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); p.days.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')); }
    await page.evaluate(() => localStorage.removeItem('ea.guru'));
    await setProgress(page, p); await nav(page, '/paths');
    await page.waitForSelector('.guru-pop', { timeout: 5000 });
    ok(/7-day streak/.test(await page.innerText('.guru-pop')), 'streak card says 7-day');
    await page.click('.guru-pop button'); eq(await page.locator('.guru-pop').count(), 0, 'streak card closes');
    await nav(page, '/'); await page.waitForTimeout(1800); eq(await page.locator('.guru-pop').count(), 0, 'streak card is shown once');
    // switch off
    await page.evaluate(() => { const s = document.getElementById('a11y-guide'); return !!s; });
    await page.evaluate(() => localStorage.setItem('ea.a11y', JSON.stringify({ guide: 'off' })));
    ok((await page.evaluate(() => (window.MargaA11y && MargaA11y.panelHtml()) || '')).includes('Show the guide'), 'accessibility panel has Show the guide');
    await page.evaluate(() => document.documentElement.setAttribute('data-a-guide', 'off'));
    await nav(page, '/'); ok(!(await page.locator('.hg-slot .guru').first().isVisible().catch(() => false)), 'switch hides the guide');
    eq(issues.filter((i) => !/favicon|goatcounter|ERR_TUNNEL|404/.test(i)).length, 0, 'no console errors: ' + issues.join(' | '));
    await ctx.close();
    // reduced motion: still pose, no animation
    const c2 = await browser.newContext({ reducedMotion: 'reduce' }); await c2.addInitScript(() => { localStorage.setItem('ea.tour', '1'); localStorage.setItem('ea.me', JSON.stringify({ n: 'Tester', c: 0, a: 'i' })); });
    const p2 = await c2.newPage(); await p2.goto(BASE + '/#/'); await p2.waitForSelector('.hg-slot .guru');
    const an = await p2.evaluate(() => getComputedStyle(document.querySelector('.hg-slot .guru .glow')).animationName);
    eq(an, 'none', 'reduced motion: no animation'); await c2.close();
  });

  // ------------------------------------------------------------ round 56: guided practice with the guide
  await test('guided practice: predict the path, break it and fix it, put it in order', async () => {
    const { ctx, page, issues } = await open({ motion: true });
    await go(page, '/'); await setProgress(page, allDone());
    const lid = 'agent-platforms/agent-architectures-loops-memory-and-limits';
    await nav(page, '/lesson/' + lid); await page.waitForSelector('.dg .jr-bar');
    ok(await page.locator('.jr-bar button').count() >= 5, 'practice bar has its buttons');
    const edges = (await page.getAttribute('.dg', 'data-edges')).split(';').map((s) => s.split('>'));
    // predict: a wrong pick keeps the packet, a right pick advances; finishing celebrates
    await page.click('[data-act="jr-predict"]'); ok(/Which component gets it next/.test(await page.textContent('.jr-say')), 'asks for the next hop');
    const wrong = await page.evaluate((e) => Array.from(document.querySelectorAll('.dg-node')).map((n) => n.dataset.id).find((i) => i !== e[0][1]), edges);
    await page.locator('.dg-node[data-id="' + wrong + '"]').click(); ok(/^Not /.test(await page.textContent('.jr-say')), 'wrong pick is explained, not accepted');
    eq(await page.getAttribute('.jr-bar .guru', 'data-mood'), 'concerned', 'guide is concerned');
    for (const ed of edges) { await page.locator('.dg-node[data-id="' + ed[1] + '"]').click(); await page.waitForTimeout(700); }
    ok(/Path complete/.test(await page.textContent('.jr-say')), 'path completes: ' + await page.textContent('.jr-say'));
    eq(await page.getAttribute('.jr-bar .guru', 'data-mood'), 'celebrating', 'guide celebrates');
    // watch: hops through every edge on its own
    await page.click('[data-act="jr-watch"]'); await page.waitForFunction(() => /^Done:/.test(document.querySelector('.jr-say').textContent), null, { timeout: 20000 }); ok(true, 'watch runs to the end');
    // break it: downstream components are hit and the text names the count; fix it recovers
    await page.click('[data-act="jr-break"]'); await page.locator('.dg-node[data-id="' + edges[0][0] + '"]').click(); await page.waitForTimeout(2200);
    ok(await page.locator('.dg-node.jr-bad').count() === 1 && await page.locator('.dg-node.jr-hit').count() >= 1, 'one failed, others affected');
    ok(/of \d+ components affected/.test(await page.textContent('.jr-say')), 'blast radius written as text');
    await page.click('[data-act="jr-fix"]'); await page.waitForTimeout(2200);
    eq(await page.locator('.dg-node.jr-bad, .dg-node.jr-hit').count(), 0, 'fix clears every failed component');
    await page.click('[data-act="jr-reset"]'); eq(await page.locator('.jr-pkt.on').count(), 0, 'reset hides the packet');
    // order: check, fail with a hint, then solve with Move up / Move down
    await nav(page, '/explainers/dns-lookup'); await page.waitForSelector('#ord');
    const order = async () => page.$$eval('#ord .ord-it', (l) => l.map((x) => +x.dataset.i));
    let o = await order(); ok(o.some((v, k) => v !== k), 'shuffled');
    await page.click('[data-act="ord-check"]'); ok(/steps are in the right place/.test(await page.textContent('.ord-say')), 'wrong order explained');
    ok(await page.locator('#ord .ord-it.bad').count() >= 1, 'wrong cards marked');
    await page.click('[data-act="ord-check"]'); ok(await page.locator('[data-act="ord-show"]:visible').count() === 1, 'answer offered after two checks');
    for (let guard = 0; guard < 80; guard++) { o = await order(); const k = o.findIndex((v, i) => v !== i); if (k < 0) break; const from = o.indexOf(k); await page.locator('#ord .ord-it').nth(from).locator('[data-act="ord-up"]').click(); }
    eq((await order()).join(), [...Array(o.length).keys()].join(), 'solved with the buttons');
    await page.click('[data-act="ord-check"]'); ok(/right order/.test(await page.textContent('.ord-say')), 'correct order accepted');
    eq(await page.locator('#ord .ord-lan-i.on').count(), o.length, 'every lantern lit');
    // drag with the pointer
    await page.click('[data-act="ord-shuffle"]'); await page.waitForSelector('#ord .ord-it');
    await page.locator('#ord-list').scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -120)); const before = await order(); const grip = page.locator('#ord .ord-it').nth(0).locator('.ord-grip'); const bb = await grip.boundingBox(), tb = await page.locator('#ord .ord-it').nth(2).boundingBox();
    await page.mouse.move(bb.x + 10, bb.y + 10); await page.mouse.down(); await page.mouse.move(bb.x + 10, tb.y + tb.height + 6, { steps: 8 }); await page.mouse.up();
    const after = await order(); ok(after.join() !== before.join() && after.indexOf(before[0]) >= 1, 'dragging the first card down reorders the list');
    // keyboard on the grip
    await page.locator('#ord .ord-it').nth(0).locator('.ord-grip').focus(); const b2 = await order(); await page.keyboard.press('ArrowDown'); ok((await order()).indexOf(b2[0]) === 1, 'arrow key moves the focused step');
    eq(issues.filter((i) => !/favicon|goatcounter|ERR_TUNNEL|404/.test(i)).length, 0, 'no console errors: ' + issues.join(' | '));
    await ctx.close();
    // reduced motion: same steps, nothing moves on its own
    const c2 = await browser.newContext({ reducedMotion: 'reduce' }); await c2.addInitScript(() => { localStorage.setItem('ea.tour', '1'); localStorage.setItem('ea.me', JSON.stringify({ n: 'T', c: 0, a: 'i' })); });
    const p2 = await c2.newPage(); await p2.goto(BASE + '/#/'); await setProgress(p2, allDone()); await nav(p2, '/lesson/' + lid); await p2.waitForSelector('.dg .jr-bar');
    await p2.click('[data-act="jr-watch"]'); await p2.waitForTimeout(2500); ok(!/^Done:/.test(await p2.textContent('.jr-say')), 'reduced motion: watch waits for Next hop');
    eq(await p2.textContent('[data-act="jr-watch"]'), 'Next hop', 'button becomes Next hop');
    await c2.close();
  });

  // ------------------------------------------------------------ round 57: the main page, first screen
  await test('main page: start button in the first screen, compact roles, hero scene, phone header clean, lists collapsed', async () => {
    const { ctx, page, issues } = await open({ tour: false });
    await page.addInitScript(() => { localStorage.setItem('ea.tour', '1'); });
    await go(page, '/');
    const r = await page.evaluate(() => { const b = document.querySelector('.hero2 .actions .btn-primary').getBoundingClientRect(), roles = document.querySelector('.roles').getBoundingClientRect(); return { btn: b.bottom, rolesH: roles.height, vh: innerHeight, h: document.documentElement.scrollHeight }; });
    ok(r.btn < r.vh, 'start button is inside the first screen: ' + Math.round(r.btn) + ' of ' + r.vh);
    ok(r.rolesH < 260, 'role chips are compact: ' + Math.round(r.rolesH) + 'px');
    ok(r.h < 11500, 'page is shorter than before: ' + r.h + 'px');
    eq(await page.locator('.hero-guide .hg-slot .guru').count(), 1, 'hero scene has the guide');
    ok(await page.locator('.hero-guide a[href="#/linux"]').count() === 1, 'hero scene links to a real lab');
    eq(await page.locator('.role').count(), data.paths.live.length, 'every role is still there');
    eq(await page.locator('.hero-free').count(), 1, 'free/offline said once in the hero');
    ok(await page.locator('.more-chips').count() === 1 && await page.locator('.more-paths').count() === 1, 'long lists are collapsed');
    eq(await page.locator('#doors .chips li').count(), Object.keys(data.modules).length, 'every skill is still listed');
    // a new visitor does not see zero stats or the callsign prompt in the hero
    ok(!(await page.locator('dl.today').isVisible()), 'no zero stats for a new visitor');
    await ctx.close();
    for (const w of [320, 360, 390, 430]) {
      const m = await open({ viewport: { width: w, height: 800 } }); await go(m.page, '/');
      const res = await m.page.evaluate(() => { const rs = Array.from(document.querySelectorAll('.topbar-in .brand, .topbar-in .tools > *')).filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect()); let ov = 0; for (let i = 1; i < rs.length; i++) if (rs[i].left < rs[i - 1].right - 1) ov++; return { ov, scroll: document.documentElement.scrollWidth > innerWidth }; });
      eq(res.ov, 0, 'header items do not overlap at ' + w); eq(res.scroll, false, 'no sideways scroll at ' + w);
      await m.ctx.close();
    }
    eq(issues.filter((i) => !/favicon|goatcounter|ERR_TUNNEL|404/.test(i)).length, 0, 'no console errors');
  });

  // ------------------------------------------------------------ round 58: scene, role question, screenshots, host, lantern path, Today, honest timers
  await test('round 58: honest timers and real screenshots', async () => {
    const fs = require('fs'), path = require('path'); const D = process.env.DIST || path.join(__dirname, '..', '..', 'dist');
    let bad = 0; for (const l of Object.values(data.lessons)) { if (!(l.minutes >= 5 && l.minutes <= 30)) bad++; if (l.tm && l.tm[0] + l.tm[1] + l.tm[2] !== l.minutes) bad++; }
    eq(bad, 0, 'every lesson has an honest timer made of reading, commands and quiz');
    for (const n of ['lab', 'diagram', 'path', 'today']) { const f = path.join(D, 'shots', n + '.webp'); ok(fs.existsSync(f) && fs.statSync(f).size > 4000 && fs.statSync(f).size < 90000, 'shot ' + n + ' exists and is small'); }
    ok(/shots\/lab\.webp/.test(fs.readFileSync(path.join(D, 'sw.js'), 'utf8')), 'screenshots are precached');
    const { ctx, page, issues } = await open();
    await go(page, '/');
    await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => i.scrollIntoView()));
    await page.waitForTimeout(600);
    const imgs = await page.$$eval('.shot img', (l) => l.map((i) => ({ ok: i.complete && i.naturalWidth > 0, alt: i.alt.length })));
    eq(imgs.length, 0, 'the home page uses live demos, not screenshots'); ok(imgs.every((i) => i.ok && i.alt > 20), 'all load and have real alt text');
    const id = Object.keys(data.lessons)[3]; await setProgress(page, allDone()); await nav(page, '/lesson/' + id);
    const t = await page.textContent('.lesson-head .timer'); ok(new RegExp('About ' + data.lessons[id].minutes + ' min').test(t), 'lesson shows the honest timer: ' + t);
    eq(issues.filter((i) => !/favicon|goatcounter|ERR_TUNNEL|404/.test(i)).length, 0, 'no console errors'); await ctx.close();
  });
  await test('round 58: hero scene flips from incident to fixed and the guide reacts', async () => {
    const { ctx, page } = await open({ motion: true }); await go(page, '/');
    await page.waitForSelector('.hd-status'); eq(await page.getAttribute('.hd-status', 'class'), 'hd-status down', 'starts as an open incident');
    eq(await page.getAttribute('.hg-slot .guru', 'data-mood'), 'concerned', 'guide is concerned');
    await page.waitForSelector('.hd-status.up', { timeout: 25000 }); eq(await page.getAttribute('.hg-slot .guru', 'data-mood'), 'celebrating', 'guide celebrates when it is fixed');
    ok(/loop|spot it/i.test(await page.textContent('#hg-line')), 'guide line explains the loop');
    eq(await page.getAttribute('#hg-go', 'href'), await page.getAttribute('#hd-link', 'href'), 'big button follows the demo link');
    await ctx.close();
  });
  await test('round 58: role question, Today card, live host, lantern path', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    ok(/What do you want to become/.test(await page.textContent('#roles-h')), 'role question');
    ok(await page.locator('.rq .role-tile').count() >= 4, 'four role tiles'); eq(await page.locator('.role').count(), data.paths.live.length, 'every role still present');
    await page.click('.roles-more summary'); const other = page.locator('.roles-more .role').first(); const oid = await other.getAttribute('data-id'); await other.click(); await page.waitForTimeout(300);
    ok(await page.locator('.rq .role-tile.on[data-id="' + oid + '"]').count() === 1, 'a role from More roles becomes a tile when picked');
    await page.click('.rq .role-tile[data-id="sre"]'); await page.waitForTimeout(300);
    // Today card: rows with minutes that add up
    const rows = await page.$$eval('.td-rows li', (l) => l.map((x) => parseInt(x.querySelector('em').textContent, 10)));
    const total = parseInt((await page.textContent('.today-card b')).match(/About (\d+)/)[1], 10); eq(rows.reduce((a, b) => a + b, 0), total, 'minutes add up to the total: ' + rows.join('+') + '=' + total);
    ok(await page.locator('.td-rows a[href^="#/lesson/"]').count() === 1 && await page.locator('.td-rows a[href="#/daily"]').count() === 1, 'lesson and daily question rows');
    // live host + mute
    ok((await page.textContent('.td-line')).length > 20, 'host line present'); await page.click('[data-act="host-mute"]'); await page.waitForTimeout(300);
    eq(await page.textContent('.td-line'), 'Tips are muted.', 'mute silences the host'); eq(await page.evaluate(() => localStorage.getItem('ea.host')), 'off', 'mute is remembered');
    await page.click('[data-act="host-mute"]'); await page.waitForTimeout(200);
    // lantern path: lit lanterns match finished skills, one guide at the next skill
    const P = data.paths.live.find((p) => p.id === 'sre'), prog = emptyProgress(); prog.path = 'sre'; const done = P.modules.slice(0, 3); done.forEach((m) => Object.assign(prog.lessons, doneMap(MODS[m].lessons)));
    await setProgress(page, prog); await page.waitForSelector('.lp-track');
    eq(await page.locator('.lp-n').count(), P.modules.length, 'one lantern per skill'); eq(await page.locator('.lp-n.done').count(), 3, 'three lit lanterns');
    eq(await page.locator('.lp-n.here').count(), 1, 'one guide marker'); ok(await page.locator('.lp-n.here .guru').count() === 1, 'the guide stands there');
    ok(/complete|not started|in progress|locked/.test(await page.getAttribute('.lp-n a', 'aria-label')), 'lanterns have text labels');
    await ctx.close();
  });
  await test('round 58: module complete scene, empty scene, offline note', async () => {
    const { ctx, page } = await open(); await go(page, '/');
    const mid = data.paths.live.find((p) => p.id === 'devops').modules[0], prog = emptyProgress(); Object.assign(prog.lessons, doneMap(MODS[mid].lessons));
    await setProgress(page, prog); await nav(page, '/module/' + mid); await page.waitForSelector('.mc-scene');
    ok(/Skill complete/.test(await page.textContent('.mc-scene')), 'module complete scene'); eq(await page.getAttribute('.mc-scene .guru', 'data-mood'), 'celebrating', 'guide celebrates');
    await setProgress(page, emptyProgress()); await nav(page, '/review'); await page.waitForSelector('.empty .guru'); ok(true, 'empty scene has the guide');
    await ctx.setOffline(true); await page.waitForSelector('.off-note', { timeout: 4000 }); ok(/offline/i.test(await page.textContent('.off-note')), 'offline note');
    await ctx.setOffline(false); await page.waitForFunction(() => !document.querySelector('.off-note'), null, { timeout: 4000 }); ok(true, 'note leaves when back online');
    await ctx.close();
  });

  await test('round 73: every lesson has its own readable page with one heading, a canonical link, structured data and a sitemap entry', async () => {
    const fs = require('fs'), path = require('path');
    const D = process.env.DIST || path.join(__dirname, '..', '..', 'dist');
    const sm = fs.readFileSync(path.join(D, 'sitemap.xml'), 'utf8');
    const bad = [];
    for (const id of Object.keys(data.lessons)) {
      const [m, s] = id.split('/'); const f = path.join(D, 'skills', m, s, 'index.html');
      if (!fs.existsSync(f)) { bad.push(id + ': no page'); continue; }
      const h = fs.readFileSync(f, 'utf8');
      if ((h.match(/<h1[ >]/g) || []).length !== 1) bad.push(id + ': h1 count');
      if (!h.includes(`<link rel="canonical" href="https://marga.eknathalabs.com/skills/${m}/${s}/">`)) bad.push(id + ': canonical');
      if (!sm.includes(`/skills/${m}/${s}/`)) bad.push(id + ': sitemap');
      const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((x) => { try { return JSON.parse(x[1]); } catch (e) { return null; } });
      if (!ld.length || ld.some((x) => !x) || !ld.some((x) => x['@type'] === 'LearningResource')) bad.push(id + ': structured data');
      if (/\bgit(ops|leaks|ea)/i.test(h.replace(/GitHub/g, ''))) bad.push(id + ': forbidden word');
      if (!h.includes(`href="../../../#/lesson/${id}"`)) bad.push(id + ': app link');
      if (bad.length > 15) break;
    }
    eq(bad.length, 0, bad.slice(0, 8).join(' | '));
    const { ctx, page, issues } = await open();
    await page.goto(BASE + '/skills/linux/filesystem-and-navigation/'); await page.waitForSelector('h1');
    ok(await page.locator('#prose h2').count() >= 4, 'sections show');
    await page.click('text=Take the quiz and flashcards'); await page.waitForSelector('#main h1');
    ok(/#\/lesson\/linux\/filesystem-and-navigation/.test(page.url()), 'link opens the lesson in the app: ' + page.url());
    eq(issues.filter((x) => !/goatcounter|abacus/i.test(x)).length, 0, issues.join(' | '));
    await ctx.close();
  });
