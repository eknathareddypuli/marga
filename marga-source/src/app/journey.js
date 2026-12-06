/* MARGA guided practice with the guide: (1) a packet that travels a lesson diagram, watched or predicted hop by hop,
   (2) "Break it / Fix it": fail one component and watch the damage spread downstream, then recover,
   (3) "Put it in order" on every animated explainer: drag, or Move up / Move down, then check.
   Motion happens only after a click. Reduced motion shows the same steps without movement. All feedback is also written as text. */
window.MargaJourney = function (A) {
'use strict';
var $ = A.$, $$ = A.$$;
function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || /^(off|reduce)$/.test(document.documentElement.getAttribute('data-a-motion') || ''); } catch (x) { return false; } }
function getJ(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (x) { return {}; } }
function putJ(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (x) { /* ignore */ } }
function mood(host, m) { var g = host && host.querySelector('.guru'); if (g && A.guru) A.guru.mood(g, m); }
function guruHtml(m) { return A.guru ? A.guru.html(m, 'jr-guru') : ''; }

/* ---------- diagrams ---------- */
function edgesOf(fig) { return (fig.getAttribute('data-edges') || '').split(';').filter(Boolean).map(function (s) { var p = s.split('>'); return { a: p[0], b: p[1], label: p[2] || '' }; }); }
function nodeEl(fig, id) { var l = $$('.dg-node', fig); for (var i = 0; i < l.length; i++) if (l[i].getAttribute('data-id') === id) return l[i]; return null; }
function nm(fig, id) { var n = nodeEl(fig, id), s = n && n.querySelector('.dg-name'); return s ? s.textContent.trim() : id; }
function failText(fig, id) { var l = $$('.dg-item', fig); for (var i = 0; i < l.length; i++) if (l[i].getAttribute('data-id') === id) { var dd = l[i].querySelectorAll('dd'); return dd[1] ? dd[1].textContent.replace(/^\s*If it fails or is weak:\s*/, '').trim() : ''; } return ''; }
function say(fig, t) { var p = $('.jr-say', fig); if (p) p.textContent = t; }
function st(fig) { if (!fig._jr) fig._jr = { mode: '', k: 0, miss: 0, wrong: 0, at: '', timers: [], hit: [] }; return fig._jr; }
function later(fig, fn, ms) { var s = st(fig); if (calm()) { fn(); return; } s.timers.push(setTimeout(fn, ms)); }
function pkt(fig) { var stg = $('.dg-stage', fig), p = $('.jr-pkt', stg); if (!p) { p = document.createElement('span'); p.className = 'jr-pkt'; p.setAttribute('aria-hidden', 'true'); stg.appendChild(p); } return p; }
function moveTo(fig, id) { var n = nodeEl(fig, id), p = pkt(fig); if (!n) return; p.style.left = n.offsetLeft + 'px'; p.style.top = (n.offsetTop - n.offsetHeight / 2) + 'px'; p.classList.add('on'); st(fig).at = id; }
function step(fig, n) { if (n) fig.setAttribute('data-step', String(n)); else fig.removeAttribute('data-step'); if (window.MargaDiagramsDraw) window.MargaDiagramsDraw(); }
function reset(fig) {
  var s = st(fig); s.timers.forEach(clearTimeout); fig._jr = null; s = st(fig);
  $$('.dg-node', fig).forEach(function (n) { n.classList.remove('jr-bad', 'jr-hit', 'jr-ok', 'jr-want'); });
  fig.classList.remove('jr-predict', 'jr-break'); var p = $('.jr-pkt', fig); if (p) p.classList.remove('on', 'shake');
  var bar = $('.jr-bar', fig); if (bar) { $$('[aria-pressed]', bar).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); var f = $('[data-act="jr-fix"]', bar), r = $('[data-act="jr-reset"]', bar), w = $('[data-act="jr-watch"]', bar); if (f) f.hidden = true; if (r) r.hidden = true; if (w) w.textContent = 'Watch a packet'; }
  if (fig.getAttribute('data-step')) step(fig, 0);
  return s;
}
function begin(fig, mode) { var s = reset(fig); s.mode = mode; var r = $('[data-act="jr-reset"]', fig); if (r) r.hidden = false; return s; }

