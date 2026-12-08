#!/usr/bin/env python3
"""Generator for the Paper promo rebuild. Emits WORK/scene-XX/layers.json from
measurements (caret.json, cursors.json, ascii.json, rects.json) + authored shots."""
import json, random, math
from pathlib import Path
from playwright.sync_api import sync_playwright

W = Path('work'); FPS = 30
BG = '#e5e5e5'; INK = '#16171a'; DARK = '#0a0a0a'; POSTER = '#66a1f8'; TILE = '#7ba4e1'
SELC = '#a6bff2'; BOXC = '#7d9fe8'
car = json.load(open('caret.json'))
random.seed(7)

# ---------- fonts ----------
F = {
 'sans':   dict(fontFamily='Archivo', fontWeight='300'),
 'sansM':  dict(fontFamily='Archivo', fontWeight='500'),
 'script': dict(fontFamily='Pinyon Script', fontWeight='400'),
 'heavyI': dict(fontFamily='Archivo', fontWeight='900', fontStyle='italic'),
 'condI':  dict(fontFamily='Archivo', fontWeight='800', fontStyle='italic', fontVariationSettings="'wdth' 62"),
 'dot':    dict(fontFamily='Doto', fontWeight='700'),
 'wide':   dict(fontFamily='Archivo', fontWeight='300', fontVariationSettings="'wdth' 125"),
 'thinC':  dict(fontFamily='Archivo', fontWeight='100', fontVariationSettings="'wdth' 62"),
 'blackC': dict(fontFamily='Archivo', fontWeight='900', fontVariationSettings="'wdth' 62"),
 'blackW': dict(fontFamily='Archivo', fontWeight='900', fontVariationSettings="'wdth' 125"),
 'aBlack': dict(fontFamily='Archivo Black', fontWeight='400'),
 'mono':   dict(fontFamily='Space Mono', fontWeight='400'),
 'pixel':  dict(fontFamily='Space Mono', fontWeight='700'),
 'frak':   dict(fontFamily='UnifrakturMaguntia', fontWeight='400'),
 'bungee': dict(fontFamily='Bungee', fontWeight='400'),
 'anton':  dict(fontFamily='Anton', fontWeight='400'),
 'inter':  dict(fontFamily='Inter', fontWeight='600'),
}
def css(fk, size):
    f = F[fk]; stx = {'62%': 'extra-condensed', '125%': 'expanded'}.get(f.get('fontStretch', '100%'), 'normal')
    return f"{f.get('fontStyle','normal')} {f['fontWeight']} {stx} {size}px '{f['fontFamily']}'"

_pw = sync_playwright().start(); _b = _pw.chromium.launch(); _pg = _b.new_page()
fam = ''.join(f"<span style=\"font-family:'{v['fontFamily']}';font-weight:{v['fontWeight']};font-style:{v.get('fontStyle','normal')}\">Ag</span>" for v in F.values())
from fonts_css import css as _fcss, FD as _FD
Path('measure.html').write_text(f'<style>{_fcss(_FD.as_uri() + "/")}</style><body>{fam}<canvas id=c></canvas></body>')
_pg.goto(Path('measure.html').resolve().as_uri()); _pg.evaluate('document.fonts.ready'); _pg.wait_for_timeout(400)
_cache = {}
def tw(text, fk, size, ls=0):
    key = (text, fk, size, ls)
    if key not in _cache:
        f = F[fk]
        _cache[key] = _pg.evaluate("""([t,f,size,ls])=>{const s=document.createElement('span');s.style.cssText='position:absolute;white-space:pre';Object.assign(s.style,f);s.style.fontSize=size+'px';s.style.letterSpacing=ls+'px';s.textContent=t;document.body.append(s);const w=s.getBoundingClientRect().width;s.remove();return w}""", [text, f, size, ls])
    return _cache[key]

L = []
def r4(v): return round(v, 4)
def add(d): L.append(d); return d
def text(id, s, x, y, size, fk='sans', color=INK, start=0, end=99, lh=None, frames=None, texts=None, parent='', extra=None, w=None):
    lh = lh or size * 1.2
    st = {'color': color, 'fontSize': f'{size:.2f}px', 'lineHeight': f'{lh:.2f}px', 'whiteSpace': 'pre'}
    st.update({k: v for k, v in F[fk].items()}); st.update(extra or {})
    n = s.count('\n') + 1
    d = dict(id=id, kind='text', parent=parent, text=s, style=st, start=r4(start), end=r4(end),
             frames=frames or [dict(t=r4(start), x=x, y=y, w=w or 3000, h=lh * n)])
    if texts: d['texts'] = texts
    return add(d)
def rect(id, x, y, w, h, bg, start=0, end=99, frames=None, parent='', extra=None):
    st = {'background': bg}; st.update(extra or {})
    return add(dict(id=id, kind='rect', parent=parent, style=st, start=r4(start), end=r4(end),
                    frames=frames or [dict(t=r4(start), x=x, y=y, w=w, h=h)]))
def box(id, x, y, w, h, start, end, color=BOXC, frames=None, parent='', width=2):
    return rect(id, x, y, w, h, 'transparent', start, end, frames, parent, {'border': f'{width}px solid {color}'})
