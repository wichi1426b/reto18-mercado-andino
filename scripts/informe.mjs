// Genera resultados/RESULTADOS.md a partir de resultados.json y lighthouse.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ } from './comun.mjs';

const kb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(2)} MB` : `${(b / 1024).toFixed(1)} KB`);
const seg = (ms) => (ms == null ? 'no terminó' : ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`);
const num = (n) => String(Math.round(n * 10) / 10);
const gramos = (g) => `${g.toFixed(3)} g`;

export const FILAS = [
  ['bytesTotal', 'Datos totales de una visita', kb],
  ['peticionesTotal', 'Peticiones totales', num],
  ['bytesCarga', 'Datos hasta que termina de cargar', kb],
  ['tiempoCarga', 'Tiempo de carga (evento load)', seg],
  ['tiempoCompleto', 'Tiempo hasta tener todas las fotos', seg],
  ['fcp', 'Primer contenido visible (FCP)', seg],
  ['lcp', 'Contenido principal visible (LCP)', seg],
  ['tbt', 'Tiempo bloqueado por JavaScript', seg],
  ['cpuScript30s', 'CPU en scripts durante 30 s de uso', seg],
  ['cpuTarea30s', 'CPU total durante 30 s de uso', seg],
  ['bytesExtra30s', 'Datos extra durante 30 s de uso', kb],
  ['peticionesExtra30s', 'Peticiones extra durante 30 s de uso', num],
  ['memoria', 'Memoria JavaScript usada', kb],
  ['bytesSegundaVisita', 'Datos en la segunda visita', kb],
  ['co2', 'CO₂ estimado por visita', gramos],
];

export const ahorro = (pesada, optimizada) =>
  (pesada > 0 && optimizada != null ? Math.round((1 - optimizada / pesada) * 1000) / 10 : null);

const leer = (nombre) => {
  const ruta = path.join(RAIZ, 'resultados', nombre);
  return existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : null;
};

export function generarInforme() {
  const medicion = leer('resultados.json');
  const faro = leer('lighthouse.json');
  const lineas = ['# Resultados de las mediciones', ''];
  if (medicion) {
    const { perfil, versiones } = medicion;
    lineas.push(
      `- Fecha: ${new Date(medicion.fecha).toLocaleString('es-BO')}`,
      `- Sitio medido: ${medicion.origen}`,
      `- Red emulada: ${perfil.red}`,
      `- CPU: ${perfil.cpu}× más lenta · Pantalla: ${perfil.pantalla}`,
      `- Corridas por versión: ${perfil.corridas} (se muestra el promedio)`, '',
      '| Medición | Pesada | Optimizada | Ahorro |', '|---|---:|---:|---:|',
    );
    for (const [clave, nombre, formato] of FILAS) {
      const a = versiones.pesada.promedio[clave];
      const b = versiones.optimizada.promedio[clave];
      const pct = ahorro(a, b);
      lineas.push(`| ${nombre} | ${formato(a)} | ${formato(b)} | ${pct == null ? '—' : `${pct} %`} |`);
    }
    lineas.push('', 'CO₂: modelo Sustainable Web Design v4 (0,3 kWh por GB × 494 gCO₂e/kWh).', '',
      'La batería no se puede medir desde el navegador: el tiempo de CPU y los datos de red son los indicadores usados.', '');
  }
  if (faro) {
    lineas.push('## Lighthouse (móvil)', '', '| Métrica | Pesada | Optimizada |', '|---|---:|---:|',
      `| Puntaje de rendimiento | ${faro.pesada.puntaje} / 100 | ${faro.optimizada.puntaje} / 100 |`,
      `| LCP | ${seg(faro.pesada.lcp)} | ${seg(faro.optimizada.lcp)} |`,
      `| Total Blocking Time | ${seg(faro.pesada.tbt)} | ${seg(faro.optimizada.tbt)} |`,
      `| Peso total | ${kb(faro.pesada.bytes)} | ${kb(faro.optimizada.bytes)} |`, '',
      'Informes completos: `lighthouse-pesada.html` y `lighthouse-optimizada.html`.', '');
  }
  writeFileSync(path.join(RAIZ, 'resultados', 'RESULTADOS.md'), lineas.join('\n'));
}
