"""Compositor de vídeos a partir de capturas reales de app.notradi.es.

Todas las coordenadas de página están en píxeles de captura (1280x800).
Cada vídeo describe, para cada instante t:
  - page(t)   -> imagen BGR 1280x800 (estado de la interfaz)
  - camera(t) -> (zoom, cx, cy)
  - cursor(t) -> (x, y) o None
  - clicks    -> [(t, x, y)]
"""
import math
import os
import subprocess

import cairocffi as cairo
import cv2
import numpy as np

# capturas de app.notradi.es (1280x800); en esta carpeta ya llevan la privacidad aplicada
CAP = os.environ.get('NOTRADI_CAPTURAS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'capturas')
PW, PH = 1280, 800
FPS = 25

_cache = {}


def load(name):
    """Carga una captura (ya con la privacidad aplicada)."""
    if name not in _cache:
        img = None
        for ext in ('.png', '.webp'):
            path = os.path.join(CAP, name + ext)
            if os.path.exists(path):
                img = cv2.imread(path, cv2.IMREAD_COLOR)
                break
        if img is None:
            raise FileNotFoundError(name)
        from privacy import apply as privacy
        _cache[name] = privacy(name, img)
    return _cache[name]


# ---------------------------------------------------------------- easing

def clamp01(t):
    return 0.0 if t < 0 else 1.0 if t > 1 else t


def ease(t):
    t = clamp01(t)
    return 4 * t * t * t if t < 0.5 else 1 - pow(-2 * t + 2, 3) / 2


def ease_out(t):
    t = clamp01(t)
    return 1 - pow(1 - t, 3)


def prog(t, t0, t1):
    """Progreso lineal 0..1 de t entre t0 y t1."""
    if t1 <= t0:
        return 1.0 if t >= t1 else 0.0
    return clamp01((t - t0) / (t1 - t0))


class Track:
    """Pista de claves [(t, *valores)] con interpolación suavizada."""

    def __init__(self, keys):
        self.keys = sorted(keys, key=lambda k: k[0])

    def at(self, t):
        ks = self.keys
        if t <= ks[0][0]:
            return ks[0][1:]
        for a, b in zip(ks, ks[1:]):
            if t <= b[0]:
                p = ease(prog(t, a[0], b[0]))
                return tuple(av + (bv - av) * p for av, bv in zip(a[1:], b[1:]))
        return ks[-1][1:]


# ---------------------------------------------------------------- mezclas

def xfade(a, b, p):
    if p <= 0:
        return a
    if p >= 1:
        return b
    return cv2.addWeighted(a, 1 - p, b, p, 0)


def region_xfade(base, other, rect, p):
    """Mezcla 'other' sobre 'base' solo dentro de rect (x0,y0,x1,y1)."""
    if p <= 0:
        return base
    x0, y0, x1, y1 = rect
    out = base.copy()
    if p >= 1:
        out[y0:y1, x0:x1] = other[y0:y1, x0:x1]
    else:
        out[y0:y1, x0:x1] = cv2.addWeighted(base[y0:y1, x0:x1], 1 - p, other[y0:y1, x0:x1], p, 0)
    return out


def bg_color(img, rect):
    x0, y0, x1, y1 = rect
    roi = img[y0:y1, x0:x1].reshape(-1, 3)
    vals, counts = np.unique(roi, axis=0, return_counts=True)
    return tuple(int(v) for v in vals[counts.argmax()])


def text_lines(img, rect, thr=150):
    """Bandas de líneas de texto dentro de rect: [(y0, y1, x0, x1)] en coords de página.

    Usa solo píxeles claramente oscuros (texto) y une tildes y descendentes a su línea."""
    x0, y0, x1, y1 = rect
    roi = img[y0:y1, x0:x1].astype(np.int16)
    bg = np.array(bg_color(img, rect), np.int16)
    mask = (np.abs(roi - bg).sum(axis=2) > thr)
    rows = mask.any(axis=1)
    bands = []
    y, n = 0, len(rows)
    while y < n:
        if rows[y]:
            s = y
            while y < n and rows[y]:
                y += 1
            bands.append([s, y])
        else:
            y += 1
    # tildes (bandas bajas justo encima de una línea) y restos de descendentes (justo debajo)
    merged = []
    i = 0
    while i < len(bands):
        b = bands[i]
        if b[1] - b[0] < 6 and i + 1 < len(bands) and bands[i + 1][0] - b[1] <= 3:
            bands[i + 1][0] = b[0]
            i += 1
            continue
        if merged and b[1] - b[0] < 5 and b[0] - merged[-1][1] <= 2:
            merged[-1][1] = b[1]
            i += 1
            continue
        merged.append(b)
        i += 1
    lines = []
    for s, e in merged:
        band = mask[s:e]
        cols = np.where(band.any(axis=0))[0]
        if len(cols):
            lines.append((y0 + s, y0 + e, x0 + int(cols[0]), x0 + int(cols[-1]) + 1))
    return lines


class Typing:
    """Efecto de escritura: revela el texto de 'after' dentro de rect, línea a línea."""

    def __init__(self, after, rect, pad=3, caret=True, lines=None, merge=False):
        self.after = after
        self.rect = rect
        self.bg = bg_color(after, rect)
        self.lines = lines or text_lines(after, rect)
        if merge and self.lines:
            # une bandas muy cercanas (acentos, comas) en una sola línea
            merged = [list(self.lines[0])]
            for l in self.lines[1:]:
                if l[0] - merged[-1][1] <= 3:
                    m = merged[-1]
                    merged[-1] = [m[0], l[1], min(m[2], l[2]), max(m[3], l[3])]
                else:
                    merged.append(list(l))
            self.lines = [tuple(m) for m in merged]
        self.pad = pad
        self.caret = caret
        self.total = sum(l[3] - l[2] for l in self.lines) or 1
        # color del texto para el cursor de escritura
        x0, y0, x1, y1 = rect
        roi = after[y0:y1, x0:x1].reshape(-1, 3).astype(int)
        d = np.abs(roi - np.array(self.bg)).sum(axis=1)
        self.ink = tuple(int(v) for v in roi[d.argmax()]) if len(roi) else (40, 40, 40)

    def frame(self, base, p, show_caret=True):
        """base: imagen de fondo (normalmente 'after' con el texto oculto)."""
        out = base.copy()
        pad = self.pad
        budget = p * self.total
        caret_at = None
        for (ly0, ly1, lx0, lx1) in self.lines:
            w = lx1 - lx0
            a0, a1 = ly0 - pad, ly1 + pad
            if budget >= w:
                out[a0:a1, lx0 - pad:lx1 + pad] = self.after[a0:a1, lx0 - pad:lx1 + pad]
                budget -= w
                caret_at = (lx1 + 1, a0, a1)
                continue
            if budget > 0:
                xr = lx0 + int(budget)
                out[a0:a1, lx0 - pad:xr] = self.after[a0:a1, lx0 - pad:xr]
                caret_at = (xr + 1, a0, a1)
                budget = 0
            elif caret_at is None:
                caret_at = (lx0, a0, a1)
            break
        if self.caret and show_caret and caret_at is not None and p < 1:
            x, a0, a1 = caret_at
            cv2.line(out, (x, a0 + 1), (x, a1 - 2), self.ink, 1, cv2.LINE_AA)
        return out

    def hidden(self, img=None):
        """Copia de 'after' (o de img) con el texto tapado por el color de fondo."""
        out = (self.after if img is None else img).copy()
        pad = self.pad
        for (ly0, ly1, lx0, lx1) in self.lines:
            out[ly0 - pad:ly1 + pad, lx0 - pad:lx1 + pad] = self.bg
        return out


class Scroll:
    """Desplazamiento vertical real entre dos capturas del mismo contenido."""

    def __init__(self, top, scrolled, region, dy=None):
        self.top, self.scrolled, self.region = top, scrolled, region
        x0, y0, x1, y1 = region
        h = y1 - y0
        if dy is None:
            # busca dónde está la franja superior de 'scrolled' dentro de 'top'
            band = scrolled[y0 + 10:y0 + 90, x0:x1]
            res = cv2.matchTemplate(top[y0:y1, x0:x1], band, cv2.TM_SQDIFF_NORMED)
            _, _, loc, _ = cv2.minMaxLoc(res)
            dy = loc[1] - 10
        self.dy = int(dy)
        strip = np.zeros((h + self.dy, x1 - x0, 3), np.uint8)
        strip[:h] = top[y0:y1, x0:x1]
        strip[self.dy:self.dy + h] = scrolled[y0:y1, x0:x1]
        self.strip = strip

    def frame(self, p, base=None):
        x0, y0, x1, y1 = self.region
        h = y1 - y0
        off = self.dy * p
        o = int(math.floor(off))
        f = off - o
        out = (self.top if base is None else base).copy()
        a = self.strip[o:o + h]
        if f > 0.01 and o + 1 + h <= self.strip.shape[0]:
            b = self.strip[o + 1:o + 1 + h]
            a = cv2.addWeighted(a, 1 - f, b, f, 0)
        out[y0:y1, x0:x1] = a
        return out


# ---------------------------------------------------------------- cursor

def _cursor_sprite(scale=2.0):
    """Flecha clásica (negra con borde blanco) dibujada con cairo, con sombra suave."""
    s = scale
    w, h = int(32 * s), int(40 * s)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    ctx = cairo.Context(surf)
    pts = [(0, 0), (0, 23), (5.6, 18.2), (9.6, 27.2), (13.4, 25.6), (9.6, 16.8), (16.6, 16.8)]

    def path(dx, dy):
        ctx.new_path()
        ctx.move_to((pts[0][0] + dx) * s, (pts[0][1] + dy) * s)
        for x, y in pts[1:]:
            ctx.line_to((x + dx) * s, (y + dy) * s)
        ctx.close_path()

    ox, oy = 3, 2
    # sombra
    path(ox + 0.8, oy + 1.4)
    ctx.set_source_rgba(0, 0, 0, 0.28)
    ctx.fill()
    path(ox, oy)
    ctx.set_source_rgb(1, 1, 1)
    ctx.set_line_width(2.4 * s)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.stroke_preserve()
    ctx.set_source_rgb(0.07, 0.07, 0.09)
    ctx.fill()
    buf = np.frombuffer(surf.get_data(), np.uint8).reshape(h, surf.get_stride() // 4, 4)[:, :w]
    img = buf.copy()
    # sombra difusa extra
    alpha = img[:, :, 3].astype(np.float32) / 255
    shadow = cv2.GaussianBlur(alpha, (0, 0), 1.6 * s) * 0.25
    shadow = np.roll(np.roll(shadow, int(1.5 * s), 0), int(1 * s), 1)
    a = np.maximum(alpha, shadow)
    rgb = img[:, :, :3].astype(np.float32)  # BGRA premultiplicado
    return rgb, a, (ox * s, oy * s)  # hotspot


_SPRITE = None


def draw_cursor(frame, x, y, size, press=0.0):
    """Dibuja el cursor en coords de salida; size = alto aproximado en px."""
    global _SPRITE
    if _SPRITE is None:
        _SPRITE = _cursor_sprite(4.0)
    rgb, a, (hx, hy) = _SPRITE
    k = (size / 27.0) / 4.0 * (1 - 0.12 * press)
    sw = max(2, int(round(rgb.shape[1] * k)))
    sh = max(2, int(round(rgb.shape[0] * k)))
    rgb_s = cv2.resize(rgb, (sw, sh), interpolation=cv2.INTER_AREA)
    a_s = cv2.resize(a, (sw, sh), interpolation=cv2.INTER_AREA)
    x0 = int(round(x - hx * k))
    y0 = int(round(y - hy * k))
    H, W = frame.shape[:2]
    fx0, fy0 = max(0, x0), max(0, y0)
    fx1, fy1 = min(W, x0 + sw), min(H, y0 + sh)
    if fx1 <= fx0 or fy1 <= fy0:
        return
    sx0, sy0 = fx0 - x0, fy0 - y0
    roi = frame[fy0:fy1, fx0:fx1].astype(np.float32)
    al = a_s[sy0:sy0 + (fy1 - fy0), sx0:sx0 + (fx1 - fx0)][..., None]
    col = rgb_s[sy0:sy0 + (fy1 - fy0), sx0:sx0 + (fx1 - fx0)]
    # el sprite está premultiplicado (cairo); la sombra no tiene color (negro)
    out = roi * (1 - al) + col
    frame[fy0:fy1, fx0:fx1] = np.clip(out, 0, 255).astype(np.uint8)


def draw_ripple(frame, x, y, age, scale):
    """Onda de clic: age en segundos desde el clic."""
    if age < 0 or age > 0.55:
        return
    p = age / 0.55
    r = (8 + 26 * ease_out(p)) * scale
    alpha = 0.42 * (1 - p)
    overlay = frame.copy()
    cv2.circle(overlay, (int(x * 4), int(y * 4)), int(r * 4), (55, 47, 47), -1, cv2.LINE_AA, shift=2)
    cv2.addWeighted(overlay, alpha * 0.5, frame, 1 - alpha * 0.5, 0, frame)
    ring = frame.copy()
    cv2.circle(ring, (int(x * 4), int(y * 4)), int(r * 4), (255, 255, 255), max(1, int(2 * scale)), cv2.LINE_AA, shift=2)
    cv2.addWeighted(ring, alpha, frame, 1 - alpha, 0, frame)


# ---------------------------------------------------------------- cámara

def view(page, W, H, zoom, cx, cy):
    """Recorta/escala la página según la cámara. Devuelve (imagen, s, x0, y0)."""
    s0 = max(W / PW, H / PH)
    s = s0 * zoom
    vw, vh = W / s, H / s
    x0 = min(max(cx - vw / 2, 0), PW - vw)
    y0 = min(max(cy - vh / 2, 0), PH - vh)
    if s < 0.97:
        # reducción de calidad: INTER_AREA y luego traslación subpíxel
        small = cv2.resize(page, (int(math.ceil(PW * s)) + 1, int(math.ceil(PH * s)) + 1), interpolation=cv2.INTER_AREA)
        M = np.float32([[1, 0, -x0 * s], [0, 1, -y0 * s]])
        out = cv2.warpAffine(small, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    else:
        M = np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]])
        interp = cv2.INTER_CUBIC if s > 1.02 else cv2.INTER_LINEAR
        out = cv2.warpAffine(page, M, (W, H), flags=interp, borderMode=cv2.BORDER_REPLICATE)
    return out, s, x0, y0


