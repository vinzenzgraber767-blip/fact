/* FactLingo Service Worker – bei jeder Änderung an der App die Version erhöhen */
const CACHE = 'factlingo-v11';
const ASSETS = ['./', './index.html', './manifest.json?v=3', './icon-192.png?v=3', './icon-512.png?v=3', './apple-touch-icon.png?v=3'];
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('factlingo') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const store = (req, res) => {
  if(res && res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === self.location.origin;
  if(!own && !req.url.startsWith(PDFJS)) return; // Wikipedia, Übersetzung usw. direkt aus dem Netz

  if(req.mode === 'navigate'){ // App-Seite: erst Netz (Updates), offline aus dem Cache
    e.respondWith(fetch(req).then(res => store('./index.html', res)).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => store(req, res))));
});
