"""Guiones de los vídeos hechos con capturas reales de app.notradi.es.

Cada función devuelve un objeto Video (core.Video) listo para render().
Tiempos en segundos; coordenadas en píxeles de captura (1280x800).
"""
import math

import cv2
import numpy as np

from core import (Track, Typing, Video, ease, ease_out, load, prog, region_xfade, xfade)


# ---------------------------------------------------------------- utilidades

class Cursor:
    """Trayectoria del cursor: claves (t, x, y); entre claves, movimiento suave con un leve arco."""

    def __init__(self, keys, hide_before=None):
        self.keys = sorted(keys, key=lambda k: k[0])
        self.hide_before = hide_before

    def __call__(self, t):
        if self.hide_before is not None and t < self.hide_before:
            return None
        ks = self.keys
        if t <= ks[0][0]:
            return ks[0][1], ks[0][2]
        for a, b in zip(ks, ks[1:]):
            if t <= b[0]:
                p = ease(prog(t, a[0], b[0]))
                x = a[1] + (b[1] - a[1]) * p
                y = a[2] + (b[2] - a[2]) * p
                d = math.hypot(b[1] - a[1], b[2] - a[2])
                if d > 30:
                    arc = math.sin(math.pi * p) * min(40, d * 0.08)
                    nx, ny = -(b[2] - a[2]) / d, (b[1] - a[1]) / d
                    x += nx * arc
                    y += ny * arc
                return x, y
        return ks[-1][1], ks[-1][2]


def cam(keys):
    tr = Track(keys)
    return lambda t: tr.at(t)


def paste(dst, src, rect):
    x0, y0, x1, y1 = rect
    out = dst.copy()
    out[y0:y1, x0:x1] = src[y0:y1, x0:x1]
    return out


def fill(img, rect, color):
    x0, y0, x1, y1 = rect
    out = img.copy()
    out[y0:y1, x0:x1] = color
    return out


def wipe(base, after, rect, p, soft=24):
    """Revela 'after' sobre 'base' de izquierda a derecha dentro de rect (gráficos)."""
    if p <= 0:
        return base
    if p >= 1:
        return paste(base, after, rect)
    x0, y0, x1, y1 = rect
    w = x1 - x0
    xr = x0 + p * (w + soft)
    xs = np.arange(x0, x1, dtype=np.float32)
    a = np.clip((xr - xs) / soft, 0, 1)[None, :, None]
    out = base.copy()
    out[y0:y1, x0:x1] = (base[y0:y1, x0:x1] * (1 - a) + after[y0:y1, x0:x1] * a).astype(np.uint8)
    return out


class Seq:
    """Secuencia de estados con transiciones: [(t, fn, fade)] -> page(t).

    fn(t) devuelve la imagen de ese estado; en el cambio se funde durante 'fade' segundos."""

    def __init__(self, steps):
        self.steps = steps

    def __call__(self, t):
        idx = 0
        for i, (ts, _, _) in enumerate(self.steps):
            if t >= ts:
                idx = i
        ts, fn, fade = self.steps[idx]
        img = fn(t)
        if idx > 0 and fade and t < ts + fade:
            prev = self.steps[idx - 1][1](t)
            img = xfade(prev, img, ease(prog(t, ts, ts + fade)))
        return img


def still(name):
    img = load(name)
    return lambda t: img


def typing_state(typ, base, t0, t1, extra=None):
    """Estado de escritura entre t0 y t1 sobre 'base' (imagen con el texto oculto)."""
    def fn(t):
        p = prog(t, t0, t1)
        img = typ.frame(base, p, show_caret=(int(t * 2.2) % 2 == 0) or p < 1)
        if extra:
            img = extra(t, img)
        return img
    return fn


def paras(typ):
    """Agrupa las líneas de un Typing en párrafos (huecos mucho mayores que el interlineado)."""
    L = typ.lines
    if len(L) < 2:
        return [list(range(len(L)))]
    gaps = [L[i + 1][0] - L[i][1] for i in range(len(L) - 1)]
    thr = max(10, min(gaps) * 2)
    groups = [[0]]
    for i, g in enumerate(gaps):
        if g > thr:
            groups.append([i + 1])
        else:
            groups[-1].append(i + 1)
    return groups


