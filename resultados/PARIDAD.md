# Prueba de paridad: pesada vs optimizada

Fecha: 7/12/2026, 12:03:41 a. m.

| # | Paso (ejecutado en ambas versiones) | Resultado idéntico |
|---|---|---|
| 1 | Carga inicial: 24 productos con foto, categoría, precio y stock | ✔ Sí |
| 2 | Mismos textos fijos (menú, banner, pie) | ✔ Sí |
| 3 | Buscar "cafe" (sin tilde) | ✔ Sí |
| 4 | Buscar algo que no existe | ✔ Sí |
| 5 | Filtrar categoría "Textiles" | ✔ Sí |
| 6 | Ordenar por precio: menor a mayor | ✔ Sí |
| 7 | Ordenar por precio: mayor a menor | ✔ Sí |
| 8 | Agregar al carrito (Quinua x2, Charango x1) | ✔ Sí |
| 9 | Cambiar cantidad (+1 Charango, −1 Quinua) | ✔ Sí |
| 10 | Quitar un producto del carrito | ✔ Sí |
| 11 | Abrir el detalle haciendo clic en la foto | ✔ Sí |
| 12 | Agregar desde el detalle y cerrarlo | ✔ Sí |
| 13 | El carrito se conserva al recargar (localStorage) | ✔ Sí |
