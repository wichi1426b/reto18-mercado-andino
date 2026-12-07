# Guion de defensa — Reto 18 (5 a 7 minutos)

## Antes de entrar al aula (10 minutos)

- [ ] Laptop cargada y **suspensión desactivada**.
- [ ] Abrir la carpeta del proyecto en VS Code y una terminal: `npm start` (déjala abierta).
- [ ] En Chrome, abrir estas pestañas: `http://localhost:3000/`, la URL publicada y los dos informes de Lighthouse.
- [ ] En la portada, pulsar **Borrar** en «Tus mediciones en vivo».
- [ ] Probar una vez `npm test` (debe terminar en **13/13**).
- [ ] Zoom del navegador y de la terminal grande, para que se vea desde atrás.

> **Cuidado con los datos móviles:** cada carga de la versión pesada descarga unos **48 MB**. Si usas tu celular como internet, haz la demo en `localhost` (la limitación de red de DevTools funciona igual) y muestra la URL publicada solo en la versión optimizada.

## Cifras para memorizar (medición oficial: 3G lenta, CPU 4×, promedio de 3 corridas)

| | Pesada | Optimizada |
|---|---:|---:|
| Datos de una visita | 46,5 MB | 427 KB (**99 % menos**) |
| Tener todas las fotos | 16 minutos | 10 segundos |
| CPU en 30 s de uso | 15,9 s | 2 s (**88 % menos**) |
| Peticiones | 549 | 29 |
| Segunda visita | 47,5 MB | 0,7 KB |
| Lighthouse | 64 / 100 | 100 / 100 |

## Demo paso a paso

### 1. El problema (40 s) — portada
«El cliente dice que las páginas actuales consumen demasiados datos y batería. Para demostrar la solución construí **la misma tienda dos veces**: mismos productos, diseño y funciones. Lo único distinto es cómo está construida.»

### 2. Preparar DevTools (30 s)
1. Abrir `…/pesada/` en una pestaña nueva.
2. `F12` → pestaña **Network** (Red).
3. Marcar **Disable cache**.
4. En el selector de red (dice *No throttling*) elegir **3G** (en versiones antiguas: *Slow 3G*).
5. Recargar con `Ctrl + R`.

### 3. Versión pesada (1 min)
- Señalar cómo la página queda en blanco y las fotos aparecen de a poco.
- Señalar la barra inferior de Network: peticiones y MB que **siguen subiendo**.
- Señalar `productos.json` repitiéndose **cada 2 segundos** y el medidor flotante.
- «Esto lo paga el usuario con su saldo y su batería.»

**No esperes a que termine**: en 3G lenta tarda unos **16 minutos**. Eso ya es la demostración.

### 4. Versión optimizada (1 min 30 s)
- Pestaña nueva → `…/optimizada/` → `F12` → Network → **Disable cache** → **3G** → `Ctrl + R`.
- Aparece en pocos segundos. Mostrar los KB totales.
- Hacer scroll: «las fotos se piden **recién cuando se van a ver**» (aparecen en Network).
- Usar la tienda: buscar `cafe`, filtrar *Textiles*, ordenar por precio, agregar al carrito, cambiar cantidad, abrir el detalle.
- **Segunda visita:** desmarcar *Disable cache*, poner *No throttling*, recargar dos veces: «casi 0 KB, todo sale de la caché».

### 5. «¿Hacen exactamente lo mismo?» (1 min)
En una terminal nueva:

```powershell
npm test -- --ver
```

«Un robot ejecuta los mismos 13 pasos en las dos y compara lo que se ve en pantalla.» Mostrar el **13/13**.

### 6. Las mediciones (1 min 30 s) — portada
- Las tres cifras grandes, los gráficos y la tabla.
- «Las medí con Playwright y el protocolo de DevTools, simulando un celular económico: 3G lenta y CPU 4 veces más lenta, 3 corridas y promedio.»
- Abrir el informe de **Lighthouse** de cada una.
- Cerrar con la batería: «El navegador no deja medir batería; uso tiempo de CPU y datos de red, que son lo que la consume.»

### 7. Cierre (20 s)
«Misma aplicación, alrededor de 99 % menos datos, mucho menos procesador, y con presupuesto cero. Está publicada y también funciona sin internet.»

## Cada optimización y por qué ahorra

