// node build.js  -> scene.json + scene.js (browser).  Sections live in ../sec/*.js
const fs = require('fs'), path = require('path');
const E = require('./engine.js');
const layers = [], secs = {};
function api(sec) {
  return Object.assign({}, E, {
    sec,
    L(o) {
      if (!o.id) throw new Error('layer needs id');
      o.id = sec + '_' + o.id; if (o.parent) o.parent = sec + '_' + o.parent; o.sec = sec;
      if (o.shape) { o.shapes = [o.shape]; delete o.shape; }
      layers.push(o); return o;
    },
    range(t0, t1, title) { secs[sec] = { t0, t1, title }; },
  });
}
const dir = path.join(__dirname, '../sec');
const only = process.argv[2] ? process.argv[2].split(',') : null;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) {
  const name = f.replace('.js', '');
  if (only && !only.some(o => name.startsWith(o))) continue;
  require(path.join(dir, f))(api(name));
}
// validate
const ids = new Set();
for (const L of layers) {
  if (ids.has(L.id)) throw new Error('dup ' + L.id); ids.add(L.id);
  if (L.parent && !ids.has(L.parent)) throw new Error('parent must come earlier: ' + L.id);
  if (!(L.t1 > L.t0)) throw new Error('times ' + L.id);
}
for (const L of layers) if (!L.keepMb) L.mb = false;   // the reference has no motion blur
// re-key every move with Easy Ease on the poses (see fit.js)
const { fitProp } = require('./fit.js');
let before = 0, after = 0;
const cnt = P => P ? (P.sep ? P.sep[0].k.length + P.sep[1].k.length : (P.k ? P.k.length : 0)) : 0;
const span = P => { let m = 0; for (const k of P.k) for (const x of [].concat(k[1])) m = Math.max(m, Math.abs(x)); return m; };
for (const L of layers) {
  const job = (obj, key, tol, opt = {}) => { const P = obj[key]; if (!P || !P.k || P.k.length < 2) return;
    const segs = P.k.slice(0, -1);
    if (segs.every(k => Array.isArray(k[2]))) return;                    // hand-set eases: keep
    if (!segs.some(k => Array.isArray(k[2])) && P.k.length <= 3) {        // simple linear moves -> Easy Ease
      before += P.k.length; P.k.forEach((k, i) => { if (i < P.k.length - 1) k[2] = [33.333, 33.333]; }); after += P.k.length; return; }
    if (segs.some(k => Array.isArray(k[2]))) { opt = Object.assign({}, opt, { smooth: 0.3, rel: 0 }); tol = Math.min(tol, key === 's' ? 0.35 : key === 'p' ? 1.5 : 0.4); }   // hand-set mixed chains: keep the shape, smooth the speed
    before += P.k.length; obj[key] = fitProp(P, tol, opt); after += cnt(obj[key]); };
  job(L, 'p', 3, { separate: true, rel: 0.02 });
  if (L.s && L.s.k) job(L, 's', Math.max(0.8, 0.012 * span(L.s)), { rel: 0.01 });
  job(L, 'r', 0.8); job(L, 'o', 2);
  if (L.trim) { job(L.trim, 's', 1); job(L.trim, 'e', 1); }
  if (L.stroke && L.stroke.w && L.stroke.w.k) job(L.stroke, 'w', 0.15);
}
console.log('keyframes', before, '->', after);
const scene = { bg: '#000000', mbSamples: 1, secs, layers };
fs.writeFileSync(path.join(__dirname, 'scene.json'), JSON.stringify(scene));
fs.writeFileSync(path.join(__dirname, 'scene.js'), 'window.SCENE=' + JSON.stringify(scene) + ';');
console.log(layers.length, 'layers', Object.keys(secs).join(' '));
