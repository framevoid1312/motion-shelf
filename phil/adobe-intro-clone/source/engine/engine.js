// Shared engine: easing, paths, transforms. Runs in the browser (renderer) and in Node (exporter).
(function (G) {
const W = 1920, H = 1080, FPS = 30, CYCLE = 545 / 30, DUR = 599 / 30;

// ---- keyframes -----------------------------------------------------------
// prop: constant | {k:[[t, value, ease], ...]}; ease = 'l' | 'h' | [outInf%, inInfOfNext%] (zero-speed Bezier, AE style)
function K() { return { k: Array.from(arguments) }; }
function bez(q, a, b) {           // AE temporal Bezier with zero speed: ctrl (a,0),(1-b,1)
  if (q <= 0) return 0; if (q >= 1) return 1;
  const x = u => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * (1 - b) + u * u * u;
  let lo = 0, hi = 1, u = q;
  for (let i = 0; i < 40; i++) { u = (lo + hi) / 2; if (x(u) < q) lo = u; else hi = u; }
  return 3 * (1 - u) * u * u + u * u * u;
}
function prog(e, q) {
  if (e === 'h') return q < 1 ? 0 : 1;
  if (!e || e === 'l') return q;
  return bez(q, Math.max(0.001, e[0] / 100), Math.max(0.001, e[1] / 100));
}
// AE-style temporal Bezier between keys with speeds (units/sec) and influences (%), per dimension
function bezSeg(tA, vA, sOut, iOut, tB, vB, sIn, iIn, t) {
  const dt = tB - tA, a = iOut / 100, b = iIn / 100;
  const X = u => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * (1 - b) + u * u * u;
  const q = (t - tA) / dt; let lo = 0, hi = 1, u = q;
  if (Math.abs(a - 1 / 3) > 1e-6 || Math.abs(b - 1 / 3) > 1e-6) { for (let i = 0; i < 40; i++) { u = (lo + hi) / 2; if (X(u) < q) lo = u; else hi = u; } }
  const P1 = vA + sOut * a * dt, P2 = vB - sIn * b * dt;
  return (1 - u) ** 3 * vA + 3 * (1 - u) * (1 - u) * u * P1 + 3 * (1 - u) * u * u * P2 + u ** 3 * vB;
}
function val(p, t) {
  if (p && p.sep) return [val(p.sep[0], t), val(p.sep[1], t)];
  if (p == null || p.k === undefined) return p;
  const k = p.k;
  if (t <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) {
    const A = k[i], B = k[i + 1];
    if (t < B[0]) {
      if (A[2] && A[2].os !== undefined) {   // fitted key: {os, oi} on A, {is, ii} on B
        const e = A[2], f = B[2] || {};
        const arr = Array.isArray(A[1]);
        const sp = (s, j) => Array.isArray(s) ? s[j] : s;
        const one = (j, va, vb) => bezSeg(A[0], va, sp(e.os, j), sp(e.oi, j), B[0], vb, sp(f.is, j), sp(f.ii, j), t);
        return arr ? A[1].map((x, j) => one(j, x, B[1][j])) : one(0, A[1], B[1]);
      }
      const q = prog(A[2], (t - A[0]) / (B[0] - A[0]));
      if (Array.isArray(A[1])) return A[1].map((x, j) => x + (B[1][j] - x) * q);
      return A[1] + (B[1] - A[1]) * q;
    }
  }
  return k[k.length - 1][1];
}

// ---- paths (local coords; AE vertex/inTangent/outTangent form) -----------------
const KAPPA = 0.5522847498;
function ellipse(cx, cy, w, h) {    // AE ellipse: starts at 12 o'clock, clockwise
  const rx = w / 2, ry = h / 2, kx = rx * KAPPA, ky = ry * KAPPA;
  return { v: [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]],
           i: [[-kx, 0], [0, -ky], [kx, 0], [0, ky]],
           o: [[kx, 0], [0, ky], [-kx, 0], [0, -ky]], closed: true };
}
function poly(pts, closed = true) { return { v: pts.map(p => p.slice()), i: pts.map(() => [0, 0]), o: pts.map(() => [0, 0]), closed }; }
function rect(cx, cy, w, h) { return poly([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]]); }
function rrect(cx, cy, w, h, r) {   // rounded rect (capsule when r = h/2)
  r = Math.min(r, w / 2, h / 2); const k = r * KAPPA, x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  return { v: [[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]],
           i: [[-k, 0], [0, 0], [0, -k], [0, 0], [k, 0], [0, 0], [0, k], [0, 0]],
           o: [[0, 0], [k, 0], [0, 0], [0, k], [0, 0], [-k, 0], [0, 0], [0, -k]], closed: true };
}
function xform(path, f) {           // apply a point mapping (affine expected) to a path
  const v = path.v.map(f);
  const i = path.v.map((p, j) => { const q = f([p[0] + path.i[j][0], p[1] + path.i[j][1]]); return [q[0] - v[j][0], q[1] - v[j][1]]; });
  const o = path.v.map((p, j) => { const q = f([p[0] + path.o[j][0], p[1] + path.o[j][1]]); return [q[0] - v[j][0], q[1] - v[j][1]]; });
  return { v, i, o, closed: path.closed };
}
function flatten(path, n = 16) {
  const out = [], N = path.v.length, segs = path.closed ? N : N - 1;
  for (let a = 0; a < segs; a++) {
    const b = (a + 1) % N, P0 = path.v[a], P3 = path.v[b];
    const P1 = [P0[0] + path.o[a][0], P0[1] + path.o[a][1]], P2 = [P3[0] + path.i[b][0], P3[1] + path.i[b][1]];
    for (let s = 0; s < n; s++) {
      const t = s / n, u = 1 - t;
      out.push([u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0],
                u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1]]);
    }
  }
  out.push(path.closed ? path.v[0] : path.v[N - 1]);
  return out;
}
function plen(path) { const f = flatten(path, 24); let L = 0; for (let i = 1; i < f.length; i++) L += Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1]); return L; }
function bbox(paths, pad = 0) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of paths) for (const q of flatten(p, 8)) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}