def _w(typ, idx):
    return sum(typ.lines[i][3] - typ.lines[i][2] for i in idx)


def para_progress(typ, p):
    """Progreso global p (0..1) -> (párrafo k, fracción f) según los anchos de 'typ'."""
    groups = paras(typ)
    budget = p * typ.total
    for k, g in enumerate(groups):
        w = _w(typ, g)
        if budget <= w:
            return k, (budget / w if w else 1.0)
        budget -= w
    return len(groups) - 1, 1.0


def p_for(typ, k, f):
    """Progreso equivalente en otro Typing con el mismo número de párrafos."""
    groups = paras(typ)
    k = min(k, len(groups) - 1)
    before = sum(_w(typ, g) for g in groups[:k])
    return (before + f * _w(typ, groups[k])) / typ.total


UI = (1280, 720)
HERO = (960, 540)
SOL = (1280, 800)
CROP = (1000, 625)   # pantalla dentro de las composiciones de marca (16:10)


# ====================================================================== PANEL

def panel_page():
    clean, hover, li = load('panel_clean'), load('panel_hover_news'), load('panel_linkedin')
    crear = load('panel_hover_crear')
    return Seq([
        (0.0, lambda t: clean, 0),
        (2.35, lambda t: hover, 0.12),
        (3.25, lambda t: clean, 0.12),
        (4.45, lambda t: li, 0.25),
        (6.3, lambda t: crear, 0.12),
    ])


def panel_cursor():
    # noticia → pestaña LinkedIn de la actividad social → botón «Crear nota» del resumen de notas
    return Cursor([(0.0, 980, 690), (0.6, 980, 690), (2.3, 366, 598), (3.1, 372, 602),
                   (4.4, 1188, 244), (5.1, 1180, 262), (6.25, 707, 206), (7.4, 712, 210), (9.0, 714, 212)])


PANEL_CLICKS = [(4.45, 1188, 244)]


def v_escritorio():
    camera = cam([(0.0, 1.0, 640, 360), (0.8, 1.0, 640, 360), (2.2, 1.25, 440, 560), (3.3, 1.25, 440, 560),
                  (4.3, 1.22, 1000, 420), (5.5, 1.22, 1000, 420), (6.4, 1.22, 640, 300), (7.5, 1.22, 640, 300),
                  (8.3, 1.0, 640, 360), (9.0, 1.0, 640, 360)])
    return Video('ui-escritorio', *UI, 9.0, panel_page(), camera, panel_cursor(), PANEL_CLICKS)


# =============================================================== NOTA DE PRENSA

def nota_parts():
    empty, title, sub, kw = load('nota_empty'), load('nota_title'), load('nota_sub'), load('nota_kw')
    desc, ready, loading, done = load('nota_desc'), load('nota_ready_hover'), load('nota_loading'), load('nota_done')

    t_title = Typing(title, (134, 222, 532, 241))
    t_sub = Typing(sub, (134, 270, 532, 289))
    # fecha: subtítulo sin foco y fecha escrita (de nota_kw), sobre nota_sub
    date_after = paste(sub, kw, (110, 250, 560, 346))
    t_date = Typing(date_after, (132, 316, 230, 337), caret=False)
    # palabras clave: antes del primer chip, campo con foco (de nota_kw) sobre el diseño de nota_sub
    kw_focus = paste(date_after, kw, (110, 398, 560, 441))
    chips = [(122, 446, 196, 469), (200, 446, 269, 469), (272, 446, 338, 469)]
    kw_bg = tuple(int(v) for v in kw[452, 360])

    def kw_chips(n):
        img = kw.copy()
        for i, r in enumerate(chips):
            if i >= n:
                img = fill(img, r, kw_bg)
        return img

    chip_imgs = [kw_chips(1), kw_chips(2), kw]
    t_desc = Typing(desc, (132, 500, 541, 606))
    return dict(empty=empty, title=title, sub=sub, kw=kw, desc=desc, ready=ready, loading=loading,
                done=done, t_title=t_title, t_sub=t_sub, t_date=t_date, date_after=date_after,
                kw_focus=kw_focus, chip_imgs=chip_imgs, t_desc=t_desc)


