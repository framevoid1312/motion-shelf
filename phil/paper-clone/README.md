# Paper promo · motion clone

Made with Claude Opus 5.5 writing code · 12 Nov 2026 · motion clone · HTML layers · After Effects · 1080×1080 · 30 fps · 45 s

A rebuild of Paper's 45-second square promo as editable layers: the type-as-you-go opening where each word changes typeface (a script R, a heavy italic *you*, dot-matrix *agents*, condensed *lean*, wide *breathe*), ten collaborator cursors, the wall of "Wild" lettering, the dark "SAY IT LIKE YOU MEAN IT." section over an ASCII field, the ONE LINE. 100 WORLDS poster, and the logo ending. About 970 authored layers; nothing is a raster plate.

[![Paper promo · motion clone](poster.jpg)](paper-clone.mp4)

**[▶ Watch the video](paper-clone.mp4)** · [Watch it on the site](https://framevoid1312.github.io/motion-shelf/)

It is a study of the reference's motion and typography. The reference video and its music aren't included here. Paper and its logo belong to their owners.

- **Measured from the reference:** the caret's position in every frame, which gives the typing rhythm and each line's size and start; all ten cursors' paths (tracked by tag colour and width); shot cuts; the selection highlights and outline boxes; the logo tiles; the ASCII grid's cell size and its density every second frame.
- **Matched by measurement:** type sizes, by fitting font metrics to the caret steps (error about 1 px per character on the typed lines).
- **Judged by eye:** the "Wild" wall (its lettering mix is random, not the reference's exact words), the poster's type and timing, the multilingual scramble line, the outro tile swirl, and the positions of the script and pixel letters.
- **Not rebuilt:** the whip-pan motion blur, the halftone texture on the logo tiles, the little dancer pictogram. Fonts are free stand-ins (Archivo, Pinyon Script, Doto, Space Mono, Bungee, Anton, UnifrakturMaguntia, Archivo Black, Inter), not Paper's typefaces.

How close it is, by RGB-SSIM against the reference: 0.94–0.96 for the typing shots (0–20 s) and the logo ending; 0.5–0.8 for the Wild wall, the dark section and the poster, where the fine ASCII texture drags the score down and the structure and timing match better than the number suggests.

## Prompt

```text
Clone this motion-graphics promo (reference video attached) as an editable After Effects project, with a side-by-side comparison.

Measure, don't guess:
- Scan every frame. Find the cuts, and track the camera inside each shot.
- Typing: detect the caret (a thin vertical bar) in every frame. Its x positions are the typing rhythm. Fit the font size and line start to those steps with real font metrics, then reveal the text on those exact frames.
- Cursors: find each collaborator tag by its colour and width, track it through the whole film, and build each as a dot, a rounded tag and a name.
- Fonts: when a word changes typeface, swap the layer on that frame. Use the closest free fonts, bundle them, and say which ones they are.
- ASCII background: measure the character grid, then re-sample the reference's density into real characters every second frame. It is text, not an image.
- Colours: sample backgrounds, inks and tag colours from the frames.

Build:
- One layer description drives both a browser preview (a pure function of time) and the After Effects builder, so the side-by-side shows what After Effects will build.
- After Effects: shape and text layers only. Typing is Source Text hold keys. Camera moves are nulls with children parented. Add a REFERENCE | REBUILD comp.

Check each scene against the reference at the same timestamps, fix the worst differences, and keep a fix only if the similarity score goes up.

Deliver the render, the side-by-side, the After Effects builder script with fonts, and a list of what was measured, what was judged by eye and what wasn't rebuilt.
```

## Rebuild it

The source is in [`source/`](source/):
- `gen.py`: the whole film as code. It reads the measurements in `data/` and writes one layer list per scene. Copy the `data/*.json` files next to it before running; it expects a `work/scan.json` from `tools/mc_scan.py` run on your own copy of the reference.
- `data/`: `caret.json` (caret per frame), `cursors.json` (cursor tracks), `ascii.json` (the ASCII field every second frame), `rects.json`, `tags.json`, `tiles.json`, `fits.json`.
- `ascii.py`, `fit.py`: the ASCII re-sampler and the font-size fitter. `fonts_css.py` and `post.py` load Archivo as a variable web font in the preview.
- `project.json`: the merged result, about 1,180 layers. This is what the preview and the After Effects builder both read.
- `tools/`: the Motion Clone tools: `mc_scan.py`, `mc_project.py`, `renderer.js`, `mc_compare.py` (reference-vs-rebuild sheets with scores), `mc_render.py` (frame-exact render) and `mc_ae.py` (After Effects export). `mock_ae.js` dry-runs the builder against a mock of the scripting interface. `pairs.py` and `look.py` make comparison and ruler sheets.

The After Effects version is in [`after-effects/`](after-effects/): install the fonts, then run File → Scripts → Run Script File… → `Paper_rebuild.jsx`. It builds the project and saves the `.aep` next to the script. To get the REFERENCE | REBUILD comp, put your own copy of the reference next to the script as `reference.mp4`. The script has not been run in After Effects. It was only syntax-checked and dry-run against a mock of the scripting interface.

The method is the [Motion Clone](../motion-clone) skill.
