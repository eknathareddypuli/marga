/* Round 65: shareable skill cards.
   A card is a 1200 by 630 picture of your own progress on one skill. It is drawn in this browser, saved as a PNG, and never uploaded.
   The name is optional and stays in this browser. The card says plainly that it is self-reported progress and not a certification. */
window.MargaR65 = function (A) {
  'use strict';
  var D = A.D, e = A.e, $ = A.$, $$ = A.$$, view = A.view;
  var SITE = 'https://' + (D.domain || 'marga.eknathalabs.com') + '/';
  var ART = window.MargaBadgeArt || { HUES: {}, SYM: {} };
  var theme = 'follow';
  function bag() { var S = A.state(); if (!S.skillcard || typeof S.skillcard !== 'object') S.skillcard = {}; return S.skillcard; }
  function clip(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1).replace(/\s+$/, '') + '...' : t; }
  function wrap(t, n) {
    var words = String(t).split(' '), lines = [], cur = '';
    words.forEach(function (w) { if ((cur + ' ' + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur); return lines;
  }
  function pal(dark, key) {
    var h = ART.HUES[key] == null ? 215 : ART.HUES[key];
    return dark
      ? { bg: '#0B1220', side: '#111B2F', ink: '#EAF0FB', text: '#CBD6E8', muted: '#9FB0CB', line: '#364A72', acc: 'hsl(' + h + ',70%,68%)', onacc: '#0B1220' }
      : { bg: '#FBF8F1', side: '#EFE9DB', ink: '#0F2547', text: '#1E2B45', muted: '#55627B', line: '#B9B09A', acc: 'hsl(' + h + ',62%,34%)', onacc: '#FFFFFF' };
  }
  function isDark() { return theme === 'follow' ? document.documentElement.getAttribute('data-theme') === 'dark' : theme === 'dark'; }
  function stats(m) {
    var total = m.lessons.length, done = m.lessons.filter(A.isDone).length;
    return { total: total, done: done, pct: total ? Math.round(done * 100 / total) : 0 };
  }
  function longDate(key) {
    var M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || ''); return x ? (+x[3]) + ' ' + M[+x[2] - 1] + ' ' + x[1] : '';
  }
  function statusWord(s) { return s.done === 0 ? 'Just starting' : s.done === s.total ? 'Skill complete' : 'In progress'; }
  /* the card as one SVG, used on screen and as the source for the PNG */
  function cardSvg(m, o) {
    o = o || {};
    var p = pal(o.dark, m.id), s = stats(m), name = (o.name || '').replace(/\s+/g, ' ').trim(), date = longDate(A.dayKey());
    var F = 'Arial, Helvetica, sans-serif', G = 'Georgia, \'Times New Roman\', serif', X = 440, t = '';
    var sym = ART.SYM[m.id] || ART.SYM.cloud || '', r = 96, cx = 190, cy = 250, R = 124, circ = 2 * Math.PI * R, sc = r * 1.25 / 24;
    var left = '<rect width="380" height="630" fill="' + p.side + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + p.line + '" stroke-width="12"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + p.acc + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (circ * s.pct / 100).toFixed(1) + ' ' + circ.toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 18) + '" fill="' + p.acc + '"/>' +
      '<g transform="translate(' + (cx - 12 * sc * 0.72) + ' ' + (cy - 12 * sc * 0.72) + ') scale(' + (sc * 0.72) + ')" fill="none" stroke="' + p.onacc + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + sym + '</g>' +
      '<text x="190" y="450" text-anchor="middle" font-family="' + G + '" font-size="64" font-weight="bold" fill="' + p.ink + '">' + s.pct + '%</text>' +
      '<text x="190" y="486" text-anchor="middle" font-family="' + F + '" font-size="18" fill="' + p.muted + '">of this skill passed</text>' +
      '<text x="190" y="524" text-anchor="middle" font-family="' + F + '" font-size="20" font-weight="bold" fill="' + p.text + '">' + statusWord(s) + '</text>';
    t += '<text x="' + X + '" y="84" font-family="' + F + '" font-size="20" fill="' + p.muted + '" letter-spacing="1">MARGA skill card</text>';
    var lines = wrap(m.title, 27).slice(0, 3), y = 142;
    lines.forEach(function (ln, i) { t += '<text x="' + X + '" y="' + (y + i * 50) + '" font-family="' + G + '" font-size="42" font-weight="bold" fill="' + p.ink + '">' + e(ln) + '</text>'; });
    y += (lines.length - 1) * 50 + 44;
    t += '<text x="' + X + '" y="' + y + '" font-family="' + F + '" font-size="22" fill="' + p.text + '">' + e(m.level) + ' level, ' + s.done + ' of ' + s.total + ' lessons passed</text>';
    var py = y + 34, per = 24, px;
    for (var i = 0; i < Math.min(m.lessons.length, 48); i++) {
      px = X + (i % per) * 30; var yy = py + Math.floor(i / per) * 30, on = A.isDone(m.lessons[i]);
      t += '<rect x="' + px + '" y="' + yy + '" width="24" height="24" rx="5" fill="' + (on ? p.acc : 'none') + '" stroke="' + (on ? p.acc : p.line) + '" stroke-width="2"/>';
    }
    var rows = Math.ceil(Math.min(m.lessons.length, 48) / per), by = py + rows * 30 + 34;
    if (name) t += '<text x="' + X + '" y="' + by + '" font-family="' + G + '" font-size="28" fill="' + p.ink + '">' + e(clip(name, 40)) + '</text>';
    t += '<text x="' + X + '" y="' + (by + (name ? 32 : 0)) + '" font-family="' + F + '" font-size="18" fill="' + p.muted + '">Progress on ' + e(date) + '</text>';
    var foot = '<line x1="40" y1="548" x2="1160" y2="548" stroke="' + p.line + '" stroke-width="1"/>' +
      '<text x="40" y="580" font-family="' + F + '" font-size="16" fill="' + p.text + '">Self-reported progress from MARGA by EknathaLabs. Not a certification, degree or qualification.</text>' +
      '<text x="40" y="606" font-family="' + F + '" font-size="16" fill="' + p.muted + '">Free, works offline and needs no sign-up: ' + e(SITE.replace('https://', '').replace(/\/$/, '')) + '</text>';
    var desc = (name ? name + ' has' : 'Progress:') + ' passed ' + s.done + ' of ' + s.total + ' lessons on ' + m.title + ' at MARGA by EknathaLabs. This is self-reported progress, not a certification.';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630" role="img" aria-labelledby="sc-t sc-d"><title id="sc-t">Skill card: ' + e(m.title) + '</title><desc id="sc-d">' + e(desc) + '</desc>' +
      '<rect width="1200" height="630" fill="' + p.bg + '"/><rect x="8" y="8" width="1184" height="614" fill="none" stroke="' + p.line + '" stroke-width="2"/>' + left + t + foot + '</svg>';
  }
  function caption(m) {
    var s = stats(m);
    return (s.done ? 'I have passed ' + s.done + ' of ' + s.total + ' lessons on ' : 'I am starting ') + m.title + ' at MARGA by EknathaLabs. It is free, works offline and needs no sign-up. ' + SITE + '#/module/' + m.id;
  }
  function head(h1, lede) { return '<section class="page-head wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/skill-cards">Skill cards</a></nav><h1>' + e(h1) + '</h1><p class="lede">' + e(lede) + '</p></section>'; }
  function drawNow(m) { var host = $('#sc-art'); if (host) host.innerHTML = cardSvg(m, { dark: isDark(), name: bag().name }); }

  A.addRoute(/^\/skill-card\/([\w-]+)$/, function (id) {
    var m = A.MOD[id];
    if (!m) { view.title = 'Not found | MARGA'; view.html = '<section class="page-head wrap"><h1>Skill not found</h1><p class="lede">That skill does not exist.</p><p><a href="#/skill-cards">Back to skill cards</a></p></section>'; view.after = null; return; }
    var s = stats(m);
    view.title = 'Skill card: ' + m.title + ' | MARGA'; view.nav = 'skillcards';
    view.html = head('Skill card: ' + m.title, 'A picture of your own progress on this skill that you can save and share. It is drawn in your browser and nothing is uploaded.') +
      '<div class="wrap sc-wrap"><div id="sc-art" class="sc-art"></div>' +
      '<div class="sc-ctl"><p class="sc-note small" id="sc-note" role="status">' + (s.done ? 'You have passed ' + s.done + ' of ' + s.total + ' lessons.' : 'You have not passed a lesson in this skill yet, so the card will say you are just starting.') + '</p>' +
      '<div class="sc-row"><label for="sc-name">Your name on the card (optional)</label><input id="sc-name" type="text" maxlength="60" autocomplete="off" value="' + e(bag().name || '') + '"><span class="small">Stays in this browser. Leave it empty to keep the card anonymous.</span></div>' +
      '<div class="sc-row"><label for="sc-theme">Card colours</label><select id="sc-theme"><option value="follow">Follow the site theme</option><option value="light">Light</option><option value="dark">Dark</option></select></div>' +
      '<div class="actions"><button type="button" class="btn btn-primary" data-act="sc-png" data-id="' + e(m.id) + '">Download PNG</button> <button type="button" class="btn" data-act="sc-share" data-id="' + e(m.id) + '">Share</button> <button type="button" class="btn btn-quiet" data-act="sc-copy" data-id="' + e(m.id) + '">Copy message</button></div>' +
      '<p class="small">The card shows self-reported progress from this browser. It is not a certification. <a href="#/module/' + e(m.id) + '">Back to the skill</a>.</p></div></div>';
    view.after = function () { var sel = $('#sc-theme'); if (sel) sel.value = theme; drawNow(m); };
  });
  A.addRoute(/^\/skill-cards$/, function () {
    view.title = 'Skill cards | MARGA'; view.nav = 'skillcards';
    var rows = A.MODS.map(function (m) { return { m: m, s: stats(m) }; }).filter(function (x) { return x.s.done > 0; }).sort(function (a, b) { return b.s.pct - a.s.pct || b.s.done - a.s.done; });
    var inner = rows.length
      ? '<ul class="sc-grid">' + rows.map(function (x) { return '<li><a href="#/skill-card/' + e(x.m.id) + '"><strong>' + e(x.m.title) + '</strong><span>' + x.s.done + ' of ' + x.s.total + ' lessons, ' + x.s.pct + '%</span></a></li>'; }).join('') + '</ul>'
      : '<p class="empty">You have not passed a lesson yet. Pass one lesson check and the skill appears here. You can also <a href="#/skill-card/linux">open a card for any skill</a> directly.</p>';
    view.html = '<section class="page-head wrap"><h1>Skill cards</h1><p class="lede">Make a shareable picture of your progress on any skill. It is drawn in your browser, saved as a PNG and never uploaded.</p></section><div class="wrap">' + inner + '</div>';
    view.after = null;
  });

  function modOf(el) { var m = A.MOD[el.getAttribute('data-id')]; return m || null; }
  function render(m, cb) {
    var svg = cardSvg(m, { dark: isDark(), name: bag().name }), img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas'); cv.width = 2400; cv.height = 1260;
      var c = cv.getContext('2d'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(img, 0, 0, cv.width, cv.height); cb(cv);
    };
    img.onerror = function () { A.toast('Your browser could not draw the card.'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function saveBlob(blob, file) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  A.onAct('sc-png', function (el) {
    var m = modOf(el); if (!m) return;
    render(m, function (cv) { cv.toBlob(function (b) { if (!b) { A.toast('Could not create the image.'); return; } saveBlob(b, 'marga-skill-card-' + m.id + '.png'); var n = $('#sc-note'); if (n) n.textContent = 'Downloaded. This card is self-reported progress, not a certification.'; A.toast('Downloaded.'); }, 'image/png'); });
  });
  A.onAct('sc-share', function (el) {
    var m = modOf(el); if (!m) return;
    render(m, function (cv) {
      cv.toBlob(function (b) {
        if (!b) { A.toast('Could not create the image.'); return; }
        var f; try { f = new File([b], 'marga-skill-card-' + m.id + '.png', { type: 'image/png' }); } catch (x) { f = null; }
        if (f && navigator.canShare && navigator.canShare({ files: [f] }) && navigator.share) { navigator.share({ files: [f], text: caption(m) }).catch(function () { /* cancelled */ }); }
        else { saveBlob(b, 'marga-skill-card-' + m.id + '.png'); A.toast('Sharing is not available here, so the picture was downloaded.'); }
      }, 'image/png');
    });
  });
  A.onAct('sc-copy', function (el) {
    var m = modOf(el); if (!m) return; var t = caption(m);
    function ok() { A.toast('Message copied.'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { A.toast('Could not copy. Select the text on the page instead.'); });
    else A.toast('Could not copy on this browser.');
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!t || t.id !== 'sc-name') return;
    bag().name = String(t.value || '').slice(0, 60); A.save();
    var m = A.MOD[(location.hash.match(/skill-card\/([\w-]+)/) || [])[1]]; if (m) drawNow(m);
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target; if (!t || t.id !== 'sc-theme') return; theme = t.value;
    var m = A.MOD[(location.hash.match(/skill-card\/([\w-]+)/) || [])[1]]; if (m) drawNow(m);
  });
  /* entry point on every skill page */
  A.afterRoute(function (h) {
    var x = /^\/module\/([\w-]+)$/.exec(h || ''); if (!x || !A.MOD[x[1]] || $('#sc-entry')) return;
    var a = '<a class="btn btn-quiet" id="sc-entry" href="#/skill-card/' + e(x[1]) + '">Make a skill card</a>', host = $('.page-head .actions');
    if (host) host.insertAdjacentHTML('beforeend', ' ' + a); else { var hd = $('#main h1'); if (hd) hd.insertAdjacentHTML('afterend', '<p class="actions">' + a + '</p>'); }
  });
  /* ---- AataKode placements: coding practice for the skills that are about writing code ---- */
  var AK = 'https://aatakode.eknathalabs.com', AKM = ['python', 'python-ops', 'go'];
  function akBox(h, p) {
    var w = document.createElement('div'); w.className = 'wrap kd-wrap'; var b = document.createElement('section'); b.className = 'kd-box ak-box'; b.setAttribute('aria-label', 'Practise coding in AataKode'); w.appendChild(b);
    b.innerHTML = '<div><h2>' + e(h) + '</h2><p>' + e(p) + '</p></div><p class="actions"><a class="btn btn-quiet" href="' + AK + '" target="_blank" rel="noopener">Open AataKode<span class="sr"> (opens in a new tab, needs a connection)</span></a></p>'; return w;
  }
  function akModule(id) {
    if (AKM.indexOf(id) < 0 || $('.ak-box')) return; var h = $('.page-head'); if (!h) return;
    h.parentNode.insertBefore(akBox('Practise the coding itself', 'AataKode is a free gamified coding site. Short challenges build the writing and reading habit that these lessons assume.'), h.nextSibling);
  }
  function akLesson(mid, id) {
    var m = A.MOD[mid]; if (AKM.indexOf(mid) < 0 || !m || m.lessons[m.lessons.length - 1] !== id || $('.ak-box')) return;
    var c = $('#cards'); if (c) c.parentNode.insertBefore(akBox('You finished this skill. Now write more code.', 'Reading is the start. AataKode gives you small challenges to practise until it feels natural.'), c);
  }
  function akTrack() {
    $$('.trk-st').forEach(function (li) {
      var a = $('a[href^="#/module/"]', li); if (!a || $('.ak-code', li)) return; var mid = a.getAttribute('href').replace('#/module/', ''); if (AKM.indexOf(mid) < 0) return;
      var n = document.createElement('p'); n.className = 'kd-code ak-code small'; n.innerHTML = 'Want more code practice? <a class="kd-link" href="' + AK + '" target="_blank" rel="noopener">Try AataKode<span class="sr"> (opens in a new tab)</span></a>.'; li.appendChild(n);
    });
  }
  A.afterRoute(function (h) {
    var m = /^\/module\/([\w-]+)$/.exec(h); if (m) akModule(m[1]);
    var l = /^\/lesson\/([\w-]+)\/([\w-]+)/.exec(h); if (l) setTimeout(function () { akLesson(l[1], l[1] + '/' + l[2]); }, 0);
    if (/^\/learning-tracks\/[\w-]+/.test(h)) akTrack();
  });
  /* ---- Hop by Hop placements: watch a packet travel. Plain links to the home page only, so a renamed journey cannot break them. ---- */
  var HH = 'https://hopbyhop.eknathalabs.com', HHM = ['networking', 'cloud-networking', 'k8s-network', 'service-mesh', 'proxies', 'cilium-ebpf', 'troubleshooting-scenarios'], HHL = ['networking', 'cloud-networking', 'k8s-network', 'linux-perf'];
  function sibRow(band) { var r = $('.sib-doors', band); if (!r) { r = document.createElement('div'); r.className = 'sib-doors'; band.appendChild(r); } return r; }
  function hhLink(text, cls) { return '<a class="' + (cls || 'kd-link') + '" href="' + HH + '" target="_blank" rel="noopener">' + e(text) + '<span class="sr"> (opens in a new tab, needs a connection)</span></a>'; }
  function hhBox(h, p) {
    var w = document.createElement('div'); w.className = 'wrap kd-wrap'; var b = document.createElement('section'); b.className = 'kd-box hh-box'; b.setAttribute('aria-label', 'See it in Hop by Hop'); w.appendChild(b);
    b.innerHTML = '<div><h2>' + e(h) + '</h2><p>' + e(p) + '</p></div><p class="actions">' + hhLink('Open Hop by Hop', 'btn btn-quiet') + '</p>'; return w;
  }
  function hhModule(id) {
    if (HHM.indexOf(id) < 0 || $('.hh-box')) return; var h = $('.page-head'); if (!h) return;
    var anchor = $('.kd-wrap', h.parentNode) || null, b = hhBox('Watch a packet travel hop by hop', 'Hop by Hop is a free viewer that steps one packet across a network and shows each rewrite. It is a simplified teaching model.');
    h.parentNode.insertBefore(b, anchor ? anchor.nextSibling : h.nextSibling);
  }
  function hhLesson(mid, id) {
    var m = A.MOD[mid]; if (HHL.indexOf(mid) < 0 || !m || m.lessons[m.lessons.length - 1] !== id || $('.hh-box')) return;
    var c = $('#cards'); if (c) c.parentNode.insertBefore(hhBox('You finished this skill. Now watch it move.', 'See a packet cross a network one hop at a time, with the checksums and address rewrites explained.'), c);
  }
  function hhTrack() {
    $$('.trk-st').forEach(function (li) {
      var a = $('a[href^="#/module/"]', li); if (!a || $('.hh-code', li)) return; var mid = a.getAttribute('href').replace('#/module/', ''); if (HHM.indexOf(mid) < 0) return;
      var n = document.createElement('p'); n.className = 'kd-code hh-code small'; n.innerHTML = 'Want to see it? ' + hhLink('Watch a packet travel in Hop by Hop') + '.'; li.appendChild(n);
    });
  }
  function hhHome() {
    var band = $('.practice-today .wrap'); if (!band || $('.hh-door', band)) return;
    var d = document.createElement('aside'); d.className = 'hh-door'; d.setAttribute('aria-labelledby', 'hh-h');
    d.innerHTML = '<div><h3 id="hh-h">See how a request really travels</h3><p>Step one packet across a network. Free and offline.</p><p>' + hhLink('Open Hop by Hop', 'btn btn-quiet') + '</p></div>'; sibRow(band).appendChild(d);
  }
  function hhTools() {
    var h = $('.page-head'); if (!h || $('.hh-note')) return;
    var p = document.createElement('p'); p.className = 'kd-code hh-note small wrap'; p.innerHTML = 'Network problem? ' + hhLink('Watch a packet travel in Hop by Hop') + ' to see where a request could stop.'; h.parentNode.insertBefore(p, h.nextSibling);
  }
  function hhGloss() {
    var host = $('#glossary-list'); if (!host || host.getAttribute('data-hh')) return; host.setAttribute('data-hh', '1');
    var IDS = ['nat', 'dns', 'cidr', 'mtu', 'tcp', 'tls', 'ttl'];
    function paint() { IDS.forEach(function (id) { var a = document.getElementById('g-' + id); if (a && !$('.hh-gl', a)) { var p = document.createElement('p'); p.className = 'hh-gl small'; p.innerHTML = 'See it move: ' + hhLink('Hop by Hop') + '.'; a.appendChild(p); } }); }
    paint(); new MutationObserver(function () { paint(); }).observe(host, { childList: true });
  }
  function hhCard(id) {
    if (HHM.indexOf(id) < 0 || $('.hh-card')) return; var n = $('#sc-note'); if (!n) return;
    var p = document.createElement('p'); p.className = 'small hh-card'; p.innerHTML = 'Next: ' + hhLink('watch a packet travel in Hop by Hop') + '.'; n.parentNode.insertBefore(p, n.nextSibling);
  }
  A.afterRoute(function (h) {
    var m = /^\/module\/([\w-]+)$/.exec(h); if (m) setTimeout(function () { hhModule(m[1]); }, 0);
    var l = /^\/lesson\/([\w-]+)\/([\w-]+)/.exec(h); if (l) setTimeout(function () { hhLesson(l[1], l[1] + '/' + l[2]); }, 0);
    if (/^\/learning-tracks\/[\w-]+/.test(h)) hhTrack();
    if (h === '/') hhHome();
    if (h === '/logs' || h === '/fixit' || h === '/runbooks') hhTools();
    if (/^\/glossary/.test(h)) setTimeout(hhGloss, 0);
    var c = /^\/skill-card\/([\w-]+)$/.exec(h); if (c) hhCard(c[1]);
  });
  /* ---- DB Encyclopedia placements: a lookup reference, linked to the home page only ---- */
  var DB = 'https://db.eknathalabs.com', DBM = ['databases', 'db-ops', 'sql-ops', 'k8s-databases', 'k8s-dr', 'data-platform', 'cloud', 'multi-cloud'], DBL = ['databases', 'db-ops', 'sql-ops', 'k8s-databases'];
  function dbLink(text, cls) { return '<a class="' + (cls || 'kd-link') + '" href="' + DB + '" target="_blank" rel="noopener">' + e(text) + '<span class="sr"> (opens in a new tab, needs a connection)</span></a>'; }
  function dbBox(h, p) {
    var w = document.createElement('div'); w.className = 'wrap kd-wrap'; var b = document.createElement('section'); b.className = 'kd-box db-box'; b.setAttribute('aria-label', 'Look it up in DB Encyclopedia'); w.appendChild(b);
    b.innerHTML = '<div><h2>' + e(h) + '</h2><p>' + e(p) + '</p></div><p class="actions">' + dbLink('Open DB Encyclopedia', 'btn btn-quiet') + '</p>'; return w;
  }
  function dbModule(id) {
    if (DBM.indexOf(id) < 0 || $('.db-box')) return; var h = $('.page-head'); if (!h) return;
    var last = $$('.kd-wrap', h.parentNode).pop();
    h.parentNode.insertBefore(dbBox('Look up any database', 'DB Encyclopedia is a free reference for database commands, comparisons and concepts. Use it next to the lessons, not instead of them.'), last ? last.nextSibling : h.nextSibling);
  }
  function dbLesson(mid, id) {
    var m = A.MOD[mid]; if (DBL.indexOf(mid) < 0 || !m || m.lessons[m.lessons.length - 1] !== id || $('.db-box')) return;
    var c = $('#cards'); if (c) c.parentNode.insertBefore(dbBox('You finished this skill. Keep a reference open.', 'Look up commands, compare databases and revisit concepts in DB Encyclopedia whenever you work with a database.'), c);
  }
  function dbTrack() {
    $$('.trk-st').forEach(function (li) {
      var a = $('a[href^="#/module/"]', li); if (!a || $('.db-code', li)) return; var mid = a.getAttribute('href').replace('#/module/', ''); if (['databases', 'db-ops', 'sql-ops', 'k8s-databases', 'data-platform'].indexOf(mid) < 0) return;
      var n = document.createElement('p'); n.className = 'kd-code db-code small'; n.innerHTML = 'Need a reference? ' + dbLink('Look it up in DB Encyclopedia') + '.'; li.appendChild(n);
    });
  }
  function dbHome() {
    var band = $('.practice-today .wrap'); if (!band || $('.db-door', band)) return;
    var d = document.createElement('aside'); d.className = 'db-door'; d.setAttribute('aria-labelledby', 'db-h');
    d.innerHTML = '<div><h3 id="db-h">Look up any database</h3><p>A reference for database commands and concepts. Free and offline.</p><p>' + dbLink('Open DB Encyclopedia', 'btn btn-quiet') + '</p></div>'; sibRow(band).appendChild(d);
  }
  function dbGloss() {
    var host = $('#glossary-list'); if (!host || host.getAttribute('data-db')) return; host.setAttribute('data-db', '1');
    var IDS = ['index', 'transaction', 'primary-key', 'replication-lag', 'connection-pooler', 'replication-slot', 'wal-archive'];
    function paint() { IDS.forEach(function (id) { var a = document.getElementById('g-' + id); if (a && !$('.db-gl', a)) { var p = document.createElement('p'); p.className = 'db-gl small'; p.innerHTML = 'Reference: ' + dbLink('DB Encyclopedia') + '.'; a.appendChild(p); } }); }
    paint(); new MutationObserver(function () { paint(); }).observe(host, { childList: true });
  }
  function dbCard(id) {
    if (['databases', 'db-ops', 'sql-ops', 'k8s-databases'].indexOf(id) < 0 || $('.db-card')) return; var n = $('#sc-note'); if (!n) return;
    var p = document.createElement('p'); p.className = 'small db-card'; p.innerHTML = 'Next: ' + dbLink('look it up in DB Encyclopedia') + '.'; n.parentNode.insertBefore(p, n.nextSibling);
  }
  A.afterRoute(function (h) {
    var m = /^\/module\/([\w-]+)$/.exec(h); if (m) setTimeout(function () { dbModule(m[1]); }, 0);
    var l = /^\/lesson\/([\w-]+)\/([\w-]+)/.exec(h); if (l) setTimeout(function () { dbLesson(l[1], l[1] + '/' + l[2]); }, 0);
    if (/^\/learning-tracks\/[\w-]+/.test(h)) dbTrack();
    if (h === '/') dbHome();
    if (/^\/glossary/.test(h)) setTimeout(dbGloss, 0);
    var c = /^\/skill-card\/([\w-]+)$/.exec(h); if (c) dbCard(c[1]);
  });
  A.extraIndex.push(['Skill cards', 'Make a shareable picture of your progress on a skill', '#/skill-cards', 'skill card share progress image png badge linkedin']);
};
