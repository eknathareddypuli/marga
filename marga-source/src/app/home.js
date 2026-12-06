/* MARGA home kit: the Today card, the lantern path, the guide as a live host, the hero scene status,
   a calm offline note and the "module complete" scene. Nothing here needs a network; everything is text first. */
window.MargaHome = function (A) {
'use strict';
var $ = A.$, $$ = A.$$, e = A.e, plural = A.plural;
var kit = A.homeKit = {};
function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || /^(off|reduce)$/.test(document.documentElement.getAttribute('data-a-motion') || ''); } catch (x) { return false; } }
function muted() { try { return localStorage.getItem('ea.host') === 'off'; } catch (x) { return false; } }
function guru(m, cls) { return A.guru ? A.guru.html(m, cls || 'guru-mini') : ''; }

/* ---------- the guide as a live host: one short line, chosen from the time of day and your progress ---------- */
function reviewCount() {
  var S = A.state(), n = 0, now = Date.now();
  var cards = S.cards || {}; Object.keys(cards).forEach(function (k) { if (cards[k] && cards[k].due && cards[k].due <= now) n++; });
  var weak = (window.MargaFeatures && MargaFeatures.weakCount) ? MargaFeatures.weakCount() : 0;
  return Math.min(5, n + weak);
}
kit.hostLine = function (ctx) {
  var h = new Date().getHours(), part = h < 5 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 22 ? 'evening' : 'night';
  if (!navigator.onLine) return 'You are offline. Everything still works and your progress is saved on this device.';
  if (!ctx.started) return 'Welcome. Pick a role, then open one lab. I will light the first step.';
  if (ctx.review >= 3) return plural(ctx.review, 'card') + ' ready for review. Two minutes now saves an hour later.';
  if (ctx.streak >= 3) return 'Day ' + ctx.streak + ' of your streak. Keep the lantern lit.';
  if (ctx.next) return (part === 'night' ? 'A late one? ' : 'Good ' + part + '. ') + 'About ' + ctx.next.minutes + ' minutes is enough for "' + ctx.next.title + '".';
  return 'You finished this path. Pick another role and light a new trail.';
};
A.onAct('host-mute', function () {
  try { localStorage.setItem('ea.host', muted() ? 'on' : 'off'); } catch (x) { /* ignore */ }
  A.route();
});
function hostBlock(ctx) {
  var m = muted();
  return '<div class="td-host">' + guru('idle') + '<p class="td-line">' + (m ? 'Tips are muted.' : e(kit.hostLine(ctx))) + '</p><button type="button" class="btn btn-quiet" data-act="host-mute" aria-pressed="' + m + '">' + (m ? 'Unmute tips' : 'Mute tips') + '</button></div>';
}

/* ---------- Today card: what fits in one sitting, with honest minutes ---------- */
kit.today = function (p, next, pp, st, started) {
  var LES = A.LES, nl = next ? LES[next] : null, rv = started ? reviewCount() : 0;
  var rows = '', total = 0;
  if (nl) { total += nl.minutes; rows += '<li><span class="tr-k">Lesson</span><a href="' + A.hrefLesson(next) + '">' + e(nl.title) + '</a><em>' + nl.minutes + ' min</em></li>'; }
  if (rv) { var rm = Math.max(1, Math.ceil(rv * 0.5)); total += rm; rows += '<li><span class="tr-k">Review</span><a href="#/weak">' + plural(rv, 'card') + ' to revisit</a><em>' + rm + ' min</em></li>'; }
  total += 1; rows += '<li><span class="tr-k">Daily question</span><a href="#/daily">One question, keeps your streak</a><em>1 min</em></li>';
  var dots = '', i, d, set = {}; A.state().days.forEach(function (k) { set[k] = 1; });
  for (i = 7; i >= 0; i--) { d = new Date(); d.setDate(d.getDate() - i); dots += '<span class="cs-dot' + (set[A.dayKey(d)] ? ' on' : '') + (i === 0 ? ' today' : '') + '"></span>'; }
  var ctx = { started: started, review: rv, streak: st.cur, next: nl };
  return '<section class="cs" aria-label="Today"><div class="wrap cs-in">' +
    '<div class="cs-card today-card"><span class="cs-k">' + (started ? 'Today' : 'Start here') + '</span><b>About ' + total + ' minutes ' + (started ? 'today' : 'to begin') + '</b>' +
    '<ul class="td-rows">' + rows + '</ul>' +
    (nl ? '' : '<span class="cs-s">You passed every lesson in ' + e(p.title) + '. <a href="#/path/' + p.id + '">Review the path</a></span>') +
    hostBlock(ctx) + '</div>' +
    '<div class="cs-card"><span class="cs-k">Your streak</span><b>' + plural(st.cur, 'day') + ' in a row</b><div class="cs-dots" aria-hidden="true">' + dots + '</div><span class="cs-s">Saved on this device only.</span></div>' +
    '</div></section>';
};