def nota_page(o=0.0):
    """Secuencia completa de Crear nota; o desplaza todos los tiempos."""
    P = nota_parts()
    s = []
    s.append((0.0, lambda t: P['empty'], 0))
    s.append((1.0 + o, typing_state(P['t_title'], P['t_title'].hidden(), 1.08 + o, 1.95 + o), 0.1))
    s.append((2.25 + o, typing_state(P['t_sub'], P['t_sub'].hidden(), 2.33 + o, 2.95 + o), 0.1))
    s.append((3.2 + o, typing_state(P['t_date'], P['t_date'].hidden(), 3.25 + o, 3.5 + o), 0.08))
    s.append((3.75 + o, lambda t: P['kw_focus'], 0.08))
    s.append((4.05 + o, lambda t: P['chip_imgs'][0], 0.12))
    s.append((4.3 + o, lambda t: P['chip_imgs'][1], 0.1))
    s.append((4.55 + o, lambda t: P['chip_imgs'][2], 0.1))
    s.append((4.95 + o, typing_state(P['t_desc'], P['t_desc'].hidden(), 5.03 + o, 6.65 + o), 0.1))
    s.append((7.25 + o, lambda t: P['ready'], 0.12))
    s.append((7.6 + o, lambda t: P['loading'], 0.15))
    s.append((8.75 + o, lambda t: P['done'], 0.45))
    return Seq(s)


def nota_cursor(o=0.0):
    return Cursor([(0.0, 760, 560), (0.3 + o, 760, 560), (0.98 + o, 300, 232), (1.95 + o, 305, 236),
                   (2.23 + o, 300, 280), (3.0 + o, 300, 283), (3.18 + o, 150, 328), (3.5 + o, 152, 330),
                   (3.73 + o, 320, 423), (4.7 + o, 322, 425), (4.93 + o, 334, 612), (6.7 + o, 340, 640),
                   (7.22 + o, 186, 746), (7.62 + o, 186, 746), (8.6 + o, 520, 660), (10.0 + o, 1100, 700),
                   (12.0 + o, 1100, 700)])


def nota_clicks(o=0.0):
    return [(1.0 + o, 300, 232), (2.25 + o, 300, 280), (3.2 + o, 150, 328), (3.75 + o, 320, 423),
            (4.95 + o, 334, 612), (7.58 + o, 186, 746)]


def v_nota():
    camera = cam([(0.0, 1.0, 640, 360), (0.5, 1.0, 640, 360), (1.3, 1.32, 340, 300), (4.6, 1.32, 340, 360),
                  (5.4, 1.32, 340, 470), (7.0, 1.3, 340, 520), (7.9, 1.0, 640, 360), (9.0, 1.0, 640, 360),
                  (10.6, 1.38, 900, 430), (11.4, 1.38, 905, 440), (12.0, 1.38, 905, 440)])
    return Video('ui-nota', *UI, 12.0, nota_page(), camera, nota_cursor(), nota_clicks())


# ======================================================= PUBLICACIONES EN REDES

def redes_page():
    done = load('nota_done')
    names = ['pub_open', 'pub_sel1', 'pub_sel2', 'pub_sel3', 'pub_gen', 'pub_review_li', 'pub_review_fb']
    im = {n: load(n) for n in names}
    return Seq([
        (0.0, lambda t: done, 0),
        (1.25, lambda t: im['pub_open'], 0.22),
        (2.45, lambda t: im['pub_sel1'], 0.12),
        (3.05, lambda t: im['pub_sel2'], 0.12),
        (3.6, lambda t: im['pub_sel3'], 0.12),
        (4.45, lambda t: im['pub_gen'], 0.08),
        (6.0, lambda t: im['pub_review_li'], 0.18),
        (8.25, lambda t: im['pub_review_fb'], 0.18),
    ])


