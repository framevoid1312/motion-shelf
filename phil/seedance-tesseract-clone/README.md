# Seedance × Tesseract · motion clone

Made with Claude Fable 5.2 writing code · 8 Dec 2026 · utilitarian motion design · motion clone · HTML layers · 1080×1350 · 30 fps · 35 s

A frame-by-frame rebuild of a 35-second kinetic-type ad for an automated AI video pipeline, drawn as a shipping label: job number, running timecode, barcode and scene counter around six scenes of scrambling headlines, a price that flickers down to $2.50, a filmstrip progress bar, a reference card whose style flies across to an output card, a nine-step checklist and a 120-tile batch grid. All 1,042 frames are compared against the reference.

[![Seedance × Tesseract · motion clone](poster.jpg)](seedance-tesseract-clone.mp4)

**[▶ Watch the video](seedance-tesseract-clone.mp4)** · [Watch it on the site](https://framevoid1312.github.io/motion-shelf/)

It is a study of the reference's layout, type and timing. The reference video and its music aren't included here, so the clone is silent.

- **Measured from the reference:** size, letter-spacing and position of every text line and the geometry of every box, rule, tile and sprocket (fitted to sub-pixel precision against the frames); colours; the five cut frames; the orange sweep line's position on each of its 12 frames; the old scene's fade per frame; every fade's start, length and easing (they are expo-out); the three REF→OUT flights; each tile's fill order and sub-frame start; the tile counter and the timecode, read digit by digit on every frame.
- **Scrambled headlines:** decoded letter by letter on every frame. The letters come from a 23-letter set (no i, l, o) that steps 20 times a second, and a short rule reproduces 171 of 174 decoded samples. Each frame's string was then chosen by pixel difference.
- **Judged by eye:** the amount of blur on entrances and exits, the glow around the sweep line, the stamp's and "impossible"'s slam (scale, rotation, opacity), and the small orange dot that sits before DONE for a beat.
- **Guessed:** the scrambled letters in the small uppercase monospace lines (the orange tag, the OUT card rows). They were too small to decode reliably, so their timing is measured but the letters follow an assumed rule.
- **Not rebuilt:** the audio, and the softness of the reference's video compression. Fonts are Outfit, Inter and JetBrains Mono, identified by fitting, not confirmed.

How close it is, by RGB-SSIM against the reference at 640×800: mean 0.946 over all frames, lowest 0.86 on the single mid-fade frame at each cut. Held frames score 0.94–0.97; the tile grid scores 0.89 because the reference's compression puts a light halo round every tile.

## Prompt

```text
Clone this motion-graphics video (reference attached) frame by frame as editable code, with a side-by-side comparison.

Look: utilitarian motion design. Warm off-white paper, near-black ink, one safety orange. A framed shipping-label layout with a job number, a running timecode, a barcode and a scene counter. A grotesque sans for headlines, a monospace for specs. No decoration that carries no information.

Measure, don't guess:
- Dump every frame. Find the cuts, and the exact frame each element first appears on.
- Static layout: render each text line and shape in the browser, compare it against the same crop of the reference, and search size, letter-spacing and position until the difference stops falling. Work at sub-pixel precision; the reference was rendered larger and scaled down.
- Colours: take the most frequent pixel value inside each flat area, not an average.
- Scrambled text: decode the letters on every frame by rendering candidate glyphs in place and picking the closest. Tabulate them by tick and position, find the rule behind them, then let the pixel difference choose the string for each frame.
- Fades and slides: fit start, length and easing to a per-frame series for each element. Where a move is short, keep the measured table instead of a formula.
- Counters and timecodes: read the digits on every frame and find the rule that produces them.

Build:
- One HTML page, 640x800, where every frame is a pure function of the frame number. Keep every measured number in one spec file, apart from the drawing code.
- Draw arrows and dashed rules as shapes, not font glyphs, so they survive a missing font.

Deliver the clone rendered frame by frame, a side-by-side with frame numbers burned in on both halves (reference left, clone right), a per-frame similarity score, and a list of what was measured, what was only judged by eye and what wasn't rebuilt.
```

## Source

`source/index.html` is the finished page: open it and it plays, with a frame scrubber. `source/src.html` is the drawing code, `source/spec.json` holds every measured number, `source/scramble.js` is the letter rule, and `build.py` joins them. The `fit`, `gfit`, `sfit`, `decode` and `score` scripts are the measuring tools; they expect the reference as `ref.mp4`.
