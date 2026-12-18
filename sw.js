// 독서 스킬트리 서비스 워커: 앱 설치(공유 대상 등록)와 오프라인 화면 캐시
const CACHE = 'rst-v10';
const SHELL = ['./', 'index.html', 'app.css', 'config.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  ...['core', 'store', 'tree', 'notes', 'reader', 'features', 'data', 'shelf', 'quick', 'groups', 'tabs', 'main'].map(f => `js/${f}.js`)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 같은 주소의 화면 파일만 캐시: 네트워크 우선, 끊기면 캐시
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(u.pathname === '/' || u.search ? './' : e.request, copy)); }
      return r;
    }).catch(() => caches.match(u.search ? './' : e.request).then(r => r || caches.match('./')))
  );
});
