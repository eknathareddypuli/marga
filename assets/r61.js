/* Round 61: skill map, daily puzzle, 30 day series and small celebrations. */
window.MargaR61 = function (A) {
  var D = A.D, e = A.e, $ = A.$, $$ = A.$$, view = A.view;
  var PUZ = D.puzzles || [], SER = D.series || [];
  function calm() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function bag(k) { var S = A.state(); if (!S[k] || typeof S[k] !== 'object') S[k] = {}; return S[k]; }
  function keyOf(n) { var d = new Date(n * 86400000); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  function dayNum(key) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key); return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000); }
  function todayKey() { return A.dayKey(); }

  /* ---------------------------------------------------------- celebrations */
  function celebrate(msg) {
    if (calm()) return;
    var box = document.createElement('div'); box.className = 'cf-box'; box.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var i = 0; i < 18; i++) html += '<i class="cf" style="--x:' + (Math.round(Math.random() * 200) - 100) + 'px;--y:' + (Math.round(Math.random() * 140) + 60) + 'px;--r:' + Math.round(Math.random() * 360) + 'deg;--d:' + (Math.round(Math.random() * 250) + 600) + 'ms;--c:' + (i % 3) + '"></i>';
    box.innerHTML = html; document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 1300);
    if (msg) A.toast(msg);
  }
  var tt = document.getElementById('toast');
  if (tt) new MutationObserver(function () {
    var t = tt.textContent || '';
    if (/^Lesson passed\./.test(t) || /Stage passed/.test(t)) celebrate();
  }).observe(tt, { childList: true, characterData: true, subtree: true });
  function milestone() {
    var st = A.streaks(), M = [3, 7, 14, 30, 60, 100], last = 0;
    try { last = +localStorage.getItem('ea.cel') || 0; } catch (x) { /* ignore */ }
    var hit = 0; M.forEach(function (m) { if (st.cur >= m && m > last) hit = m; });
    if (st.cur < last) { try { localStorage.setItem('ea.cel', '0'); } catch (x) { /* ignore */ } }
    if (hit) { try { localStorage.setItem('ea.cel', String(hit)); } catch (x) { /* ignore */ } celebrate(hit + ' day streak. Keep going.'); }
  }

  /* ---------------------------------------------------------- daily puzzle */
  function puzOf(key) { return PUZ.length ? PUZ[dayNum(key) % PUZ.length] : null; }
  function pzStreak() {
    var pz = bag('pz'), n = dayNum(todayKey()), cur = 0, k, start = pz[todayKey()] ? n : (pz[keyOf(n - 1)] ? n - 1 : null), right = 0;
    if (start !== null) for (k = start; pz[keyOf(k)]; k--) cur++;
    Object.keys(pz).forEach(function (x) { if (pz[x].ok) right++; });
    return { cur: cur, total: Object.keys(pz).length, right: right };
  }
  function codeHtml(p, pick, done) {
    return '<ol class="pz-code" aria-label="Code, ' + e(p.lang) + '">' + p.lines.map(function (ln, i) {
      var cls = 'pz-line' + (pick === i ? ' sel' : '') + (done ? (i === p.bug ? ' bug' : (pick === i ? ' wrong' : '')) : '');
      return '<li><button type="button" class="' + cls + '" data-act="pz-pick" data-i="' + i + '" aria-pressed="' + (pick === i) + '"' + (done ? ' disabled' : '') + '><span class="pz-n">' + (i + 1) + '</span><code>' + (e(ln) || '&nbsp;') + '</code></button></li>';
    }).join('') + '</ol>';
  }
  function resultHtml(p, r) {
    return '<div class="drill-res ' + (r.ok ? 'ok' : 'no') + '" role="status"><p><strong>' + (r.ok ? 'Found it.' : 'Not that line.') + '</strong> The bug is on line ' + (p.bug + 1) + '. ' + e(p.why) + '</p><p class="small">Fix: <code>' + e(p.fix) + '</code></p></div>';
  }
  var pzState = { pick: -1, extra: -1 };
  function pzCurrent() { return pzState.extra >= 0 ? PUZ[pzState.extra] : puzOf(todayKey()); }
  function pzBody() {
    var key = todayKey(), pz = bag('pz'), done = pzState.extra < 0 ? pz[key] : null, p = pzCurrent();
    if (!p) return '<p>No puzzle today.</p>';
    var shown = done ? done : (pzState.revealed || null);
    return '<h2 class="sub-h">' + (pzState.extra >= 0 ? 'Practice puzzle' : 'Today, ' + e(key)) + ': ' + e(p.title) + '</h2>' +
      '<p class="small">Find the one line that is wrong. Pick it, then check.</p>' + codeHtml(p, shown ? (shown.pick !== undefined ? shown.pick : pzState.pick) : pzState.pick, !!shown) +
      (shown ? resultHtml(p, shown) + '<p class="actions"><button type="button" class="btn btn-primary" data-act="pz-more">Try another puzzle</button><button type="button" class="btn btn-quiet" data-act="share" data-path="#/puzzle/' + e(p.id) + '" data-text="Can you find the bug? ' + e(p.title) + '">Share this challenge</button>' + (pzState.extra >= 0 ? '<button type="button" class="btn btn-quiet" data-act="pz-today">Back to today\'s puzzle</button>' : '') + '</p>'
        : '<p class="actions"><button type="button" class="btn btn-primary" data-act="pz-check">Check my answer</button></p>');
  }
  function pzPaint() { var b = $('#pz-body'); if (b) b.innerHTML = pzBody(); var s = $('#pz-stats'); if (s) s.innerHTML = pzStatsHtml(); }
  function pzStatsHtml() { var st = pzStreak(); return '<div><dt>Puzzle streak</dt><dd>' + st.cur + '</dd></div><div><dt>Played</dt><dd>' + st.total + '</dd></div><div><dt>Found</dt><dd>' + st.right + '</dd></div>'; }
  A.addRoute(/^\/puzzle(?:\/(p\d+))?$/, function (pid) {
    var xi = pid ? PUZ.map(function (x) { return x.id; }).indexOf(pid) : -1;
    pzState = { pick: -1, extra: xi };
    view.title = 'Daily puzzle: spot the bug | MARGA'; view.nav = 'puzzle';
    var pz = bag('pz'), n = dayNum(todayKey()), dots = '';
    for (var i = 13; i >= 0; i--) { var k = keyOf(n - i), r = pz[k]; dots += '<li class="dd ' + (r ? (r.ok ? 'ok' : 'no') : '') + '" title="' + k + (r ? (r.ok ? ': found' : ': missed') : ': not played') + '"><span class="sr">' + k + '</span></li>'; }
    view.html = '<section class="page-head wrap"><h1>Daily puzzle</h1><p class="lede">One broken snippet a day, the same for everyone on the same date. Find the line that is wrong, then read why.</p>' +
      '<dl class="today dc-stats" id="pz-stats">' + pzStatsHtml() + '</dl></section><div class="wrap narrow"><article class="drill" id="pz-body">' + pzBody() + '</article>' +
      '<h2 class="sub-h">Last 14 days</h2><ul class="dd-row" aria-label="Last 14 days">' + dots + '</ul></div>';
    view.after = null;
  });
  A.onAct('pz-pick', function (el) { pzState.pick = +el.getAttribute('data-i'); $$('.pz-line').forEach(function (b) { var on = +b.getAttribute('data-i') === pzState.pick; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', String(on)); }); });
  A.onAct('pz-check', function () {
    if (pzState.pick < 0) { A.toast('Pick a line first.'); return; }
    var p = pzCurrent(), ok = pzState.pick === p.bug, r = { ok: ok, pick: pzState.pick };
    if (pzState.extra < 0) { bag('pz')[todayKey()] = r; if (A.markActive) A.markActive(); A.save(); } else pzState.revealed = r;
    pzPaint(); if (ok) celebrate('Found the bug.');
  });
  A.onAct('pz-more', function () {
    var cur = pzState.extra >= 0 ? pzState.extra : (PUZ.indexOf(puzOf(todayKey())));
    pzState = { pick: -1, extra: (cur + 1 + Math.floor(Math.random() * (PUZ.length - 1))) % PUZ.length }; pzPaint();
  });
  A.onAct('pz-today', function () { pzState = { pick: -1, extra: -1 }; pzPaint(); });

  /* ---------------------------------------------------------- 30 day series */
  function serDone(s) { var b = bag('sr')[s.id] || {}; return Object.keys(b).filter(function (k) { return b[k]; }).length; }
  function serNext(s) { var b = bag('sr')[s.id] || {}; for (var i = 0; i < s.days.length; i++) if (!b[i + 1]) return i; return -1; }
  A.addRoute(/^\/series$/, function () {
    view.title = '30 day challenge series | MARGA'; view.nav = 'series';
    view.html = '<section class="page-head wrap"><h1>30 day challenge series</h1><p class="lede">One small hands-on task a day. Each day links to the lesson that explains it. Mark a day done when you have tried it. Progress stays in this browser.</p></section><div class="wrap"><div class="rows">' +
      SER.map(function (s) { var n = serDone(s), nx = serNext(s); return '<article class="row"><div class="row-main"><h3><a href="#/series/' + e(s.id) + '">' + e(s.title) + '</a></h3><p>' + e(s.blurb) + '</p></div><div class="row-stat"><b>' + n + ' of ' + s.days.length + '</b><span>days done</span><div class="bar" role="img" aria-label="' + Math.round(n / s.days.length * 100) + ' percent done"><i style="width:' + Math.round(n / s.days.length * 100) + '%"></i></div></div><p class="actions"><a class="btn btn-primary" href="#/series/' + e(s.id) + '">' + (n ? 'Continue with day ' + (nx + 1) : 'Start day 1') + '</a></p></article>'; }).join('') + '</div></div>';
    view.after = null;
  });
  function serDays(s) {
    var b = bag('sr')[s.id] || {}, nx = serNext(s);
    return s.days.map(function (d, i) {
      var on = !!b[i + 1], l = A.LES[d.l];
      return '<li class="sr-day' + (on ? ' done' : '') + (i === nx ? ' next' : '') + '"><div class="sr-n">Day ' + (i + 1) + '</div><div class="sr-b"><p class="sr-t">' + e(d.t) + '</p><p class="small">Lesson: ' + (l ? '<a href="' + A.hrefLesson(d.l) + '">' + e(l.title) + '</a>' : e(d.l)) + '</p></div>' +
        '<button type="button" class="btn ' + (on ? 'btn-quiet' : 'btn-primary') + '" data-act="sr-toggle" data-s="' + e(s.id) + '" data-i="' + (i + 1) + '" aria-pressed="' + on + '">' + (on ? 'Done' : 'Mark done') + '</button></li>';
    }).join('');
  }
  A.addRoute(/^\/series\/([\w-]+)$/, function (id) {
    var s = SER.filter(function (x) { return x.id === id; })[0];
    if (!s) { view.title = 'Not found'; view.html = '<section class="page-head wrap"><h1>Series not found</h1><p><a href="#/series">All series</a></p></section>'; return; }
    view.title = s.title + ' | MARGA'; view.nav = 'series';
    var n = serDone(s);
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/series">Series</a></nav><h1>' + e(s.title) + '</h1><p class="lede">' + e(s.blurb) + '</p><p class="small" id="sr-count">' + n + ' of ' + s.days.length + ' days done.</p></section><div class="wrap narrow"><ol class="sr-list" id="sr-list">' + serDays(s) + '</ol></div>';
    view.after = null;
  });
  A.onAct('sr-toggle', function (el) {
    var sid = el.getAttribute('data-s'), i = el.getAttribute('data-i'), s = SER.filter(function (x) { return x.id === sid; })[0]; if (!s) return;
    var b = bag('sr'); b[sid] = b[sid] || {}; b[sid][i] = b[sid][i] ? 0 : 1;
    if (b[sid][i]) { if (A.markActive) A.markActive(); }
    A.save();
    var l = $('#sr-list'); if (l) l.innerHTML = serDays(s); var c = $('#sr-count'); if (c) c.textContent = serDone(s) + ' of ' + s.days.length + ' days done.';
    var nb = $('.sr-day button[data-i="' + i + '"]'); if (nb) nb.focus();
    if (b[sid][i]) celebrate(serDone(s) === s.days.length ? 'Series complete. Well done.' : '');
  });

  /* ---------------------------------------------------------- skill map */
  var mapPath = 'all';
  function depths(ids) {
    var inSet = {}, dep = {}; ids.forEach(function (id) { inSet[id] = true; });
    function d(id, seen) { if (dep[id] !== undefined) return dep[id]; if (seen[id]) return 0; seen[id] = 1; var r = A.MOD[id].requires.filter(function (x) { return inSet[x]; }); dep[id] = r.length ? 1 + Math.max.apply(null, r.map(function (x) { return d(x, seen); })) : 0; return dep[id]; }
    ids.forEach(function (id) { d(id, {}); }); return dep;
  }
  function mapSvg() {
    var ids = mapPath === 'all' ? A.MODS.map(function (m) { return m.id; }) : A.PATH[mapPath].modules.slice();
    var dep = depths(ids), cols = [], pos = {}, W = 176, H = 54, GX = 44, GY = 14, max = 0;
    ids.forEach(function (id) { var c = dep[id]; (cols[c] = cols[c] || []).push(id); if (c > max) max = c; });
    var rowsMax = 0; cols.forEach(function (c) { if (c && c.length > rowsMax) rowsMax = c.length; });
    cols.forEach(function (c, ci) { (c || []).forEach(function (id, ri) { pos[id] = { x: ci * (W + GX) + 8, y: ri * (H + GY) + 8 }; }); });
    var width = (max + 1) * (W + GX) + 8, height = rowsMax * (H + GY) + 16, nextId = null;
    var cand = ids.filter(function (id) { var m = A.MOD[id]; return !A.modDone(m) && A.modUnlocked(m); });
    cand.sort(function (a, b) { return (A.modCount(A.MOD[b]) > 0) - (A.modCount(A.MOD[a]) > 0) || dep[a] - dep[b]; }); nextId = cand[0] || null;
    var edges = '', nodes = '';
    ids.forEach(function (id) { A.MOD[id].requires.forEach(function (r) { if (!pos[r]) return; var a = pos[r], b = pos[id], x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, mx = (x1 + x2) / 2; edges += '<path class="mp-e' + (A.modDone(A.MOD[r]) ? ' on' : '') + '" data-a="' + r + '" data-b="' + id + '" d="M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/>'; }); });
    ids.forEach(function (id) {
      var m = A.MOD[id], n = A.modCount(m), tot = m.lessons.length, pct = tot ? n / tot : 0, full = A.modDone(m), lock = !A.modUnlocked(m), p = pos[id];
      var cls = 'mp-n ' + (full ? 'done' : n > 0 ? 'run' : lock ? 'lock' : 'ready') + (id === nextId ? ' next' : '');
      var word = full ? 'complete' : n > 0 ? 'in progress' : lock ? 'locked' : 'ready to start';
      var t = m.title.length > 24 ? m.title.slice(0, 23) + '…' : m.title;
      nodes += '<a href="#/module/' + id + '" class="' + cls + '" aria-label="' + e(m.title) + ', ' + word + ', ' + n + ' of ' + tot + ' lessons"><title>' + e(m.title) + '</title>' +
        '<rect class="mp-bg" x="' + p.x + '" y="' + p.y + '" width="' + W + '" height="' + H + '" rx="8"/><rect class="mp-fill" x="' + p.x + '" y="' + (p.y + H - 6) + '" width="' + Math.round(W * pct) + '" height="6" rx="3"/>' +
        '<text x="' + (p.x + 10) + '" y="' + (p.y + 23) + '" class="mp-t">' + e(t) + '</text><text x="' + (p.x + 10) + '" y="' + (p.y + 40) + '" class="mp-s">' + n + ' of ' + tot + (full ? ' done' : '') + '</text></a>';
    });
    return '<div class="mp-scroll" tabindex="0" role="region" aria-label="Skill map, scroll sideways"><svg class="mp-svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" role="group" aria-label="Skills and what they lead to">' + edges + nodes + '</svg></div>';
  }
  function mapHover() {
    $$('.mp-n').forEach(function (n) {
      var id = n.getAttribute('href').replace('#/module/', '');
      function on(v) { $$('.mp-e').forEach(function (p) { p.classList.toggle('hl', v && (p.getAttribute('data-a') === id || p.getAttribute('data-b') === id)); }); }
      n.addEventListener('mouseenter', function () { on(true); }); n.addEventListener('mouseleave', function () { on(false); });
      n.addEventListener('focus', function () { on(true); }); n.addEventListener('blur', function () { on(false); });
    });
  }
  function mapStats() { var ids = mapPath === 'all' ? A.MODS : A.PATH[mapPath].modules.map(function (i) { return A.MOD[i]; }), d = ids.filter(function (m) { return A.modDone(m); }).length; return d + ' of ' + ids.length + ' skills complete.'; }
  A.addRoute(/^\/map$/, function () {
    view.title = 'Skill map | MARGA'; view.nav = 'map';
    view.html = '<section class="page-head wrap"><h1>Skill map</h1><p class="lede">Every skill and what it leads to. Each box fills as you pass its lessons. The glowing box is what to do next.</p>' +
      '<p class="mp-filter"><label for="mp-path">Show</label> <select id="mp-path"><option value="all">All skills</option>' + A.LIVE.map(function (p) { return '<option value="' + e(p.id) + '"' + (p.id === mapPath ? ' selected' : '') + '>' + e(p.title) + ' path</option>'; }).join('') + '</select> <span class="small" id="mp-stats">' + mapStats() + '</span></p>' +
      '<ul class="mp-key small" aria-label="Key"><li class="k-done">Complete</li><li class="k-run">In progress</li><li class="k-ready">Ready</li><li class="k-lock">Locked</li></ul></section><div class="wrap" id="mp-host">' + mapSvg() + '</div>';
    view.after = function () {
      var s = $('#mp-path'); if (s) s.addEventListener('change', function () { mapPath = s.value; $('#mp-host').innerHTML = mapSvg(); mapHover(); $('#mp-stats').textContent = mapStats(); });
      mapHover(); var nx = $('.mp-n.next'), sc = $('.mp-scroll'); if (nx && sc) { var r = nx.getBBox(); sc.scrollLeft = Math.max(0, r.x - sc.clientWidth / 2 + r.width / 2); }
    };
  });

  A.extraIndex.push(['Skill map', 'Every skill, filling in as you learn', '#/map', 'map skills progress tree overview'],
    ['Daily puzzle', 'Spot the broken line', '#/puzzle', 'puzzle bug daily spot code'],
    ['30 days of Kubernetes', 'One task a day', '#/series/k8s-30', 'challenge series 30 days kubernetes'],
    ['30 days of Linux', 'One terminal task a day', '#/series/linux-30', 'challenge series 30 days linux']);
  A.afterRoute(function () { milestone(); });
};
