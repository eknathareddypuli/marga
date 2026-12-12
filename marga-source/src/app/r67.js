/* Round 67: command-line speed drills. Type the command for a task, against the clock. Everything runs in this browser; scores stay on this device. */
window.MargaR67 = function (A) {
  'use strict';
  var D = A.D, e = A.e, $ = A.$, view = A.view, shuffle = A.shuffle;
  function td() { return (window.ACADEMY && window.ACADEMY.typedrill) || []; }
  var CATS = [['all', 'Everything'], ['linux', 'Linux'], ['text', 'Text tools'], ['network', 'Network'], ['docker', 'Docker'], ['kubernetes', 'Kubernetes'], ['terraform', 'Terraform'], ['systemd', 'systemd']];
  function bag() { var S = A.state(); if (!S.r67 || typeof S.r67 !== 'object' || Array.isArray(S.r67)) S.r67 = {}; if (!S.r67.td || typeof S.r67.td !== 'object') S.r67.td = {}; return S.r67; }
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }
  function secs(ms) { return (ms / 1000).toFixed(1); }
  var run = null;

  function picker() {
    var b = bag().td;
    view.title = 'Speed drills | MARGA by EknathaLabs'; view.nav = 'practice';
    var cards = CATS.map(function (c) {
      var n = c[0] === 'all' ? td().length : td().filter(function (t) { return t.cat === c[0]; }).length, best = b[c[0]];
      return '<a class="card r67-cat" href="#/type-drill/' + c[0] + '"><h3>' + e(c[1]) + '</h3><p class="small">' + n + ' tasks' + (best ? '. Best: ' + secs(best.ms) + ' s, ' + best.acc + '% first try' : '') + '</p></a>';
    }).join('');
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/practice">Practice</a></nav><h1>Command-line speed drills</h1><p class="lede">You read a task and type the command from memory. Ten tasks a round, timed. Several correct spellings are accepted, so a different order of flags is fine. Scores stay on this device.</p></section>' +
      '<div class="wrap"><div class="grid r67-grid">' + cards + '</div><p class="small">Nothing is sent anywhere. These drills build recall for commands you already understand; to learn why a command works, open the matching lesson or a terminal lab.</p></div>';
  }
  A.addRoute(/^\/type-drill$/, picker);

  function drill(c0) {
    var cat = c0, pool = td().filter(function (t) { return cat === 'all' || t.cat === cat; });
    view.title = 'Speed drill | MARGA by EknathaLabs'; view.nav = 'practice';
    if (!pool.length) { view.html = '<div class="wrap"><h1>Speed drills</h1><p>No tasks in this group. <a href="#/type-drill">Back</a></p></div>'; return; }
    run = { cat: cat, items: shuffle(pool.slice()).slice(0, 10), i: 0, first: 0, t0: 0, tries: 0, done: false };
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/type-drill">Speed drills</a></nav><h1>Speed drill</h1></section><div class="wrap narrow"><div id="r67-box"></div></div>';
    view.after = function () { paint(); };
  }
  A.addRoute(/^\/type-drill\/([\w-]+)$/, drill);

  function paint() {
    var box = $('#r67-box'); if (!box || !run) return;
    if (run.done) return result(box);
    var t = run.items[run.i];
    box.innerHTML = '<p class="small" aria-live="polite">Task ' + (run.i + 1) + ' of ' + run.items.length + '</p>' +
      '<p class="r67-task">' + e(t.task) + '</p>' +
      '<label class="small" for="r67-in">Type the command and press Enter</label>' +
      '<input id="r67-in" class="r67-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-describedby="r67-fb">' +
      '<p id="r67-fb" class="small" role="status" aria-live="polite"></p>' +
      '<div class="actions"><button class="btn btn-primary" data-act="td-check" type="button">Check</button> <button class="btn btn-quiet" data-act="td-show" type="button">Show the answer</button></div>';
    var inp = $('#r67-in'); if (inp) { inp.focus(); inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); check(); } }); }
  }
  function advance(first) {
    if (first) run.first++;
    run.i++; run.tries = 0;
    if (run.i >= run.items.length) { run.ms = Date.now() - run.t0; run.done = true; save(); }
    paint();
  }
  function check() {
    var inp = $('#r67-in'), fb = $('#r67-fb'); if (!inp || !run || run.done) return;
    if (!run.t0) run.t0 = Date.now();
    var v = norm(inp.value), t = run.items[run.i], ok = false;
    try { ok = new RegExp(t.rx).test(v); } catch (x) { ok = false; }
    if (ok) { var first = run.tries === 0; advance(first); return; }
    run.tries++;
    if (fb) fb.textContent = v ? 'Not quite. Check the command and the flags, then try again, or show the answer.' : 'Type a command first.';
    inp.focus();
  }
  function show() {
    var fb = $('#r67-fb'), t = run && run.items[run.i]; if (!fb || !t) return;
    if (!run.t0) run.t0 = Date.now();
    fb.innerHTML = 'One answer: <code>' + e(t.ex) + '</code>. This one counts as a miss.';
    run.tries = 99;
    var inp = $('#r67-in'); if (inp) { inp.value = ''; inp.focus(); }
  }
  function save() {
    var b = bag().td, acc = Math.round(100 * run.first / run.items.length), cur = b[run.cat];
    run.acc = acc; run.pb = !cur || acc > cur.acc || (acc === cur.acc && run.ms < cur.ms);
    if (run.pb) b[run.cat] = { ms: run.ms, acc: acc, at: A.dayKey() };
    try { A.save(); } catch (x) {}
  }
  function result(box) {
    box.innerHTML = '<h2>Round done</h2><p class="r67-score">' + secs(run.ms) + ' seconds, ' + run.first + ' of ' + run.items.length + ' right on the first try (' + run.acc + '%).</p>' +
      (run.pb ? '<p>That is your best for this group so far.</p>' : '<p class="small">Your best for this group is kept.</p>') +
      '<div class="actions"><a class="btn btn-primary" href="#/type-drill/' + e(run.cat) + '" data-act="td-again">Another round</a> <a class="btn btn-quiet" href="#/type-drill">Pick another group</a></div>';
  }
  A.onAct('td-check', function () { check(); });
  A.onAct('td-show', function () { show(); });
  A.onAct('td-again', function (el, ev) { if (ev && ev.preventDefault) ev.preventDefault(); var c = run ? run.cat : 'all'; A.route(); void c; });
  A.extraIndex.push(['Command-line speed drills', 'Type the command for a task against the clock', '#/type-drill', 'speed drill type command typing terminal practice recall timed']);
};
