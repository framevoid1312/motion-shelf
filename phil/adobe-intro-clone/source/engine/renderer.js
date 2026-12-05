// Browser preview renderer. drawFrame(t) is a pure function of time.
(function () {
const { W, H, FPS, CYCLE, val, mat, flatten, plen, bbox, g4col, hex } = E;
const S = window.SCENE, byName = {};
for (const L of S.layers) byName[L.id] = L;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const ctx = cv.getContext('2d');
const sub = document.createElement('canvas'); sub.width = W; sub.height = H; const sctx = sub.getContext('2d');
const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d');

function p2d(paths) {
  const P = new Path2D();
  for (const p of paths) {
    const N = p.v.length; P.moveTo(p.v[0][0], p.v[0][1]);
    const segs = p.closed ? N : N - 1;
    for (let a = 0; a < segs; a++) {
      const b = (a + 1) % N, A = p.v[a], B = p.v[b];
      P.bezierCurveTo(A[0] + p.o[a][0], A[1] + p.o[a][1], B[0] + p.i[b][0], B[1] + p.i[b][1], B[0], B[1]);
    }
    if (p.closed) P.closePath();
  }
  return P;
}
for (const L of S.layers) {
  if (!L.shapes) continue;
  L._p = p2d(L.shapes);
  L._len = L.shapes.map(plen);
  L._paths = L.shapes.map(s => p2d([s]));
  const c = L.col;
  if (c && c.g4) c.g = c.g4;
  if (c && c.g) {
    const b = c.box || bbox(L.shapes, (L.stroke ? val(L.stroke.w, L.t0) : 0) + 4);
    const bw = b[2] - b[0], bh = b[3] - b[1], sc = 200 / Math.max(bw, bh), n = Math.max(2, Math.round(bw * sc)), m = Math.max(2, Math.round(bh * sc));
    const g = document.createElement('canvas'); g.width = n; g.height = m; const gx = g.getContext('2d'), id = gx.createImageData(n, m);
    const F = c.g.length >= 12 && c.fit !== false ? surface(c.g, b, c.grid) : null;
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
      const px = b[0] + (x + .5) / sc, py = b[1] + (y + .5) / sc;
      const q = F ? F(px, py) : g4col(c.g, px, py, c.pw || 2.5, c.k), k = (y * n + x) * 4;
      id.data[k] = q[0]; id.data[k + 1] = q[1]; id.data[k + 2] = q[2]; id.data[k + 3] = 255;
    }
    gx.putImageData(id, 0, 0);
    if (c.sm) { const g2 = document.createElement('canvas'); g2.width = n; g2.height = m; const x2 = g2.getContext('2d');
      x2.filter = `blur(${c.sm * sc}px)`; x2.drawImage(g, -n, -m, 3 * n, 3 * m); x2.drawImage(g, 0, 0); L._g4 = [g2, b]; }
    else L._g4 = [g, b];
  } else if (c && c.ramp) {
    const b = bbox(L.shapes, (L.stroke ? val(L.stroke.w, L.t0) : 0) + 4);
    const bw = b[2] - b[0], bh = b[3] - b[1], sc = 400 / Math.max(bw, bh), n = Math.max(2, Math.round(bw * sc)), m = Math.max(2, Math.round(bh * sc));
    const g = document.createElement('canvas'); g.width = n; g.height = m; const gx = g.getContext('2d');
    gx.setTransform(sc, 0, 0, sc, -b[0] * sc, -b[1] * sc); gx.fillStyle = paintSrc(c, gx, L); gx.fillRect(b[0], b[1], bw, bh);
    L._g4 = [g, b];
  }
}
window.exportTextures = function () {
  const o = {};
  for (const L of S.layers) if (L._g4) { const [g, b] = L._g4; o[L.id] = { png: g.toDataURL('image/png'), box: b, w: g.width, h: g.height }; }
  return o;
};
// smooth colour surface: least-squares fit of a grid of Gaussian bumps to the sampled colours (ridge-regularised)
function surface(pts, b, grid) {
  const M = pts.length, W = b[2] - b[0], H = b[3] - b[1];
  const N = grid || Math.max(3, Math.min(14, Math.round(Math.sqrt(M) / 1.4)));
  const nx = W >= H ? N : Math.max(2, Math.round(N * W / H)), ny = W >= H ? Math.max(2, Math.round(N * H / W)) : N;
  const cx = [], cy = []; for (let i = 0; i < nx; i++) cx.push(b[0] + W * (nx === 1 ? .5 : i / (nx - 1))); for (let j = 0; j < ny; j++) cy.push(b[1] + H * (ny === 1 ? .5 : j / (ny - 1)));
  const sx = W / Math.max(1, nx - 1) * 0.85, sy = H / Math.max(1, ny - 1) * 0.85, K = nx * ny;
  const phi = (x, y) => { const r = new Float64Array(K); let k = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) r[k++] = Math.exp(-((x - cx[i]) ** 2) / (2 * sx * sx) - ((y - cy[j]) ** 2) / (2 * sy * sy)); return r; };
  const C = pts.map(p => p._c || (p._c = hex(p[2]))), mean = [0, 1, 2].map(ch => C.reduce((a, c) => a + c[ch], 0) / M);
  const A = new Float64Array(K * K), Bv = [new Float64Array(K), new Float64Array(K), new Float64Array(K)];
  pts.forEach((p, n) => { const f = phi(p[0], p[1]);
    for (let a = 0; a < K; a++) { if (!f[a]) continue; for (let c2 = 0; c2 < K; c2++) A[a * K + c2] += f[a] * f[c2]; for (let ch = 0; ch < 3; ch++) Bv[ch][a] += f[a] * (C[n][ch] - mean[ch]); } });
  let tr = 0; for (let a = 0; a < K; a++) tr += A[a * K + a]; const lam = 0.004 * tr / K;
  for (let a = 0; a < K; a++) A[a * K + a] += lam;
  // solve A w = B for 3 right-hand sides (Gaussian elimination)
  const Wt = [0, 1, 2].map(ch => { const Mx = Float64Array.from(A), v = Float64Array.from(Bv[ch]);
    for (let i = 0; i < K; i++) { let pv = i; for (let r = i + 1; r < K; r++) if (Math.abs(Mx[r * K + i]) > Math.abs(Mx[pv * K + i])) pv = r;
      if (pv !== i) { for (let c2 = 0; c2 < K; c2++) { const t = Mx[i * K + c2]; Mx[i * K + c2] = Mx[pv * K + c2]; Mx[pv * K + c2] = t; } const t = v[i]; v[i] = v[pv]; v[pv] = t; }
      for (let r = i + 1; r < K; r++) { const f = Mx[r * K + i] / Mx[i * K + i]; if (!f) continue; for (let c2 = i; c2 < K; c2++) Mx[r * K + c2] -= f * Mx[i * K + c2]; v[r] -= f * v[i]; } }
    const w = new Float64Array(K); for (let i = K - 1; i >= 0; i--) { let acc = v[i]; for (let c2 = i + 1; c2 < K; c2++) acc -= Mx[i * K + c2] * w[c2]; w[i] = acc / Mx[i * K + i]; } return w; });
  return (x, y) => { const f = phi(x, y); return [0, 1, 2].map(ch => { let acc = mean[ch]; const w = Wt[ch]; for (let a = 0; a < K; a++) acc += w[a] * f[a]; return Math.max(0, Math.min(255, acc)); }); };
}
function paintSrc(c, x, L) {          // set fillStyle for the colour source in local coords
  if (typeof c === 'string') return c;
  if (c.ramp) {
    const r = c.ramp;
    const g = r.radial ? x.createRadialGradient(r.a[0], r.a[1], 0, r.a[0], r.a[1], Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]))
                       : x.createLinearGradient(r.a[0], r.a[1], r.b[0], r.b[1]);
    if (r.stops) r.stops.forEach(([o, c]) => g.addColorStop(o, c)); else { g.addColorStop(0, r.c0); g.addColorStop(1, r.c1); } return g;
  }
  return null;
}
const MODES = { normal: 'source-over', screen: 'screen', add: 'lighter' };
function active(L, t) {
  for (const tc of [t, t + CYCLE, t - CYCLE]) if (tc >= L.t0 && tc < L.t1) return tc;
  return null;
}
function drawLayer(x, L, tc) {
  const m = mat(L, tc, byName), o = val(L.o, tc); const op = (o == null ? 100 : o) / 100;
  if (op <= 0) return;
  const st = L.stroke, c = L.col, blur = val(L.blur, tc) || 0;
  const simple = typeof c === 'string' && !blur && !L.fade;
  const g = simple ? x : octx;
  if (!simple) { octx.setTransform(1, 0, 0, 1, 0, 0); octx.globalCompositeOperation = 'source-over'; octx.clearRect(0, 0, W, H); }
  g.save(); g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
  if (simple) { g.globalAlpha = op; g.globalCompositeOperation = MODES[L.mode || 'normal']; }
  const col = simple ? c : '#ffffff';
  if (st) {
    g.lineWidth = val(st.w, tc); g.lineCap = st.cap || 'butt'; g.lineJoin = st.join || 'miter'; g.strokeStyle = col;
    if (L.trim) {
      const s = val(L.trim.s, tc) || 0, e = val(L.trim.e, tc), off = (val(L.trim.o, tc) || 0) / 360;
      L._paths.forEach((P, j) => {
        const len = L._len[j]; let a = s / 100 + off, b = (e == null ? 100 : e) / 100 + off;
        if (b - a <= 0.0005) return;
        a = ((a % 1) + 1) % 1; const span = Math.min(1, b - (s / 100 + off));
        g.setLineDash([span * len, len * 2 + 10]); g.lineDashOffset = -a * len; g.stroke(P);
        if (a + span > 1) { g.lineDashOffset = -(a - 1) * len; g.stroke(P); }
      });
      g.setLineDash([]);
    } else g.stroke(L._p);
  } else { g.fillStyle = col; g.fill(L._p, L.rule === 'eo' ? 'evenodd' : 'nonzero'); }
  if (!simple) {
    if (L.fade) {
      const f = L.fade, gr = g.createLinearGradient(f.a[0], f.a[1], f.b[0], f.b[1]);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-in'; g.fillStyle = gr; g.fillRect(-1e5, -1e5, 2e5, 2e5);
    }
    g.globalCompositeOperation = 'source-in';
    if (L._g4) { const [img, b] = L._g4; g.imageSmoothingQuality = 'high'; g.drawImage(img, b[0], b[1], b[2] - b[0], b[3] - b[1]); }
    else { g.fillStyle = paintSrc(c, g, L); g.fillRect(-1e5, -1e5, 2e5, 2e5); }
  }
  g.restore();
  if (!simple) {
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = op; x.globalCompositeOperation = MODES[L.mode || 'normal'];
    if (blur) x.filter = `blur(${blur * 0.5}px)`;
    x.drawImage(off, 0, 0); x.restore();
  }
}
function renderAt(x, t, tmb) {
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
  x.fillStyle = S.bg || '#000000'; x.fillRect(0, 0, W, H);
  for (const L of S.layers) {
    if (!L.shapes) continue;
    const tt = L.mb ? tmb : t, tc = active(L, tt);
    if (tc == null) continue;
    drawLayer(x, L, tc);
  }
}
window.drawFrame = function (t, samples) {
  samples = samples || S.mbSamples || 8;
  const shutter = 0.5 / FPS;                    // 180 degrees, phase -90 (centred)
  if (samples <= 1) { renderAt(ctx, t, t); return; }
  for (let k = 0; k < samples; k++) {
    const ts = t - shutter / 2 + shutter * (k + 0.5) / samples;
    renderAt(sctx, t, ts);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1 / (k + 1); ctx.drawImage(sub, 0, 0);
  }
  ctx.globalAlpha = 1;
};
window.drawFrame(+(new URLSearchParams(location.search).get('t') || 0));
})();
