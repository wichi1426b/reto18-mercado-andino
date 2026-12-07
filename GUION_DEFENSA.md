# Guion de defensa — Reto 18

**Si tienes poco tiempo, estudia las secciones 1, 2 y 7.**

---

## 1. Lo esencial (apréndelo de memoria)

> «Me pidieron demostrar que una aplicación puede hacer **lo mismo** gastando mucho menos datos y batería. Hice una tienda, *Mercado Andino*, **dos veces**. En las dos puedes buscar, filtrar, ordenar, ver detalles y usar el carrito. La **pesada** envía fotos gigantes, librerías completas y consulta el servidor cada 2 segundos. La **optimizada** envía solo lo necesario, cuando se necesita, y lo guarda para no pedirlo otra vez. Lo medí: **99 % menos datos**».

### Tus cifras (3G lenta, procesador 4 veces más lento, promedio de 3 corridas)

| | Pesada | Optimizada | Ahorro |
|---|---:|---:|---:|
| Datos de una visita | 43,7 MB | 450 KB | **99 %** |
| Tener todas las fotos | 15 minutos | 11 segundos | **99 %** |
| Procesador en 30 s de uso | 4,6 s | 1,6 s | **66 %** |
| Peticiones al servidor | 518 | 29 | **94 %** |
| Segunda visita | 47,5 MB | 0,7 KB | **100 %** |
| Lighthouse (nota de Google) | 61 / 100 | 100 / 100 | |

---

## 2. En qué se diferencian

**Hacen lo mismo. Cambia CÓMO lo hacen.** Es como mudarse: puedes llevar la casa entera en un camión o solo lo que vas a usar en una mochila.

| Tema | Pesada | Optimizada | Qué ahorra |
|---|---|---|---|
| **Fotos** (lo más importante) | La original de 3000 px, aunque se vea chiquita. Aguayo: 1,8 MB | Copia del tamaño justo en AVIF. Aguayo: 18 a 35 KB | Datos |
| Cuándo bajan las fotos | Todas de golpe | Solo cuando las vas a ver (*lazy loading*) | Datos y tiempo |
| Librerías | 6 completas | Ninguna | Datos y procesador |
| Letras | 4 fuentes web, 20 archivos | Las que el equipo ya tiene | Datos |
| Stock | Pregunta cada **2 s**, siempre | Cada **60 s**, solo si estás mirando | Datos y batería |
| Buscador | Con cada letra borra y crea los 24 productos | Espera a que termines y solo oculta los que no coinciden | Procesador |
| Scroll | Revisa las 24 tarjetas en cada movimiento | Un cálculo por cada dibujo de pantalla | Procesador |
| Animación del contador | JavaScript, paso a paso | CSS (la hace el navegador solo) | Procesador |
| Archivos | Sin comprimir su código | Minificados (sin espacios ni nombres largos) | Datos |
| Caché | `no-store`: no guardar nada | Guardar un año | Datos en cada visita |

**¿Qué pesa más?** Las **fotos**: son casi todo el peso. Las librerías pesan cerca de 1 MB; su daño principal es que el celular tiene que leer y ejecutar ese código.

### Tres cambios en código, por si pide verlo

**Foto en la pesada** (`pesada/js/app.js`):
```html
<img src="img/aguayo.jpg">
```
**Foto en la optimizada** (`optimizada/src/app.js`, resumido):
```html
<img srcset="aguayo-320.webp 320w, aguayo-480.webp 480w, aguayo-720.webp 720w"
     loading="lazy" width="480" height="360">
```
`srcset` = «tengo estos tamaños, elige el que te sirve». `lazy` = «no la bajes hasta que se vea».

**Stock.** La primera línea es de la pesada; la segunda, de la optimizada, que además no consulta si la pestaña está oculta:
```js
setInterval(actualizarStock, 2000);
setInterval(actualizarStock, 60000);
```

**Caché** (`vercel.json`). Primero la pesada, después la optimizada:
```
Cache-Control: no-store
Cache-Control: public, max-age=31536000, immutable
```

---

## 3. Herramientas, servicios y librerías

### Con qué está hecha la tienda
**HTML, CSS y JavaScript.** Sin base de datos y sin servidor propio: los productos están en un archivo, `data/productos.json`, que usan las dos versiones.

### Librerías de la versión pesada (a propósito)

