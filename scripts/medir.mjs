// Mediciones reales con Playwright + Chrome DevTools Protocol.
//   npm run medir                         3 corridas con 3G lenta y CPU 4x (tarda ~1 hora por la versión pesada)
//   npm run medir:rapido                  1 corrida sin limitar la red (~2 minutos, para la demo en vivo)
//   npm run medir -- --url https://...    mide el sitio publicado
//   npm run medir -- --corridas 1 --solo optimizada
//   npm run medir -- --continuar          retoma una medición interrumpida
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, abrirNavegador, prepararSitio, argumento, tiene, evitarSuspension } from './comun.mjs';
import { FILAS, ahorro, generarInforme } from './informe.mjs';

const rapido = tiene('--rapido');
const corridas = Number(argumento('--corridas') ?? (rapido ? 1 : 3));
const solo = argumento('--solo');
const VERSIONES = solo ? [solo] : ['pesada', 'optimizada'];

const RED_3G = { offline: false, latency: 400, downloadThroughput: 400_000 / 8, uploadThroughput: 400_000 / 8 };
const SIN_LIMITE = { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
const CPU = 4;
const PANTALLA = { width: 360, height: 780 };
const TIEMPO_MAXIMO = 60 * 60 * 1000;

const reloj = () => new Date().toLocaleTimeString('es-BO', { hour12: false });
const avisar = (m) => console.log(`  [${reloj()}] ${m}`);

// Registra todas las descargas según el protocolo de DevTools.
function registrarRed(cdp) {
  const peticiones = new Map();
  cdp.on('Network.requestWillBeSent', (e) => {
    if (!e.request.url.startsWith('data:')) peticiones.set(e.requestId, { url: e.request.url, bytes: 0, fin: false });
  });
  cdp.on('Network.dataReceived', (e) => {
    const p = peticiones.get(e.requestId);
    if (p) p.bytes += e.encodedDataLength;
  });
  const terminar = (e) => {
    const p = peticiones.get(e.requestId);
    if (!p) return;
    p.fin = true;
    if (e.encodedDataLength != null) p.bytes = Math.max(p.bytes, e.encodedDataLength);
  };
  cdp.on('Network.loadingFinished', terminar);
  cdp.on('Network.loadingFailed', terminar);
  return {
    foto: () => ({
      bytes: [...peticiones.values()].reduce((s, p) => s + p.bytes, 0),
      peticiones: peticiones.size,
      descargadas: [...peticiones.values()].filter((p) => p.bytes > 0).length,
    }),
    pendientes: () => [...peticiones.values()].filter((p) => !p.fin && !p.url.includes('productos.json')).length,
    vaciar: () => peticiones.clear(),
  };
}

const metricas = async (cdp) => Object.fromEntries(
  (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));

async function recorrer(pagina) {
  const alto = await pagina.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= alto; y += 400) {
    await pagina.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y);
    await pagina.waitForTimeout(120);
  }
}

async function esperarRed(pagina, red) {
  const limite = Date.now() + TIEMPO_MAXIMO;
  let quieta = 0;
  while (quieta < 3 && Date.now() < limite) {
    await pagina.waitForTimeout(700);
    quieta = red.pendientes() === 0 ? quieta + 1 : 0;
  }
}

// 30 segundos de uso real: buscar, filtrar, ordenar, usar el carrito y mirar.
async function usar(pagina) {
  const fin = Date.now() + 30000;
  await pagina.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }));
  await pagina.locator('#buscar').pressSequentially('cafe', { delay: 200 });
  await pagina.waitForTimeout(1500);
  await pagina.fill('#buscar', '');
  await pagina.selectOption('#categoria', 'Textiles');
  await pagina.waitForTimeout(1500);
  await pagina.selectOption('#categoria', '');
  await pagina.selectOption('#orden', 'asc');
  await pagina.waitForTimeout(1500);
  await pagina.locator('.ma-agregar').first().click();
  await pagina.click('#abrir-carrito');
  await pagina.waitForTimeout(1500);
  await pagina.click('#cerrar-carrito');
  await pagina.waitForTimeout(Math.max(0, fin - Date.now()));
}