A.onAct('jr-watch', function (b) {
  var fig = b.closest('.dg'), E = edgesOf(fig), s = fig._jr;
  if (s && s.mode === 'watch' && calm()) { hop(fig, E); return; }
  s = begin(fig, 'watch'); mood(fig, 'pointing'); moveTo(fig, E[0].a);
  say(fig, 'The packet starts at ' + nm(fig, E[0].a) + '.');
  if (calm()) { b.textContent = 'Next hop'; hop(fig, E); return; }
  later(fig, function () { hop(fig, E); }, 900);
});
function hop(fig, E) {
  var s = fig._jr; if (!s || s.mode !== 'watch') return;
  if (s.k >= E.length) { s.mode = ''; step(fig, 0); mood(fig, 'celebrating'); say(fig, 'Done: ' + E.length + ' hops. Run it again, or try to predict the path.'); var w = $('[data-act="jr-watch"]', fig); if (w) w.textContent = 'Watch a packet'; return; }
  var ed = E[s.k]; step(fig, s.k + 1); s.k++;
  var go = function () { moveTo(fig, ed.b); mood(fig, 'pointing'); say(fig, 'Hop ' + s.k + ' of ' + E.length + ': ' + nm(fig, ed.a) + ' to ' + nm(fig, ed.b) + (ed.label ? ', ' + ed.label : '') + '.'); if (!calm()) later(fig, function () { hop(fig, E); }, 1500); };
  if (s.at !== ed.a) { moveTo(fig, ed.a); later(fig, go, 500); } else go();
}
A.onAct('jr-predict', function (b) {
  var fig = b.closest('.dg'), E = edgesOf(fig); begin(fig, 'predict'); fig.classList.add('jr-predict'); b.setAttribute('aria-pressed', 'true');
  moveTo(fig, E[0].a); mood(fig, 'thinking'); step(fig, 0);
  say(fig, 'The packet is at ' + nm(fig, E[0].a) + '. Which component gets it next? Select it in the diagram.');
});
function guess(fig, id) {
  var s = st(fig), E = edgesOf(fig), ed = E[s.k]; if (!ed) return;
  var p = pkt(fig);
  if (id === ed.b) {
    $$('.dg-node', fig).forEach(function (n) { n.classList.remove('jr-want'); });
    moveTo(fig, ed.a); s.k++; s.wrong = 0; var n = nodeEl(fig, id); if (n) n.classList.add('jr-ok');
    later(fig, function () { moveTo(fig, ed.b); }, 120);
    step(fig, s.k);
    if (s.k >= E.length) { s.mode = ''; fig.classList.remove('jr-predict'); mood(fig, 'celebrating'); say(fig, 'Right: ' + nm(fig, ed.a) + ' to ' + nm(fig, ed.b) + '. Path complete, ' + (E.length - s.miss) + ' of ' + E.length + ' hops on the first try.'); return; }
    var nx = E[s.k]; mood(fig, 'celebrating');
    say(fig, 'Right: ' + nm(fig, ed.a) + ' hands it to ' + nm(fig, ed.b) + (ed.label ? ' (' + ed.label + ')' : '') + '. Next: where does it go from ' + nm(fig, nx.a) + '?');
    later(fig, function () { moveTo(fig, nx.a); }, 600);
  } else {
    s.miss++; s.wrong++; p.classList.remove('shake'); void p.offsetWidth; if (!calm()) p.classList.add('shake'); mood(fig, 'concerned');
    if (s.wrong >= 2) { var want = nodeEl(fig, ed.b); if (want) want.classList.add('jr-want'); mood(fig, 'pointing'); say(fig, 'Not ' + nm(fig, id) + '. It goes to ' + nm(fig, ed.b) + (ed.label ? ': ' + ed.label : '') + '. Select it to continue.'); }
    else say(fig, 'Not ' + nm(fig, id) + '. Think about what ' + nm(fig, ed.a) + ' produces and who needs it next, then try again.');
  }
}
A.onAct('jr-break', function (b) {
  var fig = b.closest('.dg'); if (fig._jr && fig._jr.mode === 'break') { reset(fig); say(fig, ''); mood(fig, 'idle'); return; }
  begin(fig, 'break'); fig.classList.add('jr-break'); b.setAttribute('aria-pressed', 'true'); mood(fig, 'thinking');
  say(fig, 'Break mode. Select a component to make it fail and see what it takes down.');
});
function downstream(E, id) {
  var depth = {}, q = [id], seen = {}; seen[id] = 1; depth[id] = 0;
  while (q.length) { var c = q.shift(); E.forEach(function (ed) { if (ed.a === c && !seen[ed.b]) { seen[ed.b] = 1; depth[ed.b] = depth[c] + 1; q.push(ed.b); } }); }
  return depth;
}
function breakIt(fig, id) {
  var s = st(fig), E = edgesOf(fig); s.timers.forEach(clearTimeout); s.timers = [];
  $$('.dg-node', fig).forEach(function (n) { n.classList.remove('jr-bad', 'jr-hit'); });
  var d = downstream(E, id), hit = Object.keys(d).filter(function (k) { return k !== id; }); s.hit = hit; s.root = id; s.depth = d;
  var root = nodeEl(fig, id); if (root) root.classList.add('jr-bad');
  hit.forEach(function (k) { later(fig, function () { var n = nodeEl(fig, k); if (n) n.classList.add('jr-hit'); }, d[k] * 420); });
  var total = $$('.dg-node', fig).length, ft = failText(fig, id);
  say(fig, nm(fig, id) + ' fails' + (ft ? ': ' + ft.replace(/\.?$/, '.') : '.') + ' ' + (hit.length ? 'Downstream this reaches ' + hit.map(function (k) { return nm(fig, k); }).join(', ') + ': ' + (hit.length + 1) + ' of ' + total + ' components affected.' : 'Nothing else in this flow depends on it directly.'));
  mood(fig, 'concerned'); var f = $('[data-act="jr-fix"]', fig); if (f) f.hidden = false;
}
A.onAct('jr-fix', function (b) {
  var fig = b.closest('.dg'), s = st(fig); if (!s.root) return;
  var root = nodeEl(fig, s.root); s.timers.forEach(clearTimeout); s.timers = [];
  if (root) { root.classList.remove('jr-bad'); root.classList.add('jr-ok'); }
  var hit = s.hit.slice().sort(function (x, y) { return s.depth[x] - s.depth[y]; });
  hit.forEach(function (k) { later(fig, function () { var n = nodeEl(fig, k); if (n) { n.classList.remove('jr-hit'); n.classList.add('jr-ok'); } }, s.depth[k] * 420); });
  say(fig, 'Fixed ' + nm(fig, s.root) + '. Fix the cause first, then the symptoms clear in the same order they spread. Try breaking another component to compare the blast radius.');
  mood(fig, 'celebrating'); b.hidden = true; s.root = '';
  later(fig, function () { $$('.dg-node', fig).forEach(function (n) { n.classList.remove('jr-ok'); }); }, 2600);
});
A.onAct('jr-reset', function (b) { var fig = b.closest('.dg'); reset(fig); say(fig, ''); mood(fig, 'idle'); });
document.addEventListener('click', function (ev) {
  var nb = ev.target.closest && ev.target.closest('.dg-node'); if (!nb) return;
  var fig = nb.closest('.dg'), s = fig && fig._jr; if (!s) return;
  if (s.mode === 'predict') { ev.stopPropagation(); ev.preventDefault(); guess(fig, nb.getAttribute('data-id')); }
  else if (s.mode === 'break') { ev.stopPropagation(); ev.preventDefault(); breakIt(fig, nb.getAttribute('data-id')); }
}, true);
function addBar(fig) {
  if ($('.jr-bar', fig)) return; var E = edgesOf(fig); if (E.length < 2) return;
  var d = document.createElement('div'); d.className = 'jr-bar'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Practice with this diagram');
  d.innerHTML = guruHtml('idle') + '<div class="jr-main"><div class="jr-ctl"><button type="button" class="btn btn-quiet" data-act="jr-watch">Watch a packet</button><button type="button" class="btn btn-quiet" data-act="jr-predict" aria-pressed="false">Predict the path</button><button type="button" class="btn btn-quiet" data-act="jr-break" aria-pressed="false">Break it</button><button type="button" class="btn btn-quiet" data-act="jr-fix" hidden>Fix it</button><button type="button" class="btn btn-quiet" data-act="jr-reset" hidden>Reset</button></div><p class="jr-say small" role="status" aria-live="polite"></p></div>';
  var live = $('.dg-live', fig); fig.insertBefore(d, live || null);
}

