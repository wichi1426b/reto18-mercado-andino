// Ejecuta Lighthouse (perfil móvil) en ambas versiones y guarda los informes HTML.
//   npm run lighthouse
//   npm run lighthouse -- --url https://...
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { RAIZ, prepararSitio, argumento } from './comun.mjs';
import { generarInforme } from './informe.mjs';

const SALIDA = path.join(RAIZ, 'resultados');
mkdirSync(SALIDA, { recursive: true });
const sitio = await prepararSitio(argumento('--url'));
const resumen = { fecha: new Date().toISOString() };

for (const version of ['pesada', 'optimizada']) {
  console.log(`Lighthouse: ${version}…`);
  const perfil = path.join(tmpdir(), `lh-${version}-${Date.now()}`);
  mkdirSync(perfil, { recursive: true });
  const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new'], userDataDir: perfil });
  try {
    const { lhr, report } = await lighthouse(`${sitio.base}/${version}/?medidor=0`, {
      port: chrome.port,
      output: 'html',
      onlyCategories: ['performance'],
      maxWaitForLoad: 120000,
      locale: 'es',
      logLevel: 'error',
    });
    writeFileSync(path.join(SALIDA, `lighthouse-${version}.html`), report);
    const valor = (id) => lhr.audits[id]?.numericValue ?? null;
    resumen[version] = {
      puntaje: Math.round(lhr.categories.performance.score * 100),
      fcp: valor('first-contentful-paint'),
      lcp: valor('largest-contentful-paint'),
      tbt: valor('total-blocking-time'),
      cls: valor('cumulative-layout-shift'),
      bytes: valor('total-byte-weight'),
    };
    console.log(`  rendimiento: ${resumen[version].puntaje}/100`);
  } finally {
    try { await chrome.kill(); } catch { /* Windows a veces tarda en soltar el perfil */ }
    try { rmSync(perfil, { recursive: true, force: true }); } catch { /* se borra luego */ }
  }
}
sitio.cerrar();
writeFileSync(path.join(SALIDA, 'lighthouse.json'), JSON.stringify(resumen, null, 2));
generarInforme();
console.log('✔ Informes en resultados/lighthouse-pesada.html y lighthouse-optimizada.html');
process.exit(0);
