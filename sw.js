/* Jadwal Tim PHSLO service worker: menyimpan tampilan aplikasi agar cepat dibuka.
   Data jadwal TIDAK disimpan di sini; selalu diambil dari server (Apps Script). */
const VERSION = '3ec67ae36c';
const CACHE = 'jp-shell-' + VERSION;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/badge-72.png', 'icons/badge-96.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('jp-') && k !== CACHE && k !== 'jp-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // panggilan ke server (POST) tidak pernah di-cache
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    // Tampilan terbaru bila online (maks. 4 detik), versi tersimpan bila offline/lambat.
    e.respondWith((async () => {
      const cached = await caches.match('index.html');
      const net = fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); } return res; });
      if (!cached) return net;
      const timeout = new Promise(r => setTimeout(() => r(cached), 4000));
      return Promise.race([net.catch(() => cached), timeout]);
    })());
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('jp-fonts').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
// Push dari Firebase Cloud Messaging (pesan data): tampilkan di bar notifikasi.
self.addEventListener('push', e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) { p = { data: { body: e.data ? e.data.text() : '' } }; }
  const d = p.data || p, n = p.notification || {};
  const title = d.title || n.title || 'Jadwal Tim PHSLO', body = d.body || n.body || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    list.forEach(c => c.postMessage({ push: { title, body, jobId: d.jobId || '' } }));
    // Aplikasi sedang dibuka: cukup tampil di dalam aplikasi.
    if (list.some(c => c.visibilityState === 'visible' && c.focused)) return;
    return self.registration.showNotification(title, {
      body, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: d.tag || undefined,
      renotify: !!d.tag, data: { job: d.jobId || '' }, vibrate: [120, 60, 120]
    });
  }));
});
// Klik notifikasi: buka aplikasi pada jadwal terkait.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const job = e.notification.data && e.notification.data.job;
  const target = './' + (job ? '?job=' + encodeURIComponent(job) : '');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    if (open) { open.focus(); if (job) open.postMessage({ openJob: job }); return; }
    return self.clients.openWindow(target);
  }));
});
