# Resultados de las mediciones

- Fecha: 6/12/2026, 9:42:47 p. m.
- Sitio medido: servidor local (mismos encabezados que en producción)
- Red emulada: 3G lenta: 400 kbps y 400 ms de latencia
- CPU: 4× más lenta · Pantalla: 360×780 a 2x (celular económico)
- Corridas por versión: 3 (se muestra el promedio)

| Medición | Pesada | Optimizada | Ahorro |
|---|---:|---:|---:|
| Datos totales de una visita | 46.51 MB | 426.7 KB | 99.1 % |
| Peticiones totales | 549 | 29 | 94.7 % |
| Datos hasta que termina de cargar | 45.12 MB | 118.2 KB | 99.7 % |
| Tiempo de carga (evento load) | 963.05 s | 2.49 s | 99.7 % |
| Tiempo hasta tener todas las fotos | 966.94 s | 10.02 s | 99 % |
| Primer contenido visible (FCP) | 13.13 s | 823 ms | 93.7 % |
| Contenido principal visible (LCP) | 161.70 s | 2.60 s | 98.4 % |
| Tiempo bloqueado por JavaScript | 2.01 s | 217 ms | 89.2 % |
| CPU en scripts durante 30 s de uso | 2.23 s | 101 ms | 95.5 % |
| CPU total durante 30 s de uso | 15.87 s | 1.97 s | 87.6 % |
| Datos extra durante 30 s de uso | 1.38 MB | 0.0 KB | 100 % |
| Peticiones extra durante 30 s de uso | 23.3 | 0 | 100 % |
| Memoria JavaScript usada | 4.61 MB | 2.63 MB | 43 % |
| Datos en la segunda visita | 47.50 MB | 0.7 KB | 100 % |
| CO₂ estimado por visita | 7.227 g | 0.065 g | 99.1 % |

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