def ellipse(id, x, y, w, h, bg, start, end, frames=None, parent=''):
    return add(dict(id=id, kind='ellipse', parent=parent, style={'background': bg}, start=r4(start), end=r4(end),
                    frames=frames or [dict(t=r4(start), x=x, y=y, w=w, h=h)]))
def group(id, x, y, w, h, start, end, frames=None, parent='', style=None):
    return add(dict(id=id, kind='group', parent=parent, style=style or {}, start=r4(start), end=r4(end),
                    frames=frames or [dict(t=r4(start), x=x, y=y, w=w, h=h)]))
def reveal_frames(x, y, w, h, times, nchars):
    """step reveal: times = list of (t, count)"""
    fr = []
    for t, n in times:
        fr.append(dict(t=r4(t), x=x, y=y, w=w, h=h, reveal=r4(min(1, max(0.0001, n / nchars))), ease='step'))
    return fr

def plateaus(t0, t1):
    out = []
    for i in range(int(t0 * FPS), min(len(car), int(t1 * FPS))):
        c = car[i]
        if c and (not out or abs(c[0] - out[-1][1]) > 2): out.append((i / FPS, c[0], c[1], c[3]))
    return out

def caret(id, t0, t1, color=INK, frames_override=None):
    P = plateaus(t0, t1)
    if not P: return
    fr = [dict(t=r4(t), x=x, y=y, w=3, h=h, ease='step') for t, x, y, h in P]
    fr[0]['t'] = r4(t0)
    rect(id, 0, 0, 3, 1, color, t0, t1, frames=frames_override or fr)

def typed_line(pfx, segs, x0, top, size, t0, t1, n_start=0, cap_window=None, color=INK, parent='', lh=None):
    """segs: [(text, fontkey, color|None, extra)] laid out left to right from x0.
    Reveal timed from caret plateaus mapped to char boundaries. Returns per-seg x list."""
    lh = lh or size * 1.2
    xs = []; bounds = [0.0]; x = x0
    full = ''
    for s, fk, col, ex in segs:
        xs.append(x); w = tw(s, fk, size, (ex or {}).get('ls', 0))
        for i in range(1, len(s) + 1):
            bounds.append(x - x0 + tw(s[:i], fk, size, (ex or {}).get('ls', 0)))
        x += w; full += s
    P = [p for p in plateaus(*(cap_window or (t0, t1))) if abs(p[3] - lh) < 0.12 * lh]
    # map caret plateaus -> char counts (monotone)
    counts = [(t0, n_start)]; n = n_start
    for t, cx, cy, ch in P:
        rel = cx - x0
        cand = min(range(n, len(bounds)), key=lambda k: abs(bounds[k] - rel))
        if cand > n: counts.append((t, cand)); n = cand
    # per segment reveal
    off = 0
    for k, ((s, fk, col, ex), sx) in enumerate(zip(segs, xs)):
        L_ = len(s); sc = []
        for t, c in counts:
            sc.append((t, max(0, min(L_, c - off))))
        # compress: keep changes
        fr = []; last = None
        for t, c in sc:
            if c != last: fr.append((t, c)); last = c
        first_vis = next((t for t, c in fr if c > 0), None)
        if first_vis is None: off += L_; continue
        ex = dict(ex or {}); ls = ex.pop('ls', 0)
        if ls: ex['letterSpacing'] = f'{ls}px'
        text(f'{pfx}{k}', s, sx, top, size, fk, col or color, first_vis, t1, lh=lh, parent=parent, extra=ex,
             frames=reveal_frames(sx, top, 3000, lh, [(t, c) for t, c in fr if t >= first_vis], L_))
        off += L_
    return xs, counts

# ---------- palette tiles (Paper mark) ----------
def mark(id, x, y, s, start, end, color=TILE, frames=None, parent=''):
    g = group(id, x, y, s, s, start, end, frames=frames or [dict(t=r4(start), x=x, y=y, w=s, h=s)], parent=parent)
    k = s / 96
    rect(id + 'a', 15 * k, 1 * k, 81 * k, 58 * k, color, start, end, parent=id)
    rect(id + 'b', 1 * k, 15 * k, 58 * k, 81 * k, color, start, end, parent=id)
    rect(id + 'h', 15 * k, 15 * k, 44 * k, 44 * k, BG, start, end, parent=id)

# =========================================================================
# 0 — 1.87  INTRO TILES
# =========================================================================
rect('bgLight', 0, 0, 1080, 1080, BG, 0, 99)
intro = [  # (t0,t1,x,y,size,color)
 (0.00, 0.20, 486, 480, 110, '#c49a6c'),
 (0.20, 0.47, 468, 474, 108, '#8eaee6'),
 (0.47, 0.70, 315, 375, 108, '#2a2a2a'), (0.47, 0.70, 474, 480, 112, '#3a3a3a'),
 (0.70, 0.97, 276, 354, 108, '#5a6fd0'), (0.70, 0.97, 504, 480, 110, TILE),
 (0.97, 1.20, 285, 360, 99, TILE), (0.97, 1.20, 486, 480, 108, '#2b2b2b'), (0.97, 1.20, 678, 435, 108, '#7f93b3'),
 (1.20, 1.47, 279, 354, 108, '#c49a6c'), (1.20, 1.47, 480, 504, 108, TILE), (1.20, 1.47, 708, 426, 108, '#a9bde6'),
 (1.47, 1.70, 336, 396, 102, TILE), (1.47, 1.70, 480, 486, 108, TILE), (1.47, 1.70, 660, 450, 102, TILE), (1.47, 1.70, 468, 636, 102, TILE),
]
for i, (a, b, x, y, s, c) in enumerate(intro):
    mark(f'it{i}', x, y, s, a, b, c)
