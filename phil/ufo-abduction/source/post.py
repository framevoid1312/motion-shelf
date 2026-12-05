#!/usr/bin/env python3
"""post.py: bloom + grade + film/riso grain matched to the reference (measured: mono grain, ~1.5px, hp std ~4/255 at 582px width)."""
import numpy as np, cv2
def bloom(a, w, thr=0.8, gain=0.5, tint=(1.0, 0.82, 0.62)):
    s = w / 1080
    L = a.max(2)
    m = np.clip((L - thr) / (1 - thr), 0, 1)[:, :, None] * a
    tint = np.array(tint, np.float32) * gain
    h, w2 = a.shape[:2]; out = cv2.GaussianBlur(m, (0, 0), 6 * s) * .55
    q = cv2.resize(m, (w2 // 4, h // 4), interpolation=cv2.INTER_AREA); acc = np.zeros_like(q)
    for sig, k in ((22, .5), (70, .55), (180, .35)):
        acc += cv2.GaussianBlur(q, (0, 0), sig * s / 4) * k
    out += cv2.resize(acc, (w2, h), interpolation=cv2.INTER_LINEAR)
    return a + out * tint
def grade(a, lift=(0.075, 0.035, 0.045), sat=0.9):  # BGR lift toward #0c0a1e-ish blue-black
    g = a.mean(2, keepdims=True); a = g + (a - g) * sat
    return a + np.array(lift, np.float32) * (1 - a)
def grain(h, w, seed, amp=1.0):
    rng = np.random.default_rng(seed); s = w / 582 * 1.4    # grain cell ~1.3 ref px
    gh, gw = int(h / s) + 2, int(w / s) + 2
    n = rng.normal(0, 1, (gh, gw)).astype(np.float32)
    n = cv2.resize(n, (w, h), interpolation=cv2.INTER_LINEAR)
    mot = cv2.GaussianBlur(rng.normal(0, 1, (gh, gw)).astype(np.float32), (0, 0), 3)
    mot = cv2.resize(mot / (mot.std() + 1e-6), (w, h), interpolation=cv2.INTER_CUBIC)
    return n * 0.034 * amp, mot * 0.012 * amp
FMT={'916':dict(tint=(1.0,.82,.62),gain=.5,lift=(.03,.012,.02),g=1.0,mot=.25),'169':dict(tint=(1.0,.7,.35),gain=.2,lift=(.012,.004,.002),g=.6,mot=.1)}
def finish(bgr, seed, fringe=1, fmt='916'):
    F=FMT[fmt]
    a = bgr.astype(np.float32) / 255; h, w = a.shape[:2]
    a = bloom(a, w, tint=F['tint'], gain=F['gain'])
    a = grade(a, lift=F['lift'])
    a = a / (1 + 0.18 * np.clip(a - 0.85, 0, None))           # soft shoulder on the blown core
    if fringe:
        s = max(1, round(w / 1080 * fringe))
        a[:, :, 2] = np.roll(a[:, :, 2], -s, 1); a[:, :, 0] = np.roll(a[:, :, 0], s, 1)
    yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2))
    a *= (1 - 0.38 * np.clip(r - 0.35, 0, 1) ** 1.4)[:, :, None]
    n, mot = grain(h, w, seed, F['g'])
    lum = a.mean(2, keepdims=True)
    a = a + (n[:, :, None] * (0.85 + 0.35 * np.sqrt(np.clip(lum, 0, 1)))) + mot[:, :, None] * F['mot']
    return (np.clip(a, 0, 1) * 255).astype(np.uint8)
if __name__ == '__main__':
    import sys, glob, os
    d = sys.argv[1]
    for i, f in enumerate(sorted(glob.glob(f'{d}/raw_*.png'))):
        cv2.imwrite(f.replace('raw_', ''), finish(cv2.imread(f), i, fmt=sys.argv[2] if len(sys.argv)>2 else '916'))
