// 成鶏データ：電波がなくても画面を開けるようにする（アプリ本体を端末に保存）
// 画面を更新したときは、下の CACHE の数字（v1 → v2）を変えると、確実に入れ替わります。
const CACHE = 'seito-data-v17';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'image002.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => /^seito-data-v\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 端末に保存したものを先に出し、電波があれば裏で新しい版に更新する
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;   // 他アプリとGoogleへの通信には触らない
  // Online navigation uses the newest app; offline navigation keeps the cached shell.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req,{cache:'no-store'}).then(res=>{
      if(res && res.ok){const copy=res.clone();return caches.open(CACHE).then(c=>c.put('index.html',copy)).catch(()=>{}).then(()=>res);}
      return res;
    }).catch(()=>caches.open(CACHE).then(c=>c.match('index.html'))));
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true })).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit || caches.open(CACHE).then(c => c.match('index.html')));
      return hit || net;
    })
  );
});
