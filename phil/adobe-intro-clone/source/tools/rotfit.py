#!/usr/bin/env python3
"""rotfit.py shape frames... :: for each 'f:x,y' find rotation (deg, relative to traced pose) maximising IoU"""
import sys, json, cv2, numpy as np
SH = json.load(open('sec/data/shapes.json'))
name = sys.argv[1]; P = np.array(SH[name]['pts'], np.float32)
res = []
for spec in sys.argv[2:]:
    f, xy = spec.split(':'); f = int(f); x, y = map(float, xy.split(','))
    im = cv2.imread(f'full/{f + 1:04d}.jpg'); g = im.max(axis=2); m = (g > 40).astype(np.uint8)
    k, lab = cv2.connectedComponents(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)))
    l = lab[int(np.clip(y, 0, 1079)), int(np.clip(x, 0, 1919))]
    if l == 0: res.append((f, None)); continue
    ys, xs = np.where(lab == l); cx, cy = xs.mean(), ys.mean()
    R = 260; M = np.zeros((2 * R, 2 * R), np.uint8)
    sel = (abs(xs - cx) < R) & (abs(ys - cy) < R); M[(ys[sel] - cy + R).astype(int), (xs[sel] - cx + R).astype(int)] = 1
    pc = P - P.mean(0)
    best = (0, 0)
    for a in range(-180, 180, 2):
        t = np.deg2rad(a); Rm = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
        q = (pc @ Rm.T + R).astype(np.int32); T = np.zeros_like(M); cv2.fillPoly(T, [q], 1)
        iou = (T & M).sum() / max(1, (T | M).sum())
        if iou > best[0]: best = (iou, a)
    res.append((f, best[1], round(best[0], 2), round(cx), round(cy)))
print(name, res)