# ---------------------------------------------------------------- render

class Video:
    def __init__(self, name, W, H, dur, page, camera, cursor=None, clicks=(), post=None,
                 cursor_size=21, fade_in=0.0, fade_out=0.0, loop=0.5):
        self.name, self.W, self.H, self.dur = name, W, H, dur
        self.page, self.camera, self.cursor = page, camera, cursor
        self.clicks = list(clicks)
        self.post = post
        self.cursor_size = cursor_size
        self.fade_in, self.fade_out = fade_in, fade_out
        self.loop = loop
        self._first = None

    def frame(self, t):
        """Fotograma en t; en los últimos 'loop' segundos funde con el primero (bucle sin salto)."""
        img = self._frame(t)
        if self.loop and t > self.dur - self.loop:
            if self._first is None:
                self._first = self._frame(0.0)
            p = ease((t - (self.dur - self.loop)) / self.loop)
            img = xfade(img, self._first, p)
        return img

    def _frame(self, t):
        page = self.page(t)
        zoom, cx, cy = self.camera(t)
        img, s, x0, y0 = view(page, self.W, self.H, zoom, cx, cy)
        img = np.ascontiguousarray(img)
        for (tc, px, py) in self.clicks:
            draw_ripple(img, (px - x0) * s, (py - y0) * s, t - tc, s)
        if self.cursor is not None:
            c = self.cursor(t)
            if c is not None:
                px, py = c[0], c[1]
                press = 0.0
                for (tc, _, _) in self.clicks:
                    d = t - tc
                    if -0.06 <= d <= 0.16:
                        press = 1 - abs(d - 0.05) / 0.11
                draw_cursor(img, (px - x0) * s, (py - y0) * s, self.cursor_size * s, max(0.0, press))
        if self.post is not None:
            img = self.post(t, img)
        a = 1.0
        if self.fade_in and t < self.fade_in:
            a = t / self.fade_in
        if self.fade_out and t > self.dur - self.fade_out:
            a = min(a, (self.dur - t) / self.fade_out)
        if a < 1:
            img = cv2.addWeighted(img, a, np.zeros_like(img), 0, 0)
        return img

    def render(self, out_mp4, crf=23, poster_at=None, poster_jpg=None, stills=()):
        n = int(round(self.dur * FPS))
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24',
               '-s', f'{self.W}x{self.H}', '-r', str(FPS), '-i', '-',
               '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(crf), '-pix_fmt', 'yuv420p',
               '-movflags', '+faststart', '-an', out_mp4]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for i in range(n):
            t = i / FPS
            proc.stdin.write(self.frame(t).tobytes())
        proc.stdin.close()
        proc.wait()
        if poster_at is not None and poster_jpg:
            cv2.imwrite(poster_jpg, self.frame(poster_at), [cv2.IMWRITE_JPEG_QUALITY, 86])
        for (t, path) in stills:
            cv2.imwrite(path, self.frame(t))
        return out_mp4