def redes_cursor():
    return Cursor([(0.0, 900, 640), (0.4, 900, 640), (1.2, 1040, 104), (1.6, 1030, 130),
                   (2.4, 470, 470), (2.6, 470, 470), (3.0, 470, 420), (3.15, 470, 420),
                   (3.55, 636, 420), (3.75, 640, 425), (4.4, 812, 535), (5.4, 820, 560),
                   (6.4, 700, 500), (8.2, 609, 356), (8.6, 612, 362), (10.0, 760, 690)])


def v_redes():
    camera = cam([(0.0, 1.0, 640, 360), (0.9, 1.0, 640, 360), (1.6, 1.0, 640, 360), (2.2, 1.45, 640, 430),
                  (4.6, 1.45, 640, 440), (6.2, 1.45, 640, 450), (8.0, 1.5, 640, 430), (9.4, 1.5, 640, 430),
                  (10.0, 1.5, 640, 430)])
    clicks = [(1.22, 1040, 104), (2.42, 470, 470), (3.02, 470, 420), (3.57, 636, 420), (4.42, 812, 535),
              (8.22, 609, 356)]
    return Video('ui-redes', *UI, 10.0, redes_page(), camera, redes_cursor(), clicks)


# ================================================================== REVISIÓN

def revision_page():
    lst, row, rech, rech_h = load('rev_list'), load('rev_hover_row1'), load('rev_rech'), load('rev_rech_hover')
    return Seq([
        (0.0, lambda t: lst, 0),
        (1.65, lambda t: row, 0.12),
        (2.9, lambda t: lst, 0.12),
        (3.4, lambda t: rech, 0.2),
        (4.65, lambda t: rech_h, 0.12),
        (7.75, lambda t: lst, 0.2),
    ])


def revision_cursor():
    return Cursor([(0.0, 760, 620), (0.5, 760, 620), (1.6, 450, 300), (2.5, 470, 304),
                   (3.35, 480, 192), (3.6, 484, 196), (4.6, 1136, 298), (6.8, 1140, 302),
                   (7.7, 162, 192), (8.0, 166, 196), (9.0, 560, 520)])


def v_revision():
    camera = cam([(0.0, 1.0, 640, 360), (0.6, 1.0, 640, 360), (1.8, 1.25, 560, 290), (3.2, 1.25, 560, 290),
                  (4.6, 1.42, 960, 260), (6.6, 1.42, 960, 250), (7.6, 1.0, 640, 360), (9.0, 1.0, 640, 360)])
    clicks = [(3.38, 480, 192), (7.72, 162, 192)]
    return Video('ui-revision', *UI, 9.0, revision_page(), camera, revision_cursor(), clicks)


# ==================================================================== ENVÍOS

def envios_parts():
    inbox, comp, subj, body = load('env_inbox'), load('env_compose'), load('env_subject'), load('env_body')
    hov, imp = load('env_hover_prog'), load('env_import')
    dim = cv2.addWeighted(inbox, 0.973, np.zeros_like(inbox), 0, 0)

    def slide(p, panel_src=comp):
        """Panel lateral entrando desde la derecha (p 0..1)."""
        dx = int((1 - ease_out(p)) * 640)
        img = xfade(inbox, dim, p)
        x0 = 600
        crop = panel_src[:, x0:]
        w = crop.shape[1]
        if dx < w:
            seg = crop[:, :w - dx]
            img[:, x0 + dx:] = seg
        return img

    t_subj = Typing(subj, (738, 190, 1252, 211))
    t_body = Typing(body, (676, 274, 1246, 450))
    return dict(inbox=inbox, comp=comp, subj=subj, body=body, hov=hov, imp=imp, slide=slide,
                t_subj=t_subj, t_body=t_body)


def envios_page(full=True):
    P = envios_parts()
    steps = [
        (0.0, lambda t: P['inbox'], 0),
        (1.3, lambda t: P['slide'](prog(t, 1.3, 1.62)), 0),
        (2.25, typing_state(P['t_subj'], P['t_subj'].hidden(), 2.3, 3.15), 0.08),
        (3.5, typing_state(P['t_body'], P['t_body'].hidden(), 3.55, 5.75), 0.08),
        (6.45, lambda t: P['hov'], 0.12),
    ]
    if full:
        steps += [
            (7.55, lambda t: P['slide'](1 - prog(t, 7.55, 7.85), P['hov']), 0),
            (7.86, lambda t: P['inbox'], 0),
            (8.45, lambda t: P['imp'], 0.22),
        ]
    return Seq(steps)


