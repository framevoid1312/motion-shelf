// Adobe intro clone - builds the whole film in After Effects.
// File > Scripts > Run Script File... and pick this file. Keep the "tex" folder and reference.mp4 next to it.
// Creates: one precomp per section, a "Cycle" comp (the 545-frame loop), the "Adobe Intro Clone" master,
// and a "REFERENCE | CLONE" side-by-side comp. Saves Adobe_Intro_Clone.aep next to this script.
(function () {
var D = __DATA__;
var root = File($.fileName).parent;
function hexc(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }
function arr(v) { return (v instanceof Array) ? v : [v]; }
function easeIn(key, prevE, dims, j) {
    var e = key[2], res = [], d, sp, inf;
    for (d = 0; d < dims; d++) {
        if (e && e.os !== undefined) { sp = arr(e.is); sp = (j !== undefined) ? sp[j] : sp[Math.min(d, sp.length - 1)]; inf = arr(e.ii); inf = inf[Math.min(d, inf.length - 1)]; }
        else if (prevE instanceof Array) { sp = 0; inf = prevE[1]; }
        else { sp = 0; inf = 16.67; }
        res.push(new KeyframeEase(sp || 0, Math.max(0.1, Math.min(100, inf))));
    }
    return res;
}
function easeOut(key, dims, j) {
    var e = key[2], res = [], d, sp, inf;
    for (d = 0; d < dims; d++) {
        if (e && e.os !== undefined) { sp = arr(e.os); sp = (j !== undefined) ? sp[j] : sp[Math.min(d, sp.length - 1)]; inf = arr(e.oi); inf = inf[Math.min(d, inf.length - 1)]; }
        else if (e instanceof Array) { sp = 0; inf = e[0]; }
        else { sp = 0; inf = 16.67; }
        res.push(new KeyframeEase(sp || 0, Math.max(0.1, Math.min(100, inf))));
    }
    return res;
}
function itype(e, side, prevE) {
    if (side === 'out') { if (e === 'h') return KeyframeInterpolationType.HOLD; if (e && (e.os !== undefined || e instanceof Array)) return KeyframeInterpolationType.BEZIER; return KeyframeInterpolationType.LINEAR; }
    if (prevE === 'h') return KeyframeInterpolationType.HOLD;
    if ((e && e.os !== undefined) || prevE instanceof Array) return KeyframeInterpolationType.BEZIER; return KeyframeInterpolationType.LINEAR;
}
// P: {v} or {k:[[t, value, ease]]}; j: pick one component of vector values (separated position)
function setKeys(prop, P, dims, j) {
    if (!P) return;
    var pick = function (v) { return (j !== undefined) ? v[j] : v; };
    if (P.v !== undefined) { prop.setValue(pick(P.v)); return; }
    var k = P.k, i, vt = prop.propertyValueType;
    if (vt === PropertyValueType.ThreeD) dims = 3; else if (vt === PropertyValueType.TwoD) dims = 2; else dims = 1;
    if (k.length === 1) { prop.setValue(pick(k[0][1])); return; }
    for (i = 0; i < k.length; i++) prop.setValueAtTime(k[i][0], pick(k[i][1]));
    for (i = 1; i <= prop.numKeys; i++) {
        var key = k[i - 1], prevE = i > 1 ? k[i - 2][2] : null;
        var tin = itype(key[2], 'in', prevE), tout = itype(key[2], 'out', prevE);
        prop.setInterpolationTypeAtKey(i, tin, tout);
        if (tin === KeyframeInterpolationType.BEZIER || tout === KeyframeInterpolationType.BEZIER) {
            try { prop.setTemporalEaseAtKey(i, easeIn(key, prevE, dims, j), easeOut(key, dims, j)); } catch (err) {}
        }
    }
}
function setPosition(layer, P) {
    var pos = layer.property('ADBE Transform Group').property('ADBE Position');
    if (P.sep) {
        pos.dimensionsSeparated = true;
        setKeys(layer.property('ADBE Transform Group').property('ADBE Position_0'), P.sep[0], 1);
        setKeys(layer.property('ADBE Transform Group').property('ADBE Position_1'), P.sep[1], 1);
        return;
    }
    if (P.v !== undefined || P.k.length === 1) { pos.setValue(P.v !== undefined ? P.v : P.k[0][1]); return; }
    pos.dimensionsSeparated = true;
    setKeys(layer.property('ADBE Transform Group').property('ADBE Position_0'), P, 1, 0);
    setKeys(layer.property('ADBE Transform Group').property('ADBE Position_1'), P, 1, 1);
}
function transform(layer, L) {
    var tg = layer.property('ADBE Transform Group');
    tg.property('ADBE Anchor Point').setValue(L.a);
    setPosition(layer, L.p);
    setKeys(tg.property('ADBE Scale'), L.s, 2);
    setKeys(tg.property('ADBE Rotate Z'), L.rot, 1);
    if (layer.property('ADBE Transform Group').property('ADBE Opacity')) setKeys(tg.property('ADBE Opacity'), L.o, 1);
}
function timing(layer, L, dur) {
    layer.startTime = 0;
    var a = Math.max(0, L.t0), b = Math.min(dur, L.t1);
    if (b <= a) b = a + 1 / D.fps;
    layer.outPoint = b; layer.inPoint = a;
}
var texItems = {};
function texItem(file, folder) {
    if (texItems[file]) return texItems[file];
    var f = new File(root.fsName + '/tex/' + file);
    var it = app.project.importFile(new ImportOptions(f)); it.parentFolder = folder; texItems[file] = it; return it;
}
function effect(layer, match) { return layer.property('ADBE Effect Parade').addProperty(match); }
function buildShape(comp, L, white) {
    var lay = comp.layers.addShape(); lay.name = L.id;
    var grp = lay.property('ADBE Root Vectors Group').addProperty('ADBE Vector Group'); grp.name = L.id;
    var cont = grp.property('ADBE Vectors Group'), i;
    for (i = 0; i < L.paths.length; i++) {
        var P = L.paths[i], sh = new Shape();
        sh.vertices = P.v; sh.inTangents = P.i; sh.outTangents = P.o; sh.closed = P.c;
        cont.addProperty('ADBE Vector Shape - Group').property('ADBE Vector Shape').setValue(sh);
    }
    var col = white ? [1, 1, 1] : hexc(L.col);
    if (L.stroke) {
        if (L.trim) {
            var tr = cont.addProperty('ADBE Vector Filter - Trim');
            setKeys(tr.property('ADBE Vector Trim Start'), L.trim.s, 1);
            setKeys(tr.property('ADBE Vector Trim End'), L.trim.e, 1);
        }
        var st = cont.addProperty('ADBE Vector Graphic - Stroke');
        st.property('ADBE Vector Stroke Color').setValue(col);
        setKeys(st.property('ADBE Vector Stroke Width'), L.stroke.w, 1);
        try { st.property('ADBE Vector Stroke Line Cap').setValue(L.stroke.cap); st.property('ADBE Vector Stroke Line Join').setValue(L.stroke.join); } catch (e1) {}
    } else {
        var fl = cont.addProperty('ADBE Vector Graphic - Fill');
        fl.property('ADBE Vector Fill Color').setValue(col);
        try { fl.property('ADBE Vector Fill Rule').setValue(L.rule); } catch (e2) {}
    }
    if (L.mask) {
        var m = lay.property('ADBE Mask Parade').addProperty('ADBE Mask Atom'), ms = new Shape();
        ms.vertices = L.mask.v; ms.closed = true; m.property('ADBE Mask Shape').setValue(ms);
        m.property('ADBE Mask Feather').setValue([L.mask.feather, L.mask.feather]);
    }
    if (L.blur) {
        var gb = effect(lay, 'ADBE Gaussian Blur 2');
        setKeys(gb.property(1), L.blur, 1);
        try { gb.property(3).setValue(1); } catch (e3) {}   // repeat edge pixels off by default; keep
    }
    return lay;
}
var MODES = { screen: BlendingMode.SCREEN, add: BlendingMode.ADD };
function buildComp(C, folder, texFolder) {
    var comp = app.project.items.addComp(C.name, D.W, D.H, 1, C.dur, D.fps);
    comp.parentFolder = folder; comp.bgColor = [0, 0, 0];
    var bgs = comp.layers.addSolid([0, 0, 0], 'black background', D.W, D.H, 1, C.dur); bgs.locked = true;
    var byId = {}, i;
    for (i = 0; i < C.layers.length; i++) {
        var L = C.layers[i], lay, tl = null;
        if (L.kind === 'null') {
            lay = comp.layers.addNull(C.dur); lay.name = L.id;
        } else if (L.tex) {
            tl = comp.layers.add(texItem(L.tex.file, texFolder)); tl.name = L.id + ' colour';
            lay = buildShape(comp, L, true);
        } else {
            lay = buildShape(comp, L, false);
            if (L.mode) lay.blendingMode = MODES[L.mode];
        }
        if (L.parent && byId[L.parent]) lay.parent = byId[L.parent];
        transform(lay, L);
        timing(lay, L, C.dur);
        if (tl) {
            tl.parent = lay;
            var tg = tl.property('ADBE Transform Group');
            tg.property('ADBE Anchor Point').setValue([0, 0]);
            tg.property('ADBE Position').setValue([L.tex.x0, L.tex.y0]);
            tg.property('ADBE Scale').setValue([L.tex.sx, L.tex.sy]);
            tg.property('ADBE Rotate Z').setValue(0);      // parenting adds a compensating rotation; the texture must sit flat in the shape's space
            if (tg.property('ADBE Opacity').numKeys === 0) tg.property('ADBE Opacity').setValue(100);
            timing(tl, L, C.dur);
            if (typeof tl.setTrackMatte === 'function') tl.setTrackMatte(lay, TrackMatteType.ALPHA);
            else tl.trackMatteType = TrackMatteType.ALPHA;
            if (L.mode) tl.blendingMode = MODES[L.mode];
        }
        byId[L.id] = lay;
    }
    return comp;
}
app.beginUndoGroup('Adobe intro clone');
if (!app.project) app.newProject();
var folder = app.project.items.addFolder('Adobe intro clone');
var secFolder = app.project.items.addFolder('sections'); secFolder.parentFolder = folder;
var texFolder = app.project.items.addFolder('colour textures'); texFolder.parentFolder = folder;
var cycle = app.project.items.addComp('Cycle (545 f loop)', D.W, D.H, 1, D.cycle, D.fps); cycle.parentFolder = folder; cycle.bgColor = [0, 0, 0];
var c;
for (c = 0; c < D.comps.length; c++) {
    var C = D.comps[c], comp = buildComp(C, secFolder, texFolder);
    var l1 = cycle.layers.add(comp); l1.startTime = C.t0; l1.name = C.title;
    if (C.t0 + C.dur > D.cycle) { var l2 = cycle.layers.add(comp); l2.startTime = C.t0 - D.cycle; l2.name = C.title + ' (loop wrap)'; }
}
var master = app.project.items.addComp('Adobe Intro Clone', D.W, D.H, 1, D.dur, D.fps); master.parentFolder = folder; master.bgColor = [0, 0, 0];
var m1 = master.layers.add(cycle); m1.startTime = 0;
var m2 = master.layers.add(cycle); m2.startTime = D.cycle;
var refFile = new File(root.fsName + '/reference.mp4');
if (refFile.exists) {
    var ref = app.project.importFile(new ImportOptions(refFile)); ref.parentFolder = folder;
    var cmp = app.project.items.addComp('REFERENCE | CLONE', D.W * 2, D.H, 1, D.dur, D.fps); cmp.parentFolder = folder;
    var a = cmp.layers.add(ref); a.property('ADBE Transform Group').property('ADBE Position').setValue([D.W / 2, D.H / 2]);
    var sc = D.W / ref.width * 100; a.property('ADBE Transform Group').property('ADBE Scale').setValue([sc, sc]);
    var b = cmp.layers.add(master); b.property('ADBE Transform Group').property('ADBE Position').setValue([D.W * 1.5, D.H / 2]);
}
app.endUndoGroup();
try { app.project.save(new File(root.fsName + '/Adobe_Intro_Clone.aep')); } catch (e) {}
master.openInViewer();
alert('Built "Adobe Intro Clone": ' + D.comps.length + ' section comps.');
})();
