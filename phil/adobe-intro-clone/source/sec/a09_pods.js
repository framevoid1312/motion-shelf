// Four pods (rings filled with tiny shapes) spin as a cross, spread out, and two drift apart.
const { F, chevFill, diamond, chev, hg, traced } = require('../lib.js');
  const BOLT = traced('bolt');
module.exports = ({ L, K, poly, ellipse, rect, range }) => {
  const t0 = F(485.5), t1 = F(525.5);
  range(t0, t1, 'Pods');
  const C = [960, 540];
  // cluster rotation and radius (measured from circle detection)
  const rot = K([F(485.5), -195, 'l'], [F(486), -160, 'l'], [F(489), -112, 'l'], [F(492), -84, 'l'], [F(495), -69, 'l'], [F(498), -46, 'l'],
                [F(501), -22, [20, 70]], [F(510), -6, [30, 70]], [F(525.5), 0]);
  const rad = K([F(485.5), 380, 'l'], [F(492), 352, 'l'], [F(498), 360, 'l'], [F(501), 340, [20, 50]], [F(507), 555, [30, 60]], [F(513), 575, 'l'], [F(525.5), 560]);
  L({ id: 'cluster', kind: 'null', t0, t1, p: C, r: rot });
  const ringCols = [
    [[0, -340, '#7a40f0'], [340, 0, '#f8e070'], [240, 240, '#f8d060'], [0, 340, '#e070c0'], [-340, 0, '#6a40f0'], [-240, -240, '#5a30e0'], [240, -240, '#f0b0a0']],
    [[0, -340, '#3a30f0'], [340, 0, '#9a30d0'], [0, 340, '#b030c0'], [-340, 0, '#f06040'], [-240, -240, '#e04060'], [240, 240, '#7a30e0'], [-240, 240, '#e05090']],
  ];
  const blue = { ramp: { a: [-16, -16], b: [16, 16], stops: [[0, '#a8d8ff'], [0.5, '#3a60f0'], [1, '#2030c0']] } };
  const pinkC = '#f04a9a', lav = '#a890f0';
  const bolt = [[-40, -45], [10, -10], [-10, -5], [40, 45], [-10, 10], [10, 5]];
  const pod = (id, k, a0, out, life, mirror) => {
    const [fa, fb] = life, ta = Math.max(t0, F(fa)), tb = Math.min(t1, F(fb));
    L({ id: id + '_arm', kind: 'null', parent: 'cluster', t0: ta, t1: tb, p: [0, 0], r: a0 });
    L({ id: id, kind: 'null', parent: id + '_arm', t0: ta, t1: tb, p: out ? { k: rad.k.map(([t, v, e]) => [t, [v, 0], e]) } : [380, 0],
        r: K([F(485.5), -a0 + 195, 'l'], [F(525.5), -a0 - 10]), s: mirror ? [-100, 100] : [100, 100] });
    // echo ring trailing behind
    L({ id: id + '_echo', parent: id, t0: ta, t1: Math.min(tb, F(512)), p: [-30, 40], o: 45, shape: ellipse(0, 0, 680, 680), stroke: { w: 10 }, col: { g: ringCols[k % 2], k: 160 } });
    L({ id: id + '_ring', parent: id, t0: ta, t1: tb, p: [0, 0], shape: ellipse(0, 0, 680, 680), stroke: { w: 13 }, col: { g: ringCols[k % 2], k: 160 } });
    L({ id: id + '_content', kind: 'null', parent: id, t0: ta, t1: tb, p: [0, 0], s: [100, 100] });
    const item = (n, shape, col, p, r = 0, extra = {}) => L(Object.assign({ id: id + '_' + n, parent: id + '_content', t0: ta, t1: tb, p, r, shape, col }, extra));
    const SPH = (d) => ({ g: [[-0.25 * d, -0.3 * d, '#b0a8ff'], [0, 0, '#7a60f8'], [0.25 * d, 0.3 * d, '#4a28c8']], k: d * 0.3 });
    const zig = [[-110, -50], [-30, 60], [10, -40], [60, 55], [110, -55]];
    if (k % 2 === 0) {        // layout seen in the left pod
      item('sphere', ellipse(0, 0, 192, 192), SPH(192), [134, -134]);
      item('sq', rect(0, 0, 58, 58), blue, [-123, -165], 15);
      item('dot', ellipse(0, 0, 70, 70), null, [-58, -69], 0, { stroke: { w: 2.5 }, col: '#c0a0b0' });
      item('pink1', poly(chev(40, 38, 1)), pinkC, [-223, -31], -30);
      item('bolt', poly(BOLT), null, [-150, 70], 75, { stroke: { w: 4.5, join: 'miter' }, col: lav, s: [52, 52] });
      item('green', poly(chev(134, 125)), { g: [[-60, 0, '#5af040'], [40, -60, '#b0ffd0'], [40, 60, '#40d060']], k: 40 }, [19, 142], 90);
      item('bow', poly(hg(96, 80)), { g: [[-40, -40, '#a080f8'], [40, 40, '#6a40e8']], k: 30 }, [211, 27], 90);
      item('pink2', poly(chev(30, 28)), pinkC, [-110, 120], 60);
    } else {                  // layout seen in the right pod
      item('sphere', ellipse(0, 0, 134, 134), SPH(134), [-96, 123]);
      item('sq', rect(0, 0, 76, 76), blue, [88, -204], 45);
      item('bolt', poly(BOLT), null, [-20, -60], 90, { stroke: { w: 5, join: 'miter' }, col: '#f0e0c0', s: [42, 42] });
      item('pink1', poly(chev(58, 54, 1)), pinkC, [96, -31], 20);
      item('dot', ellipse(0, 0, 60, 60), null, [-230, -31], 0, { stroke: { w: 2.5 }, col: '#c0a0b0' });
      item('chev_out', poly(chev(154, 144)), null, [81, 142], 120, { stroke: { w: 2.4 }, col: '#8a70e0' });
      item('pink2', poly(chev(30, 28)), pinkC, [140, 190], -40);
      item('sq_out', rect(0, 0, 50, 50), null, [-50, 120], 20, { stroke: { w: 2.2 }, col: '#c07ab0' });
    }
  };
  pod('pod0', 1, 0, true, [485.5, 525.5], false);
  pod('pod1', 0, 90, true, [485.5, 509], false);
  pod('pod2', 0, 180, true, [485.5, 525.5], false);
  pod('pod3', 1, 270, true, [485.5, 506], false);
};