box('itSel0', 468, 474, 108, 108, 0.20, 0.47, '#e0503a')
box('itSel1', 504, 480, 110, 110, 0.70, 0.97, '#2e9b69')
box('itSel2', 480, 504, 108, 108, 1.20, 1.47, '#874bbd')
box('itSel3', 480, 486, 108, 108, 1.47, 1.70, '#f4bc3c')
rect('introCaret', 540, 396, 3, 282, INK, 1.70, 1.90)

# =========================================================================
# 1.9 — 3.13  "say hi to" (camera follows caret)
# =========================================================================
S2size, S2top = 293 / 1.2, 393
g = group('s2cam', 0, 0, 4000, 1080, 1.87, 3.13, frames=None)
# camera offset from caret: screen caret x - layout x of n chars
seq = [(2.0, 's'), (2.25, 'say'), (2.5, 'say h'), (2.75, 'say hi'), (2.95, 'say hi t'), (3.05, 'say hi to')]
cam = []
for t, sub in seq:
    c = next(car[int(t * FPS) + d] for d in sorted(range(-12, 13), key=abs) if car[int(t * FPS) + d])
    cam.append((t, c[0] - tw(sub, 'sans', S2size)))
g['frames'] = [dict(t=1.87, x=cam[0][1], y=0, w=4000, h=1080)] + [dict(t=r4(t), x=r4(x), y=0, w=4000, h=1080, ease='smooth') for t, x in cam]
full = 'say hi to'
fr = [(1.9, 0)] + [(t, len(sub)) for t, sub in seq]
text('s2txt', full, 0, S2top, S2size, 'sans', INK, 1.9, 3.13, parent='s2cam', frames=reveal_frames(0, S2top, 3000, S2size * 1.2, fr, len(full)))
rect('s2car', 0, S2top, 3, 293, INK, 1.9, 3.13, parent='s2cam',
     frames=[dict(t=r4(t), x=tw(full[:n], 'sans', S2size) + 4, y=S2top, w=3, h=293, ease='step') for t, n in fr])

# =========================================================================
# 3.13 — 4.5  "to rich text"
# =========================================================================
s3size = 198 / 1.2
s3 = 'to rich text'
x0 = 678 - tw(s3, 'sans', s3size)
typed_line('s3t', [(s3, 'sans', None, None)], x0, 441, s3size, 3.13, 4.5, n_start=3)
caret('s3car', 3.2, 4.5)

# =========================================================================
# 4.5 — 5.93  "o Rich text" swaps
# =========================================================================
rect('s4sel', 84, 436, 816, 204, SELC, 4.5, 5.47)
text('s4o', 'o', 40 - tw('o', 'sans', s3size), 441, s3size, 'sans', INK, 4.5, 5.93)
text('s4R', 'R', 30, 330, 330, 'script', INK, 4.5, 5.93)
text('s4ich', 'ich ', 352, 441, s3size, 'sans', INK, 4.5, 5.0)
text('s4ichB', 'ic', 352, 441, s3size, 'sans', INK, 5.0, 5.93)
text('s4h', 'h', 352 + tw('ic', 'sans', s3size) - 8, 380, 250, 'script', INK, 5.0, 5.93)
text('s4te', 'text', 352 + tw('ich ', 'sans', s3size), 441, s3size, 'sans', INK, 4.5, 5.25)
text('s4te2', 'te', 352 + tw('ich ', 'sans', s3size), 441, s3size, 'sans', INK, 5.25, 5.93)
xx = 352 + tw('ich te', 'sans', s3size)
text('s4X', 'X', xx - 4, 410, 220, 'script', INK, 5.25, 5.93)
text('s4t', 't', xx + 92, 452, 150, 'pixel', INK, 5.25, 5.93)
box('s4box', 0, 440, 986, 230, 5.5, 5.93, BOXC, width=2)
rect('s4lab', 96, 686, 248, 32, '#4c8df0', 5.5, 5.93, extra={'borderRadius': '4px'})
text('s4labT', 'Fit 1361 × Fit 206', 106, 686, 18, 'mono', '#ffffff', 5.5, 5.93, lh=32)

# =========================================================================
# 5.93 — 8.43  "xt for you and your"
# =========================================================================
sz5 = 142 / 1.2; top5 = 469
tail = ' and your'
x_and = 986 - tw(tail, 'sans', sz5)
x_you = x_and - tw('you', 'heavyI', sz5)
x_for = x_you - tw(' for ', 'sans', sz5)
text('s5x', 'X', -18, top5 - 30, 160, 'script', '#555555', 5.93, 8.43)
text('s5t', 't', 40, top5 + 8, 120, 'pixel', '#555555', 5.93, 8.43)
typed_line('s5a', [(' for ', 'sans', None, None), ('you', 'sans', None, None)], x_for, top5, sz5, 5.93, 6.93)
text('s5you', 'you', x_you, top5, sz5, 'heavyI', INK, 6.93, 8.43)
text('s5for', ' for ', x_for, top5, sz5, 'sans', INK, 6.93, 8.43)
rect('s5sel', 269, 468, 210, 144, SELC, 6.93, 7.23)
_sel = L.pop(); L.insert(next(i for i, l in enumerate(L) if l['id'] == 's5you'), _sel)
typed_line('s5b', [(tail, 'sans', None, None)], x_and, top5, sz5, 7.2, 8.43)
caret('s5car', 5.95, 8.43)

