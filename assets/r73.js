/* Round 73: design review practice and the timed practical ("Prove it"). Everything runs in this browser.
   Nothing is sent anywhere. The practical is self-reported: it is not a certification. */
window.MargaR73 = function (A) {
  'use strict';
  var $ = A.$, e = A.e, view = A.view, D = A.D;

  function today() { return A.dayKey ? A.dayKey() : new Date().toISOString().slice(0, 10); }
  function bagOf(k) { var s = A.state(); if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {}; return s[k]; }
  function hash(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; }
  function modTitle(id) { var m = A.MOD && A.MOD[id]; return m ? m.title : id; }

  /* ------------------------------------------------------------ design review */
  var REV = D.dreview || [];
  function revFind(id) { for (var i = 0; i < REV.length; i++) if (REV[i].id === id) return REV[i]; return null; }
  function shuffled(r) { return r.statements.slice().sort(function (a, b) { return hash(r.id + a.id) - hash(r.id + b.id); }); }

  A.addRoute(/^\/design-review$/, function () {
    var b = bagOf('dr'), n = REV.filter(function (r) { return b[r.id]; }).length;
    view.title = 'Design review practice | MARGA by EknathaLabs'; view.nav = 'practice';
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/practice">Practice</a></nav><h1>Design review practice</h1>' +
      '<p class="lede">Read a design and mark what is wrong with it. Some of the points you see are real flaws and some are sound choices that only look suspicious, so you have to judge each one. ' + n + ' of ' + REV.length + ' reviewed.</p></section>' +
      '<div class="wrap narrow"><ul class="prac">' + REV.map(function (r) {
        var s = b[r.id];
        return '<li><a href="#/design-review/' + e(r.id) + '"><strong>' + e(r.title) + '</strong><span>' + e(modTitle(r.module)) + '. ' + e(r.level) + '. About ' + r.minutes + ' minutes.' + (s ? ' Best score: ' + s.best + ' of ' + s.total + '.' : '') + '</span></a></li>';
      }).join('') + '</ul><p class="small">These are teaching scenarios. Good engineers sometimes disagree on a point, so read the reason given for each one.</p></div>';
    view.after = null;
  });

  A.addRoute(/^\/design-review\/([\w-]+)$/, function (id) {
    var r = revFind(id);
    if (!r) { view.title = 'Design review not found | MARGA'; view.nav = 'practice'; view.html = '<section class="page-head wrap"><h1>That review does not exist</h1><p><a href="#/design-review">See all design reviews</a></p></section>'; view.after = null; return; }
    view.title = r.title + ' | Design review | MARGA by EknathaLabs'; view.nav = 'practice';
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/practice">Practice</a> / <a href="#/design-review">Design review</a></nav><h1>' + e(r.title) + '</h1><p class="lede">' + e(r.scenario) + '</p></section>' +
      '<div class="wrap narrow dr" data-id="' + e(r.id) + '">' +
      '<h2 class="sub-h">The design</h2><ul class="dr-parts">' + r.parts.map(function (p) { return '<li><strong>' + e(p.name) + '.</strong> ' + e(p.note) + '</li>'; }).join('') + '</ul>' +
      '<h2 class="sub-h">Which of these are real problems?</h2><p class="small">Tick each statement that describes a flaw. Leave sound choices unticked.</p>' +
      '<fieldset class="dr-list"><legend class="sr-only">Statements about the design</legend>' + shuffled(r).map(function (s) {
        return '<label class="dr-item" data-sid="' + e(s.id) + '"><input type="checkbox" value="' + e(s.id) + '"> <span>' + e(s.text) + '</span><span class="dr-res small" aria-live="polite"></span></label>';
      }).join('') + '</fieldset>' +
      '<div class="actions"><button type="button" class="btn btn-primary" data-act="dr-check">Check my review</button> <button type="button" class="btn btn-quiet" data-act="dr-reset">Start again</button></div>' +
      '<div id="dr-out" aria-live="polite"></div></div>';
    view.after = null;
  });

  A.onAct('dr-check', function () {
    var w = $('.dr'); if (!w) return; var r = revFind(w.getAttribute('data-id')); if (!r) return;
    var right = 0, found = 0, flaws = 0, missed = 0, wrongTick = 0;
    r.statements.forEach(function (s) {
      var lab = w.querySelector('.dr-item[data-sid="' + s.id + '"]'), box = lab.querySelector('input'), res = lab.querySelector('.dr-res');
      var ok = box.checked === s.flaw; if (s.flaw) flaws++;
      if (ok) right++; if (s.flaw && box.checked) found++; if (s.flaw && !box.checked) missed++; if (!s.flaw && box.checked) wrongTick++;
      lab.className = 'dr-item ' + (ok ? 'dr-ok' : 'dr-bad'); box.disabled = true;
      res.textContent = ' ' + (ok ? 'Correct. ' : (s.flaw ? 'Missed. ' : 'Not a flaw. ')) + (s.flaw ? 'This is a real problem: ' : 'This is a sound choice: ') + s.why;
    });
    var total = r.statements.length, b = bagOf('dr'), prev = b[r.id];
    if (!prev || right > prev.best) b[r.id] = { best: right, total: total, date: today() };
    A.markActive(); A.save();
    $('#dr-out').innerHTML = '<div class="result ' + (right === total ? 'pass' : 'fail') + '" role="status"><h3>' + right + ' of ' + total + ' judged correctly</h3><p>You found ' + found + ' of ' + flaws + ' real problems' +
      (wrongTick ? ' and flagged ' + wrongTick + ' sound choice' + (wrongTick === 1 ? '' : 's') : '') + (missed ? '. ' + missed + ' flaw' + (missed === 1 ? ' was' : 's were') + ' missed' : '') + '.</p>' +
      (r.lesson ? '<p><a href="#/lesson/' + e(r.lesson) + '">Read the lesson behind this review</a></p>' : '') + '</div>';
  });
  A.onAct('dr-reset', function () { var w = $('.dr'); if (w) A.route(); });

  /* ------------------------------------------------------------ prove it: a timed, self-reported practical */
  var LABS = D.termlabs || [], LV = ['Beginner', 'Intermediate', 'Advanced'];
  function labsFor(mod) { return LABS.filter(function (l) { return l.module === mod; }); }
  function picks(mod) {
    var all = labsFor(mod), out = [];
    LV.forEach(function (lv) { var c = all.filter(function (l) { return l.level === lv; }).sort(function (a, b) { return hash(mod + a.id) - hash(mod + b.id); }); if (c.length) out.push(c[0]); });
    all.slice().sort(function (a, b) { return hash(mod + a.id) - hash(mod + b.id); }).forEach(function (l) { if (out.length < 3 && out.indexOf(l) < 0) out.push(l); });
    return out.slice(0, 3);
  }
  function provable() { var seen = {}, r = []; LABS.forEach(function (l) { if (!seen[l.module]) { seen[l.module] = 1; if (labsFor(l.module).length >= 3) r.push(l.module); } }); return r; }
  function labState(l, start) {
    var t = bagOf('tl')[l.id];
    if (!start || !t || !t.l || t.l < start) return { done: false, why: 'Not done since the attempt started.' };
    if (t.s) return { done: false, why: 'You showed the solution. Reset the lab and solve it without it.' };
    if ((t.h || 0) > 1) return { done: false, why: 'You used ' + t.h + ' hints. At most one hint is allowed.' };
    return { done: true, why: 'Done on ' + t.l + '.' };
  }

  A.addRoute(/^\/prove$/, function () {
    var b = bagOf('pv'), mods = provable();
    view.title = 'Prove it: timed practicals | MARGA by EknathaLabs'; view.nav = 'practice';
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/practice">Practice</a></nav><h1>Prove it</h1>' +
      '<p class="lede">Pick a skill, then solve three of its terminal labs with no solution shown and at most one hint. You get a dated summary you can keep or share. It is self-reported: the labs run in your browser, so this is a practice record and not a certification.</p></section>' +
      '<div class="wrap narrow"><ul class="prac">' + mods.map(function (m) {
        var s = b[m]; return '<li><a href="#/prove/' + e(m) + '"><strong>' + e(modTitle(m)) + '</strong><span>' + (s && s.pass ? 'Passed on ' + e(s.pass) + '.' : (s && s.start ? 'In progress since ' + e(s.start) + '.' : 'Three labs, about 30 minutes.')) + '</span></a></li>';
      }).join('') + '</ul></div>';
    view.after = null;
  });

  A.addRoute(/^\/prove\/([\w-]+)$/, function (mod) {
    var ls = picks(mod);
    if (labsFor(mod).length < 3) { view.title = 'Prove it | MARGA'; view.nav = 'practice'; view.html = '<section class="page-head wrap"><h1>No practical for this skill yet</h1><p>A practical needs at least three terminal labs. <a href="#/prove">See skills with a practical</a></p></section>'; view.after = null; return; }
    var b = bagOf('pv'), s = b[mod] || {}, st = ls.map(function (l) { return labState(l, s.start); }), all = !!s.start && st.every(function (x) { return x.done; });
    if (all && !s.pass) { s.pass = today(); b[mod] = s; A.save(); }
    var passed = !!s.pass;
    view.title = 'Prove it: ' + modTitle(mod) + ' | MARGA by EknathaLabs'; view.nav = 'practice';
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/practice">Practice</a> / <a href="#/prove">Prove it</a></nav><h1>Prove it: ' + e(modTitle(mod)) + '</h1>' +
      '<p class="lede">Solve all three labs without showing a solution and with at most one hint each. Aim for about 30 minutes in one sitting.</p></section>' +
      '<div class="wrap narrow pv" data-mod="' + e(mod) + '">' +
      '<ol class="steps">' + ls.map(function (l, i) { return '<li><a href="#/terminal-lab/' + e(l.id) + '"><strong>' + e(l.title) + '</strong></a> <span class="small">' + e(l.level) + ', ' + l.minutes + ' min. ' + (s.start ? e(st[i].why) : '') + '</span>' + (s.start && st[i].done ? ' <span class="small">Done.</span>' : '') + '</li>'; }).join('') + '</ol>' +
      (s.start ? '<p class="small">Attempt started on ' + e(s.start) + '. Labs done on or after that day count.</p>' : '<p class="actions"><button type="button" class="btn btn-primary" data-act="pv-start">Start the attempt</button></p>') +
      (s.start && !passed ? '<p class="actions"><button type="button" class="btn btn-quiet" data-act="pv-refresh">Check my progress</button> <button type="button" class="btn btn-quiet" data-act="pv-restart">Start a new attempt</button></p>' : '') +
      (passed ? '<div class="result pass" role="status"><h3>Passed on ' + e(s.pass) + '</h3><p id="pv-proof">I completed a timed practical for ' + e(modTitle(mod)) + ' on MARGA by EknathaLabs on ' + e(s.pass) + ': three terminal labs (' + ls.map(function (l) { return e(l.title); }).join('; ') + ') with no solution shown and at most one hint each. Self-reported practice record, not a certification.</p>' +
        '<p class="actions"><button type="button" class="btn btn-quiet" data-act="pv-copy">Copy this summary</button> <button type="button" class="btn btn-quiet" data-act="pv-print">Print</button></p></div>' : '') +
      '<p class="small">This is a self-reported practice record, not a certification. The labs are simulated terminals, so passing shows practice with the commands and the method. It does not show experience on real systems. Date of the attempt is the day on your device.</p></div>';
    view.after = null;
  });
  A.onAct('pv-start', function () { var w = $('.pv'); if (!w) return; var b = bagOf('pv'); b[w.getAttribute('data-mod')] = { start: today() }; A.markActive(); A.save(); A.route(); });
  A.onAct('pv-restart', function () { var w = $('.pv'); if (!w) return; var b = bagOf('pv'); b[w.getAttribute('data-mod')] = { start: today() }; A.save(); A.route(); });
  A.onAct('pv-refresh', function () { A.route(); });
  A.onAct('pv-print', function () { try { window.print(); } catch (x) { /* ignore */ } });
  A.onAct('pv-copy', function () {
    var p = $('#pv-proof'); if (!p) return; var t = p.textContent;
    try { navigator.clipboard.writeText(t).then(function () { A.toast('Copied.'); }, function () { A.toast('Select the text and copy it.'); }); } catch (x) { A.toast('Select the text and copy it.'); }
  });
};
