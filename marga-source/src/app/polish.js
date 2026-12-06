/* Round 59: freshness (reviewed date, What changed), the 3-question path picker, the phone Continue bar,
   the Library tabs, the route fade and "Go to" entries for search. */
window.MargaPolish = function (A) {
  var D = A.D, e = A.e, $ = A.$, $$ = A.$$, F = D.fresh || { reviewed: '', changes: [] };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function mon(d) { var m = /^(\d{4})-(\d{2})/.exec(d || ''); return m ? MON[+m[2] - 1] + ' ' + m[1] : ''; }
  function day(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? +m[3] + ' ' + MON[+m[2] - 1] + ' ' + m[1] : ''; }
  function calm() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* search: "Go to" entries */
  A.extraIndex.push(
    ['Continue learning', 'Open your next lesson', '#/progress', 'continue resume next lesson'],
    ['Find my path', 'Three questions, then a plan', '#/find-my-path', 'path role quiz start'],
    ['Placement check', 'Skip what you already know', '#/placement', 'placement test skip level'],
    ['Real Linux labs', 'A real machine in your browser', '#/linux', 'lab linux vm terminal'],
    ['What changed', 'Corrections and updates to the lessons', '#/changes', 'changelog updates outdated fresh reviewed'],
    ['My progress', 'Streak, badges and what is done', '#/progress', 'progress streak badges']);

  /* What changed */
  A.addRoute(/^\/changes$/, function () {
    var v = A.view; v.title = 'What changed: MARGA'; v.nav = '';
    v.html = '<section class="band"><div class="wrap narrow"><h1>What changed</h1><p class="lede">Tools move fast. When a lesson goes out of date, it is corrected and listed here. Content last reviewed ' + e(day(F.reviewed)) + '.</p>' +
      '<ol class="chg">' + (F.changes || []).map(function (c) { return '<li><time datetime="' + e(c.d) + '">' + e(day(c.d)) + '</time><h2>' + e(c.t) + '</h2><p>' + e(c.n) + '</p></li>'; }).join('') + '</ol>' +
      '<p class="small">Spotted something out of date? Tell us through the contact page.</p></div></section>';
  });

  /* quiz */
  var QS = [
    { k: 'goal', q: 'What do you want to be doing in a year?' },
    { k: 'exp', q: 'How much IT experience do you have?', o: [['new', 'None yet', 'Start from the first stage.'], ['some', 'A year or two', 'Take the placement check to skip what you know.'], ['pro', 'Three years or more', 'Take the placement check, then go straight to the gaps.']] },
    { k: 'hrs', q: 'How many hours a week can you give?', o: [['2', '2 hours', ''], ['5', '5 hours', ''], ['10', '10 hours or more', '']] }
  ];
  var qz = { i: 0, a: {} };
  function quizHtml() {
    var tiles = $$('.rq .role'), q = QS[qz.i];
    var opts;
    if (qz.i === 0) opts = tiles.map(function (b) { return [b.getAttribute('data-id'), $('strong', b).textContent, ($('em', b) || {}).textContent || '']; });
    else opts = q.o;
    return '<div class="rq-quiz-in"><p class="rq-step small">Question ' + (qz.i + 1) + ' of 3</p><p class="rq-q" id="rq-q">' + e(q.q) + '</p>' +
      '<div role="radiogroup" aria-labelledby="rq-q" class="rq-opts">' + opts.map(function (o) { return '<button type="button" role="radio" aria-checked="false" class="rq-opt" data-act="rq-pick" data-v="' + e(o[0]) + '"><strong>' + e(o[1]) + '</strong>' + (o[2] ? '<em>' + e(o[2]) + '</em>' : '') + '</button>'; }).join('') + '</div></div>';
  }
  function resultHtml() {
    var p = A.PATH[qz.a.goal]; if (!p) return '';
    var pp = A.pathProgress(p), hrs = +qz.a.hrs || 5, wk = Math.max(1, Math.round(pp.minutes / 60 / hrs));
    var ex = QS[1].o.filter(function (o) { return o[0] === qz.a.exp; })[0];
    return '<div class="rq-quiz-in" role="status"><p class="rq-step small">Your plan</p><p class="rq-q">' + e(p.title) + ': ' + A.plural(pp.total, 'lesson') + ', about ' + wk + (wk === 1 ? ' week' : ' weeks') + ' at ' + hrs + ' hours a week.</p>' +
      '<p>' + e(ex ? ex[2] : '') + '</p><p class="actions"><button type="button" class="btn btn-primary" data-act="rq-go">Start this path</button>' +
      (qz.a.exp !== 'new' ? '<a class="btn btn-quiet" href="#/placement">Take the placement check</a>' : '') + '<button type="button" class="btn btn-quiet" data-act="rq-reset">Start again</button></p></div>';
  }
  function paintQuiz() { var box = $('#rq-quiz'); if (!box) return; box.innerHTML = qz.i < 3 ? quizHtml() : resultHtml(); var f = $('.rq-opt, .btn-primary', box); if (f && box.getAttribute('data-moved')) f.focus(); box.setAttribute('data-moved', '1'); }
  A.onAct('rq-open', function (el) {
    var box = $('#rq-quiz'); if (!box) return; var open = box.hidden; box.hidden = !open; el.setAttribute('aria-expanded', open);
    if (open) { qz = { i: 0, a: {} }; box.removeAttribute('data-moved'); paintQuiz(); }
  });
  A.onAct('rq-pick', function (el) { qz.a[QS[qz.i].k] = el.getAttribute('data-v'); qz.i++; paintQuiz(); });
  A.onAct('rq-reset', function () { qz = { i: 0, a: {} }; paintQuiz(); });
  A.onAct('rq-go', function () {
    var b = $('.rq .role[data-id="' + qz.a.goal + '"]'); if (b) b.click();
    setTimeout(function () { var p = A.PATH[qz.a.goal], n = p && A.nextInPath(p); location.hash = qz.a.exp !== 'new' ? '/placement' : (n ? A.hrefLesson(n).replace(/^#/, '') : '/path/' + qz.a.goal); }, 30);
  });
  function mountQuiz() {
    if (!$('.rq') || $('#rq-quiz')) return;
    var line = $('.role-info'); if (!line) return;
    line.insertAdjacentHTML('beforebegin', '<p class="rq-help"><button type="button" class="btn btn-quiet" data-act="rq-open" aria-expanded="false" aria-controls="rq-quiz">Not sure? Answer 3 questions</button></p><div id="rq-quiz" class="rq-quiz" hidden></div>');
  }

  /* Library tabs: tools, cheat sheets, interview in one strip */
  function mountLibrary() {
    if ($('.library')) return;
    var heads = { 'Tools you can use in the browser': 'Tools', 'A cheat sheet for every tool': 'Cheat sheets', 'Prepare for the interview': 'Interview' };
    var secs = $$('main section.band, #main section.band').filter(function (s) { var h = $('h2', s); return h && heads[h.textContent.trim()]; });
    if (secs.length < 3) return;
    var host = document.createElement('section'); host.className = 'band alt library'; host.setAttribute('aria-labelledby', 'lib-h');
    host.innerHTML = '<div class="wrap"><div class="band-head"><h2 id="lib-h">Everything else in the library</h2><p>Browser tools, printable cheat sheets and interview answers.</p></div><div role="tablist" class="tabs lib-tabs" aria-label="Library"></div><div class="lib-panels"></div></div>';
    var tl = $('.lib-tabs', host), pn = $('.lib-panels', host);
    secs.forEach(function (s, i) {
      var name = heads[$('h2', s).textContent.trim()], id = 'lib-' + i;
      tl.insertAdjacentHTML('beforeend', '<button type="button" role="tab" class="tab' + (i ? '' : ' on') + '" id="' + id + '-t" aria-controls="' + id + '" aria-selected="' + (i === 0) + '" tabindex="' + (i ? -1 : 0) + '">' + e(name) + '</button>');
      var d = document.createElement('div'); d.id = id; d.setAttribute('role', 'tabpanel'); d.setAttribute('aria-labelledby', id + '-t'); d.hidden = i !== 0;
      var w = $('.wrap', s); $('h2', w).className = 'sr'; d.appendChild(w); pn.appendChild(d);
    });
    secs[0].parentNode.insertBefore(host, secs[0]); secs.forEach(function (s) { s.remove(); });
    function pick(t) { $$('.tab', tl).forEach(function (b) { var on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#' + b.getAttribute('aria-controls')).hidden = !on; }); }
    tl.addEventListener('click', function (ev) { var t = ev.target.closest('.tab'); if (t) pick(t); });
    tl.addEventListener('keydown', function (ev) {
      var tabs = $$('.tab', tl), i = tabs.indexOf(document.activeElement); if (i < 0) return;
      var n = ev.key === 'ArrowRight' ? (i + 1) % tabs.length : ev.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : ev.key === 'Home' ? 0 : ev.key === 'End' ? tabs.length - 1 : -1;
      if (n >= 0) { ev.preventDefault(); tabs[n].focus(); pick(tabs[n]); }
    });
  }

  /* phone Continue bar: shows once the hero buttons scroll away */
  var io = null;
  function mountBar() {
    var old = $('#cbar'); if (old) old.remove(); if (io) { io.disconnect(); io = null; }
    var cta = $('.hero-copy .actions .btn-primary'); if (!cta || !window.IntersectionObserver) return;
    var href = cta.getAttribute('href') || '#/'; var label = cta.textContent.trim();
    var bar = document.createElement('div'); bar.id = 'cbar'; bar.className = 'cbar'; bar.hidden = true;
    bar.innerHTML = '<a class="btn btn-primary" href="' + e(href) + '">' + e(label) + '</a>';
    document.body.appendChild(bar);
    io = new IntersectionObserver(function (en) { bar.hidden = en[0].isIntersecting || window.scrollY < 200; }, { threshold: 0 });
    io.observe(cta);
  }
  function dropBar() { var b = $('#cbar'); if (b) b.remove(); if (io) { io.disconnect(); io = null; } }

  /* footer and lesson stamp */
  function stamp() {
    var fv = $('.foot-ver'); if (fv && !$('.foot-fresh')) fv.insertAdjacentHTML('afterend', '<p class="small foot-fresh">Content reviewed ' + e(mon(F.reviewed)) + '. <a href="#/changes">What changed</a></p>');
    var m = $('.lesson-head .meta'); if (m && !$('.fresh', m)) m.insertAdjacentHTML('beforeend', '<span class="fresh" title="Commands and versions were checked against current releases">Reviewed ' + e(mon(F.reviewed)) + '</span>');
  }

  /* route fade */
  function fade() { var m = $('#main'); if (!m || calm()) return; m.classList.remove('rt-in'); void m.offsetWidth; m.classList.add('rt-in'); }

  A.afterRoute(function (h) {
    stamp(); fade();
    if (h === '/') { mountQuiz(); mountLibrary(); if (matchMedia('(max-width: 720px)').matches) mountBar(); else dropBar(); } else dropBar();
  });
};
