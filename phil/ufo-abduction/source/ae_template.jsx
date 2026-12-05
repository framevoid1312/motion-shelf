// UFO abduction, 16:9 - After Effects builder.  File > Scripts > Run Script File...
// Keep this file next to the saucer/, ground/, stars/ folders, fig_a.png, reference.mp4 and ufo_169.mp4.
// Builds "UFO 16x9" (named layers, keys baked on every frame) and a REFERENCE | BUILD compare comp, then saves UFO_16x9.aep here.
(function () {
var D = __DATA__;
var root = File($.fileName).parent.fsName;
var missing = [];
var times = [];
for (var ti = 0; ti < D.n; ti++) times.push(ti / D.fps);
function keyed(prop, vals) {
    var same = true;
    for (var i = 1; i < vals.length; i++) { if (String(vals[i]) !== String(vals[0])) { same = false; break; } }
    if (same) prop.setValue(vals[0]); else prop.setValuesAtTimes(times, vals);
}
function tr(layer, name) { return layer.property('ADBE Transform Group').property(name); }
function addFx(layer, match) {
    try { return layer.property('ADBE Effect Parade').addProperty(match); } catch (e) { missing.push('effect ' + match); return null; }
}
function imp(path, seq) {
    var f = new File(root + '/' + path);
    if (!f.exists) { missing.push(path); return null; }
    var io = new ImportOptions(f);
    if (seq) { io.sequence = true; io.forceAlphabetical = false; }
    var it = app.project.importFile(io);
    if (seq) { try { it.mainSource.conformFrameRate = D.fps; } catch (e) {} }
    return it;
}
// ellipse shape layer; returns the layer and its Size property (fetched after all adds, so the reference stays valid)
function ellipseLayer(comp, name, col, strokeW) {
    var l = comp.layers.addShape(); l.name = name;
    var g = l.property('ADBE Root Vectors Group').addProperty('ADBE Vector Group').property('ADBE Vectors Group');
    g.addProperty('ADBE Vector Shape - Ellipse');
    if (strokeW) {
        g.addProperty('ADBE Vector Graphic - Stroke');
        g.property('ADBE Vector Graphic - Stroke').property('ADBE Vector Stroke Color').setValue(col);
        g.property('ADBE Vector Graphic - Stroke').property('ADBE Vector Stroke Width').setValue(strokeW);
    } else {
        g.addProperty('ADBE Vector Graphic - Fill');
        g.property('ADBE Vector Graphic - Fill').property('ADBE Vector Fill Color').setValue(col);
    }
    return { layer: l, size: g.property('ADBE Vector Shape - Ellipse').property('ADBE Vector Ellipse Size') };
}
function blur(layer, amount) {
    var b = addFx(layer, 'ADBE Gaussian Blur 2');
    if (b) { if (amount instanceof Array) keyed(b.property('ADBE Gaussian Blur 2-0001'), amount); else b.property('ADBE Gaussian Blur 2-0001').setValue(amount); }
}
function glowEllipse(comp, name, col, G, blurPx) {
    var e = ellipseLayer(comp, name, col, 0);
    keyed(e.size, G.size); keyed(tr(e.layer, 'ADBE Position'), G.pos); keyed(tr(e.layer, 'ADBE Opacity'), G.op);
    if (G.rot) keyed(tr(e.layer, 'ADBE Rotate Z'), G.rot);
    e.layer.blendingMode = BlendingMode.ADD; blur(e.layer, blurPx);
    return e.layer;
}

app.beginUndoGroup('Build UFO 16x9');
var comp = app.project.items.addComp('UFO 16x9', D.w, D.h, 1, D.dur, D.fps);
comp.bgColor = [0, 0, 0];

// 1. Sky: solid + Gradient Ramp
var sky = comp.layers.addSolid([0.02, 0.03, 0.12], 'Sky', D.w, D.h, 1, D.dur);
var ramp = addFx(sky, 'ADBE Ramp');
if (ramp) {
    ramp.property('ADBE Ramp-0001').setValue([D.w / 2, 0]); ramp.property('ADBE Ramp-0002').setValue([0.016, 0.02, 0.059, 1]);
    ramp.property('ADBE Ramp-0003').setValue([D.w / 2, D.h]); ramp.property('ADBE Ramp-0004').setValue([0.059, 0.086, 0.314, 1]);
}
// 2. Stars (rendered pass)
var it = imp('stars/stars_0000.png', true);
if (it) { var stars = comp.layers.add(it); stars.name = 'Stars (pass)'; }
// 3. Ground: hill, rim light, fence, creature (rendered pass, starts at the cut to the beam shot)
it = imp('ground/ground_' + ('0000' + D.ground0).slice(-4) + '.png', true);
if (it) { var ground = comp.layers.add(it); ground.name = 'Ground + fence + creature (pass)'; ground.startTime = D.ground0 / D.fps; }
// 4. Light pool on the ground
glowEllipse(comp, 'Ground light pool', [0.6, 0.6, 1, 1], D.pool, 40);
// 5. Saucer (rendered pass with alpha; the opening has motion blur baked in)
it = imp('saucer/saucer_0000.png', true);
if (it) { var saucer = comp.layers.add(it); saucer.name = 'Saucer (pass)'; }
// 6. Beam: 4-point path keyed per frame, gradient ramp, soft edge, Add
var beam = comp.layers.addShape(); beam.name = 'Beam';
tr(beam, 'ADBE Position').setValue([0, 0]);
var bg = beam.property('ADBE Root Vectors Group').addProperty('ADBE Vector Group').property('ADBE Vectors Group');
bg.addProperty('ADBE Vector Shape - Group');
bg.addProperty('ADBE Vector Graphic - Fill');
bg.property('ADBE Vector Graphic - Fill').property('ADBE Vector Fill Color').setValue([0.8, 0.84, 1, 1]);
var shapes = [];
for (var bi = 0; bi < D.n; bi++) { var sh = new Shape(); sh.vertices = D.beam.path[bi]; sh.closed = true; shapes.push(sh); }
bg.property('ADBE Vector Shape - Group').property('ADBE Vector Shape').setValuesAtTimes(times, shapes);
keyed(tr(beam, 'ADBE Opacity'), D.beam.op);
beam.blendingMode = BlendingMode.ADD;
var br = addFx(beam, 'ADBE Ramp');
if (br) {
    keyed(br.property('ADBE Ramp-0001'), D.beam.p0); br.property('ADBE Ramp-0002').setValue([0.804, 0.839, 1, 1]);
    keyed(br.property('ADBE Ramp-0003'), D.beam.p1); br.property('ADBE Ramp-0004').setValue([0.2, 0.22, 0.5, 1]);
}
blur(beam, 30);
// 7. Figure: silhouette still, tinted with Fill, keyed position / scale / rotation / opacity / blur
it = imp('fig_a.png', false);
if (it) {
    var fig = comp.layers.add(it); fig.name = 'Figure';
    keyed(tr(fig, 'ADBE Position'), D.fig.pos); keyed(tr(fig, 'ADBE Scale'), D.fig.scale);
    keyed(tr(fig, 'ADBE Rotate Z'), D.fig.rot); keyed(tr(fig, 'ADBE Opacity'), D.fig.op);
    var ff = addFx(fig, 'ADBE Fill');
    if (ff) keyed(ff.property('ADBE Fill-0002'), D.fig.col);
    blur(fig, D.fig.blur);
}
// 8. Glows round the emitter
glowEllipse(comp, 'Halo', D.halo.col, D.halo, 60);
glowEllipse(comp, 'Core glow', [1, 1, 1, 1], D.core, 8);
// 9. Rings: thin stroked ellipses, keyed per frame
for (var ri = 0; ri < D.rings.length; ri++) {
    var R = D.rings[ri], e = ellipseLayer(comp, 'Ring ' + (ri + 1), [0.9, 0.88, 1, 1], D.ringW);
    keyed(e.size, R.size); keyed(tr(e.layer, 'ADBE Position'), R.pos); keyed(tr(e.layer, 'ADBE Rotate Z'), R.rot); keyed(tr(e.layer, 'ADBE Opacity'), R.op);
    e.layer.blendingMode = BlendingMode.ADD;
}
// 10. Vignette: black solid with an inverted feathered ellipse mask
var vig = comp.layers.addSolid([0, 0, 0], 'Vignette', D.w, D.h, 1, D.dur);
var mk = vig.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');
var ms = new Shape(), rx = 1150, ry = 700, cx = D.w / 2, cy = D.h / 2, kx = rx * 0.5523, ky = ry * 0.5523;
ms.vertices = [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]];
ms.inTangents = [[-kx, 0], [0, -ky], [kx, 0], [0, ky]];
ms.outTangents = [[kx, 0], [0, ky], [-kx, 0], [0, -ky]];
ms.closed = true;
mk.property('ADBE Mask Shape').setValue(ms);
mk.property('ADBE Mask Feather').setValue([500, 500]);
mk.inverted = true;
tr(vig, 'ADBE Opacity').setValue(45);
// 11. Finish: glow + mono grain on an adjustment layer (tune to taste)
var adj = comp.layers.addSolid([1, 1, 1], 'FX: glow + grain', D.w, D.h, 1, D.dur);
adj.adjustmentLayer = true;
var gl = addFx(adj, 'ADBE Glo2');
if (gl) { try { gl.property('ADBE Glo2-0003').setValue(60); } catch (e1) {} }
var nz = addFx(adj, 'ADBE Noise');
if (nz) { try { nz.property('ADBE Noise-0001').setValue(6); nz.property('ADBE Noise-0002').setValue(0); } catch (e2) {} }
// guide: the code-rendered film, switched off
var fin = imp('ufo_169.mp4', false);
if (fin) { var gd = comp.layers.add(fin); gd.name = 'FINAL RENDER (guide, off)'; gd.guideLayer = true; gd.enabled = false; gd.moveToEnd(); }
// compare comp
var ref = imp('reference.mp4', false);
if (ref) {
    var cmp = app.project.items.addComp('REFERENCE vs BUILD', D.w * 2, D.h, 1, D.dur, D.fps);
    var a = cmp.layers.add(ref); tr(a, 'ADBE Position').setValue([D.w / 2, D.h / 2]);
    try { tr(a, 'ADBE Scale').setValue([D.w / ref.width * 100, D.h / ref.height * 100]); } catch (e3) {}
    var b = cmp.layers.add(comp); tr(b, 'ADBE Position').setValue([D.w * 1.5, D.h / 2]);
}
app.endUndoGroup();
try { app.project.save(new File(root + '/UFO_16x9.aep')); } catch (e4) {}
alert('Built "UFO 16x9".' + (missing.length ? '\nMissing: ' + missing.join(', ') : ''));
})();
