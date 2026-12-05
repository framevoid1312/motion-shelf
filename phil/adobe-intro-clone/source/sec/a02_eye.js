// The eye: zooms out from the whip, iris and pupil grow, then the eye blinks shut into the sphere.
const { F, almond } = require('../lib.js');
module.exports = ({ L, K, ellipse, range }) => {
  const t0 = F(50.5), t1 = F(83.5);
  range(t0, t1, 'Eye');
  L({ id: 'eye', kind: 'null', t0, t1, p: [960, 540],
      s: K([F(50.5), [120, 120], [5, 60]], [F(54), [115, 115], 'l'], [F(63), [115, 115], [30, 30]], [F(71), [108, 108], 'l'], [F(73), [104.5, 104.5], 'l'], [F(76), [100, 100], 'l'], [F(80), [84, 84], [10, 5]], [F(83.5), [64, 64]]),
      r: K([F(50.5), -14, [5, 60]], [F(53), -6, [30, 50]], [F(62), 0]) });
  // squash for the blink (almond layers only)
  L({ id: 'lids', kind: 'null', parent: 'eye', t0, t1, p: [0, 0],
      s: K([F(81), [100, 100], [40, 5]], [F(83), [100, 50], 'l'], [F(83.5), [100, 30]]) });
  const D = n => require('./data/eye_' + n + '.json');
  const lay = (id, shape, pts, extra = {}) => L(Object.assign({ id, parent: 'lids', t0, t1, mb: true, p: [0, 0], shape, col: { g: pts, pw: 2.5, k: 30, sm: 4 } }, extra));
  // outer thin ring
  L({ id: 'outer_ring', parent: 'eye', t0: F(56), t1, p: [0, 0], o: K([F(56), 0], [F(62), 100]),
      shape: ellipse(0, 0, 2200, 1500), stroke: { w: 3 },
      col: { g: [[-1100, -300, '#6a3ae0'], [-500, 750, '#b43aa0'], [1100, 300, '#9a2a90'], [400, -750, '#5a30d0']] } });
  lay('rim', almond(888, 516), D('rim'), {});
  lay('band', almond(847, 468, 'full', 480), D('band'), { s: K([F(50.5), [92, 92], 'l'], [F(54), [96, 96], 'l'], [F(60), [100, 100], 'l'], [F(73), [98, 98], 'l'], [F(76), [100, 100]]) });
  const PX = K([F(50.5), [82, 82], 'l'], [F(52), [85, 85], 'l'], [F(54), [90, 90], 'l'], [F(58), [105, 105], 'l'], [F(60), [106, 106], 'l'], [F(68), [107, 107], 'l'], [F(71), [110, 110], 'l'], [F(73), [107, 107], 'l'], [F(76), [100, 100]]);
  L({ id: 'inner', kind: 'null', parent: 'lids', t0, t1, p: [0, 0], s: PX });
  L({ id: 'inner_iris', kind: 'null', parent: 'eye', t0, t1, p: [0, 0], s: PX });
  L({ id: 'sclera', parent: 'inner', t0, t1, mb: true, p: [0, 0], shape: almond(707, 400, 'full', 395), col: { g: D('sclera'), pw: 2.5, k: 30, sm: 4 } });
  // iris + pupil
  L({ id: 'iris', parent: 'inner_iris', t0, t1, mb: true, p: [0, -4],
      s: K([F(50.5), [3, 3], 'l'], [F(54), [15, 15], 'l'], [F(58), [48, 48], 'l'], [F(64), [82, 82], 'l'], [F(70), [88, 88], 'l'], [F(76), [100, 100]]),
      shape: ellipse(0, 0, 528, 528),
      col: { g: require('./data/eye_iris.json'), pw: 2.5, k: 24, sm: 3 } });
  L({ id: 'pupil', parent: 'inner_iris', t0, t1, mb: true, p: [0, -4],
      s: K([F(50.5), [25, 25], 'l'], [F(62), [42, 42], 'l'], [F(71), [82, 82], 'l'], [F(76), [100, 100]]),
      shape: ellipse(0, 0, 152, 152),
      col: { g: require('./data/eye_pupil.json'), pw: 2.5, k: 9, sm: 1 } });
  const { arrow } = require('../lib.js');
  arrow(L, require('../engine/engine.js').poly, 'doodle_a', { t0, t1: F(53), p: [985, 470], r: 160, s: [80, 80] });
  arrow(L, require('../engine/engine.js').poly, 'doodle_b', { t0, t1: F(53), p: [935, 590], r: -70, s: [80, 80] });
};
