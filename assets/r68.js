/* Round 68: incident simulator. A timed on-call scenario: read the alert, investigate with a limited clock, name the cause, pick the fix.
   Everything runs in this browser; the best score per scenario stays on this device. */
window.MargaR68 = function (A) {
  'use strict';
  var D = A.D, e = A.e, $ = A.$, view = A.view, shuffle = A.shuffle;
  function data() { return (window.ACADEMY && window.ACADEMY.incsim) || []; }
  function bag() { var S = A.state(); if (!S.r68 || typeof S.r68 !== 'object' || Array.isArray(S.r68)) S.r68 = {}; if (!S.r68.is || typeof S.r68.is !== 'object') S.r68.is = {}; return S.r68; }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  var run = null, timer = null;
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  function picker() {
    stop();
    var b = bag().is;
    view.title = 'Incident simulator | MARGA by EknathaLabs'; view.nav = 'practice'; view.cleanup = stop;
    var cards = data().map(function (s) {
      var best = b[s.id];
      return '<a class="card r68-card" href="#/incident-sim/' + e(s.id) + '"><h3>' + e(s.title) + '</h3><p class="small">' + e(s.level) + ', ' + s.minutes + ' minute clock' + (best ? '. Best: ' + best.score + ' points' : '') + '</p><p>' + e(s.brief) + '</p></a>';
    }).join('');
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/practice">Practice</a></nav><h1>Incident simulator</h1>' +
      '<p class="lede">You are on call. An alert fires and a clock starts. Run checks to gather evidence, name the cause, then choose the fix. Every check costs time, and checks that do not help cost points. These are simulated incidents written for practice, not real ones.</p></section>' +
      '<div class="wrap"><div class="grid r68-grid">' + cards + '</div><p class="small">Nothing is sent anywhere. For the commands and the reasoning behind each scenario, open the lesson linked at the end of every round.</p></div>';
  }
  A.addRoute(/^\/incident-sim$/, picker);

  function play(id) {
    stop();
    var s = data().filter(function (x) { return x.id === id; })[0];
    view.title = 'Incident simulator | MARGA by EknathaLabs'; view.nav = 'practice'; view.cleanup = stop;
    if (!s) { view.html = '<div class="wrap"><h1>Scenario not found</h1><p><a href="#/incident-sim">Back to the scenarios</a></p></div>'; return; }
    run = { s: s, left: s.minutes * 60, used: {}, noise: 0, steps: 0, phase: 'look', cause: null, wrong: 0, t0: Date.now(), over: false, acts: shuffle(s.actions.slice()), causes: shuffle(s.causes.slice()), fixes: shuffle(s.fixes.slice()) };
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/incident-sim">Incident simulator</a></nav><h1>' + e(s.title) + '</h1></section><div class="wrap narrow"><div id="r68-box"></div></div>';
    view.after = function () { paint(); timer = setInterval(tick, 1000); };
  }
  A.addRoute(/^\/incident-sim\/([\w-]+)$/, play);

  function tick() {
    if (!run || !$('#r68-clock')) { stop(); return; }
    if (run.phase === 'done') return;
    var secs = Math.max(0, run.s.minutes * 60 - Math.round((Date.now() - run.t0) / 1000) - run.steps * 20);
    run.left = secs; var c = $('#r68-clock'); if (c) { c.textContent = fmt(secs); c.className = 'r68-clock' + (secs <= 60 ? ' low' : ''); }
    if (secs === 0 && !run.over) { run.over = true; var n = $('#r68-late'); if (n) n.textContent = 'Time is up. You can still finish, but the clock bonus is gone.'; }
  }

  function head() {
    return '<p class="r68-bar"><span>Time left <strong id="r68-clock" class="r68-clock">' + fmt(run.left) + '</strong></span><span>Checks used ' + Object.keys(run.used).length + '</span></p><p id="r68-late" class="small" role="status" aria-live="polite">' + (run.over ? 'Time is up. You can still finish, but the clock bonus is gone.' : '') + '</p>';
  }
  function paint() {
    var box = $('#r68-box'); if (!box || !run) return;
    var s = run.s;
    if (run.phase === 'done') return result(box);
    var alerts = '<div class="r68-alert" role="note"><strong>The page says:</strong><ul>' + s.alert.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div>';
    var out = head() + '<p>' + e(s.brief) + '</p>' + alerts;
    if (run.phase === 'look') {
      out += '<h2 class="sub-h">Investigate</h2><p class="small">Each check costs about 20 seconds of simulated time. Gather enough to be sure, then declare the cause.</p><ul class="r68-acts">' +
        run.acts.map(function (a) {
          var u = run.used[a.id];
          return '<li>' + (u ? '<div class="r68-out"><strong>' + e(a.label) + '</strong><pre>' + e(a.out) + '</pre></div>' : '<button type="button" class="btn btn-quiet" data-act="is-check" data-id="' + e(a.id) + '">' + e(a.label) + '</button>') + '</li>';
        }).join('') + '</ul><div class="actions"><button type="button" class="btn btn-primary" data-act="is-cause">I know the cause</button></div>';
    } else if (run.phase === 'cause') {
      out += '<h2 class="sub-h">What is the cause?</h2><div class="r68-opts" role="group" aria-label="Possible causes">' + run.causes.map(function (c, i) { return '<button type="button" class="btn btn-quiet r68-opt" data-act="is-pick-cause" data-i="' + i + '">' + e(c.t) + '</button>'; }).join('') + '</div><p id="r68-fb" class="small" role="status" aria-live="polite"></p>' +
        '<div class="actions"><button type="button" class="btn btn-quiet" data-act="is-back">Back to the checks</button></div>';
    } else if (run.phase === 'fix') {
      out += '<h2 class="sub-h">Cause confirmed</h2><p>' + e(run.cause) + '</p><h2 class="sub-h">What do you do now?</h2><div class="r68-opts" role="group" aria-label="Possible fixes">' + run.fixes.map(function (f, i) { return '<button type="button" class="btn btn-quiet r68-opt" data-act="is-pick-fix" data-i="' + i + '">' + e(f.t) + '</button>'; }).join('') + '</div><p id="r68-fb" class="small" role="status" aria-live="polite"></p>';
    }
    box.innerHTML = out;
  }
  function keep() { var y = window.scrollY; paint(); window.scrollTo(0, y); }

  A.onAct('is-check', function (el) {
    if (!run || run.phase !== 'look') return;
    var id = el.getAttribute('data-id'); if (run.used[id]) return;
    var a = run.s.actions.filter(function (x) { return x.id === id; })[0]; if (!a) return;
    run.used[id] = true; run.steps++; if (!a.key) run.noise++;
    keep(); var o = $('#r68-box .r68-out:last-of-type'); void o;
  });
  A.onAct('is-cause', function () { if (run && run.phase === 'look') { run.phase = 'cause'; keep(); } });
  A.onAct('is-back', function () { if (run && run.phase === 'cause') { run.phase = 'look'; keep(); } });
  A.onAct('is-pick-cause', function (el) {
    if (!run || run.phase !== 'cause') return;
    var c = run.causes[+el.getAttribute('data-i')]; if (!c) return;
    if (c.ok) { run.cause = c.t; run.phase = 'fix'; keep(); }
    else { run.wrong++; var fb = $('#r68-fb'); if (fb) fb.textContent = 'The evidence does not support that. Look again at what the checks showed. (' + run.wrong + (run.wrong === 1 ? ' wrong guess' : ' wrong guesses') + ')'; el.disabled = true; }
  });
  A.onAct('is-pick-fix', function (el) {
    if (!run || run.phase !== 'fix') return;
    var f = run.fixes[+el.getAttribute('data-i')]; if (!f) return;
    if (f.ok) { run.fixWhy = f.why; run.fixText = f.t; finish(); }
    else { run.wrongFix = (run.wrongFix || 0) + 1; var fb = $('#r68-fb'); if (fb) fb.textContent = f.why; el.disabled = true; }
  });

  function score() {
    var s = run.s, key = s.actions.filter(function (a) { return a.key; }).length, got = s.actions.filter(function (a) { return a.key && run.used[a.id]; }).length;
    var pts = 100;
    pts -= run.noise * 6; pts -= run.wrong * 12; pts -= (run.wrongFix || 0) * 15;
    pts -= Math.max(0, key - got) * 5;                // guessed without the key evidence
    if (run.over) pts -= 15;
    return { pts: Math.max(0, Math.min(100, pts)), key: key, got: got };
  }
  function finish() {
    run.phase = 'done'; stop();
    var sc = score(); run.sc = sc;
    var b = bag().is, cur = b[run.s.id]; run.pb = !cur || sc.pts > cur.score;
    if (run.pb) b[run.s.id] = { score: sc.pts, at: A.dayKey() };
    try { A.save(); } catch (x) { /* ignore */ }
    paint();
  }
  function result(box) {
    var s = run.s, sc = run.sc;
    var good = s.actions.filter(function (a) { return a.key; }).map(function (a) { return '<li>' + e(a.label) + (run.used[a.id] ? '' : ' (you skipped this)') + '</li>'; }).join('');
    box.innerHTML = '<h2>Resolved</h2><p class="r68-score">' + sc.pts + ' points out of 100.</p>' +
      '<p>' + e(run.fixWhy) + '</p>' +
      '<ul class="r68-stats"><li>Checks that mattered: ' + sc.got + ' of ' + sc.key + '</li><li>Checks that did not help: ' + run.noise + '</li><li>Wrong guesses at the cause: ' + run.wrong + '</li><li>Wrong fixes tried: ' + (run.wrongFix || 0) + '</li>' + (run.over ? '<li>Went over the time budget</li>' : '') + '</ul>' +
      (run.pb ? '<p>That is your best on this scenario so far.</p>' : '<p class="small">Your best on this scenario is kept.</p>') +
      '<h2 class="sub-h">What a fast responder checks</h2><ul>' + good + '</ul><p>' + e(s.debrief) + '</p>' +
      '<div class="actions"><a class="btn btn-primary" href="#/incident-sim/' + e(s.id) + '" data-act="is-again">Try again</a> ' +
      (s.lesson ? '<a class="btn btn-quiet" href="#/lesson/' + e(s.lesson) + '">Open the lesson</a> ' : '') + '<a class="btn btn-quiet" href="#/incident-sim">More scenarios</a></div>';
  }
  A.onAct('is-again', function (el, ev) { if (ev && ev.preventDefault) ev.preventDefault(); A.route(); });
  A.extraIndex.push(['Incident simulator', 'A timed on-call scenario: investigate, name the cause, choose the fix', '#/incident-sim', 'incident simulator on call timed scenario outage investigate debug practice']);
};
