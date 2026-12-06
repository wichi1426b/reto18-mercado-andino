// Servidor local sin dependencias: funciona sin internet y aplica los mismos
// encabezados de cache que vercel.json, además de compresión y ETag.
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.ico': 'image/x-icon',
};
const COMPRIMIBLES = new Set(['.html', '.css', '.js', '.json', '.md', '.svg', '.ttf']);

function reglas() {
  const config = JSON.parse(readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8'));
  return config.headers.map((r) => ({ re: new RegExp(`^${r.source}$`), headers: r.headers }));
}

const comprimidos = new Map();

export function iniciarServidor(puerto = 3000) {
  const REGLAS = reglas();
  const servidor = createServer((req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let ruta = decodeURIComponent(url.pathname);
      let archivo = path.join(RAIZ, ruta);
      const relativo = path.relative(RAIZ, archivo);
      const prohibido = relativo.startsWith('..') || path.isAbsolute(relativo) ||
        relativo.split(path.sep).some((p) => p === 'node_modules' || p.startsWith('.'));
      if (prohibido) { res.writeHead(404).end('No encontrado'); return; }

      let info = statSync(archivo);
      if (info.isDirectory()) {
        if (!ruta.endsWith('/')) { res.writeHead(308, { Location: ruta + '/' + url.search }).end(); return; }
        archivo = path.join(archivo, 'index.html');
        info = statSync(archivo);
      }

      const ext = path.extname(archivo).toLowerCase();
      const cabeceras = {
        'Content-Type': TIPOS[ext] ?? 'application/octet-stream',
        'Cache-Control': 'public, max-age=0, must-revalidate',
      };
      for (const r of REGLAS) {
        if (r.re.test(ruta)) for (const h of r.headers) cabeceras[h.key] = h.value;
      }

      const sinCache = cabeceras['Cache-Control'] === 'no-store';
      const etag = `"${createHash('sha1').update(`${info.size}-${info.mtimeMs}`).digest('base64url')}"`;
      if (!sinCache) {
        cabeceras.ETag = etag;
        if (req.headers['if-none-match'] === etag) { res.writeHead(304, cabeceras).end(); return; }
      }

      let cuerpo;
      const acepta = req.headers['accept-encoding'] ?? '';
      const codificacion = !COMPRIMIBLES.has(ext) ? null
        : /\bbr\b/.test(acepta) ? 'br' : /\bgzip\b/.test(acepta) ? 'gzip' : null;
      if (codificacion) {
        const clave = `${codificacion}:${archivo}:${etag}`;
        cuerpo = comprimidos.get(clave);
        if (!cuerpo) {
          const original = readFileSync(archivo);
          cuerpo = codificacion === 'br' ? brotliCompressSync(original) : gzipSync(original);
          comprimidos.set(clave, cuerpo);
        }
        cabeceras['Content-Encoding'] = codificacion;
        cabeceras.Vary = 'Accept-Encoding';
      } else {
        cuerpo = readFileSync(archivo);
      }
      cabeceras['Content-Length'] = cuerpo.length;
      res.writeHead(200, cabeceras);
      res.end(req.method === 'HEAD' ? undefined : cuerpo);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No encontrado');
    }
  });
  return new Promise((resolver, rechazar) => {
    servidor.once('error', rechazar);
    servidor.listen(puerto, () => resolver(servidor));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const puerto = Number(process.env.PORT ?? 3000);
  iniciarServidor(puerto)
    .then(() => console.log(`\n  Mercado Andino listo en  http://localhost:${puerto}\n  (Ctrl+C para detener)\n`))
    .catch((e) => {
      console.error(e.code === 'EADDRINUSE'
        ? `El puerto ${puerto} está ocupado. Cierre la otra ventana o use:  $env:PORT=3001; npm start`
        : e);
      process.exit(1);
    });
}