def envios_cursor():
    return Cursor([(0.0, 520, 560), (0.4, 520, 560), (1.25, 214, 110), (1.6, 230, 140),
                   (2.2, 992, 202), (3.3, 1000, 214), (3.45, 960, 292), (5.9, 980, 470),
                   (6.4, 1010, 750), (7.2, 1012, 752), (7.5, 1227, 107), (7.9, 1180, 150),
                   (8.4, 208, 289), (8.7, 230, 300), (9.6, 560, 620), (10.4, 580, 640)])


def v_envios():
    camera = cam([(0.0, 1.0, 640, 360), (0.7, 1.0, 640, 360), (1.2, 1.0, 640, 360), (2.0, 1.32, 900, 300),
                  (3.4, 1.32, 900, 330), (5.6, 1.32, 900, 380), (6.4, 1.32, 900, 560), (7.3, 1.32, 900, 560),
                  (8.2, 1.0, 640, 360), (10.4, 1.0, 640, 360)])
    clicks = [(1.28, 214, 110), (2.22, 992, 202), (3.47, 960, 292), (7.52, 1227, 107), (8.42, 208, 289)]
    return Video('ui-envios', *UI, 10.4, envios_page(), camera, envios_cursor(), clicks)


# ================================================================ CALENDARIO

def calendario_parts():
    week, month, ed = load('cal_week'), load('cal_month'), load('cal_editor')
    n2, tab, text, ready = load('cal_n2'), load('cal_li_tab'), load('cal_li_text'), load('cal_ready')
    t_area = Typing(text, (48, 262, 724, 395))
    t_prev = Typing(text, (826, 244, 1206, 392), caret=False)
    # antes de terminar: contador y avisos como en cal_li_tab
    base = t_prev.hidden(t_area.hidden())
    base = paste(base, tab, (580, 440, 730, 466))
    base = paste(base, tab, (30, 724, 400, 754))
    return dict(week=week, month=month, ed=ed, n2=n2, tab=tab, text=text, ready=ready,
                t_area=t_area, t_prev=t_prev, base=base)


def calendario_page(o=0.0):
    P = calendario_parts()
    t0, t1 = 4.45 + o, 6.45 + o

    def typing(t):
        p = prog(t, t0, t1)
        if p >= 1:
            return P['text']
        img = P['t_area'].frame(P['base'], p)
        k, f = para_progress(P['t_area'], p)
        return P['t_prev'].frame(img, p_for(P['t_prev'], k, f))

    return Seq([
        (0.0, lambda t: P['week'], 0),
        (1.25 + o, lambda t: P['month'], 0.2),
        (2.35 + o, lambda t: P['ed'], 0.25),
        (3.35 + o, lambda t: P['n2'], 0.15),
        (4.1 + o, lambda t: P['tab'], 0.12),
        (4.4 + o, typing, 0.05),
        (7.05 + o, lambda t: P['ready'], 0.2),
    ])


def calendario_cursor(o=0.0):
    return Cursor([(0.0, 760, 560), (0.4 + o, 760, 560), (1.2 + o, 508, 110), (1.5 + o, 520, 130),
                   (2.3 + o, 1168, 110), (2.7 + o, 1100, 160), (3.3 + o, 369, 153), (3.6 + o, 330, 180),
                   (4.05 + o, 173, 227), (4.25 + o, 200, 260), (4.4 + o, 384, 322), (6.5 + o, 400, 340),
                   (7.0 + o, 88, 153), (7.3 + o, 120, 180), (8.0 + o, 1152, 740), (10.5 + o, 1156, 742)])


def calendario_clicks(o=0.0):
    return [(1.22 + o, 508, 110), (2.32 + o, 1168, 110), (3.32 + o, 369, 153), (4.07 + o, 173, 227),
            (4.42 + o, 384, 322), (7.02 + o, 88, 153)]


