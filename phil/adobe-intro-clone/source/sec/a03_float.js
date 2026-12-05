// Floating shapes: the eye's pupil becomes a sphere with a motion trail; shapes drift past, morph and pop.
const { F, trackKeys, extend, chevFill, SPHERE, hourglass, diamond, chev, hg, traced } = require('../lib.js');
const T = require('./data/trk_a03.json');
module.exports = ({ L, K, poly, ellipse, rect, rrect, range }) => {
  const t0 = F(83.5), t1 = F(177.5);
  range(t0, t1, 'Floating shapes');
  // ---- sphere + trail --------------------------------------------------------
  const sph = trackKeys(T.sphere.filter(r => r[0] <= 143), 3, 2,
    [[146, 1100, 375], [150, 1111, 356], [153, 1113, 366], [156, 1115, 381], [159, 1128, 450], [162, 1146, 525], [165, 1180, 560],
     [168, 1215, 575], [170, 1240, 560], [172, 1315, 535], [174, 1375, 535], [176, 1550, 540], [177.5, 1700, 543]]);
  L({ id: 'sphere', t0, t1, p: sph, mb: true, shape: ellipse(0, 0, 196, 196), col: { g: require('./data/obj_sphere_a03.json') } });
  const trailLen = K([F(83.5), [40, 100], 'l'], [F(87), [120, 100], 'l'], [F(90), [170, 100], 'l'], [F(93), [230, 100], 'l'], [F(96), [330, 100], 'l'],
    [F(99), [430, 100], 'l'], [F(102), [560, 100], 'l'], [F(105), [640, 100], 'l'], [F(107), [600, 100], 'l'], [F(109), [400, 100], 'l'],
    [F(111), [230, 100], 'l'], [F(113), [0, 100], 'h'], [F(171), [0, 100], 'l'], [F(172), [150, 100], 'l'], [F(174), [300, 100], 'l'],
    [F(176), [520, 100], 'l'], [F(177.5), [640, 100]]);
  L({ id: 'sphere_trail', parent: 'sphere', t0, t1, p: [0, 0], s: trailLen, shape: rect(-50, 0, 100, 192),
      col: { g: [[0, -80, '#f0848a'], [0, -40, '#d23aa0'], [0, 10, '#6a18e0'], [0, 80, '#4a20d0'], [-50, 0, '#2a10a8'], [-100, 0, '#0a0030']], k: 22 }, fade: { a: [-100, 0], b: [-15, 0] } });
  // keep the sphere on top of its trail
  L({ id: 'sphere_top', parent: 'sphere', t0, t1, p: [0, 0], shape: ellipse(0, 0, 196, 196), col: { g: require('./data/obj_sphere_a03.json') } });

  // ---- streak lines (fast thin gradient lines) ----------------------------------
  const streaks = [[88, 265, 480, 300], [94, 320, 520, 280], [88, 705, 330, 150], [92, 875, 260, 170], [98, 690, 700, 210],
                   [104, 850, 300, 150], [108, 265, 600, 230], [170, 268, 720, 260], [170, 711, 320, 150], [173, 724, 420, 220]];
  streaks.forEach(([f, y, len, v], i) => {
    const x0 = 1920 + len / 2, dur = (1920 + len) / v;
    L({ id: 'streak_' + i, t0: F(f), t1: Math.min(t1, F(f + dur)), mb: false,
        p: K([F(f), [x0, y], 'l'], [F(f + dur), [x0 - (1920 + len), y]]),
        shape: rrect(0, 0, len, 10, 5),
        col: { g: [[-len / 2, 0, '#d81aa8'], [0, 0, '#7a6af8'], [len / 2, 0, '#ffb070']], k: len / 4 } });
  });

  // ---- morphing pink diamond -> square (with burst) ----------------------------------
  const sq = extend(trackKeys(T.sq_pink, 3, 2), 4, 4);
  L({ id: 'pink_square', t0: F(106), t1: F(147), p: sq, mb: true,
      r: K([F(106), 45, 'l'], [F(116), 45, [20, 40]], [F(125), 10.6, 'l'], [F(131), -2, [30, 70]], [F(137), -12.4, 'l'], [F(147), -12.4]),
      s: K([F(117), [100, 100], [30, 30]], [F(119), [112, 112], [30, 60]], [F(123), [100, 100]]),
      shape: rect(0, 0, 134, 134),
      col: { g: require('./data/obj_sq_pink.json') } });
  const burst = (id, parent, f0, r0, r1, n = 8, cols = ['#e0208c', '#7090f0']) => {
    for (let i = 0; i < n; i++) {
      const a = (i * 360 / n + 22) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      L({ id: id + '_' + i, parent, t0: F(f0), t1: F(f0 + 7), p: [0, 0], r: 0,
          shape: poly([[c * r0, s * r0], [c * r1, s * r1]], false), stroke: { w: 4 }, col: cols[i % cols.length],
          trim: { s: K([F(f0), 0, 'l'], [F(f0 + 2), 20, [10, 60]], [F(f0 + 7), 100]), e: K([F(f0), 0, [10, 70]], [F(f0 + 3), 75, 'l'], [F(f0 + 7), 100]) } });
    }
  };
  L({ id: 'burst_sq_c', kind: 'null', t0: F(117), t1: F(125), p: sq });
  burst('burst_sq', 'burst_sq_c', 117.5, 90, 190);

  // ---- small chevrons / squares drifting left ----------------------------------------
  const drift = (id, f0, f1, x0, x1, y, shape, g, extra = {}) => L(Object.assign({ id, t0: F(f0), t1: F(f1), mb: true,
      p: K([F(f0), [x0, y], 'l'], [F(f1), [x1, y]]), shape: poly(shape), col: { g, k: 40 } }, extra));
  drift('chev_pink_s', 106, 127, 1950, -60, 725, chev(91, 86),
        require('./data/obj_chev_pink_s.json'),
        { p: K([F(106), [1950, 725], 'l'], [F(109), [1415, 725], [5, 60]], [F(115), [540, 725], [40, 40]], [F(121), [215, 725], 'l'], [F(127), [-60, 725]]) });
  drift('blue_sq_s', 105, 120, 1700, 60, 935, traced('blue_sq_s'),
        require('./data/obj_blue_sq_s.json'),
        { p: K([F(105), [1700, 935], 'l'], [F(109), [1330, 935], 'l'], [F(113), [930, 935], 'l'], [F(120), [-80, 935]]), r: 0 });
  // green chevron (becomes the W-chevron)
  L({ id: 'green_chev', t0: F(110), t1: F(130), mb: true, p: extend(trackKeys(T.green_chev.filter(r => r[0] <= 129), 3, 2), 4, 1),
      shape: poly(chev(181, 168)),
      col: { g: require('./data/obj_green_chev.json') } });
  const V = traced('green_w');
  L({ id: 'green_w', t0: F(129), t1: F(150), mb: true,
      p: K([F(129), [1020, 820], [20, 60]], [F(134), [858, 966], 'l'], [F(140), [640, 1000], 'l'], [F(150), [140, 1010]]),
      r: K([F(129), -30, [20, 60]], [F(134), 0]), s: K([F(129), [60, 60], [10, 60]], [F(133), [100, 100]]),
      shape: poly(V), col: { g: require('./data/obj_green_w.json') } });
  [1, 2].forEach(j => L({ id: 'green_w_outline' + j, parent: 'green_w', t0: F(131), t1: F(150), p: [-16 * j, -10 * j], o: K([F(131), 0], [F(135), 80 - j * 20]),
      shape: poly(V), stroke: { w: 3, join: 'miter' }, col: j === 1 ? '#9ae890' : '#4a9a40' }));
  // big pink-cyan chevron along the bottom
  L({ id: 'chev_big', t0: F(100.5), t1: F(106), mb: true, p: K([F(100.5), [2050, 956], 'l'], [F(106), [-150, 956]]),
      shape: poly(chev(227, 213)), col: { g: require('./data/obj_chev_big.json') } });
  // ---- far layer: hourglass -> bow, blue diamond -> rotating square ---------------------------
  const hgK = extend(trackKeys(T.hourglass.filter(r => r[0] <= 146), 3, 2), 3, 0);
  L({ id: 'blue_hourglass', t0: F(124), t1: F(147.5), p: hgK, mb: true, shape: poly(hg(198, 169)),
      col: { g: require('./data/obj_blue_hg.json') } });
  const bowK = K([F(147.5), [1080, 150], 'l'], [F(149), [1024, 81], 'l'], [F(152), [928, 43], 'l'], [F(155), [792, 37], 'l'],
    [F(158), [698, 37], 'l'], [F(161), [602, 37], 'l'], [F(164), [506, 37], 'l'], [F(167), [350, 37], 'l'], [F(170), [155, 37], 'l'], [F(173), [-35, 37]]);
  L({ id: 'blue_bow', t0: F(147.5), t1: F(174), p: bowK, mb: true, r: K([F(147.5), -40, [10, 60]], [F(153), 0]),
      s: K([F(147.5), [70, 70], [10, 60]], [F(150), [115, 115], [40, 60]], [F(153), [100, 100]]),
      shape: poly(traced('bow')),
      col: { g: require('./data/obj_bow.json') } });
  L({ id: 'burst_bow_c', kind: 'null', t0: F(147), t1: F(156), p: bowK });
  burst('burst_bow', 'burst_bow_c', 147.5, 100, 230, 8, ['#e0208c', '#80a8f0']);
  L({ id: 'chev_blue_s', t0: F(134), t1: F(173), mb: true, p: extend(trackKeys(T.chev_blue_s, 3, 2), 3, 2), shape: poly(chev(89, 89)),
      col: { g: require('./data/obj_chev_blue_s.json') } });
  const diaK = extend(trackKeys(T.dia_blue.filter(r => r[0] <= 164), 3, 2), 3, 0);
  L({ id: 'blue_diamond', t0: F(142), t1: F(165.5), p: diaK, mb: true, shape: poly(diamond(190, 190)),
      col: { g: require('./data/obj_dia_blue.json') } });
  const bsqK = K([F(165.5), [1240, 700], [10, 60]], [F(168), [1044, 976], 'l'], [F(172), [870, 1010], 'l'], [F(177.5), [640, 1030]]);
  L({ id: 'blue_square', t0: F(165.5), t1, p: bsqK, mb: true, r: K([F(165.5), 45, [10, 70]], [F(169), -4.4, 'l'], [F(177.5), -2]),
      shape: rect(0, 0, 134, 134), col: { g: require('./data/obj_blue_sq.json') } });
  L({ id: 'burst_bsq_c', kind: 'null', t0: F(165), t1: t1, p: bsqK });
  burst('burst_bsq', 'burst_bsq_c', 166, 80, 170, 8, ['#d02090', '#6a80e0']);
  // small pink chevron at the end
  drift('chev_pink_end', 172, 177.5, 1250, 1080, 990, chev(70, 66), require('./data/obj_chev_pink_s.json').map(([x, y, c]) => [x * 0.77, y * 0.77, c]));
};
