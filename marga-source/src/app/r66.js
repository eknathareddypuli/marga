/* Round 66: Revise 5, five minute mode, interview mode per skill, day in the life, welcome back, install and offline, and small motion touches.
   Everything runs in this browser. Progress stays on this device. Nothing here asks you to sign in, and nothing nags: each prompt can be hidden and stays hidden. */
window.MargaR66 = function (A) {
  'use strict';
  var D = A.D, e = A.e, $ = A.$, $$ = A.$$, view = A.view, plural = A.plural, shuffle = A.shuffle;
  var INTERVALS = [0, 1, 3, 7, 14, 30];
  var DAYS = D.days || [];
  var LABS = D.termlabs || [];

  function bag() { var S = A.state(); if (!S.r66 || typeof S.r66 !== 'object' || Array.isArray(S.r66)) S.r66 = {}; return S.r66; }
  function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || /^(off|reduce)$/.test(document.documentElement.getAttribute('data-a-motion') || ''); } catch (x) { return false; } }
  function mm(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60); }
  function modTitle(id) { return A.MOD[id] ? A.MOD[id].title : id; }
  function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000); }
  function currentLesson() { try { var p = A.PATH[A.state().path] || A.PATH.devops; return p ? A.nextInPath(p) : null; } catch (x) { return null; } }
  function crumbs(parent, label) { return '<nav class="crumbs" aria-label="Breadcrumb"><a href="' + parent[0] + '">' + e(parent[1]) + '</a></nav>'; }

  /* ------------------------------------------------------------ Revise 5 */
  function learned() {
    var out = [], S = A.state(), now = Date.now();
    Object.keys(A.LES).forEach(function (id) {
      if (!A.isDone(id)) return;
      (A.LES[id].cards || []).forEach(function (c, k) {
        var cs = S.cards[id + '#' + k] || { box: 0, due: 0 };
        out.push({ key: id + '#' + k, lesson: id, f: c.f, b: c.b, box: cs.box, due: cs.due, isDue: cs.box === 0 || cs.due <= now });
      });
    });
    return out;
  }
  function pickFive(pool) {
    var sorted = shuffle(pool.slice()).sort(function (a, b) { return a.box - b.box; }), per = {}, out = [], rest = [];
    sorted.forEach(function (c) { per[c.lesson] = per[c.lesson] || 0; if (out.length < 5 && per[c.lesson] < 2) { out.push(c); per[c.lesson]++; } else rest.push(c); });
    while (out.length < 5 && rest.length) out.push(rest.shift());
    return out;
  }
  function dueCount() { var n = 0; learned().forEach(function (c) { if (c.isDue) n++; }); return Math.min(5, n); }
  var rv = null, rvExtra = false;
  function reviseView() {
    view.title = 'Revise 5 | MARGA by EknathaLabs'; view.nav = 'review';
    var L = learned(), pool = rvExtra ? L : L.filter(function (c) { return c.isDue; }), extra = rvExtra; rvExtra = false;
    var items = pickFive(pool);
    var body;
    if (!L.length) body = '<div class="empty"><h3>Nothing to revise yet</h3><p>Pass your first lesson check and its flashcards appear here.</p><p><a class="btn btn-primary" href="#/paths">Choose a path</a></p></div>';
    else if (!items.length) body = '<div class="empty"><h3>You are all caught up</h3><p>Every card from your passed lessons is scheduled for later. You can still practise five now. It will not hurt your schedule.</p><p><button type="button" class="btn btn-primary" data-act="rv-extra">Practise 5 anyway</button> <a class="btn btn-quiet" href="#/five">Five minute mode</a></p></div>';
    else body = '<div id="rv-root"></div>';
    view.html = '<section class="page-head wrap">' + crumbs(['#/review', 'Review cards']) + '<h1>Revise 5</h1><p class="lede">Five cards from lessons you have passed. About two minutes. ' + (extra ? 'These are extra practice.' : 'These are the ones due first.') + '</p></section><div class="wrap narrow">' + body + '</div>';
    rv = { items: items, i: 0, good: 0, again: 0 };
    view.after = function () { if (items.length) rvShow(); };
  }
  function dots() {
    var s = ''; for (var i = 0; i < rv.items.length; i++) s += '<span class="rv-dot' + (i < rv.i ? ' on' : i === rv.i ? ' cur' : '') + '"></span>';
    return '<div class="rv-dots" role="img" aria-label="Card ' + Math.min(rv.i + 1, rv.items.length) + ' of ' + rv.items.length + '">' + s + '</div>';
  }
  function rvShow() {
    var root = $('#rv-root'); if (!root) return;
    if (rv.i >= rv.items.length) {
      var nl = currentLesson();
      root.innerHTML = '<div class="result pass r66-done"><h3>Revised ' + rv.items.length + '</h3><p>' + rv.good + ' marked "Got it", ' + rv.again + ' to see again soon. Short and regular beats long and rare.</p>' +
        '<div class="actions"><a class="btn btn-primary" href="#/revise" data-act="rv-more">Five more</a>' + (nl ? '<a class="btn btn-quiet" href="' + A.hrefLesson(nl) + '">Continue: ' + e(A.LES[nl].title) + '</a>' : '') + '<a class="btn btn-quiet" href="#/five">Five minute mode</a></div></div>';
      return;
    }
    var c = rv.items[rv.i], flipped = false;
    root.innerHTML = dots() + '<button type="button" class="card r66-card" id="rv-card" aria-live="polite"><span class="side">Question</span><span class="txt">' + e(c.f) + '</span><span class="hint">Select to show the answer</span></button>' +
      '<p class="small rv-from">From: ' + e(A.LES[c.lesson].title) + '</p>' +
      '<div class="rate" id="rv-rate" hidden><button class="btn btn-quiet" type="button" data-r="again">Again</button><button class="btn btn-primary" type="button" data-r="good">Got it</button></div>';
    var card = $('#rv-card', root);
    card.addEventListener('click', function () {
      flipped = !flipped; card.classList.toggle('back', flipped);
      card.innerHTML = '<span class="side">' + (flipped ? 'Answer' : 'Question') + '</span><span class="txt">' + e(flipped ? c.b : c.f) + '</span><span class="hint">' + (flipped ? 'Select to see the question' : 'Select to show the answer') + '</span>';
      $('#rv-rate', root).hidden = !flipped;
    });
    $$('#rv-rate button', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var good = b.getAttribute('data-r') === 'good', S = A.state(), cs = S.cards[c.key] || { box: 0, due: 0 }, box = good ? Math.min(cs.box + 1, 5) : 1, due = new Date();
        due.setDate(due.getDate() + (good ? INTERVALS[box] : 0));
        S.cards[c.key] = { box: box, due: good ? due.getTime() : Date.now() };
        if (window.MargaFeatures && MargaFeatures.note) MargaFeatures.note('c', c.key, good);
        A.markActive(); A.save(); A.renderChrome(); A.setNav(view.nav);
        if (good) rv.good++; else rv.again++;
        rv.i++;
        if (!calm()) { card.classList.add('r66-out'); setTimeout(rvShow, 160); } else rvShow();
      });
    });
  }
  A.addRoute(/^\/revise$/, reviseView);
  A.onAct('rv-extra', function () { rvExtra = true; A.route(); });
  A.onAct('rv-more', function (el, ev) { if (ev && ev.preventDefault) ev.preventDefault(); A.route(); });

  /* ------------------------------------------------------------ five minute mode */
  var TK = 'r66.five', tick = null;
  function endAt() { try { return parseInt(sessionStorage.getItem(TK) || '0', 10) || 0; } catch (x) { return 0; } }
  function pill() {
    var p = $('#r66-timer');
    if (!p) { p = document.createElement('div'); p.id = 'r66-timer'; p.className = 'r66-timer'; p.setAttribute('role', 'timer'); document.body.appendChild(p); }
    return p;
  }
  function stopTimer(done) {
    if (tick) { clearInterval(tick); tick = null; }
    try { sessionStorage.removeItem(TK); } catch (x) { /* ignore */ }
    var p = $('#r66-timer'); if (p) p.parentNode.removeChild(p);
    if (done) { A.markActive(); A.save(); A.renderChrome(); A.toast('Five minutes done. That counts as a day.'); }
  }
  function paintTimer() {
    var end = endAt(); if (!end) { stopTimer(false); return; }
    var left = (end - Date.now()) / 1000;
    if (left <= 0) { stopTimer(true); return; }
    pill().innerHTML = '<span>Five minute mode</span> <b>' + mm(left) + '</b> <button type="button" class="btn btn-quiet" data-act="five-stop">Stop</button>';
  }
  function startTimer() {
    try { sessionStorage.setItem(TK, String(Date.now() + 300000)); } catch (x) { /* ignore */ }
    paintTimer(); if (tick) clearInterval(tick); tick = setInterval(paintTimer, 1000);
  }
  A.onAct('five-go', function () { startTimer(); });
  A.onAct('five-stop', function () { stopTimer(false); A.toast('Stopped. Nothing is lost.'); });
  if (endAt()) { paintTimer(); tick = setInterval(paintTimer, 1000); }

  function quickLab() {
    var cur = currentLesson(), m = cur ? A.LES[cur].module : '', st = A.state().tl || {};
    var q = LABS.filter(function (l) { return /^q-/.test(l.id) && !(st[l.id] && st[l.id].d); });
    if (!q.length) q = LABS.filter(function (l) { return /^q-/.test(l.id); });
    var near = q.filter(function (l) { return l.module === m; });
    return (near.length ? near : q)[0] || null;
  }
  function ivModule() {
    var cur = currentLesson(), m = cur ? A.LES[cur].module : '';
    function n(id) { return A.IV.filter(function (x) { return x.module === id; }).length; }
    if (m && n(m) >= 3) return m;
    var any = A.MODS.filter(function (x) { return n(x.id) >= 3; })[0]; return any ? any.id : '';
  }
  function fiveView() {
    view.title = 'Five minute mode | MARGA by EknathaLabs'; view.nav = 'review';
    var opts = [], L = learned(), due = dueCount(), nl = currentLesson(), lab = quickLab(), im = ivModule();
    if (L.length) opts.push(['#/revise', 'Revise 5 cards', due ? plural(due, 'card') + ' due. About 2 minutes.' : 'Nothing is due. Practise a few anyway. About 2 minutes.']);
    if (im) opts.push(['#/interview-mode/' + im + '/2', 'Two interview questions', 'On ' + modTitle(im) + '. Answer out loud, then check. About 4 minutes.']);
    if (lab) opts.push(['#/terminal-lab/' + lab.id, 'A quick terminal task', lab.title.replace(/^Quick: /, '') + '. Checked automatically. About 5 minutes.']);
    if (nl && A.LES[nl].minutes && A.LES[nl].minutes <= 12) opts.push([A.hrefLesson(nl), 'Your next lesson', A.LES[nl].title + '. About ' + A.LES[nl].minutes + ' minutes.']);
    var cards = opts.map(function (o) { return '<li><a class="five-opt" href="' + o[0] + '" data-act="five-go"><b>' + e(o[1]) + '</b><span>' + e(o[2]) + '</span></a></li>'; }).join('');
    view.html = '<section class="page-head wrap"><h1>Five minute mode</h1><p class="lede">No time? Pick one small thing. A timer shows how long is left. It never blocks anything, and you can stop it any time. Five minutes counts as a day.</p></section>' +
      '<div class="wrap narrow">' + (cards ? '<ul class="five-list">' + cards + '</ul>' : '<div class="empty"><h3>Start with one lesson</h3><p><a class="btn btn-primary" href="#/paths">Choose a path</a></p></div>') +
      '<p class="small">Everything here works offline.</p></div>';
    view.after = null;
  }
  A.addRoute(/^\/five$/, fiveView);

  /* ------------------------------------------------------------ interview mode per skill */
  var im = null, imClock = null;
  function imStop() { if (imClock) { clearInterval(imClock); imClock = null; } }
  function ivCount(id) { return A.IV.filter(function (x) { return x.module === id; }).length; }
  function interviewPicker() {
    view.title = 'Interview a skill | MARGA by EknathaLabs'; view.nav = 'interview';
    var S = A.state(), iv = S.iv || {}, rows = A.MODS.filter(function (m) { return ivCount(m.id) >= 3; }).map(function (m) {
      var qs = A.IV.filter(function (x) { return x.module === m.id; }), know = qs.filter(function (x) { return iv[x.id] === 'know'; }).length, last = (bag().im || {})[m.id];
      return '<li data-hay="' + e((m.title + ' ' + m.id).toLowerCase()) + '"><a class="im-row" href="#/interview-mode/' + m.id + '"><b>' + e(m.title) + '</b><span>' + plural(qs.length, 'question') + ', you know ' + know + (last ? '. Last round: ' + last.score + ' of ' + last.of : '') + '</span></a></li>';
    }).join('');
    view.html = '<section class="page-head wrap">' + crumbs(['#/interview', 'Interview questions']) + '<h1>Interview a skill</h1><p class="lede">Pick a skill and get five questions, one at a time, like a real interview. Answer first, then see a model answer and rate yourself honestly. Questions you miss come back first next time.</p></section>' +
      '<div class="wrap narrow"><label for="im-find" class="small">Find a skill</label><input id="im-find" class="im-find" type="search" placeholder="For example Kubernetes or Terraform" autocomplete="off"><ul class="im-list" id="im-list">' + rows + '</ul><p class="small hidden" id="im-none">No skill matches that. Clear the box to see them all.</p></div>';
    view.after = function () {
      var f = $('#im-find'); if (!f) return;
      f.addEventListener('input', function () {
        var q = f.value.trim().toLowerCase(), any = false;
        $$('#im-list li').forEach(function (li) { var ok = !q || li.getAttribute('data-hay').indexOf(q) >= 0; li.classList.toggle('hidden', !ok); if (ok) any = true; });
        $('#im-none').classList.toggle('hidden', any);
      });
    };
  }
  function interviewRun(mod, n) {
    var m = A.MOD[mod]; imStop();
    var pool = A.IV.filter(function (x) { return x.module === mod; });
    if (!m || pool.length < 3) { view.title = 'Interview a skill | MARGA'; view.nav = 'interview'; view.html = '<section class="page-head wrap"><h1>Not enough questions yet</h1><p class="lede">This skill has fewer than three interview questions. <a href="#/interview-mode">Pick another skill</a>.</p></section>'; view.after = null; return; }
    var iv = A.state().iv || {}, rank = { review: 0, '': 1, know: 2 };
    var qs = shuffle(pool.slice()).sort(function (a, b) { return (rank[iv[a.id] || ''] || 0) - (rank[iv[b.id] || ''] || 0); }).slice(0, Math.max(1, Math.min(parseInt(n, 10) || 5, 8)));
    im = { mod: mod, qs: qs, i: 0, res: [] };
    view.title = 'Interview: ' + m.title + ' | MARGA by EknathaLabs'; view.nav = 'interview';
    view.html = '<section class="page-head wrap">' + crumbs(['#/interview-mode', 'Interview a skill']) + '<h1>Interview: ' + e(m.title) + '</h1><p class="lede">' + plural(qs.length, 'question') + '. Say your answer out loud or type it. Your typing stays in this tab and is not saved.</p></section><div class="wrap narrow"><div id="im-root"></div></div>';
    view.after = imShow;
  }
  function imShow() {
    var root = $('#im-root'); if (!root || !im) return; imStop();
    if (im.i >= im.qs.length) { imDone(root); return; }
    var x = im.qs[im.i], left = 120;
    root.innerHTML = '<p class="qcount">Question ' + (im.i + 1) + ' of ' + im.qs.length + '</p><div class="im-card"><p class="iv-meta"><span class="chip lvl-' + x.level + '">' + e(A.LEVELS[x.level] || x.level) + '</span><span class="chip">Aim for about 2 minutes: <b id="im-clock" role="timer">2:00</b></span></p>' +
      '<h2 class="im-q">' + e(x.q) + '</h2><label for="im-ans" class="small">Your answer (optional, not saved)</label><textarea id="im-ans" rows="5" placeholder="Start with the main idea, then one example."></textarea>' +
      '<div class="actions"><button type="button" class="btn btn-primary" id="im-show">Show the model answer</button></div>' +
      '<div class="im-model" id="im-model" hidden><h3>Model answer</h3><div class="iv-a">' + x.html + '</div><p class="im-ask"><b>How did your answer compare?</b></p><div class="actions" id="im-rate">' +
      '<button type="button" class="btn btn-quiet" data-r="missed">I missed it</button><button type="button" class="btn btn-quiet" data-r="partly">Partly</button><button type="button" class="btn btn-primary" data-r="nailed">I nailed it</button></div></div></div>';
    var clock = $('#im-clock', root);
    imClock = setInterval(function () { left--; if (left <= 0) { clock.textContent = 'Time. Finish your thought.'; imStop(); } else clock.textContent = mm(left); }, 1000);
    $('#im-show', root).addEventListener('click', function () { imStop(); $('#im-model', root).hidden = false; this.hidden = true; $('#im-rate button', root).focus(); });
    $$('#im-rate button', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var r = b.getAttribute('data-r'), S = A.state(); S.iv = S.iv || {}; S.iv[x.id] = r === 'nailed' ? 'know' : 'review';
        im.res.push({ x: x, r: r }); A.markActive(); A.save(); A.renderChrome(); im.i++; imShow();
      });
    });
    var ta = $('#im-ans', root); if (ta) ta.focus({ preventScroll: true });
  }
  function imDone(root) {
    var nailed = im.res.filter(function (z) { return z.r === 'nailed'; }).length, partly = im.res.filter(function (z) { return z.r === 'partly'; }).length;
    var weak = im.res.filter(function (z) { return z.r !== 'nailed'; });
    var b = bag(); b.im = b.im || {}; b.im[im.mod] = { score: nailed, of: im.res.length, at: A.dayKey() }; A.save();
    var m = A.MOD[im.mod], ready = nailed === im.res.length ? 'Strong round.' : nailed >= Math.ceil(im.res.length / 2) ? 'A solid base. Close the gaps below.' : 'Good practice. Read the lesson, then try again.';
    root.innerHTML = '<div class="result ' + (nailed >= Math.ceil(im.res.length / 2) ? 'pass' : 'fail') + ' r66-done"><h3>' + nailed + ' of ' + im.res.length + ' nailed</h3><p>' + e(ready) + ' ' + partly + ' partly, ' + (im.res.length - nailed - partly) + ' missed.</p>' +
      (weak.length ? '<h4>Come back to these</h4><ul class="im-weak">' + weak.map(function (z) { return '<li><a href="#/interview/' + e(z.x.id) + '">' + e(z.x.q) + '</a></li>'; }).join('') + '</ul>' : '') +
      '<div class="actions"><a class="btn btn-primary" href="#/interview-mode/' + im.mod + '" data-act="im-again">Another round</a><a class="btn btn-quiet" href="#/module/' + im.mod + '">Open the ' + e(m.title) + ' lessons</a><a class="btn btn-quiet" href="#/interview-mode">Pick another skill</a></div></div>';
  }
  A.onAct('im-again', function (el, ev) { if (ev && ev.preventDefault) ev.preventDefault(); A.route(); });
  A.addRoute(/^\/interview-mode$/, interviewPicker);
  A.addRoute(/^\/interview-mode\/([\w-]+)(?:\/(\d+))?$/, interviewRun);

  /* ------------------------------------------------------------ day in the life */
  var dl = null;
  function role(id) { return DAYS.filter(function (r) { return r.id === id; })[0]; }
  function daysIndex() {
    view.title = 'A day in the life | MARGA by EknathaLabs'; view.nav = 'paths';
    var saved = bag().days || {};
    view.html = '<section class="page-head wrap"><h1>A day in the life</h1><p class="lede">Five moments from a working day, one for each role. At each one you make a call, then see what an experienced engineer would do and why. It takes about five minutes. It shows what the job feels like before you commit months to it.</p></section>' +
      '<div class="wrap"><ul class="dl-grid">' + DAYS.map(function (r) {
        var s = saved[r.id];
        return '<li><a class="dl-card" href="#/day/' + r.id + '"><b>' + e(r.title) + '</b><span>' + e(r.blurb) + '</span><em>' + r.scenes.length + ' scenes' + (s ? '. Last time: ' + s.best + ' of ' + r.scenes.length : '') + '</em></a></li>';
      }).join('') + '</ul><p class="small">These are teaching scenarios, not a test. Good engineers disagree on some of them, and the reasons matter more than the answer.</p></div>';
    view.after = null;
  }
  function dayRun(id) {
    var r = role(id);
    if (!r) { view.title = 'A day in the life | MARGA'; view.nav = 'paths'; view.html = '<section class="page-head wrap"><h1>Role not found</h1><p class="lede"><a href="#/days">See all roles</a>.</p></section>'; view.after = null; return; }
    dl = { r: r, i: 0, picks: [], order: null };
    view.title = 'A day as a ' + r.title + ' | MARGA by EknathaLabs'; view.nav = 'paths';
    view.html = '<section class="page-head wrap">' + crumbs(['#/days', 'A day in the life']) + '<h1>A day as a ' + e(r.title) + '</h1><p class="lede">' + e(r.blurb) + '</p></section><div class="wrap narrow"><div id="dl-root"></div></div>';
    view.after = dlShow;
  }
  function dlShow() {
    var root = $('#dl-root'); if (!root || !dl) return;
    var r = dl.r;
    if (dl.i >= r.scenes.length) { dlDone(root); return; }
    var s = r.scenes[dl.i];
    dl.order = shuffle(s.opts.map(function (o, k) { return k; }));
    var prog = ''; for (var k = 0; k < r.scenes.length; k++) prog += '<span class="rv-dot' + (k < dl.i ? ' on' : k === dl.i ? ' cur' : '') + '"></span>';
    root.innerHTML = '<div class="rv-dots" role="img" aria-label="Scene ' + (dl.i + 1) + ' of ' + r.scenes.length + '">' + prog + '</div>' +
      '<div class="dl-scene"><p class="dl-clock" aria-label="Time of day">' + e(s.t) + '</p><h2>' + e(s.title) + '</h2><p>' + e(s.sit) + '</p><p class="small">What do you do?</p>' +
      '<div class="dl-opts" role="group" aria-label="Your options">' + dl.order.map(function (k) { return '<button type="button" class="dl-opt" data-k="' + k + '">' + e(s.opts[k].x) + '</button>'; }).join('') + '</div>' +
      '<div class="dl-fb" id="dl-fb" aria-live="polite"></div></div>';
    $$('.dl-opt', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = parseInt(b.getAttribute('data-k'), 10), good = k === s.best;
        dl.picks.push(good);
        $$('.dl-opt', root).forEach(function (o) {
          var ok = parseInt(o.getAttribute('data-k'), 10); o.disabled = true;
          if (ok === s.best) { o.classList.add('best'); o.insertAdjacentHTML('beforeend', '<span class="dl-tag">Best choice</span>'); }
          if (ok === k) { o.classList.add('mine'); if (!good) o.insertAdjacentHTML('beforeend', '<span class="dl-tag">Your pick</span>'); }
        });
        var les = A.LES[s.lesson];
        $('#dl-fb', root).innerHTML = '<p><b>' + (good ? 'Good call.' : 'Not quite.') + '</b> ' + e(s.opts[k].why) + '</p>' + (good ? '' : '<p><b>What works better:</b> ' + e(s.opts[s.best].why) + '</p>') +
          '<div class="actions"><button type="button" class="btn btn-primary" id="dl-next">' + (dl.i + 1 < r.scenes.length ? 'Next: ' + e(r.scenes[dl.i + 1].t) : 'See how the day went') + '</button>' + (les ? '<a class="btn btn-quiet" href="' + A.hrefLesson(s.lesson) + '">Go deeper: ' + e(les.title) + '</a>' : '') + '</div>';
        var nx = $('#dl-next', root); nx.focus(); nx.addEventListener('click', function () { dl.i++; dlShow(); });
      });
    });
    var h = $('h2', root); if (h) { h.setAttribute('tabindex', '-1'); }
  }
  function dlDone(root) {
    var r = dl.r, n = dl.picks.filter(Boolean).length, b = bag(); b.days = b.days || {}; b.days[r.id] = { best: Math.max(n, (b.days[r.id] || {}).best || 0), at: A.dayKey() };
    A.markActive(); A.save(); A.renderChrome();
    var miss = r.scenes.filter(function (s, k) { return !dl.picks[k]; });
    root.innerHTML = '<div class="result ' + (n >= 3 ? 'pass' : 'fail') + ' r66-done"><h3>' + n + ' of ' + r.scenes.length + ' calls matched an experienced engineer</h3><p>' + (n === r.scenes.length ? 'A full day with no wrong turns.' : 'Misses are the useful part. Each one points to a lesson.') + '</p>' +
      (miss.length ? '<h4>Worth reading next</h4><ul class="im-weak">' + miss.map(function (s) { return '<li><a href="' + A.hrefLesson(s.lesson) + '">' + e(A.LES[s.lesson] ? A.LES[s.lesson].title : s.lesson) + '</a> <span class="small">(' + e(s.t) + ', ' + e(s.title) + ')</span></li>'; }).join('') + '</ul>' : '') +
      '<div class="actions"><a class="btn btn-primary" href="#/day/' + r.id + '" data-act="dl-again">Run this day again</a><a class="btn btn-quiet" href="#/days">Another role</a>' + (A.PATH[r.id] ? '<a class="btn btn-quiet" href="#/path/' + r.id + '">Open the ' + e(A.PATH[r.id].title) + ' path</a>' : '') + '</div></div>';
  }
  A.onAct('dl-again', function (el, ev) { if (ev && ev.preventDefault) ev.preventDefault(); A.route(); });
  A.addRoute(/^\/days$/, daysIndex);
  A.addRoute(/^\/day\/([\w-]+)$/, dayRun);

  /* ------------------------------------------------------------ install and offline */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (ev) { deferred = ev; });
  window.addEventListener('appinstalled', function () { deferred = null; if (/^#\/install/.test(location.hash)) A.route(); });
  function standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function env() {
    var ua = navigator.userAgent || '', ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return { ios: ios, android: /android/i.test(ua), firefox: /firefox|fxios/i.test(ua), safari: /safari/i.test(ua) && !/chrome|crios|android|fxios|edg/i.test(ua), mac: /macintosh/i.test(ua) };
  }
  function installSteps() {
    var v = env();
    if (standalone()) return '<div class="note-panel"><h3>You are using the installed app</h3><p>MARGA is installed on this device and works without a connection.</p></div>';
    if (deferred) return '<div class="note-panel"><h3>Install in one tap</h3><p>This adds a MARGA icon to your device and opens it in its own window. It is the same site, with no account and nothing extra to download.</p><p><button type="button" class="btn btn-primary" data-act="inst-go">Install MARGA</button></p></div>';
    var steps;
    if (v.ios) steps = ['Open this page in Safari. Other iPhone browsers hide the option.', 'Tap the Share button, the square with an arrow, in the toolbar.', 'Scroll down and tap Add to Home Screen, then tap Add.'];
    else if (v.android) steps = ['Open the browser menu, the three dots at the top right.', 'Tap Install app, or Add to Home screen.', 'Confirm. The MARGA icon appears with your other apps.'];
    else if (v.safari && v.mac) steps = ['In the menu bar, open File.', 'Choose Add to Dock.', 'Confirm. MARGA opens in its own window from the Dock.'];
    else if (v.firefox) steps = ['Firefox on a computer does not install web apps.', 'MARGA still works offline in a normal tab. Bookmark this page so it is one click away.', 'For an installable app, open MARGA in Chrome, Edge or Safari.'];
    else steps = ['Look for the install icon at the right end of the address bar.', 'If you do not see it, open the browser menu and choose Install MARGA, or Cast, save and share, then Install page as app.', 'Confirm. MARGA opens in its own window.'];
    return '<div class="note-panel"><h3>How to install on this device</h3><ol class="steps">' + steps.map(function (s) { return '<li>' + e(s) + '</li>'; }).join('') + '</ol></div>';
  }
  function offlineInfo(cb) {
    var o = { sw: 'serviceWorker' in navigator, ctl: !!(navigator.serviceWorker && navigator.serviceWorker.controller), files: null, mb: null, persisted: null }, p = [];
    if (window.caches && caches.keys) p.push(caches.keys().then(function (ks) { var k = ks.filter(function (x) { return /^marga-/.test(x); })[0]; if (!k) return null; return caches.open(k).then(function (c) { return c.keys(); }).then(function (r) { o.files = r.length; }); }));
    if (navigator.storage && navigator.storage.estimate) p.push(navigator.storage.estimate().then(function (es) { o.mb = Math.round((es.usage || 0) / 1048576); }));
    if (navigator.storage && navigator.storage.persisted) p.push(navigator.storage.persisted().then(function (v) { o.persisted = v; }));
    if (o.ctl) p.push(new Promise(function (res) {
      var done = false, fin = function (m) { if (done) return; done = true; navigator.serviceWorker.removeEventListener('message', on); if (m && m.type === 'status') { o.total = m.total; o.cached = m.cached; } res(); };
      var on = function (ev) { fin(ev.data); };
      navigator.serviceWorker.addEventListener('message', on);
      try { navigator.serviceWorker.controller.postMessage({ type: 'status' }); } catch (x) { fin(); }
      setTimeout(fin, 2000);
    }));
    Promise.all(p.map(function (x) { return x.catch(function () { return null; }); })).then(function () { cb(o); });
  }
  function offlineHtml(o) {
    var ready = o.ctl && o.files && (!o.total || o.cached >= o.total), t, part = o.ctl && o.total && o.cached < o.total;
    if (!o.sw) t = 'This browser cannot save MARGA for offline use. Lessons still load while you are online.';
    else if (ready) t = 'Ready offline. ' + plural(o.files, 'file') + ' saved' + (o.mb ? ', about ' + o.mb + ' MB in total including your progress' : '') + '. You can turn off your connection and keep learning.';
    else if (part) t = 'Saving the rest in the background: ' + o.cached + ' of ' + o.total + ' files so far. The lessons you have opened already work offline. Keep the app open on a good connection to finish.';
    else t = 'Not ready yet. The offline copy downloads in the background on the first visit. Keep this page open for a minute, then check again.';
    return '<p class="inst-state ' + (ready ? 'ok' : 'wait') + '"><b>' + (ready ? 'Offline: ready' : 'Offline: not ready yet') + '</b> ' + e(t) + '</p>' +
      (part ? '<p><button type="button" class="btn btn-quiet" data-act="inst-warm">Save everything for offline now</button></p>' : '') +
      '<p class="small">To prove it, switch on airplane mode and reload this page. It should open.</p>' +
      (navigator.storage && navigator.storage.persist ? '<p><button type="button" class="btn btn-quiet" data-act="inst-persist">' + (o.persisted ? 'Progress is protected on this device' : 'Protect my progress from automatic clean-up') + '</button></p>' : '') +
      '<p class="small">Progress lives in this browser only. To move it to another device, use a <a href="#/progress">transfer code</a>.</p>';
  }
  function installView() {
    view.title = 'Install and offline | MARGA by EknathaLabs'; view.nav = 'progress';
    view.html = '<section class="page-head wrap"><h1>Install and offline</h1><p class="lede">MARGA is a normal website that also works with no connection. Installing adds an icon and a window of its own. There is no account, no tracking and no payment.</p></section>' +
      '<div class="wrap narrow"><div id="inst-steps">' + installSteps() + '</div><h2 class="sub-h">Offline check</h2><div id="inst-off"><p class="small">Checking this device.</p></div></div>';
    view.after = function () { offlineInfo(function (o) { var h = $('#inst-off'); if (h) h.innerHTML = offlineHtml(o); }); };
  }
  A.addRoute(/^\/install$/, installView);
  A.onAct('inst-go', function () { if (!deferred) { A.route(); return; } var d = deferred; deferred = null; d.prompt(); if (d.userChoice) d.userChoice.then(function () { A.route(); }); });
  A.onAct('inst-warm', function () {
    try { if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'warm' }); } catch (x) { /* ignore */ }
    A.toast('Saving in the background. Open this page again in a minute to check.');
    setTimeout(function () { if (/^#\/install/.test(location.hash)) A.route(); }, 8000);
  });
  A.onAct('inst-persist', function () {
    if (!navigator.storage || !navigator.storage.persist) return;
    navigator.storage.persist().then(function (ok) { A.toast(ok ? 'Done. Your browser will keep MARGA data unless you clear it yourself.' : 'Your browser did not allow it. Use a transfer code to keep a backup.'); A.route(); });
  });

  /* ------------------------------------------------------------ home: welcome back, Revise 5, install note */
  function homeBits() {
    var cs = $('.cs'); if (!cs || $('.r66-wbs') || $('.r66-rev')) return;
    var S = A.state(), b = bag(), today = A.dayKey(), last = S.days[S.days.length - 1], gap = last ? daysBetween(last, today) : 0;
    var due = dueCount(), st = A.streaks(), nl = currentLesson();
    if (gap >= 3 && b.wb !== today) {
      var w = document.createElement('section'); w.className = 'r66-wbs wrap'; w.setAttribute('aria-label', 'Welcome back');
      w.innerHTML = '<div class="r66-wb"><div><h2>Welcome back</h2><p>It has been ' + gap + ' days. Your progress is exactly where you left it' + (st.best > 1 ? ', and your best streak of ' + plural(st.best, 'day') + ' is kept' : '') + '. Pick the smallest thing that feels good.</p></div>' +
        '<div class="actions">' + (due ? '<a class="btn btn-primary" href="#/revise">Revise 5 (' + plural(due, 'card') + ' due)</a>' : '') + '<a class="btn ' + (due ? 'btn-quiet' : 'btn-primary') + '" href="#/five">Five minutes</a>' + (nl ? '<a class="btn btn-quiet" href="' + A.hrefLesson(nl) + '">Continue: ' + e(A.LES[nl].title) + '</a>' : '') + '<button type="button" class="btn btn-quiet" data-act="wb-hide">Hide for today</button></div></div>';
      var top = $('#main'); if (top && top.firstChild) top.insertBefore(w, top.firstChild); else cs.parentNode.insertBefore(w, cs);
    }
    if (due) {
      var r = document.createElement('p'); r.className = 'r66-rev wrap';
      r.innerHTML = '<a class="btn btn-quiet" href="#/revise">Revise 5</a> <span>' + plural(due, 'card') + ' due. About two minutes.</span> <a href="#/five">Short on time? Five minute mode</a>';
      cs.parentNode.insertBefore(r, cs.nextSibling);
    }
    var passed = 0; Object.keys(S.lessons).forEach(function (k) { if (S.lessons[k] && S.lessons[k].done) passed++; });
    if (passed >= 3 && b.inst !== 'no' && !standalone() && (deferred || env().ios)) {
      var n = document.createElement('p'); n.className = 'r66-inst wrap';
      n.innerHTML = '<span>Learn on the train or on a plane: install MARGA and it works with no connection.</span> <a class="btn btn-quiet" href="#/install">How</a> <button type="button" class="btn btn-quiet" data-act="inst-no">Not now</button>';
      var anchor = $('.r66-rev') || cs; anchor.parentNode.insertBefore(n, anchor.nextSibling);
    }
  }
  A.onAct('wb-hide', function () { bag().wb = A.dayKey(); A.save(); var w = $('.r66-wbs'); if (w) w.parentNode.removeChild(w); });
  A.onAct('inst-no', function () { bag().inst = 'no'; A.save(); var n = $('.r66-inst'); if (n) n.parentNode.removeChild(n); A.toast('Okay. You can still install from the footer link.'); });

  /* ------------------------------------------------------------ buttons on module and path pages, footer link */
  function addTo(host, html) { if (host && !$('.r66-add', host)) host.insertAdjacentHTML('beforeend', html); }
  A.afterRoute(function (h) {
    var m = /^\/module\/([\w-]+)$/.exec(h);
    if (m && ivCount(m[1]) >= 3) { var ph = $('.page-head'); var ac = ph && ($('.actions', ph) || null); if (ac) addTo(ac, '<a class="btn btn-quiet r66-add" href="#/interview-mode/' + m[1] + '">Interview this skill</a>'); else if (ph) addTo(ph, '<p class="actions r66-add"><a class="btn btn-quiet" href="#/interview-mode/' + m[1] + '">Interview this skill</a></p>'); }
    var p = /^\/path\/([\w-]+)$/.exec(h);
    if (p && role(p[1])) { var ph2 = $('.page-head'); if (ph2) addTo(ph2, '<p class="actions r66-add"><a class="btn btn-quiet" href="#/day/' + p[1] + '">A day in the life of this role</a></p>'); }
    if (h === '/') homeBits();
    var fl = $('.foot-links'); if (fl && !$('.foot-install', fl)) fl.insertAdjacentHTML('beforeend', ' <a class="foot-install" href="#/install">Install and offline</a>');
    if (!/^\/interview-mode\/[\w-]+/.test(h)) imStop();
    document.documentElement.classList.toggle('r66-motion', !calm());
  });

  /* ------------------------------------------------------------ motion: a drawn tick when a check is passed */
  document.documentElement.classList.toggle('r66-motion', !calm());
  try { new MutationObserver(function () { document.documentElement.classList.toggle('r66-motion', !calm()); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-a-motion'] }); } catch (x) { /* ignore */ }
  try {
    new MutationObserver(function () {
      if (calm()) return;
      $$('.result.pass:not([data-tick])').forEach(function (r) {
        r.setAttribute('data-tick', '1'); var h = $('h3', r); if (!h) return;
        h.insertAdjacentHTML('afterbegin', '<svg class="r66-tick" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
      });
    }).observe(document.body, { childList: true, subtree: true });
  } catch (x2) { /* ignore */ }

  A.extraIndex.push(['Revise 5', 'Five flashcards due for review, about two minutes', '#/revise', 'revise review flashcards cards due spaced repetition five']);
  A.extraIndex.push(['Five minute mode', 'One small thing to do when you are short of time', '#/five', 'five minute short time quick break commute']);
  A.extraIndex.push(['Interview a skill', 'Mock interview questions for one skill, rated by you', '#/interview-mode', 'interview mock practice questions skill rate answer']);
  A.extraIndex.push(['A day in the life', 'Make the calls of a working day as an SRE, DevOps, platform, cloud, security or MLOps engineer', '#/days', 'day in the life role scenario sre devops platform cloud security mlops job']);
  A.extraIndex.push(['Install and offline', 'Install MARGA and check it works without a connection', '#/install', 'install offline pwa app home screen airplane']);
};
