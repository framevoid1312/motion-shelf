Paper promo clone - After Effects builder

1. Install the fonts in fonts/ (all SIL Open Font License) and restart After Effects.
   Archivo is a variable font. If your After Effects build doesn't list its ExtraCondensed and
   Expanded instances, the script falls back to Archivo Light / ExtraBold / Black with horizontal
   layer scale (62% or 125%).
2. Optional: put your own copy of the reference next to the script as reference.mp4 to get the
   REFERENCE | REBUILD comp and a disabled guide layer in the main comp.
3. File > Scripts > Run Script File... > Paper_rebuild.jsx
   Builds "Paper_rebuild" (1080x1080, 30 fps, 45 s, about 1,180 layers) and saves Paper_rebuild.aep
   next to the script. The build takes a minute or two.

What's in the comp
- Typing is Source Text hold keys timed from the reference's caret, frame by frame.
- Camera moves and zooms are null objects (s2cam, s11, say, wall*) with their children parented.
- The ten collaborator cursors are a null with a dot, a tag and a name each, on tracked paths.
- The ASCII background is two text layers (asciiDark, asciiLight) with about 120 Source Text keys each.
- "out", "in" and "inout" are Bezier keys with set influence. "step" is a hold key.

Not tested in a real After Effects install (syntax-checked and dry-run against a mock of the
scripting interface: 1,183 layers and 1,843 keyframes accepted).
