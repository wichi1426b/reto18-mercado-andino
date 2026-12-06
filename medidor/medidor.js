// Medidor en vivo: el MISMO archivo en la versión pesada y en la optimizada.
// Usa solo APIs del navegador. Se desactiva con ?medidor=0 en la dirección.
(() => {
  if (new URLSearchParams(location.search).get('medidor') === '0') return;
  const version = location.pathname.includes('/pesada') ? 'pesada' : 'optimizada';

  const datos = { bytes: 0, peticiones: 0, carga: null, lcp: null, bloqueado: 0, tareas: 0, memoria: null };
  const historial = []; // [momento, bytes] para calcular lo gastado en los últimos 10 s

  const observar = (tipo, alRecibir) => {
    try {
      new PerformanceObserver((lista) => lista.getEntries().forEach(alRecibir))
        .observe({ type: tipo, buffered: true });
    } catch { /* este navegador no soporta ese tipo de medición */ }
  };
  const sumar = (e) => {
    datos.bytes += e.transferSize || 0; // 0 = vino de la caché
    datos.peticiones += 1;
    historial.push([performance.now(), e.transferSize || 0]);
  };
  observar('navigation', sumar);
  observar('resource', sumar);
  observar('largest-contentful-paint', (e) => { datos.lcp = e.startTime; });
  observar('longtask', (e) => { datos.tareas += 1; datos.bloqueado += Math.max(0, e.duration - 50); });

  const peso = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(2)} MB` : `${(b / 1024).toFixed(1)} KB`);
  const tiempo = (ms) => (ms == null ? '…' : ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`);

  function montar() {
    const anfitrion = document.createElement('div');
    document.body.append(anfitrion);
    const raiz = anfitrion.attachShadow({ mode: 'open' });
    raiz.innerHTML = `<style>
      .panel, .abrir { position: fixed; left: 10px; bottom: 10px; z-index: 2000; font: 13px/1.5 Consolas, monospace; }
      .panel { width: 250px; padding: 10px 12px; border-radius: 10px; background: rgba(15,18,24,.93); color: #eef; box-shadow: 0 6px 20px rgba(0,0,0,.35); }
      .panel[hidden], .abrir[hidden] { display: none; }
      .cab { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; font-weight: 700; color: ${version === 'pesada' ? '#ff8f70' : '#6ee7a0'}; }
      table { width: 100%; border-collapse: collapse; } td:last-child { text-align: right; font-weight: 700; }
      button { border: 0; border-radius: 6px; padding: 2px 8px; font: inherit; cursor: pointer; background: #333a48; color: #fff; }
      .abrir { padding: 8px 12px; background: rgba(15,18,24,.93); }
    </style>
    <div class="panel">
      <div class="cab"><span>Versión ${version}</span><button id="ocultar">ocultar</button></div>
      <table>
        <tr><td>Datos transferidos</td><td id="bytes"></td></tr>
        <tr><td>+ últimos 10 s</td><td id="recientes"></td></tr>
        <tr><td>Peticiones</td><td id="peticiones"></td></tr>
        <tr><td>Carga completa</td><td id="carga"></td></tr>
        <tr><td>LCP</td><td id="lcp"></td></tr>
        <tr><td>Bloqueo por JS</td><td id="bloqueado"></td></tr>
        <tr><td>Memoria JS</td><td id="memoria"></td></tr>
      </table>
    </div>
    <button class="abrir" hidden>📊 Medidor</button>`;
    const $ = (s) => raiz.querySelector(s);
    const mostrar = (si) => {
      $('.panel').hidden = !si;
      $('.abrir').hidden = si;
      sessionStorage.setItem('medidor_visible', si ? '1' : '0');
    };
    $('#ocultar').onclick = () => mostrar(false);
    $('.abrir').onclick = () => mostrar(true);
    const guardado = sessionStorage.getItem('medidor_visible');
    mostrar(guardado ? guardado === '1' : innerWidth > 600);

    const inicio = Date.now();
    function pintar() {
      const navegacion = performance.getEntriesByType('navigation')[0];
      if (navegacion && navegacion.loadEventEnd) datos.carga = navegacion.loadEventEnd;
      if (performance.memory) datos.memoria = performance.memory.usedJSHeapSize;
      const hace10 = performance.now() - 10000;
      const recientes = historial.filter(([t]) => t > hace10).reduce((s, [, b]) => s + b, 0);
      $('#bytes').textContent = peso(datos.bytes);
      $('#recientes').textContent = peso(recientes);
      $('#peticiones').textContent = datos.peticiones;
      $('#carga').textContent = tiempo(datos.carga);
      $('#lcp').textContent = tiempo(datos.lcp);
      $('#bloqueado').textContent = `${tiempo(datos.bloqueado)} (${datos.tareas})`;
      $('#memoria').textContent = datos.memoria ? peso(datos.memoria) : 'no disponible';
      try {
        localStorage.setItem(`medicion_${version}`, JSON.stringify({
          ...datos, segundos: Math.round((Date.now() - inicio) / 1000), fecha: new Date().toISOString(),
        }));
      } catch { /* almacenamiento lleno o bloqueado */ }
    }
    pintar();
    setInterval(pintar, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar);
  else montar();
})();