| Librería | Para qué sirve | Para qué la usa la tienda | Peso del archivo | La optimizada usa en su lugar |
|---|---|---|---|---|
| Bootstrap 5.3 | Diseños y componentes | Solo el carrusel y la ventana de detalle | 477 KB | `<dialog>` y CSS propio |
| jQuery 4.1 | Manejar la página más fácil | Buscar elementos y eventos | 253 KB | JavaScript normal |
| Lodash 4 | Utilidades para listas | Filtrar, ordenar y sumar | 533 KB | `filter`, `sort`, `reduce` |
| Moment 2 | Fechas y horas | Casi nada (una hora que ya no se muestra) | 638 KB | Funciones del navegador |
| Font Awesome 7 | Miles de iconos | Unos 10 iconos | 380 KB | Esos iconos como SVG |
| Animate.css 4 | Animaciones listas | Una sola | 93 KB | 3 líneas de CSS |

*(Peso sin comprimir. Al viajar por internet se comprimen y pesan menos.)*

**¿Por qué las usé?** «Porque así se hacen muchas webs reales: se agrega una librería completa para usar una pequeña parte. No son malas librerías; el problema es cargar todo para usar poco».

**La optimizada** no usa ninguna. Todo su código propio pesa unos **22 KB** (7 KB comprimido).

### Herramientas para construir y medir (todas gratuitas)

| Herramienta | Para qué la usé |
|---|---|
| Visual Studio Code | Escribir el código |
| Claude (asistente de IA) | Ayuda para programar |
| Node.js y npm | Ejecutar los programas y el servidor local |
| **sharp** | Crear las fotos pequeñas en AVIF y WebP a partir de las originales |
| **esbuild** | Minificar el CSS y el JavaScript |
| **Playwright** | Un robot que maneja Chrome: prueba y mide |
| **Lighthouse** | Auditoría de Google que pone nota de 0 a 100 |
| Chrome DevTools | Ver las descargas y simular la red 3G |
| Git y GitHub | Guardar el código y su historial |
| **Vercel** | Publicar la web en internet (plan gratuito) |
| Wikimedia Commons | Fotos de licencia libre (se bajaron una vez) |

**No usa APIs externas, mapas ni bases de datos.** Por eso funciona sin internet en local.

---

## 4. El panel chiquito (medidor): de dónde saca los datos

Está en `medidor/medidor.js` y es **el mismo archivo en las dos versiones**.

**No usa ningún servicio ni librería.** El navegador ya anota todo lo que descarga y hace; el panel solo le pregunta.

| Dato del panel | De dónde sale | Qué significa |
|---|---|---|
| Datos transferidos y peticiones | `PerformanceObserver` + *Resource Timing* (`transferSize`) | Cuánto bajó. Si algo vino de la caché cuenta 0 |
| Últimos 10 s | La misma lista, filtrada por hora | Si sigue gastando sin que hagas nada |
| Carga completa | *Navigation Timing* (`loadEventEnd`) | Cuándo terminó de cargar |
| LCP | `largest-contentful-paint` | Cuándo se vio lo más grande de la pantalla |
| Bloqueo por JS | *Long Tasks* | Tiempo en que la página no podía responder |
| Memoria JS | `performance.memory` (solo Chrome) | Memoria que usa el código |

Se actualiza cada segundo. El botón **ocultar** lo esconde.

> «El panel es una vista en vivo. La medición oficial la hago aparte, con el robot, y con el panel apagado para que no influya».

---

## 5. Cómo medí (la respuesta a «¿cómo sé que es cierto?»)

1. El robot (Playwright) abre cada versión como un **celular económico**: pantalla de 360 px, red **3G lenta** (400 kbps) y procesador **4 veces más lento**.
2. Cuenta los datos con el **protocolo de DevTools** de Chrome (el mismo de F12).
3. Carga la página, baja hasta el final, la usa 30 segundos y la vuelve a visitar.
4. Repite **3 veces** y saca el promedio.

**¿Por qué los números cambian entre herramientas?** Cada una simula condiciones distintas. Mi medición usa 3G lenta (400 kbps); Lighthouse simula una red más rápida. Por eso su LCP es menor. En las dos gana la optimizada.

**Batería:** el navegador no deja medirla. Uso lo que la gasta: **procesador** y **datos** (la antena).

**CO₂:** es una **estimación** (modelo *Sustainable Web Design*): GB × 0,3 kWh × 494 g.

---

## 6. La demo en vivo (5 a 7 minutos)

### Antes de entrar
- [ ] Laptop cargada, cargador a mano y vestimenta formal.
- [ ] Terminal en VS Code: `npm start` y dejarla abierta.
- [ ] Pestañas: `http://localhost:3000` y https://reto18-mercado-andino.vercel.app
- [ ] Probar `npm test` (debe decir **13/13**).

> Cada visita a la pesada baja unos **47 MB**. Con datos de tu celular, usa `localhost` para la pesada.

### Pasos

