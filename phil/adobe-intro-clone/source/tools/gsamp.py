#!/usr/bin/env python3
"""gsamp.py FRAME STEP CX CY 'region' [-'region' ...] [--max N]
regions: almond:cx,cy,a,b[,b2]  circle:cx,cy,r  ellipse:cx,cy,rx,ry  rect:x0,y0,x1,y1  poly:x,y;x,y;...
Prints a JSON list of [x-CX, y-CY, '#hex'] — median colour on a grid inside (union of +regions) minus (-regions)."""
import sys, json, math
import cv2, numpy as np
a = sys.argv[1:]; mx = 999; SC = 1.0
if '--scale' in a: i = a.index('--scale'); SC = float(a[i + 1]); del a[i:i + 2]
if '--max' in a: i = a.index('--max'); mx = int(a[i + 1]); del a[i:i + 2]
n, step, CX, CY = int(a[0]), int(a[1]), float(a[2]), float(a[3])
im = cv2.imread(f'full/{n + 1:04d}.jpg')[:, :, ::-1]
H, W = im.shape[:2]
def mask(spec):
    k, v = spec.split(':', 1); m = np.zeros((H, W), np.uint8)
    if k == 'poly':
        p = np.array([[float(t) for t in q.split(',')] for q in v.split(';')], np.int32); cv2.fillPoly(m, [p], 1); return m
    q = [float(t) for t in v.split(',')]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    if k == 'circle': return ((xx - q[0]) ** 2 + (yy - q[1]) ** 2 <= q[2] ** 2).astype(np.uint8)
    if k == 'ellipse': return (((xx - q[0]) / q[2]) ** 2 + ((yy - q[1]) / q[3]) ** 2 <= 1).astype(np.uint8)
    if k == 'rect': return ((xx >= q[0]) & (xx <= q[2]) & (yy >= q[1]) & (yy <= q[3])).astype(np.uint8)
    if k == 'almond':
        cx, cy, A, B = q[:4]; B2 = q[4] if len(q) > 4 else B
        out = np.zeros((H, W), bool)
        for bb, sg in ((B, -1), (B2, 1)):
            R = (A * A + bb * bb) / (2 * bb); c = R - bb
            # top arc circle centre (cx, cy + c) for top (sg=-1); (cx, cy - c) for bottom
            ccy = cy - sg * c
            inside = (xx - cx) ** 2 + (yy - ccy) ** 2 <= R * R
            half = (yy <= cy) if sg < 0 else (yy > cy)
            out |= inside & half
        return out.astype(np.uint8)
    raise SystemExit('bad region ' + spec)
M = np.zeros((H, W), np.uint8)
for s in a[4:]:
    if s.startswith('-'): M &= (1 - mask(s[1:])).astype(np.uint8)
    else: M |= mask(s)
M = cv2.erode(M, np.ones((9, 9), np.uint8))
pts = []
for y in range(step // 2, H, step):
    for x in range(step // 2, W, step):
        if M[y, x]:
            c = np.median(im[max(0, y - 4):y + 5, max(0, x - 4):x + 5].reshape(-1, 3), 0).astype(int)
            pts.append([round((x - CX) / SC, 1), round((y - CY) / SC, 1), '#%02x%02x%02x' % tuple(c)])
if len(pts) > mx:
    idx = np.linspace(0, len(pts) - 1, mx).astype(int); pts = [pts[i] for i in idx]
print(json.dumps(pts))
