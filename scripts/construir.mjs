// Genera optimizada/index.html y optimizada/app.min.js a partir de optimizada/src:
// CSS minificado en línea, JS minificado e iconos SVG (solo los que se usan).
import { transform } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => readFileSync(path.join(RAIZ, r), 'utf8');

const css = await transform(leer('optimizada/src/estilos.css') + leer('optimizada/src/animaciones.css'), { loader: 'css', minify: true });
const js = await transform(leer('optimizada/src/app.js'), { loader: 'js', minify: true, charset: 'utf8' });

const ICONOS = {
  solid: ['cart-shopping', 'magnifying-glass', 'plus', 'minus', 'trash', 'xmark', 'truck-fast'],
  brands: ['whatsapp', 'facebook', 'instagram'],
};
const simbolos = Object.entries(ICONOS).flatMap(([estilo, nombres]) => nombres.map((n) => {
  const svg = leer(`node_modules/@fortawesome/fontawesome-free/svgs/${estilo}/${n}.svg`);
  const viewBox = svg.match(/viewBox="([^"]+)"/)[1];
  const d = svg.match(/<path[^>]* d="([^"]+)"/)[1];
  return `<symbol id="i-${n}" viewBox="${viewBox}"><path d="${d}"/></symbol>`;
})).join('');
const sprite = `<!-- Iconos Font Awesome Free (CC BY 4.0) --><svg xmlns="http://www.w3.org/2000/svg" style="display:none">${simbolos}</svg>`;

const version = createHash('sha1').update(js.code).digest('hex').slice(0, 8);
const html = leer('optimizada/src/index.html')
  .replace(/\n\s+/g, '\n')
  .replace('/*CSS*/', () => css.code.trim())
  .replace('<!--ICONOS-->', () => sprite)
  .replace('VERSION', version);

writeFileSync(path.join(RAIZ, 'optimizada/index.html'), html);
writeFileSync(path.join(RAIZ, 'optimizada/app.min.js'), js.code);
console.log(`✔ optimizada/index.html (${(html.length / 1024).toFixed(1)} KB) y app.min.js (${(js.code.length / 1024).toFixed(1)} KB)`);
