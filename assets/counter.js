/* MARGA visit count. Anonymous, no cookies, no login, no personal data.
   Source: Abacus (abacus.jasoncameron.dev), a free counting API. Two counters in one namespace:
     visits          total visits: one add per browser session
     today-YYYY-MM-DD  visitors today (UTC date): one add per browser per day
   Reading never changes a count. Nothing is added on localhost, file://, under Do Not Track, or in automated browsers.
   The last good number is kept so the pill still shows offline, and a dash shows when nothing has ever been read.
   Every call is wrapped so a failure can never break the page. */
(function () {
'use strict';
var ns = '', target = null, shown = '', todayN = null, timers = [];
var KEY = 'ea.vc', DAYKEY = 'ea.vc.day', SESS = 'ea.vc.hit';
var BASE = 'https://abacus.jasoncameron.dev/';
function min() { return typeof window.MARGA_COUNTER_MIN === 'number' ? window.MARGA_COUNTER_MIN : 0; }
function local() { if (window.MARGA_FORCE_REMOTE) return false; return /^(localhost|127\..*|\[::1\]|)$/.test(location.hostname) || location.protocol === 'file:'; }
function dnt() { return navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1'; }
function robot() { return !!navigator.webdriver && !window.MARGA_FORCE_REMOTE; }
function mayAdd() { return !local() && !dnt() && !robot(); }
function offset() { var b = window.ACADEMY && window.ACADEMY.counterBase; return typeof b === 'number' && b > 0 ? Math.floor(b) : 0; }
function today() { return new Date().toISOString().slice(0, 10); }
function store(k, v, s) { try { var st = s ? sessionStorage : localStorage; if (v === undefined) return st.getItem(k); st.setItem(k, v); } catch (x) { /* ignore */ } return null; }
function fmt(n) { return Number(n).toLocaleString('en-US'); }
function short(n) { if (n < 10000) return fmt(n); var k = Math.round(n / 100) / 10; return (k >= 1000 ? Math.round(k / 100) / 10 + 'M' : String(k).replace(/\.0$/, '') + 'k'); }
function word(n) { return n === 1 ? 'visit' : 'visits'; }

function call(kind, key) {
  return fetch(BASE + kind + '/' + encodeURIComponent(ns) + '/' + encodeURIComponent(key), { cache: 'no-store' })
    .then(function (r) { if (r.status === 404) return { value: 0 }; if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(function (j) {
      var v = j && j.value, n = typeof v === 'string' && /^\d+$/.test(v) ? parseInt(v, 10) : v;
      if (typeof n !== 'number' || !isFinite(n) || n < 0 || n > 1e12) throw new Error('unexpected response');
      return n;
    });
}

function panelText() {
  var p = document.getElementById('vpanel'); if (!p) return;
  var t = p.querySelector('.vp-today'); if (t) t.textContent = todayN === null ? 'Visitors today: \u2014' : 'Visitors today: ' + fmt(todayN);
}
function say(text, shortText) {
  if (!target || !document.contains(target)) return;
  var n = target.querySelector('.vp-n'), s = target.querySelector('.vp-s');
  if (n) { n.textContent = text; if (s) s.textContent = shortText || text; if (target.hasAttribute('data-vpill')) target.setAttribute('aria-label', (text ? text + '. ' : '') + 'Anonymous count. Open for details.'); } else target.textContent = text;
  target.hidden = !text;
  panelText();
}
function paint(n) {
  if (typeof n !== 'number') return;
  shown = n;
  if (n < min()) { say(''); return; }
  say(fmt(n) + ' ' + word(n), short(n));
}
function dash() { if (!shown) say('\u2014 visits', '\u2014'); }

function loadTotal(attempt) {
  if (!window.fetch || !ns) return;
  var add = mayAdd() && store(SESS, undefined, true) !== '1';
  call(add ? 'hit' : 'get', 'visits').then(function (n) {
    if (add) store(SESS, '1', true);
    var total = n + offset();
    store(KEY, JSON.stringify({ n: total, t: Date.now() }));
    MargaCounter.status = 'ok'; MargaCounter.error = '';
    paint(total);
  }).catch(function (e) {
    MargaCounter.status = 'unavailable'; MargaCounter.error = String(e && e.message || e);
    if (attempt < 3) timers.push(setTimeout(function () { loadTotal(attempt + 1); }, [1500, 6000, 20000][attempt]));
    else dash();
  });
}
function loadToday(attempt) {
  if (!window.fetch || !ns || !document.getElementById('vpanel')) return;
  var d = today(), add = mayAdd() && store(DAYKEY) !== d;
  call(add ? 'hit' : 'get', 'today-' + d).then(function (n) {
    if (add) store(DAYKEY, d);
    todayN = n; store(KEY + '.d', JSON.stringify({ n: n, d: d })); panelText();
  }).catch(function () {
    if (attempt < 2) timers.push(setTimeout(function () { loadToday(attempt + 1); }, [3000, 15000][attempt]));
  });
}
function hit() { return false; }
function init(code, el) {
  ns = code || '';
  target = typeof el === 'string' ? document.querySelector(el) : el;
  if (!ns) return;
  say('');
  try {
    var c = JSON.parse(store(KEY) || 'null'); if (c && typeof c.n === 'number') paint(c.n);
    var cd = JSON.parse(store(KEY + '.d') || 'null'); if (cd && cd.d === today() && typeof cd.n === 'number') todayN = cd.n;
  } catch (x) { /* ignore */ }
  panelText();
  // a moment after load, so a slow first paint is not delayed by the counter
  timers.push(setTimeout(function () { loadTotal(0); loadToday(0); }, 800));
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    try { var c2 = JSON.parse(store(KEY) || 'null'); if (!c2 || Date.now() - c2.t > 300000) { loadTotal(2); loadToday(1); } } catch (x) { /* ignore */ }
  });
}
function rebind(el) { target = typeof el === 'string' ? document.querySelector(el) : el; if (shown !== '') paint(shown); else if (MargaCounter.status === 'unavailable') dash(); panelText(); }

/* the note under the header pill */
function toggle(on) {
  var b = document.getElementById('visitors'), p = document.getElementById('vpanel'); if (!b || !p || !b.hasAttribute('data-vpill')) return;
  p.hidden = !on; b.setAttribute('aria-expanded', String(on)); if (on) panelText();
}
document.addEventListener('click', function (ev) {
  var t = ev.target; if (!t || !t.closest) return;
  if (t.closest('[data-vpill]')) { var p = document.getElementById('vpanel'); toggle(!!(p && p.hidden)); return; }
  if (!t.closest('#vpanel')) toggle(false);
});
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { var p = document.getElementById('vpanel'); if (p && !p.hidden) { toggle(false); var b = document.getElementById('visitors'); if (b && b.focus) b.focus(); } } });

var MargaCounter = window.MargaCounter = { hit: hit, init: init, rebind: rebind, status: 'idle', error: '' };
})();
