// Mercado Andino — versión optimizada: JavaScript puro, sin librerías.
(() => {
  const $ = (id) => document.getElementById(id);
  const grid = $('grid');
  const CLAVE = 'carrito_optimizada';
  const bs = (n) => `Bs ${n.toFixed(2)}`;
  const normalizar = (t) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const icono = (nombre) => `<svg class="ic" aria-hidden="true"><use href="#i-${nombre}"/></svg>`;

  let productos = [];
  const porId = new Map();
  const tarjetas = new Map();
  let carrito = leerCarrito();
  let detalleId = null;

  function leerCarrito() {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; }
  }

  // El navegador elige UN solo archivo según el tamaño y la pantalla.
  const juego = (img, formato) => [320, 480, 720, 960].map((w) => `../optimizada/img/${img}-${w}.${formato} ${w}w`).join(', ');
  const foto = (p, sizes, extra) => `<picture>
    <source type="image/avif" srcset="${juego(p.imagen, 'avif')}" sizes="${sizes}">
    <img src="../optimizada/img/${p.imagen}-480.webp" srcset="${juego(p.imagen, 'webp')}" sizes="${sizes}"
      width="480" height="360" alt="${p.nombre}" decoding="async" ${extra}></picture>`;

  function tarjeta(p) {
    const el = document.createElement('article');
    el.className = 'ma-card';
    el.dataset.id = p.id;
    el.innerHTML = `<button type="button" class="ma-card-foto" aria-label="Ver detalle de ${p.nombre}">
        ${foto(p, '(min-width: 1000px) 285px, (min-width: 700px) 31vw, 46vw', 'loading="lazy"')}</button>
      <div class="ma-card-info">
        <span class="ma-categoria">${p.categoria}</span>
        <h3 class="ma-card-nombre">${p.nombre}</h3>
        <p class="ma-precio">${bs(p.precio)}</p>
        <p class="ma-stock">${p.stock} en stock</p>
        <button type="button" class="ma-boton ma-agregar">${icono('plus')} Agregar</button>
      </div>`;
    return el;
  }

  // Filtrar y ordenar reutiliza las tarjetas ya creadas: no se vuelven a pintar.
  function aplicarFiltros() {
    const texto = normalizar($('buscar').value);
    const categoria = $('categoria').value;
    const orden = $('orden').value;
    const lista = [...productos];
    if (orden) lista.sort((a, b) => (orden === 'asc' ? a.precio - b.precio : b.precio - a.precio) || a.id - b.id);
    let visibles = 0;
    const fragmento = document.createDocumentFragment();
    for (const p of lista) {
      const el = tarjetas.get(p.id);
      const ver = normalizar(p.nombre).includes(texto) && (!categoria || p.categoria === categoria);
      el.hidden = !ver;
      if (ver) visibles++;
      fragmento.append(el);
    }
    grid.append(fragmento);
    $('resultados').textContent = visibles === 0 ? 'No se encontraron productos.'
      : visibles === 1 ? '1 producto' : `${visibles} productos`;
  }

  function guardar() {
    localStorage.setItem(CLAVE, JSON.stringify(carrito));
    pintarCarrito();
  }

  function pintarCarrito() {
    const validos = carrito.filter((i) => porId.has(i.id));
    $('items').innerHTML = validos.map((i) => {
      const p = porId.get(i.id);
      return `<li class="ma-item" data-id="${p.id}">
        <span class="ma-item-nombre">${p.nombre}</span>
        <span class="ma-item-sub">${bs(p.precio * i.cant)}</span>
        <div class="ma-item-controles">
          <button type="button" class="ma-icono-btn ma-menos" aria-label="Quitar una unidad">${icono('minus')}</button>
          <span class="ma-item-cant">${i.cant}</span>
          <button type="button" class="ma-icono-btn ma-mas" aria-label="Agregar una unidad">${icono('plus')}</button>
        </div>
        <button type="button" class="ma-icono-btn ma-quitar" aria-label="Eliminar del carrito">${icono('trash')}</button>
      </li>`;
    }).join('');
    $('vacio').hidden = validos.length > 0;
    $('total').textContent = bs(validos.reduce((s, i) => s + porId.get(i.id).precio * i.cant, 0));
    $('contador').textContent = validos.reduce((s, i) => s + i.cant, 0);
  }

  function cambiar(id, delta) {
    const p = porId.get(id);
    let item = carrito.find((i) => i.id === id);
    if (!item) carrito.push(item = { id, cant: 0 });
    item.cant = Math.min(item.cant + delta, p.stock);
    if (item.cant <= 0) carrito = carrito.filter((i) => i !== item);
    guardar();
  }

  function agregar(id) {
    cambiar(id, 1);
    const contador = $('contador');
    contador.classList.remove('salto');
    requestAnimationFrame(() => contador.classList.add('salto'));
  }

  function abrirCarrito(abrir) {
    $('carrito').classList.toggle('abierto', abrir);
    $('fondo').hidden = !abrir;
  }

  function abrirDetalle(id) {
    const p = porId.get(id);
    detalleId = id;
    $('detalle-foto').innerHTML = foto(p, '(min-width: 700px) 600px, 94vw', '');
    $('detalle-categoria').textContent = p.categoria;
    $('detalle-nombre').textContent = p.nombre;
    $('detalle-desc').textContent = p.descripcion;
    $('detalle-precio').textContent = bs(p.precio);
    $('detalle-stock').textContent = `${p.stock} en stock`;
    $('detalle').showModal();
  }

  // Delegación de eventos: un solo listener para las 24 tarjetas.
  grid.addEventListener('click', (e) => {
    const el = e.target.closest('.ma-card');
    if (!el) return;
    if (e.target.closest('.ma-agregar')) agregar(Number(el.dataset.id));
    else if (e.target.closest('.ma-card-foto')) abrirDetalle(Number(el.dataset.id));
  });
  $('items').addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (!boton) return;
    const id = Number(boton.closest('.ma-item').dataset.id);
    if (boton.classList.contains('ma-mas')) cambiar(id, 1);
    else if (boton.classList.contains('ma-menos')) cambiar(id, -1);
    else { carrito = carrito.filter((i) => i.id !== id); guardar(); }
  });
  $('abrir-carrito').addEventListener('click', () => abrirCarrito(true));
  $('cerrar-carrito').addEventListener('click', () => abrirCarrito(false));
  $('fondo').addEventListener('click', () => abrirCarrito(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrirCarrito(false); });
  $('cerrar-detalle').addEventListener('click', () => $('detalle').close());
  $('detalle').addEventListener('click', (e) => { if (e.target === $('detalle')) $('detalle').close(); });
  $('detalle-agregar').addEventListener('click', () => agregar(detalleId));

  // Debounce: filtra cuando la persona deja de escribir, no en cada tecla.
  let espera;
  $('buscar').addEventListener('input', () => {
    clearTimeout(espera);
    espera = setTimeout(aplicarFiltros, 200);
  });
  $('categoria').addEventListener('change', aplicarFiltros);
  $('orden').addEventListener('change', aplicarFiltros);

  // Scroll: listener pasivo y como máximo un cálculo por fotograma.
  let pendiente = false;
  addEventListener('scroll', () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      $('progreso').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      $('header').classList.toggle('sombra', scrollY > 10);
      pendiente = false;
    });
  }, { passive: true });

  // Carrusel: cada foto se descarga justo antes de mostrarse, y solo si el banner está en pantalla.
  const slides = document.querySelectorAll('.ma-slide');
  let actual = 0;
  let bannerVisible = true;
  new IntersectionObserver(([e]) => { bannerVisible = e.isIntersecting; }).observe($('inicio'));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setInterval(() => {
      if (document.hidden || !bannerVisible) return;
      const siguiente = (actual + 1) % slides.length;
      const nodo = slides[siguiente];
      nodo.querySelectorAll('[data-srcset]').forEach((e) => { e.srcset = e.dataset.srcset; delete e.dataset.srcset; });
      const img = nodo.querySelector('img');
      img.decode().catch(() => {}).then(() => {
        slides[actual].classList.remove('activa');
        nodo.classList.add('activa');
        actual = siguiente;
      });
    }, 5000);
  }

  // Datos: una sola carga; el stock se revisa cada 60 s y solo con la pestaña visible.
  const leerDatos = () => fetch('../data/productos.json', { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  });
  const horaActual = () => { $('hora').textContent = new Date().toLocaleTimeString('es-BO', { hour12: false }); };
  let ultima = Date.now();

  async function actualizarStock() {
    if (document.hidden || Date.now() - ultima < 59000) return;
    ultima = Date.now();
    try {
      const datos = await leerDatos(); // el servidor responde 304 si nada cambió
      for (const p of datos.productos) {
        const guardado = porId.get(p.id);
        if (!guardado || guardado.stock === p.stock) continue;
        guardado.stock = p.stock;
        tarjetas.get(p.id).querySelector('.ma-stock').textContent = `${p.stock} en stock`;
      }
      horaActual();
    } catch { /* sin conexión: se conserva el último dato */ }
  }

  leerDatos().then((datos) => {
    productos = datos.productos;
    for (const p of productos) {
      porId.set(p.id, p);
      tarjetas.set(p.id, tarjeta(p));
    }
    aplicarFiltros();
    pintarCarrito();
    horaActual();
    setInterval(actualizarStock, 60000);
    document.addEventListener('visibilitychange', actualizarStock);
  }).catch(() => { $('resultados').textContent = 'No se pudieron cargar los productos.'; });
})();
