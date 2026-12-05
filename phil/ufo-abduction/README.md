# UFO abduction

Made with Claude (Opus 5.5 and Fable 5.2) writing code · 5 Dec 2026 · motion clone · three.js · Python · After Effects · 1920×1080 and 1080×1920 · 30 fps · 5.4 s and 6 s

A motion study of a UFO abduction sting. A saucer darts across a night sky and banks hard, flips to show its underside, and throws a beam down to the ground. A figure lifts off inside the beam and fades into the light while thin rings ride up to the core. The beam pulls back, the turbine shows, and the saucer leaves along its own axis.

[![UFO abduction](poster.jpg)](ufo-abduction.mp4)

**[▶ Watch the 16:9 film](ufo-abduction.mp4)** · [Watch the 9:16 cut](ufo-abduction-9x16.mp4) · [Watch it on the site](https://framevoid1312.github.io/motion-shelf/)

The reference is Tronpix's "Making UFO" piece, posted on r/MotionDesign with a 16:9 version on Behance. This is a study of its motion and look, not a copy of its artwork: the original uses stock images of a saucer and a person placed in After Effects' 3D space, and none of that footage is used or included here. The saucer, the figure, the planet, the field, the beam and the rings are all built in code.

- **Measured from the reference:** every cut time; the saucer's position, size and tilt on each held drawing of the opening; the sky, beam and ground colours; the grain's strength and size.
- **Read from the reference's 3D view:** the reference's making-of panel shows each layer's anchor point. Everything in the beam shot sits on one line through the centre of the saucer's core. The rings are flat layers perpendicular to that line, the figure rises along it, and the saucer exits along it.
- **Judged by eye:** the saucer's shape, the figure's pose and fade, ring brightness, glow size, how the beam retracts.

It is close, not exact. Known differences are listed at the end.

## Prompt

The film took many rounds. This prompt describes where it ended up, including the mistakes worth avoiding.

```text
Clone this motion piece (reference video attached, 9:16, with a making-of panel on the right; a 16:9 GIF of the same piece is attached too). Rebuild only the left panel, in 9:16 and in 16:9, as a real 3D scene in three.js so each format gets its own camera, not a crop. The reference uses stock images; build your own saucer, figure and ground. Do not reuse any of its footage.

Measure the reference, don't guess:
- Extract every frame at full rate. Find the cuts per frame, not from a contact sheet.
- The reference is posterized: each drawing is held for 2 to 5 frames over a smooth underlying move. Read the saucer's position, size and tilt on every held drawing, then drive your saucer with a smooth curve through those poses at a full 30 fps. Do not copy the stutter, and do not link poses with straight lines: speed must change gradually.
- Sample colours as the most common pixel value in a region. Measure the grain: its strength, its size, and whether it is coloured or mono.

Use the making-of panel. It shows the 3D view with every layer's anchor point and axis handles:
- Find the line every pivot sits on. Here it runs from the centre of the saucer's core to the ground.
- Drive the beam, the rings and the figure from that one axis. Rings are flat, perpendicular to it and centred on it. The figure's pivot is its body centre and it travels along the axis: a quick lift-off, then a slow drift, shrinking as it recedes.
- The saucer rotates about its own centre and leaves along the same axis.

Look:
- Saucer: flat disc, low dome, two slot arcs on top, a round emitter underneath with turbine blades that only show when the light dims.
- Beam: a soft-edged cone, white just under the core, coloured lower down, fading out at the ground. It breathes gently; no random flicker.
- Figure: a jointed 3D mannequin rendered as a silhouette, sharp and dark at lift-off, softening and lightening as it rises.
- Finish: bloom on the highlights, a thin chromatic fringe applied before the bloom, mono grain matched to the measurement, a light vignette.
- Motion blur on the fast opening: average several sub-frame renders per frame.

Everything is a pure function of time: one pose per frame, no clock and no random.

Deliver each format rendered frame by frame, a side-by-side against the reference with frame numbers burned in on both, a report of what was measured and what was only judged by eye, and an After Effects builder script with named layers.
```

## Rebuild it

The source is in [`source/`](source/). It needs Python with OpenCV, NumPy, SciPy, Pillow and Playwright, plus Chrome, Node and ffmpeg. Run `npm i` in the folder first; the scripts serve it on port 8765.

- `scene.html`: the three.js scene. `pose(p)` draws one frame from a pose; `probe(p)` returns the screen positions of the beam, rings, glows and figure.
- `anim.py`: the timeline. `python3 anim.py 169` (or `916`) writes one pose per frame, with sub-frame poses for the motion-blurred opening.
- `render.py`: renders every pose in headless Chrome, applies the finish and encodes the film. `python3 render.py 169`.
- `post.py`: bloom, grade, fringe, grain and vignette.
- `shoot.py`: renders single poses for stills.
- `mannequin.html`, `fig_a.png`: the jointed figure and the silhouette rendered from it.
- `passes.py`, `mk_ae.py`, `ae_template.jsx`, `ae_mock.js`: render the saucer, ground and stars as alpha passes, write the After Effects builder, and dry-run it against a mock of the scripting interface.

The Chrome path and software-rendering flags in the scripts are set for a Linux machine without a GPU; change them for yours.

## After Effects

[`after-effects/`](after-effects/) holds the 16:9 builder script. It needs three image sequences that are too large to keep here. Make them first:

```
python3 anim.py 169
python3 passes.py probe && python3 passes.py saucer && python3 passes.py ground && python3 passes.py stars
python3 mk_ae.py
```

That fills `ae169/` with `saucer/`, `ground/`, `stars/` and a fresh `UFO_16x9.jsx`. Copy `fig_a.png` and the rendered film next to them, then File → Scripts → Run Script File… and pick the script.

The sky, beam, rings, glows, figure, vignette and grain are native layers with keys on every frame. The saucer, ground and stars are rendered passes, so their motion is in the images. The script has not been run in After Effects; it was only syntax-checked and dry-run against a mock.

## Known differences from the reference

- The rings are brighter and thicker, and they do not line up with the reference ring for ring.
- In 16:9 the shortened beam under the turbine is softer than the reference's tight shaft, the figure is darker, and the saucer sits larger and higher in frame.
- The figure is a mannequin silhouette, not a photographed person.