def v_calendario():
    camera = cam([(0.0, 1.0, 640, 360), (3.4, 1.0, 640, 360), (4.3, 1.08, 625, 320), (6.6, 1.08, 625, 330),
                  (7.2, 1.08, 625, 360), (8.2, 1.35, 900, 560), (9.6, 1.35, 900, 560), (10.5, 1.0, 640, 360)])
    return Video('ui-calendario', *UI, 10.5, calendario_page(), camera, calendario_cursor(), calendario_clicks())


# ================================================================== NOTICIAS

def noticias_parts():
    empty, dd, prov_dd, filters = load('news_empty'), load('news_dd'), load('news_prov_dd'), load('news_filters')
    loading, results, hov = load('news_loading'), load('news_results'), load('news_hover_bol')
    kw_after = paste(empty, dd, (126, 101, 304, 131))
    t_kw = Typing(kw_after, (160, 106, 300, 125))
    after_com = paste(filters, prov_dd, (496, 92, 682, 136))
    return dict(empty=empty, dd=dd, prov_dd=prov_dd, filters=filters, loading=loading, results=results,
                hov=hov, t_kw=t_kw, after_com=after_com)


def noticias_page(o=0.0):
    P = noticias_parts()
    return Seq([
        (0.0, lambda t: P['empty'], 0),
        (0.95 + o, typing_state(P['t_kw'], P['t_kw'].hidden(), 1.0 + o, 1.75 + o), 0.05),
        (2.05 + o, lambda t: P['dd'], 0.15),
        (2.75 + o, lambda t: P['after_com'], 0.15),
        (3.3 + o, lambda t: P['prov_dd'], 0.15),
        (3.95 + o, lambda t: P['filters'], 0.15),
        (4.6 + o, lambda t: P['loading'], 0.12),
        (5.45 + o, lambda t: P['results'], 0.35),
        (7.35 + o, lambda t: P['hov'], 0.12),
    ])


def noticias_cursor(o=0.0):
    return Cursor([(0.0, 700, 600), (0.3 + o, 700, 600), (0.92 + o, 225, 116), (1.75 + o, 232, 122),
                   (2.0 + o, 401, 116), (2.45 + o, 345, 190), (2.75 + o, 345, 190), (3.27 + o, 588, 116),
                   (3.65 + o, 540, 220), (3.95 + o, 540, 220), (4.55 + o, 1071, 116), (5.2 + o, 1000, 260),
                   (6.4 + o, 900, 330), (7.3 + o, 1186, 117), (10.0 + o, 1188, 120)])


def noticias_clicks(o=0.0):
    return [(0.95 + o, 225, 116), (2.03 + o, 401, 116), (2.73 + o, 345, 190), (3.28 + o, 588, 116),
            (3.93 + o, 540, 220), (4.58 + o, 1071, 116)]


def v_noticias():
    # desde los resultados, la cámara encuadra las cinco primeras noticias (y < 645)
    camera = cam([(0.0, 1.0, 640, 360), (0.4, 1.0, 640, 360), (1.0, 1.5, 480, 230), (2.8, 1.5, 540, 240),
                  (4.2, 1.5, 820, 240), (5.0, 1.12, 682, 320), (6.6, 1.12, 682, 320), (7.4, 1.2, 740, 270),
                  (9.2, 1.2, 745, 275), (10.0, 1.12, 682, 320)])
    return Video('ui-noticias', *UI, 10.0, noticias_page(), camera, noticias_cursor(), noticias_clicks())


# ================================================================ ANALÍTICAS

def analiticas_page(o=0.0):
    d, ph, pm, mes = load('an_default'), load('an_picker_hover'), load('an_picker_mes'), load('an_mes')
    return Seq([
        (0.0, lambda t: d, 0),
        (2.25 + o, lambda t: ph, 0.22),
        (3.05 + o, lambda t: pm, 0.12),
        (4.3 + o, lambda t: mes, 0.3),
    ])


def analiticas_cursor(o=0.0):
    return Cursor([(0.0, 760, 600), (1.2, 760, 600), (2.2 + o, 1133, 112), (2.4 + o, 1100, 150),
                   (3.0 + o, 476, 377), (3.2 + o, 480, 380), (4.25 + o, 824, 632), (4.6 + o, 840, 650),
                   (6.0 + o, 1090, 560), (9.0 + o, 1095, 570)])


