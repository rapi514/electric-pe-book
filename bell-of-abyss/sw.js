// 심연의 종 (통합 다국어판) — 오프라인 캐싱 서비스워커.
// 앱 셸(다섯 언어 HTML, 매니페스트, 아이콘)은 설치 시 캐시하고,
// BGM·더빙 오디오는 처음 요청될 때 캐시한다. 화면별로 캐시해 오프라인에서도 언어판을 그대로 연다.
const CACHE = 'bell-of-abyss-multi-v11';
const SHELL = [
  './', './index.html', './en.html', './ja.html', './zh.html', './zht.html',
  './manifest.json',
  './icon-192.png', './icon-512.png', './icon-192-maskable.png', './icon-512-maskable.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => (k.indexOf('bell-of-abyss-') === 0 || k.indexOf('abyss-bell-') === 0) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // 온라인이면 새 화면을 받아 해당 주소 그대로 캐시에 갱신하고, 오프라인이면 캐시로 연다
    e.respondWith(fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); const key = url.pathname; caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')).then(r => r || caches.match('./'))));
    return;
  }
  const isAudio = /\/audio\/(bgm|voice)\//.test(url.pathname) || /\.mp3$/i.test(url.pathname);
  if (isAudio) {
    // 오디오는 캐시 우선, 없으면 내려받아 저장(첫 요청 이후 오프라인 재생)
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      });
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    if (hit) return hit;
    return fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    });
  }));
});
