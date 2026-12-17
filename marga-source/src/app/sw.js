'use strict';
/* Versioned precache. Each release has its own cache, so a cached file always matches the release it belongs to.
   Install saves only the core and is quick. The rest is saved in the background (and on demand as it is used),
   so a first visit on a slow phone is not blocked by tens of megabytes. */
const CACHE = 'marga-{{VER}}';
const CORE = {{CORE}};
const REST = {{REST}};
let warming = null;

function put(c, url) {
  return fetch(new Request(url, { cache: 'reload' })).then((res) => { if (!res || !res.ok) throw new Error(url); return c.put(url, res); });
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => put(c, u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function status() {
  return caches.open(CACHE).then((c) => c.keys()).then((ks) => {
    const have = new Set(ks.map((r) => new URL(r.url).pathname));
    const need = CORE.concat(REST).map((u) => new URL(u, self.registration.scope).pathname);
    return { type: 'status', total: need.length, cached: need.filter((p) => have.has(p)).length, warming: !!warming };
  });
}
function tell(msg) { return self.clients.matchAll().then((cs) => cs.forEach((c) => c.postMessage(msg))); }

/* Save the remaining files a few at a time. A failure is skipped and retried on the next call. */
function warm() {
  if (warming) return warming;
  warming = caches.open(CACHE).then((c) => c.keys().then((ks) => {
    const have = new Set(ks.map((r) => new URL(r.url).pathname));
    const todo = REST.filter((u) => !have.has(new URL(u, self.registration.scope).pathname));
    let i = 0;
    const worker = () => i >= todo.length ? Promise.resolve() : put(c, todo[i++]).catch(() => null).then(worker);
    return Promise.all([worker(), worker(), worker(), worker()]);
  })).then(() => status()).then((s) => tell(s)).catch(() => null).then(() => { warming = null; });
  return warming;
}

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'warm') event.waitUntil(warm());
  if (d.type === 'status') event.waitUntil(status().then((s) => event.source && event.source.postMessage(s)));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit; /* versioned: the copy is the one that shipped with this release */
      return fetch(req).then((res) => {
        if (res && res.ok && !/^bytes/.test(req.headers.get('range') || '')) c.put(req, res.clone());
        return res;
      }).catch(() => {
        if (req.mode === 'navigate') {
          const p = new URL(req.url).pathname.replace(/index\.html$/, '');
          const scope = new URL(self.registration.scope).pathname;
          return p === scope ? c.match('index.html') : c.match('offline.html');
        }
        return Response.error();
      });
    }))
  );
});
