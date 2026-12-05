#!/usr/bin/env python3
"""mk_ae.py -> ae169/UFO_16x9.jsx : builds the 16:9 comp in After Effects from probe_169.json + the element passes."""
import json, math, glob, os
import numpy as np
P = json.load(open('probe_169.json')); N = len(P); FPS = 30; W, H = 1920, 1080
r1 = lambda v: round(float(v), 1)
def hexc(h): return [round(int(h[i:i + 2], 16) / 255, 4) for i in (1, 3, 5)] + [1]
def ell(c, x, y):
    """conjugate semi-diameters -> [2a, 2b], rotation deg"""
    M = np.array([[x[0] - c[0], y[0] - c[0]], [x[1] - c[1], y[1] - c[1]]]); U, S, _ = np.linalg.svd(M)
    ang = math.degrees(math.atan2(U[1, 0], U[0, 0])); ang = (ang + 90) % 180 - 90
    return [r1(2 * S[0]), r1(2 * S[1])], r1(ang)
def hold(seq, default):
    """fill gaps with the nearest known value so off-screen keys don't jump"""
    out = list(seq); last = next((v for v in out if v is not None), default)
    for i, v in enumerate(out):
        if v is None: out[i] = last
        else: last = v
    return out
D = dict(n=N, fps=FPS, w=W, h=H, dur=N / FPS)
# rings
rings = []
for k in range(4):
    pos, size, rot, op = [], [], [], []
    for f in P:
        r = f['rings'][k]
        if r is None: pos.append(None); size.append(None); rot.append(None); op.append(0)
        else:
            s, a = ell(r['c'], r['x'], r['y']); pos.append([r1(r['c'][0]), r1(r['c'][1])]); size.append(s); rot.append(a); op.append(r1(min(100, r['o'] * 110)))
    if any(op): rings.append(dict(pos=hold(pos, [0, 0]), size=hold(size, [10, 10]), rot=hold(rot, 0), op=op))
D['rings'] = rings
# beam trapezoid
bp, bo, b0, b1 = [], [], [], []
for f in P:
    b = f['beam']
    if not b.get('top'): bp.append(None); bo.append(0); b0.append(None); b1.append(None); continue
    tc, bc = np.array(b['tc']), np.array(b['bc']); d = bc - tc; L = np.hypot(*d) or 1; n = np.array([-d[1], d[0]]) / L
    top, bot = np.array(b['top']), np.array(b['bot']); st, sb = (top - tc) @ n, (bot - bc) @ n
    dh = d / L; K = .72                                   # the cone's edges are soft: pull the outline in to the visible width
    def pull(p, c): r = p - c; return c + (r @ dh) * dh + K * (r @ n) * n
    pts = [pull(top[st.argmin()], tc), pull(top[st.argmax()], tc), pull(bot[sb.argmax()], bc), pull(bot[sb.argmin()], bc)]
    bp.append([[r1(p[0]), r1(p[1])] for p in pts]); bo.append(r1(min(100, b['k'] * 75)) if b['on'] else 0)
    b0.append([r1(tc[0]), r1(tc[1])]); b1.append([r1(bc[0]), r1(bc[1])])
D['beam'] = dict(path=hold(bp, [[0, 0], [1, 0], [1, 1], [0, 1]]), op=bo, p0=hold(b0, [0, 0]), p1=hold(b1, [0, 100]))
# glows
def glow(key, dia, opk):
    pos = hold([[r1(f[key]['c'][0]), r1(f[key]['c'][1])] for f in P], [0, 0])
    size = [[r1(max(2, f[key]['r'] * dia))] * 2 for f in P]; op = [r1(f[key]['o'] * opk) if f[key]['on'] else 0 for f in P]
    return dict(pos=pos, size=size, op=op)
D['halo'] = glow('halo', 1.1, 45); D['halo']['col'] = hexc(next(f['halo']['col'] for f in P if f['halo']['on']))
D['core'] = glow('glow', 2.0, 100)
# ground pool
pos, size, rot, op = [], [], [], []
for f in P:
    q = f['pool']
    if q is None: pos.append(None); size.append(None); rot.append(None); op.append(0)
    else:
        s, a = ell(q['c'], q['x'], q['y']); pos.append([r1(q['c'][0]), r1(q['c'][1])]); size.append([r1(s[0] * .7), r1(s[1] * .7)]); rot.append(a); op.append(r1(min(100, q['o'] * 55)))
D['pool'] = dict(pos=hold(pos, [0, 0]), size=hold(size, [10, 10]), rot=hold(rot, 0), op=op)
# figure
pos, sc, rot, op, bl, col = [], [], [], [], [], []
for f in P:
    q = f['fig']
    if q is None: pos.append(None); sc.append(None); rot.append(None); op.append(0); bl.append(None); col.append(None)
    else:
        dx, dy = q['up'][0] - q['c'][0], q['up'][1] - q['c'][1]; s = 2 * math.hypot(dx, dy) / 640 * 100
        pos.append([r1(q['c'][0]), r1(q['c'][1])]); sc.append([r1(s), r1(s)]); rot.append(r1(math.degrees(math.atan2(dx, -dy))))
        op.append(r1(100 * q['o'] * (1 - .15 * q['blur']))); bl.append(r1(q['blur'] * 13)); col.append(hexc(q['col']))
D['fig'] = dict(pos=hold(pos, [0, 0]), scale=hold(sc, [100, 100]), rot=hold(rot, 0), op=op, blur=hold(bl, 0), col=hold(col, [0, 0, 0, 1]))
g = sorted(glob.glob('ae169/ground/*.png')); D['ground0'] = int(g[0][-8:-4]) if g else 0
D['ringW'] = 2.5
JSX = open('ae_template.jsx').read().replace('__DATA__', json.dumps(D, separators=(',', ':')))
open('ae169/UFO_16x9.jsx', 'w').write(JSX); print('jsx', len(JSX) // 1024, 'KB', 'rings', len(rings), 'ground0', D['ground0'])
