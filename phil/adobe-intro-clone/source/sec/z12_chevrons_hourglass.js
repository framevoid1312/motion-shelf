// Chevrons slide in, merge into a diamond, star-burst, hourglass grows in stacked layers, whip into the eye.
// Times run past the 545-frame loop on purpose; the cycle wraps them to the start of the film.
const { F, hourglass, chevron, diamond } = require('../lib.js');
module.exports = ({ L, K, poly, range }) => {
  range(F(525), F(595.5), 'Chevrons merge -> hourglass');
  const T0 = F(525), TM = F(550.5);
  // ---- chevron pair -------------------------------------------------------
  L({ id: 'pair', kind: 'null', t0: T0, t1: TM, p: [966, 540],
      s: K([F(540), [100, 100], [70, 5]], [F(550), [67, 67]]) });
  const half = K([F(525), 766, [5, 78]], [F(540), 446, [62, 4]], [F(549.5), 92]);
  const top = d => d > 0 ? [[-62, 0], [-302, -277], [65, -277], [303, 0]] : [[-303, 0], [-65, -277], [302, -277], [62, 0]];
  const bot = d => top(d).map(([x, y]) => [x, -y]);
  const mk = (id, dir, gt, gb) => {
    for (const [half_, pts, g4] of [['top', top(dir), gt], ['bot', bot(dir), gb]])
      L({ id: id + '_' + half_, parent: 'pair', t0: T0, t1: TM, mb: true,
          p: { k: half.k.map(([t, v, e]) => [t, [dir * -v, 0], e]) },
          shape: poly(pts, false), stroke: { w: 8, join: 'miter', cap: 'square' }, col: { g4 } });
  };
  mk('chevron_L', 1, require('./data/obj_chevL_outline.json'), require('./data/obj_chevL_outline.json'));
  mk('chevron_R', -1, require('./data/obj_chevR_outline.json'), require('./data/obj_chevR_outline.json'));
  // overlap diamond: width = overlap of the two tips
  L({ id: 'merge_diamond', parent: 'pair', t0: F(546.5), t1: TM, mb: true, p: [0, 0],
      s: K([F(546.5), [0, 0], 'l'], [F(547), [62, 62], 'l'], [F(548), [175, 175], 'l'], [F(549.5), [300, 300]]),
      shape: poly(diamond(100, 116)), col: { g4: [[0, -58, '#6a02cc'], [-50, 0, '#2300f4'], [50, 0, '#4a08f0'], [0, 58, '#1c02f4']] } });

  // ---- star burst rays -------------------------------------------------------
  const rays = [[-1, 0, '#f9df94'], [1, 0, '#8a72c8'], [0, -1, '#f4cad8'], [0, 1, '#6a49b1']];
  rays.forEach(([dx, dy, c], i) => L({ id: 'ray_axis_' + i, t0: F(550.5), t1: F(556), p: [960, 537],
      shape: poly([[0, 0], [dx * 375, dy * 375]], false), stroke: { w: 6, cap: 'butt' }, col: c,
      trim: { s: K([F(550.5), 0, 'l'], [F(552), 25, 'l'], [F(553.5), 51, 'l'], [F(555.5), 100]),
              e: K([F(550.5), 0, 'l'], [F(551), 25, 'l'], [F(552), 84, 'l'], [F(553.5), 97, 'l'], [F(555.5), 100]) } }));
  const diag = [[-1, -1, '#feffe1'], [1, -1, '#6a2050'], [-1, 1, '#f6f4b9'], [1, 1, '#56489d']];
  diag.forEach(([dx, dy, c], i) => L({ id: 'ray_diag_' + i, t0: F(552.5), t1: F(557), p: [960, 537],
      shape: poly([[0, 0], [dx * 265, dy * 265]], false), stroke: { w: 6 }, col: c,
      trim: { s: K([F(552.5), 55, 'l'], [F(553.5), 62, 'l'], [F(555), 76, 'l'], [F(556), 95, 'l'], [F(557), 100]),
              e: K([F(552.5), 55, 'l'], [F(553.5), 85, 'l'], [F(555), 100]) } }));

  // ---- hourglass stack ---------------------------------------------------------
  const TH = F(551), TE = F(595.5);
  L({ id: 'hourglass', kind: 'null', t0: TH, t1: TE, p: K([F(588), [960, 537], [40, 30]], [F(594.5), [1010, 560]]),
      s: K([F(551), [49, 49], 'l'], [F(552), [79, 79], [10, 60]], [F(556), [98.5, 98.5], 'l'], [F(562), [104.5, 104.5], 'l'],
           [F(588), [125.8, 125.8], [70, 5]], [F(591), [118, 170], [30, 10]], [F(594.5), [190, 420]], [F(595.5), [240, 520]]),
      r: K([F(588), 0, [70, 5]], [F(594.5), -22], [F(595.5), -26]) });
  const layer = (id, sc, data) => L({ id, parent: 'hourglass', t0: TH, t1: TE, mb: true, p: [0, 0], s: sc, shape: poly(hourglass()),
      col: { g: require('./data/hg_' + data + '.json'), pw: 2.5, k: 14, sm: 2 } });
  const st = [[563, 100], [570, 132.5], [579.5, 176.5], [586, 207]];
  const pop = n => K(...st.slice(0, n + 1).map(([f, v], i) => [F(f), [v, v], [4, 75]]));
  layer('frame3', pop(3), 'f3');
  layer('frame2', pop(2), 'f2');
  layer('frame1', pop(1), 'f1');
  layer('core', [100, 100], 'core');
  const { arrow } = require('../lib.js');
  arrow(L, poly, 'doodle_tr', { parent: 'hourglass', t0: F(569), t1: TE, p: K([F(569), [215, -205], 'l'], [F(594.5), [195, -190]]), r: K([F(569), 150, 'l'], [F(594.5), 125]), s: K([F(569), [0, 0], [10, 60]], [F(572), [130, 130]]) });
  arrow(L, poly, 'doodle_bl', { parent: 'hourglass', t0: F(569), t1: TE, p: K([F(569), [-230, 175], 'l'], [F(594.5), [-195, 155]]), r: K([F(569), -60, 'l'], [F(580), 0, 'l'], [F(594.5), -10]), s: K([F(569), [0, 0], [10, 60]], [F(572), [130, 130]]) });
};
