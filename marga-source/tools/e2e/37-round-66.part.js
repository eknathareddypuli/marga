  // ------------------------------------------------------------ round 66
  const cardsDue = (page) => page.evaluate(() => { const o = JSON.parse(localStorage.getItem('ea.progress.v1')); return Object.keys(o.cards).length; });
  await test('round 66: Revise 5 shows on home, runs five cards, updates the schedule, and has a caught-up state', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/revise'); ok(/Nothing to revise yet/.test(await page.textContent('#main')), 'empty state before any lesson');
    const p = emptyProgress(); p.lessons = doneMap(MODS['linux'].lessons.slice(0, 3)); await setProgress(page, p); await go(page, '/');
    await page.waitForSelector('.r66-rev'); ok(/cards? due/.test(await page.textContent('.r66-rev')), 'home strip says cards are due');
    await go(page, '/revise'); await page.waitForSelector('#rv-card'); eq(await page.locator('.rv-dot').count(), 5, 'five dots');
    for (let i = 0; i < 5; i++) { await page.click('#rv-card'); await page.click('#rv-rate [data-r="good"]'); }
    await page.waitForSelector('.r66-done'); ok(/Revised 5/.test(await page.textContent('.r66-done')), 'summary after five');
    eq(await cardsDue(page), 5, 'five card schedules saved'); const o = await progress(page); ok(Object.values(o.cards).every((c) => c.box >= 1 && c.due > Date.now()), 'cards moved to a later box');
    ok((await progress(page)).days.length >= 1, 'counts as an active day');
    const p2 = await progress(page); Object.keys(p2.cards).forEach((k) => { p2.cards[k].due = Date.now() + 86400000; }); await setProgress(page, p2);
    await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('ea.progress.v1')); Object.keys(window.ACADEMY.lessons).filter((id) => o.lessons[id] && o.lessons[id].done).forEach((id) => (window.ACADEMY.lessons[id].cards || []).forEach((c, k) => { o.cards[id + '#' + k] = { box: 2, due: Date.now() + 86400000 }; })); localStorage.setItem('ea.progress.v1', JSON.stringify(o)); });
    await page.reload(); await page.waitForSelector('#main'); await go(page, '/revise'); ok(/all caught up/i.test(await page.textContent('#main')), 'caught up state'); await page.click('[data-act="rv-extra"]'); await page.waitForSelector('#rv-card');
    eq(await page.locator('.rv-dot').count(), 5, 'practise five anyway'); eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 66: five minute mode lists small options, starts a timer pill that can be stopped, and finishes by itself', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); const p = emptyProgress(); p.lessons = doneMap(MODS['linux'].lessons.slice(0, 2)); await setProgress(page, p);
    await go(page, '/five'); ok(await page.locator('.five-opt').count() >= 3, 'at least three options'); ok(/Revise 5 cards/.test(await page.textContent('.five-list')), 'revise offered');
    ok(/interview questions/.test(await page.textContent('.five-list')), 'interview offered'); ok(/terminal task/.test(await page.textContent('.five-list')), 'terminal task offered');
    await page.click('.five-opt >> nth=0'); await page.waitForSelector('#r66-timer'); ok(/\d:\d\d/.test(await page.textContent('#r66-timer')), 'timer shows minutes');
    await page.click('#r66-timer [data-act="five-stop"]'); eq(await page.locator('#r66-timer').count(), 0, 'stop removes the timer');
    await page.evaluate(() => sessionStorage.setItem('r66.five', String(Date.now() + 1500))); await page.reload(); await page.waitForSelector('#main'); await page.waitForSelector('#r66-timer');
    await page.waitForFunction(() => !document.querySelector('#r66-timer'), null, { timeout: 6000 }); ok(/Five minutes done/.test(await page.textContent('#toast')), 'toast when done');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 66: interview mode picks a skill, runs five questions, rates them, and feeds the interview list', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/interview-mode'); await page.waitForSelector('.im-row'); ok(await page.locator('.im-row').count() > 50, 'many skills listed');
    await page.fill('#im-find', 'terraform'); ok(await page.locator('#im-list li:not(.hidden)').count() >= 1 && await page.locator('#im-list li:not(.hidden)').count() < 6, 'filter narrows the list');
    await page.fill('#im-find', 'zzzz'); ok(await page.isVisible('#im-none'), 'no match message');
    await go(page, '/module/linux'); ok(await page.locator('a[href="#/interview-mode/linux"]').count() === 1, 'module page has the button');
    await go(page, '/interview-mode/linux'); await page.waitForSelector('#im-show'); ok(await page.isHidden('#im-model'), 'answer hidden at first');
    const seen = [];
    for (let i = 0; i < 5; i++) {
      seen.push(await page.textContent('.im-q')); await page.fill('#im-ans', 'my answer'); await page.click('#im-show'); ok(await page.isVisible('#im-model'), 'model answer shows');
      await page.click(`#im-rate [data-r="${i % 2 ? 'missed' : 'nailed'}"]`);
    }
    await page.waitForSelector('.r66-done'); ok(/3 of 5 nailed/.test(await page.textContent('.r66-done')), 'score of three'); eq(new Set(seen).size, 5, 'five different questions');
    const o = await progress(page); const marks = Object.values(o.iv); eq(marks.filter((v) => v === 'know').length, 3, 'three marked known'); eq(marks.filter((v) => v === 'review').length, 2, 'two marked for review');
    ok(await page.locator('.im-weak a[href^="#/interview/"]').count() === 2, 'missed questions link back'); ok((await progress(page)).r66.im.linux.score === 3, 'round saved');
    await go(page, '/interview-mode/nonsense'); ok(/Not enough questions/.test(await page.textContent('#main')), 'bad skill handled'); eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 66: a day in the life has six roles, shows the best choice and the reason, links lessons, and saves the score', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/days'); await page.waitForSelector('.dl-card'); eq(await page.locator('.dl-card').count(), 6, 'six roles');
    await go(page, '/day/sre'); await page.waitForSelector('.dl-opt'); eq(await page.locator('.dl-opt').count(), 3, 'three options');
    for (let i = 0; i < 5; i++) {
      await page.waitForSelector('.dl-opt:not([disabled])'); await page.click('.dl-opt >> nth=0'); await page.waitForSelector('#dl-next');
      ok(await page.locator('.dl-opt.best .dl-tag').count() === 1 && /Best choice/.test(await page.textContent('.dl-opt.best')), 'best choice is labelled in words');
      ok(await page.locator('#dl-fb a[href^="#/lesson/"]').count() === 1, 'lesson link after answering'); await page.click('#dl-next');
    }
    await page.waitForSelector('.r66-done'); ok(/of 5 calls matched/.test(await page.textContent('.r66-done')), 'summary'); ok(await page.locator('.r66-done a[href="#/days"]').count() === 1, 'link to other roles');
    ok(typeof (await progress(page)).r66.days.sre.best === 'number', 'score saved'); await go(page, '/path/sre'); ok(await page.locator('a[href="#/day/sre"]').count() === 1, 'path page links to the day');
    await go(page, '/day/nope'); ok(/Role not found/.test(await page.textContent('#main')), 'bad role handled'); eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 66: welcome back appears after three days away, can be hidden for the day, and not for new or recent visitors', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); eq(await page.locator('.r66-wb').count(), 0, 'not for a new visitor');
    const old = emptyProgress(); old.lessons = doneMap(MODS['linux'].lessons.slice(0, 2)); old.days = ['2026-01-01']; await setProgress(page, old); await go(page, '/'); await page.waitForSelector('.r66-wb');
    const t = await page.textContent('.r66-wb'); ok(/Welcome back/.test(t) && /kept|exactly where you left/.test(t), 'friendly and no guilt'); ok(!/lost|missed|broke/i.test(t), 'no guilt words');
    ok(await page.locator('.r66-wb a[href="#/five"]').count() === 1, 'five minutes offered'); await page.click('[data-act="wb-hide"]'); eq(await page.locator('.r66-wb').count(), 0, 'hidden');
    await page.reload(); await page.waitForSelector('#main'); eq(await page.locator('.r66-wb').count(), 0, 'stays hidden today');
    const recent = emptyProgress(); recent.lessons = doneMap(MODS['linux'].lessons.slice(0, 2)); const d = new Date(); recent.days = [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`]; await setProgress(page, recent); await go(page, '/');
    eq(await page.locator('.r66-wb').count(), 0, 'not for someone here today'); eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 66: install page explains the steps, offers a button when the browser allows it, checks offline, and links from the footer', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/install'); await page.waitForSelector('#inst-off'); ok(/Install|install/.test(await page.textContent('#inst-steps')), 'steps shown');
    await page.waitForFunction(() => /Offline:/.test(document.querySelector('#inst-off').textContent)); ok(/airplane mode/.test(await page.textContent('#inst-off')), 'offline proof explained');
    await page.evaluate(() => { const ev = new Event('beforeinstallprompt'); ev.prompt = () => { window.__prompted = 1; }; ev.userChoice = Promise.resolve({ outcome: 'dismissed' }); window.dispatchEvent(ev); });
    await go(page, '/progress'); await go(page, '/install'); await page.waitForSelector('[data-act="inst-go"]'); await page.click('[data-act="inst-go"]'); eq(await page.evaluate(() => window.__prompted), 1, 'native prompt opened');
    ok(/no account/i.test(await page.textContent('#main') || ''), 'no account stated'); await go(page, '/'); ok(await page.locator('.foot-install').count() === 1, 'footer link');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 66: twenty quick terminal tasks exist, are short, and open', async () => {
    const { ctx, page, issues } = await open(); await go(page, '/'); const labs = await page.evaluate(() => window.ACADEMY.termlabs.filter((l) => /^q-/.test(l.id)).map((l) => [l.id, l.minutes, l.title]));
    eq(labs.length, 20, 'twenty quick labs'); ok(labs.every((l) => l[1] <= 5 && /^Quick: /.test(l[2])), 'five minutes or less and named Quick');
    await go(page, '/terminal-labs/bash'); ok(/Quick: greet with a default/.test(await page.textContent('#main')), 'listed under Shell scripting');
    await go(page, '/terminal-lab/q-sh-greet'); await page.waitForSelector('#main h1'); ok(/Quick: greet with a default/.test(await page.textContent('#main h1')), 'lab opens'); eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
  await test('round 66: motion is on by default, off under reduced motion, and a passed result gets a drawn tick', async () => {
    const calm = await open(); await go(calm.page, '/'); eq(await calm.page.evaluate(() => document.documentElement.classList.contains('r66-motion')), false, 'off under reduced motion'); await calm.ctx.close();
    const { ctx, page, issues } = await open({ motion: true }); await go(page, '/'); const p = emptyProgress(); p.lessons = doneMap(MODS['linux'].lessons.slice(0, 3)); await setProgress(page, p);
    eq(await page.evaluate(() => document.documentElement.classList.contains('r66-motion')), true, 'on by default'); await go(page, '/revise'); await page.waitForSelector('#rv-card');
    for (let i = 0; i < 5; i++) { await page.click('#rv-card'); await page.click('#rv-rate [data-r="good"]'); await page.waitForTimeout(220); }
    await page.waitForSelector('.r66-done .r66-tick'); ok(true, 'tick drawn'); await page.evaluate(() => document.documentElement.setAttribute('data-a-motion', 'off'));
    await page.waitForTimeout(50); eq(await page.evaluate(() => document.documentElement.classList.contains('r66-motion')), false, 'the Motion setting turns it off');
    eq(issues.length, 0, issues.slice(0, 3).join(' | ')); await ctx.close();
  });
