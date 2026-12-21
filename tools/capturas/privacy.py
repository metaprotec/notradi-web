"""Privacidad de las capturas reales.

- Fotos de medios (ABC y otros) en el Panel y en Noticias: difuminadas
  (derechos de autor de las fotos y derecho a la propia imagen).
- Nota «Rother adquiere Metaprotec»: título difuminado (decisión del cliente),
  tanto en Revisión editorial como en el «Resumen de notas» del Panel.
Las coordenadas están en píxeles de captura (1280x800).
"""
import cv2
import numpy as np

# fotos de «Últimas noticias» del Panel (misma posición en todas las capturas del Panel)
PANEL_PHOTOS = [(121, 491, 169, 539), (120, 587, 162, 629), (120, 649, 162, 690)]
# título de la nota de Rother en el «Resumen de notas» del Panel
PANEL_ROTHER = [(240, 297, 412, 315)]
# miniaturas de la tabla de resultados de Noticias
NEWS_PHOTOS = [(120, 278, 165, 313), (120, 362, 165, 396), (120, 446, 165, 481),
               (120, 538, 165, 572), (120, 614, 165, 648), (120, 690, 165, 724)]
# título de la nota de Rother en Revisión editorial
ROTHER = [(216, 342, 396, 363)]

PANEL = ('photo', PANEL_PHOTOS)
RULES = {
    'panel_clean': PANEL,
    'panel_hover_news': PANEL,
    'panel_linkedin': PANEL,
    'panel_hover_crear': PANEL,
    'rev_list': ('text', ROTHER),
    'rev_hover_row1': ('text', ROTHER),
    'news_results': ('photo', NEWS_PHOTOS),
    'news_hover_bol': ('photo', NEWS_PHOTOS),
}
EXTRA = {
    'panel_clean': ('text', PANEL_ROTHER),
    'panel_hover_news': ('text', PANEL_ROTHER),
    'panel_linkedin': ('text', PANEL_ROTHER),
    'panel_hover_crear': ('text', PANEL_ROTHER),
}


def blur_photo(img, r):
    x0, y0, x1, y1 = r
    roi = img[y0:y1, x0:x1]
    h, w = roi.shape[:2]
    # pixelado fuerte + suavizado: no se reconoce la foto, se conserva el color
    small = cv2.resize(roi, (max(2, w // 9), max(2, h // 9)), interpolation=cv2.INTER_AREA)
    big = cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)
    big = cv2.GaussianBlur(big, (0, 0), 3)
    img[y0:y1, x0:x1] = big
    return img


def blur_text(img, r):
    x0, y0, x1, y1 = r
    pad = 6
    X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), x1 + pad, y1 + pad
    roi = img[Y0:Y1, X0:X1].copy()
    h, w = roi.shape[:2]
    small = cv2.resize(roi, (max(2, w // 6), max(2, h // 6)), interpolation=cv2.INTER_AREA)
    big = cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)
    big = cv2.GaussianBlur(big, (0, 0), 4)
    # funde el borde con el original para que no se vea un rectángulo duro
    mask = np.zeros((h, w), np.float32)
    mask[pad:h - pad, pad:w - pad] = 1
    mask = cv2.GaussianBlur(mask, (0, 0), 3)[..., None]
    img[Y0:Y1, X0:X1] = (roi * (1 - mask) + big * mask).astype(np.uint8)
    return img


def apply(name, img):
    img = img.copy()
    for table in (RULES, EXTRA):
        rule = table.get(name)
        if not rule:
            continue
        kind, rects = rule
        for r in rects:
            img = blur_photo(img, r) if kind == 'photo' else blur_text(img, r)
    return img
