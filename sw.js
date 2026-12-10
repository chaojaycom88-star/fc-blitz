// 오프라인 실행용 서비스 워커: 처음 열 때 게임 파일을 저장해 두고,
// 인터넷이 되면 항상 새 파일을 받아 저장본을 갱신한다 (그래서 수정 후 버전 번호를 올릴 필요 없음).
const CACHE = 'fc-blitz';
const FILES = ['./', 'index.html', 'sheet.js', 'stand.js', 'venue.js', 'play.html', 'manifest.webmanifest', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
