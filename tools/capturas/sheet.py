"""Hoja de contactos: python3 sheet.py salida.jpg img1 img2 ... [--cols N --w W]"""
import sys, cv2, numpy as np
args = sys.argv[1:]
cols, w = 2, 640
if '--cols' in args:
    i = args.index('--cols'); cols = int(args[i + 1]); del args[i:i + 2]
if '--w' in args:
    i = args.index('--w'); w = int(args[i + 1]); del args[i:i + 2]
out, files = args[0], args[1:]
tiles = []
for f in files:
    im = cv2.imread(f)
    h = int(im.shape[0] * w / im.shape[1])
    im = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)
    lab = f.split('/')[-1].rsplit('.', 1)[0]
    cv2.rectangle(im, (0, 0), (len(lab) * 9 + 10, 20), (0, 0, 0), -1)
    cv2.putText(im, lab, (5, 15), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1, cv2.LINE_AA)
    tiles.append(im)
th = max(t.shape[0] for t in tiles)
rows = []
for i in range(0, len(tiles), cols):
    row = tiles[i:i + cols]
    row = [np.vstack([t, np.full((th - t.shape[0], w, 3), 40, np.uint8)]) if t.shape[0] < th else t for t in row]
    while len(row) < cols:
        row.append(np.full((th, w, 3), 40, np.uint8))
    rows.append(np.hstack(row))
cv2.imwrite(out, np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 85])
