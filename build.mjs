// Сборка одностраничного сайта: src/* -> index.html
// Запуск: npm run build
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

// 1. Tailwind: только реально использованные классы, минифицировано
const css = execFileSync('npx', ['tailwindcss', '-c', 'tailwind.config.js', '-i', 'src/styles.css', '--minify'], {
  cwd: new URL('.', import.meta.url), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
});
const leafletCss = read('src/leaflet.css').replace(/url\([^)]*\.png\)/g, 'none');

// 2. Данные и приложение
const dataFiles = readdirSync(new URL('src/data/', import.meta.url)).filter((f) => f.endsWith('.js')).sort();
const js = [...dataFiles.map((f) => read('src/data/' + f)), read('src/app.js')].join('\n');

// 3. Спрайт иконок Lucide: берём только те, что встречаются в коде
// иконки, имена которых заданы в таблицах (KINDS, SECTIONS, NOTE_IC, TL_IC), а не через icon('...')
const names = new Set(['sun-moon', 'landmark', 'square-parking', 'utensils', 'bed-double', 'mountain-snow', 'map', 'wallet', 'list-checks', 'octagon-alert', 'triangle-alert', 'info', 'circle-check', 'car', 'map-pin', 'star', 'shopping-cart', 'webcam', 'external-link']);
for (const m of js.matchAll(/(?:icon\(|ic:\s*)'([a-z0-9-]+)'/g)) names.add(m[1]);
let sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">';
for (const n of [...names].sort()) {
  const p = new URL(`node_modules/lucide-static/icons/${n}.svg`, import.meta.url);
  if (!existsSync(p)) throw new Error(`Нет иконки Lucide: ${n}`);
  const inner = readFileSync(p, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[^>]*>/, '').replace('</svg>', '').replace(/\s+/g, ' ').trim();
  sprite += `<symbol id="i-${n}" viewBox="0 0 24 24">${inner}</symbol>`;
}
sprite += '</svg>';

// 4. Проверка: все упомянутые фото лежат в img/
const missing = [...new Set([...js.matchAll(/img:\s*'([^']+)'/g)].map((m) => m[1]))].filter((f) => !existsSync(new URL('img/' + f, import.meta.url)));
if (missing.length) console.warn('Нет файлов фото:', missing.join(', '));

const html = read('src/template.html')
  .replace('/*__CSS__*/', () => css + '\n' + leafletCss)
  .replace('<!--__SPRITE__-->', () => sprite)
  .replace('/*__JS__*/', () => js.replace(/<\/script/gi, '<\\/script'));
writeFileSync(new URL('index.html', import.meta.url), html);

// 5. Офлайн: манифест приложения и сервис-воркер, который сохраняет сайт и все фото
const manifest = {
  name: 'Новогодние Альпы 2026–2027', short_name: 'Альпы 2027', lang: 'ru',
  start_url: './', scope: './', display: 'standalone', background_color: '#09182c', theme_color: '#09182c',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
writeFileSync(new URL('manifest.webmanifest', import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
const listDir = (dir) => readdirSync(new URL(dir, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listDir(dir + e.name + '/') : /\.(jpe?g|png|webp)$/i.test(e.name) ? [dir + e.name] : []));
const assets = [...listDir('img/'), ...listDir('icons/')].filter((f) => !/\/cand_/.test(f)).sort();
const ver = createHash('sha1').update(html).update(assets.map((f) => f + statSync(new URL(f, import.meta.url)).size).join('|')).digest('hex').slice(0, 10);
const sw = `// Сгенерировано build.mjs. Хранит сайт и фото для работы без интернета.
const V = 'alps-v${ver}';
const EXT = 'alps-ext';
const CORE = ${JSON.stringify(['./', 'index.html', 'manifest.webmanifest', ...assets])};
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
  if (/(^|\\.)(cdnjs\\.cloudflare\\.com|fonts\\.googleapis\\.com|fonts\\.gstatic\\.com)$/.test(u.hostname)) {
    e.respondWith(caches.open(EXT).then(async (c) => {
      const m = await c.match(r);
      const net = fetch(r).then((res) => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => m);
      return m || net;
    }));
  }
});
`;
writeFileSync(new URL('sw.js', import.meta.url), sw);
console.log(`sw.js: ${assets.length + 3} файлов в офлайн-кэше, версия ${ver}`);
console.log(`index.html: ${(html.length / 1024).toFixed(0)} КБ, иконок: ${names.size}`);
