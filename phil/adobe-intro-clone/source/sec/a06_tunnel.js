// Ring tunnel: bevelled rings at different depths; the sphere recedes down the hole, then the camera pushes back in.
const { F } = require('../lib.js');
module.exports = ({ L, K, ellipse, rect, range }) => {
  const t0 = F(316.5), t1 = F(372.5);
  range(t0, t1, 'Ring tunnel');
  const fr = [318, 320, 323, 327, 331, 335, 339, 343, 347, 351, 355, 359, 363, 367, 371, 372.5];
  const r0 = [283, 312, 358, 371, 360, 334, 302, 252, 208, 159, 111, 84, 60, 116, 207, 250];
  const r1 = [384, 442, 534, 572, 576, 555, 522, 469, 425, 377, 324, 283, 296, 343, 464, 530];
  const r2 = [422, 536, 709, 800, 805, 789, 746, 660, 580, 518, 494, 491, 514, 579, 733, 820];
  const S = (r) => ({ k: fr.map((f, i) => [F(f), [r[i], r[i]], i === 0 ? [5, 50] : [33, 33]]) });
  const D = n => require('./data/tun_' + n + '.json');
  L({ id: 'background', t0, t1, p: [960, 540], shape: rect(0, 0, 1920, 1080), col: { g: [[-960, -540, '#8a80f6'], [-300, -540, '#6a40f2'], [960, -540, '#5a14f0'], [0, 0, '#5a10f0'], [-960, 540, '#4a18e8'], [960, 540, '#5810e8']], k: 500 } });
  L({ id: 'ring_outer', t0, t1, p: [960, 540], s: S(r2), o: K([F(318), 0, 'l'], [F(323), 100]), shape: ellipse(0, 0, 520, 520), col: { g: D('outer'), k: 14 } });
  L({ id: 'ring_pink', t0, t1, p: [960, 540], s: S(r2), shape: ellipse(0, 0, 200, 200), col: { g: D('pink'), k: 7 } });
  L({ id: 'ring_white', t0, t1, p: [960, 540], s: S(r1), shape: ellipse(0, 0, 200, 200), col: { g: D('white'), k: 7 } });
  L({ id: 'core_sphere', t0, t1, p: [960, 540], s: S(r0), r: K([F(316.5), 0, 'l'], [F(372.5), 40]), shape: ellipse(0, 0, 200, 200), col: { g: D('sphere'), k: 10 } });
  const { arrow } = require('../lib.js'), { poly } = require('../engine/engine.js');
  arrow(L, poly, 'doodle_bl', { t0: F(345), t1, p: K([F(345), [620, 1060], 'l'], [F(352), [540, 1000], 'l'], [F(360), [600, 945], 'l'], [F(372.5), [700, 880]]), r: K([F(345), -80, 'l'], [F(352), -30, 'l'], [F(360), 0, 'l'], [F(372.5), -60]), s: K([F(345), [0, 0], [10, 60]], [F(348), [180, 180]]) });
  arrow(L, poly, 'doodle_tr', { t0: F(349), t1, p: K([F(349), [1560, 40], 'l'], [F(360), [1485, 150], 'l'], [F(372.5), [1380, 220]]), r: K([F(349), 110, 'l'], [F(360), 135, 'l'], [F(372.5), 165]), s: K([F(349), [0, 0], [10, 60]], [F(352), [180, 180]]) });
};
