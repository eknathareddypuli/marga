/* Round 60: install button, offline status, and progress transfer by code (no account). */
window.MargaR60 = function (A) {
  var $ = A.$, e = A.e;
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (ev) { ev.preventDefault(); deferred = ev; paint(); });
  window.addEventListener('appinstalled', function () { deferred = null; paint(); A.toast('MARGA is installed.'); });
  function standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function ios() { return /iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone(); }

  function installHtml() {
    if (standalone()) return '';
    if (deferred) return '<button type="button" class="btn btn-quiet" data-act="install">Install the app</button>';
    if (ios()) return '<span class="small">To install: tap Share, then Add to Home Screen.</span>';
    return '';
  }
  function paint() {
    var slot = $('#inst-slot'); if (slot) slot.innerHTML = installHtml();
    var f = $('.foot-inst'); if (f) f.innerHTML = installHtml();
  }
  A.onAct('install', function () {
    if (!deferred) return; var d = deferred; deferred = null; d.prompt();
    if (d.userChoice) d.userChoice.then(function () { paint(); });
  });

  /* base64url helpers */
  function b64(bytes) { var s = ''; for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; var s = atob(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function pipe(bytes, S) { var st = new Blob([bytes]).stream().pipeThrough(S); return new Response(st).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  var enc = new TextEncoder(), dec = new TextDecoder();
  function makeCode() {
    var json = JSON.stringify(window.__margaData());
    var bytes = enc.encode(json);
    if (typeof CompressionStream === 'function') return pipe(bytes, new CompressionStream('deflate-raw')).then(function (z) { return 'MARGA1.' + b64(z); });
    return Promise.resolve('MARGA0.' + b64(bytes));
  }
  function readCode(code) {
    code = String(code || '').replace(/\s+/g, '');
    var m = /^MARGA([01])\.([A-Za-z0-9_-]+)$/.exec(code);
    if (!m) return Promise.reject(new Error('bad'));
    var raw = unb64(m[2]);
    if (m[1] === '0') return Promise.resolve(dec.decode(raw));
    if (typeof DecompressionStream !== 'function') return Promise.reject(new Error('nodecomp'));
    return pipe(raw, new DecompressionStream('deflate-raw')).then(function (b) { return dec.decode(b); });
  }
  A.onAct('code-make', function () {
    makeCode().then(function (c) {
      var t = $('#code-out'); t.value = c; t.hidden = false; t.focus(); t.select();
      var n = $('#code-note'); n.textContent = 'Copy this code, open MARGA on your other device, go to My progress and paste it under Apply a transfer code. It holds your progress only, no account.';
      var ok = false; try { ok = navigator.clipboard && navigator.clipboard.writeText(c); } catch (x) { /* ignore */ }
      if (ok && ok.then) ok.then(function () { A.toast('Code copied.'); }, function () { /* manual copy */ });
    });
  });
  A.onAct('code-apply', function () {
    var t = $('#code-in'); if (!t || !t.value.trim()) { A.toast('Paste a transfer code first.'); return; }
    readCode(t.value).then(function (txt) { window.__margaImport(txt); t.value = ''; }, function () { A.toast('That is not a MARGA transfer code.'); });
  });

  function offlineText() {
    if (!('serviceWorker' in navigator)) return 'Offline use needs a browser with service workers.';
    return navigator.serviceWorker.controller ? 'Offline: lessons you open are saved in this browser, and the rest finishes saving in the background. The Install page shows progress.' : 'Offline copy is downloading in the background. Keep this page open for a minute on your first visit.';
  }
  function progressExtra() {
    var host = document.querySelector('.modbars'); if (!host || $('#r60-transfer')) return;
    var sec = document.createElement('div'); sec.id = 'r60-transfer';
    sec.innerHTML = '<h2 class="sub-h">Move to another device</h2><p class="small">No account needed. Make a code here and apply it on the other device. Applying merges with what is already there and never removes progress.</p>' +
      '<div class="actions"><button type="button" class="btn btn-quiet" data-act="code-make">Make a transfer code</button></div>' +
      '<label class="small" for="code-out" id="code-note"></label><textarea id="code-out" class="code-box" rows="3" readonly hidden aria-label="Your transfer code"></textarea>' +
      '<label class="small" for="code-in">Apply a transfer code</label><textarea id="code-in" class="code-box" rows="3" placeholder="Paste a code that starts with MARGA"></textarea>' +
      '<div class="actions"><button type="button" class="btn btn-quiet" data-act="code-apply">Apply code</button></div>' +
      '<h2 class="sub-h">Install and offline</h2><p class="small">' + e(offlineText()) + '</p><div class="actions" id="inst-slot">' + installHtml() + '</div>';
    var anchor = Array.prototype.filter.call(document.querySelectorAll('.sub-h'), function (h) { return h.textContent === 'Your data'; })[0];
    if (anchor) anchor.parentNode.insertBefore(sec, anchor); else host.parentNode.appendChild(sec);
  }
  A.afterRoute(function (h) {
    if (h === '/progress') progressExtra();
    var fv = $('.foot-fresh');
    if (fv && !$('.foot-inst')) fv.insertAdjacentHTML('afterend', '<p class="small foot-inst">' + installHtml() + '</p>');
    if (fv && !$('.foot-links')) fv.insertAdjacentHTML('afterend', '<p class="small foot-links"><a href="errors/">Common errors explained</a> <a href="compare/">MARGA compared with paid platforms</a></p>');
  });
  A.extraIndex.push(['Common errors explained', 'CrashLoopBackOff, OOMKilled, state lock and more', 'errors/', 'error crashloopbackoff imagepullbackoff oomkilled 502 terraform lock'],
    ['Transfer progress to another device', 'Make a code, no account', '#/progress', 'transfer sync device code progress export']);
};
