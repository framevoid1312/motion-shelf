/*  Dog logo reveal — After Effects project builder
    Run in After Effects:  File > Scripts > Run Script File…  then save the project as .aep
    Builds a 1440x1080, 30 fps, 143-frame comp. Every layer and keyframe is editable.
    The wordmark uses Urbanist Bold and the tagline Urbanist Medium; install them first or change the font afterwards. */
(function () {
    var D = __DATA__;
    var FPS = D.fps, DUR = D.frames / FPS;
    var WHITE = [1, 1, 1, 1], BLACK = [0, 0, 0, 1];

    function times(tr) { var a = [], i; for (i = 0; i < tr.t.length; i++) { a.push(tr.t[i] / FPS); } return a; }
    function setTrack(prop, tr, conv) {
        var vals = [], i;
        for (i = 0; i < tr.v.length; i++) { vals.push(conv ? conv(tr.v[i]) : tr.v[i]); }
        if (vals.length === 1) { prop.setValue(vals[0]); } else { prop.setValuesAtTimes(times(tr), vals); }
    }
    function closedShape(pts) {
        var s = new Shape(), z = [], i;
        for (i = 0; i < pts.length; i++) { z.push([0, 0]); }
        s.vertices = pts; s.inTangents = z; s.outTangents = z.slice(0); s.closed = true;
        return s;
    }
    function lidShape(v) {            // v = [start, end, outTangent of start, inTangent of end]
        var s = new Shape();
        s.vertices = [v[0], v[1]]; s.outTangents = [v[2], [0, 0]]; s.inTangents = [[0, 0], v[3]]; s.closed = false;
        return s;
    }
    function xf(layer, name) { return layer.property("ADBE Transform Group").property(name); }
    // adding a property to a shape group invalidates earlier references, so always re-fetch by index
    function group(layer, name) {
        var root = layer.property("ADBE Root Vectors Group");
        var g = root.addProperty("ADBE Vector Group"); g.name = name;
        return root.numProperties;      // index of the new group
    }
    function vecs(layer, gi) { return layer.property("ADBE Root Vectors Group").property(gi).property("ADBE Vectors Group"); }
    function addFill(layer, gi, color) {
        vecs(layer, gi).addProperty("ADBE Vector Graphic - Fill");
        var v = vecs(layer, gi); v.property(v.numProperties).property("ADBE Vector Fill Color").setValue(color);
    }

    app.beginUndoGroup("Build dog logo reveal");
    var comp = app.project.items.addComp("Dog logo reveal", 1440, 1080, 1, DUR, FPS);
    comp.bgColor = [1, 1, 1];

    // ---- lockup null: everything that pulls back together is parented to it
    var lock = comp.layers.addNull(DUR); lock.name = "Lockup (pull-back scale)";
    xf(lock, "ADBE Anchor Point").setValue([720, 597]);
    xf(lock, "ADBE Position").setValue([720, 597]);
    setTrack(xf(lock, "ADBE Scale"), D.scale);

    // ---- wordmark: one text layer per letter
    var i, L, t, doc, tp, fx;
    for (i = 0; i < D.letters.length; i++) {
        L = D.letters[i];
        t = comp.layers.addText(L.ch); t.name = "Letter " + (i + 1) + "  " + L.ch + (L.lead ? "  (lead, stretches)" : "");
        tp = t.property("ADBE Text Properties").property("ADBE Text Document"); doc = tp.value;
        doc.fontSize = L.size; doc.fillColor = [0, 0, 0]; doc.applyFill = true; doc.applyStroke = false;
        doc.justification = ParagraphJustification.LEFT_JUSTIFY;
        try { doc.font = "Urbanist-Bold"; } catch (e1) {}
        tp.setValue(doc);
        xf(t, "ADBE Anchor Point").setValue(L.anchor);
        setTrack(xf(t, "ADBE Position"), L.pos);
        setTrack(xf(t, "ADBE Opacity"), L.op);
        setTrack(xf(t, "ADBE Scale"), L.sx);
        try {
            fx = t.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
            setTrack(t.property("ADBE Effect Parade").property(1).property(1), L.blur);
        } catch (e2) {}
        t.setParentWithJump(lock);
    }

    // ---- tagline
    var tag = comp.layers.addText(D.tag.text); tag.name = "Tagline";
    tp = tag.property("ADBE Text Properties").property("ADBE Text Document"); doc = tp.value;
    doc.fontSize = D.tag.size; doc.fillColor = [0.71, 0.71, 0.71]; doc.applyFill = true; doc.applyStroke = false;
    doc.justification = ParagraphJustification.CENTER_JUSTIFY;
    try { doc.font = "Urbanist-Medium"; } catch (e3) {}
    tp.setValue(doc);
    xf(tag, "ADBE Position").setValue([720, D.tag.baseline]);
    setTrack(xf(tag, "ADBE Opacity"), D.tagOp);

    // ---- the mark: one shape layer, groups listed top to bottom
    var mark = comp.layers.addShape(); mark.name = "Mark (slides left)";
    xf(mark, "ADBE Anchor Point").setValue([0, 0]);
    var gi, v, k;

    // eyelids (stroked arcs, shown while the eyes are shut)
    var lids = [[D.lid1, D.lid1Op, "Eyelid near"], [D.lid2, D.lid2Op, "Eyelid far"]];
    for (k = 0; k < 2; k++) {
        gi = group(mark, lids[k][2]);
        vecs(mark, gi).addProperty("ADBE Vector Shape - Group");
        vecs(mark, gi).addProperty("ADBE Vector Graphic - Stroke");
        v = vecs(mark, gi);
        setTrack(v.property(1).property("ADBE Vector Shape"), lids[k][0], lidShape);
        v.property(2).property("ADBE Vector Stroke Color").setValue(BLACK);
        v.property(2).property("ADBE Vector Stroke Width").setValue(2.7);
        v.property(2).property("ADBE Vector Stroke Line Cap").setValue(2);
        setTrack(mark.property("ADBE Root Vectors Group").property(gi).property("ADBE Vector Transform Group").property("ADBE Vector Group Opacity"), lids[k][1]);
    }

    // eye
    gi = group(mark, "Eye");
    vecs(mark, gi).addProperty("ADBE Vector Shape - Ellipse");
    addFill(mark, gi, BLACK);
    v = vecs(mark, gi);
    setTrack(v.property(1).property("ADBE Vector Ellipse Size"), D.eyeSize);
    setTrack(v.property(1).property("ADBE Vector Ellipse Position"), D.eyePos);

    // three dots
    for (k = 0; k < 3; k++) {
        gi = group(mark, "Dot " + (k + 1));
        vecs(mark, gi).addProperty("ADBE Vector Shape - Ellipse");
        addFill(mark, gi, WHITE);
        v = vecs(mark, gi);
        v.property(1).property("ADBE Vector Ellipse Size").setValue([19.8, 19.8]);
        setTrack(v.property(1).property("ADBE Vector Ellipse Position"), D.dots[k]);
    }

    // dog: outline path plus the face-on nose as a hole in the same fill
    gi = group(mark, "Dog");
    vecs(mark, gi).addProperty("ADBE Vector Shape - Group");
    vecs(mark, gi).addProperty("ADBE Vector Shape - Group");
    addFill(mark, gi, WHITE);
    v = vecs(mark, gi);
    v.property(1).name = "Outline (head, ear, neck)";
    setTrack(vecs(mark, gi).property(1).property("ADBE Vector Shape"), D.dog, closedShape);
    vecs(mark, gi).property(2).name = "Front nose (hole)";
    setTrack(vecs(mark, gi).property(2).property("ADBE Vector Shape"), D.nose, closedShape);

    // disc
    gi = group(mark, "Disc");
    vecs(mark, gi).addProperty("ADBE Vector Shape - Ellipse");
    addFill(mark, gi, BLACK);
    vecs(mark, gi).property(1).property("ADBE Vector Ellipse Size").setValue([227.2, 227.2]);

    // slide: two keyframes with the eased curve measured from the reference, cubic-bezier(.884, .006, .177, .96)
    var pos = xf(mark, "ADBE Position"), t0 = 37.24 / FPS, t1 = 62.98 / FPS, dist = 199.6, avg = dist / (t1 - t0);
    pos.setValuesAtTimes([t0, t1], [[725.6, 525], [725.6 - dist, 525]]);
    try {
        pos.setTemporalEaseAtKey(1, [new KeyframeEase(0, 33)], [new KeyframeEase(0.006 / 0.884 * avg, 88.4)]);
        pos.setTemporalEaseAtKey(2, [new KeyframeEase((1 - 0.96) / (1 - 0.177) * avg, 82.3)], [new KeyframeEase(0, 33)]);
    } catch (e4) {}
    mark.setParentWithJump(lock);

    // background
    var bg = comp.layers.addSolid([1, 1, 1], "Background", 1440, 1080, 1, DUR);
    bg.moveToEnd();

    comp.openInViewer();
    app.endUndoGroup();
})();
