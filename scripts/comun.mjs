// Utilidades compartidas por las pruebas y las mediciones.
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { iniciarServidor } from './servidor.mjs';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const tiene = (nombre) => process.argv.includes(nombre);
export const argumento = (nombre) => {
  const i = process.argv.indexOf(nombre);
  if (i >= 0) return process.argv[i + 1];
  return process.argv.find((a) => a.startsWith(`${nombre}=`))?.slice(nombre.length + 1);
};

// Usa el Google Chrome instalado; si no está, el Chromium de Playwright.
export async function abrirNavegador(opciones = {}) {
  try {
    return await chromium.launch({ channel: 'chrome', ...opciones });
  } catch {
    return chromium.launch(opciones);
  }
}

// Con --url mide el sitio publicado; sin ella levanta el servidor local.
export async function prepararSitio(url) {
  if (url) return { base: url.replace(/\/+$/, ''), cerrar: () => {}, local: false };
  const servidor = await iniciarServidor(0);
  return {
    base: `http://localhost:${servidor.address().port}`,
    cerrar: () => { servidor.closeAllConnections(); servidor.close(); },
    local: true,
  };
}