def analiticas_clicks(o=0.0):
    return [(2.22 + o, 1133, 112), (3.02 + o, 476, 377), (4.27 + o, 824, 632)]


def v_analiticas():
    camera = cam([(0.0, 1.0, 640, 360), (1.6, 1.0, 640, 360), (4.4, 1.0, 640, 360), (5.9, 1.1, 680, 330),
                  (7.6, 1.16, 690, 300), (8.6, 1.0, 640, 360), (9.0, 1.0, 640, 360)])
    return Video('ui-analiticas', *UI, 9.0, analiticas_page(), camera, analiticas_cursor(), analiticas_clicks())


# ============================================================== ORGANIZACIÓN

def organizacion_page():
    org, hov = load('org'), load('org_hover')
    return Seq([(0.0, lambda t: org, 0), (2.6, lambda t: hov, 0.18), (6.2, lambda t: org, 0.18)])


def v_organizacion():
    camera = cam([(0.0, 1.0, 640, 360), (0.6, 1.0, 640, 360), (2.0, 1.3, 860, 330), (4.8, 1.3, 870, 350),
                  (6.6, 1.0, 640, 360), (8.0, 1.0, 640, 360)])
    cursor = Cursor([(0.0, 600, 650), (0.8, 600, 650), (2.55, 957, 382), (5.8, 960, 386), (6.3, 1000, 600),
                     (8.0, 1000, 610)])
    return Video('ui-organizacion', *UI, 8.0, organizacion_page(), camera, cursor, [])


# ======================================================== HÉROE (960x540)

def h_ayuntamiento():
    camera = cam([(0.0, 1.55, 330, 330), (1.0, 1.55, 330, 300), (4.6, 1.55, 330, 380), (5.4, 1.55, 330, 480),
                  (7.0, 1.5, 330, 520), (7.9, 1.25, 640, 420), (9.0, 1.25, 640, 420), (10.4, 1.75, 860, 360),
                  (12.0, 1.75, 860, 380)])
    return Video('hero-ayuntamiento', *HERO, 12.0, nota_page(), camera, nota_cursor(), nota_clicks())


def h_empresa():
    camera = cam([(0.0, 1.5, 560, 330), (1.6, 1.5, 560, 360), (2.3, 1.2, 760, 380), (4.2, 1.2, 760, 380),
                  (5.6, 1.6, 640, 300), (7.6, 1.6, 700, 320), (9.0, 1.5, 560, 330)])
    return Video('hero-empresa', *HERO, 9.0, analiticas_page(), camera, analiticas_cursor(), analiticas_clicks())


def h_agencia():
    camera = cam([(0.0, 1.3, 640, 380), (2.3, 1.3, 640, 380), (3.4, 1.5, 420, 260), (4.4, 1.6, 420, 300),
                  (5.6, 1.6, 900, 320), (6.8, 1.6, 980, 330), (8.0, 1.5, 1000, 620), (10.5, 1.5, 990, 610)])
    return Video('hero-agencia', *HERO, 10.5, calendario_page(), camera, calendario_cursor(), calendario_clicks())


def h_equipo():
    camera = cam([(0.0, 1.5, 860, 300), (1.2, 1.5, 860, 300), (2.4, 1.75, 950, 360), (5.6, 1.75, 960, 380),
                  (7.0, 1.45, 820, 330), (8.0, 1.45, 820, 330)])
    cursor = Cursor([(0.0, 700, 560), (0.8, 700, 560), (2.55, 957, 382), (5.8, 960, 386), (6.3, 1000, 600),
                     (8.0, 1000, 610)])
    return Video('hero-equipo', *HERO, 8.0, organizacion_page(), camera, cursor, [])


ALL_UI = [v_escritorio, v_nota, v_redes, v_revision, v_envios, v_calendario, v_noticias, v_analiticas, v_organizacion]
ALL_HERO = [h_ayuntamiento, h_empresa, h_agencia, h_equipo]