| Optimización | Por qué ahorra | Dónde mostrarlo |
|---|---|---|
| AVIF/WebP en vez de JPG de 3000 px | Mejor compresión y no se envían píxeles que la pantalla no muestra. **Es el ahorro más grande**: las fotos son casi todo el peso | Network → columna *Size* |
| `srcset` / `sizes` | El celular baja la foto chica y el monitor la grande | `optimizada/src/app.js`, función `foto` |
| `width` / `height` | El navegador reserva el espacio; la página no «salta» | Lighthouse → CLS |
| `loading="lazy"` | Lo que no se ve no se descarga | Hacer scroll con Network abierto |
| `fetchpriority="high"` en el banner | La imagen principal llega primero (mejor LCP) | `optimizada/src/index.html` |
| Cero librerías | Menos descarga y, sobre todo, menos código que el procesador debe leer y ejecutar | Comparar archivos `.js` en Network |
| Iconos SVG en línea (10) | En vez de una fuente completa de miles de iconos | Código fuente de la página |
| Fuentes del sistema | 0 bytes: ya están en el equipo | Network → filtro *Font* |
| Animaciones CSS (`transform`, `opacity`) | Las hace el compositor/GPU sin ejecutar JavaScript en cada fotograma | DevTools → Performance |
| `prefers-reduced-motion` | Respeta a quien pide menos movimiento y ahorra trabajo | `animaciones.css` |
| Scroll pasivo + `requestAnimationFrame` | Un cálculo por fotograma como máximo y el scroll no se traba | `app.js` |
| Debounce y delegación de eventos | Filtra al dejar de escribir; un solo *listener* en vez de uno por tarjeta | `app.js` |
| Stock cada 60 s, solo visible, con ETag | 30 veces menos consultas; si no cambió, el servidor responde **304** sin reenviar datos. La antena descansa | Network |
| CSS en línea, JS con `defer`, minificado | Pinta antes y pesa menos | `Ctrl + U` |
| `Cache-Control: immutable` | La segunda visita no vuelve a descargar | Network → *(disk cache)* |

## Preguntas probables

**¿No hiciste la pesada mala a propósito?**
Son prácticas comunes: subir la foto tal como sale de la cámara, incluir Bootstrap y jQuery completos, consultar el servidor a cada rato. No hay bucles inútiles ni archivos de relleno.

**¿Cómo sé que los números son reales?**
Se pueden repetir ahora: `npm run medir:rapido`. Cada corrida está guardada en `resultados/resultados.json`.

**¿Por qué no mediste la batería?**
El navegador no ofrece esa medición. El consumo viene sobre todo del procesador, la pantalla y la radio. La pantalla es igual en ambas; por eso comparo CPU y datos.

**¿Qué es LCP? ¿Y FCP, TBT, CLS?**
LCP: cuándo se ve el contenido principal. FCP: cuándo aparece lo primero. TBT: tiempo en que JavaScript impide responder. CLS: cuánto se mueve la página mientras carga.

**¿Las imágenes optimizadas pierden calidad?**
Casi no se nota al tamaño en que se muestran. Abrir el detalle en ambas y comparar.

**Si usas caché de un año, ¿cómo actualizas?**
El HTML no se guarda un año: siempre se revalida. El JavaScript lleva una huella (`app.min.js?v=…`) que cambia con el contenido. Una foto nueva se publica con otro nombre.

**¿Por qué sin framework?**
Para este catálogo no hace falta. Un framework agrega peso que el usuario descarga. En un proyecto grande usaría uno, midiendo y cargando solo lo necesario.

**¿Qué aplicarías primero a una web real?**
1) Imágenes, 2) caché, 3) quitar librerías que no se usan, 4) dejar de consultar de más.

**¿De dónde sale el CO₂?**
Modelo *Sustainable Web Design* v4: GB × 0,3 kWh × 494 g CO₂e/kWh. Es una estimación.

**¿Por qué el ahorro de memoria es menor?**
Solo se mide la memoria de JavaScript. La memoria de las imágenes grandes decodificadas no entra en ese número, así que la diferencia real es mayor.

**¿Por qué Lighthouse no le da 0 a la pesada?**
El puntaje combina varias métricas. La pesada no «salta» al cargar y Lighthouse simula la CPU a partir de una laptop rápida, pero su LCP y su peso son muy malos.

**¿Cuánto costó?**
Cero: Node, Playwright, Lighthouse, Sharp, GitHub y Vercel en plan gratuito, y fotos libres de Wikimedia Commons.

**Cambia un precio ahora.**
Editar `data/productos.json`, guardar y recargar: cambia en las dos versiones.

## Plan B: falla el internet del aula

1. `npm start` → `http://localhost:3000` (funciona **sin internet**).
2. La limitación **3G** de DevTools funciona igual en local.
3. `npm test -- --ver` y `npm run medir:rapido` también funcionan sin internet.
4. Si falla el navegador o la laptop: mostrar `resultados/capturas/`, `resultados/RESULTADOS.md` y los informes `resultados/lighthouse-*.html`.
5. Lleva una copia de **toda la carpeta (incluida `node_modules`)** en una memoria USB. La otra computadora solo necesita Node.js.

### Si algo no responde

| Problema | Solución |
|---|---|
| «El puerto 3000 está ocupado» | `$env:PORT=3001; npm start` |
| La página se ve vieja | `Ctrl + Shift + R` |
| Quedó la red lenta | DevTools → Network → *No throttling*, o cerrar DevTools |
| El carrito tiene cosas de antes | DevTools → Application → *Clear site data* |
| El medidor estorba | Botón **ocultar**, o agregar `?medidor=0` a la dirección |
