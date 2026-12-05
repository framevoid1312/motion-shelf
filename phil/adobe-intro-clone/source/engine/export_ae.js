// node export_ae.js OUTDIR  -> OUTDIR/Adobe_Intro_Clone.jsx (needs OUTDIR/tex/*.png + tex.json from dump_tex.py)
const fs = require('fs'), path = require('path');
const out = process.argv[2]; const S = require('./scene.json');
const TEX = JSON.parse(fs.readFileSync(path.join(out, 'tex', 'tex.json'), 'utf8'));
const CYCLE = 545 / 30, DUR = 599 / 30, O = [960, 540];
const byId = {}; S.layers.forEach(L => byId[L.id] = L);
const secs = Object.entries(S.secs).map(([k, v]) => ({ id: k, t0: v.t0, t1: v.t1, title: v.title })).sort((a, b) => a.t0 - b.t0);
const off = L => (L && L.kind !== 'null') ? O : [0, 0];
const r = x => Math.round(x * 1000) / 1000;
// convert a prop (const or keys) to a compact form with an offset added to vector values
function prop(p, add) {
  const ad = v => Array.isArray(v) && add ? v.map((x, i) => r(x + (add[i] || 0))) : (Array.isArray(v) ? v.map(r) : r(v));
  if (p == null) return null;
  if (p.sep) return { sep: p.sep.map((q, i) => ({ k: q.k.map(([t, v, e]) => [r(t), r(v + (add ? add[i] || 0 : 0)), e]) })) };
  if (p.k === undefined) return { v: ad(p) };
  return { k: p.k.map(([t, v, e]) => [r(t), ad(v), e === undefined ? 'l' : e]) };
}
const shiftT = (P, dt) => P && P.sep ? { sep: P.sep.map(q => shiftT(q, dt)) } : (P && P.k ? { k: P.k.map(([t, v, e]) => [r(t - dt), v, e]) } : P);
const comps = secs.map(sec => {
  const Ls = S.layers.filter(L => L.sec === sec.id).map(L => {
    const po = off(L.parent ? byId[L.parent] : null), so = off(L);
    const o = { id: L.id.replace(sec.id + '_', ''), kind: L.kind === 'null' ? 'null' : 'shape', parent: L.parent ? L.parent.replace(sec.id + '_', '') : '',
      t0: r(L.t0 - sec.t0), t1: r(L.t1 - sec.t0),
      a: (L.a || [0, 0]).map((x, i) => r(x + so[i])),
      p: shiftT(prop(L.p || [0, 0], po), sec.t0), s: shiftT(prop(L.s || [100, 100]), sec.t0), rot: shiftT(prop(L.r || 0), sec.t0), o: shiftT(prop(L.o == null ? 100 : L.o), sec.t0) };
    if (L.kind !== 'null') {
      o.paths = L.shapes.map(sh => ({ v: sh.v.map(([x, y]) => [r(x + O[0]), r(y + O[1])]), i: sh.i.map(q => q.map(r)), o: sh.o.map(q => q.map(r)), c: sh.closed }));
      o.rule = L.rule === 'eo' ? 2 : 1;
      if (L.stroke) o.stroke = { w: shiftT(prop(L.stroke.w), sec.t0), cap: { butt: 1, round: 2, square: 3 }[L.stroke.cap || 'butt'], join: { miter: 1, round: 2, bevel: 3 }[L.stroke.join || 'miter'] };
      if (L.trim) o.trim = { s: shiftT(prop(L.trim.s || 0), sec.t0), e: shiftT(prop(L.trim.e == null ? 100 : L.trim.e), sec.t0) };
      if (typeof L.col === 'string') o.col = L.col;
      else if (TEX[L.id]) { const T = TEX[L.id]; o.tex = { file: T.file, w: T.w, h: T.h, x0: r(T.box[0] + O[0]), y0: r(T.box[1] + O[1]), sx: r((T.box[2] - T.box[0]) / T.w * 100), sy: r((T.box[3] - T.box[1]) / T.h * 100) }; }
      else o.col = '#ff00ff';
      if (L.blur) o.blur = shiftT(prop(L.blur), sec.t0);
      if (L.mode && L.mode !== 'normal') o.mode = L.mode;
      if (L.fade) {   // feathered rectangle mask: opaque on the b side, ramp of width |b-a| centred between a and b
        const [ax, ay] = L.fade.a, [bx, by] = L.fade.b, dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
        const mx = (ax + bx) / 2, my = (ay + by) / 2, F = 6000;
        o.mask = { feather: r(len), v: [[mx + nx * F, my + ny * F], [mx + nx * F + ux * F, my + ny * F + uy * F], [mx - nx * F + ux * F, my - ny * F + uy * F], [mx - nx * F, my - ny * F]].map(([x, y]) => [r(x + O[0]), r(y + O[1])]) };
      }
    }
    return o;
  });
  return { name: sec.id.replace(/^[a-z]\d+_/, '').replace(/_/g, ' '), id: sec.id, title: sec.title, t0: r(sec.t0), dur: r(sec.t1 - sec.t0), layers: Ls };
});
const DATA = { W: 1920, H: 1080, fps: 30, cycle: r(CYCLE), dur: r(DUR), comps };
const jsx = fs.readFileSync(path.join(__dirname, 'ae_template.jsx'), 'utf8').replace('__DATA__', JSON.stringify(DATA));
fs.writeFileSync(path.join(out, 'Adobe_Intro_Clone.jsx'), jsx);
let nk = 0; for (const c of comps) for (const L of c.layers) for (const k of ['p', 's', 'rot', 'o']) if (L[k] && L[k].k) nk += L[k].k.length; else if (L[k] && L[k].sep) nk += L[k].sep[0].k.length + L[k].sep[1].k.length;
console.log('comps', comps.length, 'layers', comps.reduce((a, c) => a + c.layers.length, 0), 'keyframes', nk, 'textures', Object.keys(TEX).length);
