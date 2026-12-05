// Strict dry-run of the .jsx against a mock of the After Effects object model: unknown match names, wrong parents,
// wrong value shapes, mismatched key arrays and missing files all throw.
const fs = require('fs'), path = require('path');
const jsxPath = process.argv[2], src = fs.readFileSync(jsxPath, 'utf8'); new Function(src);   // syntax check
const CHILD = {
  'layer': ['ADBE Transform Group', 'ADBE Effect Parade', 'ADBE Mask Parade', 'ADBE Root Vectors Group'],
  'ADBE Transform Group': ['ADBE Position', 'ADBE Scale', 'ADBE Opacity', 'ADBE Rotate Z', 'ADBE Anchor Point'],
  'ADBE Effect Parade': ['ADBE Ramp', 'ADBE Gaussian Blur 2', 'ADBE Fill', 'ADBE Glo2', 'ADBE Noise'],
  'ADBE Ramp': ['ADBE Ramp-0001', 'ADBE Ramp-0002', 'ADBE Ramp-0003', 'ADBE Ramp-0004'],
  'ADBE Gaussian Blur 2': ['ADBE Gaussian Blur 2-0001'], 'ADBE Fill': ['ADBE Fill-0002'], 'ADBE Glo2': ['ADBE Glo2-0003'], 'ADBE Noise': ['ADBE Noise-0001', 'ADBE Noise-0002'],
  'ADBE Mask Parade': ['ADBE Mask Atom'], 'ADBE Mask Atom': ['ADBE Mask Shape', 'ADBE Mask Feather'],
  'ADBE Root Vectors Group': ['ADBE Vector Group'], 'ADBE Vector Group': ['ADBE Vectors Group'],
  'ADBE Vectors Group': ['ADBE Vector Shape - Ellipse', 'ADBE Vector Shape - Group', 'ADBE Vector Graphic - Fill', 'ADBE Vector Graphic - Stroke'],
  'ADBE Vector Shape - Ellipse': ['ADBE Vector Ellipse Size'], 'ADBE Vector Shape - Group': ['ADBE Vector Shape'],
  'ADBE Vector Graphic - Fill': ['ADBE Vector Fill Color'], 'ADBE Vector Graphic - Stroke': ['ADBE Vector Stroke Color', 'ADBE Vector Stroke Width'] };
const ADDABLE = { 'ADBE Effect Parade': 1, 'ADBE Mask Parade': 1, 'ADBE Root Vectors Group': 1, 'ADBE Vectors Group': 1 };
const AUTO = { 'ADBE Vector Group': 1 };   // children that exist without addProperty
const DIM = { 'ADBE Position': [2, 3], 'ADBE Scale': [2, 3], 'ADBE Opacity': [1], 'ADBE Rotate Z': [1], 'ADBE Ramp-0001': [2], 'ADBE Ramp-0003': [2], 'ADBE Ramp-0002': [4], 'ADBE Ramp-0004': [4],
  'ADBE Gaussian Blur 2-0001': [1], 'ADBE Fill-0002': [4], 'ADBE Glo2-0003': [1], 'ADBE Noise-0001': [1], 'ADBE Noise-0002': [1], 'ADBE Mask Feather': [2], 'ADBE Vector Ellipse Size': [2],
  'ADBE Vector Fill Color': [3, 4], 'ADBE Vector Stroke Color': [3, 4], 'ADBE Vector Stroke Width': [1], 'ADBE Mask Shape': ['shape'], 'ADBE Vector Shape': ['shape'] };
const stats = { layers: [], keys: 0, sets: 0 };
function Shape() { this.vertices = []; this.closed = true; }
function check(name, v) {
  const d = DIM[name]; if (!d) throw Error('not a value property: ' + name);
  if (d[0] === 'shape') { if (!(v instanceof Shape) || !v.vertices.length || v.vertices.some(p => p.length !== 2 || p.some(x => !isFinite(x)))) throw Error('bad Shape for ' + name);
    if (v.inTangents && v.inTangents.length !== v.vertices.length) throw Error('tangent count'); return; }
  const n = Array.isArray(v) ? v.length : 1; if (!d.includes(n)) throw Error(name + ' expects ' + d + ' values, got ' + JSON.stringify(v));
  (Array.isArray(v) ? v : [v]).forEach(x => { if (typeof x !== 'number' || !isFinite(x)) throw Error('non-finite value in ' + name); });
  if (name === 'ADBE Opacity' && (v < 0 || v > 100)) throw Error('opacity out of range ' + v);
}
function Prop(name, parent) { this.matchName = name; this.kids = {}; this.valid = true; this.parent = parent; }
Prop.prototype.property = function (n) {
  if (!this.valid) throw Error('Object is invalid: ' + this.matchName);
  if (!(CHILD[this.matchName] || []).includes(n)) throw Error(`"${n}" is not a child of "${this.matchName}"`);
  if (ADDABLE[this.matchName] && !this.kids[n]) throw Error(`"${n}" was never added to "${this.matchName}"`);
  return this.kids[n] || (this.kids[n] = new Prop(n, this)); };
