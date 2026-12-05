# Adobe intro · motion clone

Made with Claude Opus 5.5 writing code · 3 Dec 2026 · motion clone · canvas · After Effects · 1920×1080 · 30 fps · 20 s

A frame-by-frame rebuild of an abstract-shapes intro made for Adobe: chevrons merge into a stacked hourglass, which whips into an eye. From there it moves through floating shapes, five lanes that tilt 90°, falling shapes, a ring tunnel, an orbit fly-through, a ring flower and two pods, then loops. Every shape, colour and move is rebuilt as editable vector layers. Nothing is traced as a raster plate.

[![Adobe intro · motion clone](poster.jpg)](adobe-intro-clone.mp4)

**[▶ Watch the video](adobe-intro-clone.mp4)** · [Watch it on the site](https://framevoid1312.github.io/motion-shelf/)

It is a study of the reference's motion and colour. The reference video isn't included here.

- **Measured from the reference:** chevron and hourglass timing, the eye's layer sizes (its layers zoom at different speeds), the ring tunnel and orbit-ring radii per frame, the lane positions, the falling shapes' paths, and their rotations (fitted by matching outlines), plus the flower geometry.
- **Traced from the reference:** every shape's outline (chevrons, hourglasses, diamonds, squares, bolt, V, bow, W), simplified to its corner points.
- **Sampled from the reference:** every gradient. Hundreds of colours are read from each object in a clean frame and fitted into one smooth colour surface, so the hex values match where they were sampled.
- **Judged by eye:** the hourglass whip into the eye (a 3D twist in the reference, 2D scale and rotation here), the streak lines, the pods' spin before they settle, the hand-drawn arrows, and in the orbit tunnel the spheres and rods between the frames where they were measured.

## Prompt

The film took several rounds of feedback: real keyframes instead of dense tracking keys, traced shapes instead of approximations, Easy Ease instead of linear keys, and sampled gradients instead of guessed ones. This prompt describes where it ended up.

```text
Clone this motion-graphics intro (reference video attached) as an editable After Effects project, with a side-by-side comparison. The motion has to be as fluid as the reference and the hex codes have to match.

Measure, don't guess:
- Extract every frame at full resolution. Find the loop period and the cuts. Read numbered contact sheets per shot before building anything.
- Positions, sizes and rotations come from the frames: connected components, template tracking, circle detection, radial edge profiles for rings, and rotation found by matching each shape's outline at every angle.
- Shapes: trace every outline from a clean frame (threshold, contour, simplify to corners). Don't rebuild them from guessed primitives.
- Colours: sample hundreds of points across each object in a clean frame and fit one smooth colour surface to them. Solid colours stay as exact hex fills.

Keyframes:
- Keys sit on the poses: start, end, and every point where a move turns or nearly stops. Use Easy Ease on those keys (speed 0) and fit the influences to the reference timing.
- Where an object passes through a key without stopping, keep its speed there, so nothing stops mid-move. No linear keys.
- Split position into X and Y so each axis has its own curve.

Build:
- One scene description drives both a browser preview (canvas, a pure function of time) and the After Effects builder, so the side-by-side shows what After Effects will build.
- After Effects: one precomp per shot with named shape layers. Gradients are a colour texture matted by their shape. Add the loop comp, the master, and a REFERENCE | CLONE comp.
- No motion blur unless the reference has it.

Deliver the render, a side-by-side with frame numbers burned in (reference left, clone right), a report of what was measured against the reference and what was only judged by eye, and the After Effects builder script.
```

## Rebuild it

The source is in [`source/`](source/):
- `sec/*.js`: one file per shot, plus the measured and sampled data in `sec/data/` (tracks, traced outlines, colour samples). Shared shapes are in `lib.js`.
- `engine/engine.js`: keyframes (AE-style Bezier with speed and influence), paths and transforms. `engine/fit.js` re-keys the motion with Easy Ease on the poses.
- `engine/build.js`: runs every shot and writes `scene.json`. `node engine/build.js`
- `engine/index.html` and `renderer.js`: the browser preview. `cap.py video out.mp4` renders all 599 frames with Playwright. `cap.py sheet A B STEP out.png` makes reference-vs-clone sheets (put the reference frames in `source/full/0001.jpg…`).
- `engine/dump_tex.py` and `export_ae.js`: write the colour textures and the After Effects builder. `mock_ae.js` dry-runs the builder against a mock of the scripting interface.
- `tools/`: the measuring scripts (`gsamp.py`, `objsamp.py`, `trace.py`, `track.py`, `rotfit.py`, `meas.py`, `samp.py`).

The After Effects version is in [`after-effects/`](after-effects/): keep the folder together, then run File → Scripts → Run Script File… → `Adobe_Intro_Clone.jsx`. It builds the project and saves the `.aep` next to the script. To get the REFERENCE | CLONE comp, put your own copy of the reference next to the script as `reference.mp4`. The script has not been run in After Effects. It was only syntax-checked and dry-run against a mock of the scripting interface.
