// オフラインでも開けるようにする仕組み（ネット優先。つながらないときは保存しておいた画面を使う）
const CACHE = 'my100-v33';
const SHELL = ['./', './index.html', './config.js', './app.js', './ideas.js', './img/found.jpg', './img/hero.jpg', './img/cat_outing.jpg', './img/unknown.jpg', './img/logo.jpg', './manifest.webmanifest', './icon-192.png', './icon-512.png', './privacy.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