Prop.prototype.addProperty = function (n) {
  if (!ADDABLE[this.matchName]) throw Error('cannot addProperty on ' + this.matchName);
  if (!(CHILD[this.matchName] || []).includes(n)) throw Error(`cannot add "${n}" to "${this.matchName}"`);
  for (const k in this.kids) this.kids[k].valid = false;                 // AE invalidates sibling references on add
  const fresh = {}; for (const k in this.kids) { fresh[k] = Object.assign(Object.create(Prop.prototype), this.kids[k], { valid: true }); } this.kids = fresh;
  return (this.kids[n] = new Prop(n, this)); };
Prop.prototype.setValue = function (v) { if (!this.valid) throw Error('Object is invalid: ' + this.matchName); check(this.matchName, v); stats.sets++; };
Prop.prototype.setValuesAtTimes = function (t, v) { if (!this.valid) throw Error('Object is invalid: ' + this.matchName);
  if (t.length !== v.length) throw Error('times/values length mismatch on ' + this.matchName);
  for (let i = 0; i < t.length; i++) { if (i && t[i] <= t[i - 1]) throw Error('times not increasing'); check(this.matchName, v[i]); } stats.keys += t.length; };
function Layer(name, comp) { const l = new Prop('layer'); l.name = name; l.comp = comp; l.moveToEnd = function () {}; stats.layers.push(l); return l; }
function Comp(name, w, h, par, dur, fps) { if (!(w > 0 && h > 0 && dur > 0 && fps > 0)) throw Error('bad comp args'); const c = { name, width: w, height: h, duration: dur };
  c.layers = { addSolid: (col, n, sw, sh, p, d) => { if (col.length !== 3) throw Error('solid colour needs 3 values'); return Layer(n, c); }, addShape: () => Layer('shape', c),
    add: (item) => { if (!item) throw Error('layers.add(null)'); return Layer(item.name, c); } }; return c; }
const root = path.dirname(path.resolve(jsxPath));
function File(p) { this.fsName = p; this.exists = fs.existsSync(p); this.parent = { fsName: path.dirname(p) }; }
function ImportOptions(f) { if (!(f instanceof File)) throw Error('ImportOptions needs a File'); this.file = f; }
const imported = [];
const app = { beginUndoGroup() {}, endUndoGroup() {}, project: { items: { addComp: (...a) => Comp(...a) },
  importFile: (io) => { if (!io.file.exists) throw Error('missing ' + io.file.fsName);
    if (io.sequence) { const dir = path.dirname(io.file.fsName), n = fs.readdirSync(dir).filter(f => f.endsWith('.png')).length; imported.push(path.basename(dir) + ' x' + n); }
    else imported.push(path.basename(io.file.fsName)); return { name: path.basename(io.file.fsName), width: 1920, height: 1080, mainSource: {} }; }, save() {} } };
const BlendingMode = { ADD: 'ADD' }; let said = '';
const $ = { fileName: path.resolve(jsxPath) };
function FileCtor(p) { return p === $.fileName ? { parent: { fsName: root } } : new File(p); }
new Function('app', 'File', 'ImportOptions', 'Shape', 'BlendingMode', 'alert', '$', src)(app, function (p) { const o = FileCtor(p); return o; }, function (f) { return new ImportOptions(Object.assign(new File(f.fsName), f)); }, Shape, BlendingMode, m => said = m, $);
console.log('OK', stats.layers.length, 'layers:', stats.layers.map(l => l.name).join(' | ')); console.log('keys', stats.keys, 'static values', stats.sets, 'imports', imported.join(', ')); console.log('alert:', said.replace(/\n/g, ' / '));
