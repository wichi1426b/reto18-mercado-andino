// Ejecuta los MISMOS pasos en las dos versiones y comprueba que el resultado es idéntico.
// Uso:  npm test                       (servidor local automático)
//       npm test -- --url https://...  (sitio publicado)
//       npm test -- --ver              (mostrando el navegador, ideal para la defensa)
import { isDeepStrictEqual } from 'node:util';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, abrirNavegador, prepararSitio, argumento, tiene } from './comun.mjs';

const VERSIONES = ['pesada', 'optimizada'];
const CAPTURAS = path.join(RAIZ, 'resultados', 'capturas');
mkdirSync(CAPTURAS, { recursive: true });

const textos = (pagina, selector) => pagina.$$eval(selector, (els) =>
  els.filter((e) => e.offsetParent !== null).map((e) => e.textContent.trim().replace(/\s+/g, ' ')));
const texto = async (pagina, selector) => (await pagina.textContent(selector)).trim().replace(/\s+/g, ' ');
const pausa = (pagina, ms = 500) => pagina.waitForTimeout(ms);

async function estadoGrid(p) {
  return {
    resultados: await texto(p, '#resultados'),
    nombres: await textos(p, '.ma-card-nombre'),
    precios: await textos(p, '.ma-card .ma-precio'),
  };
}
async function estadoCarrito(p) {
  return {
    contador: await texto(p, '#contador'),
    productos: await textos(p, '.ma-item-nombre'),
    cantidades: await textos(p, '.ma-item-cant'),
    subtotales: await textos(p, '.ma-item-sub'),
    total: await texto(p, '#total'),
  };
}

// Cada paso devuelve lo que se ve en pantalla. "esperado" verifica que además sea correcto.
const PASOS = [
  ['Carga inicial: 24 productos con foto, categoría, precio y stock', async (p) => ({
    ...(await estadoGrid(p)),
    categorias: await textos(p, '.ma-card .ma-categoria'),
    stock: await textos(p, '.ma-card .ma-stock'),
  }), (r) => r.nombres.length === 24],
  ['Mismos textos fijos (menú, banner, pie)', async (p) => ({
    menu: await textos(p, '.ma-menu a'),
    banner: await textos(p, '.ma-hero-texto > *'),
    titulo: await texto(p, '#productos h2'),
    pie: (await textos(p, '.ma-footer p')).filter((t) => !t.startsWith('Stock actualizado')),
  }), (r) => r.banner.length === 2],
  ['Buscar "cafe" (sin tilde)', async (p) => {
    await p.fill('#buscar', ''); await p.locator('#buscar').pressSequentially('cafe', { delay: 60 }); await pausa(p);
    return estadoGrid(p);
  }, (r) => r.nombres.length === 2],
  ['Buscar algo que no existe', async (p) => {
    await p.fill('#buscar', 'zzzz'); await pausa(p); return estadoGrid(p);
  }, (r) => r.resultados === 'No se encontraron productos.' && r.nombres.length === 0],
  ['Filtrar categoría "Textiles"', async (p) => {
    await p.fill('#buscar', ''); await p.selectOption('#categoria', 'Textiles'); await pausa(p); return estadoGrid(p);
  }, (r) => r.nombres.length === 6],
  ['Ordenar por precio: menor a mayor', async (p) => {
    await p.selectOption('#categoria', ''); await p.selectOption('#orden', 'asc'); await pausa(p); return estadoGrid(p);
  }, (r) => r.precios[0] === 'Bs 12.00' && r.precios.at(-1) === 'Bs 850.00'],
  ['Ordenar por precio: mayor a menor', async (p) => {
    await p.selectOption('#orden', 'desc'); await pausa(p); return estadoGrid(p);
  }, (r) => r.precios[0] === 'Bs 850.00' && r.precios.at(-1) === 'Bs 12.00'],
  ['Agregar al carrito (Quinua x2, Charango x1)', async (p) => {
    await p.selectOption('#orden', ''); await pausa(p);
    await p.click('.ma-card[data-id="3"] .ma-agregar');
    await p.click('.ma-card[data-id="3"] .ma-agregar');
    await p.click('.ma-card[data-id="4"] .ma-agregar');
    await p.click('#abrir-carrito'); await pausa(p);
    return estadoCarrito(p);
  }, (r) => r.contador === '3' && r.total === 'Bs 926.00'],
  ['Cambiar cantidad (+1 Charango, −1 Quinua)', async (p) => {
    await p.click('.ma-item[data-id="4"] .ma-mas');
    await p.click('.ma-item[data-id="3"] .ma-menos'); await pausa(p);
    return estadoCarrito(p);
  }, (r) => r.contador === '3' && r.total === 'Bs 1738.00'],
  ['Quitar un producto del carrito', async (p) => {
    await p.click('.ma-item[data-id="3"] .ma-quitar'); await pausa(p);
    const r = await estadoCarrito(p);
    await p.click('#cerrar-carrito'); await pausa(p);
    return r;
  }, (r) => r.total === 'Bs 1700.00' && r.productos.length === 1],
  ['Abrir el detalle haciendo clic en la foto', async (p) => {
    await p.click('.ma-card[data-id="8"] .ma-card-foto');
    await p.waitForSelector('#detalle-nombre', { state: 'visible' }); await pausa(p, 700);
    return {
      nombre: await texto(p, '#detalle-nombre'),
      categoria: await texto(p, '#detalle-categoria'),
      descripcion: await texto(p, '#detalle-desc'),
      precio: await texto(p, '#detalle-precio'),
      stock: await texto(p, '#detalle-stock'),
    };
  }, (r) => r.nombre === 'Máscara de diablada' && r.precio === 'Bs 260.00'],
  ['Agregar desde el detalle y cerrarlo', async (p) => {
    await p.click('#detalle-agregar');
    await p.click('#cerrar-detalle');
    await p.waitForSelector('#detalle-nombre', { state: 'hidden' }); await pausa(p);
    return estadoCarrito(p);
  }, (r) => r.contador === '3' && r.total === 'Bs 1960.00'],
  ['El carrito se conserva al recargar (localStorage)', async (p) => {
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.ma-card'); await pausa(p);
    return estadoCarrito(p);
  }, (r) => r.contador === '3' && r.total === 'Bs 1960.00'],
];

