// Strict-ish mock of the After Effects object model to dry-run the generated .jsx
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const errs = []; const fail = m => { if (errs.length < 30) errs.push(m); };
const KIT = { LINEAR: 6612, BEZIER: 6613, HOLD: 6614 };
class KeyframeEase { constructor(s, i) { if (typeof s !== 'number' || isNaN(s)) fail('ease speed ' + s); if (!(i >= 0.1 && i <= 100)) fail('influence ' + i); this.speed = s; this.influence = i; } }
class Shape { set vertices(v) { if (!Array.isArray(v) || v.some(p => p.length !== 2 || p.some(isNaN))) fail('bad vertices'); this._v = v; } get vertices() { return this._v; } }
const DIMS = { 'ADBE Anchor Point': 2, 'ADBE Position': 2, 'ADBE Position_0': 1, 'ADBE Position_1': 1, 'ADBE Scale': 2, 'ADBE Rotate Z': 1, 'ADBE Opacity': 1,
  'ADBE Vector Trim Start': 1, 'ADBE Vector Trim End': 1, 'ADBE Vector Stroke Width': 1, 'ADBE Vector Stroke Color': 3, 'ADBE Vector Fill Color': 3,
  'ADBE Vector Stroke Line Cap': 1, 'ADBE Vector Stroke Line Join': 1, 'ADBE Vector Fill Rule': 1, 'ADBE Mask Feather': 2, 'ADBE Vector Shape': 'shape', 'ADBE Mask Shape': 'shape' };
const GROUPS = { 'ADBE Root Vectors Group': ['ADBE Vector Group'], 'ADBE Vectors Group': ['ADBE Vector Shape - Group', 'ADBE Vector Graphic - Stroke', 'ADBE Vector Graphic - Fill', 'ADBE Vector Filter - Trim'],
  'ADBE Mask Parade': ['ADBE Mask Atom'], 'ADBE Effect Parade': ['ADBE Gaussian Blur 2'] };
const CHILD = { 'ADBE Vector Group': ['ADBE Vectors Group'], 'ADBE Vector Shape - Group': ['ADBE Vector Shape'], 'ADBE Vector Graphic - Stroke': ['ADBE Vector Stroke Color', 'ADBE Vector Stroke Width', 'ADBE Vector Stroke Line Cap', 'ADBE Vector Stroke Line Join'],
  'ADBE Vector Graphic - Fill': ['ADBE Vector Fill Color', 'ADBE Vector Fill Rule'], 'ADBE Vector Filter - Trim': ['ADBE Vector Trim Start', 'ADBE Vector Trim End'], 'ADBE Mask Atom': ['ADBE Mask Shape', 'ADBE Mask Feather'],
  'ADBE Transform Group': ['ADBE Anchor Point', 'ADBE Position', 'ADBE Position_0', 'ADBE Position_1', 'ADBE Scale', 'ADBE Rotate Z', 'ADBE Opacity'] };
