UFO abduction - 16:9 After Effects project (1920x1080, 30 fps, 5.4 s)

1. Unzip and keep everything in this folder together.
2. In After Effects: File > Scripts > Run Script File... and choose UFO_16x9.jsx
3. The script builds the comp "UFO 16x9", a "REFERENCE vs BUILD" compare comp, and saves UFO_16x9.aep in this folder.

Layers, top to bottom
  FX: glow + grain            adjustment layer: Glow + Noise (tune to taste)
  Vignette                    black solid, inverted feathered ellipse mask
  Ring 1-3                    stroked ellipses: position, size, rotation, opacity keyed
  Core glow / Halo            blurred ellipses, Add
  Figure                      fig_a.png, Fill tint, position / scale / rotation / opacity / blur keyed
  Beam                        4-point shape path keyed, Gradient Ramp, Gaussian Blur, Add
  Saucer (pass)               PNG sequence with alpha (3-D render; the opening has motion blur baked in)
  Ground light pool           blurred ellipse, Add
  Ground + fence + creature   PNG sequence with alpha, starts at the cut to the beam shot
  Stars (pass)                PNG sequence with alpha
  Sky                         solid + Gradient Ramp
  FINAL RENDER (guide, off)   the code-rendered film, for checking against

Notes
- Keys are baked on every frame from the 3-D scene, so they are exact but dense.
- The saucer, ground and stars are rendered passes: their motion is in the images, not in keyframes.
- This script was checked against a mock of After Effects, not run in After Effects itself.
  If it stops with an error, send a screenshot of the message and the line number.
