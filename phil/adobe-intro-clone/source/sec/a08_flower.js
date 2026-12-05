// A lone ring drifts with a violet glow, then fans out into an eight-ring flower that turns slowly.
const { F } = require('../lib.js');
module.exports = ({ L, K, ellipse, range }) => {
  const t0 = F(446.5), tb = F(463.5), t1 = F(485.5);
  range(t0, t1, 'Ring flower');
  const RING = { g: [[-260, 0, '#2a14ff'], [-184, -184, '#2a18f8'], [0, -260, '#3a20f0'], [184, -184, '#8a2a90'], [260, 0, '#ff86ac'], [184, 184, '#f070a0'], [0, 260, '#a02a6a'], [-184, 184, '#5a1ac0']], k: 70 };
  const pA = K([F(446.5), [620, 790], 'l'], [F(448), [652, 754], [20, 40]], [F(451), [818, 588], [30, 40]], [F(454), [820, 586], 'l'], [F(457), [857, 572], 'l'], [F(460.5), [860, 570], 'l'], [F(462.5), [880, 560], 'l'], [F(463.5), [1020, 530]]);
  // extruded glow: a tube from the ring towards the lower left, hollow where the ring is
  L({ id: 'lone_tube', t0, t1: F(461.5), p: pA, r: 145, o: K([F(446.5), 0], [F(449), 100, 'l'], [F(458), 90], [F(461.5), 0]), blur: 22,
      shape: { v: [[0, -257], [340, -257], [340, 257], [0, 257]], i: [[0, 0], [0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0], [0, 0]], closed: true },
      col: { g: [[0, -257, '#8a30ff'], [0, 257, '#d02a90'], [340, 0, '#3a0a90'], [0, 0, '#6a20e0'], [150, -257, '#6a20f0'], [150, 257, '#a02a90']], k: 150 }, fade: { a: [360, 0], b: [0, 0] } });
  L({ id: 'lone_hole', t0, t1: F(461.5), p: pA, shape: ellipse(0, 0, 500, 500), col: '#000000' });
  L({ id: 'lone_ring', t0, t1: tb, p: pA, r: K([F(446.5), -40, 'l'], [F(462.5), -20]), shape: ellipse(0, 0, 514, 514), stroke: { w: 9 }, col: RING });
  // the flower
  L({ id: 'flower', kind: 'null', t0: tb, t1, p: [962, 538], r: K([F(463.5), 0, 'l'], [F(485.5), 16]) });
  for (let i = 0; i < 8; i++) {
    const a1 = 25 + i * 45, fe = 465.5 + 0.6 * i;
    L({ id: 'orbit_' + i, kind: 'null', parent: 'flower', t0: tb, t1, p: [0, 0], r: K([F(463.5), 25, [10, 60]], [F(fe), a1]) });
    L({ id: 'petal_' + i, parent: 'orbit_' + i, t0: tb, t1, p: [262, 0], r: 0, shape: ellipse(0, 0, 514, 514), stroke: { w: 9 }, col: RING });
  }
  const { arrow } = require('../lib.js'), { poly } = require('../engine/engine.js');
  arrow(L, poly, 'doodle_top', { t0: F(447), t1: F(468), p: K([F(447), [330, 600], 'l'], [F(451), [560, 300], 'l'], [F(455), [615, 240], 'l'], [F(460), [680, 230], 'l'], [F(463), [920, 290], 'l'], [F(468), [1430, 330]]),
        r: K([F(447), -75, 'l'], [F(451), -40, 'l'], [F(455), -35, 'l'], [F(460), -15, 'l'], [F(468), 40]), s: [190, 190] });
  arrow(L, poly, 'doodle_bl', { t0: F(470), t1, p: K([F(470), [700, 1060], 'l'], [F(476), [520, 1010], 'l'], [F(485.5), [380, 760]]), r: K([F(470), -150, 'l'], [F(478), -120, 'l'], [F(485.5), -95]), s: [190, 190] });
};
