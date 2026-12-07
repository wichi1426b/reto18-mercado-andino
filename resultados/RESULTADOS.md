# Resultados de las mediciones

- Fecha: 7/12/2026, 12:55:20 a. m.
- Sitio medido: servidor local (mismos encabezados que en producción)
- Red emulada: 3G lenta: 400 kbps y 400 ms de latencia
- CPU: 4× más lenta · Pantalla: 360×780 a 2x (celular económico)
- Corridas por versión: 3 (se muestra el promedio)

| Medición | Pesada | Optimizada | Ahorro |
|---|---:|---:|---:|
| Datos totales de una visita | 43.69 MB | 450.3 KB | 99 % |
| Peticiones totales | 517.7 | 29.3 | 94.3 % |
| Datos hasta que termina de cargar | 42.31 MB | 208.2 KB | 99.5 % |
| Tiempo de carga (evento load) | 899.86 s | 4.76 s | 99.5 % |
| Tiempo hasta tener todas las fotos | 903.23 s | 10.90 s | 98.8 % |
| Primer contenido visible (FCP) | 9.78 s | 844 ms | 91.4 % |
| Contenido principal visible (LCP) | 232.00 s | 2.56 s | 98.9 % |
| Tiempo bloqueado por JavaScript | 572 ms | 65 ms | 88.7 % |
| CPU en scripts durante 30 s de uso | 504 ms | 79 ms | 84.3 % |
| CPU total durante 30 s de uso | 4.58 s | 1.58 s | 65.6 % |
| Datos extra durante 30 s de uso | 1.38 MB | 0.0 KB | 100 % |
| Peticiones extra durante 30 s de uso | 22.3 | 0 | 100 % |
| Memoria JavaScript usada | 4.66 MB | 2.63 MB | 43.6 % |
| Datos en la segunda visita | 47.50 MB | 0.7 KB | 100 % |
| CO₂ estimado por visita | 6.790 g | 0.068 g | 99 % |

CO₂: modelo Sustainable Web Design v4 (0,3 kWh por GB × 494 gCO₂e/kWh).

La batería no se puede medir desde el navegador: el tiempo de CPU y los datos de red son los indicadores usados.

## Lighthouse (móvil)

| Métrica | Pesada | Optimizada |
|---|---:|---:|
| Puntaje de rendimiento | 61 / 100 | 100 / 100 |
| LCP | 25.49 s | 1.52 s |
| Total Blocking Time | 143 ms | 21 ms |
| Peso total | 47.50 MB | 365.0 KB |

Informes completos: `lighthouse-pesada.html` y `lighthouse-optimizada.html`.