let nkeys = 0;
class Prop {
  get propertyValueType() { return this.mn === 'ADBE Scale' ? 3 : (DIMS[this.mn] === 2 && this.mn !== 'ADBE Position' && this.mn !== 'ADBE Anchor Point' ? 2 : 1); }
  constructor(mn, layer) { this.mn = mn; this.layer = layer; this.keys = []; this.kids = {}; this.dimensionsSeparated = false; }
  property(n) {
    if (typeof n === 'number') { if (this.mn === 'ADBE Gaussian Blur 2') { return this.kids[n] || (this.kids[n] = new Prop('blur' + n, this.layer)); } fail('index prop on ' + this.mn); return new Prop('x', this.layer); }
    const ok = (CHILD[this.mn] || []).concat(this.mn === 'layer' ? ['ADBE Transform Group', 'ADBE Root Vectors Group', 'ADBE Mask Parade', 'ADBE Effect Parade'] : []);
    if (!ok.includes(n)) fail(`unknown property ${n} under ${this.mn}`);
    if (n.startsWith('ADBE Position_') && !this.kids['ADBE Position']?.dimensionsSeparated) fail('separated position used before dimensionsSeparated');
    return this.kids[n] || (this.kids[n] = new Prop(n, this.layer));
  }
  addProperty(n) { if (!(GROUPS[this.mn] || CHILD[this.mn] || []).includes(n) && !(GROUPS[this.mn] || []).includes(n)) fail(`cannot add ${n} to ${this.mn}`); const p = new Prop(n, this.layer); p.name = ''; return p; }
  check(v) { const d = DIMS[this.mn]; if (this.mn.startsWith('blur')) d === undefined; if (d === 'shape') { if (!(v instanceof Shape)) fail('shape value expected ' + this.mn); return; }
    if (d === 1 && typeof v !== 'number') fail(`${this.mn} expects number got ${JSON.stringify(v)}`); if (d > 1 && (!Array.isArray(v) || v.length < 2 || v.some(x => typeof x !== 'number' || isNaN(x)))) fail(`${this.mn} expects array got ${JSON.stringify(v)}`);
    if (this.mn === 'ADBE Position' && this.dimensionsSeparated) fail('set Position while separated'); }
  setValue(v) { this.check(v); this.value = v; }
  setValueAtTime(t, v) { this.check(v); if (isNaN(t)) fail('time NaN'); this.keys.push(t); this.keys.sort((a, b) => a - b); nkeys++; }
  get numKeys() { return this.keys.length; }
  setInterpolationTypeAtKey(i, a, b) { if (i < 1 || i > this.keys.length) fail('key index'); if (![6612, 6613, 6614].includes(a) || (b !== undefined && ![6612, 6613, 6614].includes(b))) fail('interp type'); }
  setTemporalEaseAtKey(i, a, b) { if (i < 1 || i > this.keys.length) fail('ease key index'); const d = this.mn === 'ADBE Scale' ? 3 : (DIMS[this.mn] === 2 && this.mn !== 'ADBE Position' && this.mn !== 'ADBE Anchor Point' ? 2 : 1); if (a.length !== d || b.length !== d) fail(`ease dims ${this.mn} ${a.length}/${d}`); }
}
class Layer extends Prop {
  constructor(comp, kind) { super('layer'); this.comp = comp; this.kind = kind; this._in = 0; this._out = comp.duration; this.startTime = 0; }
  set parent(p) { if (p && p.comp !== this.comp) fail('parent in other comp'); this._parent = p; } get parent() { return this._parent; }
  set inPoint(v) { if (v >= this._out) fail(`inPoint ${v} >= outPoint ${this._out} (${this.name})`); this._in = v; } get inPoint() { return this._in; }
  set outPoint(v) { if (v <= this._in) fail(`outPoint ${v} <= inPoint (${this.name})`); this._out = v; } get outPoint() { return this._out; }
  setTrackMatte(l, t) { const i = this.comp._layers.indexOf(l), j = this.comp._layers.indexOf(this); if (i < 0) fail('matte not in comp'); this.matte = l; }
}
class Comp { constructor(n, w, h, pa, d, f) { if (!(d > 0)) fail('comp duration ' + d); this.name = n; this.duration = d; this.width = w; this._layers = []; const self = this;
  this.layers = { addSolid: () => self._add(new Layer(self, 'solid')), addShape: () => self._add(new Layer(self, 'shape')), addNull: () => self._add(new Layer(self, 'null')), add: (it) => self._add(new Layer(self, 'av')) }; }
  _add(l) { this._layers.unshift(l); return l; } openInViewer() {} }
let ncomps = 0;
const app = { project: { items: { addFolder: () => ({}), addComp: (...a) => { ncomps++; return new Comp(...a); } }, importFile: () => ({ width: 1074 }), save: () => {} },
  beginUndoGroup() {}, endUndoGroup() {}, newProject() {} };
const File = function (p) { return { fsName: p, exists: true, parent: { fsName: "/x" } }; };
File.prototype = {}; const ImportOptions = function () {};
const g = { app, File, ImportOptions, Shape, KeyframeEase, KeyframeInterpolationType: KIT, TrackMatteType: { ALPHA: 1 }, PropertyValueType: { ThreeD: 3, TwoD: 2, OneD: 1 }, BlendingMode: { SCREEN: 1, ADD: 2 }, alert: m => console.log('ALERT', m), $: { fileName: '/x/a.jsx' } };
new Function(...Object.keys(g), src)(...Object.values(g));
console.log('comps', ncomps, 'keys set', nkeys); console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no errors');