# =========================================================================
# 8.43 — 9.93  dot-matrix "agents" scramble
# =========================================================================
GLY = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ0123456789'
grad = ['#4a7be8', '#5578e6', '#6a6fe0', '#7a64d8', '#9a5fd0', '#b65fc8']
text('s6r', 'r', -30, 371, 320, 'sans', '#333333', 8.43, 9.93)
word = 'agents'; dsize = 322 * 866 / tw('agents', 'dot', 322)
xa = 114
P6 = plateaus(8.5, 9.4)
times6 = [p[0] for p in P6][:6]
while len(times6) < 6: times6.append(times6[-1] + 0.13)
for i, ch in enumerate(word):
    xi = xa + tw(word[:i], 'dot', dsize)
    ta = times6[i]; settle = ta + 0.55 + 0.05 * i
    tx = [[r4(ta), random.choice(GLY)]]
    t = ta + 2 / FPS
    while t < settle: tx.append([r4(t), random.choice(GLY)]); t += 3 / FPS
    tx.append([r4(settle), ch])
    text(f's6c{i}', ch, xi, 371, dsize, 'dot', grad[i], ta, 9.93, texts=tx)
bx = [dict(t=r4(p[0]), x=0, y=370, w=max(300, p[1] + 20), h=388, ease='step') for p in P6]
box('s6box', 0, 370, 840, 388, 8.5, 9.93, BOXC, frames=bx or None)

# =========================================================================
# 9.93 — 12.43  "ts let it be heavy"
# =========================================================================
sz7 = 152 / 1.2; top7 = 464
text('s7s', 's', 70 - tw('s', 'dot', sz7), top7, sz7, 'dot', '#b65fc8', 9.93, 12.43)
xs7, _ = typed_line('s7a', [('let it be ', 'sans', None, None), ('heavy', 'sans', None, None)], 104, top7, sz7, 9.93, 11.9)
rect('s7sel', 524, 462, 462, 156, SELC, 11.9, 12.43)
text('s7heavy', 'heavy', xs7[1], top7, sz7, 'heavyI', INK, 11.9, 12.43)
text('s7a0b', 'let it be ', 104, top7, sz7, 'sans', INK, 11.9, 12.43)
caret('s7car', 9.95, 11.9)

# =========================================================================
# 12.47 — 14.03  "y let it lean"
# =========================================================================
sz8 = 254 / 1.2; top8 = 413
text('s8y', 'y', 50 - tw('y', 'heavyI', sz8), top8, sz8, 'heavyI', INK, 12.43, 14.03)
xs8, _ = typed_line('s8a', [('let it ', 'sans', None, None), ('lean', 'sans', None, None)], 114, top8, sz8, 12.43, 13.93)
rect('s8sel', 524, 410, 236, 258, SELC, 13.93, 14.03)
text('s8lean', 'lean', xs8[1], top8, sz8, 'condI', INK, 13.93, 14.03)
text('s8a0b', 'let it ', 114, top8, sz8, 'sans', INK, 13.93, 14.03)
caret('s8car', 12.47, 13.93)

# =========================================================================
# 14.03 — 16.93  "lean let it breathe"
# =========================================================================
sz9 = 90 / 1.2; top9 = 495
text('s9lean', 'lean', 4, top9 + 4, sz9 * 0.8, 'condI', INK, 14.03, 16.93)
bre = 'breathe'; bw0 = tw(bre, 'wide', sz9); ls9 = (610 - bw0) / 6
typed_line('s9a', [('let it ', 'sans', None, None), (bre, 'wide', None, {'ls': round(ls9, 2)})], 104, top9, sz9, 14.6, 16.93)
caret('s9car', 14.6, 16.93)

# =========================================================================
# 16.93 — 19.93  "let the agents go Wild"
# =========================================================================
for k, (a, b, size, top) in enumerate([(16.93, 18.07, 102 / 1.2, 489), (18.07, 19.93, 123 / 1.2, 486)]):
    xs10, _ = typed_line(f's10{k}', [('let the ', 'sans', None, None)], 96, top, size, a, b, n_start=0 if k == 0 else 8)
    xa = 96 + tw('let the ', 'sans', size)
    if k == 1:
        ta0 = 18.1
        for i, ch in enumerate('agents'):
            xi = xa + tw('agents'[:i], 'dot', size); ti = ta0 + 0.12 * i
            tx = [[r4(ti), random.choice(GLY)]]; t = ti + 0.07
            while t < 19.15: tx.append([r4(t), random.choice(GLY)]); t += 0.1
            tx.append([19.15, ch])
            text(f's10ag{i}', ch, xi, top, size, 'dot', grad[i], ti, b, texts=tx)
        xgo = xa + tw('agents', 'dot', size)
        typed_line('s10go', [(' go ', 'sans', None, None)], xgo, top, size, 19.2, b)
        xw = xgo + tw(' go ', 'sans', size)
        text('s10W', 'W', xw, top - 18, size * 1.25, 'script', INK, 19.7, b)
        text('s10ild', 'ild', xw + 80, top + 10, size * 0.85, 'pixel', INK, 19.8, b)
        box('s10box', 0, 486, 590, 120, 18.3, 19.93, BOXC,
            frames=[dict(t=18.3, x=0, y=486, w=590, h=120, ease='step'), dict(t=19.13, x=0, y=486, w=763, h=120, ease='step'), dict(t=19.83, x=0, y=486, w=986, h=120)])
    caret(f's10car{k}', a + 0.05, b)

