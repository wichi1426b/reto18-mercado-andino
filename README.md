# Reto 18 — Mercado Andino: versión pesada vs. optimizada

**William Joel Ramos Barriga · CI 12813751 · Ingeniería de Sistemas**

> **Problema:** «Las páginas y sistemas actuales son tan pesados que consumen una cantidad absurda de datos y batería».
> **Solución:** la misma aplicación construida dos veces, con mediciones técnicas reales que demuestran cuánto se ahorra.

## Qué contiene

| Dirección | Qué es |
|---|---|
| `/` | Portada: explicación, tabla comparativa, gráficos, Lighthouse y mediciones en vivo |
| `/pesada/` | La tienda construida con malas prácticas habituales |
| `/optimizada/` | La **misma** tienda con buenas prácticas |

Las dos tiendas tienen: banner con carrusel, 24 productos, buscador, filtro por categoría, orden por precio, carrito guardado en `localStorage` y ventana de detalle.

## Correrlo en local (funciona sin internet)

Requisito: [Node.js](https://nodejs.org) 20 o superior.

```powershell
npm install
npm start
```

`npm install` se ejecuta una sola vez, con internet. Después, `npm start` abre el sitio en http://localhost:3000

`npm start` no usa ninguna librería: funciona sin internet y sin `node_modules`. Aplica los mismos encabezados de caché que el sitio publicado.

## Medir y probar

| Comando | Qué hace | Duración |
|---|---|---|
| `npm test` | Los mismos 13 pasos en ambas versiones; deben dar resultados idénticos | ~1 min |
| `npm test -- --ver` | Igual, mostrando el navegador (para la demo) | ~2 min |
| `npm run medir:rapido` | 1 corrida sin limitar la red | ~2 min |
| `npm run medir` | Medición oficial: 3G lenta, CPU 4× más lenta, 3 corridas | ~1 hora |
| `npm run lighthouse` | Informes Lighthouse de ambas | ~2 min |

Para medir el sitio publicado se agrega `-- --url https://tu-sitio.vercel.app`.

Los resultados quedan en `resultados/`. `medir:rapido` no reemplaza la medición oficial.

Necesitan Google Chrome instalado. Si no lo está: `npx playwright install chromium` (sirve para `test` y `medir`).

## Publicar en internet (gratis)

### 1. Subir a GitHub

1. Entra a <https://github.com/new> con tu cuenta.
2. Nombre: `reto18-mercado-andino`. Déjalo **sin** README, sin `.gitignore` y sin licencia. Pulsa **Create repository**.
3. En la terminal, dentro de la carpeta del proyecto (cambia `TU_USUARIO`):

```powershell
git remote add origin https://github.com/TU_USUARIO/reto18-mercado-andino.git
git push -u origin main
```

La primera vez se abre una ventana para iniciar sesión en GitHub.

### 2. Publicar en Vercel

1. Entra a <https://vercel.com/signup> y elige **Continue with GitHub** (plan *Hobby*, gratis).
2. **Add New… → Project** → importa `reto18-mercado-andino`.
3. No cambies nada (la configuración está en `vercel.json`) y pulsa **Deploy**.

Cada `git push` posterior se publica solo.

### Alternativa: Netlify

1. <https://app.netlify.com> → **Add new site → Import an existing project** → GitHub.
2. *Build command*: vacío. *Publish directory*: `.`
3. Los encabezados de caché salen del archivo `_headers`.

## Cómo está organizado

```
index.html              portada con la comparación
data/productos.json     datos que usan las dos versiones
pesada/                 versión pesada (fotos originales, librerías y fuentes completas)
optimizada/src/         código fuente legible de la versión optimizada
optimizada/             lo que se publica: HTML con CSS en línea, JS minificado, fotos AVIF/WebP
medidor/medidor.js      medidor en vivo (el mismo en ambas)
scripts/                servidor, imágenes, construcción, pruebas y mediciones
resultados/             mediciones, informes Lighthouse, paridad y capturas
```

Si cambias algo en `optimizada/src/`, ejecuta `npm run construir`. Si cambias fotos en `pesada/img/`, ejecuta `npm run imagenes -- --forzar`.

El sitio publicado **no tiene paso de compilación**: todo lo necesario ya está en el repositorio.

## Créditos

Fotografías de Wikimedia Commons (autor y licencia de cada una en `creditos.html`). Iconos de Font Awesome Free (CC BY 4.0). Los productos y precios son ficticios.
