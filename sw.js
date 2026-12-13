// オフラインでも遊べるようにするための Service Worker（ネット優先、だめならキャッシュ）
importScripts('js/version.js');
const CACHE = 'puchipuchi-' + self.APP_VERSION;
const FILES = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'js/version.js', 'js/samples.js', 'js/songs.js', 'js/audio.js', 'js/storage.js', 'js/app.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    // ブラウザのキャッシュを使わず、毎回サーバーに新しいか確かめる（更新がすぐ届くように）
    fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => {
        if (res.ok && !url.search) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
