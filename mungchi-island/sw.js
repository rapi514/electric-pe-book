// 뭉치섬 — 오프라인 캐싱 서비스워커.
// 앱 셸(HTML·매니페스트·아이콘)을 설치 시 캐시한다.
// 화면(index.html)은 network-first라 온라인일 때 새 버전이 즉시 반영되고,
// 그 밖의 정적 파일은 stale-while-revalidate로 캐시를 바로 주면서 뒤에서 갱신한다.
const CACHE = 'mungchi-island-pwa-v2';
const SHELL = [
  './', './index.html', './manifest.json', './icon-192.png', './icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.indexOf('mungchi-island-') === 0 && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
const BASE = new URL('./', self.location).pathname;

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(BASE) !== 0) return;

  if (req.mode === 'navigate') {
    // 온라인이면 새 화면을 받아 캐시를 갱신하고, 오프라인이면 캐시로 연다(?stove=1·?lang= 등 쿼리는 무시)
    e.respondWith(fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(r => r || caches.match('./index.html'))
      .then(r => r || caches.match('./'))));
    return;
  }

  // stale-while-revalidate: 캐시가 있으면 즉시 돌려주고 백그라운드에서 새 파일로 갱신
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    });
    if (hit) {
      e.waitUntil(net.catch(() => {}));
      return hit;
    }
    return net.catch(() => caches.match('./index.html'));
  }));
});
