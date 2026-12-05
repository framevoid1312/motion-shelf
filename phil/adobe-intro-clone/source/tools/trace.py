#!/usr/bin/env python3
"""trace.py name:frame:x,y[:eps][:thr] ...  -> JSON {name:{c:[cx,cy], pts:[[x,y]...]}} (pts relative to bbox centre)"""
import sys, json, cv2, numpy as np
out = {}
for spec in sys.argv[1:]:
    p = spec.split(':'); name, n = p[0], int(p[1]); x, y = map(int, p[2].split(','))
    eps = float(p[3]) if len(p) > 3 else 0.012; thr = int(p[4]) if len(p) > 4 else 40; ok = int(p[5]) if len(p) > 5 else 3
    im = cv2.imread(f'full/{n + 1:04d}.jpg'); g = im.max(axis=2); m = (g > thr).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((ok, ok), np.uint8))
    k, lab = cv2.connectedComponents(m, connectivity=8)
    l = lab[y, x]
    if l == 0:
        ys, xs = np.where(lab > 0); d = (xs - x) ** 2 + (ys - y) ** 2; i = np.argmin(d); l = lab[ys[i], xs[i]]
    mm = (lab == l).astype(np.uint8)
    cs, _ = cv2.findContours(mm, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea)
    ap = cv2.approxPolyDP(c, eps * cv2.arcLength(c, True), True).reshape(-1, 2).astype(float)
    bx, by, bw, bh = cv2.boundingRect(c); cx, cy = bx + bw / 2, by + bh / 2
    out[name] = dict(c=[round(cx, 1), round(cy, 1)], wh=[bw, bh], pts=[[round(a - cx, 1), round(b - cy, 1)] for a, b in ap])
    print(name, n, 'c', out[name]['c'], 'wh', bw, bh, 'nv', len(ap))
import os
f = 'sec/data/shapes.json'; prev = json.load(open(f)) if os.path.exists(f) else {}
prev.update(out); json.dump(prev, open(f, 'w'), indent=0)
