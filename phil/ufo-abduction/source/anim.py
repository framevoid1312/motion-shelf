#!/usr/bin/env python3
"""anim.py FMT -> poses_FMT.json : one pose per unique frame at 15 fps (on twos), times measured from the references."""
import json, math, sys, random
FMT = sys.argv[1]; FPS = 30
def lerp(a, b, t): return a + (b - a) * t
def cl(t): return max(0.0, min(1.0, t))
def ease(t, k='io'):
    t = cl(t)
    return {'io': t * t * (3 - 2 * t), 'o': 1 - (1 - t) ** 3, 'i': t ** 3, 'l': t}[k]
def hx(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
def mixc(a, b, t): return '#%02x%02x%02x' % tuple(round(lerp(x, y, cl(t))) for x, y in zip(hx(a), hx(b)))
def mixsky(A, B, t): return [[mixc(a[0], b[0], t), lerp(a[1], b[1], t)] for a, b in zip(A, B)]
def V(a, b, t): return [lerp(x, y, t) for x, y in zip(a, b)]
def keys(t, K, k='io'):
    """piecewise interpolate list of (time, vector)"""
    if t <= K[0][0]: return K[0][1]
    for (t0, a), (t1, b) in zip(K, K[1:]):
        if t <= t1: return V(a, b, ease((t - t0) / (t1 - t0), k)) if isinstance(a, list) else lerp(a, b, ease((t - t0) / (t1 - t0), k))
    return K[-1][1]
from scipy.interpolate import PchipInterpolator
def spline(K):
    """C1 curve through (frame, [u, v, w, tx, rz]) keys: no speed pops at keys, no overshoot"""
    f = PchipInterpolator([k[0] / 30 for k in K], [k[1] for k in K], extrapolate=True)
    return lambda t: [float(x) for x in f(t)]
def screen_to_world(u, v, D, vfov, aspect):
    th = math.tan(math.radians(vfov / 2)); return [(u - .5) * 2 * th * aspect * D, (.5 - v) * 2 * th * D, -D]
rng = random.Random(4)
flick = [rng.uniform(.82, 1.18) for _ in range(400)]   # stepped beam flicker, held 1-2 drawings
def F(i):
    t = i / FPS; return 1 + .035 * math.sin(2 * math.pi * 1.1 * t) + .015 * math.sin(2 * math.pi * 2.9 * t + 1)  # steady, gentle breathing
def RINGS(tc, start=.5, period=.4):
    """rings spawn low on the beam axis every 0.4 s, rise to the core in ~0.27 s and linger there"""
    out, op = [], []
    for k in range(3):
        n = math.floor(tc / period) - k; a = (tc - n * period) / .8
        if 0 <= a <= 1 and n >= 0:
            x = min(1, a / .34); out.append(lerp(start, .05, 1 - (1 - x) ** 1.8)); op.append(ease(a / .12) * (1 - ease((a - .5) / .5)))
    return out, op
def AXIS(pos, rot, L):
    """the saucer's own axis: everything in the beam shot (beam, rings, figure) is centred on this one line, as in the reference's 3-D view"""
    rx, rz = rot[0], rot[2]; n = [math.sin(rz), -math.cos(rz) * math.cos(rx), -math.cos(rz) * math.sin(rx)]
    A = [pos[j] + .4 * n[j] for j in range(3)]
    return A, n, (lambda s: [A[j] + s * L * n[j] for j in range(3)])

if FMT == '916':
    W, H, A = 1080, 1920, 1080 / 1920; DUR = 6.0
    darkSky = [["#0d0b15", 0], ["#0b0d1b", .75], ["#1a123b", 1]]
    glowSky = [["#0d0b15", 0], ["#120f2c", .6], ["#a04cc4", 1]]
    brightSky = [["#0d0d23", 0], ["#6267ca", .5], ["#e6bdf0", 1]]
    beamSky = [["#141242", 0], ["#313284", .45], ["#7442a4", .85]]
    flashSky = [["#3a3aa8", 0], ["#c08ae8", .55], ["#f7dcf8", 1]]
    planet = [0, -60, 0]
    # shot A: UFO screen path measured at full rate (u, v, width as frame fraction, tilt)
    pathA = spline([(1, [.452, .199, .246, .2, .05]), (3.5, [.33, .23, .235, .1, 0]), (5.5, [.234, .246, .262, .18, -.09]), (7.5, [.194, .257, .265, .2, -.19]),
                    (10, [.18, .262, .264, .2, -.26]), (12, [.187, .268, .262, .2, -.35]), (13.5, [.2, .277, .25, .2, -.38]), (16, [.282, .321, .266, .2, -.26]), (18, [.33, .35, .28, .2, -.2])])
    pathB = spline([(17, [.36, .38, .3, .42, -.2]), (18, [.46, .465, .40, .45, -.17]), (20, [.594, .587, .54, .5, -.1]), (22.5, [.56, .64, .62, .45, 0]), (24, [.585, .63, .62, .42, .1]),
                    (25.5, [.575, .59, .62, .36, .2]), (27.5, [.53, .49, .65, -.1, .2]), (29, [.55, .38, .65, -.18, .2]), (30.5, [.56, .3, .65, -.22, .2])])
else:
    W, H, A = 1920, 1080, 1920 / 1080; DUR = 5.37
    sky = [["#04050f", 0], ["#090d38", .6], ["#0f1650", 1]]
    pathA = spline([(0, [.59, .0, .085, .1, .28]), (2, [.48, .215, .085, .08, .17]), (4.5, [.41, .288, .093, .1, 0]), (7, [.345, .248, .127, .14, -.09]), (9.5, [.28, .18, .16, .2, -.33]),
                    (11, [.27, .155, .16, .22, -.36]), (13.5, [.27, .15, .16, .22, -.36]), (17, [.343, .25, .187, .2, -.2]), (19, [.4, .32, .2, .2, -.12])])
    pathB = spline([(18, [.47, .52, .24, .35, -.1]), (19.5, [.524, .66, .296, .36, -.05]), (22, [.559, .772, .336, .34, 0]), (24.5, [.552, .748, .319, .3, .08]),
                    (27, [.515, .57, .28, -.05, .16]), (28.5, [.509, .551, .274, -.1, .17]), (31, [.505, .54, .272, -.12, .17])])

poses = []
SUB, SHUTTER, MB_END = 5, .5, 1.1
for i in range(int(DUR * FPS) + 1):
    subs = []
    for sk in range(SUB if i / FPS < MB_END else 1):
        t = i / FPS + sk * SHUTTER / FPS / SUB; p = {}
        if FMT == '916':
            if t < 0.585:                                   # A: darting saucer, sky glow rising
                u, v, w, tx, rz = pathA(t); D = 4.64 / (w * 2 * math.tan(math.radians(20)) * A)
                p = dict(sky=mixsky(darkSky, glowSky, ease((t - .35) / .25)), ground='none', glow=0,
                         blades=0,
                         ufo=dict(pos=screen_to_world(u, v, D, 40, A), rot=[tx, 0, rz]), hemi=["#a8a8ff", "#30205a", 2.2],
                         cam=dict(pos=[0, 0, 0], at=[0, 0, -1], fov=40))
            elif t < 0.995:                                 # B: approach in a flooding sky
                u, v, w, tx, rz = pathB(t); D = 4.64 / (w * 2 * math.tan(math.radians(20)) * A)
                k = ease((t - .585) / .2)
                p = dict(sky=mixsky(glowSky, brightSky, k), ground='none', glow=0, ufo=dict(pos=screen_to_world(u, v, D, 40, A), rot=[tx, 0, rz]),
                         blades=0,
                         hemi=["#a49ce0", mixc("#7a5fc0", "#e6dcff", ease((t - .84) / .1)), lerp(1.2, 2.4, ease((t - .84) / .1))], hull=mixc("#9a92d0", "#d6ceff", ease((t - .84) / .1)), cam=dict(pos=[0, 0, 0], at=[0, 0, -1], fov=40))
            elif t < 5.8:                                   # C/D: beam, figure, rings, then retract + turbine + exit
                tc = t - 1.03
                g = .85 * F(i) if t < 4.43 else lerp(.85, .15, ease((t - 4.43) / .35))
                bk = .64 * F(i) if t < 4.43 else .64 * (1 - ease((t - 4.43) / .3))
                ret = ease((t - 4.43) / .3)                  # beam shortens toward the saucer
                up = 0.0                                     # reference: no fly-off, fades in place
                rot = [-.22, 0, .1]
                ufo = [lerp(-.45, -.55, ease(tc / 3.4)), 5.95, .2]
                A, n, on = AXIS(ufo, rot, 6.6)
                away = ease((t - 4.9) / .3, 'i')            # exit: slides out along its own axis (ref f150-158)
                ufo = [ufo[j] - 9 * away * n[j] for j in range(3)]
                vis = (1 - .35 * ease((t - 4.6) / .4)) * (1 - ease((t - 5.0) / .2))
                rings, rop = RINGS(tc)
                if t > 4.43:
                    rop = [o * (1 - ret) for o in rop]; rings.append(.03); rop.append(.85 * ret * vis)   # last ring stays round the turbine
                p = dict(sky=beamSky, ground='planet', planet=planet, rim="#e090ff", glow=g, under=55 + 70 * ret, underCol=mixc("#a9a2ff", "#4a6cff", ret), halo=7 + 5 * ret, haloCol=mixc("#6a70d8", "#3f5cff", ret), hull=mixc("#8a86c8", "#6478e8", ret),
                         blades=1.0, spin=t * 3.0, ufo=dict(pos=ufo, rot=rot, o=vis), hemi=["#7a70ff", "#40205a", 1.2],
                         cam=dict(pos=[0, .5, lerp(5.6, 7.0, ease(tc / 2.2, 'o'))], at=[0, lerp(3.4, 3, ease(tc / 2.2, 'o')), -2], fov=58, roll=-14), glowS=.14)
                if (bk > .01 or 4.43 < t < 5.2) and away < .02:
                    p['beam'] = dict(to=on(lerp(1, .02, ret)), rings=rings, k=bk, bot="#ff6fdc", top="#c4ccff", w=1.0, ringR=.72, ringO=rop)
                if tc < 2.5:
                    f = ease(tc / 2.5, 'l') * .25 + ease(tc / 2.5, 'o') * .75      # quick lift-off, then a slow drift up (ref f35-f79)
                    p["fig"] = dict(pos=on(lerp(.8, .16, f)), s=lerp(1.1, 1.0, f), rz=lerp(-.3, .2, f), o=.95 * (1 - ease((tc - 1.6) / .9)), blur=ease((tc - .1) / .35), col=mixc('#100a22', '#6a62ae', ease((tc - .15) / .8)))
            elif t < 5.8:                                   # E: empty plate
                p = dict(sky=beamSky, ground='planet', planet=planet, rim="#e090ff", glow=0, ufo=dict(pos=[0, 80, -3], o=0),
                         hemi=["#7a70ff", "#40205a", 1.2], cam=dict(pos=[0, .5, 6.7], at=[0, 3, -2], fov=62, roll=-14))
            else:                                           # pink flash
                p = dict(sky=flashSky, ground='none', glow=0, ufo=dict(pos=[0, 80, -3], o=0), cam=dict(pos=[0, 0, 0], at=[0, 0, -1], fov=40))
        else:
            props = [[2.2, .02, -4.3, -.15], [-5.6, -.3, -4.6, .3]]   # fence (right, on the crest), creature (left)
            base = dict(sky=sky, stars=1, hull="#a9b8ff", hemi=["#5a78ff", "#0a1040", 1.3])
            if t < .618:
                u, v, w, tx, rz = pathA(t); D = 4.64 / (w * 2 * math.tan(math.radians(20)) * A)
                p = dict(base, ground='none', glow=0, ufo=dict(pos=screen_to_world(u, v, D, 40, A), rot=[tx, 0, rz]), blades=0, hemi=["#9fb0ff", "#203070", 2.4],
                         cam=dict(pos=[0, 0, 0], at=[0, 0, -1], fov=40))
            elif t < 1.03:
                u, v, w, tx, rz = pathB(t); D = 4.64 / (w * 2 * math.tan(math.radians(20)) * A)
                p = dict(base, ground='none', glow=0, ufo=dict(pos=screen_to_world(u, v, D, 40, A), rot=[tx, 0, rz]), blades=0, hemi=["#e0e6ff", mixc("#8090ff", "#eef0ff", ease((t - .84) / .1)), 2.6],
                         cam=dict(pos=[0, 0, 0], at=[0, 0, -1], fov=40))
            else:
                tc = t - 1.03
                push = ease(tc / .4, 'o')
                out = ease((t - 4.0) / .4)                  # beam retracts, turbine shows (ref frames ~118-134)
                gone = ease((t - 4.4) / .55)                   # saucer fades in place (ref ~126-150)
                g = (1.0 * F(i) * lerp(.8, 1, ease(tc / .5)) if t < 4.0 else lerp(1.0, .15, min(1, out * 1.6)))
                outB = ease((t - 4.05) / .7)
                bk = .9 * F(i) * ease((tc - .08) / .2) * (1 - .55 * outB) * (1 + .6 * out) * (1 - gone)    # beam fades in at the cut, out at the exit
                ufo = [-2.7, lerp(5.2, 4.6, push), lerp(-5.8, -3.8, push)]; rot = [-.5 - .1 * out, 0, .32]
                A, n, on = AXIS(ufo, rot, 5.4)
                rings, rop = RINGS(tc)
                rop = [o * ease((tc - .15) / .25) * (1 - out) for o in rop]
                if t > 4.0:
                    rings.append(.45); rop.append(.85 * out * (1 - gone))   # ring rides the bottom of the shortened beam
                p = dict(base, ground='hill', planet=[0, -60.0, -4], rim="#7666d8", rimK=1 - .85 * ease((t - 4.3) / .6), props=props, glow=g * (1 - gone),
                         under=60 + 140 * out, underCol="#8fa4ff", halo=3, hull=mixc("#a9b8ff", "#8aa4ff", out), haloCol="#5e7cff", pool=[9, 3.2, 1.0 * (1 - outB * .6)],
                         blades=lerp(1.0, .3, out), spin=t * 3.0, panels=1, ufo=dict(pos=ufo, rot=rot, o=1 - gone), glowS=.05,
                         cam=dict(pos=[0, .6, lerp(8.2, 9.0, ease(tc / 1.2, 'o'))], at=[lerp(-2.3, -1.0, ease(tc / .35, 'o')), lerp(4.5, 2.4, ease(tc / .35, 'o')), -4], fov=lerp(27, 36, ease(tc / .35, 'o')), roll=-4))
                p["beam"] = dict(to=on(lerp(1, .25, outB)), rings=rings, k=bk, top="#cdd6ff", bot="#7a86ff", w=.62, fade=.1,
                                 ringR=1.12, ringO=rop)
                if 1.2 < t < 3.2:
                    f = ease((t - 1.2) / 2.0)
                    p['fig'] = dict(col=mixc('#0a0a26', '#1e2458', ease((t - 1.4) / 1.4)), blur=.5 * ease((t - 1.3) / 1.0), pos=on(lerp(.62, .14, f)),
                                    s=lerp(.8, .65, f), rz=lerp(-.3, .3, f), o=.95 * (1 - ease((t - 2.5) / .7)))
        subs.append(p)
    p = subs[0]
    if len(subs) > 1: p['sub'] = subs[1:]
    p['seed'] = i
    poses.append(p)
json.dump(dict(W=W, H=H, fps=FPS, frames=poses), open(f'poses_{FMT}.json', 'w'))
print(FMT, len(poses), 'frames @15fps ->', DUR, 's')
