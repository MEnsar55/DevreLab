// İnternetsiz çalışma: karma adlı dosyalar önbellekten, diğerleri önce ağdan
const C = 'devrelab-1'
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'ikon.svg', 'ornekler/index.json', 'paketler/index.json'])).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('devrelab-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const koy = r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))) } return r }
  e.respondWith(u.pathname.includes('/assets/') ? caches.match(e.request).then(m => m || fetch(e.request).then(koy)) : fetch(e.request).then(koy).catch(() => caches.match(e.request, { ignoreSearch: true }).then(m => m || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))))
})
