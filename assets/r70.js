/* Round 70: notes and highlights, phone tab bar, flashcard swipe, calendar reminder, storage check, update prompt.
   Everything runs in this browser. Notes live in the progress data, so they travel with the export and the transfer code. Nothing is sent anywhere. */
window.MargaR70Update = function (reload) {
  'use strict';
  var h = location.hash || '', a = document.activeElement, typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'radio';
  var busy = typing || /^#\/(lesson|terminal-lab|incident-sim|mock|flashcards|interview-mode|game|drills|fixit|puzzle|logs|notes)/.test(h);
  if (!busy) { reload(); return; }
  if (document.getElementById('r70-update')) return;
  var b = document.createElement('div'); b.id = 'r70-update'; b.className = 'r70-update'; b.setAttribute('role', 'status');
  b.innerHTML = '<span>A new version of MARGA is ready.</span> <button type="button" class="btn btn-primary" data-r70="reload">Reload now</button> <button type="button" class="btn btn-quiet" data-r70="later">Later</button>';
  b.addEventListener('click', function (ev) { var t = ev.target && ev.target.closest && ev.target.closest('[data-r70]'); if (!t) return; if (t.getAttribute('data-r70') === 'reload') reload(); else b.remove(); });
  document.body.appendChild(b);
};
window.MargaR70 = function (A) {
  'use strict';
  var D = A.D, e = A.e, $ = A.$, $$ = A.$$, view = A.view, plural = A.plural;
  function bag() {
    var S = A.state();
    if (!S.r70 || typeof S.r70 !== 'object' || Array.isArray(S.r70)) S.r70 = {};
    if (!S.r70.notes || typeof S.r70.notes !== 'object' || Array.isArray(S.r70.notes)) S.r70.notes = {};
    return S.r70;
  }
  function download(name, type, text) {
    var blob = new Blob([text], { type: type }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- 2. notes and highlights ---------- */
  function lessonNote(lid) { var n = bag().notes[lid]; return n && typeof n === 'object' ? n : { n: '', h: [] }; }
  function noteCount(lid) { var n = lessonNote(lid); return (n.n ? 1 : 0) + (Array.isArray(n.h) ? n.h.length : 0); }
  function listHtml(lid) {
    var h = lessonNote(lid).h || [];
    return h.length ? '<ul class="r70-hl">' + h.map(function (t, i) { return '<li><blockquote>' + e(t) + '</blockquote><button type="button" class="btn btn-quiet" data-act="r70-hdel" data-i="' + i + '" aria-label="Remove this highlight">Remove</button></li>'; }).join('') + '</ul>' : '<p class="small">No highlights yet. Select a sentence in the lesson, then press Add selected text.</p>';
  }
  function notesBox(lid) {
    var n = lessonNote(lid), c = noteCount(lid);
    var d = document.createElement('details'); d.className = 'wrap r70-notes'; d.setAttribute('data-lid', lid); if (c) d.open = true;
    d.innerHTML = '<summary>My notes <span class="r70-count">' + (c ? '(' + c + ')' : '') + '</span></summary>' +
      '<p class="small">Saved on this device only. They go with your backup and transfer code.</p>' +
      '<label class="field" for="r70-note"><span>Your note for this lesson</span><textarea id="r70-note" rows="4" maxlength="3000">' + e(n.n || '') + '</textarea></label>' +
      '<div class="actions"><button type="button" class="btn btn-primary" data-act="r70-nsave">Save note</button><button type="button" class="btn btn-quiet r70-addsel" data-act="r70-hadd">Add selected text</button><a class="btn btn-quiet" href="#/notes">All my notes</a></div>' +
      '<p class="small" id="r70-nmsg" role="status"></p><div id="r70-hl">' + listHtml(lid) + '</div>';
    var ab = d.querySelector('.r70-addsel'); ab.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    return d;
  }
  function curLid() { var m = (location.hash || '').match(/^#\/lesson\/([\w-]+)\/([\w-]+)/); return m ? m[1] + '/' + m[2] : ''; }
  function refreshCount(lid) { var c = $('.r70-count'); if (c) { var n = noteCount(lid); c.textContent = n ? '(' + n + ')' : ''; } var l = $('#r70-hl'); if (l) l.innerHTML = listHtml(lid); }
  function put(lid, fn) {
    var b = bag(), n = lessonNote(lid); n = { n: n.n || '', h: Array.isArray(n.h) ? n.h.slice() : [], t: Date.now() };
    fn(n);
    if (!n.n && !n.h.length) delete b.notes[lid]; else b.notes[lid] = n;
    if (Object.keys(b.notes).length > 400) { A.toast('That is the most notes this device keeps. Export and clear some first.'); return false; }
    A.save(); refreshCount(lid); return true;
  }
  A.onAct('r70-nsave', function () {
    var lid = curLid(); if (!lid) return; var t = $('#r70-note').value.trim().slice(0, 3000);
    if (put(lid, function (n) { n.n = t; })) { $('#r70-nmsg').textContent = t ? 'Note saved on this device.' : 'Note cleared.'; }
  });
  A.onAct('r70-hadd', function () {
    var lid = curLid(); if (!lid) return; var sel = window.getSelection ? window.getSelection() : null, msg = $('#r70-nmsg');
    var txt = sel ? String(sel).replace(/\s+/g, ' ').trim() : '';
    var an = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentNode) : null;
    if (!txt || !an || !an.closest || !an.closest('#main') || an.closest('.r70-notes')) { msg.textContent = 'Select some text in the lesson first, then press Add selected text.'; return; }
    txt = txt.slice(0, 400);
    var cur = lessonNote(lid).h || [];
    if (cur.indexOf(txt) >= 0) { msg.textContent = 'That text is already saved.'; return; }
    if (cur.length >= 30) { msg.textContent = 'Thirty highlights is the limit for one lesson.'; return; }
    if (put(lid, function (n) { n.h.push(txt); })) msg.textContent = 'Highlight saved.';
  });
  A.onAct('r70-hdel', function (el) {
    var lid = curLid(); if (!lid) return; var i = parseInt(el.getAttribute('data-i'), 10);
    put(lid, function (n) { if (i >= 0 && i < n.h.length) n.h.splice(i, 1); });
  });

  function allNotes() {
    var b = bag(), out = [];
    Object.keys(b.notes).forEach(function (lid) {
      var n = b.notes[lid]; if (!n || typeof n !== 'object') return;
      var h = Array.isArray(n.h) ? n.h.filter(function (x) { return typeof x === 'string'; }) : [], t = typeof n.n === 'string' ? n.n : '';
      if (!t && !h.length) return;
      var L = A.LES[lid], m = A.MOD[lid.split('/')[0]];
      out.push({ lid: lid, title: L ? L.title : lid, mod: m ? m.title : '', n: t, h: h, at: n.t || 0 });
    });
    out.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    return out;
  }
  function notesMd(list) {
    var s = '# My MARGA notes\n\nExported from marga.eknathalabs.com. These notes were saved on this device only.\n\n';
    list.forEach(function (x) {
      s += '## ' + x.title + (x.mod ? ' (' + x.mod + ')' : '') + '\n\n';
      if (x.n) s += x.n + '\n\n';
      x.h.forEach(function (t) { s += '> ' + t.replace(/\n/g, ' ') + '\n\n'; });
    });
    return s;
  }
  function notesPage() {
    var list = allNotes();
    view.title = 'My notes | MARGA by EknathaLabs'; view.nav = 'progress';
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/progress">My progress</a></nav><h1>My notes</h1>' +
      '<p class="lede">Notes and highlights you saved while reading. They stay on this device and travel with your backup and transfer code.</p></section>' +
      '<div class="wrap r70-nlist">' + (list.length ? '<div class="actions"><button type="button" class="btn btn-quiet" data-act="r70-nexport">Download as Markdown</button></div>' +
      list.map(function (x) {
        return '<article class="card"><h2 class="sub-h"><a href="#/lesson/' + e(x.lid) + '">' + e(x.title) + '</a></h2>' + (x.mod ? '<p class="small">' + e(x.mod) + '</p>' : '') +
          (x.n ? '<p class="r70-nbody">' + e(x.n) + '</p>' : '') + x.h.map(function (t) { return '<blockquote>' + e(t) + '</blockquote>'; }).join('') +
          '<div class="actions"><a class="btn btn-quiet" href="#/lesson/' + e(x.lid) + '">Open the lesson</a><button type="button" class="btn btn-quiet" data-act="r70-ndel" data-lid="' + e(x.lid) + '">Delete these notes</button></div></article>';
      }).join('') : '<p>No notes yet. Open any lesson and use My notes under the title.</p><p><a class="btn btn-primary" href="#/skills">Browse skills</a></p>') + '</div>';
  }
  A.addRoute(/^\/notes$/, notesPage);
  A.onAct('r70-nexport', function () { var l = allNotes(); if (l.length) download('marga-notes.md', 'text/markdown', notesMd(l)); });
  A.onAct('r70-ndel', function (el) {
    var lid = el.getAttribute('data-lid'); if (el.getAttribute('data-sure') !== '1') { el.setAttribute('data-sure', '1'); el.textContent = 'Press again to delete'; return; }
    var b = bag(); delete b.notes[lid]; A.save(); A.route();
  });
  A.extraIndex.push(['My notes', 'Notes and highlights you saved in lessons', '#/notes', 'notes highlights saved my notes export']);

  /* ---------- 3. calendar reminder (a file you add yourself; nothing is scheduled by the site) ---------- */
  var DAYS = [['MO', 'Mon'], ['TU', 'Tue'], ['WE', 'Wed'], ['TH', 'Thu'], ['FR', 'Fri'], ['SA', 'Sat'], ['SU', 'Sun']];
  function esc(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function icsText(days, hhmm, minutes) {
    var now = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    var ymd = now.getFullYear() + p(now.getMonth() + 1) + p(now.getDate()), t = hhmm.replace(':', '') + '00';
    var stamp = now.getUTCFullYear() + p(now.getUTCMonth() + 1) + p(now.getUTCDate()) + 'T' + p(now.getUTCHours()) + p(now.getUTCMinutes()) + p(now.getUTCSeconds()) + 'Z';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EknathaLabs//MARGA//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:marga-reminder-' + stamp + '@marga.eknathalabs.com', 'DTSTAMP:' + stamp,
      'DTSTART:' + ymd + 'T' + t, 'DURATION:PT' + minutes + 'M', 'RRULE:FREQ=WEEKLY;BYDAY=' + days.join(','), 'SUMMARY:' + esc('Study with MARGA'), 'DESCRIPTION:' + esc('A short MARGA session. ' + location.origin + '/'),
      'URL:' + location.origin + '/', 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc('Study with MARGA'), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  }
  window.__r70ics = icsText;
  function reminderBox() {
    var g = A.state().wg || 3, def = { 1: ['WE'], 2: ['TU', 'TH'], 3: ['MO', 'WE', 'FR'], 4: ['MO', 'TU', 'TH', 'FR'], 5: ['MO', 'TU', 'WE', 'TH', 'FR'], 6: ['MO', 'TU', 'WE', 'TH', 'FR', 'SA'], 7: ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] }[Math.min(7, Math.max(1, g))];
    var d = document.createElement('section'); d.className = 'wrap r70-remind'; d.setAttribute('aria-labelledby', 'r70r-h');
    d.innerHTML = '<h2 class="sub-h" id="r70r-h">Add a reminder to your calendar</h2><p class="small">This makes a calendar file that repeats weekly. Your calendar app sets the reminder, so MARGA sends no notifications and needs no permission.</p>' +
      '<fieldset class="r70-days"><legend class="small">Days</legend>' + DAYS.map(function (x) { return '<label class="r70-day"><input type="checkbox" value="' + x[0] + '"' + (def.indexOf(x[0]) >= 0 ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '</fieldset>' +
      '<label class="field" for="r70-time"><span>Time</span><input id="r70-time" type="time" value="19:00"></label>' +
      '<label class="field" for="r70-len"><span>Length</span><select id="r70-len"><option value="10">10 minutes</option><option value="20" selected>20 minutes</option><option value="40">40 minutes</option></select></label>' +
      '<div class="actions"><button type="button" class="btn btn-quiet" data-act="r70-ics">Download calendar file</button></div><p class="small" id="r70-imsg" role="status"></p>';
    return d;
  }
  A.onAct('r70-ics', function () {
    var days = $$('.r70-day input:checked').map(function (x) { return x.value; }), t = $('#r70-time').value, m = $('#r70-len').value, msg = $('#r70-imsg');
    if (!days.length) { msg.textContent = 'Pick at least one day.'; return; }
    if (!/^\d{2}:\d{2}$/.test(t)) { msg.textContent = 'Pick a time.'; return; }
    download('marga-reminder.ics', 'text/calendar', icsText(days, t, parseInt(m, 10) || 20));
    msg.textContent = 'Downloaded. Open the file to add it to your calendar.';
  });

  /* ---------- 4. storage check ---------- */
  function mb(n) { return n >= 1048576 ? (Math.round(n / 104857.6) / 10) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function storageBox() {
    var d = document.createElement('section'); d.className = 'wrap r70-storage'; d.setAttribute('aria-labelledby', 'r70s-h');
    d.innerHTML = '<h2 class="sub-h" id="r70s-h">Storage on this device</h2><p class="small">Every lesson is kept for offline use, so the site takes a few tens of megabytes. Phones can clear site data when space runs low unless the browser agrees to keep it.</p>' +
      '<div class="actions"><button type="button" class="btn btn-quiet" data-act="r70-store">Check storage</button><button type="button" class="btn btn-quiet" data-act="r70-persist">Ask the browser to keep my data</button></div><p class="small" id="r70-smsg" role="status"></p>';
    return d;
  }
  A.onAct('r70-store', function () {
    var m = $('#r70-smsg'); if (!navigator.storage || !navigator.storage.estimate) { m.textContent = 'This browser cannot report storage use.'; return; }
    Promise.all([navigator.storage.estimate(), navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(false)]).then(function (r) {
      m.textContent = 'Using ' + mb(r[0].usage || 0) + (r[0].quota ? ' of about ' + mb(r[0].quota) : '') + '. Kept when space is low: ' + (r[1] ? 'yes' : 'not guaranteed') + '.';
    }, function () { m.textContent = 'Could not read storage use.'; });
  });
  A.onAct('r70-persist', function () {
    var m = $('#r70-smsg'); if (!navigator.storage || !navigator.storage.persist) { m.textContent = 'This browser cannot do that.'; return; }
    navigator.storage.persist().then(function (ok) { m.textContent = ok ? 'Done. The browser will keep your progress and offline copy when space is low.' : 'The browser said no. Export a backup now and then to be safe.'; }, function () { m.textContent = 'The browser said no. Export a backup now and then to be safe.'; });
  });

  /* ---------- 5. phone tab bar ---------- */
  var TABS = [['', 'Home', '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/>'],
    ['skills', 'Skills', '<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>'],
    ['practice', 'Practice', '<path d="M5 6l6 6-6 6M13 18h6"/>'],
    ['progress', 'Progress', '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>']];
  function tabBar() {
    if ($('#r70-tabs')) return;
    var n = document.createElement('nav'); n.id = 'r70-tabs'; n.className = 'r70-tabs'; n.setAttribute('aria-label', 'Quick navigation');
    n.innerHTML = TABS.map(function (t) { return '<a href="#/' + t[0] + '" data-tab="' + t[0] + '"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + t[2] + '</svg><span>' + t[1] + '</span></a>'; }).join('') +
      '<button type="button" data-act="menu" aria-label="More: open the full menu"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>More</span></button>';
    document.body.appendChild(n);
    document.addEventListener('focusin', function (ev) { var t = ev.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'checkbox' && t.type !== 'radio' && t.type !== 'button') document.documentElement.classList.add('r70-kb'); });
    document.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) document.documentElement.classList.remove('r70-kb'); }, 50); });
  }
  function markTab(h) {
    var seg = (h.split('/')[1] || ''), on = seg === 'lesson' || seg === 'path' || seg === 'module' ? 'skills' : (/^(practice|flashcards|revise|five|terminal-lab|incident-sim|interview|interview-mode|logs|fixit|puzzle|drills|game|mock|cmd)$/.test(seg) ? 'practice' : (/^(progress|dashboard|notes|mastery)$/.test(seg) ? 'progress' : seg));
    $$('#r70-tabs a').forEach(function (a) { var m = a.getAttribute('data-tab') === on; if (m) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  /* ---------- 6. flashcard swipe ---------- */
  var tx = null;
  document.addEventListener('touchstart', function (ev) { var c = ev.target && ev.target.closest && ev.target.closest('.fc-card'); if (!c || !ev.touches || ev.touches.length !== 1) { tx = null; return; } tx = { x: ev.touches[0].clientX, y: ev.touches[0].clientY }; }, { passive: true });
  document.addEventListener('touchend', function (ev) {
    if (!tx || !ev.changedTouches || !ev.changedTouches.length) return;
    var dx = ev.changedTouches[0].clientX - tx.x, dy = ev.changedTouches[0].clientY - tx.y; tx = null;
    if (Math.abs(dx) < 60 || Math.abs(dy) > 50) return;
    var card = $('.fc-card'); if (!card) return;
    if (!card.classList.contains('flipped')) { card.click(); return; }
    var btn = $('[data-act="fc-rate"][data-r="' + (dx > 0 ? 'k' : 'l') + '"]'); if (btn) btn.click();
  }, { passive: true });

  /* ---------- hooks ---------- */
  A.afterRoute(function (h) {
    tabBar(); markTab(h);
    var main = $('#main'); if (!main) return;
    if (/^\/lesson\/[\w-]+\/[\w-]+$/.test(h) && !$('.r70-notes')) { var lh = $('.lesson-head'); if (lh) lh.insertAdjacentElement('afterend', notesBox(curLid())); }
    if (h === '/dashboard' && !$('.r70-remind')) main.appendChild(reminderBox());
    if (h === '/progress' && !$('.r70-storage')) {
      main.appendChild(storageBox());
      var nl = document.createElement('p'); nl.className = 'wrap small'; nl.innerHTML = '<a href="#/notes">My notes</a> (' + plural(allNotes().length, 'lesson') + ' with notes)'; main.appendChild(nl);
    }
    if (h === '/flashcards' && !$('.r70-swipe') && 'ontouchstart' in window) { var f = $('.mock-setup'); if (f) f.insertAdjacentHTML('beforeend', '<p class="small r70-swipe">On a touch screen, tap to flip. After flipping, swipe right if you know it and left if you are still learning.</p>'); }
  });
};