/* ---------- put it in order (explainers) ---------- */
function shuffle(n) { var a = [], i, j, t, tries = 0; for (i = 0; i < n; i++) a.push(i); do { for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } tries++; } while (a.filter(function (v, k) { return v !== k; }).length < Math.min(n, 3) && tries < 20); return a; }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
var ORD = null;
function stepText(x, s) { var a = x.actors || []; return (s.f === s.t ? (a[s.f] || '') + ': ' : (a[s.f] || '') + ' to ' + (a[s.t] || '') + ': ') + s.l; }
function ordInit() {
  var ex = $('#ex'); if (!ex || $('#ord')) return;
  var id = (location.hash.match(/#\/explainers\/([^/?#]+)/) || [])[1]; if (!id) return;
  var x = (window.MARGA_EXPLAINERS || []).filter(function (q) { return q.id === id; })[0]; if (!x || x.steps.length < 3) return;
  var steps = x.steps.slice(0, 10), n = steps.length, order = shuffle(n), done = getJ('ea.order')[id];
  ORD = { id: id, x: x, steps: steps, tries: 0, n: n };
  var lis = order.map(function (i) { var t = stepText(x, steps[i]); return '<li class="ord-it" data-i="' + i + '"><button type="button" class="ord-grip" aria-label="Reorder: ' + esc(t) + '. Drag, or press the up and down arrow keys."><span aria-hidden="true"></span></button><span class="ord-t">' + esc(t) + '</span><span class="ord-mv"><button type="button" class="btn btn-quiet" data-act="ord-up" aria-label="Move up">Move up</button><button type="button" class="btn btn-quiet" data-act="ord-down" aria-label="Move down">Move down</button></span></li>'; }).join('');
  var lan = ''; for (var k = 0; k < n; k++) lan += '<svg class="ord-lan-i" viewBox="0 0 12 16" aria-hidden="true" focusable="false"><path d="M6 0v3M3 3h6l1 3-1 6H3L2 6z"/></svg>';
  ex.insertAdjacentHTML('afterend', '<section class="ord wrap" id="ord" aria-labelledby="ord-h"><h2 class="sub-h" id="ord-h">Put it in order</h2><p class="small">The ' + n + ' steps of this flow are shuffled. Drag them, or use Move up and Move down, until the sequence is right, then check it.' + (done ? ' You solved this one before.' : '') + '</p><ol class="ord-list" id="ord-list">' + lis + '</ol><div class="ord-bar">' + guruHtml('thinking') + '<div class="ord-main"><div class="jr-ctl"><button type="button" class="btn btn-primary" data-act="ord-check">Check my order</button><button type="button" class="btn btn-quiet" data-act="ord-shuffle">Shuffle again</button><button type="button" class="btn btn-quiet" data-act="ord-show" hidden>Show the answer</button></div><p class="ord-say" role="status" aria-live="polite"></p><div class="ord-lan">' + lan + '</div></div></div></section>');
  var list = $('#ord-list');
  var drag = null;
  list.addEventListener('pointerdown', function (ev) {
    var gp = ev.target.closest('.ord-grip'); if (!gp) return; var li = gp.closest('.ord-it');
    drag = { li: li, y: ev.clientY }; li.classList.add('drag'); try { gp.setPointerCapture(ev.pointerId); } catch (x2) { /* ignore */ } ev.preventDefault();
  });
  list.addEventListener('pointermove', function (ev) {
    if (!drag) return; var li = drag.li; li.style.transform = 'translateY(' + (ev.clientY - drag.y) + 'px)';
    var r = li.getBoundingClientRect(), c = r.top + r.height / 2, nx = li.nextElementSibling, pv = li.previousElementSibling, before = li.offsetTop;
    if (nx && c > nx.getBoundingClientRect().top + nx.offsetHeight / 2) { list.insertBefore(nx, li); drag.y += li.offsetTop - before; li.style.transform = 'translateY(' + (ev.clientY - drag.y) + 'px)'; }
    else if (pv && c < pv.getBoundingClientRect().top + pv.offsetHeight / 2) { list.insertBefore(li, pv); drag.y += li.offsetTop - before; li.style.transform = 'translateY(' + (ev.clientY - drag.y) + 'px)'; }
  });
  function endDrag() { if (!drag) return; var li = drag.li; li.style.transform = ''; li.classList.remove('drag'); ordSay('Moved to position ' + (idx(li) + 1) + ' of ' + n + '.'); drag = null; }
  list.addEventListener('pointerup', endDrag); list.addEventListener('pointercancel', endDrag);
  list.addEventListener('keydown', function (ev) {
    var gp = ev.target.closest && ev.target.closest('.ord-grip'); if (!gp || (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown')) return;
    ev.preventDefault(); move(gp.closest('.ord-it'), ev.key === 'ArrowUp' ? -1 : 1); gp.focus();
  });
}
function idx(li) { return Array.prototype.indexOf.call(li.parentNode.children, li); }
function ordSay(t) { var p = $('#ord .ord-say'); if (p) p.textContent = t; }
function clearMarks() { $$('#ord .ord-it').forEach(function (l) { l.classList.remove('ok', 'bad'); }); }
function move(li, dir) {
  var list = li.parentNode, n = list.children.length, i = idx(li), j = i + dir; if (j < 0 || j >= n) { ordSay(dir < 0 ? 'Already first.' : 'Already last.'); return; }
  if (dir < 0) list.insertBefore(li, list.children[j]); else list.insertBefore(li, list.children[j].nextSibling);
  clearMarks(); ordSay('Moved to position ' + (j + 1) + ' of ' + n + '.');
}
A.onAct('ord-up', function (b) { var li = b.closest('.ord-it'); move(li, -1); b.focus(); });
A.onAct('ord-down', function (b) { var li = b.closest('.ord-it'); move(li, 1); b.focus(); });
A.onAct('ord-check', function () {
  if (!ORD) return; var items = $$('#ord .ord-it'), bar = $('#ord .ord-bar'), wrong = [], p = $('#ord .ord-say'); ORD.tries++;
  items.forEach(function (li, k) { var ok = parseInt(li.getAttribute('data-i'), 10) === k; li.classList.remove('ok', 'bad'); void li.offsetWidth; li.classList.add(ok ? 'ok' : 'bad'); if (!ok) wrong.push(k); });
  if (!wrong.length) {
    $$('#ord .ord-lan-i').forEach(function (l, k) { l.style.transitionDelay = calm() ? '0s' : (k * 0.12) + 's'; l.classList.add('on'); });
    mood(bar, 'celebrating'); p.textContent = 'In the right order' + (ORD.tries === 1 ? ' on the first check.' : ' after ' + ORD.tries + ' checks.') + ' Now watch the animated version above to see the same flow in motion.';
    var d = getJ('ea.order'); d[ORD.id] = ORD.tries; putJ('ea.order', d); return;
  }
  var k0 = wrong[0], want = ORD.steps[k0], right = items.length - wrong.length;
  mood(bar, 'concerned'); setTimeout(function () { if (bar.isConnected) mood(bar, 'pointing'); }, 900);
  p.textContent = right + ' of ' + items.length + ' steps are in the right place. Look at position ' + (k0 + 1) + ': it should be "' + stepText(ORD.x, want) + '". ' + (want.n || '').split(/(?<=[.!?])\s/)[0];
  if (ORD.tries >= 2) { var s = $('#ord [data-act="ord-show"]'); if (s) s.hidden = false; }
});
A.onAct('ord-shuffle', function () { if (!ORD) return; var sec = $('#ord'); if (sec) sec.parentNode.removeChild(sec); ORD = null; ordInit(); });
A.onAct('ord-show', function () {
  if (!ORD) return; var list = $('#ord-list'), items = $$('#ord .ord-it').sort(function (a, b) { return a.getAttribute('data-i') - b.getAttribute('data-i'); });
  items.forEach(function (li) { list.appendChild(li); li.classList.remove('bad'); li.classList.add('ok'); }); mood($('#ord .ord-bar'), 'pointing'); ordSay('This is the order. Read each step, then shuffle again and try without help.');
});

var q = 0;
function all() { $$('#main .dg').forEach(addBar); ordInit(); }
function sweep() { if (q) return; q = setTimeout(function () { q = 0; all(); }, 60); }
A.afterRoute(sweep);
try { new MutationObserver(function (m) { for (var i = 0; i < m.length; i++) if (m[i].addedNodes && m[i].addedNodes.length) { sweep(); return; } }).observe(document.getElementById('main') || document.body, { childList: true, subtree: true }); } catch (x) { /* ignore */ }
sweep();
};