# =========================================================================
# 19.93 — 22.07  "o Wild" → "go Wiiiiiild" zoom out
# =========================================================================
g11 = group('s11', 0, 0, 1080, 1080, 19.93, 22.07,
            frames=[dict(t=19.93, x=0, y=0, w=1080, h=1080), dict(t=21.0, x=0, y=0, w=1080, h=1080, ease='inout'),
                    dict(t=21.8, x=60, y=230, w=600, h=600)])
text('s11o', 'go', -330, 360, 340, 'sans', INK, 19.93, 22.07, parent='s11')
text('s11W', 'W', 190, 380, 300, 'script', INK, 19.93, 22.07, parent='s11')
iseq = [(19.93, 'ild'), (20.7, 'iild'), (20.95, 'iiild'), (21.2, 'iiiild'), (21.45, 'iiiiild'), (21.7, 'iiiiiild')]
text('s11ild', 'ild', 430, 440, 230, 'pixel', INK, 19.93, 22.07, parent='s11', texts=[[r4(t), s] for t, s in iseq])
box('s11box', 186, 346, 708, 384, 20.2, 22.07, BOXC, parent='s11')

# =========================================================================
# 22.07 — 27.0  "go Wiiiiii ild" + the Wild wall
# =========================================================================
WILD_STYLES = [
    [('W', 'aBlack'), ('i', 'pixel'), ('l', 'heavyI'), ('d', 'script')],
    [('W', 'script'), ('ild', 'aBlack')],
    [('W', 'bungee'), ('i', 'script'), ('ld', 'aBlack')],
    [('Wi', 'frak'), ('ld', 'blackW')],
    [('W', 'script'), ('i', 'pixel'), ('LD', 'anton')],
    [('Wi', 'aBlack'), ('L', 'blackW'), ('D', 'script')],
    [('W', 'pixel'), ('i', 'dot'), ('ld', 'aBlack')],
    [('W', 'script'), ('il', 'condI'), ('d', 'blackW')],
]
def wild(pfx, x, y, size, style, start, end, parent, boxed=False):
    cx = x
    for j, (s, fk) in enumerate(style):
        sz = size * (1.15 if fk == 'script' else 0.85 if fk in ('pixel', 'dot') else 1)
        text(f'{pfx}{j}', s, cx, y + (size - sz) * 0.75, sz, fk, INK, start, end, parent=parent)
        cx += tw(s, fk, sz) * (0.82 if fk == 'script' else 1)
    if boxed: box(pfx + 'b', x - 12, y + size * 0.05, cx - x + 24, size * 1.1, start, end, BOXC, parent=parent)
    return cx

# main line
text('s12go', 'go', 0, 470, 115, 'sans', INK, 22.07, 24.1)
text('s12W', 'W', 150, 445, 140, 'script', INK, 22.07, 24.1)
text('s12i', 'iiiiii', 250, 480, 100, 'pixel', INK, 22.07, 24.1)
text('s12ild', 'ild', 760, 470, 115, 'pixel', INK, 22.07, 24.1)
box('s12box', 172, 470, 322, 138, 22.07, 22.75, BOXC)

def wall(gid, start, end, size, rowp, colp, ox, oy, rows, cols, drift, scale_frames=None, seed=1, agents_row=None):
    rnd = random.Random(seed)
    group(gid, 0, 0, 1080, 1080, start, end, frames=scale_frames or [dict(t=r4(start), x=ox, y=oy, w=1080, h=1080), dict(t=r4(end), x=ox + drift, y=oy, w=1080, h=1080)])
    for r in range(rows):
        if agents_row is not None and r == agents_row:
            for c in range(-1, cols):
                x = c * 760 + (r % 2) * 120
                text(f'{gid}ag{r}_{c}a', 'the ', x, r * rowp, size * 0.9, 'sans', INK, start, end, parent=gid)
                text(f'{gid}ag{r}_{c}b', 'agents', x + tw('the ', 'sans', size * 0.9), r * rowp, size * 0.9, 'dot', '#6a6fe0', start, end, parent=gid)
                text(f'{gid}ag{r}_{c}c', ' go', x + tw('the ', 'sans', size * 0.9) + tw('agents', 'dot', size * 0.9), r * rowp, size * 0.9, 'sans', INK, start, end, parent=gid)
            continue
        for c in range(-1, cols):
            st = rnd.choice(WILD_STYLES)
            wild(f'{gid}w{r}_{c}', c * colp + (r % 2) * colp * 0.45, r * rowp, size, st, start, end, gid, boxed=rnd.random() < 0.45)