1. **Presenta (30 s).** Tu nombre, CI, Reto 18 y el problema. La portada no los muestra: **dilos en voz alta**.
2. **Muestra que son iguales (1 min).** Abre las dos tiendas. Busca `cafe`, agrega al carrito, abre un detalle.
3. **Pesada con DevTools (1 min).** `F12` → **Network** → marcar **Disable cache** → red **3G** → `Ctrl+R`. Señala los MB subiendo y `productos.json` repitiéndose cada 2 segundos. No esperes: tardaría 15 minutos, y eso es la demostración.
4. **Optimizada con DevTools (1 min).** Mismos pasos. Aparece en segundos. Haz scroll: las fotos se piden recién al verlas.
5. **Segunda visita (30 s).** Desmarca *Disable cache*, red *No throttling*, recarga dos veces: casi 0 KB.
6. **Paridad (1 min).** `npm test -- --ver` → **13/13**.
7. **Resultados (1 min).** Portada: cifras y gráficos. Si pide el detalle, abre `http://localhost:3000/resultados/RESULTADOS.md` (tabla completa). Luego los informes Lighthouse:
   - `http://localhost:3000/resultados/lighthouse-pesada.html`
   - `http://localhost:3000/resultados/lighthouse-optimizada.html`
8. **Cierre (20 s).** «La misma aplicación, 99 % menos datos y menos trabajo para el procesador. Eso es menos gasto de saldo y de batería para el usuario».

---

## 7. Preguntas probables

**¿Qué hiciste para que sea más rápida?**
«No le agregué nada: le quité peso y trabajo innecesario. Fotos del tamaño justo, sin librerías, pocas consultas y caché».

**¿No hiciste la pesada mala a propósito?**
«Usa errores comunes y reales: subir la foto tal como sale de la cámara, cargar librerías completas y consultar el servidor a cada rato. No tiene bucles inútiles ni archivos de relleno».

**¿Cómo sé que hacen lo mismo?**
«El robot ejecuta 13 pasos en las dos y compara lo que se ve. Puedo correrlo ahora».

**¿Se pierde calidad en las fotos?**
«Al tamaño en que se muestran casi no se nota. Abramos el detalle en las dos».

**¿Qué es AVIF / WebP?**
«Formatos de imagen modernos que comprimen mejor que JPG. AVIF es el que más comprime; WebP queda de respaldo».

**¿Qué es la caché? ¿Y si cambias algo?**
«El navegador guarda una copia para no bajarla otra vez. La página principal siempre se revisa; el JavaScript lleva un código de versión que cambia cuando cambia su contenido. Una foto nueva se publica con otro nombre».

**¿Qué es LCP, FCP y CLS?**
«LCP: cuándo se ve lo principal. FCP: cuándo aparece lo primero. CLS: cuánto salta la página al cargar».

**¿Qué librería usaste en la optimizada?**
«Ninguna. El navegador ya hace todo lo que necesitaba».

**¿Entonces las librerías son malas?**
«No. El problema es cargar una completa para usar muy poco».

**¿Recomiendas hacer así las páginas web?**
«Las buenas prácticas sí, siempre: optimizar imágenes, usar caché, cargar lo que se ve y no consultar de más. Hacerlo sin librerías conviene en sitios pequeños y medianos, como un catálogo».

**¿Y en un sistema grande?**
«Usaría un framework (React, Vue o Angular) porque ordena el código de un equipo, pero cargando solo lo que cada pantalla necesita. Para datos en tiempo real usaría WebSockets: el servidor avisa cuando hay un cambio, en vez de preguntar cada rato. Y mediría antes y después».

**¿Qué aplicarías primero a una web lenta?**
«1) Imágenes. 2) Caché. 3) Quitar lo que no se usa. 4) Reducir las consultas».

**¿Qué limitaciones tiene tu trabajo?**
«La red y el celular son simulados, no un equipo real. La batería no se mide directamente. La memoria que muestro es solo la de JavaScript. Es un catálogo sin pagos ni base de datos».

**¿Cuánto costó?**
«Cero».

**¿Usaste inteligencia artificial?**
«Sí, usé Claude como asistente para programar; las reglas del reto permiten cualquier herramienta. Yo revisé, hice cambios y puedo explicar cómo funciona».

**Cambia un precio ahora.**
Abre `data/productos.json`, cambia el número de `"precio"`, guarda y recarga: cambia en las dos.

---

## 8. Plan B

| Problema | Solución |
|---|---|
| No hay internet | `npm start` → `http://localhost:3000`. La red 3G de DevTools funciona igual |
| Puerto ocupado | `$env:PORT=3001; npm start` |
| La página se ve vieja | `Ctrl + Shift + R` |
| La red quedó lenta | DevTools → *No throttling*, o cerrar DevTools |
| Carrito con cosas viejas | DevTools → Application → *Clear site data* |
| Falla la laptop | Llevar la carpeta completa en USB (la otra PC necesita Node.js) y mostrar `resultados/capturas/` |
