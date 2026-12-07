// Сгенерировано build.mjs. Хранит сайт и фото для работы без интернета.
const V = 'alps-v323aa8380a';
const EXT = 'alps-ext';
const CORE = ["./","index.html","manifest.webmanifest","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","img/aosta.jpg","img/bard.jpg","img/bellinzona.jpg","img/belmonte.jpg","img/borgo-bard.jpg","img/campiglia.jpg","img/capodanno.jpg","img/ceresole.jpg","img/cervinia.jpg","img/chamonix.jpg","img/champorcher.jpg","img/cioccolata.jpg","img/cluses.jpg","img/gotthard.jpg","img/gruyeres.jpg","img/hero.jpg","img/ivrea.jpg","img/luzern.jpg","img/noasca.jpg","img/panino.jpg","img/pasticcio.jpg","img/piamprato.jpg","img/pila.jpg","img/polenta.jpg","img/risotto.jpg","img/skyway.jpg","img/tartiflette.jpg","img/tunnel.jpg","img/turin.jpg","img/vevey.jpg"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== V && k !== EXT).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = (ms) => new Promise((_, rej) => setTimeout(rej, ms));
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (r.mode === 'navigate') {
    // свежая страница, если сеть отвечает за 4 секунды, иначе сохранённая
    e.respondWith(Promise.race([fetch(r), timeout(4000)]).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put('index.html', copy)); }
      return res;
    }).catch(() => caches.match('index.html')));
    return;
  }
  if (u.origin === location.origin) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then((m) => m || fetch(r)));
    return;
  }
  // Leaflet и шрифты: из кэша, а в фоне обновляем
  if (/(^|\.)(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {
    e.respondWith(caches.open(EXT).then(async (c) => {
      const m = await c.match(r);
      const net = fetch(r).then((res) => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => m);
      return m || net;
    }));
  }
});
