"""Composiciones de marca (sección 4 · soluciones): pantalla real dentro de una ventana
sobre el fondo de marca de Notradi, con piezas reales de la interfaz destacadas."""
import math
import os

import cairocffi as cairo
import cv2
import numpy as np

import videos as V
from core import FPS, Video, draw_cursor, draw_ripple, ease, ease_out, load, prog, view, xfade

BRAND_BG = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'img', 'fondo-marca.webp')
W, H = 1280, 800
CARD = (140, 96, 1140, 721)          # ventana: x0, y0, x1, y1 (barra de 36 px + pantalla 1000x589)
BAR = 34
_cache = {}


def brand_bg():
    if 'bg' not in _cache:
        src = cv2.imread(BRAND_BG, cv2.IMREAD_COLOR)
        h, w = src.shape[:2]
        s = max(W * 1.06 / w, H * 1.06 / h)
        big = cv2.resize(src, (int(w * s), int(h * s)), interpolation=cv2.INTER_AREA)
        _cache['bg'] = big
    return _cache['bg']


def rounded_mask(w, h, r):
    surf = cairo.ImageSurface(cairo.FORMAT_A8, w, h)
    ctx = cairo.Context(surf)
    ctx.new_sub_path()
    ctx.arc(w - r, r, r, -math.pi / 2, 0)
    ctx.arc(w - r, h - r, r, 0, math.pi / 2)
    ctx.arc(r, h - r, r, math.pi / 2, math.pi)
    ctx.arc(r, r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()
    ctx.set_source_rgba(0, 0, 0, 1)
    ctx.fill()
    m = np.frombuffer(surf.get_data(), np.uint8).reshape(h, surf.get_stride())[:, :w]
    return m.astype(np.float32) / 255.0


def shadow_layer(w, h, r, blur, spread=0):
    pad = blur * 3
    m = np.zeros((h + 2 * pad, w + 2 * pad), np.float32)
    m[pad:pad + h, pad:pad + w] = rounded_mask(w, h, r)
    m = cv2.GaussianBlur(m, (0, 0), blur)
    return m, pad


def window_chrome():
    """Barra superior de la ventana (puntos y dirección app.notradi.es)."""
    if 'bar' in _cache:
        return _cache['bar']
    x0, y0, x1, y1 = CARD
    w = x1 - x0
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, w, BAR)
    ctx = cairo.Context(surf)
    ctx.set_source_rgb(0.937, 0.945, 0.957)
    ctx.paint()
    for i, c in enumerate([(0.93, 0.42, 0.37), (0.96, 0.75, 0.31), (0.38, 0.77, 0.37)]):
        ctx.set_source_rgb(*c)
        ctx.arc(20 + i * 18, BAR / 2, 5.2, 0, 2 * math.pi)
        ctx.fill()
    # campo de dirección
    pw, ph = 300, 22
    px, py = (w - pw) / 2, (BAR - ph) / 2
    r = ph / 2
    ctx.new_sub_path()
    ctx.arc(px + pw - r, py + r, r, -math.pi / 2, math.pi / 2)
    ctx.arc(px + r, py + r, r, math.pi / 2, 3 * math.pi / 2)
    ctx.close_path()
    ctx.set_source_rgb(1, 1, 1)
    ctx.fill()
    ctx.select_font_face('Inter', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(12)
    text = 'app.notradi.es'
    ext = ctx.text_extents(text)
    tx = px + (pw - ext[2]) / 2 + 6
    ty = py + ph / 2 + ext[3] / 2 - 1
    # candado
    ctx.set_source_rgb(0.42, 0.45, 0.49)
    lx, ly = tx - 15, py + 7
    ctx.rectangle(lx, ly + 4, 8, 6.5)
    ctx.fill()
    ctx.set_line_width(1.4)
    ctx.arc(lx + 4, ly + 4, 2.6, math.pi, 2 * math.pi)
    ctx.stroke()
    ctx.set_source_rgb(0.29, 0.31, 0.35)
    ctx.move_to(tx, ty)
    ctx.show_text(text)
    # línea inferior
    ctx.set_source_rgb(0.86, 0.87, 0.89)
    ctx.rectangle(0, BAR - 1, w, 1)
    ctx.fill()
    buf = np.frombuffer(surf.get_data(), np.uint8).reshape(BAR, surf.get_stride() // 4, 4)[:, :w, :3]
    _cache['bar'] = buf.copy()
    return _cache['bar']


def blend_alpha(dst, src, alpha, x, y):
    """Pega src (BGR) con alpha (0..1, misma forma) en dst en (x, y), recortando bordes."""
    H_, W_ = dst.shape[:2]
    h, w = src.shape[:2]
    X0, Y0 = max(0, x), max(0, y)
    X1, Y1 = min(W_, x + w), min(H_, y + h)
    if X1 <= X0 or Y1 <= Y0:
        return
    sx, sy = X0 - x, Y0 - y
    a = alpha[sy:sy + (Y1 - Y0), sx:sx + (X1 - X0)][..., None]
    s = src[sy:sy + (Y1 - Y0), sx:sx + (X1 - X0)].astype(np.float32)
    d = dst[Y0:Y1, X0:X1].astype(np.float32)
    dst[Y0:Y1, X0:X1] = (d * (1 - a) + s * a).astype(np.uint8)


def darken(dst, alpha, x, y, strength, color=(28, 24, 22)):
    H_, W_ = dst.shape[:2]
    h, w = alpha.shape
    X0, Y0 = max(0, x), max(0, y)
    X1, Y1 = min(W_, x + w), min(H_, y + h)
    if X1 <= X0 or Y1 <= Y0:
        return
    a = alpha[Y0 - y:Y1 - y, X0 - x:X1 - x][..., None] * strength
    d = dst[Y0:Y1, X0:X1].astype(np.float32)
    dst[Y0:Y1, X0:X1] = (d * (1 - a) + np.array(color, np.float32) * a).astype(np.uint8)


class Callout:
    """Pieza real de la interfaz, ampliada y destacada (aparece entre t0 y t1)."""

    def __init__(self, capture, rect, pos, t0, t1, scale=1.35, radius=10):
        x0, y0, x1, y1 = rect
        src = load(capture)[y0:y1, x0:x1]
        w, h = int((x1 - x0) * scale), int((y1 - y0) * scale)
        self.img = cv2.resize(src, (w, h), interpolation=cv2.INTER_CUBIC)
        self.mask = rounded_mask(w, h, radius)
        self.shadow, self.pad = shadow_layer(w, h, radius, 16)
        self.pos, self.t0, self.t1 = pos, t0, t1

    def draw(self, frame, t):
        a_in = ease_out(prog(t, self.t0, self.t0 + 0.45))
        a_out = 1 - ease(prog(t, self.t1 - 0.35, self.t1))
        a = min(a_in, a_out)
        if a <= 0.01:
            return
        x, y = self.pos
        dy = int((1 - a_in) * 18)
        k = 0.94 + 0.06 * a_in
        img, mask, sh = self.img, self.mask, self.shadow
        if k < 0.999:
            h, w = img.shape[:2]
            nw, nh = int(w * k), int(h * k)
            img = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_AREA)
            mask = cv2.resize(mask, (nw, nh), interpolation=cv2.INTER_AREA)
            sh = cv2.resize(sh, (int(sh.shape[1] * k), int(sh.shape[0] * k)), interpolation=cv2.INTER_AREA)
            x += (w - nw) // 2
            y += (h - nh) // 2
        pad = int(self.pad * k)
        darken(frame, sh, x - pad, y - pad + 14 + dy, 0.32 * a)
        blend_alpha(frame, img, mask * a, x, y + dy)


class Sol(Video):
    """Vídeo de marca: fondo + ventana con la pantalla animada + piezas destacadas."""

    def __init__(self, name, dur, page, camera, cursor, clicks, callouts=()):
        super().__init__(name, W, H, dur, page, camera, cursor, clicks)
        self.callouts = list(callouts)
        x0, y0, x1, y1 = CARD
        self.cw, self.ch = x1 - x0, y1 - y0
        self.sw, self.sh = self.cw, self.ch - BAR
        self.card_mask = rounded_mask(self.cw, self.ch, 16)
        self.card_shadow, self.card_pad = shadow_layer(self.cw, self.ch, 16, 34)

    def _frame(self, t):
        bg = brand_bg()
        bh, bw = bg.shape[:2]
        # leve deriva del fondo
        k = t / max(self.dur, 1)
        ox = int((bw - W) / 2 + math.sin(k * math.pi) * 10)
        oy = int((bh - H) / 2 + math.cos(k * math.pi) * 6)
        frame = bg[oy:oy + H, ox:ox + W].copy()
        x0, y0, x1, y1 = CARD
        darken(frame, self.card_shadow, x0 - self.card_pad, y0 - self.card_pad + 26, 0.42)
        # pantalla
        page = self.page(t)
        zoom, cx, cy = self.camera(t)
        scr, s, vx, vy = view(page, self.sw, self.sh, zoom, cx, cy)
        scr = np.ascontiguousarray(scr)
        for (tc, px, py) in self.clicks:
            draw_ripple(scr, (px - vx) * s, (py - vy) * s, t - tc, s)
        if self.cursor is not None:
            c = self.cursor(t)
            if c is not None:
                press = 0.0
                for (tc, _, _) in self.clicks:
                    d = t - tc
                    if -0.06 <= d <= 0.16:
                        press = 1 - abs(d - 0.05) / 0.11
                draw_cursor(scr, (c[0] - vx) * s, (c[1] - vy) * s, self.cursor_size * s, max(0.0, press))
        card = np.empty((self.ch, self.cw, 3), np.uint8)
        card[:BAR] = window_chrome()
        card[BAR:] = scr
        blend_alpha(frame, card, self.card_mask, x0, y0)
        for c in self.callouts:
            c.draw(frame, t)
        return frame


# ------------------------------------------------------------------ vídeos

def s_envios():
    # misma secuencia que ui-envios hasta pasar por «Programar envío»
    page = V.envios_page(full=False)
    camera = V.cam([(0.0, 1.0, 640, 360), (1.2, 1.0, 640, 360), (2.0, 1.25, 900, 320), (5.6, 1.25, 900, 380),
                    (6.4, 1.25, 900, 540), (9.0, 1.25, 900, 540)])
    cursor = V.Cursor([(0.0, 520, 560), (0.4, 520, 560), (1.25, 214, 110), (1.6, 230, 140), (2.2, 992, 202),
                       (3.3, 1000, 214), (3.45, 960, 292), (5.9, 980, 470), (6.4, 1010, 750), (9.0, 1012, 752)])
    clicks = [(1.28, 214, 110), (2.22, 992, 202), (3.47, 960, 292)]
    callouts = [Callout('env_hover_prog', (930, 728, 1244, 772), (790, 662), 6.55, 8.9, scale=1.4)]
    return Sol('sol-envios', 9.0, page, camera, cursor, clicks, callouts)


def s_boletin():
    page = V.noticias_page()
    camera = V.cam([(0.0, 1.0, 640, 360), (0.4, 1.0, 640, 360), (1.0, 1.35, 520, 260), (4.2, 1.35, 760, 260),
                    (5.0, 1.12, 682, 330), (10.0, 1.12, 682, 330)])
    callouts = [Callout('news_hover_bol', (1126, 98, 1244, 134), (958, 118), 7.45, 9.9, scale=1.6)]
    return Sol('sol-boletin', 10.0, page, camera, V.noticias_cursor(), V.noticias_clicks(), callouts)


def s_analiticas():
    page = V.analiticas_page()
    camera = V.cam([(0.0, 1.0, 640, 360), (4.4, 1.0, 640, 360), (5.9, 1.15, 640, 360), (9.0, 1.15, 640, 360)])
    callouts = [Callout('an_mes', (107, 155, 382, 245), (60, 520), 6.0, 8.9, scale=1.25),
                Callout('an_mes', (1007, 261, 1248, 379), (1000, 150), 6.35, 8.9, scale=1.15)]
    return Sol('sol-analiticas', 9.0, page, camera, V.analiticas_cursor(), V.analiticas_clicks(), callouts)


ALL_SOL = [s_envios, s_boletin, s_analiticas]
