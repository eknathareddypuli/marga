/* Round 63: incident of the week, fix the config, read the logs, command of the day, speed round,
   runbooks, versus pages, learning tracks, share links, and tool steps inside lessons. */
window.MargaR63 = function (A) {
  var D = A.D, e = A.e, $ = A.$, $$ = A.$$, view = A.view;
  var WK = D.weekly || [], FX = D.fixit || [], LG = D.logs || [], CM = D.cmds || [], RB = D.runbooks || [], VS = D.versus || [], TR = D.ltracks || [];
  function bag(k) { var S = A.state(); if (!S[k] || typeof S[k] !== 'object') S[k] = {}; return S[k]; }
  function keyOf(n) { var d = new Date(n * 86400000); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  function dayNum(key) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key); return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000); }
  function todayKey() { return A.dayKey(); }
  function qs() { var h = location.hash, i = h.indexOf('?'), o = {}; if (i < 0) return o; h.slice(i + 1).split('&').forEach(function (p) { var kv = p.split('='); try { o[kv[0]] = decodeURIComponent(kv[1] || ''); } catch (x) { /* ignore */ } }); return o; }
  function active() { if (A.markActive) A.markActive(); A.save(); }
  function head(h1, lede, extra) { return '<section class="page-head wrap"><h1>' + e(h1) + '</h1><p class="lede">' + e(lede) + '</p>' + (extra || '') + '</section>'; }
  function none(t) { view.title = t + ' | MARGA'; view.html = head('Not found', 'That page does not exist.', '<p><a href="#/">Back to the home page</a></p>'); view.after = null; }
  function shareBtn(path, text) { return '<button type="button" class="btn btn-quiet" data-act="share" data-path="' + e(path) + '" data-text="' + e(text) + '">Share this challenge</button>'; }
  var base = function () { return location.origin + location.pathname; };
  A.onAct('share', function (el) {
    var url = base() + el.getAttribute('data-path'), text = el.getAttribute('data-text');
    function copy() {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { A.toast('Link copied. Send it to a friend.'); }, function () { A.toast(url); });
      else { var t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); A.toast('Link copied. Send it to a friend.'); } catch (x) { A.toast(url); } document.body.removeChild(t); }
    }
    if (navigator.share) navigator.share({ title: 'MARGA challenge', text: text, url: url }).catch(function () { /* cancelled */ }); else copy();
  });

  /* ------------------------------------------------ pick-a-line games: fix the config, read the logs */
  function game(cfg) {
    var DATA = cfg.data, st = { id: null, stage: 'line', pick: -1, opt: -1, done: null };
    function byDay() { return DATA.length ? DATA[dayNum(todayKey()) % DATA.length] : null; }
    function cur() { return st.id ? DATA.filter(function (x) { return x.id === st.id; })[0] : byDay(); }
    function isDaily() { return !st.id; }
    function stats() { var b = bag(cfg.k), played = 0, right = 0; Object.keys(b).forEach(function (k) { played++; if (b[k].ok) right++; }); return '<div><dt>Played</dt><dd>' + played + '</dd></div><div><dt>Solved</dt><dd>' + right + '</dd></div>'; }
    function lines(p, done) {
      var key = cfg.line;
      return '<ol class="pz-code" aria-label="' + e(cfg.codeLabel(p)) + '">' + p.lines.map(function (ln, i) {
        var cls = 'pz-line' + (st.pick === i ? ' sel' : '') + (done ? (i === p[key] ? ' bug' : (st.pick === i ? ' wrong' : '')) : '');
        return '<li><button type="button" class="' + cls + '" data-act="g-pick-' + cfg.k + '" data-g="' + cfg.k + '" data-i="' + i + '" aria-pressed="' + (st.pick === i) + '"' + (st.stage !== 'line' || done ? ' disabled' : '') + '><span class="pz-n">' + (i + 1) + '</span><code>' + (e(ln) || '&nbsp;') + '</code></button></li>';
      }).join('') + '</ol>';
    }
    function optsHtml(p, done) {
      return '<fieldset class="g-opts"><legend>' + e(cfg.optLegend) + '</legend>' + p.opts.map(function (o, i) {
        var cls = 'g-opt' + (done ? (i === p.ans ? ' right' : (st.opt === i ? ' wrong' : '')) : '');
        return '<label class="' + cls + '"><input type="radio" name="g-opt" value="' + i + '"' + (st.opt === i ? ' checked' : '') + (done ? ' disabled' : '') + ' data-act="g-opt-' + cfg.k + '" data-g="' + cfg.k + '"><span><code>' + e(o).replace(/\n/g, '<br>') + '</code></span></label>';
      }).join('') + '</fieldset>';
    }
    function body() {
      var p = cur(), key = todayKey(), saved = isDaily() ? bag(cfg.k)[key] : null; if (!p) return '<p>Nothing today.</p>';
      var done = st.done || saved || null, stage = done ? 'done' : st.stage;
      if (saved && !st.done) { st.pick = saved.line; st.opt = saved.opt === undefined ? -1 : saved.opt; }
      var h = '<h2 class="sub-h">' + (isDaily() ? 'Today, ' + e(key) : 'Practice') + ': ' + e(p.title) + '</h2>' + (cfg.src ? '<p class="small">' + e(cfg.src(p)) + '</p>' : '') +
        '<p class="small">' + e(cfg.step1) + '</p>' + lines(p, stage === 'done');
      if (stage === 'line') h += '<p class="actions"><button type="button" class="btn btn-primary" data-act="g-line-' + cfg.k + '" data-g="' + cfg.k + '">Check this line</button></p>';
      if (stage === 'fix' || (stage === 'done' && done.line === p[cfg.line])) h += (stage === 'fix' ? '<p class="g-yes" role="status"><strong>That is the line.</strong> ' + e(cfg.step2) + '</p>' : '') + optsHtml(p, stage === 'done') + (stage === 'fix' ? '<p class="actions"><button type="button" class="btn btn-primary" data-act="g-fix-' + cfg.k + '" data-g="' + cfg.k + '">Check my answer</button></p>' : '');
      if (stage === 'done') {
        var path = '#/' + cfg.route + '/' + p.id;
        h += '<div class="drill-res ' + (done.ok ? 'ok' : 'no') + '" role="status"><p><strong>' + (done.ok ? 'Solved.' : (done.line === p[cfg.line] ? 'Right line, wrong answer.' : 'Not that line.')) + '</strong> ' + e(p.why) + '</p>' + (cfg.fixLine ? '<p class="small">' + e(cfg.fixLine) + ' <code>' + e(p.opts[p.ans]).replace(/\n/g, ' ') + '</code></p>' : '<p class="small">' + e(p.fix) + '</p>') + '</div>' +
          '<p class="actions"><button type="button" class="btn btn-primary" data-act="g-more-' + cfg.k + '" data-g="' + cfg.k + '">Try another</button>' + shareBtn(path, cfg.shareText(p, done.ok)) + (isDaily() ? '' : '<button type="button" class="btn btn-quiet" data-act="g-today-' + cfg.k + '" data-g="' + cfg.k + '">Back to today</button>') + '</p>';
      }
      return h;
    }
    function paint() { var b = $('#g-body'); if (b) b.innerHTML = body(); var s = $('#g-stats'); if (s) s.innerHTML = stats(); }
    A.addRoute(new RegExp('^\\/' + cfg.route + '(?:\\/(' + cfg.idPrefix + '\\d+))?(?:\\?.*)?$'), function (id) {
      st = { id: id || null, stage: 'line', pick: -1, opt: -1, done: null };
      if (id && !cur()) { none(cfg.title); return; }
      view.title = cfg.title + ' | MARGA'; view.nav = cfg.route;
      var b = bag(cfg.k), n = dayNum(todayKey()), dots = '';
      for (var i = 13; i >= 0; i--) { var k = keyOf(n - i), r = b[k]; dots += '<li class="dd ' + (r ? (r.ok ? 'ok' : 'no') : '') + '" title="' + k + (r ? (r.ok ? ': solved' : ': missed') : ': not played') + '"><span class="sr">' + k + '</span></li>'; }
      view.html = head(cfg.title, cfg.lede, '<dl class="today dc-stats" id="g-stats">' + stats() + '</dl>') + '<div class="wrap narrow">' + (id ? '<p class="g-note small">A friend sent you this one. Solve it, then send one back.</p>' : '') + '<article class="drill" id="g-body">' + body() + '</article><h2 class="sub-h">Last 14 days</h2><ul class="dd-row" aria-label="Last 14 days">' + dots + '</ul></div>';
      view.after = null;
    });
    function mine(el) { return el.getAttribute('data-g') === cfg.k; }
    A.onAct('g-pick-' + cfg.k, function (el) { if (!mine(el)) return; st.pick = +el.getAttribute('data-i'); $$('#g-body .pz-line').forEach(function (b) { var on = +b.getAttribute('data-i') === st.pick; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', String(on)); }); });
    A.onAct('g-opt-' + cfg.k, function (el) { if (!mine(el)) return; st.opt = +el.value; });
    A.onAct('g-line-' + cfg.k, function (el) {
      if (!mine(el)) return; if (st.pick < 0) { A.toast('Pick a line first.'); return; }
      var p = cur();
      if (st.pick === p[cfg.line]) { st.stage = 'fix'; paint(); var o = $('#g-body .g-opts input'); if (o) o.focus(); return; }
      finish(p, { ok: false, line: st.pick });
    });
    A.onAct('g-fix-' + cfg.k, function (el) {
      if (!mine(el)) return; if (st.opt < 0) { A.toast('Choose an answer first.'); return; }
      var p = cur(); finish(p, { ok: st.opt === p.ans, line: p[cfg.line], opt: st.opt });
    });
    function finish(p, r) { st.done = r; st.stage = 'done'; if (isDaily()) bag(cfg.k)[todayKey()] = r; active(); paint(); if (r.ok) A.toast(cfg.win); }
    A.onAct('g-more-' + cfg.k, function (el) { if (!mine(el)) return; var c = cur(), i = DATA.indexOf(c); st = { id: DATA[(i + 1 + Math.floor(Math.random() * (DATA.length - 1))) % DATA.length].id, stage: 'line', pick: -1, opt: -1, done: null }; paint(); });
    A.onAct('g-today-' + cfg.k, function (el) { if (!mine(el)) return; st = { id: null, stage: 'line', pick: -1, opt: -1, done: null }; paint(); });
  }
  game({ k: 'fx', route: 'fixit', idPrefix: 'f', title: 'Fix the config', data: FX, line: 'bug', lede: 'One short config a day with one mistake. Find the line, then choose the fix. Dockerfiles, Kubernetes, Terraform, nginx, systemd and more.', codeLabel: function (p) { return 'Config, ' + p.lang; }, step1: 'Pick the line that is wrong, then check it.', step2: 'Now choose the correct replacement.', optLegend: 'Which fix is right?', fixLine: 'Correct replacement:', win: 'Config fixed.', shareText: function (p, ok) { return (ok ? 'I fixed' : 'Can you fix') + ' this broken config: ' + p.title; } });
  game({ k: 'lg', route: 'logs', idPrefix: 'l', title: 'Read the logs', data: LG, line: 'sus', lede: 'A few lines of real-looking output. Tap the line that matters, then say what is wrong. The skill that finds causes fastest.', codeLabel: function (p) { return 'Output from ' + p.src; }, src: function (p) { return 'From: ' + p.src; }, step1: 'Tap the line that points at the cause, then check it.', step2: 'Now say what is going on.', optLegend: 'What is the cause?', fixLine: 'What to do:', win: 'Cause found.', shareText: function (p, ok) { return (ok ? 'I read the logs for' : 'Can you read the logs for') + ': ' + p.title; } });
  FX.forEach(function (p) { if (!p.fix) p.fix = 'Use: ' + p.opts[p.ans]; }); LG.forEach(function (p) { if (!p.fixLine) p.fixLine = p.fix; });

  /* ------------------------------------------------ command of the day */
  var cmSt = { id: null, shown: false, ok: null };
  function cmCur() { return cmSt.id ? CM.filter(function (x) { return x.id === cmSt.id; })[0] : CM[dayNum(todayKey()) % CM.length]; }
  function norm(s) { return String(s || '').replace(/^\s*\$\s*/, '').replace(/\s+/g, ' ').trim(); }
  function cmBody() {
    var c = cmCur(), b = bag('cm'), key = todayKey(), saved = cmSt.id ? null : b[key], ok = cmSt.ok !== null ? cmSt.ok : (saved && saved.ok);
    return '<h2 class="sub-h">' + (cmSt.id ? 'Practice' : 'Today, ' + e(key)) + ': <code>' + e(c.cmd) + '</code></h2><p>' + e(c.what) + '</p>' +
      '<h3>Three real uses</h3><ul class="cm-uses">' + c.uses.map(function (u) { return '<li><code>' + e(u.c) + '</code><span>' + e(u.n) + '</span></li>'; }).join('') + '</ul>' +
      '<h3>Try it</h3><p>' + e(c.task) + '</p><form class="cm-try" data-act-form="cm"><label class="sr" for="cm-in">Your command</label><input id="cm-in" class="cm-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the command" value="">' +
      '<button type="button" class="btn btn-primary" data-act="cm-check">Check</button><button type="button" class="btn btn-quiet" data-act="cm-show">Show the answer</button></form>' +
      '<div id="cm-res" role="status" aria-live="polite">' + (ok ? '<p class="g-yes"><strong>Correct.</strong> <code>' + e(c.ex) + '</code></p>' : (cmSt.shown ? '<p class="small">One answer: <code>' + e(c.ex) + '</code>. Other forms work too.</p>' : '')) + '</div>' +
      '<p class="actions"><button type="button" class="btn btn-primary" data-act="cm-more">Another command</button>' + shareBtn('#/cmd/' + c.id, 'Can you type this? ' + c.task) + (cmSt.id ? '<button type="button" class="btn btn-quiet" data-act="cm-today">Back to today</button>' : '') + '</p>';
  }
  function cmPaint() { var b = $('#cm-body'); if (b) b.innerHTML = cmBody(); var s = $('#cm-stats'); if (s) s.innerHTML = cmStats(); }
  function cmStats() { var b = bag('cm'), n = 0; Object.keys(b).forEach(function (k) { if (b[k].ok) n++; }); return '<div><dt>Typed right</dt><dd>' + n + '</dd></div><div><dt>Commands</dt><dd>' + CM.length + '</dd></div>'; }
  A.addRoute(/^\/cmd(?:\/(c\d+))?(?:\?.*)?$/, function (id) {
    cmSt = { id: id || null, shown: false, ok: null };
    if (id && !cmCur()) { none('Command of the day'); return; }
    view.title = 'Command of the day | MARGA'; view.nav = 'cmd';
    view.html = head('Command of the day', 'One command a day: what it does, three real uses, and a box to type it. Quick enough for a coffee break.', '<dl class="today dc-stats" id="cm-stats">' + cmStats() + '</dl>') +
      '<div class="wrap narrow">' + (id ? '<p class="g-note small">A friend sent you this one.</p>' : '') + '<article class="drill" id="cm-body">' + cmBody() + '</article>' +
      '<details class="cm-all"><summary>All ' + CM.length + ' commands</summary><ul class="sheet-list">' + CM.map(function (c) { return '<li><a href="#/cmd/' + c.id + '"><strong>' + e(c.cmd) + '</strong><span>' + e(c.what) + '</span></a></li>'; }).join('') + '</ul></details></div>';
    view.after = null;
  });
  function cmCheck() {
    var c = cmCur(), v = norm(($('#cm-in') || {}).value); if (!v) { A.toast('Type a command first.'); return; }
    var ok = false; try { ok = new RegExp(c.rx).test(v); } catch (x) { ok = v === c.ex; }
    var res = $('#cm-res');
    if (ok) { cmSt.ok = true; if (!cmSt.id) bag('cm')[todayKey()] = { ok: true }; active(); cmPaint(); A.toast('Correct.'); }
    else if (res) res.innerHTML = '<p class="g-no">Not quite. Check the flags, or press Show the answer.</p>';
  }
  A.onAct('cm-check', cmCheck);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target && ev.target.id === 'cm-in') { ev.preventDefault(); cmCheck(); } });
  A.onAct('cm-show', function () { cmSt.shown = true; var c = cmCur(), res = $('#cm-res'); if (res) res.innerHTML = '<p class="small">One answer: <code>' + e(c.ex) + '</code>. Other forms work too.</p>'; });
  A.onAct('cm-more', function () { var c = cmCur(), i = CM.indexOf(c); cmSt = { id: CM[(i + 1 + Math.floor(Math.random() * (CM.length - 1))) % CM.length].id, shown: false, ok: null }; cmPaint(); });
  A.onAct('cm-today', function () { cmSt = { id: null, shown: false, ok: null }; cmPaint(); });

  /* ------------------------------------------------ incident of the week */
  function weekInfo() { var n = dayNum(todayKey()), mon = n - ((n + 3) % 7), idx = Math.floor(mon / 7) % WK.length; return { key: keyOf(mon), idx: idx, p: WK[idx], next: keyOf(mon + 7) }; }
  var wkSt = { i: 0, pick: -1, picks: [] };
  function wkBody() {
    var w = weekInfo(), p = w.p, saved = bag('wi')[w.key];
    var h = '<h2 class="sub-h">Week of ' + e(w.key) + ': ' + e(p.title) + '</h2><p>' + e(p.hook) + '</p>';
    if (saved) {
      h += '<ol class="wk-qs">' + p.qs.map(function (q, i) { var pk = saved.a[i]; return '<li><p><strong>' + e(q.q) + '</strong></p><ul class="wk-o">' + q.opts.map(function (o, j) { return '<li class="' + (j === q.a ? 'right' : (j === pk ? 'wrong' : '')) + '">' + e(o) + '</li>'; }).join('') + '</ul><p class="small">' + e(q.why) + '</p></li>'; }).join('') + '</ol>' +
        '<div class="drill-res ' + (saved.n === p.qs.length ? 'ok' : 'no') + '" role="status"><p><strong>You got ' + saved.n + ' of ' + p.qs.length + '.</strong> ' + e(p.take) + '</p><p class="small">This week: ' + e(p.act) + '</p></div>' +
        '<p class="actions"><a class="btn btn-primary" href="#/cases/' + e(p.case) + '">Read the full case study</a>' + shareBtn('#/weekly', 'This week on MARGA: ' + p.title + '. I got ' + saved.n + ' of ' + p.qs.length + '.') + '</p><p class="small">A new incident arrives on ' + e(w.next) + '.</p>';
      return h;
    }
    var q = p.qs[wkSt.i];
    h += '<p class="small">Question ' + (wkSt.i + 1) + ' of ' + p.qs.length + '</p><fieldset class="g-opts"><legend>' + e(q.q) + '</legend>' + q.opts.map(function (o, j) { return '<label class="g-opt"><input type="radio" name="wk-o" value="' + j + '" data-act="wk-pick"' + (wkSt.pick === j ? ' checked' : '') + '><span>' + e(o) + '</span></label>'; }).join('') + '</fieldset>' +
      '<p class="actions"><button type="button" class="btn btn-primary" data-act="wk-next">' + (wkSt.i === p.qs.length - 1 ? 'See my result' : 'Next question') + '</button></p>';
    return h;
  }
  function wkPaint() { var b = $('#wk-body'); if (b) b.innerHTML = wkBody(); }
  A.addRoute(/^\/weekly(?:\?.*)?$/, function () {
    wkSt = { i: 0, pick: -1, picks: [] };
    view.title = 'What broke this week | MARGA'; view.nav = 'weekly';
    var done = Object.keys(bag('wi')).length, w = weekInfo();
    view.html = head('What broke this week', 'One real incident each week: what happened, three questions, and the one thing to check on your own systems. About five minutes.', '<dl class="today dc-stats"><div><dt>Weeks done</dt><dd>' + done + '</dd></div><div><dt>Next incident</dt><dd>' + e(w.next) + '</dd></div></dl>') +
      '<div class="wrap narrow"><article class="drill" id="wk-body">' + wkBody() + '</article><h2 class="sub-h">Earlier incidents</h2><ul class="sheet-list">' + WK.map(function (x) { return '<li><a href="#/cases/' + e(x.case) + '"><strong>' + e(x.title) + '</strong><span>' + e(x.hook.slice(0, 150)) + '...</span></a></li>'; }).join('') + '</ul></div>';
    view.after = null;
  });
  A.onAct('wk-pick', function (el) { wkSt.pick = +el.value; });
  A.onAct('wk-next', function () {
    if (wkSt.pick < 0) { A.toast('Choose an answer first.'); return; }
    var w = weekInfo(), p = w.p; wkSt.picks.push(wkSt.pick); wkSt.pick = -1;
    if (wkSt.i < p.qs.length - 1) { wkSt.i++; wkPaint(); var o = $('#wk-body input'); if (o) o.focus(); return; }
    var n = 0; p.qs.forEach(function (q, i) { if (wkSt.picks[i] === q.a) n++; });
    bag('wi')[w.key] = { a: wkSt.picks.slice(), n: n }; active(); wkPaint(); A.toast('Incident reviewed.');
  });

  /* ------------------------------------------------ speed round */
  var sp = { t: null, timer: null };
  function spStop() { if (sp.timer) { clearInterval(sp.timer); sp.timer = null; } }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clean(s) { return String(s || '').replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim(); }
  function deckFor(mid) {
    var m = A.MOD[mid], cards = [];
    (m ? m.lessons : []).forEach(function (id) { var l = A.LES[id]; if (l && l.cards) l.cards.forEach(function (c) { var f = clean(c.f), b = clean(c.b); if (f && b && b.length <= 110 && f.length <= 150) cards.push({ f: f, b: b }); }); });
    return cards;
  }
  function spMenu() {
    var q = qs(), mods = A.MODS.filter(function (m) { return m.lessons && m.lessons.length; }), best = bag('sp'), sel = q.m && A.MOD[q.m] ? q.m : (mods[0] && mods[0].id), beat = +q.beat || 0;
    return (beat ? '<p class="g-note"><strong>A friend scored ' + beat + '.</strong> Pick the same skill and beat it.</p>' : '') +
      '<div class="sp-menu"><label for="sp-mod">Skill</label> <select id="sp-mod">' + mods.map(function (m) { return '<option value="' + e(m.id) + '"' + (m.id === sel ? ' selected' : '') + '>' + e(m.title) + (best[m.id] ? ' (best ' + best[m.id] + ')' : '') + '</option>'; }).join('') + '</select> <button type="button" class="btn btn-primary" data-act="sp-start">Start 60 seconds</button></div>' +
      '<p class="small">Flashcards from the skill you pick. Choose the right answer as fast as you can. Your best score per skill stays in this browser.</p>';
  }
  function spQ() {
    var t = sp.t; if (t.i >= t.deck.length) { spEnd(); return; }
    var c = t.deck[t.i], wrong = shuffle(t.deck.filter(function (x, j) { return j !== t.i && x.b !== c.b; })).slice(0, 3), opts = shuffle(wrong.concat([c]));
    t.cur = { c: c, opts: opts };
    var host = $('#sp-card'); if (!host) return;
    host.innerHTML = '<p class="sp-q">' + e(c.f) + '</p><div class="sp-opts">' + opts.map(function (o, i) { return '<button type="button" class="btn btn-quiet sp-o" data-act="sp-ans" data-i="' + i + '">' + e(o.b) + '</button>'; }).join('') + '</div>';
  }
  function spHud() { var h = $('#sp-hud'); if (h && sp.t) h.innerHTML = '<span>Time <b id="sp-time">' + sp.t.left + '</b></span><span>Score <b>' + sp.t.score + '</b></span><span>Streak <b>' + sp.t.streak + '</b></span>'; }
  function spEnd() {
    spStop(); var t = sp.t; if (!t) return; var b = bag('sp'), isBest = b[t.mid] === undefined || t.score > b[t.mid]; if (isBest) b[t.mid] = t.score; active();
    var host = $('#sp-play'); if (!host) return;
    var title = A.MOD[t.mid] ? A.MOD[t.mid].title : t.mid;
    host.innerHTML = '<div class="drill-res ok" role="status"><p><strong>Time. You scored ' + t.score + '.</strong> ' + (isBest ? 'New best for this skill.' : 'Best so far: ' + b[t.mid] + '.') + ' ' + t.score + ' right, ' + t.miss + ' missed.</p></div><p class="actions"><button type="button" class="btn btn-primary" data-act="sp-again">Play again</button>' + shareBtn('#/speed?m=' + t.mid + '&beat=' + t.score, 'I scored ' + t.score + ' in 60 seconds on ' + title + '. Beat me.') + '</p>';
  }
  A.addRoute(/^\/speed(?:\?.*)?$/, function () {
    spStop(); sp.t = null; view.title = 'Speed round | MARGA'; view.nav = 'speed';
    view.html = head('Speed round', 'Sixty seconds of flashcards. Pick a skill, answer as many as you can, and beat your own best.') + '<div class="wrap narrow"><article class="drill" id="sp-play">' + spMenu() + '</article></div>';
    view.cleanup = spStop; view.after = null;
  });
  A.onAct('sp-start', function () {
    var sel = $('#sp-mod'); if (!sel) return; var mid = sel.value, host = $('#sp-play');
    host.innerHTML = '<p role="status">Loading the cards.</p>';
    A.loadModule(mid).then(function () {
      var deck = shuffle(deckFor(mid));
      if (deck.length < 8) { host.innerHTML = '<p>This skill has too few short cards for a speed round. <a href="#/speed">Pick another</a>.</p>'; return; }
      sp.t = { mid: mid, deck: deck, i: 0, score: 0, miss: 0, streak: 0, left: 60, cur: null, lock: false };
      host.innerHTML = '<div id="sp-hud" class="sp-hud" aria-live="off"></div><div id="sp-card" class="sp-card"></div>';
      spHud(); spQ(); spStop();
      sp.timer = setInterval(function () { if (!sp.t) return spStop(); sp.t.left--; var tm = $('#sp-time'); if (tm) tm.textContent = String(sp.t.left); if (sp.t.left <= 0) spEnd(); }, 1000);
    }, function () { host.innerHTML = '<p>Those cards could not load. Check your connection and <a href="#/speed">try again</a>.</p>'; });
  });
  A.onAct('sp-ans', function (el) {
    var t = sp.t; if (!t || t.lock || !t.cur) return; var o = t.cur.opts[+el.getAttribute('data-i')], ok = o.b === t.cur.c.b;
    t.lock = true; el.classList.add(ok ? 'right' : 'wrong'); if (ok) { t.score++; t.streak++; } else { t.miss++; t.streak = 0; $$('.sp-o').forEach(function (b, i) { if (t.cur.opts[i].b === t.cur.c.b) b.classList.add('right'); }); }
    spHud(); t.i++; setTimeout(function () { if (sp.t === t && t.left > 0) { t.lock = false; spQ(); } }, ok ? 250 : 900);
  });
  A.onAct('sp-again', function () { var m = sp.t ? sp.t.mid : ''; spStop(); sp.t = null; var h = $('#sp-play'); if (h) { h.innerHTML = spMenu(); var s = $('#sp-mod'); if (s && m) s.value = m; } });

  /* ------------------------------------------------ runbooks */
  var rbArea = 'All', rbQ = '';
  function rbAreas() { var a = []; RB.forEach(function (r) { if (a.indexOf(r.area) < 0) a.push(r.area); }); return ['All'].concat(a); }
  function rbList() {
    var q = rbQ.toLowerCase(), l = RB.filter(function (r) { return (rbArea === 'All' || r.area === rbArea) && (!q || (r.title + ' ' + r.symptom + ' ' + r.checks.map(function (c) { return c.c; }).join(' ')).toLowerCase().indexOf(q) >= 0); });
    return l.length ? '<ul class="sheet-list" id="rb-list">' + l.map(function (r) { return '<li><a href="#/runbooks/' + e(r.id) + '"><strong>' + e(r.title) + '</strong><span>' + e(r.area) + ': ' + e(r.symptom) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="empty" id="rb-list">No runbook matches. Try a shorter word.</p>';
  }
  A.addRoute(/^\/runbooks$/, function () {
    rbArea = 'All'; rbQ = ''; view.title = 'Runbook library | MARGA'; view.nav = 'runbooks';
    view.html = head('Runbook library', RB.length + ' step-by-step runbooks for the incidents you will meet: what you see, what to check, how to fix it and how to stop it coming back.') +
      '<div class="wrap"><div class="rb-bar"><div class="rb-chips" role="group" aria-label="Area">' + rbAreas().map(function (a) { return '<button type="button" class="chip-btn' + (a === 'All' ? ' on' : '') + '" data-act="rb-area" data-a="' + e(a) + '" aria-pressed="' + (a === 'All') + '">' + e(a) + '</button>'; }).join('') + '</div><label class="sr" for="rb-q">Search runbooks</label><input id="rb-q" type="search" placeholder="Search, for example disk or DNS" autocomplete="off"></div><div id="rb-wrap">' + rbList() + '</div><p class="small">Static copies for search engines are at <a href="runbooks/">runbooks/</a>.</p></div>';
    view.after = function () { var i = $('#rb-q'); if (i) i.addEventListener('input', function () { rbQ = i.value; $('#rb-wrap').innerHTML = rbList(); }); };
  });
  A.onAct('rb-area', function (el) { rbArea = el.getAttribute('data-a'); $$('.chip-btn').forEach(function (b) { var on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); $('#rb-wrap').innerHTML = rbList(); });
  A.addRoute(/^\/runbooks\/([\w-]+)$/, function (id) {
    var r = RB.filter(function (x) { return x.id === id; })[0]; if (!r) { none('Runbook'); return; }
    view.title = r.title + ': runbook | MARGA'; view.nav = 'runbooks';
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/runbooks">Runbooks</a></nav><h1>' + e(r.title) + '</h1><p class="lede">' + e(r.symptom) + '</p><p class="small">Area: ' + e(r.area) + '</p></section><div class="wrap narrow rb-doc">' +
      '<h2>Check these first</h2><ul class="cm-uses">' + r.checks.map(function (c) { return '<li><code>' + e(c.c) + '</code><span>' + e(c.n) + '</span></li>'; }).join('') + '</ul>' +
      '<h2>Fix it</h2><ol>' + r.fix.map(function (f) { return '<li>' + e(f) + '</li>'; }).join('') + '</ol><h2>Stop it coming back</h2><ul>' + r.prevent.map(function (f) { return '<li>' + e(f) + '</li>'; }).join('') + '</ul>' +
      '<p class="actions"><a class="btn btn-primary" href="' + e(r.lab) + '">Practise this kind of fault</a><a class="btn btn-quiet" href="#/runbooks">All runbooks</a></p></div>';
    view.after = null;
  });

  /* ------------------------------------------------ versus */
  function lessonLinks(ids) {
    return '<ul class="sheet-list">' + ids.map(function (id) { var l = A.LES[id]; return l ? '<li><a href="' + A.hrefLesson(id) + '"><strong>' + e(l.title) + '</strong><span>' + e((l.summary || '').slice(0, 150)) + '</span></a></li>' : ''; }).join('') + '</ul>';
  }
  A.addRoute(/^\/versus$/, function () {
    view.title = 'Tool comparisons | MARGA'; view.nav = 'versus';
    view.html = head('Tool comparisons', 'Plain side-by-side comparisons of tools people often have to choose between, with when to pick each. Each page says when it was last checked.') + '<div class="wrap"><ul class="sheet-list">' + VS.map(function (v) { return '<li><a href="#/versus/' + e(v.id) + '"><strong>' + e(v.a) + ' or ' + e(v.b) + '</strong><span>' + e(v.summary.slice(0, 170)) + '</span></a></li>'; }).join('') + '</ul></div>';
    view.after = null;
  });
  A.addRoute(/^\/versus\/([\w-]+)$/, function (id) {
    var v = VS.filter(function (x) { return x.id === id; })[0]; if (!v) { none('Comparison'); return; }
    view.title = v.a + ' or ' + v.b + ' | MARGA'; view.nav = 'versus';
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/versus">Comparisons</a></nav><h1>' + e(v.a) + ' or ' + e(v.b) + '</h1><p class="lede">' + e(v.summary) + '</p><p class="small">Last checked December 2026. Tools change, so confirm details in each project\'s own documentation.</p></section><div class="wrap">' +
      '<div class="vs-scroll" tabindex="0" role="region" aria-label="Comparison table, scrolls sideways on small screens"><table class="vs-table"><caption class="sr">' + e(v.a) + ' compared with ' + e(v.b) + '</caption><thead><tr><th scope="col">Topic</th><th scope="col">' + e(v.a) + '</th><th scope="col">' + e(v.b) + '</th></tr></thead><tbody>' + v.rows.map(function (r) { return '<tr><th scope="row">' + e(r[0]) + '</th><td>' + e(r[1]) + '</td><td>' + e(r[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="two vs-pick"><div><h2>Pick ' + e(v.a) + ' if</h2><ul>' + v.pickA.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div><div><h2>Pick ' + e(v.b) + ' if</h2><ul>' + v.pickB.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div></div>' +
      (v.note ? '<p class="small"><strong>Note.</strong> ' + e(v.note) + '</p>' : '') + '<h2>Learn it properly</h2>' + lessonLinks(v.lessons) + '<p class="actions"><a class="btn btn-quiet" href="#/versus">All comparisons</a></p></div>';
    view.after = null;
  });

  /* ------------------------------------------------ tracks */
  function trkStats(t) { var d = 0; t.stages.forEach(function (s) { var m = A.MOD[s.m]; if (m && A.modDone(m)) d++; }); return { done: d, total: t.stages.length }; }
  A.addRoute(/^\/learning-tracks$/, function () {
    view.title = 'Learning tracks | MARGA'; view.nav = 'ltracks';
    view.html = head('Learning tracks', 'Three guided routes through the skills, each with a week-by-week plan, something to build at every stage and a capstone.') + '<div class="wrap"><div class="rows">' + TR.map(function (t) { var s = trkStats(t), pc = Math.round(s.done / s.total * 100); return '<article class="row"><div class="row-main"><h3><a href="#/tracks/' + e(t.id) + '">' + e(t.title) + '</a></h3><p>' + e(t.blurb) + '</p></div><div class="row-stat"><b>' + s.done + ' of ' + s.total + '</b><span>skills complete</span><div class="bar" role="img" aria-label="' + pc + ' percent done"><i style="width:' + pc + '%"></i></div></div><p class="actions"><a class="btn btn-primary" href="#/tracks/' + e(t.id) + '">' + (s.done ? 'Continue' : 'Start the track') + '</a></p></article>'; }).join('') + '</div></div>';
    view.after = null;
  });
  A.addRoute(/^\/learning-tracks\/([\w-]+)$/, function (id) {
    var t = TR.filter(function (x) { return x.id === id; })[0]; if (!t) { none('Track'); return; }
    view.title = t.title + ' | MARGA'; view.nav = 'ltracks'; var s = trkStats(t), nextDone = false;
    view.html = '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/learning-tracks">Tracks</a></nav><h1>' + e(t.title) + '</h1><p class="lede">' + e(t.blurb) + '</p><p class="small">' + e(t.who) + ' ' + s.done + ' of ' + s.total + ' skills complete.</p></section><div class="wrap narrow"><ol class="trk-list">' +
      t.stages.map(function (st, i) {
        var m = A.MOD[st.m], done = m && A.modDone(m), nx = !done && !nextDone; if (nx) nextDone = true;
        return '<li class="trk-st' + (done ? ' done' : '') + (nx ? ' next' : '') + '"><div class="trk-w">' + e(st.w) + '</div><div class="trk-b"><h3>' + (m ? '<a href="#/module/' + e(st.m) + '">' + e(m.title) + '</a>' : e(st.m)) + (done ? ' <span class="trk-tag">Complete</span>' : (nx ? ' <span class="trk-tag now">Next</span>' : '')) + '</h3><p>' + e(st.focus) + '</p><p class="small"><strong>Prove it:</strong> ' + e(st.prove) + '</p></div></li>';
      }).join('') + '</ol><h2>Capstone</h2><p>' + e(t.capstone.t) + '</p><p class="actions"><a class="btn btn-primary" href="' + A.hrefLesson(t.capstone.l) + '">Open the capstone lesson</a><a class="btn btn-quiet" href="#/learning-tracks">All tracks</a></p></div>';
    view.after = null;
  });

  /* ------------------------------------------------ tool steps inside lessons */
  var T = {
    kube: [['https://kubedrill.eknathalabs.com', 'KubeDrill', 'Practise kubectl and cluster faults in a free offline lab.'], ['#/playground/yaml', 'YAML playground', 'Check manifests for errors and risky settings.']],
    yaml: [['#/playground/yaml', 'YAML playground', 'Check manifests for errors and risky settings.']],
    net: [['#/subnet', 'Subnet and CIDR playground', 'Split a network and check your own answers.']],
    tf: [['#/playground/hcl', 'Terraform playground', '50 exercises checked in your browser.']],
    py: [['#/playground/python', 'Python playground', 'Run Python with built-in tests.']],
    go: [['#/playground/go', 'Go playground', 'Run Go exercises.']],
    sql: [['#/playground/sql', 'SQL for SREs', 'Practise queries on a real SQL engine.']],
    linux: [['#/linux', 'Real Linux labs', 'Break and fix a real machine in your browser.'], ['#/terminal-labs/linux', 'Terminal labs: Linux', 'Type real commands and see the output.']],
    docker: [['#/terminal-labs/docker', 'Terminal labs: Docker', 'Type real Docker commands.']],
    chaos: [['https://chaoslab.eknathalabs.com', 'ChaosLab', 'Plan and run chaos experiments safely.']],
    arch: [['https://arch.eknathalabs.com', 'ArchLab', 'Draw the architecture you just read about.']]
  };
  var MAP = { kubernetes: ['kube'], 'k8s-ops': ['kube'], 'k8s-exam': ['kube'], 'k8s-resources': ['kube'], 'k8s-control-plane': ['kube'], 'k8s-lifecycle': ['kube'], 'k8s-security': ['kube'], 'k8s-network': ['net', 'kube'], 'ai-serving-k8s': ['kube'], helm: ['yaml', 'kube'], argocd: ['yaml'], terraform: ['tf'], 'iac-beyond': ['tf'], networking: ['net'], proxies: ['net'], 'service-mesh': ['kube'], python: ['py'], 'python-ops': ['py'], go: ['go'], databases: ['sql'], 'db-ops': ['sql'], 'sql-ops': ['sql'], linux: ['linux'], 'linux-internals': ['linux'], bash: ['linux'], docker: ['docker'], sre: ['chaos'], 'reliability-practice': ['chaos'], 'system-design': ['arch'], 'infra-design': ['arch'], 'multi-cloud': ['arch'], cicd: ['yaml'], 'troubleshooting-scenarios': ['linux', 'kube'] };
  function toolStep(mid) {
    var seen = {}, items = []; (MAP[mid] || []).forEach(function (k) { (T[k] || []).forEach(function (t) { if (!seen[t[0]]) { seen[t[0]] = 1; items.push(t); } }); });
    if (!items.length) return '';
    return '<section class="band tool-step" aria-labelledby="ts-h"><div class="wrap narrow"><h2 id="ts-h">Try it with a tool</h2><ul class="ts-list">' + items.map(function (t) { var ext = /^https?:/.test(t[0]); return '<li><a href="' + e(t[0]) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><strong>' + e(t[1]) + (ext ? ' <span class="sr">(opens in a new tab)</span>' : '') + '</strong><span>' + e(t[2]) + '</span></a></li>'; }).join('') + '</ul></div></section>';
  }
  A.afterRoute(function (h) {
    var m = /^\/lesson\/([\w-]+)\//.exec(h); if (!m) return;
    var main = $('#main'); if (!main || $('.tool-step', main)) return;
    var html = toolStep(m[1]); if (!html) return;
    var cards = $('#cards', main), host = cards ? cards.closest('section') || cards : null, tmp = document.createElement('div'); tmp.innerHTML = html;
    if (host && host.parentNode) host.parentNode.insertBefore(tmp.firstChild, host); else main.appendChild(tmp.firstChild);
  });

  A.extraIndex.push(['What broke this week', 'One real incident each week, with three questions', '#/weekly', 'weekly incident outage postmortem week'],
    ['Fix the config', 'Daily broken config: find the line and the fix', '#/fixit', 'fix config dockerfile yaml terraform nginx systemd daily'],
    ['Read the logs', 'Find the line that explains the failure', '#/logs', 'logs read debug daily puzzle'],
    ['Command of the day', 'One command, three uses, a box to try it', '#/cmd', 'command day linux kubectl terminal'],
    ['Speed round', 'Sixty seconds of flashcards', '#/speed', 'speed round flashcards timed score'],
    ['Runbook library', 'Step-by-step runbooks for common incidents', '#/runbooks', 'runbook incident disk dns oom pending crashloop'],
    ['Tool comparisons', 'Argo CD or Flux, Terraform or OpenTofu and more', '#/versus', 'compare versus argo flux terraform opentofu cilium calico helm kustomize docker podman gateway ingress'],
    ['Learning tracks', 'Platform engineering and AI serving tracks', '#/learning-tracks', 'track platform engineering ai serving gpu roadmap plan']);
  RB.forEach(function (r) { A.extraIndex.push([r.title, 'Runbook: ' + r.symptom, '#/runbooks/' + r.id, 'runbook ' + r.area + ' ' + r.title]); });
  VS.forEach(function (v) { A.extraIndex.push([v.a + ' or ' + v.b, 'Side-by-side comparison', '#/versus/' + v.id, 'compare versus ' + v.a + ' ' + v.b]); });
};