# 22.75: rows above & below the main line appear; 23.25 the wall fills; 24.1 camera jump
wall('wallA', 22.75, 24.1, 110, 178, 424, 160, 310 - 178 * 1, 3, 3, -60, seed=3)
L[:] = [l for l in L]  # keep order
wall('wallB', 23.25, 24.1, 110, 178, 424, -60, -46, 7, 4, -60, seed=4)
wall('wallC', 24.1, 25.03, 118, 190, 450, -150, -40, 7, 4, -80, seed=5)
wall('wallD', 25.03, 26.03, 135, 205, 520, -200, -60, 6, 3, -60, seed=6, agents_row=3)
wall('wallE', 26.03, 27.17, 170, 236, 600, -260, -80, 5, 3, -40, seed=8)

# =========================================================================
# 27.0 — 36.0  DARK: blob wipe, ASCII, SAY IT, poster
# =========================================================================
group('blob', 0, 0, 1080, 1080, 27.0, 27.2)
for i, (cx, cy) in enumerate([(120, 800), (420, 260), (760, 600)]):
    ellipse(f'blob{i}', cx, cy, 0, 0, DARK, 27.0, 27.2, parent='blob',
            frames=[dict(t=27.0, x=cx, y=cy, w=0, h=0, ease='in'), dict(t=27.2, x=cx - 900, y=cy - 900, w=1800, h=1800)])
rect('bgDark', 0, 0, 1080, 1080, DARK, 27.17, 36.0)

A = json.load(open('ascii.json'))
def ascii_layer(id, f0, f1, color, start, end):
    items = sorted(((int(k), v) for k, v in A['frames'].items() if f0 <= int(k) < f1))
    tx = [[r4(k / FPS), v[0]] for k, v in items]
    fr = [dict(t=r4(k / FPS), x=A['x0'], y=v[1] - 6, w=1080, h=A['rh'] * A['rows'], ease='step') for k, v in items]
    fr[0]['t'] = r4(start)
    text(id, tx[0][1], A['x0'], fr[0]['y'], 10.08, 'mono', color, start, end, lh=A['rh'], texts=tx, w=1080, frames=fr)
ascii_layer('asciiDark', 812, 1080, '#8f8f8f', 27.07, 36.0)

# SAY IT LIKE YOU MEAN IT.
sw = tw('SAY IT', 'thinC', 330)
WB = 1000; wq = WB * 154 / sw; wf = WB * 760 / sw
sayg = group('say', 150, 120, WB, 900, 27.9, 31.85,
             frames=[dict(t=27.89, x=150, y=120, w=WB, h=900), dict(t=27.9, x=150, y=120, w=wq, h=900), dict(t=29.6, x=150, y=120, w=wq, h=900, ease='inout'),
                     dict(t=29.95, x=160, y=120, w=wf, h=900)])
WHT = '#f2f2f2'
lines = [('SAY IT', 28.0, 28.42, 10, 31.85), ('LIKE YOU', 28.45, 28.95, 255, 30.45), ('MEAN IT.', 29.0, 29.5, 500, 30.7)]
for k, (s_, a_, b_, y, e_) in enumerate(lines):
    n = len(s_); fr = [(a_ + (b_ - a_) * i / n, i + 1) for i in range(n)]
    text(f'say{k}', s_, 0, y, 330, 'thinC', WHT, a_, e_, parent='say', frames=reveal_frames(0, y, 3000, 300, fr, n), lh=300)
xl = tw('LIKE ', 'anton', 300)
text('sayLIKE', 'LIKE', 0, 262, 300, 'anton', WHT, 30.45, 31.85, parent='say', lh=300)
text('sayYOUt', 'YOU', xl, 255, 330, 'thinC', WHT, 30.45, 30.95, parent='say', lh=300)
text('sayYOU', 'YOU', xl, 262, 300, 'anton', WHT, 30.95, 31.85, parent='say', lh=300)
text('sayMEAN', 'MEAN', 0, 507, 300, 'anton', WHT, 30.7, 31.85, parent='say', lh=300)
text('sayIT', ' IT.', tw('MEAN', 'anton', 300), 500, 330, 'thinC', WHT, 30.7, 31.85, parent='say', lh=300)
box('saySel1', 610 - 150, 165 - 120, 510, 215, 30.0, 30.4, '#f4bc3c')
box('saySel2', 1772 - 1080 - 150, 165 - 120, 235, 215, 30.0, 30.4, '#cd3d97')
rect('sayCar', 0, 0, 3, 273, WHT, 28.0, 29.6, frames=[dict(t=r4(t), x=x, y=y, w=3, h=h, ease='step') for t, x, y, h in plateaus(28.0, 29.6)] or None)

# poster 32.0 — 36.0
pg = group('poster', 160, 174, 760, 756, 31.85, 36.0,
           frames=[dict(t=31.85, x=760, y=174, w=760, h=756, ease='out'), dict(t=32.15, x=160, y=174, w=760, h=756)])
