/* Round 71: calm page changes, the module-complete moment, incident of the day, lesson swipe, next-skill prefetch, back-button scroll.
   Everything runs in this browser. Nothing is sent anywhere. */
window.MargaR71 = function (A) {
  'use strict';
  var $ = A.$, $$ = A.$$, e = A.e, plural = A.plural;
  function reduced() {
    try { if (document.documentElement.getAttribute('data-a-motion') === 'reduce') return true; return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (x) { return false; }
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (x) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (x) { /* ignore */ } }

  /* ---------- 1. calm page changes (a short fade and rise; off when motion is reduced) ---------- */
  function enter() {
    var m = $('#main'); if (!m) return;
    if (reduced()) return;
    m.classList.remove('r71-in'); void m.offsetWidth; m.classList.add('r71-in');
    setTimeout(function () { m.classList.remove('r71-in'); }, 320);
  }

  /* ---------- 2. module complete moment ---------- */
  var BITS = 12;
  function moment(mod) {
    if ($('.r71-moment') || $('.modal')) return;
    var P = A.PATH[A.state().path] || A.LIVE[0], nx = A.nextInPath(P), nm = nx ? A.MOD[A.LES[nx].module] : null, ctaNext = nm && nm.id !== mod.id;
    var d = document.createElement('div'); d.className = 'r71-moment'; d.setAttribute('role', 'status');
    var bits = ''; for (var i = 0; i < BITS; i++) bits += '<i style="--a:' + Math.round(i * 360 / BITS) + 'deg;--d:' + (i % 3) * 40 + 'ms"></i>';
    d.innerHTML = '<div class="r71-burst" aria-hidden="true">' + bits + '</div>' +
      '<svg class="r71-ring" viewBox="0 0 80 80" width="72" height="72" aria-hidden="true" focusable="false"><circle cx="40" cy="40" r="34" fill="none" stroke-width="6" class="r71-track"/><circle cx="40" cy="40" r="34" fill="none" stroke-width="6" class="r71-fill" pathLength="100" transform="rotate(-90 40 40)"/><path d="M26 41l10 10 19-21" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" class="r71-tick"/></svg>' +
      '<div class="r71-text"><h2>Skill complete: ' + e(mod.title) + '</h2><p>' + plural(mod.lessons.length, 'lesson') + ' passed, about ' + mod.minutes + ' minutes of study behind you.</p>' +
      '<p class="actions">' + (ctaNext ? '<a class="btn btn-primary" href="#/module/' + e(nm.id) + '">Next skill: ' + e(nm.title) + '</a>' : '') + '<a class="btn btn-quiet" href="#/skills">See the skill tree</a></p></div>' +
      '<button type="button" class="r71-x" aria-label="Close">&times;</button>';
    d.querySelector('.r71-x').addEventListener('click', function () { d.remove(); });
    d.addEventListener('click', function (ev) { if (ev.target.closest('a')) d.remove(); });
    document.body.appendChild(d);
  }
  function watchLesson(h) {
    var m = h.match(/^\/lesson\/([\w-]+)\/([\w-]+)$/); if (!m) return;
    var id = m[1] + '/' + m[2];
    if (A.isDone(id)) return;
    var slot = $('#next-slot'); if (!slot || !window.MutationObserver) return;
    var mo = new MutationObserver(function () {
      if (!A.isDone(id)) return;
      mo.disconnect();
      var mod = A.MOD[m[1]]; if (mod && A.modDone(mod)) moment(mod);
    });
    mo.observe(slot, { childList: true, subtree: true });
  }
  window.__r71moment = function (id) { if (A.MOD[id]) moment(A.MOD[id]); };

  /* ---------- 3. incident of the day ---------- */
  function dayNumber() { var d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function incOfDay() { var L = (A.D && A.D.incsim) || []; return L.length ? L[dayNumber() % L.length] : null; }
  function incCard() {
    var s = incOfDay(); if (!s) return null;
    var best = ((A.state().r68 || {}).is || {})[s.id], c = document.createElement('section'); c.className = 'wrap r71-inc'; c.setAttribute('aria-labelledby', 'r71i-h');
    c.innerHTML = '<h2 class="sub-h" id="r71i-h">Incident of the day</h2><div class="card"><h3>' + e(s.title) + '</h3><p>' + e(s.brief) + '</p>' +
      '<p class="small">' + s.minutes + ' minutes on the clock' + (best && typeof best.score === 'number' ? '. Your best: ' + best.score + ' out of 100' : '') + '. A new one tomorrow.</p>' +
      '<p class="actions"><a class="btn btn-primary" href="#/incident-sim/' + e(s.id) + '">Start the drill</a><a class="btn btn-quiet" href="#/incident-sim">All incident drills</a></p></div>';
    return c;
  }
  var today = incOfDay();
  A.extraIndex.push(['Incident of the day', 'A timed incident drill that changes every day', today ? '#/incident-sim/' + today.id : '#/incident-sim', 'daily incident drill timer today']);
  window.__r71inc = function () { var s = incOfDay(); return s && s.id; };

  /* ---------- 4. swipe between lessons (touch only) ---------- */
  var sw = null;
  document.addEventListener('touchstart', function (ev) {
    sw = null;
    if (!/^#\/lesson\/[\w-]+\/[\w-]+$/.test(location.hash) || !ev.touches || ev.touches.length !== 1) return;
    var t = ev.target; if (!t || !t.closest || !t.closest('#main .prose') || t.closest('pre, code, table, input, textarea, select, button, a, .fc-card, .r70-notes, .voice, .widget, [data-noswipe]')) return;
    var x = ev.touches[0].clientX; if (x < 28 || x > innerWidth - 28) return;
    sw = { x: x, y: ev.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  document.addEventListener('touchend', function (ev) {
    if (!sw || !ev.changedTouches || !ev.changedTouches.length) return;
    var dx = ev.changedTouches[0].clientX - sw.x, dy = ev.changedTouches[0].clientY - sw.y, dt = Date.now() - sw.t; sw = null;
    if (Math.abs(dx) < 110 || Math.abs(dy) > 45 || dt > 700) return;
    var a = dx > 0 ? $('.pager > a.btn-quiet[href^="#/lesson/"]') : $('#next-slot a[href^="#/lesson/"], #next-slot a[href^="#/module/"]');
    if (a) a.click();
  }, { passive: true });
  function swipeHint(h) {
    if (!/^\/lesson\//.test(h) || !('ontouchstart' in window) || lsGet('ea.r71.swipe')) return;
    lsSet('ea.r71.swipe', '1'); A.toast('Tip: swipe left or right on the text to move between lessons.');
  }

  /* ---------- 5. get the next skill ready ---------- */
  function prefetch(h) {
    if (!(h === '/' || /^\/lesson\//.test(h)) || !navigator.onLine) return;
    try { if (navigator.connection && navigator.connection.saveData) return; } catch (x) { /* ignore */ }
    var run = function () {
      var P = A.PATH[A.state().path] || A.LIVE[0], nx = P && A.nextInPath(P); if (!nx || !A.LES[nx]) return;
      var mid = A.LES[nx].module; if (!A.isLoaded(mid)) A.loadModule(mid).catch(function () { /* ignore */ });
    };
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 3000 }); else setTimeout(run, 1500);
  }

  /* ---------- 6. Back and Forward return to where you were ---------- */
  var lastY = 0, popped = false, SK = 'ea.r71.scroll';
  function map() { try { return JSON.parse(sessionStorage.getItem(SK) || '{}') || {}; } catch (x) { return {}; } }
  window.addEventListener('scroll', function () { lastY = window.pageYOffset || 0; }, { passive: true });
  window.addEventListener('popstate', function () { popped = true; });
  window.addEventListener('hashchange', function (ev) {
    var from = ((ev.oldURL || '').split('#')[1] || '').replace(/^\//, '/');
    if (!from) return;
    var m = map(), keys = Object.keys(m); if (keys.length > 40) delete m[keys[0]];
    m[from] = Math.round(lastY); try { sessionStorage.setItem(SK, JSON.stringify(m)); } catch (x) { /* ignore */ }
  });
  function restore(h) {
    if (!popped) return; popped = false;
    var y = map()[h]; if (typeof y !== 'number' || y < 200) return;
    requestAnimationFrame(function () { window.scrollTo(0, y); });
    setTimeout(function () { if (Math.abs((window.pageYOffset || 0) - y) > 40 && document.documentElement.scrollHeight > y + innerHeight / 2) window.scrollTo(0, y); }, 350);
  }

  A.afterRoute(function (h) {
    enter();
    watchLesson(h);
    swipeHint(h);
    prefetch(h);
    restore(h);
    if (h === '/today' && !$('.r71-inc')) { var c = incCard(), main = $('#main'); if (c && main) main.appendChild(c); }
  });
};
