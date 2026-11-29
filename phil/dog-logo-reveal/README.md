# Dog logo reveal

Made with Claude Fable 5.2 writing code · 13 Nov 2026 · motion clone · SVG · vanilla JS · After Effects · 1440×1080 · 30 fps · 5 s

A motion clone on a mark of Phil's own. A dog in a black disc turns its head twice, the mark slides left while a two-line wordmark arrives letter by letter, and the whole lockup pulls back as a tagline fades in. The motion is measured frame by frame from Piqo Studio's logo reveal; the dog is traced from Phil's pose board.

[![Dog logo reveal](poster.jpg)](dog-logo-reveal.mp4)

**[▶ Watch the video](dog-logo-reveal.mp4)** · [Watch it on the site](https://framevoid1312.github.io/motion-shelf/)

It is a study of the reference's motion, not a copy of its artwork: no footage or drawing from the reference is used, and the reference video isn't included here. The wordmark and tagline are placeholders ("Your Studio"); change them in the `CONFIG` block of the page.

- **Measured from the reference:** the slide (within 1 px on every frame), the pull-back curve, the head's dip and rebound through both turns, the letter fade timing (within about 18 ms) and the leading letter's stretch.
- **Traced from the board:** the profile pose and the front pose, resampled point for point so one outline blends between them. Facing left is the profile flipped. The in-between poses are blends, not tracings of the board's own 3/4 drawings.
- **Judged by eye:** how far the ears swing and how fast they settle (the reference has no ears), and how fluid the turn feels.

## Prompt

The film took several rounds: a stand-in mark, two rejected redraws, then the traced board, the ear rig, the blended turn and the letter stretch. This prompt describes where it ended up.

```text
Clone the motion of this logo reveal (reference video attached) onto my own mark (pose board attached: profile and front poses of a dog in a black disc). Only the motion comes from the reference. Every shape comes from my board.

Measure the reference, don't guess:
- Extract every frame and read numbered contact sheets before building anything.
- Slide: the mark's centre per frame, with the pull-back divided out. Fit one cubic-bezier to it.
- Pull-back: the lockup's scale per frame, kept as a traced curve, plus the point it scales around.
- Head: its height per frame through both turns and the slide. It ducks as it passes the front pose, rebounds past rest and settles slowly. Also how far the nose reaches through the 3/4 pose and past rest on arrival. That is the weight; a left-right flip is not a head turn.
- Letters: when each one appears, how fast it darkens, how far it drifts in, and its width per frame against its final width. A width that starts wide and settles is a stretch, not blur. Check which letters have it.

Shapes:
- Trace my board directly: threshold, contour, light smoothing. Do not rebuild the dog from circles and boxes.
- The ear is part of the head's silhouette, with only a crease where it folds over the face. Never a separate outlined shape. Swing it by bending the outline's own points around the ear's root, with weights that fall to zero at the root.
- Resample the profile and front outlines point for point between shared landmarks (neck corners, ear crease tips, top of the head, throat) and blend them by how far the head has turned. No swapping drawings between poses; a one-frame swap reads as jitter.

Motion:
- Ears swing side to side only, as a damped pendulum driven by the sideways acceleration of the ear's root. They trail the turn, swing out on arrival and settle. They can swing away from the neck freely but only press a little into it.
- Three dots trail the head on springs.
- Everything is a pure function of time: one seek(t), fixed-step simulation, no clock and no random.

Build it as one self-contained HTML page (SVG mark, HTML letters, fonts embedded) with play, pause and a frame scrubber.

Deliver the film rendered frame by frame, a side-by-side with frame numbers burned in (reference left, clone right), a report of what was measured against the reference and what was only judged by eye, and an After Effects builder script with named, editable layers.
```

## Rebuild it

The source is in [`source/`](source/):
- `storyboard.png`: Phil's pose board, the only artwork input.
- `trace.py`, `rigdata.py`, `rigdata2.py`: trace poses 0 and 4, find the ear creases, compute the bend weights and write the matched outlines to `dog.json` (Python with OpenCV, NumPy and SciPy; run `rigdata2.py`).
- `src.html`: the page. The slide curve, pull-back table (`scale.json`), head dip and nose reach tables measured from the reference are in it.
- `build.js`: embeds the fonts and data and writes `index.html`, which plays on its own. `npm i`, then `npm run build`.
- `cap.js`: captures all 143 frames with Playwright by calling `seek(t)`; encode them with ffmpeg.
- `export.js`, `genjsx.py`, `template.jsx`: read every frame's geometry back from the page and write the After Effects builder.

The After Effects version is in [`after-effects/`](after-effects/): install Urbanist Bold and Medium, then File → Scripts → Run Script File… → `build-dog-logo-reveal.jsx`, and save the project. The script has not been run in After Effects; it was only syntax-checked and dry-run against a mock of the scripting interface.

Urbanist is licensed under the SIL Open Font Licence.
