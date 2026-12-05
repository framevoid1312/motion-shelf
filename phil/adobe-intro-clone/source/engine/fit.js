// Re-key animation the way a motion designer would: keys on the poses (start, end, every turning point),
// Easy Ease on every key (speed 0) with influences fitted to the reference motion. A key with
// carried-through speed is only added where an eased segment cannot follow the move.
const { val, bezSeg } = require('./engine.js');
const INF = [5, 10, 15, 20, 25, 33.333, 40, 50, 60, 70, 80, 90, 95];

function sample(p, fps) {
  const t0 = p.k[0][0], t1 = p.k[p.k.length - 1][0];
  const N = Math.max(2, Math.round((t1 - t0) * fps * 2) + 1), ts = [], vs = [];
  for (let i = 0; i < N; i++) { const t = t0 + (t1 - t0) * i / (N - 1); ts.push(t); const v = val(p, t); vs.push(Array.isArray(v) ? v.slice() : [v]); }
  return { ts, vs, N, D: vs[0].length };
}
function smooth(vs, N, D, sig) {
  if (sig <= 0) return vs;
  const R = Math.ceil(sig * 3);
  return vs.map((v, i) => {
    if (i === 0 || i === N - 1) return v.slice();
    const o = new Array(D).fill(0); let w = 0;
    for (let j = Math.max(0, i - R); j <= Math.min(N - 1, i + R); j++) { const g = Math.exp(-((j - i) ** 2) / (2 * sig * sig)); w += g; for (let d = 0; d < D; d++) o[d] += vs[j][d] * g; }
    return o.map(x => x / w); });
}
// turning points of one dimension, ignoring wiggles smaller than tol
function zigzag(y, tol) {
  const keys = [0]; let dir = 0, ext = 0;
  for (let i = 1; i < y.length; i++) {
    if (dir === 0) { if (Math.abs(y[i] - y[0]) > tol) { dir = Math.sign(y[i] - y[0]); ext = i; } continue; }
    if ((y[i] - y[ext]) * dir > 0) ext = i;
    else if (Math.abs(y[i] - y[ext]) > tol) { keys.push(ext); dir = -dir; ext = i; }
  }
  keys.push(y.length - 1);
  return [...new Set(keys)].sort((a, b) => a - b);
}
function fitDim(ts, y, idx, spd) {
  const segs = []; let worstAll = 0, worstAt = -1;
  for (let s = 0; s < idx.length - 1; s++) {
    const a = idx[s], b = idx[s + 1]; let best = [1e9, 33.333, 33.333];
    for (const io of INF) for (const ii of INF) {
      let e = 0;
      for (let i = a + 1; i < b; i++) { const v = bezSeg(ts[a], y[a], spd[s], io, ts[b], y[b], spd[s + 1], ii, ts[i]); e = Math.max(e, Math.abs(v - y[i])); if (e > best[0]) break; }
      if (e < best[0]) best = [e, io, ii];
    }
    segs.push(best);
    if (best[0] > worstAll) { worstAll = best[0]; let we = -1, wi = -1;
      for (let i = a + 1; i < b; i++) { const v = bezSeg(ts[a], y[a], spd[s], best[1], ts[b], y[b], spd[s + 1], best[2], ts[i]); const e = Math.abs(v - y[i]); if (e > we) { we = e; wi = i; } }
      worstAt = wi; }
  }
  return { segs, worst: worstAll, worstAt };
}
function fitKeys(ts, Y, tol0, rel = 0.05) {
  const N = ts.length;
  const range = Math.max(...Y.map(y => Math.max(...y) - Math.min(...y)));
  const tol = Math.max(tol0, rel * range);
  const vel = (y, i) => { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1); return (y[b] - y[a]) / (ts[b] - ts[a]); };
  // poses = turning points + places where the move nearly stops (speed dips below 30% of the surrounding peaks)
  const dips = y => { const sp = y.map((_, i) => Math.abs(vel(y, i))), out = [], W = 6;
    for (let i = W; i < N - W; i++) { const win = sp.slice(i - W, i + W + 1); if (sp[i] !== Math.min(...win)) continue;
      const lp = Math.max(...sp.slice(Math.max(0, i - 4 * W), i)), rp = Math.max(...sp.slice(i + 1, Math.min(N, i + 4 * W + 1)));
      if (sp[i] < 0.3 * Math.min(lp, rp) && Math.min(lp, rp) * (ts[1] - ts[0]) * 8 > tol) out.push(i); }
    return out; };
  let idx = [...new Set([].concat(...Y.map(y => zigzag(y, tol).concat(dips(y)))))].sort((a, b) => a - b);
  // merge keys closer than 2 frames
  idx = idx.filter((v, i) => i === 0 || i === idx.length - 1 || v - idx[i - 1] >= 4);
  const carried = new Set();
  const run = () => Y.map(y => { const spd = idx.map(i => carried.has(i) ? vel(y, i) : 0); return Object.assign(fitDim(ts, y, idx, spd), { spd }); });
  for (let iter = 0; iter < 30; iter++) {
    const res = run();
    const bad = res.map((r, d) => [r.worst, r.worstAt, d]).sort((a, b) => b[0] - a[0])[0];
    if (bad[0] <= tol * 2 || bad[1] < 0 || idx.includes(bad[1])) return { idx, res };
    idx = [...idx, bad[1]].sort((a, b) => a - b); carried.add(bad[1]);
  }
  return { idx, res: run() };
}
const r3 = x => Math.round(x * 1000) / 1000;
function build(ts, Y, fitted, scalar) {
  const { idx, res } = fitted;
  return { k: idx.map((i, n) => {
    const v = Y.map(y => r3(y[i])), sp = res.map(r => r3(r.spd[n]));
    const oi = res.map(r => n < idx.length - 1 ? r.segs[n][1] : 33.333), ii = res.map(r => n > 0 ? r.segs[n - 1][2] : 33.333);
    return [r3(ts[i]), scalar ? v[0] : v, { is: scalar ? sp[0] : sp, ii: scalar ? ii[0] : ii, os: scalar ? sp[0] : sp, oi: scalar ? oi[0] : oi }];
  }) };
}
function fitProp(p, tol, opts = {}) {
  if (!p || !p.k || p.k.length < 2) return p;
  if (p.k.some(k => k[2] === 'h')) return p;
  const { ts, vs, N, D } = sample(p, 30);
  const sm = smooth(vs, N, D, (opts.smooth == null ? 1.5 : opts.smooth) * 2);
  const Y = [...Array(D).keys()].map(d => sm.map(v => v[d]));
  const scalar = !Array.isArray(p.k[0][1]), rel = opts.rel == null ? 0.05 : opts.rel;
  if (opts.separate && D === 2) return { sep: Y.map(y => build(ts, [y], fitKeys(ts, [y], tol, rel), true)) };
  if (D === 2 && Y[0].every((x, i) => Math.abs(x - Y[1][i]) < 1e-6)) {
    const f = build(ts, [Y[0]], fitKeys(ts, [Y[0]], tol, rel), true);
    return { k: f.k.map(([t, v, e]) => [t, [v, v], { is: [e.is, e.is], ii: [e.ii, e.ii], os: [e.os, e.os], oi: [e.oi, e.oi] }]) };
  }
  return build(ts, Y, fitKeys(ts, Y, tol, rel), scalar);
}
module.exports = { fitProp };
