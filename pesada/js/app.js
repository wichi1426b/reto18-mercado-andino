// Mercado Andino — versión PESADA.
// Hace lo mismo que la optimizada, con malas prácticas habituales en webs reales.
$(function () {
  var CLAVE = 'carrito_pesada';
  var productos = [];
  var carrito = [];
  var detalleId = null;
  moment.locale('es');

  try { carrito = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch (e) { carrito = []; }

  function bs(n) { return 'Bs ' + n.toFixed(2); }
  function normalizar(t) { return _.deburr(t).toLowerCase().trim(); }
  function buscarProducto(id) { return _.find(productos, { id: id }); }

  // Mala práctica: se descargan TODOS los datos, sin caché y con la hora en la URL.
  function leerDatos() {
    return $.ajax({ url: '../data/productos.json', dataType: 'json', cache: false });
  }

  // Mala práctica: borra y vuelve a crear la cuadrícula completa cada vez.
  function pintarGrid() {
    var texto = normalizar($('#buscar').val());
    var categoria = $('#categoria').val();
    var orden = $('#orden').val();
    var lista = _.cloneDeep(productos);

    lista = _.filter(lista, function (p) {
      return _.includes(normalizar(p.nombre), texto) && (!categoria || p.categoria === categoria);
    });
    if (orden) lista = _.orderBy(lista, ['precio', 'id'], [orden, 'asc']);

    $('#grid').empty();
    _.forEach(lista, function (p) {
      $('#grid').append(
        '<article class="ma-card animate__animated animate__fadeInUp" data-id="' + p.id + '">' +
        '  <button type="button" class="ma-card-foto" aria-label="Ver detalle de ' + p.nombre + '">' +
        '    <img src="img/' + p.imagen + '.jpg" alt="' + p.nombre + '">' +
        '  </button>' +
        '  <div class="ma-card-info">' +
        '    <span class="ma-categoria">' + p.categoria + '</span>' +
        '    <h3 class="ma-card-nombre">' + p.nombre + '</h3>' +
        '    <p class="ma-precio">' + bs(p.precio) + '</p>' +
        '    <p class="ma-stock">' + p.stock + ' en stock</p>' +
        '    <button type="button" class="ma-boton ma-agregar"><i class="fa-solid fa-plus" aria-hidden="true"></i> Agregar</button>' +
        '  </div>' +
        '</article>'
      );
    });

    // Mala práctica: un listener por cada elemento, creado de nuevo en cada pintado.
    $('.ma-agregar').on('click', function () {
      agregar(Number($(this).closest('.ma-card').data('id')));
    });
    $('.ma-card-foto').on('click', function () {
      abrirDetalle(Number($(this).closest('.ma-card').data('id')));
    });

    $('#resultados').text(lista.length === 0 ? 'No se encontraron productos.'
      : lista.length === 1 ? '1 producto' : lista.length + ' productos');
    igualarAlturas();
  }

  function guardar() {
    localStorage.setItem(CLAVE, JSON.stringify(carrito));
    pintarCarrito();
  }

  function pintarCarrito() {
    var validos = _.filter(carrito, function (i) { return buscarProducto(i.id); });
    $('#items').empty();
    _.forEach(validos, function (i) {
      var p = buscarProducto(i.id);
      $('#items').append(
        '<li class="ma-item" data-id="' + p.id + '">' +
        '  <span class="ma-item-nombre">' + p.nombre + '</span>' +
        '  <span class="ma-item-sub">' + bs(p.precio * i.cant) + '</span>' +
        '  <div class="ma-item-controles">' +
        '    <button type="button" class="ma-icono-btn ma-menos" aria-label="Quitar una unidad"><i class="fa-solid fa-minus"></i></button>' +
        '    <span class="ma-item-cant">' + i.cant + '</span>' +
        '    <button type="button" class="ma-icono-btn ma-mas" aria-label="Agregar una unidad"><i class="fa-solid fa-plus"></i></button>' +
        '  </div>' +
        '  <button type="button" class="ma-icono-btn ma-quitar" aria-label="Eliminar del carrito"><i class="fa-solid fa-trash"></i></button>' +
        '</li>'
      );
    });
    $('.ma-mas').on('click', function () { cambiar(Number($(this).closest('.ma-item').data('id')), 1); });
    $('.ma-menos').on('click', function () { cambiar(Number($(this).closest('.ma-item').data('id')), -1); });
    $('.ma-quitar').on('click', function () {
      var id = Number($(this).closest('.ma-item').data('id'));
      carrito = _.reject(carrito, { id: id });
      guardar();
    });
    $('#vacio').prop('hidden', validos.length > 0);
    $('#total').text(bs(_.sumBy(validos, function (i) { return buscarProducto(i.id).precio * i.cant; })));
    $('#contador').text(_.sumBy(validos, 'cant'));
  }

  function cambiar(id, delta) {
    var p = buscarProducto(id);
    var item = _.find(carrito, { id: id });
    if (!item) { item = { id: id, cant: 0 }; carrito.push(item); }
    item.cant = Math.min(item.cant + delta, p.stock);
    if (item.cant <= 0) carrito = _.reject(carrito, { id: id });
    guardar();
  }

  function agregar(id) {
    cambiar(id, 1);
    saltoContador();
  }

  // Mala práctica: animaciones con JavaScript en vez de CSS.
  var relojSalto = null;
  function saltoContador() {
    var inicio = Date.now();
    clearInterval(relojSalto);
    relojSalto = setInterval(function () {
      var t = Math.min((Date.now() - inicio) / 350, 1);
      $('#contador').css('transform', 'scale(' + (1 + 0.5 * Math.sin(Math.PI * t)) + ')');
      if (t === 1) clearInterval(relojSalto);
    }, 16);
  }
  setInterval(function () {
    var etiqueta = $('#etiqueta');
    var ancho = etiqueta.outerWidth(); // obliga a recalcular el diseño en cada paso
    var escala = 1 + 0.06 * Math.pow(Math.sin(Math.PI * (Date.now() % 1800) / 1800), 2);
    if (ancho > 0) etiqueta.css('transform', 'scale(' + escala + ')');
  }, 16);

  function abrirCarrito(abrir) {
    $('#carrito').toggleClass('abierto', abrir);
    $('#fondo').prop('hidden', !abrir);
  }

  var modal = new bootstrap.Modal('#detalle');
  function abrirDetalle(id) {
    var p = buscarProducto(id);
    detalleId = id;
    $('#detalle-foto').html('<img src="img/' + p.imagen + '.jpg" alt="' + p.nombre + '">');
    $('#detalle-categoria').text(p.categoria);
    $('#detalle-nombre').text(p.nombre);
    $('#detalle-desc').text(p.descripcion);
    $('#detalle-precio').text(bs(p.precio));
    $('#detalle-stock').text(p.stock + ' en stock');
    modal.show();
  }

  $('#abrir-carrito').on('click', function () { abrirCarrito(true); });
  $('#cerrar-carrito, #fondo').on('click', function () { abrirCarrito(false); });
  $(document).on('keydown', function (e) { if (e.key === 'Escape') abrirCarrito(false); });
  $('#detalle-agregar').on('click', function () { agregar(detalleId); });

  // Mala práctica: repinta todo en CADA tecla.
  $('#buscar').on('input', pintarGrid);
  $('#categoria, #orden').on('change', pintarGrid);

  // Mala práctica: scroll sin limitar, leyendo posiciones de todas las tarjetas.
  $(window).on('scroll', function () {
    var max = $(document).height() - $(window).height();
    var y = $(window).scrollTop();
    $('#progreso').css('transform', 'scaleX(' + (max > 0 ? y / max : 0) + ')');
    $('#header').toggleClass('sombra', y > 10);
    $('.ma-card').each(function () {
      var arriba = $(this).offset().top;
      $(this).toggleClass('ma-en-vista', arriba < y + $(window).height() && arriba + $(this).outerHeight() > y);
    });
  });

  // Mala práctica: recalcular alturas con JavaScript en cada evento resize.
  function igualarAlturas() {
    var titulos = $('.ma-card-nombre');
    titulos.css('min-height', '');
    var alto = _.max(titulos.map(function () { return $(this).height(); }).get()) || 0;
    if (window.innerWidth < 700) titulos.css('min-height', alto + 'px');
  }
  $(window).on('resize', igualarAlturas);

  function horaActual() { $('#hora').text(moment().format('HH:mm:ss')); }

  // Mala práctica: pregunta por el stock cada 2 segundos, aunque nadie esté mirando.
  function actualizarStock() {
    leerDatos().done(function (datos) {
      _.forEach(datos.productos, function (p) {
        var guardado = buscarProducto(p.id);
        if (guardado) guardado.stock = p.stock;
        $('.ma-card[data-id="' + p.id + '"] .ma-stock').text(p.stock + ' en stock');
      });
      horaActual();
    });
  }

  leerDatos().done(function (datos) {
    productos = datos.productos;
    pintarGrid();
    pintarCarrito();
    horaActual();
    setInterval(actualizarStock, 2000);
  }).fail(function () { $('#resultados').text('No se pudieron cargar los productos.'); });

  // Mala práctica: descarga por adelantado todas las variantes de fuente.
  ['Inter', 'Roboto', 'Open Sans', 'Lato'].forEach(function (familia) {
    [300, 400, 500, 600, 700, 800, 900].forEach(function (peso) {
      document.fonts.load(peso + ' 16px "' + familia + '"');
    });
  });
});