// ---- transforms: AE order  world = parent * T(p) R(r) S(s) T(-a) ---------------
function mat(L, t, byName) {
  const p = val(L.p, t) || [0, 0], s = val(L.s, t) || [100, 100], r = (val(L.r, t) || 0) * Math.PI / 180, a = L.a || [0, 0];
  const sx = s[0] / 100, sy = s[1] / 100, c = Math.cos(r), sn = Math.sin(r);
  // [a b c d e f] for x' = a x + c y + e ; y' = b x + d y + f
  let m = [c * sx, sn * sx, -sn * sy, c * sy, 0, 0];
  m[4] = p[0] - (m[0] * a[0] + m[2] * a[1]); m[5] = p[1] - (m[1] * a[0] + m[3] * a[1]);
  if (L.parent) m = mul(mat(byName[L.parent], t, byName), m);
  return m;
}
function mul(A, B) {
  return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
          A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
}
function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
// AE 4-Color Gradient approximation: inverse-distance weighting
function g4col(pts, x, y, pw, sig) {
  if (sig) {   // Gaussian-kernel regression (smooth gradient mesh), IDW floor for far regions
    let ws = 0, c = [0, 0, 0]; const s2 = 2 * sig * sig;
    for (const P of pts) { const d2 = (x - P[0]) ** 2 + (y - P[1]) ** 2; const r = s2 / (d2 + s2), w = Math.exp(-d2 / s2) + 0.02 * r * r;
      ws += w; const q = P._c || (P._c = hex(P[2])); c[0] += q[0] * w; c[1] += q[1] * w; c[2] += q[2] * w; }
    return c.map(v => v / ws);
  }
  let ws = 0, c = [0, 0, 0];
  for (const P of pts) {
    const d2 = (x - P[0]) ** 2 + (y - P[1]) ** 2; if (d2 < 1e-6) return hex(P[2]);
    const w = 1 / Math.pow(d2, pw / 2); ws += w; const q = hex(P[2]); c[0] += q[0] * w; c[1] += q[1] * w; c[2] += q[2] * w;
  }
  return c.map(v => v / ws);
}
const E = { W, H, FPS, CYCLE, DUR, K, val, bezSeg, prog, bez, ellipse, poly, rect, rrect, xform, flatten, plen, bbox, mat, mul, hex, g4col };
if (typeof module !== 'undefined') module.exports = E; else G.E = E;
})(this);
