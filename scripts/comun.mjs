// Utilidades compartidas por las pruebas y las mediciones.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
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

// En Windows impide que la PC se suspenda mientras se mide (arruinaría los tiempos).
// El permiso se libera solo cuando termina este programa.
export function evitarSuspension() {
  if (process.platform !== 'win32') return;
  const orden = `Add-Type -Name P -Namespace W -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'; ` +
    `[W.P]::SetThreadExecutionState([uint32]'0x80000003') | Out-Null; Wait-Process -Id ${process.pid}`;
  spawn('powershell.exe', ['-NoProfile', '-EncodedCommand', Buffer.from(orden, 'utf16le').toString('base64')],
    { stdio: 'ignore', windowsHide: true }).unref();
}
