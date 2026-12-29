// Copia locale dell'app, per aprirla anche senza rete. Cambia V quando cambiano i file in vendor/.
const V = 'bollette2-v2';
const FILE = ['./', 'app.css', 'manifest.json', 'js/app.js', 'js/tema.js', 'js/dati.js', 'js/lettura.js', 'js/pdf-testo.js', 'js/archivio.js',
  'vendor/chart.js', 'vendor/mega.js', 'vendor/pdf.mjs', 'vendor/pdf.worker.mjs', 'vendor/archivo.woff2', 'icone/icona-192.png', 'icone/icona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('bollette2-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // MEGA passa senza toccarlo
  if (u.pathname.includes('/vendor/')) { e.respondWith(caches.open(V).then(c => c.match(r)).then(m => m || fetch(r))); return; }
  // app: prima la rete, così gli aggiornamenti arrivano subito; senza rete la copia locale
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.open(V).then(c => c.match(r, { ignoreSearch: true }).then(m => m || c.match('./')))));
});
