/* MARGA guide: a small original sage with a lantern staff, drawn as inline SVG.
   Five moods (idle, thinking, pointing, celebrating, concerned) are just CSS transforms on a few groups.
   Motion happens only after an action or a milestone (plus one calm loop on the home page). Reduced motion shows a still pose.
   The figure is decorative (aria-hidden): the words next to it carry the meaning. Setting: Accessibility, "Show the guide". */
window.MargaGuru = function (A) {
'use strict';
var $ = A.$, $$ = A.$$, e = A.e;
var MOODS = ['idle', 'thinking', 'pointing', 'celebrating', 'concerned'];
function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || /^(off|reduce)$/.test(document.documentElement.getAttribute('data-a-motion') || ''); } catch (x) { return false; } }
function off() { return document.documentElement.getAttribute('data-a-guide') === 'off'; }
var SVG = /*SVG*/'<svg viewBox="0 0 64 80" focusable="false"><g class="gb"><path d="M16 77c0-14 3-30 9-34 4-3 10-3 14 0 6 4 9 20 9 34z" fill="#e8892b"/><path d="M26 43l15 17v7l-17-19z" fill="#f7efe0"/><path d="M19 71h26" stroke="#c96f17" stroke-width="2"/><path d="M25 45q7 9 14 0" fill="none" stroke="#5a3418" stroke-width="2" stroke-dasharray="1.6 1.2" stroke-linecap="round"/><g class="ga"><path d="M25 46L17 60" stroke="#e8892b" stroke-width="5" stroke-linecap="round"/><circle cx="17" cy="60" r="3" fill="#c98e5f"/></g></g><g class="gh"><circle cx="32" cy="28" r="10" fill="#c98e5f"/><path d="M22 28C20 15 27 13 32 13s12 2 10 15c-2-6-5-9-10-9s-8 3-10 9z" fill="#ddd7cb"/><circle cx="32" cy="10" r="5.5" fill="#ddd7cb" stroke="#b9b2a4" stroke-width=".8"/><path d="M28.5 21.5h7M29 23.2h6" stroke="#f4f1ea" stroke-width="1.1" stroke-linecap="round"/><circle cx="32" cy="25" r=".9" fill="#d33"/><path d="M22.5 30q9.5 3 19 0c0 9-4 14-9.5 14s-9.5-5-9.5-14z" fill="#f4f1ea" stroke="#d6d0c2" stroke-width=".8"/><g class="fa f-idle"><circle cx="28" cy="27" r="1.3"/><circle cx="36" cy="27" r="1.3"/><path d="M29.5 32q2.5 2 5 0" fill="none" stroke="#7a3b2a" stroke-linecap="round"/></g><g class="fa f-thinking"><circle cx="29" cy="26" r="1.3"/><circle cx="37" cy="26" r="1.3"/><path d="M33.5 22.5q3-2 5 0M30 32h4" fill="none" stroke="#7a3b2a" stroke-linecap="round"/></g><g class="fa f-pointing"><circle cx="28" cy="27" r="1.3"/><circle cx="36" cy="27" r="1.3"/><path d="M29 31.5q3 3 6 0" fill="none" stroke="#7a3b2a" stroke-linecap="round"/></g><g class="fa f-celebrating"><path d="M26.5 28q1.5-3 3 0M34.5 28q1.5-3 3 0" fill="none" stroke="#0f2547" stroke-width="1.1" stroke-linecap="round"/><path d="M29.5 31q2.5 4.5 5 0z" fill="#7a3b2a"/></g><g class="fa f-concerned"><circle cx="28" cy="27.5" r="1.4"/><circle cx="36" cy="27.5" r="1.4"/><path d="M25.5 23.5l4 1.5M38.5 23.5l-4 1.5M29.5 33q2.5-2 5 0" fill="none" stroke="#7a3b2a" stroke-linecap="round"/></g></g><g class="gs"><path d="M50 19V77" stroke="#8a5a2b" stroke-width="2.4" stroke-linecap="round"/><path d="M39 46l10 8" stroke="#e8892b" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="54" r="3" fill="#c98e5f"/><circle class="glow" cx="50" cy="12" r="10" fill="#f2b84b" opacity=".35"/><path d="M50 3v4M46 7h8l1.5 4-1.5 7h-8l-1.5-7z" fill="#f2b84b" stroke="#8a5a2b" stroke-width="1.2"/><circle cx="50" cy="12.5" r="2.4" fill="#fff6d6"/></g><g class="gsp" fill="#f2b84b"><path d="M11 12l1.5 3.5L16 17l-3.5 1.5L11 22l-1.5-3.5L6 17l3.5-1.5zM58 30l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/></g></svg>'/*END*/;
function html(mood, cls) { mood = MOODS.indexOf(mood) >= 0 ? mood : 'idle'; return '<div class="guru ' + (cls || '') + '" data-mood="' + mood + '" aria-hidden="true">' + SVG + '</div>'; }
/* set a mood; "go" replays the one short motion */
function mood(g, m, quiet) {
  if (!g || MOODS.indexOf(m) < 0) return;
  g.setAttribute('data-mood', m);
  g.classList.remove('go');
  if (!quiet && !calm() && !off()) { void g.offsetWidth; g.classList.add('go'); }
}
function put(host, m, cls, where) {
  if (!host || off()) return null;
  var old = host.querySelector(':scope > .guru'); if (old) { mood(old, m); return old; }
  host.insertAdjacentHTML(where || 'afterbegin', html(m, cls));
  var g = host.querySelector(':scope > .guru'); if (!g && where === 'afterend') g = host.nextElementSibling;
  mood(g, m); return g;
}
A.guru = { html: html, mood: mood, put: put, moods: MOODS }; window.MargaGuru.api = A.guru;