const sitio = await prepararSitio(argumento('--url'));
const navegador = await abrirNavegador({ headless: !tiene('--ver'), slowMo: tiene('--ver') ? 250 : 0 });
const resultados = {};
const errores = {};

for (const version of VERSIONES) {
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-BO' });
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(90000);
  errores[version] = [];
  pagina.on('pageerror', (e) => errores[version].push(e.message));
  pagina.on('console', (m) => { if (m.type() === 'error') errores[version].push(m.text()); });

  console.log(`\nProbando versión ${version}…`);
  await pagina.goto(`${sitio.base}/${version}/?medidor=0`, { waitUntil: 'domcontentloaded' });
  await pagina.waitForSelector('.ma-card');
  await pausa(pagina, 2000);
  await pagina.screenshot({ path: path.join(CAPTURAS, `${version}-inicio.png`) });

  resultados[version] = [];
  for (const [nombre, accion] of PASOS) {
    try {
      resultados[version].push(await accion(pagina));
    } catch (e) {
      resultados[version].push({ error: e.message.split('\n')[0] });
    }
    process.stdout.write('.');
  }
  await pagina.click('#abrir-carrito'); await pausa(pagina);
  await pagina.screenshot({ path: path.join(CAPTURAS, `${version}-carrito.png`) });
  await contexto.close();
}

await navegador.close();
sitio.cerrar();

let fallos = 0;
const filas = PASOS.map(([nombre, , esperado], i) => {
  const [a, b] = VERSIONES.map((v) => resultados[v][i]);
  const igual = isDeepStrictEqual(a, b);
  const correcto = !a.error && !b.error && esperado(a) && esperado(b);
  const bien = igual && correcto;
  if (!bien) {
    fallos++;
    console.log(`\nFALLA: ${nombre}\n  pesada:     ${JSON.stringify(a)}\n  optimizada: ${JSON.stringify(b)}`);
  }
  return { nombre, bien };
});

console.log('\n\nPARIDAD pesada vs optimizada\n');
filas.forEach((f, i) => console.log(`  ${f.bien ? 'OK   ' : 'FALLA'} ${String(i + 1).padStart(2)}. ${f.nombre}`));
for (const v of VERSIONES) {
  if (errores[v].length) { fallos++; console.log(`\nErrores de consola en ${v}:\n  ${errores[v].join('\n  ')}`); }
}
console.log(fallos ? `\nFALLA: ${fallos} problema(s)` : `\nOK: ${filas.length}/${filas.length} pasos idénticos y correctos, sin errores de consola.`);

writeFileSync(path.join(RAIZ, 'resultados', 'PARIDAD.md'), [
  '# Prueba de paridad: pesada vs optimizada', '',
  `Fecha: ${new Date().toLocaleString('es-BO')}`, '',
  '| # | Paso (ejecutado en ambas versiones) | Resultado idéntico |', '|---|---|---|',
  ...filas.map((f, i) => `| ${i + 1} | ${f.nombre} | ${f.bien ? 'Sí' : 'NO'} |`), '',
].join('\n'));

process.exit(fallos ? 1 : 0);