async function medirUna(navegador, url) {
  const contexto = await navegador.newContext({
    viewport: PANTALLA, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-BO',
  });
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(TIEMPO_MAXIMO);
  await pagina.addInitScript(() => {
    window.__m = { lcp: 0, tbt: 0 };
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__m.lcp = e.startTime; }))
      .observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__m.tbt += Math.max(0, e.duration - 50); }))
      .observe({ type: 'longtask', buffered: true });
  });
  const cdp = await contexto.newCDPSession(pagina);
  const red = registrarRed(cdp);
  await cdp.send('Network.enable');
  await cdp.send('Performance.enable');
  await cdp.send('Network.emulateNetworkConditions', rapido ? SIN_LIMITE : RED_3G);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });

  // 1) Primera carga
  await pagina.goto(url, { waitUntil: 'load', timeout: TIEMPO_MAXIMO });
  await pagina.waitForTimeout(1000);
  const carga = red.foto();
  const tiempos = await pagina.evaluate(() => ({
    tiempoCarga: performance.getEntriesByType('navigation')[0].loadEventEnd,
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
    ...window.__m,
  }));
  avisar(`cargó en ${(tiempos.tiempoCarga / 1000).toFixed(1)} s (${(carga.bytes / 1048576).toFixed(2)} MB)`);

  // 2) Recorrer toda la página (dispara las imágenes diferidas)
  await pagina.waitForSelector('.ma-card');
  await recorrer(pagina);
  await esperarRed(pagina, red);
  const tiempoCompleto = (await pagina.evaluate(() => performance.now())) - 2100; // menos la espera de confirmación

  // 3) 30 segundos de uso
  const antesRed = red.foto();
  const antesCpu = await metricas(cdp);
  await usar(pagina);
  const despuesRed = red.foto();
  const despuesCpu = await metricas(cdp);
  const tbt = await pagina.evaluate(() => window.__m.tbt);
  avisar('terminaron los 30 s de uso');

  // 4) Segunda visita (aquí solo importan los datos, así que sin limitar la red)
  await pagina.goto('about:blank');
  await cdp.send('Network.emulateNetworkConditions', SIN_LIMITE);
  red.vaciar();
  await pagina.goto(url, { waitUntil: 'load' });
  await pagina.waitForSelector('.ma-card');
  await recorrer(pagina);
  await esperarRed(pagina, red);
  const segunda = red.foto();
  await contexto.close();

  return {
    bytesCarga: carga.bytes,
    peticionesCarga: carga.peticiones,
    tiempoCarga: tiempos.tiempoCarga,
    tiempoCompleto,
    fcp: tiempos.fcp,
    lcp: tiempos.lcp,
    tbt,
    bytesExtra30s: despuesRed.bytes - antesRed.bytes,
    peticionesExtra30s: despuesRed.peticiones - antesRed.peticiones,
    bytesTotal: despuesRed.bytes,
    peticionesTotal: despuesRed.peticiones,
    cpuScript30s: (despuesCpu.ScriptDuration - antesCpu.ScriptDuration) * 1000,
    cpuTarea30s: (despuesCpu.TaskDuration - antesCpu.TaskDuration) * 1000,
    cpuScriptTotal: despuesCpu.ScriptDuration * 1000,
    cpuTareaTotal: despuesCpu.TaskDuration * 1000,
    memoria: despuesCpu.JSHeapUsedSize,
    bytesSegundaVisita: segunda.bytes,
    peticionesSegundaVisita: segunda.descargadas,
    // Sustainable Web Design v4: 0,3 kWh/GB (GB = 10^9) × 494 gCO2e/kWh
    co2: (despuesRed.bytes / 1e9) * 0.3 * 494,
  };
}

const promediar = (lista) => Object.fromEntries(
  Object.keys(lista[0]).map((k) => [k, lista.reduce((s, c) => s + c[k], 0) / lista.length]));

const sitio = await prepararSitio(argumento('--url'));
const navegador = await abrirNavegador();
console.log(`\nMidiendo ${sitio.base}  ·  ${rapido ? 'sin limitar la red (modo rápido)' : '3G lenta'} · CPU ${CPU}x · ${corridas} corrida(s)`);
if (!rapido && VERSIONES.includes('pesada')) console.log('La versión pesada tarda cerca de 16 minutos por corrida en 3G lenta. Eso es parte del resultado.');

// Cada corrida se guarda apenas termina, para no perderla si algo se interrumpe.
const PARCIAL = path.join(RAIZ, 'resultados', 'parcial.json');
mkdirSync(path.join(RAIZ, 'resultados'), { recursive: true });
const hechas = tiene('--continuar') && existsSync(PARCIAL) ? JSON.parse(readFileSync(PARCIAL, 'utf8')) : {};
evitarSuspension();

const versiones = {};
for (const version of VERSIONES) {
  const lista = hechas[version] ?? [];
  hechas[version] = lista;
  for (let i = lista.length + 1; i <= corridas; i++) {
    console.log(`\n${version} — corrida ${i}/${corridas}`);
    lista.push(await medirUna(navegador, `${sitio.base}/${version}/?medidor=0`));
    if (!rapido) writeFileSync(PARCIAL, JSON.stringify(hechas));
  }
  versiones[version] = { promedio: promediar(lista), corridas: lista };
}
await navegador.close();
sitio.cerrar();

const salida = {
  fecha: new Date().toISOString(),
  origen: sitio.local ? 'servidor local (mismos encabezados que en producción)' : sitio.base,
  perfil: {
    red: rapido ? 'sin limitar (modo rápido)' : '3G lenta: 400 kbps y 400 ms de latencia',
    cpu: CPU, pantalla: `${PANTALLA.width}×${PANTALLA.height} a 2x (celular económico)`, corridas,
  },
  versiones,
};

if (!solo) {
  console.log('\n' + 'Medición'.padEnd(40) + 'Pesada'.padStart(14) + 'Optimizada'.padStart(14) + 'Ahorro'.padStart(10));
  for (const [clave, nombre, formato] of FILAS) {
    const a = versiones.pesada.promedio[clave];
    const b = versiones.optimizada.promedio[clave];
    console.log(nombre.padEnd(40) + formato(a).padStart(14) + formato(b).padStart(14) + `${ahorro(a, b) ?? '—'} %`.padStart(10));
  }
}

mkdirSync(path.join(RAIZ, 'resultados'), { recursive: true });
// El modo rápido y las mediciones parciales no reemplazan la medición oficial.
const archivo = rapido || solo ? 'resultados-rapido.json' : 'resultados.json';
writeFileSync(path.join(RAIZ, 'resultados', archivo), JSON.stringify(salida, null, 2));
if (archivo === 'resultados.json') {
  rmSync(PARCIAL, { force: true });
  generarInforme();
}
console.log(`\nOK: Guardado en resultados/${archivo}`);
