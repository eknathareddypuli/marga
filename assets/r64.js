/* Round 64: resume to the exact step, welcome-back warm-up, 2-minute version, analogy toggle,
   build-along projects, glossary, reading list. */
window.MargaR64 = function (A) {
  var D = A.D, e = A.e, $ = A.$, $$ = A.$$, view = A.view;
  var AN = D.analogies || [], PJ = D.bprojects || [], GL = D.bterms || [], RL = D.rlist || [];
  function bag(k) { var S = A.state(); if (!S[k] || typeof S[k] !== 'object') S[k] = {}; return S[k]; }
  function dayNum(key) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : 0; }
  function today() { return A.dayKey(); }
  function head(h1, lede, extra) { return '<section class="page-head wrap"><h1>' + e(h1) + '</h1><p class="lede">' + e(lede) + '</p>' + (extra || '') + '</section>'; }
  function none(t) { view.title = t + ' | MARGA'; view.html = head('Not found', 'That page does not exist.', '<p><a href="#/">Back to the home page</a></p>'); view.after = null; }
  function calm() { return (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || document.documentElement.getAttribute('data-a-motion') === 'reduce'; }
  function active() { if (A.markActive) A.markActive(); A.save(); }

  /* ---- days away, measured once when the app starts ---- */
  var S0 = A.state(), away = S0.vis ? Math.max(0, dayNum(today()) - dayNum(S0.vis)) : 0;
  if (S0.vis !== today()) { S0.vis = today(); A.save(); }

  /* ---- resume to the exact step ---- */
  var posTimer = null, io = null;
  function savePos(id, s, t) {
    var P = bag('pos'); P[id] = { s: s, t: t, ts: Date.now() };
    var ks = Object.keys(P); if (ks.length > 80) { ks.sort(function (a, b) { return P[a].ts - P[b].ts; }); ks.slice(0, ks.length - 80).forEach(function (k) { delete P[k]; }); }
    clearTimeout(posTimer); posTimer = setTimeout(function () { A.save(); }, 700);
  }
  function jump(id) { var n = document.getElementById(id); if (!n) return; n.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: true }); }
  A.onAct('r64-jump', function (el) { jump(el.getAttribute('data-s')); var c = $('.resume-chip'); if (c) c.hidden = true; });
  A.onAct('r64-top', function () { var c = $('.resume-chip'); if (c) c.hidden = true; window.scrollTo(0, 0); });
  function lessonHooks(mid, slug) {
    var id = mid + '/' + slug, l = A.LES[id]; if (!l || !$('#prose')) return;
    var S = A.state(); S.last = { l: id, ts: Date.now() }; A.save();
    var toc = (l.toc || []).filter(function (t) { return document.getElementById(t.id); });
    var saved = bag('pos')[id], hd = $('.lesson-head');
    if (saved && toc.length > 1 && saved.s !== toc[0].id && document.getElementById(saved.s) && hd && !$('.resume-chip')) {
      var p = document.createElement('p'); p.className = 'resume-chip'; p.setAttribute('role', 'status');
      p.innerHTML = 'You stopped at <strong>' + e(saved.t) + '</strong>. <button type="button" class="btn btn-quiet" data-act="r64-jump" data-s="' + e(saved.s) + '">Jump there</button> <button type="button" class="btn btn-quiet" data-act="r64-top">Start from the top</button>';
      hd.parentNode.insertBefore(p, hd.nextSibling);
    }
    if (io) io.disconnect();
    if ('IntersectionObserver' in window && toc.length > 1) {
      var by = {}; toc.forEach(function (t) { by[t.id] = t; });
      io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting && by[en.target.id] && en.boundingClientRect.top < window.innerHeight * 0.4) savePos(id, en.target.id, by[en.target.id].text); }); }, { rootMargin: '0px 0px -60% 0px', threshold: 0 });
      toc.forEach(function (t) { io.observe(document.getElementById(t.id)); });
    }
    /* 2-minute version and analogy */
    var tools = $('.lesson-tools'), grid = $('.lesson-grid'); if (!tools || !grid) return;
    var cards = (l.cards || []).slice(0, 4);
    var tm = document.createElement('section'); tm.className = 'two-min'; tm.id = 'two-min'; tm.hidden = true; tm.setAttribute('aria-labelledby', 'tm-h');
    tm.innerHTML = '<h2 id="tm-h">The 2-minute version</h2><p>' + e(l.summary || '') + '</p>' + (cards.length ? '<ul>' + cards.map(function (c) { return '<li><strong>' + e(c.f) + '</strong> ' + e(c.b) + '</li>'; }).join('') + '</ul>' : '') + '<p class="actions"><a class="btn btn-quiet" href="#" data-jump="check">Skip to the check</a><button type="button" class="btn btn-quiet" data-act="r64-two" >Read the full lesson</button></p>';
    grid.parentNode.insertBefore(tm, grid);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-quiet'; b.setAttribute('data-act', 'r64-two'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'two-min'); b.textContent = '2-minute version'; tools.appendChild(b);
    var an = AN.filter(function (x) { return x.l === id; })[0];
    if (an) {
      var ap = document.createElement('section'); ap.className = 'analogy'; ap.id = 'analogy'; ap.hidden = true; ap.setAttribute('aria-labelledby', 'an-h');
      ap.innerHTML = '<h2 id="an-h">An analogy: ' + e(an.t) + '</h2><p>' + e(an.a) + '</p><p class="small"><strong>Where the analogy breaks:</strong> ' + e(an.b) + '</p><p class="small"><a href="#/analogies">More analogies</a></p>';
      grid.parentNode.insertBefore(ap, grid);
      var ab = document.createElement('button'); ab.type = 'button'; ab.className = 'btn btn-quiet'; ab.setAttribute('data-act', 'r64-an'); ab.setAttribute('aria-expanded', 'false'); ab.setAttribute('aria-controls', 'analogy'); ab.textContent = 'Explain it with an analogy'; tools.appendChild(ab);
    }
  }
  function toggle(panelId, act) {
    var p = document.getElementById(panelId); if (!p) return; var open = p.hidden; p.hidden = !open;
    $$('[data-act="' + act + '"][aria-controls]').forEach(function (b) { b.setAttribute('aria-expanded', String(open)); });
    if (open) { p.setAttribute('tabindex', '-1'); p.focus({ preventScroll: false }); }
  }
  A.onAct('r64-two', function () { toggle('two-min', 'r64-two'); });
  A.onAct('r64-an', function () { toggle('analogy', 'r64-an'); });

  /* ---- home: resume line and welcome-back band ---- */
  function homeHooks() {
    var S = A.state(), main = $('#main'); if (!main) return;
    var cs = $('.cs', main);
    if (cs) { var a = $('a[href^="#/lesson/"].btn-primary', cs); if (a) { var id = a.getAttribute('href').replace('#/lesson/', ''), ps = bag('pos')[id]; if (ps && !$('.cs-resume', cs)) { var n = document.createElement('p'); n.className = 'cs-resume small'; n.textContent = 'You stopped at: ' + ps.t; a.parentNode.appendChild(n); } } }
    var wu = bag('wu'), L = S.last;
    if (cs && away >= 3 && L && A.LES[L.l] && !wu[today()] && !$('.warm-band', main)) {
      var s = document.createElement('section'); s.className = 'band warm-band'; s.setAttribute('aria-labelledby', 'wb-h');
      s.innerHTML = '<div class="wrap"><div class="wb-card"><div><h2 id="wb-h">Welcome back</h2><p>It has been ' + away + ' days. Take a 3-minute warm-up on <strong>' + e(A.LES[L.l].title) + '</strong> before you carry on.</p></div><div class="actions"><a class="btn btn-primary" href="#/warmup">Start the warm-up</a><button type="button" class="btn btn-quiet" data-act="r64-skipwu">Not today</button></div></div></div>';
      cs.parentNode.insertBefore(s, cs.nextSibling);
    }
  }
  A.onAct('r64-skipwu', function () { bag('wu')[today()] = 'skip'; A.save(); var b = $('.warm-band'); if (b) b.remove(); });

  /* ---- warm-up ---- */
  var wsT = null;
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  A.addRoute(/^\/warmup$/, function () {
    var L = A.state().last; view.title = 'Warm-up | MARGA'; view.nav = 'paths'; wsT = null;
    if (!L || !A.LES[L.l]) { view.html = head('Warm-up', 'Open a lesson first. Then this page can refresh it for you after a break.', '<p class="actions"><a class="btn btn-primary" href="#/paths">Pick a path</a></p>'); view.after = null; return; }
    var mid = L.l.split('/')[0];
    view.html = head('Welcome back', 'Three quick recall cards and one question from ' + A.LES[L.l].title + '. About three minutes.') + '<div class="wrap narrow"><article class="drill" id="wu-body"><p role="status">Loading the cards.</p></article></div>'; view.after = null;
    A.loadModule(mid).then(function () {
      var l = A.LES[L.l]; if (!l || !$('#wu-body')) return;
      var cards = shuf(l.cards || []).slice(0, 3), qz = shuf(l.quiz || [])[0];
      wsT = { cards: cards, i: 0, know: 0, q: qz, l: L.l, id: L.l };
      wuPaint();
    }, function () { var b = $('#wu-body'); if (b) b.innerHTML = '<p>The lesson could not load. <a href="#/warmup">Try again</a>.</p>'; });
  });
  function wuPaint() {
    var t = wsT, b = $('#wu-body'); if (!t || !b) return;
    if (t.i < t.cards.length) {
      var c = t.cards[t.i];
      b.innerHTML = '<p class="small">Card ' + (t.i + 1) + ' of ' + t.cards.length + '</p><h2 class="sub-h">' + e(c.f) + '</h2><div id="wu-back" hidden><p>' + e(c.b) + '</p><p class="actions"><button type="button" class="btn btn-primary" data-act="wu-know">I knew it</button><button type="button" class="btn btn-quiet" data-act="wu-again">Not yet</button></p></div><p class="actions" id="wu-showrow"><button type="button" class="btn btn-primary" data-act="wu-show">Show the answer</button></p>';
      return;
    }
    if (t.q && !t.qd) {
      b.innerHTML = '<p class="small">One question</p><h2 class="sub-h">' + e(t.q.q) + '</h2><div class="opts" role="group" aria-label="Answers">' + shuf(t.q.options.map(function (o, i) { return { o: o, i: i }; })).map(function (x) { return '<button type="button" class="opt" data-act="wu-opt" data-i="' + x.i + '">' + e(x.o) + '</button>'; }).join('') + '</div><div id="wu-fb" aria-live="polite"></div>';
      return;
    }
    var sum = A.LES[t.id] ? A.LES[t.id].title : '';
    b.innerHTML = '<div class="drill-res ok" role="status"><p><strong>Warm-up done.</strong> You knew ' + t.know + ' of ' + t.cards.length + ' cards' + (t.q ? (t.qok ? ' and got the question right.' : ' and missed the question, which is useful to know.') : '.') + '</p></div><p class="actions"><a class="btn btn-primary" href="#/lesson/' + e(t.id) + '">Carry on: ' + e(sum) + '</a><a class="btn btn-quiet" href="#/">Home</a></p>';
    bag('wu')[today()] = 'done'; active();
  }
  A.onAct('wu-show', function () { var b = $('#wu-back'), r = $('#wu-showrow'); if (b) b.hidden = false; if (r) r.hidden = true; var k = $('[data-act="wu-know"]'); if (k) k.focus(); });
  A.onAct('wu-know', function () { if (!wsT) return; wsT.know++; wsT.i++; wuPaint(); });
  A.onAct('wu-again', function () { if (!wsT) return; wsT.i++; wuPaint(); });
  A.onAct('wu-opt', function (el) {
    var t = wsT; if (!t || t.qd) return; var i = +el.getAttribute('data-i'), ok = i === t.q.answer; t.qok = ok; t.qd = true;
    $$('.opt').forEach(function (b) { b.disabled = true; if (+b.getAttribute('data-i') === t.q.answer) b.classList.add('right'); }); if (!ok) el.classList.add('wrong');
    $('#wu-fb').innerHTML = '<p class="' + (ok ? 'ok' : 'bad') + '"><strong>' + (ok ? 'Correct.' : 'Not quite.') + '</strong> ' + e(t.q.why) + '</p><p class="actions"><button type="button" class="btn btn-primary" data-act="wu-end">Finish</button></p>'; var f = $('[data-act="wu-end"]'); if (f) f.focus();
  });
  A.onAct('wu-end', function () { wuPaint(); });

  /* ---- build-along projects ---- */
  function bpDone(p) { var b = bag('bp')[p.id] || {}; return p.steps.filter(function (s, i) { return b[i]; }).length; }
  A.addRoute(/^\/build-along$/, function () {
    view.title = 'Build-alongs | MARGA'; view.nav = 'buildalong';
    view.html = head('Build-alongs', 'Four small projects you build on your own laptop, with a checkpoint at every step and a way to check your result. Each takes under an hour.') + '<div class="wrap"><div class="rows">' + PJ.map(function (p) { var d = bpDone(p), pc = Math.round(d / p.steps.length * 100); return '<article class="row"><div class="row-main"><h3><a href="#/build-along/' + e(p.id) + '">' + e(p.title) + '</a></h3><p>' + e(p.outcome) + '</p><p class="small">' + e(p.time) + ', ' + e(p.level.toLowerCase()) + '. You need: ' + e(p.needs) + '.</p></div><div class="row-stat"><b>' + d + ' of ' + p.steps.length + '</b><span>steps checked</span><div class="bar" role="img" aria-label="' + pc + ' percent done"><i style="width:' + pc + '%"></i></div></div><p class="actions"><a class="btn btn-primary" href="#/build-along/' + e(p.id) + '">' + (d ? 'Continue' : 'Start building') + '</a></p></article>'; }).join('') + '</div></div>';
    view.after = null;
  });
  function stepHtml(p, s, i) {
    var done = (bag('bp')[p.id] || {})[i];
    return '<li class="bp-step' + (done ? ' done' : '') + '" id="bp-' + i + '"><h3>' + (i + 1) + '. ' + e(s.t) + (done ? ' <span class="trk-tag">Checked</span>' : '') + '</h3><p>' + e(s.do) + '</p>' +
      (s.cmd.length ? '<div class="bp-cmd"><pre tabindex="0" aria-label="Commands to run"><code>' + e(s.cmd.join('\n')) + '</code></pre><button type="button" class="btn btn-quiet" data-act="bp-copy" data-p="' + e(p.id) + '" data-i="' + i + '">Copy commands</button></div>' : '') +
      '<p class="small"><strong>Your result should look like this:</strong></p><pre class="bp-exp" tabindex="0" aria-label="Expected result"><code>' + e(s.expect) + '</code></pre>' + (s.hint ? '<p class="small">' + e(s.hint) + '</p>' : '') +
      (s.rx ? '<label class="small" for="bp-in-' + i + '">Paste the last lines of your output to check it</label><textarea id="bp-in-' + i + '" class="bp-in" rows="3" spellcheck="false"></textarea><p class="actions"><button type="button" class="btn btn-primary" data-act="bp-check" data-p="' + e(p.id) + '" data-i="' + i + '">Check my output</button><span class="bp-res small" id="bp-res-' + i + '" role="status" aria-live="polite"></span></p>' : '<p class="actions"><button type="button" class="btn btn-quiet" data-act="bp-mark" data-p="' + e(p.id) + '" data-i="' + i + '" aria-pressed="' + !!done + '">' + (done ? 'Checked' : 'Mark this step done') + '</button></p>') + '</li>';
  }
  A.addRoute(/^\/build-along\/([\w-]+)$/, function (id) {
    var p = PJ.filter(function (x) { return x.id === id; })[0]; if (!p) { none('Build-along'); return; }
    view.title = p.title + ' | MARGA'; view.nav = 'buildalong'; var d = bpDone(p);
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/build-along">Build-alongs</a></nav><h1>' + e(p.title) + '</h1><p class="lede">' + e(p.outcome) + '</p><p class="small">' + e(p.time) + ', ' + e(p.level.toLowerCase()) + '. You need: ' + e(p.needs) + '.</p><p class="small" id="bp-prog" role="status">' + d + ' of ' + p.steps.length + ' steps checked.</p></section><div class="wrap narrow"><ol class="bp-list">' + p.steps.map(function (s, i) { return stepHtml(p, s, i); }).join('') + '</ol>' +
      (p.files.length ? '<h2>Files for this project</h2>' + p.files.map(function (f) { return '<details class="bp-file"><summary>' + e(f.name) + '</summary><pre tabindex="0" aria-label="File contents"><code>' + e(f.body) + '</code></pre><button type="button" class="btn btn-quiet" data-act="bp-copyfile" data-p="' + e(p.id) + '" data-n="' + e(f.name) + '">Copy this file</button></details>'; }).join('') : '') +
      '<h2>When you are done</h2><p>' + e(p.cleanup) + '</p><p class="actions"><a class="btn btn-quiet" href="#/module/' + e(p.module) + '">Read the related skill</a><button type="button" class="btn btn-quiet" data-act="bp-reset" data-p="' + e(p.id) + '">Reset my progress</button></p></div>';
    view.after = null;
  });
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { A.toast('Copied.'); }, function () { A.toast('Select the text and copy it.'); });
    else { var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); A.toast('Copied.'); } catch (x) { A.toast('Select the text and copy it.'); } document.body.removeChild(t); }
  }
  function proj(el) { return PJ.filter(function (x) { return x.id === el.getAttribute('data-p'); })[0]; }
  function markStep(p, i, on) {
    var b = bag('bp'); if (!b[p.id]) b[p.id] = {}; b[p.id][i] = on ? 1 : 0; active();
    var li = $('#bp-' + i); if (li) { var n = document.createElement('div'); n.innerHTML = stepHtml(p, p.steps[i], i); li.parentNode.replaceChild(n.firstChild, li); }
    var d = bpDone(p), pr = $('#bp-prog'); if (pr) pr.textContent = d + ' of ' + p.steps.length + ' steps checked.';
    if (on && d === p.steps.length) A.toast('Project complete. Well done.');
  }
  A.onAct('bp-copy', function (el) { var p = proj(el); copy(p.steps[+el.getAttribute('data-i')].cmd.join('\n')); });
  A.onAct('bp-copyfile', function (el) { var p = proj(el), f = p.files.filter(function (x) { return x.name === el.getAttribute('data-n'); })[0]; if (f) copy(f.body); });
  A.onAct('bp-check', function (el) {
    var p = proj(el), i = +el.getAttribute('data-i'), s = p.steps[i], v = ($('#bp-in-' + i) || {}).value || '', r = $('#bp-res-' + i);
    if (!v.trim()) { if (r) r.textContent = 'Paste your output first.'; return; }
    var ok = false; try { ok = new RegExp(s.rx, 'im').test(v); } catch (x) { ok = v.indexOf(s.expect) >= 0; }
    if (ok) { markStep(p, i, true); A.toast('Step checked.'); } else if (r) r.textContent = 'That does not look right yet. ' + (s.hint || 'Compare it with the expected result above.');
  });
  A.onAct('bp-mark', function (el) { var p = proj(el), i = +el.getAttribute('data-i'); markStep(p, i, !((bag('bp')[p.id] || {})[i])); });
  A.onAct('bp-reset', function (el) { var p = proj(el); delete bag('bp')[p.id]; A.save(); A.route(); });

  /* ---- glossary ---- */
  var glQ = '';
  function glList() {
    var q = glQ.toLowerCase(), l = GL.filter(function (g) { return !q || (g.t + ' ' + g.d).toLowerCase().indexOf(q) >= 0; }), cur = '', h = '';
    if (!l.length) return '<p class="empty">No term matches. Try a shorter word, or <a href="#/search?q=' + encodeURIComponent(glQ) + '">search the whole site</a>.</p>';
    l.forEach(function (g) { var L = g.t.charAt(0).toUpperCase(); if (L !== cur) { if (cur) h += '</dl>'; cur = L; h += '<h2 id="gl-' + L + '" class="gl-l">' + L + '</h2><dl class="gl-dl">'; } h += '<div class="gl-t" id="t-' + e(g.t.toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '"><dt>' + e(g.t) + '</dt><dd>' + e(g.d) + ' <span class="gl-x">For example: ' + e(g.x) + '</span> <a class="small" href="#/search?q=' + encodeURIComponent(g.t) + '">Find lessons</a></dd></div>'; });
    return h + '</dl>';
  }
  A.addRoute(/^\/beginner-glossary$/, function () {
    glQ = ''; view.title = 'Beginner glossary | MARGA'; view.nav = 'bglossary';
    var letters = {}; GL.forEach(function (g) { letters[g.t.charAt(0).toUpperCase()] = 1; });
    view.html = head('Beginner glossary', GL.length + ' DevOps, cloud and SRE terms in plain words, each with an example.') + '<div class="wrap"><label class="sr" for="gl-q">Search terms</label><input id="gl-q" class="gl-q" type="search" placeholder="Search a term, for example idempotent" autocomplete="off"><nav class="gl-az" aria-label="Jump to a letter">' + Object.keys(letters).sort().map(function (L) { return '<a href="#" data-gl="' + L + '">' + L + '</a>'; }).join('') + '</nav><div id="gl-wrap">' + glList() + '</div><p class="small">A copy for search engines is at <a href="beginner-glossary/">beginner-glossary/</a>. The full glossary with lesson links is at <a href="#/glossary">Glossary</a>.</p></div>';
    view.after = function () { var i = $('#gl-q'); if (i) i.addEventListener('input', function () { glQ = i.value; $('#gl-wrap').innerHTML = glList(); }); $$('.gl-az a').forEach(function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); glQ = ''; var q = $('#gl-q'); if (q) q.value = ''; $('#gl-wrap').innerHTML = glList(); jump('gl-' + a.getAttribute('data-gl')); }); }); };
  });

  /* ---- reading list ---- */
  var rlLevel = 'All';
  function rlList() {
    var done = bag('rl'), l = RL.filter(function (r) { return rlLevel === 'All' || r.level === rlLevel; });
    return l.map(function (r) { return '<article class="rl-card"><h3>' + e(r.title) + '</h3><p class="small">' + e(r.by) + ', ' + r.year + '. ' + e(r.kind) + '. <span class="chip">' + e(r.level) + '</span></p><p><strong>' + e(r.why) + '</strong></p><p>' + e(r.sum) + '</p><ul>' + r.take.map(function (t) { return '<li>' + e(t) + '</li>'; }).join('') + '</ul><p class="actions">' + (r.link ? '<a class="btn btn-quiet" href="' + e(r.link) + '" target="_blank" rel="noopener">Read it free<span class="sr"> (opens in a new tab)</span></a>' : '') + '<button type="button" class="btn btn-quiet" data-act="rl-read" data-id="' + e(r.id) + '" aria-pressed="' + !!done[r.id] + '">' + (done[r.id] ? 'Marked as read' : 'Mark as read') + '</button></p></article>'; }).join('');
  }
  A.addRoute(/^\/reading-list$/, function () {
    rlLevel = 'All'; view.title = 'Reading list | MARGA'; view.nav = 'readinglist'; var lv = ['All']; RL.forEach(function (r) { if (lv.indexOf(r.level) < 0) lv.push(r.level); });
    var n = Object.keys(bag('rl')).filter(function (k) { return bag('rl')[k]; }).length;
    view.html = head('Reading list', RL.length + ' books, papers and talks worth your time, each with a short summary and what to take from it.', '<p class="small" id="rl-count" role="status">' + n + ' of ' + RL.length + ' marked as read.</p>') + '<div class="wrap"><div class="rb-chips" role="group" aria-label="Level">' + lv.map(function (a) { return '<button type="button" class="chip-btn' + (a === 'All' ? ' on' : '') + '" data-act="rl-level" data-a="' + e(a) + '" aria-pressed="' + (a === 'All') + '">' + e(a) + '</button>'; }).join('') + '</div><div id="rl-wrap" class="rl-grid">' + rlList() + '</div></div>';
    view.after = null;
  });
  A.onAct('rl-level', function (el) { rlLevel = el.getAttribute('data-a'); $$('.chip-btn').forEach(function (b) { var on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); $('#rl-wrap').innerHTML = rlList(); });
  A.onAct('rl-read', function (el) { var b = bag('rl'), id = el.getAttribute('data-id'); b[id] = b[id] ? 0 : 1; active(); $('#rl-wrap').innerHTML = rlList(); var n = Object.keys(b).filter(function (k) { return b[k]; }).length, c = $('#rl-count'); if (c) c.textContent = n + ' of ' + RL.length + ' marked as read.'; var f = $('[data-act="rl-read"][data-id="' + id + '"]'); if (f) f.focus(); });

  /* ---- analogies page ---- */
  A.addRoute(/^\/analogies$/, function () {
    view.title = 'Analogies | MARGA'; view.nav = 'analogies';
    view.html = head('Analogies', AN.length + ' everyday pictures for ideas that confuse beginners, each with a note on where the picture stops working.') + '<div class="wrap narrow">' + AN.map(function (a) { var l = A.LES[a.l]; return '<article class="an-card"><h3>' + e(a.t) + '</h3><p>' + e(a.a) + '</p><p class="small"><strong>Where it breaks:</strong> ' + e(a.b) + '</p>' + (l ? '<p class="small"><a href="' + A.hrefLesson(a.l) + '">Read the lesson: ' + e(l.title) + '</a></p>' : '') + '</article>'; }).join('') + '</div>';
    view.after = null;
  });

  A.afterRoute(function (h) {
    var m = /^\/lesson\/([\w-]+)\/([\w-]+)/.exec(h);
    if (m) lessonHooks(m[1], m[2]); else if (h === '/') homeHooks();
  });

  A.extraIndex.push(['Build-alongs', 'Four small projects with checkpoints and a way to check your result', '#/build-along', 'build along project github actions kubernetes prometheus security'],
    ['Beginner glossary', 'DevOps, cloud and SRE terms in plain words', '#/beginner-glossary', 'glossary terms definitions words meaning'],
    ['Reading list', 'Books, papers and talks with short summaries', '#/reading-list', 'books reading list sre devops'],
    ['Analogies', 'Everyday pictures for hard ideas', '#/analogies', 'analogy explain simple metaphor'],
    ['Welcome back warm-up', 'Three recall cards and one question after a break', '#/warmup', 'warm up refresh recall return']);
  PJ.forEach(function (p) { A.extraIndex.push([p.title, 'Build-along project, ' + p.time, '#/build-along/' + p.id, 'build along project ' + p.module]); });
  RL.forEach(function (r) { A.extraIndex.push([r.title, 'Reading list: ' + r.why, '#/reading-list', 'book reading ' + r.by]); });
  /* ---- KubeDrill placements ---- */
  var KD = 'https://kubedrill.eknathalabs.com';
  var K8S = ['kubernetes', 'k8s-ops', 'k8s-exam', 'k8s-resources', 'k8s-control-plane', 'k8s-lifecycle', 'k8s-network', 'k8s-security', 'k8s-supply-chain', 'ai-serving-k8s', 'k8s-autoscaling', 'k8s-dr', 'k8s-databases', 'policy-as-code'];
  function kdLink(text, cls) { return '<a class="' + (cls || 'kd-link') + '" href="' + KD + '" target="_blank" rel="noopener">' + e(text) + '<span class="sr"> (opens in a new tab)</span></a>'; }
  function kdBox(h, p) { var w = document.createElement('div'); w.className = 'wrap kd-wrap'; var s = document.createElement('section'); s.className = 'kd-box'; w.appendChild(s); s.setAttribute('aria-label', 'Practice in KubeDrill'); s.innerHTML = '<div><h2>' + e(h) + '</h2><p>' + e(p) + '</p></div><p class="actions">' + kdLink('Open KubeDrill', 'btn btn-quiet') + '</p>'; return w; }
  function kdHome() {
    var band = $('.practice-today .wrap'); if (!band || $('.kd-door', band)) return;
    var d = document.createElement('aside'); d.className = 'kd-door'; d.setAttribute('aria-labelledby', 'kd-h');
    d.innerHTML = '<div class="kd-term" aria-hidden="true"><span>$ kubectl get pods</span><span class="kd-bad">web-6c8d   0/1   CrashLoopBackOff</span><span>$ kubectl logs web-6c8d</span></div><div><h3 id="kd-h">Break and fix a real cluster in KubeDrill</h3><p>Hands-on Kubernetes faults to diagnose and repair. Free, runs offline, no sign-up.</p><p class="actions">' + kdLink('Open KubeDrill', 'btn btn-quiet') + '</p></div>';
    band.appendChild(d);
  }
  function kdModule(id) {
    if (K8S.indexOf(id) < 0 || $('.kd-box')) return;
    var h = $('.page-head'); if (!h) return;
    var b = kdBox('Practise this skill hands-on', 'KubeDrill gives you broken clusters to diagnose with real kubectl commands. Free and offline.'); h.parentNode.insertBefore(b, h.nextSibling);
  }
  function kdLesson(mid, id) {
    if (K8S.indexOf(mid) < 0) return;
    var pre = $$('#prose pre').filter(function (p) { return /\bkubectl\b|\bapiVersion:/.test(p.textContent); }).slice(0, 3);
    pre.forEach(function (p0) { var p = p0.closest('[data-lang]') || p0; if (p.nextElementSibling && p.nextElementSibling.classList.contains('kd-code')) return; var n = document.createElement('p'); n.className = 'kd-code small'; n.innerHTML = 'Want to run this against a broken cluster? ' + kdLink('Practise in KubeDrill'); p.parentNode.insertBefore(n, p.nextSibling); });
    var m = A.MOD[mid]; if (m && m.lessons[m.lessons.length - 1] === id && !$('.kd-box')) { var c = $('#cards'); if (c) c.parentNode.insertBefore(kdBox('You finished this skill. Now practise it.', 'Reading is the start. KubeDrill lets you fix real Kubernetes faults, free and offline.'), c.nextSibling); }
  }
  function kdTrack() {
    $$('.trk-st').forEach(function (li) { var a = $('a[href^="#/module/"]', li); if (!a || $('.kd-code', li)) return; var mid = a.getAttribute('href').replace('#/module/', ''); if (K8S.indexOf(mid) < 0) return; var n = document.createElement('p'); n.className = 'kd-code small'; n.innerHTML = 'Practise it: ' + kdLink('KubeDrill'); $('.trk-b', li).appendChild(n); });
  }
  A.afterRoute(function (h) {
    var m = /^\/module\/([\w-]+)$/.exec(h); if (m) kdModule(m[1]);
    var l = /^\/lesson\/([\w-]+)\/([\w-]+)/.exec(h); if (l) setTimeout(function () { kdLesson(l[1], l[1] + '/' + l[2]); }, 0);
    if (/^\/learning-tracks\/[\w-]+/.test(h)) kdTrack();
    if (h === '/') kdHome();
  });
};
