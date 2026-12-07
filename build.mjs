// Сборка одностраничного сайта: src/* -> index.html
// Запуск: npm run build
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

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
console.log(`index.html: ${(html.length / 1024).toFixed(0)} КБ, иконок: ${names.size}`);
