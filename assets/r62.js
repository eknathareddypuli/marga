/* Round 62: a shorter, calmer main page: collapsed browse block, goals moved up, clamped skill tree,
   count-up proof numbers, an animated lab demo (with pause), and a thin scroll rail. */
window.MargaR62 = function (A) {
  var e = A.e, $ = A.$, $$ = A.$$;
  function calm() { return (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || document.documentElement.getAttribute('data-a-motion') === 'reduce'; }

  /* scroll rail */
  var rail = document.createElement('div'); rail.className = 'scroll-rail'; rail.setAttribute('aria-hidden', 'true'); rail.innerHTML = '<i></i>'; document.body.appendChild(rail);
  var tick = 0;
  function paintRail() { tick = 0; var h = document.documentElement, max = h.scrollHeight - h.clientHeight, p = max > 0 ? Math.min(1, h.scrollTop / max) : 0; rail.firstChild.style.transform = 'scaleX(' + p.toFixed(4) + ')'; rail.classList.toggle('on', max > 400 && h.scrollTop > 20); }
  window.addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(paintRail); }, { passive: true });
  window.addEventListener('resize', paintRail);

  /* home reshaping */
  function reshape() {
    var main = $('#main'); if (!main || !$('.hero2', main) || main.getAttribute('data-r62')) return;
    main.setAttribute('data-r62', '1');
    var doors = $('#doors', main);
    if (doors) {
      var wrap = $('.wrap', doors), n = (A.MODS || []).length;
      var d = document.createElement('details'); d.className = 'doors-more';
      d.innerHTML = '<summary>Browse all ' + n + ' skills, every path and goals</summary>';
      var inner = document.createElement('div'); while (wrap.firstChild) inner.appendChild(wrap.firstChild); d.appendChild(inner); wrap.appendChild(d);
    }
    /* clamp the skill tree */
    var hs = $$('h2', main).filter(function (h) { return /Pick a skill tree/.test(h.textContent); })[0];
    var panel = hs && hs.closest('.band') && $('.pipe-panel', hs.closest('.band'));
    if (panel && !$('.tree-more', panel.parentNode)) {
      panel.classList.add('tree-clamp');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-quiet tree-more'; b.setAttribute('aria-expanded', 'false'); b.textContent = 'Show the whole tree';
      b.addEventListener('click', function () { var on = panel.classList.toggle('open'); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? 'Show less' : 'Show the whole tree'; });
      panel.parentNode.insertBefore(b, panel.nextSibling);
    }
    countUp(); labDemo();
  }

  /* count-up numbers */
  function countUp() {
    var nums = $$('.stats b'); if (!nums.length || calm() || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return; io.unobserve(en.target);
        var el = en.target, to = parseInt(el.textContent.replace(/\D/g, ''), 10); if (!to) return;
        var from = Math.floor(to * 0.4), t0 = performance.now(), dur = 900;
        (function step(t) { var k = Math.min(1, (t - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); el.textContent = String(v); if (k < 1) requestAnimationFrame(step); else el.textContent = String(to); })(t0);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (n) { io.observe(n); });
  }

  /* animated lab demo: three stacked panels, played once in turn, then replayed quietly */
  var FR = [
    { k: '1  See the fault', cmd: '$ df -h /var/log/app', out: ['96% used, writes failing'], c: 'r' },
    { k: '2  Fix it', cmd: '$ du -sh /var/log/app/* | sort -h\n$ rm /var/log/app/debug.trace', out: ['7.0M  /var/log/app/debug.trace'], c: 'r' },
    { k: '3  Checked by the machine', cmd: '$ check', out: ['PASS  disk at 4%, service writing again', 'Why it filled: no log rotation.'], c: 'g' }
  ];
  function labDemo() {
    var host = $('.vmx .shot'); if (!host || $('.vdemo')) return;
    var box = document.createElement('div'); box.className = 'vdemo';
    box.innerHTML = '<p class="sr">Animated example: a log disk is 96 percent full and writes fail. You remove the large debug file, press check, and the machine confirms the disk is at 4 percent.</p>' +
      '<div class="vd-ctl" aria-hidden="true"><span class="vd-note">About 12 seconds, then it replays</span><button type="button" class="vd-pause" aria-label="Pause the animation">Pause</button></div>' +
      FR.map(function (f, i) { return '<div class="vd-p" data-i="' + i + '" aria-hidden="true"><div class="vd-h">' + e(f.k) + '</div><pre class="vd-pre"></pre></div>'; }).join('');
    host.parentNode.replaceChild(box, host);
    var P = $$('.vd-p', box), btn = $('.vd-pause', box), paused = false, run = 0, vis = false;
    function fill(i) { var f = FR[i], pre = $('.vd-pre', P[i]); pre.innerHTML = '<span class="d">' + e(f.cmd) + '</span>\n' + f.out.map(function (o) { return '<span class="' + f.c + '">' + e(o) + '</span>'; }).join('\n'); }
    if (calm()) { FR.forEach(function (f, i) { fill(i); P[i].classList.add('on'); }); btn.hidden = true; $('.vd-note', box).hidden = true; return; }
    function wait(ms, id) { return new Promise(function (res) { var t = 0; (function loop() { if (id !== run || !document.body.contains(box)) return res(false); if (paused || !vis) { setTimeout(loop, 150); return; } t += 50; if (t >= ms) return res(true); setTimeout(loop, 50); })(); }); }
    function play() {
      var id = ++run; P.forEach(function (x) { x.className = 'vd-p'; $('.vd-pre', x).textContent = ''; });
      (async function () {
        for (var i = 0; i < FR.length; i++) {
          var f = FR[i], pre = $('.vd-pre', P[i]); P[i].classList.add('on', 'now');
          var cmd = document.createElement('span'); cmd.className = 'd'; pre.appendChild(cmd);
          for (var c = 1; c <= f.cmd.length; c++) { cmd.textContent = f.cmd.slice(0, c); if (!(await wait(22, id))) return; }
          if (!(await wait(300, id))) return;
          for (var o = 0; o < f.out.length; o++) { pre.appendChild(document.createTextNode('\n')); var sp = document.createElement('span'); sp.className = f.c; sp.textContent = f.out[o]; pre.appendChild(sp); if (!(await wait(280, id))) return; }
          P[i].classList.remove('now'); if (!(await wait(600, id))) return;
        }
        if (!(await wait(4000, id))) return; play();
      })();
    }
    btn.addEventListener('click', function () { paused = !paused; btn.textContent = paused ? 'Play' : 'Pause'; btn.setAttribute('aria-label', paused ? 'Play the animation' : 'Pause the animation'); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }, { threshold: 0.3 }).observe(box); else vis = true;
    play();
  }

  A.afterRoute(function (h) {
    paintRail();
    if (h === '/') { var m = $('#main'); if (m) m.removeAttribute('data-r62'); reshape(); }
  });
  paintRail();
};
