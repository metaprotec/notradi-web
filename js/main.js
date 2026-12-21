/* =====================================================================
   NOTRA · INTERACCIONES Y ANIMACIONES
   Cada módulo (mount… / init…) va envuelto en try/catch: si uno falla, el
   resto sigue funcionando. Sin JavaScript, todo el contenido se ve igual.
   ===================================================================== */
(function () {
  'use strict';

  var D = window.SITE_DATA || {};
  var L = window.SITE_LEGAL || {};
  var R = window.SITE_RENDER || {};
  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var esc = R._esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var mq = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false, addEventListener: function () {} }; };
  var RM = mq('(prefers-reduced-motion: reduce)');
  var reduced = RM.matches;
  var safe = function (name, fn) { try { fn(); } catch (e) { if (window.console) console.warn('[notra] ' + name, e); } };

  /* ---------- scroll centralizado (un solo rAF) ---------- */
  var scrollFns = [], resizeFns = [], ticking = false;
  var onScroll = function (fn) { scrollFns.push(fn); };
  var onResize = function (fn) { resizeFns.push(fn); };
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; scrollFns.forEach(function (f) { safe('scroll', f); }); });
  }, { passive: true });
  var rT; window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(function () { resizeFns.forEach(function (f) { safe('resize', f); }); }, 120); });

  /* ---------- intro: promesa que resuelve al levantar el telón ---------- */
  var introResolve; var introDone = new Promise(function (r) { introResolve = r; });

  /* ---------- vídeo: carga diferida y reproducción ---------- */
  var V = {
    load: function (v) { if (v && v.dataset.src && !v.getAttribute('src')) { v.setAttribute('src', v.dataset.src); try { v.load(); } catch (e) {} } },
    play: function (v) { if (!v || reduced) return; V.load(v); v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); },
    pause: function (v) { if (v && !v.paused) v.pause(); },
  };
  var visible = function (el, cb, opts) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting, e); }); }, opts || { threshold: 0.2 });
    io.observe(el); return io;
  };

  /* =====================================================================
     mountData · pinta las secciones que salen de data/site-data.js
     ===================================================================== */
  function mountData() {
    $$('[data-mount]').forEach(function (el) {
      var key = el.getAttribute('data-mount');
      if (typeof R[key] !== 'function') return;
      var html = R[key](D) || '';
      el.innerHTML = html;
      if (!html.trim()) el.hidden = true;
    });
    var hasSocial = (D.redes || []).some(function (r) { return r && r.url; });
    $$('[data-social-box]').forEach(function (b) { b.hidden = !hasSocial; });
    var c = D.contacto || {}, items = [];
    if (c.email) items.push('<li><a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a></li>');
    if (c.telefono) items.push('<li><a href="tel:' + esc(String(c.telefono).replace(/[^\d+]/g, '')) + '">' + esc(c.telefono) + '</a></li>');
    if (c.direccion) items.push('<li>' + esc(c.direccion) + '</li>');
    var box = $('[data-contact-data]');
    if (box) { box.hidden = !items.length; $('[data-contact-list]').innerHTML = items.join(''); }
    if (c.email) { var m = $('[data-menu-mail]'); if (m) { m.href = 'mailto:' + c.email; m.textContent = c.email; m.removeAttribute('rel'); } }
    if (D.marca && D.marca.app) $$('a[href="https://app.notradi.es/"]').forEach(function (a) { a.href = D.marca.app; });
    if (c.endpoint) { var f = $('#contact-form'); if (f) f.setAttribute('action', c.endpoint); }
    if (L.formulario) { var ff = $('.form__foot'); if (ff && !$('.form__legal')) ff.insertAdjacentHTML('afterend', '<div class="form__legal">' + L.formulario + '</div>'); }
    $$('[data-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });
  }

  /* =====================================================================
     initScenes · escena clara/oscura al cruzar el 62 % de la pantalla
     ===================================================================== */
  function initScenes() {
    var secs = $$('[data-scene]').filter(function (s) { return s !== document.body; });
    if (!secs.length) return;
    var current = document.body.getAttribute('data-scene');
    var check = function () {
      var y = window.innerHeight * 0.62, scene = null;
      for (var i = 0; i < secs.length; i++) {
        var r = secs[i].getBoundingClientRect();
        if (r.top <= y && r.bottom > y) { scene = secs[i].getAttribute('data-scene'); break; }
      }
      if (!scene) scene = secs[0].getBoundingClientRect().top > y ? secs[0].getAttribute('data-scene') : secs[secs.length - 1].getAttribute('data-scene');
      if (scene !== current) {
        current = scene; document.body.setAttribute('data-scene', scene);
        document.dispatchEvent(new CustomEvent('notra:scene', { detail: scene }));
      }
    };
    onScroll(check); onResize(check); check();
  }

  /* =====================================================================
     initBackground · fondo orgánico en <canvas> a ¼ de resolución
     ===================================================================== */
  function initBackground() {
    var cv = $('#bg-canvas'); if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var SC = 0.25, W = 2, H = 2, raf = 0, last = 0, t0 = performance.now();
    // paletas del logotipo: a/b = colores de los lóbulos, bg = fondo de la escena, k = intensidad, mode = fusión
    var PAL = {
      light: { a: [187, 205, 215], b: [124, 147, 165], bg: [232, 235, 240], k: 0.5, mode: 'source-over' },
      dark: { a: [124, 147, 165], b: [187, 205, 215], bg: [47, 47, 55], k: 0.62, mode: 'lighter' },
      brand: { a: [187, 205, 215], b: [232, 235, 240], bg: [124, 147, 165], k: 0.42, mode: 'source-over' },
    };
    var KEYS = ['light', 'dark', 'brand'];
    var sceneNow = document.body.getAttribute('data-scene') || 'light';
    var S = { mx: 0.5, my: 0.46, tx: 0.5, ty: 0.46, energy: 0, t: 0, heroP: 0, scrollP: 0, w: {}, target: {} };
    KEYS.forEach(function (k) { S.w[k] = S.target[k] = (k === sceneNow ? 1 : 0); });
    var lerp = function (a, b, k) { return a + (b - a) * k; };
    var rgba = function (c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a.toFixed(3) + ')'; };

    function lobes(pal, inten, cx, cy, Smin, rot, open) {
      ctx.globalCompositeOperation = pal.mode;
      for (var i = 0; i < 6; i++) {
        var a = rot + i * Math.PI / 3, odd = i % 2;
        var r = Smin * open * (odd ? 1.2 : 1);
        var x = cx + Math.cos(a) * r * 1.3, y = cy + Math.sin(a) * r * 0.86;
        var rad = Smin * (0.34 + 0.045 * Math.sin(S.t * 0.42 + i * 1.7)) * (odd ? 0.8 : 1);
        var col = odd ? pal.b : pal.a;
        var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, rgba(col, 0.58 * inten)); g.addColorStop(0.55, rgba(col, 0.2 * inten)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
    }
    function draw() {
      var Smin = Math.min(W, H) * 1.15;
      var cx = S.mx * W, cy = S.my * H;
      var rot = S.t * 0.035 + S.scrollP * 2.6;
      var open = 0.17 + S.scrollP * 0.24 + 0.026 * Math.sin(S.t * 0.55) + S.energy * 0.09;
      var inten = (0.6 + S.energy * 0.55) * (1 - S.heroP * 0.32);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);
      var bg = [0, 0, 0], tot = 0;
      KEYS.forEach(function (k) {
        var w = S.w[k]; if (w < 0.001) return;
        lobes(PAL[k], inten * PAL[k].k * w, cx, cy, Smin, rot, open);
        bg[0] += PAL[k].bg[0] * w; bg[1] += PAL[k].bg[1] * w; bg[2] += PAL[k].bg[2] * w; tot += w;
      });
      if (tot) { bg = [bg[0] / tot, bg[1] / tot, bg[2] / tot]; }
      // hueco central con forma de anillo, del color de la escena
      var hr = Smin * (0.22 + open * 0.4);
      var h = ctx.createRadialGradient(cx, cy, 0, cx, cy, hr);
      h.addColorStop(0, rgba(bg, 0.94)); h.addColorStop(0.5, rgba(bg, 0.62)); h.addColorStop(1, rgba(bg, 0));
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = h; ctx.fillRect(0, 0, W, H);
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (now - last < 32) return; // ~30 fps
      var dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      S.t = (now - t0) / 1000;
      S.mx += (S.tx - S.mx) * 0.045; S.my += (S.ty - S.my) * 0.045;
      S.energy *= 0.955;
      KEYS.forEach(function (k) { S.w[k] = lerp(S.w[k], S.target[k], Math.min(1, dt / 0.18)); if (Math.abs(S.w[k] - S.target[k]) < 0.002) S.w[k] = S.target[k]; });
      draw();
    }
    function start() { if (!raf && !reduced && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    function resize() { W = Math.max(2, Math.round(window.innerWidth * 1.12 * SC)); H = Math.max(2, Math.round(window.innerHeight * 1.12 * SC)); cv.width = W; cv.height = H; draw(); }
    function onScrollBg() {
      var vh = window.innerHeight, max = Math.max(1, document.documentElement.scrollHeight - vh);
      S.scrollP = clamp(window.scrollY / max, 0, 1);
      S.heroP = clamp(window.scrollY / vh, 0, 1);
      if (S.heroP >= 1) { S.tx = 0.5; S.ty = 0.46; }
      if (reduced) draw();
    }
    window.addEventListener('pointermove', function (e) {
      if (reduced || S.heroP >= 1) return;
      var nx = e.clientX / window.innerWidth, ny = e.clientY / window.innerHeight;
      var d = Math.abs(nx - S.tx) + Math.abs(ny - S.ty);
      S.tx = 0.5 + (nx - 0.5) * 0.7; S.ty = 0.46 + (ny - 0.46) * 0.6;
      S.energy = Math.min(1, S.energy + d * 2.2);
    }, { passive: true });
    document.addEventListener('notra:scene', function (e) {
      var sc = PAL[e.detail] ? e.detail : 'light';
      KEYS.forEach(function (k) { S.target[k] = k === sc ? 1 : 0; });
      if (reduced) { KEYS.forEach(function (k) { S.w[k] = S.target[k]; }); draw(); }
    });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    onResize(resize); onScroll(onScrollBg);
    resize(); onScrollBg(); start();
    if (RM.addEventListener) RM.addEventListener('change', function (e) { reduced = e.matches; reduced ? (stop(), draw()) : start(); });
  }

  /* =====================================================================
     initHeader · ocultar al bajar, progreso, reloj, sección activa, brillo
     ===================================================================== */
  function initHeader() {
    var header = $('#header'); if (!header) return;
    var bar = $('.progress i', header), lastY = window.scrollY;
    var links = $$('.nav a, .side-index a');
    var sideDot = $('.side-index__dot');
    var secs = ['inicio', 'que-es', 'funciones', 'como-funciona', 'para-quien', 'recorrido', 'contacto'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var curId = null;
    var update = function () {
      var y = window.scrollY, max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (bar) bar.style.transform = 'scaleX(' + clamp(y / max, 0, 1).toFixed(4) + ')';
      var menuOpen = $('#menu') && !$('#menu').hidden;
      var focusIn = header.contains(document.activeElement);
      if (y > 140 && y > lastY + 4 && !menuOpen && !focusIn) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y <= 140) header.classList.remove('is-hidden');
      lastY = y;
      // sección activa
      var mid = window.innerHeight * 0.4, id = null;
      secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) id = s.id; });
      if (id !== curId) {
        curId = id;
        links.forEach(function (a) { var on = a.getAttribute('href') === '#' + id; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
        if (sideDot) { var act = $('.side-index a[aria-current="true"]'); if (act) sideDot.style.transform = 'translateY(' + (act.offsetTop + act.offsetHeight / 2 - 2.5) + 'px)'; }
      }
    };
    header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
    onScroll(update); update();
    // reloj
    var rel = D.reloj || {}, zone = rel.zona || 'Europe/Madrid';
    $$('[data-clock-city]').forEach(function (c) { c.textContent = rel.ciudad || 'Sevilla'; });
    var fmt; try { fmt = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: zone }); } catch (e) { fmt = null; }
    var tick = function () { var s = fmt ? fmt.format(new Date()) : new Date().toTimeString().slice(0, 5); $$('[data-clock]').forEach(function (t) { t.textContent = s; t.setAttribute('datetime', s); }); };
    tick(); setInterval(tick, 10000);
    // brillo del logo cada 5 s
    var brand = $('.brand');
    if (brand && !reduced) setInterval(function () { if (document.hidden) return; brand.classList.remove('is-shining'); void brand.offsetWidth; brand.classList.add('is-shining'); }, 5000);
  }

  /* =====================================================================
     initMenu · menú a pantalla completa (móvil)
     ===================================================================== */
  function initMenu() {
    var btn = $('.menu-btn'), menu = $('#menu'); if (!btn || !menu) return;
    $$('.menu__list li', menu).forEach(function (li, i) { li.style.setProperty('--mi', i); });
    $('.menu__foot', menu).style.setProperty('--mi', 7);
    var closeT;
    var focusables = function () { return $$('a[href],button:not([disabled])', menu).filter(function (e) { return e.offsetParent !== null; }); };
    function open() {
      clearTimeout(closeT); menu.hidden = false; root.classList.add('is-locked');
      btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-label', 'Cerrar menú');
      requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.add('is-open'); }); });
      setTimeout(function () { var f = focusables()[0]; if (f) f.focus(); }, 60);
      document.addEventListener('keydown', onKey);
    }
    function close(restore) {
      if (menu.hidden) return;
      menu.classList.remove('is-open'); root.classList.remove('is-locked');
      btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Abrir menú');
      document.removeEventListener('keydown', onKey);
      closeT = setTimeout(function () { menu.hidden = true; }, reduced ? 0 : 600);
      if (restore !== false) btn.focus({ preventScroll: true });
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {
        var f = focusables(); if (!f.length) return;
        var first = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
    }
    btn.addEventListener('click', function () { menu.hidden ? open() : close(); });
    $$('[data-menu-close]', menu).forEach(function (b) { b.addEventListener('click', function () { close(); }); });
    $$('.menu__list a', menu).forEach(function (a) {
      a.addEventListener('click', function () { close(false); var t = document.querySelector(a.getAttribute('href')); if (t) setTimeout(function () { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }, 650); });
    });
    mq('(min-width: 1024px)').addEventListener('change', function (e) { if (e.matches) close(false); });
  }

  /* =====================================================================
     initIntro · telón con saludo y porcentaje real de carga
     ===================================================================== */
  function initIntro() {
    if (!root.classList.contains('intro-on')) { introResolve(); return; }
    root.classList.add('intro-live');
    var el = $('#intro'), pctEl = $('[data-intro-pct]');
    try { sessionStorage.setItem('notra-intro', '1'); } catch (e) {}
    var tasks = [];
    if (document.fonts && document.fonts.ready) tasks.push(document.fonts.ready);
    $$('img').filter(function (i) { return i.getAttribute('loading') !== 'lazy'; }).slice(0, 8).forEach(function (img) {
      tasks.push(img.complete ? Promise.resolve() : new Promise(function (r) { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }));
    });
    var hv = (D.heroVideos || [])[0];
    if (hv && hv.poster) tasks.push(new Promise(function (r) { var im = new Image(); im.onload = im.onerror = r; im.src = hv.poster; }));
    var done = 0, total = tasks.length || 1, shown = 0, finished = false, t0 = performance.now(), allLoaded = false;
    tasks.forEach(function (p) { Promise.resolve(p).then(function () { done++; if (done >= total) allLoaded = true; }); });
    var stepPct = function () {
      var real = Math.round(done / total * 100);
      shown += Math.max(1, Math.round((real - shown) * 0.25)); if (shown > real) shown = real;
      if (pctEl) pctEl.textContent = shown + ' %';
      if (!finished) requestAnimationFrame(stepPct);
    };
    requestAnimationFrame(function () { el.classList.add('is-hello'); });
    var markT = setTimeout(function () { el.classList.add('is-mark'); stepPct(); }, 900);
    var leave = function () {
      if (finished) return; finished = true; clearTimeout(markT);
      if (pctEl) pctEl.textContent = Math.round(done / total * 100) + ' %';
      el.classList.add('is-mark', 'is-out');
      ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { window.removeEventListener(ev, skip, true); });
      introResolve();
      setTimeout(function () { el.classList.add('is-gone'); root.classList.remove('intro-on'); }, 1000);
    };
    var skip = function () { leave(); };
    ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, skip, { capture: true, passive: true }); });
    var watch = function () {
      if (finished) return;
      var t = performance.now() - t0;
      if ((allLoaded && t > 1900) || t > 2500) leave(); else setTimeout(watch, 100);
    };
    setTimeout(watch, 300);
  }

  /* =====================================================================
     initReveal · titulares por líneas y entradas (subir, lado, escala, máscara)
     ===================================================================== */
  function initReveal() {
    $$('[data-lines]').forEach(function (h) { $$('.line', h).forEach(function (l, i) { l.style.setProperty('--li', i); }); });
    var els = $$('[data-lines], [data-reveal]');
    root.classList.add('reveal-ready');
    if (reduced || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; io.unobserve(el);
        if (el.closest('.hero')) introDone.then(function () { setTimeout(function () { el.classList.add('is-in'); }, 80); });
        else el.classList.add('is-in');
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* =====================================================================
     initParallax · desplazamiento relativo de imágenes (45 px / 20 px)
     ===================================================================== */
  function initParallax() {
    if (reduced) return;
    var els = $$('[data-parallax]');
    if (!els.length) return;
    var update = function () {
      var vh = window.innerHeight, amp = window.innerWidth < 768 ? 20 : 45;
      els.forEach(function (el) {
        var box = el.parentElement.getBoundingClientRect();
        if (box.bottom < -60 || box.top > vh + 60) return;
        var p = ((box.top + box.height / 2) - vh / 2) / (vh / 2 + box.height / 2);
        el.style.transform = 'translate3d(0,' + (-clamp(p, -1, 1) * amp).toFixed(1) + 'px,0)';
      });
    };
    onScroll(update); onResize(update); update();
  }

  /* =====================================================================
     Palabras rotatorias (data-words separadas por |)
     ===================================================================== */
  function buildRotator(rot) {
    var words = (rot.getAttribute('data-words') || '').split('|').map(function (w) { return w.trim(); }).filter(Boolean);
    if (words.length < 2) return null;
    rot.innerHTML = words.map(function (w, i) { return '<span class="rot__w' + (i === 0 ? ' is-on' : '') + '"' + (i ? ' aria-hidden="true"' : '') + '>' + esc(w) + '</span>'; }).join('');
    var spans = $$('.rot__w', rot), idx = 0;
    // el ancho se anima hasta el de la palabra visible (la línea centrada se recoloca suave)
    var fit = function () {
      var cs = getComputedStyle(rot), padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      rot.style.width = Math.ceil(spans[idx].getBoundingClientRect().width + padX) + 'px';
    };
    fit(); onResize(fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    return {
      length: words.length,
      fit: fit,
      set: function (i) {
        if (i === idx) return;
        var prev = idx; idx = i; fit();
        spans.forEach(function (s, k) {
          s.classList.remove('is-on', 'is-off');
          if (k === prev) s.classList.add('is-off');
          if (k === i) { s.classList.add('is-on'); s.removeAttribute('aria-hidden'); } else s.setAttribute('aria-hidden', 'true');
        });
      },
      get index() { return idx; },
    };
  }
  function initRotators() {
    $$('.rot').forEach(function (rot) {
      if (rot.closest('.hero')) return; // la portada sincroniza su palabra con los vídeos
      var r = buildRotator(rot); if (!r || reduced) return;
      var i = 0, timer = null, sec = rot.closest('section');
      var run = function (on) { clearInterval(timer); if (on) timer = setInterval(function () { i = (i + 1) % r.length; r.set(i); }, 2800); };
      visible(sec || rot, run, { threshold: 0.15 });
    });
  }

  /* =====================================================================
     initHero · vídeo dentro del titular + palabra rotatoria + pantalla completa
     ===================================================================== */
  function initHero() {
    var hero = $('.hero'); if (!hero) return;
    var list = D.heroVideos || [];
    var rot = $('.rot', hero), r = rot ? buildRotator(rot) : null;
    var thumb = $('[data-hero-thumb]', hero), tBox = $('.hero__thumb-videos', hero);
    var full = $('[data-hero-full]', hero), fBox = $('.hero__full-videos', hero);
    var btn = $('[data-hero-vidbtn]', hero), block = $('[data-hero-block]', hero);
    if (!list.length || !thumb) { if (thumb) thumb.style.display = 'none'; if (btn) btn.hidden = true; return; }
    var mk = function (v, i) {
      if (reduced) return '<img src="' + esc(v.poster) + '" alt="" class="' + (i === 0 ? 'is-on' : '') + '" decoding="async">';
      return '<video muted loop playsinline preload="' + (i === 0 ? 'auto' : 'none') + '" poster="' + esc(v.poster) + '" data-src="' + esc(v.src) + '" class="' + (i === 0 ? 'is-on' : '') + '"></video>';
    };
    tBox.innerHTML = list.map(mk).join('');
    fBox.innerHTML = list.map(mk).join('');
    var tv = $$('video,img', tBox), fv = $$('video,img', fBox);
    var idx = 0, open = false, inView = true, timer = null, leaveT = null;
    var sync = function () {
      tv.forEach(function (v, k) { v.classList.toggle('is-on', k === idx); if (v.tagName === 'VIDEO') (k === idx && inView && !open) ? V.play(v) : V.pause(v); });
      fv.forEach(function (v, k) { v.classList.toggle('is-on', k === idx); if (v.tagName === 'VIDEO') (k === idx && inView && open) ? V.play(v) : V.pause(v); });
      thumb.setAttribute('title', list[idx] ? list[idx].alt : '');
    };
    var setIdx = function (i) { idx = i % list.length; if (r) r.set(idx % r.length); sync(); };
    var rotate = function (on) { clearInterval(timer); if (on && !reduced) timer = setInterval(function () { setIdx(idx + 1); }, 3400); };
    var openFull = function () {
      if (open) return; open = true; clearTimeout(leaveT);
      var a = tv[idx], b = fv[idx];
      if (a && b && a.tagName === 'VIDEO' && b.tagName === 'VIDEO' && a.currentTime) { V.load(b); try { b.currentTime = a.currentTime; } catch (e) {} }
      full.classList.add('is-open'); hero.classList.add('is-video'); btn.textContent = 'Cerrar vídeo a pantalla completa'; sync();
    };
    var closeFull = function () { if (!open) return; open = false; full.classList.remove('is-open'); hero.classList.remove('is-video'); btn.textContent = 'Ver vídeo a pantalla completa'; sync(); };
    var lastType = '';
    thumb.addEventListener('pointerdown', function (e) { lastType = e.pointerType; });
    thumb.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') openFull(); });
    thumb.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') leaveT = setTimeout(closeFull, 260); });
    thumb.addEventListener('click', function () { if (lastType === 'mouse') return; open ? closeFull() : openFull(); });
    btn.addEventListener('click', function () { open ? closeFull() : openFull(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { closeFull(); } });
    hero.addEventListener('click', function (e) { if (open && !thumb.contains(e.target) && e.target !== btn && !e.target.closest('a')) closeFull(); });
    visible(hero, function (on) { inView = on; if (!on) closeFull(); rotate(on); sync(); }, { threshold: 0.15 });
    introDone.then(function () { sync(); });
    // el bloque central sube un poco al hacer scroll (sin desvanecerse del todo)
    if (!reduced && block) onScroll(function () {
      var p = clamp(window.scrollY / window.innerHeight, 0, 1);
      block.style.transform = 'translate3d(0,' + (-p * 70).toFixed(1) + 'px,0)';
      block.style.opacity = (1 - p * 0.18).toFixed(3);
    });
  }

  /* =====================================================================
     initShapes · formas del fondo de marca (entrada escalonada + parallax)
     ===================================================================== */
  function initShapes() {
    $$('[data-shapes]').forEach(function (box) {
      var items = $$('.sh', box);
      var show = function () { box.classList.add('is-in'); };
      if (box.closest('.hero')) introDone.then(function () { setTimeout(show, 120); }); else visible(box, function (on) { if (on) show(); }, { threshold: 0.1 });
      if (reduced) return;
      var host = box.parentElement, mx = 0, my = 0;
      var apply = function () {
        var r = host.getBoundingClientRect(), vh = window.innerHeight;
        if (r.bottom < 0 || r.top > vh) return;
        var p = clamp(-r.top / Math.max(1, r.height), -1, 1);
        items.forEach(function (it, k) {
          var depth = 0.6 + (k % 3) * 0.35, x = parseFloat(it.style.getPropertyValue('--x')) || 50;
          var dir = x < 50 ? -1 : 1;
          it.style.setProperty('--px', (dir * p * 90 * depth + mx * 18 * depth).toFixed(1) + 'px');
          it.style.setProperty('--py', (p * -60 * depth + my * 14 * depth).toFixed(1) + 'px');
        });
      };
      host.addEventListener('pointermove', function (e) {
        var r = host.getBoundingClientRect();
        mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; apply();
      }, { passive: true });
      onScroll(apply); onResize(apply); apply();
    });
  }

  /* =====================================================================
     initLoops · cintas que nunca se quedan vacías (clona según el ancho)
     ===================================================================== */
  var loops = [];
  function buildLoops() {
    loops = [];
    $$('[data-loop]').forEach(function (loop) {
      var track = $('.loop__track', loop); if (!track) return;
      $$('[data-clone]', track).forEach(function (c) { c.remove(); });
      var originals = Array.prototype.slice.call(track.children);
      track.style.transform = '';
      if (reduced || !originals.length) return;
      var baseW = track.scrollWidth;
      if (!baseW) return;
      var need = loop.clientWidth + baseW, sets = 1;
      while (baseW * sets < need && sets < 40) {
        originals.forEach(function (o) {
          var c = o.cloneNode(true); c.setAttribute('data-clone', ''); c.setAttribute('aria-hidden', 'true');
          $$('a,button,[tabindex]', c).forEach(function (f) { f.setAttribute('tabindex', '-1'); });
          $$('[id]', c).forEach(function (n) { n.removeAttribute('id'); });
          track.appendChild(c);
        });
        sets++;
      }
      var dir = Number(loop.getAttribute('data-loop-dir')) === -1 ? -1 : 1;
      var speed = Number(loop.getAttribute('data-loop-speed')) || 40;
      var st = { el: loop, track: track, baseW: baseW, x: dir === 1 ? 0 : -baseW, dir: dir, speed: speed, paused: false, inView: true };
      loop.onmouseenter = function () { st.paused = true; }; loop.onmouseleave = function () { st.paused = false; };
      loop.onfocusin = function () { st.paused = true; }; loop.onfocusout = function () { st.paused = false; };
      if (loop._io) loop._io.disconnect();
      loop._io = visible(loop, function (on) { st.inView = on; }, { threshold: 0 });
      loops.push(st);
    });
  }
  function initLoops() {
    buildLoops();
    var last = performance.now();
    var step = function (now) {
      requestAnimationFrame(step);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (reduced || document.hidden) return;
      loops.forEach(function (s) {
        if (s.paused || !s.inView) return;
        s.x -= s.dir * s.speed * dt;
        if (s.x <= -s.baseW) s.x += s.baseW;
        if (s.x > 0) s.x -= s.baseW;
        s.track.style.transform = 'translate3d(' + s.x.toFixed(2) + 'px,0,0)';
      });
    };
    requestAnimationFrame(step);
    var lastW = window.innerWidth;
    onResize(function () { if (Math.abs(window.innerWidth - lastW) > 2) { lastW = window.innerWidth; buildLoops(); } });
  }

  /* =====================================================================
     initPillars · pilares con vídeo sincronizado (scroll, ratón, teclado, toque)
     ===================================================================== */
  function initPillars() {
    var wrap = $('[data-pillars]'); if (!wrap) return;
    var items = $$('.pillar', wrap), tabs = $$('.pillar__tab', wrap), vids = $$('.stage__video', wrap);
    var stage = $('#pillar-stage'), num = $('[data-stage-num]'), name = $('[data-stage-name]'), bar = $('[data-stage-bar]');
    var data = D.pilares || [], active = 0, stageVisible = false;
    var desktop = mq('(min-width: 1024px)');
    var playActive = function () { vids.forEach(function (v, k) { (k === active && stageVisible && desktop.matches) ? V.play(v) : V.pause(v); }); };
    var set = function (i) {
      active = i;
      items.forEach(function (it, k) { it.classList.toggle('is-active', k === i); });
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.setAttribute('tabindex', k === i ? '0' : '-1'); });
      vids.forEach(function (v, k) { v.classList.toggle('is-active', k === i); });
      if (stage) stage.setAttribute('aria-labelledby', 'pt-' + i);
      if (num) num.textContent = pad(i + 1);
      if (name && data[i]) name.textContent = data[i].nombre;
      playActive();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        set(i);
        if (desktop.matches) {
          var it = items[i], r = it.getBoundingClientRect();
          var y = window.scrollY + r.top - (window.innerHeight - r.height) / 2;
          window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
        }
      });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, j = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') j = (i + 1) % n;
        else if (k === 'ArrowUp' || k === 'ArrowLeft') j = (i - 1 + n) % n;
        else if (k === 'Home') j = 0; else if (k === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); tabs[j].focus(); tabs[j].click(); }
      });
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && desktop.matches) set(Number(e.target.getAttribute('data-i'))); });
      }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
      items.forEach(function (it) { io.observe(it); });
    }
    if (stage) visible(stage, function (on) { stageVisible = on; if (on) V.load(vids[active]); playActive(); }, { threshold: 0.25 });
    // barra que avanza con el vídeo
    var loopBar = function () {
      requestAnimationFrame(loopBar);
      var v = vids[active]; if (!v || !bar || !stageVisible) return;
      var p = v.duration ? v.currentTime / v.duration : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    };
    if (!reduced) requestAnimationFrame(loopBar);
    desktop.addEventListener('change', playActive);
    // vídeos en línea (móvil): solo se reproduce el visible
    $$('.pillar__inline', wrap).forEach(function (box) {
      var v = $('video', box);
      visible(box, function (on) { (on && !desktop.matches) ? V.play(v) : V.pause(v); }, { threshold: 0.4 });
    });
  }

  /* =====================================================================
     initFeatures · tarjetas de funciones: animación al verse, vídeo y ficha lateral
     ===================================================================== */
  function initFeatures() {
    var grid = $('.bento'); if (!grid) return;
    var byId = {};
    (D.servicios || []).forEach(function (g) { (g.items || []).forEach(function (it) { byId[it.id] = { it: it, g: g }; }); });
    $$('.feat', grid).forEach(function (card) {
      var v = $('[data-feat-video] video', card);
      visible(card, function (on) { card.classList.toggle('is-in', on || reduced); if (v) on ? V.play(v) : V.pause(v); }, { threshold: 0.25 });
    });
    grid.addEventListener('click', function (e) {
      // toda la tarjeta abre la ficha; el botón «+» es el control accesible (foco y teclado)
      var card = e.target.closest && e.target.closest('.feat'); if (!card) return;
      if (e.target.closest('a') && !e.target.closest('[data-feat-open]')) return;
      var btn = $('[data-feat-open]', card); if (!btn) return;
      var rec = byId[btn.getAttribute('data-feat-open')]; if (!rec) return;
      var it = rec.it, g = rec.g;
      var media = it.video ? '<div class="drawer__media">' + (reduced
        ? '<img src="' + esc(it.poster) + '" alt="" loading="lazy">'
        : '<video muted loop playsinline autoplay preload="auto" poster="' + esc(it.poster) + '" src="' + esc(it.video) + '" aria-hidden="true"></video>') +
        '</div>' : '';
      var html = '<p class="drawer__kicker">Funciones · ' + esc(g.grupo) + ' ' + esc(g.nombre) + '</p>' +
        '<h2 class="drawer__title" id="drawer-title">' + esc(it.titulo) + '</h2>' +
        (it.beneficio ? '<p class="drawer__lead">' + esc(it.beneficio) + '</p>' : '') + media +
        (it.necesidad ? '<h3>El reto</h3><p>' + esc(it.necesidad) + '</p>' : '') +
        (it.descripcion || it.detalle ? '<h3>Cómo lo resuelve Notradi</h3>' + (it.descripcion ? '<p>' + esc(it.descripcion) + '</p>' : '') + (it.detalle ? '<p>' + esc(it.detalle) + '</p>' : '') : '') +
        '<a class="btn btn--solid" href="#contacto" data-interes="' + esc(it.titulo) + '" data-drawer-cta>Pide información sobre esto<svg class="ico ico--arrow" aria-hidden="true"><use href="#i-arrow"/></svg></a>';
      Drawer.open(html, { trigger: btn });
      var cta = $('[data-drawer-cta]');
      if (cta) cta.addEventListener('click', function (ev) { ev.preventDefault(); interest(cta.getAttribute('data-interes')); Drawer.close(); setTimeout(function () { goTo('#contacto'); }, reduced ? 0 : 420); });
    });
  }

  /* =====================================================================
     initProcess · las cuatro fases se encienden en orden al llegar
     ===================================================================== */
  function initProcess() {
    var p = $('[data-proc]'); if (!p) return;
    if (reduced) { p.classList.add('is-in'); return; }
    var io = visible(p, function (on) { if (on) { p.classList.add('is-in'); if (io) io.disconnect(); } }, { threshold: 0.35 });
  }

  /* =====================================================================
     initSolutions · el vídeo de cada panel solo corre con el panel a la vista
     ===================================================================== */
  function initSolutions() {
    $$('.sol').forEach(function (s) {
      var v = $('video', s);
      visible(s, function (on) { s.classList.toggle('is-in', on || reduced); if (v) on ? V.play(v) : V.pause(v); }, { threshold: 0.3 });
    });
  }

  /* =====================================================================
     Panel lateral (fichas y textos legales)
     ===================================================================== */
  var Drawer = (function () {
    var el = $('#drawer'); if (!el) return { open: function () {}, close: function () {}, isOpen: function () { return false; } };
    var panel = $('.drawer__panel', el), content = $('#drawer-content'), last = null, isOpen = false, onClose = null, hideT;
    var focusables = function () { return $$('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])', panel).filter(function (e) { return e.offsetParent !== null; }); };
    var onKey = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {
        var f = focusables(); if (!f.length) return;
        var first = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
    };
    function open(html, opts) {
      opts = opts || {}; clearTimeout(hideT);
      last = opts.trigger || document.activeElement; onClose = opts.onClose || null;
      content.innerHTML = html; el.hidden = false; root.classList.add('is-locked'); isOpen = true;
      panel.scrollTop = 0;
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-open'); }); });
      setTimeout(function () { var t = $('#drawer-title', content); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } else panel.focus({ preventScroll: true }); }, 80);
      document.addEventListener('keydown', onKey);
    }
    function close() {
      if (!isOpen) return; isOpen = false;
      el.classList.remove('is-open'); root.classList.remove('is-locked');
      document.removeEventListener('keydown', onKey);
      hideT = setTimeout(function () { el.hidden = true; content.innerHTML = ''; }, reduced ? 0 : 560);
      if (last && document.contains(last)) { try { last.focus({ preventScroll: true }); } catch (e) {} }
      var cb = onClose; onClose = null; if (cb) cb();
    }
    $$('[data-drawer-close]', el).forEach(function (b) { b.addEventListener('click', close); });
    return { open: open, close: close, isOpen: function () { return isOpen; } };
  })();

  /* =====================================================================
     initTour · carrusel (flechas, teclado, gesto) + ficha lateral
     ===================================================================== */
  function initTour() {
    var tour = $('[data-tour]'); if (!tour) return;
    var items = D.recorrido || [];
    var slides = $$('.tour__slide', tour), thumbs = $$('.tour__thumb', tour), strip = $('.tour__strip', tour), stage = $('.tour__stage', tour);
    var num = $('[data-tour-num]', tour), title = $('[data-tour-title]', tour), openBtn = $('.tour__open', tour);
    var n = slides.length, i = 0, inView = false, slideTimers = [];
    var mediaOf = function (k) { return slides[k] ? $('video', slides[k]) : null; };
    var syncMedia = function () {
      slides.forEach(function (s, k) {
        var v = $('video', s); if (v) (k === i && inView) ? V.play(v) : V.pause(v);
        var sl = $('[data-slides]', s); if (sl) runSlides(sl, k === i && inView);
      });
    };
    var center = function () {
      if (!strip || strip.scrollWidth <= strip.clientWidth) return;
      var t = thumbs[i]; var left = t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2;
      strip.scrollTo({ left: left, behavior: reduced ? 'auto' : 'smooth' });
    };
    var go = function (k, focusThumb) {
      i = (k + n) % n;
      slides.forEach(function (s, j) { s.classList.toggle('is-active', j === i); s.setAttribute('aria-hidden', String(j !== i)); });
      thumbs.forEach(function (t, j) { t.classList.toggle('is-active', j === i); t.setAttribute('aria-selected', String(j === i)); t.setAttribute('tabindex', j === i ? '0' : '-1'); });
      if (num) num.textContent = pad(i + 1);
      if (title && items[i]) { title.textContent = items[i].titulo; title.classList.remove('is-swap'); void title.offsetWidth; title.classList.add('is-swap'); }
      if (focusThumb) thumbs[i].focus({ preventScroll: true });
      // precarga del siguiente
      var nx = mediaOf((i + 1) % n); if (nx && inView) nx.setAttribute('preload', 'metadata');
      center(); syncMedia();
    };
    $('.tour__arrow--prev', tour).addEventListener('click', function () { go(i - 1); });
    $('.tour__arrow--next', tour).addEventListener('click', function () { go(i + 1); });
    thumbs.forEach(function (t, k) {
      t.addEventListener('click', function () { go(k); });
      t.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = k + 1; else if (e.key === 'ArrowLeft') j = k - 1; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); go(j, true); }
      });
    });
    stage.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { go(i + 1); } else if (e.key === 'ArrowLeft') { go(i - 1); } });
    // gesto táctil / arrastre
    var sx = null, sy = null;
    stage.style.touchAction = 'pan-y';
    stage.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', function (e) {
      if (sx === null) return; var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? i + 1 : i - 1);
    });
    stage.addEventListener('pointercancel', function () { sx = null; });
    // ficha lateral
    openBtn.addEventListener('click', function () {
      var it = items[i] || {};
      var hasInfo = it.contexto || it.incluye || it.uso;
      var img = it.thumb || it.poster;
      var html = '<p class="drawer__kicker">Recorrido · ' + pad(i + 1) + ' / ' + pad(n) + '</p>' +
        '<h2 class="drawer__title" id="drawer-title">' + esc(it.titulo || '') + '</h2>' +
        (img ? '<div class="drawer__media"><img src="' + esc(it.poster || img) + '" alt="" loading="lazy"></div>' : '') +
        (hasInfo ?
          (it.contexto ? '<h3>Para qué sirve</h3><p>' + esc(it.contexto) + '</p>' : '') +
          (it.incluye ? '<h3>Qué incluye</h3><p>' + esc(it.incluye) + '</p>' : '') +
          (it.uso ? '<h3>Cómo se usa</h3><p>' + esc(it.uso) + '</p>' : '')
          : '<div class="drawer__pending"><p>Estamos preparando la ficha…</p></div>') +
        '<a class="btn btn--solid" href="#contacto" data-interes="' + esc(it.titulo || 'Notradi') + '" data-drawer-cta>Pide una demo<svg class="ico ico--arrow" aria-hidden="true"><use href="#i-arrow"/></svg></a>';
      Drawer.open(html, { trigger: openBtn });
      var cta = $('[data-drawer-cta]'); if (cta) cta.addEventListener('click', function (e) { e.preventDefault(); interest(cta.getAttribute('data-interes')); Drawer.close(); setTimeout(function () { goTo('#contacto'); }, reduced ? 0 : 420); });
    });
    visible(tour, function (on) { inView = on; syncMedia(); }, { threshold: 0.3 });
    go(0);
  }
  function runSlides(sl, on) {
    clearInterval(sl._t);
    if (!on || reduced) return;
    var imgs = $$('.slides__img', sl), dots = $$('.slides__dots i', sl), k = imgs.findIndex(function (im) { return im.classList.contains('is-active'); });
    sl._t = setInterval(function () {
      k = (k + 1) % imgs.length;
      imgs.forEach(function (im, j) { im.classList.toggle('is-active', j === k); });
      dots.forEach(function (d, j) { d.classList.toggle('is-active', j === k); });
    }, 4500);
  }

  /* =====================================================================
     initLegal · cada documento en su propio panel (#legal-…)
     ===================================================================== */
  function initLegal() {
    var docs = (L && L.documentos) || {};
    var openDoc = function (key, trigger) {
      var d = docs[key]; if (!d) return false;
      var html = '<p class="drawer__kicker">Legal</p><h2 class="drawer__title" id="drawer-title">' + esc(d.titulo) + '</h2>' +
        (d.updated ? '<p class="drawer__meta">Última actualización: ' + esc(d.updated) + '</p>' : '') +
        (d.html ? '<div class="legal-body">' + d.html + '</div>'
          : '<div class="drawer__pending"><p><strong>Texto pendiente.</strong> El titular de la web todavía no ha facilitado este documento.</p></div>');
      Drawer.open(html, {
        trigger: trigger,
        onClose: function () { if (location.hash === '#legal-' + key) history.replaceState(null, '', location.pathname + location.search); },
      });
      // tablas → fichas en móvil
      $$('#drawer-content table').forEach(function (tb) {
        var heads = $$('thead th, tr:first-child th', tb).map(function (th) { return th.textContent.trim(); });
        $$('tbody tr', tb).forEach(function (tr) { $$('td', tr).forEach(function (td, k) { if (heads[k]) td.setAttribute('data-label', heads[k]); }); });
      });
      if (location.hash !== '#legal-' + key) history.replaceState(null, '', '#legal-' + key);
      return true;
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-legal]'); if (!a) return;
      if (openDoc(a.getAttribute('data-legal'), a)) e.preventDefault();
    });
    var fromHash = function () { var m = /^#legal-([\w-]+)$/.exec(location.hash); if (m) openDoc(m[1]); };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  /* =====================================================================
     Interés: los enlaces «Pide información» rellenan el mensaje
     ===================================================================== */
  function interest(topic) {
    var ta = $('#f-mensaje'); if (!ta || !topic) return;
    if (!ta.value.trim() || /^Me interesa: .*\.\s*$/.test(ta.value.trim())) ta.value = 'Me interesa: ' + topic + '.\n\n';
  }
  function goTo(sel) { var t = $(sel); if (t) t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); }
  function initInterest() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-interes]'); if (!a || a.hasAttribute('data-drawer-cta')) return;
      interest(a.getAttribute('data-interes'));
    });
  }

  /* =====================================================================
     initForm · validación, estados y envío honesto
     ===================================================================== */
  function initForm() {
    var f = $('#contact-form'); if (!f) return;
    var started = performance.now();
    var btn = $('.form__submit', f), label = $('.btn__label', btn), status = $('.form__status', f);
    var email = (D.contacto && D.contacto.email) || '';
    var rules = {
      nombre: function (v) { return v.trim().length >= 2 ? '' : 'Escribe tu nombre.'; },
      empresa: function (v) { return v.trim().length >= 2 ? '' : 'Indica tu empresa u organización.'; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Escribe un correo electrónico válido.'; },
      telefono: function (v) { return !v.trim() || /^[+()\d\s.-]{6,}$/.test(v.trim()) ? '' : 'Revisa el teléfono (solo números, espacios y +).'; },
      mensaje: function (v) { return v.trim().length >= 10 ? '' : 'Cuéntanos un poco más (mínimo 10 caracteres).'; },
    };
    var showErr = function (field, msg) {
      var wrap = field.closest('.field') || field.closest('.check'); var err = wrap && $('.field__err', wrap);
      if (!wrap) return;
      wrap.classList.toggle('is-error', !!msg); field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg || '';
      if (msg) { wrap.classList.remove('is-shake'); void wrap.offsetWidth; wrap.classList.add('is-shake'); }
    };
    var validate = function (name) {
      var el = f.elements[name]; if (!el) return '';
      var msg = name === 'privacidad' ? (el.checked ? '' : 'Debes aceptar la política de privacidad.') : (rules[name] ? rules[name](el.value) : '');
      showErr(el, msg); return msg;
    };
    ['nombre', 'empresa', 'email', 'telefono', 'mensaje'].forEach(function (n) {
      var el = f.elements[n];
      el.addEventListener('blur', function () { if (el.value.trim() || n !== 'telefono') { if (el.getAttribute('aria-invalid') === 'true' || el.value.trim()) validate(n); } });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') validate(n); });
    });
    f.elements.privacidad.addEventListener('change', function () { validate('privacidad'); });
    var setStatus = function (msg, kind) { status.textContent = msg; status.className = 'form__status' + (kind ? ' is-' + kind : ''); };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var names = ['nombre', 'empresa', 'email', 'telefono', 'mensaje', 'privacidad'];
      var bad = names.filter(function (n) { return !!validate(n); });
      if (bad.length) { setStatus('Revisa los campos marcados.', 'error'); f.elements[bad[0]].focus(); return; }
      f.elements.t0.value = String(Math.round((performance.now() - started) / 1000));
      btn.setAttribute('aria-busy', 'true'); btn.disabled = true; label.textContent = 'Enviando…'; setStatus('', '');
      var fail = function (msg) {
        btn.removeAttribute('aria-busy'); btn.disabled = false; label.textContent = 'Enviar mensaje';
        setStatus((msg || 'No hemos podido enviar tu mensaje. Inténtalo de nuevo en unos minutos.') + (email ? ' También puedes escribirnos a ' + email + '.' : ''), 'error');
      };
      if (!window.fetch || location.protocol === 'file:') { fail('Desde este archivo local no se puede enviar el formulario.'); return; }
      var ctrl = window.AbortController ? new AbortController() : null;
      var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
      fetch(f.getAttribute('action'), { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' }, credentials: 'same-origin', signal: ctrl ? ctrl.signal : undefined })
        .then(function (res) { return res.json().catch(function () { return { ok: false }; }).then(function (j) { return { res: res, j: j }; }); })
        .then(function (o) {
          clearTimeout(to);
          if (o.res.ok && o.j && o.j.ok) {
            btn.removeAttribute('aria-busy'); btn.disabled = false; label.textContent = 'Enviar mensaje';
            f.reset(); started = performance.now();
            setStatus(o.j.message || 'Gracias. Hemos recibido tu mensaje y te responderemos lo antes posible.', 'ok');
          } else fail(o.j && o.j.message);
        })
        .catch(function () { clearTimeout(to); fail(); });
    });
  }

  /* =====================================================================
     Vídeos en línea genéricos: solo se reproduce el visible
     ===================================================================== */
  function initLazyVideos() {
    // carga anticipada de vídeos cercanos al viewport (sin reproducir)
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var v = e.target; if (!reduced) v.setAttribute('preload', 'metadata'); io.unobserve(v); } }); }, { rootMargin: '400px 0px' });
    $$('video[data-src]').forEach(function (v) { io.observe(v); });
  }

  /* =====================================================================
     Arranque
     ===================================================================== */
  safe('mountData', mountData);
  safe('initIntro', initIntro);
  safe('initScenes', initScenes);
  safe('initBackground', initBackground);
  safe('initHeader', initHeader);
  safe('initMenu', initMenu);
  safe('initReveal', initReveal);
  safe('initParallax', initParallax);
  safe('initHero', initHero);
  safe('initRotators', initRotators);
  safe('initLoops', initLoops);
  safe('initPillars', initPillars);
  safe('initShapes', initShapes);
  safe('initFeatures', initFeatures);
  safe('initProcess', initProcess);
  safe('initSolutions', initSolutions);
  safe('initTour', initTour);
  safe('initLegal', initLegal);
  safe('initInterest', initInterest);
  safe('initForm', initForm);
  safe('initLazyVideos', initLazyVideos);

  // Recalcular cuando terminan de cargar las fuentes (anchos de cintas, posiciones fijas)
  var refresh = function () { safe('refresh', function () { buildLoops(); }); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener('load', refresh);
  if (RM.addEventListener) RM.addEventListener('change', function (e) { reduced = e.matches; refresh(); });
})();
