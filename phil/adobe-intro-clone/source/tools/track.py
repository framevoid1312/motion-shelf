#!/usr/bin/env python3
"""track.py OUT.json A B name:frame:x,y:w,h ...
Template-tracks each seeded object (box w,h centred at x,y at frame) forwards/backwards within [A,B].
Rows: [f, cx, cy, score]. Stops when the score stays low (object gone)."""
import sys, json, os, cv2, numpy as np
out, A, B = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
PAD = 400
cache = {}
def frame(n):
    if n not in cache:
        im = cv2.imread(f'full/{n + 1:04d}.jpg').astype(np.float32)
        cache[n] = cv2.copyMakeBorder(im, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, 0)
    return cache[n]
res = {}
for seed in sys.argv[4:]:
    name, f0, xy, wh = seed.split(':'); f0 = int(f0); x, y = map(float, xy.split(',')); w, h = map(int, wh.split(','))
    F0 = frame(f0); tpl0 = F0[int(y - h / 2) + PAD:int(y - h / 2) + PAD + h, int(x - w / 2) + PAD:int(x - w / 2) + PAD + w].copy()
    track = {f0: [f0, x, y, 1.0]}
    for d in (1, -1):
        pos = (x, y); vel = (0.0, 0.0); tpl = tpl0.copy(); n = f0 + d; low = 0
        while A <= n <= B and low < 3:
            px, py = pos[0] + vel[0], pos[1] + vel[1]; R = 70 + int(abs(vel[0]) + abs(vel[1]))
            Fn = frame(n)
            x0 = int(px - w / 2 - R) + PAD; y0 = int(py - h / 2 - R) + PAD
            x0 = max(0, min(x0, Fn.shape[1] - w - 2 * R)); y0 = max(0, min(y0, Fn.shape[0] - h - 2 * R))
            win = Fn[y0:y0 + h + 2 * R, x0:x0 + w + 2 * R]
            r = cv2.matchTemplate(win, tpl, cv2.TM_CCOEFF_NORMED); _, sc, _, loc = cv2.minMaxLoc(r)
            # penalise matches on pure black
            cx = x0 + loc[0] + w / 2 - PAD; cy = y0 + loc[1] + h / 2 - PAD
            if sc > 0.45 and tpl.std() > 1:
                newv = (cx - pos[0], cy - pos[1]); vel = (0.5 * vel[0] + 0.5 * newv[0], 0.5 * vel[1] + 0.5 * newv[1]) if n != f0 + d else newv
                pos = (cx, cy); track[n] = [n, round(cx, 1), round(cy, 1), round(sc, 3)]; low = 0
                if sc > 0.75:
                    cur = Fn[int(cy - h / 2) + PAD:int(cy - h / 2) + PAD + h, int(cx - w / 2) + PAD:int(cx - w / 2) + PAD + w]
                    if cur.shape == tpl.shape: tpl = 0.7 * tpl + 0.3 * cur
            else:
                pos = (px, py); low += 1
            n += d
    rows = [track[k] for k in sorted(track)]
    res[name] = rows
    print(name, rows[0][0], '-', rows[-1][0], 'n', len(rows), 'min score', min(r[3] for r in rows))
prev = json.load(open(out)) if os.path.exists(out) else {}
prev.update(res); json.dump(prev, open(out, 'w'))