rect('pbg', 0, 0, 760, 756, POSTER, 31.85, 36.0, parent='poster')
text('pLabel', 'One line', 0, -32, 20, 'inter', '#e8e8e8', 32.15, 36.0, parent='poster', lh=26)
for i in range(1, 6): rect(f'pv{i}', i * 127, 0, 1, 756, '#4a7fd6', 31.85, 36.0, parent='poster')
for i, y in enumerate([236, 386, 606]): rect(f'ph{i}', 0, y, 760, 1, '#4a7fd6', 31.85, 36.0, parent='poster')
text('pONEthin', 'ONE', 0, 0, 230, 'thinC', '#1f2c4d', 32.2, 32.5, parent='poster', lh=236, extra={'letterSpacing': '-4px'})
rect('pONEsel', 0, 0, 760, 236, '#8b6f3a', 32.5, 33.0, parent='poster')
text('pONE', 'ONE', -6, -8, 262, 'blackW', INK, 32.5, 36.0, parent='poster', lh=250)
lineSeq = [(32.75, 'L'), (33.1, 'LI'), (33.3, 'LIN'), (33.5, 'LINE'), (33.75, 'LINE.')]
text('pLINE', 'LINE.', 0, 236, 170, 'thinC', '#1f2c4d', 32.75, 36.0, parent='poster', lh=150, texts=[[t, s] for t, s in lineSeq])
rect('pLINEsel', 0, 236, 330, 150, '#7d74d6', 33.5, 34.0, parent='poster', extra={'opacity': '0.55'})
ellipse('pDot', 650, 330, 46, 46, INK, 33.75, 36.0, parent='poster')
rect('p100bar', 70, 386, 690, 220, INK, 34.0, 34.25, parent='poster')
text('p100thin', '100', 0, 386, 260, 'thinC', INK, 34.0, 34.5, parent='poster', lh=220, texts=[[34.0, '1'], [34.25, '100']])
rect('p100sel', 0, 386, 760, 220, '#8a4a3c', 34.5, 34.9, parent='poster', extra={'opacity': '0.85'})
text('p100', '100', -8, 380, 275, 'blackW', INK, 34.5, 36.0, parent='poster', lh=230)
wseq = [(34.75, 'W'), (35.0, 'W O'), (35.15, 'W OR'), (35.3, 'W ORL'), (35.45, 'W ORLD'), (35.6, 'W ORLDS')]
text('pWORLDS', 'W ORLDS', 4, 606, 160, 'thinC', INK, 34.75, 36.0, parent='poster', lh=150, texts=[[t, s] for t, s in wseq], extra={'letterSpacing': '18px'})
text('pW', 'W', 4, 600, 165, 'blackC', INK, 34.75, 36.0, parent='poster', lh=150)

# =========================================================================
# 36.0 — 42.9 LIGHT + ASCII
# =========================================================================
ascii_layer('asciiLight', 1080, 1300, '#7c7c7c', 36.0, 42.9)
rect('asciiFade', 0, 0, 1080, 1080, BG, 42.2, 45.1, frames=[dict(t=42.2, x=0, y=0, w=1080, h=1080, opacity=0), dict(t=42.9, x=0, y=0, w=1080, h=1080, opacity=1)])
# Rich TExt
box('rtBox', 72, 452, 544, 200, 36.0, 36.75)
text('rtR', 'R', 90, 430, 230, 'script', '#444444', 36.0, 36.75)
text('rtI', 'Ich', 245, 482, 120, 'sans', '#333333', 36.2, 36.75, texts=[[36.2, 'I'], [36.3, 'Ic'], [36.4, 'Ich']])
text('rtT', 'T', 470, 470, 140, 'bungee', INK, 36.4, 36.75)
text('rtExt', 'Ext', 560, 470, 140, 'frak', '#333333', 36.55, 36.75)
# t i n Paper
box('tpBox', 0, 420, 590, 270, 36.75, 37.95, frames=[dict(t=36.75, x=0, y=420, w=590, h=270, ease='step'), dict(t=37.4, x=0, y=420, w=820, h=270, ease='step'), dict(t=37.75, x=0, y=420, w=985, h=270)])
text('tpT', 't', 0, 440, 190, 'aBlack', INK, 36.75, 37.95)
text('tpI', 'i', 120, 440, 190, 'heavyI', '#c33', 36.87, 37.95, extra={'color': INK})
rect('tpKey', 238, 462, 170, 180, 'transparent', 37.0, 37.95, extra={'border': '10px solid #16171a', 'borderRadius': '22px'})
text('tpN', 'n', 270, 455, 170, 'sansM', INK, 37.0, 37.95)
text('tpP', 'P', 450, 420, 230, 'script', INK, 36.95, 37.95)
text('tpAper', 'aper', 600, 450, 180, 'frak', INK, 37.4, 37.95, texts=[[37.4, 'a'], [37.55, 'ap'], [37.65, 'ape'], [37.75, 'aper']])
# design can feel like play again — multilingual scramble resolving
target = ['design can feel', 'like play again']
SCR = 'अकखगघابتثжзиकखरस¥§ΔΩæøßÇÆђћџѢѣ'
tx = []
t = 38.0
while t < 39.3:
    prog = (t - 38.0) / 1.25
    out = []
    for ln in target:
        k = int(len(ln) * min(1, prog * 1.15))
        out.append(ln[:k] + ''.join(random.choice(SCR) if ch != ' ' else ' ' for ch in ln[k:]))
    tx.append([r4(t), '\n'.join(out)]); t += 2 / FPS
