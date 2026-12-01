const V = 'estudos-v3';
const ARQUIVOS = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/store.js', 'js/ui.js', 'js/ai.js',
  'js/music.js', 'js/music-data.js', 'js/english.js', 'js/english-data.js', 'js/bible.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;

  // Fontes do Google: cache primeiro (ficam disponíveis offline depois da 1ª vez)
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(
      caches.open(V).then(c => c.match(r).then(m => m ||
        fetch(r).then(res => { c.put(r, res.clone()); return res; }).catch(() => Response.error())))
    );
    return;
  }

  if (u.origin !== location.origin) return;

  // Arquivos do app: rede primeiro (pega atualizações); offline usa o cache
  e.respondWith(
    fetch(r)
      .then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./')))
  );
});