/* quiz feedback: nod and spark when right; head shake, then point at the "why" when wrong */
function onFeedback(fb) {
  if (!fb || fb.querySelector('.guru')) return;
  var ok = !!fb.querySelector('p.ok'), bad = !!fb.querySelector('p.bad');
  if (!ok && !bad) return;
  var g = put(fb, ok ? 'celebrating' : 'concerned', 'guru-side');
  if (g && bad) setTimeout(function () { if (g.isConnected) mood(g, 'pointing', true); }, 900);
}
/* quiz result */
function onResult(r) {
  if (r.querySelector(':scope > .guru')) return;
  put(r, r.classList.contains('pass') ? 'celebrating' : 'concerned', 'guru-side');
}
/* Real Linux lab: hints, checks */
function onVm() {
  var hb = $('#vm-hints');
  if (hb && hb.firstChild && !hb.querySelector('.guru')) put(hb, 'pointing', 'guru-side');
  var ck = $('#vm-result .vm-checks');
  if (ck) {
    var host = ck.parentNode, rows = $$('li', ck), all = rows.length && rows.every(function (li) { return li.classList.contains('pass'); });
    var g = host.querySelector(':scope > .guru');
    if (!g) g = put(host, all ? 'celebrating' : 'thinking', 'guru-side');
    else mood(g, all ? 'celebrating' : 'thinking');
  }
}
/* simple labs: hint box */
document.addEventListener('toggle', function (ev) {
  var d = ev.target; if (!d || d.id !== 'lab-hintbox' || !d.open) return;
  put(d, 'pointing', 'guru-side', 'beforeend');
}, true);
/* tour card: points at the thing it talks about, celebrates at the end */
function onTour(card) {
  if (card.querySelector(':scope > .guru')) return;
  var last = card.querySelector('.tr-dots i:last-child.on'), pick = card.querySelector('.tr-paths');
  put(card, last ? 'celebrating' : pick ? 'idle' : 'pointing', 'guru-side');
}
/* empty states */
function onEmpty(el) {
  if (el.querySelector(':scope > .guru') || el.tagName === 'P') return;
  var t = el.textContent, good = /caught up|No weak spots|Nothing to review/i.test(t), done = /Deck finished/i.test(t);
  put(el, done ? 'celebrating' : good ? 'idle' : 'thinking', 'guru-side');
}
/* home hero: one calm loop */
function hero() {
  var h = $('.hg-slot'); if (!h || h.querySelector('.guru') || off()) return;
  put(h, 'idle', 'guru-hero loop', 'afterbegin');
}
function scan(root) {
  if (off()) return;
  var m = $('#main');
  $$('#fb', m || document).forEach(onFeedback);
  $$('.result', m || document).forEach(onResult);
  $$('.empty', m || document).forEach(onEmpty);
  onVm(); hero();
  var card = document.querySelector('.tr-card'); if (card) onTour(card);
}
var q = 0;
function sweep() { if (q) return; q = setTimeout(function () { q = 0; scan(); }, 60); }
try { new MutationObserver(function (m) { for (var i = 0; i < m.length; i++) if (m[i].addedNodes.length) { sweep(); return; } }).observe(document.body, { childList: true, subtree: true }); } catch (x) { /* ignore */ }
A.afterRoute(function () { sweep(); });

/* streak milestones: a small, dismissible card, once per milestone */
var TIERS = [7, 30, 100], SK = 'ea.guru';
function seen() { try { return JSON.parse(localStorage.getItem(SK) || '{}') || {}; } catch (x) { return {}; } }
function mark(n) { var s = seen(); s['s' + n] = 1; try { localStorage.setItem(SK, JSON.stringify(s)); } catch (x) { /* ignore */ } }
function streakCheck() {
  if (off()) return;
  var st; try { st = A.streaks ? A.streaks() : null; } catch (x) { st = null; } if (!st) return;
  var tier = 0; TIERS.forEach(function (t) { if (st.cur >= t) tier = t; });
  if (!tier || seen()['s' + tier] || document.querySelector('.guru-pop')) return;
  mark(tier);
  var d = document.createElement('div'); d.className = 'guru-pop'; d.setAttribute('role', 'status');
  d.innerHTML = html('celebrating', 'guru-big') + '<p><strong>' + tier + '-day streak.</strong> ' + (tier >= 100 ? 'The lantern burns bright. A hundred days of practice.' : tier >= 30 ? 'A full month. Your lantern grows.' : 'A week in a row. The path is lit.') + '</p><button type="button" class="btn btn-quiet" aria-label="Dismiss">Close</button>';
  var g = d.querySelector('.guru'); g.style.setProperty('--gs', tier >= 100 ? 2.2 : tier >= 30 ? 1.7 : 1.3);
  document.body.appendChild(d); mood(g, 'celebrating');
  var t = setTimeout(rm, 9000); function rm() { clearTimeout(t); if (d.parentNode) d.parentNode.removeChild(d); }
  d.querySelector('button').addEventListener('click', rm);
}
A.afterRoute(function () { setTimeout(streakCheck, 1200); });
sweep();
};