tx.append([39.3, '\n'.join(target)])
text('dcf', '\n'.join(target), 116, 420, 93, 'mono', INK, 38.0, 39.75, lh=118, texts=tx, w=1000)
box('dcfBox', 110, 420, 860, 240, 38.0, 38.8)
# Pap...
box('papBox', 100, 336, 880, 400, 39.75, 40.0)
text('pap', 'Pap', 116, 343, 324, 'sansM', INK, 39.75, 40.25, texts=[[39.75, 'Pap'], [40.2, 'Pa'], [40.24, 'P']])
text('papE', 'e', 640, 300, 360, 'script', INK, 39.75, 40.0)
text('papR', 'r', 870, 380, 260, 'aBlack', INK, 39.75, 40.0)
rect('papCar', 539, 343, 3, 387, INK, 40.0, 40.5, frames=[dict(t=40.0, x=742, y=343, w=3, h=387, ease='step'), dict(t=40.24, x=430, y=343, w=3, h=387, ease='step'), dict(t=40.3, x=539, y=343, w=3, h=387)])

# outro tiles: burst from the caret, swirl, converge to one mark
cols_ = ['#c49a6c', '#2b2b2b', TILE, '#5a6fd0', '#7f93b3', '#a9bde6', TILE, '#3a3a3a', TILE, '#c49a6c']
for i, c in enumerate(cols_):
    ang = i / len(cols_) * 2 * math.pi
    fr = [dict(t=40.4, x=492, y=492, w=96, h=96), dict(t=40.5, x=520, y=520, w=40, h=40, ease='out')]
    for k, t in enumerate([40.75, 41.0, 41.3, 41.6, 41.85]):
        a = ang + k * 0.9; r = [330, 420, 380, 260, 120][k]
        fr.append(dict(t=t, x=r4(492 + r * math.cos(a)), y=r4(492 + r * math.sin(a)), w=[70, 84, 96, 96, 96][k], h=[70, 84, 96, 96, 96][k], ease='inout'))
    fr.append(dict(t=42.0, x=492, y=492, w=96, h=96))
    mark(f'ot{i}', 492, 492, 96, 40.5, 42.0, c, frames=fr)
mark('final', 492, 492, 96, 42.0, 45.1, TILE)

# =========================================================================
# CURSORS (tracked)
# =========================================================================
CUR = json.load(open('cursors.json'))
for name, d in CUR.items():
    for si, seg in enumerate(d['segs']):
        seg = seg[::2] + ([seg[-1]] if len(seg) % 2 == 0 else [])
        t0 = seg[0][0] / FPS; t1 = seg[-1][0] / FPS + 3 / FPS
        gid = f'cur_{name}_{si}'
        fr = [dict(t=r4(f / FPS), x=x - 20, y=y - 20, w=d['w'] + 20, h=d['h'] + 20) for f, x, y in seg]
        group(gid, 0, 0, d['w'] + 20, d['h'] + 20, t0, t1, frames=fr)
        ellipse(gid + 'd', 0, 0, 16, 16, d['color'], t0, t1, parent=gid)
        rect(gid + 'r', 20, 20, d['w'], d['h'], d['color'], t0, t1, parent=gid, extra={'borderRadius': '5px'})
        dark_label = name in ('Vlad', 'Dom', 'Jonathan')
        text(gid + 't', name, 20, 20, 21, 'inter', '#1a1a1a' if dark_label else '#ffffff', t0, t1, parent=gid, lh=d['h'],
             extra={'textAlign': 'center'}, w=d['w'])

# =========================================================================
# write scenes
# =========================================================================
_b.close(); _pw.stop()
scan = json.loads((W / 'scan.json').read_text())
byid = {l['id']: l for l in L}
for sc in scan['scenes']:
    s0, s1 = sc['start'], sc['end'] + (1 / FPS if sc['scene'] == len(scan['scenes']) - 1 else 0)
    keep = [l for l in L if l['start'] < s1 and l['end'] > s0]
    ids = {l['id'] for l in keep}
    keep = [l for l in keep if not l.get('parent') or l['parent'] in ids]
    out = []
    for l in keep:
        l2 = dict(l)
        if 'texts' in l2:  # trim held-text keys to the scene window (+ the one in force at s0)
            tx = l2['texts']; before = [p for p in tx if p[0] <= s0]
            l2['texts'] = ([before[-1]] if before else []) + [p for p in tx if s0 < p[0] < s1]
            if not l2['texts']: l2['texts'] = [tx[0]]
        out.append(l2)
    (W / f'scene-{sc["scene"]:02d}' / 'layers.json').write_text(json.dumps(
        dict(title='Paper — rebuild', background=BG, notes=[
            'Fonts are free stand-ins (Archivo, Pinyon Script, Doto, Space Mono, Silkscreen, Bungee, Anton, UnifrakturMaguntia, Archivo Black).',
            'ASCII background is real text re-sampled from the reference density every 2 frames.',
            'Cursors are tracked from the reference; whip-pan motion blur and halftone tile textures are not rebuilt.'] if sc['scene'] == 0 else [],
             layers=out), ensure_ascii=False))
json.dump(L, open('all_layers.json', 'w'), ensure_ascii=False)
print(len(L), 'layers')
