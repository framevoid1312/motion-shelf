#!/usr/bin/env python3
"""objsamp.py name:frame:cx,cy[:rot[:circle_r|outline]] ... -> sec/data/obj_<name>.json  (local colour samples)"""
import sys, json, math, cv2, numpy as np
for spec in sys.argv[1:]:
    p = spec.split(':'); name, n = p[0], int(p[1]); cx, cy = map(float, p[2].split(','))
    rot = float(p[3]) if len(p) > 3 and p[3] else 0.0; mode = p[4] if len(p) > 4 else 'comp'
    im = cv2.imread(f'full/{n + 1:04d}.jpg'); rgb = im[:, :, ::-1]
    if mode.startswith('r'):
        r = float(mode[1:]); yy, xx = np.mgrid[0:1080, 0:1920]; M = (((xx - cx) ** 2 + (yy - cy) ** 2) <= (r - 4) ** 2).astype(np.uint8)
    else:
        g = im.max(axis=2); m = (g > 40).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        k, lab = cv2.connectedComponents(m); l = lab[int(cy), int(cx)]
        if l == 0:
            ys, xs = np.where(lab > 0); i = np.argmin((xs - cx) ** 2 + (ys - cy) ** 2); l = lab[ys[i], xs[i]]
        M = (lab == l).astype(np.uint8)
        if mode != 'outline': M = cv2.erode(M, np.ones((7, 7), np.uint8))
    ys, xs = np.where(M > 0)
    step = max(3, int(math.sqrt(len(xs) / 400)))
    sel = (xs % step == 0) & (ys % step == 0)
    t = -math.radians(rot); c, s = math.cos(t), math.sin(t)
    pts = []
    for x, y in zip(xs[sel], ys[sel]):
        win = rgb[max(0, y - 1):y + 2, max(0, x - 1):x + 2].reshape(-1, 3)
        col = np.median(win, 0).astype(int) if mode != 'outline' else win[np.argmax(win.astype(int).sum(1))]
        dx, dy = x - cx, y - cy
        pts.append([round(dx * c - dy * s, 1), round(dx * s + dy * c, 1), '#%02x%02x%02x' % tuple(col)])
    json.dump(pts, open(f'sec/data/obj_{name}.json', 'w'))
    print(name, len(pts))
