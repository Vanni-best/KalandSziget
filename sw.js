/* Offline mód. Az oldal: előbb hálózat (friss verzió), ha nincs net, a mentett példány.
   A hangok: előbb a mentett példány – ezek sosem változnak. */
const SHELL = 'kaland-sziget-shell-v4', SOUND = 'kaland-sziget-hang-v1';
const FILES = ['./', './index.html', './css/style.css?v=4', './js/data.js?v=4', './js/levels.js?v=4', './js/audio.js?v=4', './js/fox.js?v=4', './js/app.js?v=4', './manifest.webmanifest', './icons/fox.svg', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kaland-sziget-') && k !== SHELL && k !== SOUND).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  if (u.pathname.includes('/audio/') && u.pathname.endsWith('.mp3')) {
    e.respondWith(caches.open(SOUND).then(c => c.match(r).then(hit => hit || fetch(r).then(x => { if (x.ok && x.status === 200) c.put(r, x.clone()).catch(() => {}); return x; }))));
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => {
    const net = fetch(r).then(x => { if (x.ok) c.put(r, x.clone()); return x; });
    const late = new Promise(ok => setTimeout(ok, 4000)).then(() => c.match(r, {ignoreSearch: true})).then(hit => hit || net);
    return Promise.race([net, late]).catch(() => c.match(r, {ignoreSearch: true}).then(hit => hit || (r.mode === 'navigate' ? c.match('./index.html') : Response.error())));
  }));
});
