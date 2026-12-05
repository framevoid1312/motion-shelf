// Shared shape helpers for sections (comp px, local coords centred on 0,0)
const F = n => n / 30;
function hourglassHalves(wt = 198, ww = 60, h = 167, wb = 196) {
  const ov = 1.5;  // overlap at the waist to hide the seam
  const top = [[-wt, -h], [wt, -h], [ww - ov * (wt - ww) / h, ov], [-(ww - ov * (wt - ww) / h), ov]];
  const bot = [[-ww, 0], [ww, 0], [wb, h], [-wb, h]];
  return { top, bot };
}
function hourglass(wt = 198, ww = 60, h = 167, wb = 196) { return [[-wt, -h], [wt, -h], [ww, 0], [wb, h], [-wb, h], [-ww, 0]]; }
function chevron(dir = 1, w = 303, h = 277, notch = 62, back = 302, shoulder = 65) {
  // dir 1 points right; outline vertices clockwise from top-left
  const p = [[-back, -h], [shoulder, -h], [w, 0], [shoulder, h], [-back, h], [-notch, 0]];
  return dir > 0 ? p : p.map(([x, y]) => [-x, y]);
}
function diamond(w, h) { return [[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]]; }
function regpoly(n, r, rot = -90) { const a = []; for (let i = 0; i < n; i++) { const t = (rot + i * 360 / n) * Math.PI / 180; a.push([r * Math.cos(t), r * Math.sin(t)]); } return a; }
module.exports = { F, hourglassHalves, hourglass, chevron, diamond, regpoly };
// almond (vesica) with half-width a, half-height b; part: 'full' | 'top' | 'bot'
function almond(a, b, part = 'full', b2) {
  const arc = (bb, sgn) => { const R = (a * a + bb * bb) / (2 * bb), c = R - bb, th = 2 * Math.atan2(a, c), h = 4 / 3 * Math.tan(th / 4) * R;
    return [h * c / R, h * a / R * sgn]; };
  const [tx, ty] = arc(b, -1), [bx, by] = arc(b2 || b, 1);
  const T = part !== 'bot', B = part !== 'top';
  return { v: [[-a, 0], [a, 0]], closed: true,
           o: [T ? [tx, ty] : [0, 0], B ? [-bx, by] : [0, 0]],
           i: [B ? [bx, by] : [0, 0], T ? [-tx, ty] : [0, 0]] };
}
module.exports.almond = almond;
// keys from tracked rows [[f,x,y,...]]: moving-average smoothing, one linear key every `step` frames
function trackKeys(rows, step = 3, win = 2, extra = []) {
  rows = rows.concat(extra).sort((a, b) => a[0] - b[0]);
  const sm = rows.map((r, i) => { let x = 0, y = 0, n = 0;
    for (let j = Math.max(0, i - win); j <= Math.min(rows.length - 1, i + win); j++) { x += rows[j][1]; y += rows[j][2]; n++; }
    return [r[0], x / n, y / n]; });
  const out = []; for (let i = 0; i < sm.length; i += step) out.push(sm[i]);
  if (out[out.length - 1][0] !== sm[sm.length - 1][0]) out.push(sm[sm.length - 1]);
  return { k: out.map(([f, x, y]) => [f / 30, [Math.round(x * 10) / 10, Math.round(y * 10) / 10], 'l']) };
}
// extend a key track linearly by n frames at both ends (enter/exit off-screen)
function extend(K, n0, n1) {
  const k = K.k, a = k[0], b = k[1], y = k[k.length - 1], z = k[k.length - 2];
  const v0 = [(b[1][0] - a[1][0]) / (b[0] - a[0]), (b[1][1] - a[1][1]) / (b[0] - a[0])];
  const v1 = [(y[1][0] - z[1][0]) / (y[0] - z[0]), (y[1][1] - z[1][1]) / (y[0] - z[0])];
  const pre = n0 ? [[a[0] - n0 / 30, [a[1][0] - v0[0] * n0 / 30, a[1][1] - v0[1] * n0 / 30], 'l']] : [];
  const post = n1 ? [[y[0] + n1 / 30, [y[1][0] + v1[0] * n1 / 30, y[1][1] + v1[1] * n1 / 30], 'l']] : [];
  return { k: pre.concat(k, post) };
}
function chevFill(w, h, th) { // filled arrowhead pointing left, bbox w x h, arm thickness th (horizontal)
  return [[-w / 2, 0], [-w / 2 + h / 2 * 0.95, -h / 2], [-w / 2 + h / 2 * 0.95 + th, -h / 2], [-w / 2 + th, 0], [-w / 2 + h / 2 * 0.95 + th, h / 2], [-w / 2 + h / 2 * 0.95, h / 2]];
}
const SPHERE = r => [[0, -0.86 * r, '#f79676'], [-0.57 * r, -0.55 * r, '#ec3c99'], [0.55 * r, -0.55 * r, '#b31479'], [0, 0, '#6715f3'],
  [-0.88 * r, 0, '#6d11eb'], [0.86 * r, 0, '#3f047a'], [0, 0.83 * r, '#871ad5'], [-0.5 * r, 0.6 * r, '#7a18e0'], [0.5 * r, 0.6 * r, '#5a0aa0']];
Object.assign(module.exports, { trackKeys, extend, chevFill, SPHERE });
// ---- traced canonical shapes (from reference outlines, symmetrised) ----
const CHEV0 = [[-20, -84], [-90, 0], [-20, 84], [89, 84], [20, 0], [89, -84]];        // filled chevron pointing left, 179 x 168
const chev = (w, h, dir = -1) => CHEV0.map(([x, y]) => [(dir < 0 ? x : -x) * w / 179, y * h / 168]);
const HG0 = [[-97, -84], [97, -84], [35, -4], [94, 82], [-94, 82], [-35, -4]];          // hourglass 194 x 166
const hg = (w, h) => HG0.map(([x, y]) => [x * w / 194, y * h / 166]);
const SH = require('./sec/data/shapes.json');
const traced = n => SH[n].pts;
Object.assign(module.exports, { chev, hg, traced, CHEV0, HG0 });
// hand-drawn white arrow doodle (shaft + head), pointing +x; use rotation to aim
function arrow(L, poly, id, o) {
  const shaft = poly([[-26, 3], [-8, 1], [12, -1], [26, 0]], false), head = poly([[14, -11], [27, 0], [15, 10]], false);
  return L(Object.assign({ id, shapes: [shaft, head], stroke: { w: 2.4, cap: 'round', join: 'round' }, col: '#f4f0f4' }, o, { s: o.s || [160, 160] }));
}
module.exports.arrow = arrow;
