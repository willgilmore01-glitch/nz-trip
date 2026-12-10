// NZ Trip – keeps the app working with no signal. Build 202612101731
const V = 'nz-trip-files-202612101731', IMG = 'nz-trip-photos-v2';
const CORE = ['./', './index.html', './data.json', './detail.json', './manifest.webmanifest', './nz-trip.ics', './photos.json', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^nz-trip-/.test(k) && k !== V && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const late = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // the app's own files: fresh when there's signal, the saved copy when there isn't (or it's too slow)
    e.respondWith((async () => {
      const c = await caches.open(V);
      try { const n = await late(fetch(r, {cache: 'no-cache'}), 5000); if (n && n.ok) c.put(r, n.clone()).catch(() => {}); return n; }
      catch (_) {
        const hit = (await c.match(r, {ignoreSearch: true})) || (r.mode === 'navigate' ? await c.match('./index.html') : null) || (await caches.match(r, {ignoreSearch: true}));
        return hit || new Response('You have no signal and this part of the app isn’t saved yet.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }
  if (u.hostname === 'upload.wikimedia.org') {
    // species photos: the saved copy first, so they show with no signal
    e.respondWith((async () => {
      const c = await caches.open(IMG); const hit = await c.match(r.url);
      if (hit) return hit;
      const n = await fetch(r); try { await c.put(r.url, n.clone()); } catch (_) {} return n;
    })());
  }
});
