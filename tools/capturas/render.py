"""Renderiza los vídeos reales.

uso: python3 render.py [nombre ...] [--stills t1,t2,...] [--out DIR] [--only-stills]
"""
import argparse
import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
import cv2  # noqa: E402

import videos  # noqa: E402
import sols  # noqa: E402

REG = {}
for fn in videos.ALL_UI + videos.ALL_HERO + sols.ALL_SOL:
    v = fn()
    REG[v.name] = fn

POSTER_AT = {
    'ui-escritorio': 8.4, 'ui-nota': 9.3, 'ui-redes': 7.5, 'ui-revision': 0.5, 'ui-envios': 6.0,
    'ui-calendario': 7.2, 'ui-noticias': 6.4, 'ui-analiticas': 7.0, 'ui-organizacion': 4.0,
    'hero-ayuntamiento': 11.0, 'hero-empresa': 7.0, 'hero-agencia': 6.8, 'hero-equipo': 4.0,
    'sol-envios': 7.6, 'sol-boletin': 8.2, 'sol-analiticas': 7.0,
}


THUMBS = {  # miniaturas del recorrido (assets/img/ui-<id>-800.webp): captura a pantalla completa
    'escritorio': 'panel_linkedin', 'nota': 'nota_done', 'revision': 'rev_list', 'envios': 'env_hover_prog',
    'calendario': 'cal_ready', 'noticias': 'news_results', 'analiticas': 'an_mes',
}


def thumbs(img_dir):
    from core import load
    for k, cap in THUMBS.items():
        im = load(cap)[0:720]
        im = cv2.resize(im, (800, 450), interpolation=cv2.INTER_AREA)
        cv2.imwrite(os.path.join(img_dir, f'ui-{k}-800.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 82])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('names', nargs='*')
    ap.add_argument('--stills', default='')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'video'))
    ap.add_argument('--only-stills', action='store_true')
    ap.add_argument('--crf', type=int, default=23)
    ap.add_argument('--posters-only', action='store_true')
    ap.add_argument('--thumbs', action='store_true', help='solo las miniaturas del recorrido')
    a = ap.parse_args()
    if a.thumbs:
        thumbs(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'img'))
        return
    out = os.path.abspath(a.out)
    os.makedirs(out, exist_ok=True)
    names = a.names or list(REG)
    for n in names:
        v = REG[n]()
        if a.stills:
            for t in [float(x) for x in a.stills.split(',')]:
                cv2.imwrite(os.path.join(out, f'{n}_t{t:05.2f}.png'), v.frame(t))
        if a.only_stills:
            continue
        if a.posters_only:
            cv2.imwrite(os.path.join(out, n + '.jpg'), v.frame(POSTER_AT[n]), [cv2.IMWRITE_JPEG_QUALITY, 86])
            continue
        t0 = time.time()
        mp4 = os.path.join(out, n + '.mp4')
        jpg = os.path.join(out, n + '.jpg')
        v.render(mp4, crf=a.crf, poster_at=POSTER_AT.get(n), poster_jpg=jpg)
        print(f'{n}: {time.time() - t0:.1f}s  {os.path.getsize(mp4) / 1e6:.2f} MB', flush=True)


if __name__ == '__main__':
    main()