/* ---------- the lantern path: one lantern per skill on your role path ---------- */
var LANT = '<svg class="lp-l" viewBox="0 0 24 32" aria-hidden="true" focusable="false"><path class="lw" d="M12 1v4M7 5h10l2 6-2 14H7L5 11z"/><circle class="lf" cx="12" cy="16" r="3.6"/></svg>';
kit.lantern = function (p, next) {
  var MOD = A.MOD, cur = '';
  if (next) cur = A.LES[next].module;
  var done = 0, items = p.modules.map(function (id) {
    var m = MOD[id], n = A.modCount(m), tot = m.lessons.length, full = A.modDone(m), lock = !A.modUnlocked(m);
    if (full) done++;
    var cls = full ? 'done' : (n > 0 ? 'run' : (lock ? 'lock' : 'todo')), here = id === cur;
    var word = full ? 'complete' : n > 0 ? 'in progress, ' + n + ' of ' + tot + ' lessons' : lock ? 'locked until its prerequisites are done' : 'not started';
    return '<li class="lp-n ' + cls + (here ? ' here' : '') + '"' + (here ? ' aria-current="step"' : '') + '>' + (here ? '<span class="lp-guide">' + guru('pointing', 'guru-mini') + '</span>' : '') +
      '<a href="#/module/' + id + '" aria-label="' + e(m.title) + ', ' + word + '">' + LANT + '<span class="lp-name">' + e(m.title) + '</span></a></li>';
  }).join('');
  return '<section class="band lp" aria-labelledby="lp-h"><div class="wrap"><div class="lp-head"><h2 id="lp-h">Your path: ' + e(p.title) + '</h2><p class="small">' + done + ' of ' + p.modules.length + ' skills complete. Each lantern is one skill; the guide stands at your next one.</p></div>' +
    '<ol class="lp-track" id="lp-track">' + items + '</ol></div></section>';
};
function centerLantern() {
  var t = $('#lp-track'); if (!t) return; var h = $('.lp-n.here', t); if (!h) return;
  t.scrollLeft = Math.max(0, h.offsetLeft - t.clientWidth / 2 + h.offsetWidth / 2);
}

/* ---------- hero scene: the status flips from "broken" to "fixed" as each demo finishes ---------- */
var HG = { down: 'Read the red line first. What would you check?', up: 'That is the loop: spot it, fix it, learn why.' };
function scene() {
  var demo = $('.hero-demo'); if (!demo) return;
  var term = $('#term', demo); if (!term) return;
  if (!$('.hd-status', demo)) demo.insertAdjacentHTML('afterbegin', '<div class="hd-status down" aria-hidden="true"><i></i><span class="hd-st">Incident open</span><span class="hd-sub">03:12 on call</span></div>');
  var bar = $('.hd-status', demo), line = $('#hg-line'), g = $('.hg-slot .guru');
  if (term._hgArmed) return; term._hgArmed = true;
  function state() {
    var stage = $('#hd-stage'); if (!stage) return;
    var note = $('.term-hint', stage), fixed = !!note && !note.classList.contains('pend');
    var was = bar.classList.contains('up');
    if (fixed === was) return;
    bar.classList.toggle('up', fixed); bar.classList.toggle('down', !fixed);
    $('.hd-st', bar).textContent = fixed ? 'Fixed, and explained' : 'Incident open';
    $('.hd-sub', bar).textContent = fixed ? 'about 4 minutes' : '03:12 on call';
    if (line && !muted()) line.textContent = fixed ? HG.up : HG.down;
    if (g && A.guru) A.guru.mood(g, fixed ? 'celebrating' : 'concerned');
  }
  function link() { var l = $('#hd-link'), b = $('#hg-go'); if (l && b) { b.setAttribute('href', l.getAttribute('href')); b.textContent = l.textContent; } }
  new MutationObserver(function () { state(); link(); }).observe(term, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'href'] });
  state(); link();
  if (g && A.guru) A.guru.mood(g, 'concerned', true);
}

/* ---------- offline note ---------- */
function offNote() {
  var n = $('.off-note');
  if (navigator.onLine) { if (n) n.parentNode.removeChild(n); return; }
  if (n) return;
  var d = document.createElement('div'); d.className = 'off-note'; d.setAttribute('role', 'status');
  d.innerHTML = guru('idle') + '<p><strong>You are offline.</strong> MARGA still works and your progress is saved on this device.</p><button type="button" class="btn btn-quiet" aria-label="Dismiss">Close</button>';
  document.body.appendChild(d);
  d.querySelector('button').addEventListener('click', function () { if (d.parentNode) d.parentNode.removeChild(d); });
}
window.addEventListener('offline', offNote); window.addEventListener('online', offNote);

/* ---------- module complete scene ---------- */
function moduleScene() {
  var m = location.hash.match(/^#\/module\/([^/?#]+)/); if (!m || $('.mc-scene')) return;
  var mod = A.MOD[m[1]]; if (!mod || !A.modDone(mod)) return;
  var main = $('#main h1'); if (!main) return;
  var host = main.parentNode, minutes = mod.minutes;
  var P = A.PATH[A.state().path] || A.LIVE[0], nx = A.nextInPath(P), nm = nx ? A.MOD[A.LES[nx].module] : null;
  var d = document.createElement('div'); d.className = 'mc-scene'; d.setAttribute('role', 'status');
  d.innerHTML = guru('celebrating', 'guru-big') + '<div><h2>Skill complete: ' + e(mod.title) + '</h2><p>' + plural(mod.lessons.length, 'lesson') + ' passed, about ' + minutes + ' minutes of study behind you.' + (nm && nm.id !== mod.id ? ' Next on your path: <a href="#/module/' + nm.id + '">' + e(nm.title) + '</a>.' : ' Your path is complete. <a href="#/paths">Pick another role</a>.') + '</p></div>';
  host.parentNode.insertBefore(d, host.nextSibling);
  if (A.guru) { var g = d.querySelector('.guru'); if (g) A.guru.mood(g, 'celebrating'); }
}

var q = 0;
function sweep() { if (q) return; q = setTimeout(function () { q = 0; scene(); centerLantern(); moduleScene(); }, 80); }
A.afterRoute(sweep);
try { new MutationObserver(function (m) { for (var i = 0; i < m.length; i++) if (m[i].addedNodes && m[i].addedNodes.length) { sweep(); return; } }).observe(document.getElementById('main') || document.body, { childList: true, subtree: true }); } catch (x) { /* ignore */ }
offNote(); sweep();
};
