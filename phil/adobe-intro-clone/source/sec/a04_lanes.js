// Five lanes of shapes sliding on thin lines; the plane then rotates 90 degrees and zooms into the lane-3 sphere.
const { F, chevFill, hourglass, diamond, chev, hg } = require('../lib.js');
module.exports = ({ L, K, poly, ellipse, rect, range }) => {
  const t0 = F(177.5), t1 = F(247.5);
  range(t0, t1, 'Lanes -> big sphere');
  const AX = [970, 537];
  L({ id: 'plane', kind: 'null', t0, t1, a: AX,
      p: K([F(214), AX, [40, 40]], [F(228), [1000, 560], [40, 40]], [F(237), [965, 530], [30, 30]], [F(247.5), [965, 545]]),
      r: K([F(213), 0, [60, 0.1]], [F(218), 6, 'l'], [F(224), 60, [10, 50]], [F(230), 85, [20, 60]], [F(236), 90]),
      s: K([F(213), [100, 100], [60, 0.1]], [F(218), [140, 140], 'l'], [F(224), [340, 340], [10, 50]], [F(230), [375, 375], 'l'], [F(247.5), [370, 370]]) });
  const lanes = [51, 295, 537, 781, 1026];
  lanes.forEach((y, i) => L({ id: 'line_' + i, parent: 'plane', t0, t1, p: [0, 0],
      shape: poly([[-2400, y], [4400, y]], false), stroke: { w: K([F(213), 3, [40, 40]], [F(224), 1.1]) },
      col: { g: [[-2400, y, '#2a3a8a'], [-800, y, '#8a9ab0'], [100, y, '#2a3a90'], [600, y, '#9aa8b8'], [1200, y, '#24308a'], [1700, y, '#8a98b0'], [2600, y, '#2a3a90'], [4400, y, '#8090a8']], k: 260 } }));
  const keys = (pts, y) => K(...pts.map(([f, x], i) => [F(f), [x, y], 'l']));
  const obj = (id, pts, y, shape, col, extra = {}) => L(Object.assign({ id, parent: 'plane', t0: F(pts[0][0]), t1: F(pts[pts.length - 1][0]),
      p: keys(pts, y), shape, col }, extra));
  // lane 1
  obj('mag_chevron', [[179, -100], [184, 218], [190, 458], [196, 559], [202, 626], [208, 685], [212, 723], [247.5, 1010]], 51,
      poly(chev(175, 140, 1)),
      { g: require('./data/obj_mag_chev.json') });
  obj('blue_diamond_sq', [[177.5, 500], [184, 657], [190, 881], [193, 1150], [196, 1413], [202, 1598], [208, 1687], [212, 1741], [247.5, 1950]], 51,
      rect(0, 0, 126, 126), { g: require('./data/obj_lane_sq.json') },
      { r: K([F(190), 45, [30, 40]], [F(196), 4, 'l'], [F(247.5), 0]) });
  // lane 2
  obj('blue_hourglass', [[177.5, 1905], [184, 1745], [190, 1667], [196, 1596], [202, 1542], [208, 1493], [212, 1467], [247.5, 1300]], 295,
      poly(hg(193, 171)), { g: require('./data/obj_lane_hg.json') });
  // lane 3: the hero sphere arrives with an echo
  const sph = [[180, -150], [182, 250], [184, 542], [187, 730], [190, 821], [196, 899], [202, 933], [208, 959], [212, 970], [238, 970], [241, 985], [244, 1010], [247.5, 1035]];
  const sCol = { g: require('./data/obj_sphere_a04.json') };
  [4, 3, 2, 1].forEach(d => L({ id: 'sphere_echo' + d, parent: 'plane', t0: F(180), t1, o: [10, 22, 35, 55][4 - d] * 1.0,
      p: K(...sph.map(([f, x]) => [F(f + d * 1.2), [x, 537], 'l'])), shape: ellipse(0, 0, 160, 160), col: sCol }));
  obj('sphere', sph, 537, ellipse(0, 0, 160, 160), sCol);
  obj('sphere_b', [[203, -120], [208, 76], [212, 130], [247.5, 420]], 537, ellipse(0, 0, 160, 160),
      { g: require('./data/obj_sphere_b_a04.json') });
  // lane 4
  obj('yellow_chevron', [[177.5, 1620], [184, 1547], [190, 1486], [196, 1439], [202, 1387], [208, 1320], [212, 1255], [216, 1200], [224, 975], [230, 880], [236, 820], [247.5, 700]], 781,
      poly(chev(175, 168)), { g: require('./data/obj_yellow_chev.json') });
  obj('green_chevron', [[190, 2050], [196, 1892], [202, 1879], [208, 1881], [212, 1858], [247.5, 1700]], 781,
      poly(chev(175, 168)), { g: require('./data/obj_green_chev_lane.json') }, { r: 0 });
  // lane 5
  obj('pink_diamond', [[177.5, 616], [184, 974], [190, 1069], [196, 1143], [202, 1212], [208, 1283], [212, 1326], [247.5, 1600]], 1026,
      poly(diamond(175, 140)), { g: require('./data/obj_lane_dia.json') });
  obj('orange_chevron', [[186, -120], [190, 76], [196, 203], [202, 281], [208, 359], [212, 402], [247.5, 700]], 1026,
      poly(chev(175, 140, 1)), { g: require('./data/obj_orange_chev.json') },
      { r: K([F(186), -40, [10, 60]], [F(192), 0]) });
  obj('green_chevron_l', [[206, -140], [212, 20], [247.5, 300]], 1026, poly(chev(150, 140, 1)),
      { g: [[-70, 0, '#98f32e'], [70, 0, '#bdf8b0']], k: 40 });
};
