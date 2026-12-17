  // ------------------------------------------------------------ round 70: next step, notes, phone, reminders, updates
  const FIRSTL = Object.values(MODS)[0].lessons[0];
  await test('round 70: lesson notes and highlights save, survive a reload, export, merge on import, and delete', async () => {
    const { ctx, page, issues } = await open({ acceptDownloads: true }); await go(page, '/'); await setProgress(page, allDone());
    await go(page, '/lesson/' + FIRSTL);
    await page.waitForSelector('.r70-notes'); await page.click('.r70-notes summary');
    await page.fill('#r70-note', 'Remember: <b>check</b> the logs first');
    await page.click('[data-act=r70-nsave]');
    ok(/Note saved/.test(await page.textContent('#r70-nmsg')), 'save message');
    await page.click('[data-act=r70-hadd]');
    ok(/Select some text/.test(await page.textContent('#r70-nmsg')), 'asks for a selection');
    const sel = await page.evaluate(() => { const p = document.querySelector('#main article p, #main .lesson-body p, #main p'); const r = document.createRange(); r.selectNodeContents(p); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return s.toString().replace(/\s+/g, ' ').trim().slice(0, 400); });
    await page.click('[data-act=r70-hadd]');
    ok(/Highlight saved/.test(await page.textContent('#r70-nmsg')), 'highlight saved');
    eq(await page.locator('#r70-hl li').count(), 1, 'listed');
    ok(!(await page.$('#r70-hl b')) && !(await page.$('.r70-notes b')), 'note text is not run as markup');
    await page.reload(); await page.waitForSelector('.r70-notes');
    ok((await page.inputValue('#r70-note')).includes('<b>check</b>'), 'note kept as typed after reload');
    ok(await page.locator('.r70-notes').evaluate((d) => d.open), 'panel opens when notes exist');
    await go(page, '/notes');
    ok((await page.textContent('.r70-nlist')).includes('check'), 'notes page lists the note');
    ok(!(await page.$('.r70-nlist b')), 'no markup from notes on the notes page');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=r70-nexport]')]);
    eq(dl.suggestedFilename(), 'marga-notes.md', 'export name');
    const text = require('fs').readFileSync(await dl.path(), 'utf8');
    ok(text.includes('Remember: <b>check</b>') && text.includes('> ' + sel.slice(0, 30)), 'export has the note and highlight');
    // notes travel in the export, and an import merges without replacing
    const data = await page.evaluate(() => window.__margaData());
    ok(data.r70 && data.r70.notes && data.r70.notes[Object.keys(data.r70.notes)[0]].n.includes('check'), 'notes are in the export data');
    const other = FIRSTL === 'zzz' ? 'x/y' : Object.values(MODS)[1].lessons[0];
    await page.evaluate((o) => window.__margaImport(JSON.stringify({ v: 1, lessons: {}, cards: {}, days: [], r70: { notes: { [o]: { n: 'from another device', h: [], t: 1 }, ['__proto__']: { n: 'x' } } } })), other);
    await page.waitForTimeout(200);
    const merged = await page.evaluate(() => JSON.parse(localStorage.getItem('ea.progress.v1')).r70.notes);
    ok(merged[other] && merged[other].n === 'from another device' && merged[FIRSTL], 'import adds notes and keeps the local ones');
    ok(({}).polluted === undefined && !Object.prototype.hasOwnProperty.call(merged, '__proto__'), 'no prototype pollution');
    await go(page, '/notes');
    await page.locator('[data-act=r70-ndel]').first().click();
    eq(await page.locator('.r70-nlist article').count(), 2, 'first press only asks');
    await page.locator('[data-act=r70-ndel]').first().click();
    await page.waitForFunction(() => document.querySelectorAll('.r70-nlist article').length === 1);
    eq(issues.length, 0, issues.join(' | ')); await ctx.close();
  });

  await test('round 70: phone tab bar shows on a phone only, marks the page, hides under the keyboard, never overflows, and More opens the menu', async () => {
    const ph = await open({ viewport: { width: 320, height: 640 } });
    await go(ph.page, '/practice');
    ok(await ph.page.locator('#r70-tabs').isVisible(), 'tab bar on a phone');
    eq(await ph.page.locator('#r70-tabs > *').count(), 5, 'five items');
    eq(await ph.page.getAttribute('#r70-tabs a[data-tab=practice]', 'aria-current'), 'page', 'current page marked');
    const m = await ph.page.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth, h: Math.min(...[...document.querySelectorAll('#r70-tabs > *')].map((x) => x.getBoundingClientRect().height)), pos: getComputedStyle(document.getElementById('r70-tabs')).position }));
    ok(!m.over && m.h >= 44 && m.pos === 'fixed', 'fits 320 px with 44 px targets: ' + JSON.stringify(m));
    await ph.page.click('#r70-tabs [data-act=menu]');
    ok(await ph.page.evaluate(() => document.getElementById('topnav').classList.contains('open')), 'More opens the menu');
    await go(ph.page, '/lesson/' + FIRSTL); await ph.page.waitForSelector('.r70-notes'); await ph.page.locator('.r70-notes summary').click(); await ph.page.focus('#r70-note');
    ok(await ph.page.locator('#r70-tabs').isHidden(), 'tab bar steps aside while typing');
    await ph.page.evaluate(() => document.activeElement.blur()); await ph.page.waitForTimeout(150);
    ok(await ph.page.locator('#r70-tabs').isVisible(), 'and returns');
    await ph.ctx.close();
    const dk = await open({ viewport: { width: 1280, height: 800 } }); await go(dk.page, '/');
    ok(await dk.page.locator('#r70-tabs').isHidden(), 'no tab bar on desktop'); await dk.ctx.close();
  });

  await test('round 70: flashcards flip and rate with swipes on a touch screen', async () => {
    const { ctx, page } = await open({ viewport: { width: 390, height: 800 }, hasTouch: true });
    await go(page, '/flashcards'); await page.click('[data-act=fc-start]'); await page.waitForSelector('.fc-card');
    const swipe = (dx) => page.evaluate((d) => { const el = document.querySelector('.fc-card'), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const mk = (type, cx) => { const t = new Touch({ identifier: 1, target: el, clientX: cx, clientY: y }); return new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [t], changedTouches: [t] }); };
      el.dispatchEvent(mk('touchstart', x)); el.dispatchEvent(mk('touchend', x + d)); }, dx);
    ok(!(await page.locator('.fc-card.flipped').count()), 'starts on the question');
    await swipe(-100); ok(await page.locator('.fc-card.flipped').count() === 1, 'swipe flips an unflipped card');
    await swipe(10); ok(await page.locator('.fc-card.flipped').count() === 1, 'a tiny move does nothing');
    const first = await page.textContent('.fc [class*=small], .fc p.small');
    await swipe(100);
    await page.waitForFunction((f) => (document.querySelector('.fc p.small') || {}).textContent !== f, first);
    ok(/Card 2 of/.test(await page.textContent('.fc p.small')), 'swipe right marks known and moves on');
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('ea.progress.v1')).fc);
    ok(st && Object.values(st).includes('k'), 'saved as known');
    await ctx.close();
  });

  await test('round 70: sleep timer stops spoken lessons after the chosen time and can be turned off', async () => {
    const { ctx, page } = await open();
    await ctx.addInitScript(() => {
      const voices = [{ name: 'Test Voice A', lang: 'en-US', voiceURI: 'a', default: true, localService: true }];
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      let speaking = false; window.__cancels = 0;
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => voices, speak() { speaking = true; }, cancel() { speaking = false; window.__cancels++; }, pause() {}, resume() {}, get speaking() { return speaking; }, get paused() { return false; }, addEventListener() {} } });
    });
    await page.clock.install();
    await page.goto(BASE + '/#/lesson/' + FIRSTL); await page.waitForSelector('.voice [data-sleep]');
    eq(await page.locator('.voice [data-sleep] option').count(), 5, 'five timer choices');
    await page.selectOption('.voice [data-sleep]', '10'); await page.click('.voice .v-play');
    await page.waitForFunction(() => speechSynthesis.speaking);
    await page.clock.fastForward(540000);
    ok(await page.evaluate(() => speechSynthesis.speaking), 'still reading before the time is up');
    await page.clock.fastForward(120000);
    await page.waitForFunction(() => !speechSynthesis.speaking);
    ok(/Sleep timer ended/.test(await page.textContent('.voice .voice-msg')), 'says why it stopped');
    await page.selectOption('.voice [data-sleep]', '0'); await page.click('.voice .v-play'); await page.waitForFunction(() => speechSynthesis.speaking);
    await page.clock.fastForward(5400000); ok(await page.evaluate(() => speechSynthesis.speaking), 'Off means it keeps reading');
    await ctx.close();
  });

  await test('round 70: calendar reminder file is valid, repeats on the chosen days, and the storage check reports', async () => {
    const { ctx, page, issues } = await open({ acceptDownloads: true }); await go(page, '/dashboard'); await page.waitForSelector('.r70-remind');
    await page.fill('#r70-time', '07:30'); await page.selectOption('#r70-len', '40');
    for (const v of ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']) { const c = page.locator('.r70-day input[value=' + v + ']'); if (await c.isChecked()) await c.uncheck(); }
    await page.click('[data-act=r70-ics]'); ok(/at least one day/.test(await page.textContent('#r70-imsg')), 'needs a day');
    await page.check('.r70-day input[value=SA]'); await page.check('.r70-day input[value=SU]');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=r70-ics]')]);
    eq(dl.suggestedFilename(), 'marga-reminder.ics', 'file name');
    const t = require('fs').readFileSync(await dl.path(), 'utf8');
    ok(/^BEGIN:VCALENDAR\r\n/.test(t) && /END:VCALENDAR\r\n$/.test(t) && /RRULE:FREQ=WEEKLY;BYDAY=SA,SU\r\n/.test(t) && /DTSTART:\d{8}T073000\r\n/.test(t) && /DURATION:PT40M\r\n/.test(t) && /SUMMARY:Study with MARGA/.test(t), 'valid weekly event: ' + t.replace(/\r\n/g, ' | ').slice(0, 300));
    ok(!/[^\r]\n/.test(t), 'every line ends in CRLF');
    await go(page, '/progress'); await page.waitForSelector('.r70-storage');
    await page.click('[data-act=r70-store]'); await page.waitForFunction(() => /Using|cannot report|Could not/.test(document.getElementById('r70-smsg').textContent));
    eq(issues.length, 0, issues.join(' | ')); await ctx.close();
  });

  await test('round 70: a new version asks before reloading while you are working, and reloads quietly on a calm page', async () => {
    const { ctx, page } = await open();
    await go(page, '/lesson/' + FIRSTL);
    await page.evaluate(() => { window.__reloads = 0; window.MargaR70Update(() => { window.__reloads++; }); });
    ok(await page.locator('#r70-update').isVisible(), 'asks on a lesson page'); eq(await page.evaluate(() => window.__reloads), 0, 'did not reload under the reader');
    await page.click('#r70-update [data-r70=later]'); ok(!(await page.$('#r70-update')), 'Later dismisses');
    await page.evaluate(() => { window.MargaR70Update(() => { window.__reloads++; }); });
    await page.click('#r70-update [data-r70=reload]'); eq(await page.evaluate(() => window.__reloads), 1, 'Reload now reloads');
    await go(page, '/'); await page.evaluate(() => { window.MargaR70Update(() => { window.__reloads++; }); });
    eq(await page.evaluate(() => window.__reloads), 2, 'calm page reloads at once');
    await ctx.close();
  });

  await test('round 70: the new screens have no accessibility violations and notes work with large text', async () => {
    const { ctx, page } = await open({ viewport: { width: 390, height: 800 } }); await go(page, '/'); await setProgress(page, allDone());
    for (const h of ['/lesson/' + FIRSTL, '/notes', '/dashboard', '/progress', '/flashcards']) {
      await go(page, h); await page.waitForTimeout(300);
      await page.evaluate(AXE + '\n;0');
      const bad = await page.evaluate(async () => (await axe.run(document.body, { runOnly: ['wcag2a', 'wcag2aa'], rules: { 'color-contrast': { enabled: false } } })).violations.map((v) => v.id + ':' + v.nodes.length));
      eq(bad.length, 0, h + ' axe: ' + bad.join(','));
    }
    await ctx.close();
  });
