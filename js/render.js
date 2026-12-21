/* =====================================================================
   NOTRA · Plantillas de las secciones que salen de data/site-data.js
   Funciones puras (datos → HTML). Las usa js/main.js en el navegador y
   tools/prerender.mjs para dejar una copia estática en index.html
   (así, sin JavaScript, el contenido también se ve).
   ===================================================================== */
(function (root) {
  'use strict';

  var esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  var has = function (v) { return v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length); };
  var icon = function (id, cls) { return '<svg class="ico ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + id + '"/></svg>'; };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var arrow = icon('arrow', 'ico--arrow');

  var R = {};

  /* ---------- 02 · Pilares ---------- */
  R.pilares = function (d) {
    var p = d.pilares || [];
    if (!p.length) return '';
    var list = p.map(function (x, i) {
      return '<div class="pillar' + (i === 0 ? ' is-active' : '') + '" role="none" data-i="' + i + '">' +
        '<button class="pillar__tab" type="button" role="tab" id="pt-' + i + '" aria-selected="' + (i === 0) + '" aria-controls="pillar-stage" tabindex="' + (i === 0 ? 0 : -1) + '">' +
        '<span class="pillar__num">' + pad(i + 1) + '</span><span class="pillar__name">' + esc(x.nombre) + '</span></button>' +
        '<p class="pillar__text">' + esc(x.texto) + '</p>' +
        (has(x.video) ? '<div class="pillar__inline media-brand" data-lazy-video>' +
          '<video muted loop playsinline preload="none" poster="' + esc(x.poster) + '" data-src="' + esc(x.video) + '" aria-hidden="true"></video>' +
          '<span class="media-brand__lines" aria-hidden="true"></span></div>' : '') +
        '</div>';
    }).join('');
    var stage = p.map(function (x, i) {
      return '<video class="stage__video' + (i === 0 ? ' is-active' : '') + '" muted loop playsinline preload="none" poster="' + esc(x.poster) + '" data-src="' + esc(x.video) + '" aria-hidden="true"></video>';
    }).join('');
    return '<div class="pillars" data-pillars>' +
      '<div class="pillars__list" role="tablist" aria-label="Pilares de Notradi" aria-orientation="vertical">' + list + '</div>' +
      '<div class="pillars__aside"><div class="stage media-brand" id="pillar-stage" role="tabpanel" aria-labelledby="pt-0" aria-live="off">' +
      '<div class="stage__media">' + stage + '</div><span class="media-brand__lines" aria-hidden="true"></span>' +
      '<div class="stage__meta" aria-hidden="true"><span class="stage__count"><b data-stage-num>01</b> / ' + pad(p.length) + '</span>' +
      '<span class="stage__name" data-stage-name>' + esc(p[0].nombre) + '</span><span class="stage__bar"><i data-stage-bar></i></span></div>' +
      '</div></div></div>';
  };

  /* ---------- 03 · Funciones (rejilla de tarjetas con ilustración animada) ---------- */
  // Ilustraciones de cada tarjeta (decorativas: aria-hidden). Son esquemas, no datos.
  var VIS = {
    nets: function () {
      var n = ['X', 'Instagram', 'Facebook', 'LinkedIn', 'Telegram'];
      return '<div class="fv fv-nets"><span class="fv-nets__src">' + icon('doc') + 'Nota de prensa</span>' +
        '<span class="fv-nets__ai">' + icon('spark') + 'IA</span><ul>' +
        n.map(function (x, k) { return '<li style="--k:' + k + '">' + x + '</li>'; }).join('') + '</ul></div>';
    },
    review: function () {
      return '<div class="fv fv-review"><div class="fv-doc"><b></b><i></i><i></i><i></i></div>' +
        '<span class="fv-chip fv-chip--rev">' + icon('clock') + 'En revisión</span>' +
        '<span class="fv-chip fv-chip--ok">' + icon('check') + 'Aprobada</span></div>';
    },
    cal: function () {
      var d = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], posts = { 1: 'a', 5: 'b', 9: 'c', 10: 'a', 16: 'b', 19: 'c' }, cells = '';
      for (var k = 0; k < 21; k++) cells += '<i' + (k === 9 ? ' class="is-today"' : '') + '>' + (posts[k] ? '<b class="p-' + posts[k] + '" style="--k:' + k + '"></b>' : '') + '</i>';
      return '<div class="fv fv-cal"><div class="fv-cal__h">' + d.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="fv-cal__g">' + cells + '</div></div>';
    },
    roles: function () {
      var r = ['Administrador', 'Gestor', 'Editor', 'Usuario'];
      return '<ul class="fv fv-roles">' + r.map(function (x, k) { return '<li style="--k:' + k + '"><span>' + x + '</span><i class="fv-sw"></i></li>'; }).join('') + '</ul>';
    },
    send: function () {
      var P = [[66, 18], [84, 30], [72, 50], [88, 66], [68, 82]];
      return '<div class="fv fv-send"><span class="fv-send__ring"></span><span class="fv-send__hub">' + icon('mail') + '</span>' +
        P.map(function (p, k) { return '<b style="--x:' + p[0] + '%;--y:' + p[1] + '%;--dl:' + (k * 0.5).toFixed(2) + 's"></b>'; }).join('') +
        P.map(function (p, k) { return '<i style="--dx:' + (p[0] - 22) + 'cqw;--dy:' + (p[1] - 50) + 'cqh;--dl:' + (k * 0.5).toFixed(2) + 's"></i>'; }).join('') + '</div>';
    },
    news: function () {
      return '<div class="fv fv-news"><span class="fv-news__sheet"><b></b><i></i><i></i><i></i><i></i><i></i></span><span class="fv-news__beam"></span>' +
        '<span class="fv-news__ai">' + icon('spark') + 'Resumen</span></div>';
    },
    chart: function () {
      return '<div class="fv fv-chart"><span class="fv-chart__bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
        '<svg class="fv-chart__line" viewBox="0 0 140 60" preserveAspectRatio="none"><path pathLength="1" d="M2,52 C20,48 28,40 42,38 S66,30 78,26 S104,14 138,6"/></svg></div>';
    },
    dash: function () {
      var t = function (k) { return '<span class="fv-dash__t" style="--k:' + k + '"><b></b><span class="fv-dash__bars"><i></i><i></i><i></i><i></i><i></i></span></span>'; };
      return '<div class="fv fv-dash">' + t(0) + t(1) + t(2) + '</div>';
    },
  };
  R.funciones = function (d) {
    var g = d.servicios || [];
    var n = 0;
    var legend = '<ul class="bento-legend" role="list">' + g.map(function (grp) {
      return '<li><span class="bento-legend__num">' + esc(grp.grupo) + '</span>' + esc(grp.nombre) + '</li>';
    }).join('') + '</ul>';
    var cards = [];
    g.forEach(function (grp) {
      (grp.items || []).forEach(function (s) {
        n++;
        var visual = s.visual === 'video' && has(s.video)
          ? '<div class="fv fv-video" data-feat-video><video muted loop playsinline preload="none" poster="' + esc(s.poster) + '" data-src="' + esc(s.video) + '" aria-hidden="true"></video></div>'
          : (VIS[s.visual] ? VIS[s.visual]() : '');
        cards.push('<article class="feat feat--' + esc(s.tono || 'white') + ' feat--' + esc(s.tam || 'm') + '" data-feat="' + esc(s.id) + '" data-reveal="up" style="--d:' + ((n - 1) % 3 * 0.08).toFixed(2) + 's">' +
          '<div class="feat__top"><span class="feat__group">' + esc(grp.grupo) + ' · ' + esc(grp.nombre) + '</span><span class="feat__num">' + pad(n) + '</span></div>' +
          '<div class="feat__visual"' + (s.visual === 'video' ? '' : ' aria-hidden="true"') + '>' + visual + '</div>' +
          '<div class="feat__text"><h3 class="feat__title">' + esc(s.titulo) + '</h3>' +
          (has(s.beneficio) ? '<p class="feat__ben">' + esc(s.beneficio) + '</p>' : '') + '</div>' +
          '<div class="feat__more">' + (has(s.descripcion) ? '<p>' + esc(s.descripcion) + '</p>' : '') + (has(s.detalle) ? '<p>' + esc(s.detalle) + '</p>' : '') +
          '<a class="link-arrow" href="#contacto" data-interes="' + esc(s.titulo) + '">Pide información sobre esto' + arrow + '</a></div>' +
          '<button class="feat__open" type="button" aria-haspopup="dialog" data-feat-open="' + esc(s.id) + '"><span class="sr-only">Ver el detalle de ' + esc(s.titulo) + '</span>' + icon('plus') + '</button>' +
          '</article>');
      });
    });
    return legend + '<div class="bento">' + cards.join('') + '</div>';
  };

  /* ---------- 04 · Cuatro fases del flujo editorial ---------- */
  R.proceso = function (d) {
    var p = d.pasos || [];
    if (!p.length) return '';
    return '<div class="proc" data-proc style="--steps:' + p.length + '"><div class="proc__line" aria-hidden="true"><i></i><b></b></div>' +
      '<ol class="proc__list">' + p.map(function (x, i) {
        return '<li class="proc__step" style="--k:' + i + '"><span class="proc__node" aria-hidden="true">' + icon(x.icono || 'check') + '</span>' +
          '<span class="proc__num" aria-hidden="true">' + pad(i + 1) + '</span>' +
          '<h3 class="proc__title"><span class="sr-only">Fase ' + (i + 1) + ': </span>' + esc(x.titulo) + '</h3>' +
          (has(x.etiqueta) ? '<p class="proc__tag">' + esc(x.etiqueta) + '</p>' : '') +
          '<p class="proc__text">' + esc(x.texto) + '</p></li>';
      }).join('') + '</ol></div>';
  };

  /* ---------- 04 · Paneles con vídeo (envíos, boletín, analíticas) ---------- */
  R.soluciones = function (d) {
    var s = d.soluciones || [];
    return s.map(function (x, i) {
      var media = has(x.video)
        ? '<video muted loop playsinline preload="none" poster="' + esc(x.poster) + '" data-src="' + esc(x.video) + '" aria-hidden="true"></video>'
        : has(x.imagen) ? '<img src="' + esc(x.imagen) + '" alt="" loading="lazy" decoding="async">' : '';
      return '<article class="sol' + (i % 2 ? ' sol--rev' : '') + '" data-reveal="' + (i % 2 ? 'side' : 'up') + '">' +
        '<div class="sol__media" role="img" aria-label="Captura real de Notradi: ' + esc(x.alt || x.nombre) + '">' + media +
        '</div>' +
        '<div class="sol__text"><span class="sol__num">4.' + (i + 1) + '</span><h3 class="sol__title">' + esc(x.nombre) + '</h3>' +
        '<p>' + esc(x.texto) + '</p><a class="btn btn--line" href="#contacto" data-interes="' + esc(x.nombre) + '">Pide información' + arrow + '</a></div>' +
        '</article>';
    }).join('');
  };

  /* ---------- 05 · Para quién ---------- */
  R.audiencias = function (d) {
    return (d.audiencias || []).map(function (a, i) {
      return '<li class="aud" data-reveal="scale" style="--d:' + (i * 0.08) + 's"><span class="aud__icon">' + icon(a.icono || 'org') + '</span>' +
        '<h3 class="aud__name">' + esc(a.nombre) + '</h3><p>' + esc(a.texto) + '</p></li>';
    }).join('');
  };
  R.control = function (d) {
    return (d.control || []).map(function (c) { return '<li>' + icon('check') + '<span>' + esc(c) + '</span></li>'; }).join('');
  };
  R.canales = function (d) {
    return (d.canales || []).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
  };
  R.permisos = function (d) {
    var items = (d.permisos || []).map(function (c) { return '<li>' + esc(c) + '<span class="loop__sep" aria-hidden="true"></span></li>'; }).join('');
    return items ? '<ul class="loop__track" role="list">' + items + '</ul>' : '';
  };
  R.clientes = function (d) {
    var g = (d.clientes || []).filter(function (x) { return x && x.logos && x.logos.length; });
    if (!g.length) return '';
    return '<h3 class="trust__h">Confían en Notradi</h3>' + g.map(function (grp, gi) {
      var logos = grp.logos.map(function (l) {
        var r = Number(l.ratio) || 2;
        // tamaño óptico: superficie parecida para todos (ancho ~ sqrt(ratio))
        var w = Math.round(Math.min(190, Math.max(70, 60 * Math.sqrt(r * 2.2))));
        return '<li class="logo-item"><img src="' + esc(l.src) + '" alt="' + esc(l.nombre) + '" style="width:' + w + 'px" loading="lazy" decoding="async"></li>';
      }).join('');
      return '<div class="clients__group"><p class="clients__label">' + esc(grp.grupo) + '</p>' +
        '<div class="loop" data-loop data-loop-speed="' + (gi % 2 ? 30 : 36) + '"' + (gi % 2 ? ' data-loop-dir="-1"' : '') + '><ul class="loop__track" role="list">' + logos + '</ul></div></div>';
    }).join('');
  };

  /* ---------- 06 · Recorrido ---------- */
  R.recorrido = function (d) {
    var r = d.recorrido || [];
    if (!r.length) return '';
    var slides = r.map(function (x, i) {
      var media = has(x.video)
        ? '<video muted loop playsinline preload="none" poster="' + esc(x.poster) + '" data-src="' + esc(x.video) + '" aria-hidden="true"></video>'
        : has(x.slides) ? '<div class="slides' + (x.slidesMode === 'photo' ? ' slides--photo' : '') + '" data-slides>' + x.slides.map(function (s, k) {
            return '<img class="slides__img' + (k === 0 ? ' is-active' : '') + '" src="' + esc(s.src) + '"' + (has(s.src800) ? ' srcset="' + esc(s.src800) + ' 800w, ' + esc(s.src) + ' 1600w" sizes="(max-width: 760px) 92vw, 70vw"' : '') + ' alt="' + esc(s.alt || '') + '" loading="lazy" decoding="async">';
          }).join('') + '<span class="slides__dots" aria-hidden="true">' + x.slides.map(function (s, k) { return '<i' + (k === 0 ? ' class="is-active"' : '') + '></i>'; }).join('') + '</span></div>'
        : has(x.image) ? '<img src="' + esc(x.image) + '" alt="' + esc(x.alt || x.titulo) + '" loading="lazy" decoding="async">' : '';
      var info = '<div class="tour__info">' +
        (has(x.contexto) ? '<p class="tour__ctx">' + esc(x.contexto) + '</p>' : '') +
        (has(x.incluye) ? '<h4>Qué incluye</h4><p>' + esc(x.incluye) + '</p>' : '') +
        (has(x.uso) ? '<h4>Cómo se usa</h4><p>' + esc(x.uso) + '</p>' : '') + '</div>';
      return '<figure class="tour__slide' + (i === 0 ? ' is-active' : '') + '" data-i="' + i + '" data-id="' + esc(x.id) + '" aria-roledescription="diapositiva" aria-label="' + (i + 1) + ' de ' + r.length + ': ' + esc(x.titulo) + '">' +
        '<div class="tour__media' + (has(x.video) ? ' tour__media--video' : '') + '"><div class="tour__pan" data-parallax>' + media + '</div></div>' +
        '<figcaption class="tour__fig"><h3 class="tour__name">' + esc(x.titulo) + '</h3>' + info + '</figcaption></figure>';
    }).join('');
    var thumbs = r.map(function (x, i) {
      var src = x.thumb || x.poster || x.image || (x.slides && x.slides[0] && (x.slides[0].src800 || x.slides[0].src)) || '';
      return '<button class="tour__thumb' + (i === 0 ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-i="' + i + '" aria-controls="tour-stage">' +
        '<span class="tour__thumb-img">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async">' : '') + '</span>' +
        '<span class="tour__thumb-label">' + esc(x.titulo) + '</span></button>';
    }).join('');
    return '<div class="tour" data-tour>' +
      '<div class="tour__stage" id="tour-stage" aria-live="polite">' + slides +
      '<button class="tour__arrow tour__arrow--prev" type="button" aria-label="Pantalla anterior">' + icon('arrow', 'ico--flip') + '</button>' +
      '<button class="tour__arrow tour__arrow--next" type="button" aria-label="Pantalla siguiente">' + icon('arrow') + '</button></div>' +
      '<div class="tour__caption"><span class="tour__count"><b data-tour-num>01</b> / ' + pad(r.length) + '</span>' +
      '<p class="tour__title" data-tour-title>' + esc(r[0].titulo) + '</p>' +
      '<button class="btn btn--line tour__open" type="button" aria-haspopup="dialog">Ver módulo' + arrow + '</button></div>' +
      '<div class="tour__strip" role="tablist" aria-label="Pantallas de Notradi">' + thumbs + '</div></div>';
  };

  /* ---------- Redes sociales (contacto y pie) ---------- */
  R.redes = function (d) {
    var r = (d.redes || []).filter(function (x) { return x && x.url; });
    return r.map(function (x) {
      return '<li><a class="social" href="' + esc(x.url) + '" target="_blank" rel="noopener">' +
        '<span class="social__ico">' + icon('s-' + esc(x.red)) + '</span><span>' + esc(x.usuario || x.red) + '</span>' +
        '<span class="sr-only"> (se abre en una pestaña nueva)</span></a></li>';
    }).join('');
  };

  R._esc = esc; R._has = has; R._icon = icon; R._pad = pad;
  root.SITE_RENDER = R;
})(typeof window !== 'undefined' ? window : globalThis);
