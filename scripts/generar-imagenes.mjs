// Toma las fotos originales (pesada/img) y genera las versiones optimizadas
// en AVIF y WebP, con varios anchos para srcset. El resultado se guarda en el
// repositorio: el sitio publicado no necesita ningún paso de compilación.
import sharp from 'sharp';
import { readdirSync, mkdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGEN = path.join(RAIZ, 'pesada', 'img');
const DESTINO = path.join(RAIZ, 'optimizada', 'img');
const forzar = process.argv.includes('--forzar');

const ANCHOS_PRODUCTO = [320, 480, 720, 960];
const ANCHOS_BANNER = [480, 800, 1200, 1600];

mkdirSync(DESTINO, { recursive: true });
let bytesOrigen = 0;
let bytesDestino = 0;

for (const nombre of readdirSync(ORIGEN).filter((f) => f.endsWith('.jpg'))) {
  const base = nombre.replace(/\.jpg$/, '');
  const entrada = path.join(ORIGEN, nombre);
  bytesOrigen += statSync(entrada).size;
  const anchos = base.startsWith('hero') ? ANCHOS_BANNER : ANCHOS_PRODUCTO;
  for (const ancho of anchos) {
    for (const [formato, opciones] of [['avif', { quality: 48 }], ['webp', { quality: 70 }]]) {
      const salida = path.join(DESTINO, `${base}-${ancho}.${formato}`);
      if (forzar || !existsSync(salida)) {
        await sharp(entrada).resize({ width: ancho }).toFormat(formato, opciones).toFile(salida);
      }
      bytesDestino += statSync(salida).size;
    }
  }
  console.log('Listo:', base);
}

console.log(`\nOriginales: ${(bytesOrigen / 1e6).toFixed(1)} MB`);
console.log(`Todas las variantes optimizadas: ${(bytesDestino / 1e6).toFixed(1)} MB (el navegador descarga solo una por foto)`);
