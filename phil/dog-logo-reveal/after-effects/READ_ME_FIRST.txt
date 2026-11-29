Dog logo reveal: After Effects builder

1. Install Urbanist Bold and Urbanist Medium (free, SIL Open Font Licence, from Google Fonts).
2. In After Effects: File > Scripts > Run Script File... and pick build-dog-logo-reveal.jsx
3. Save the project as your .aep.

It builds one 1440x1080, 30 fps, 143-frame comp:
- Lockup null: the slow pull-back (scale), parent of the mark and the letters.
- Mark shape layer: disc, dog outline, front nose, three dots, eye and two eyelids.
  The dog outline is one path with a key on almost every frame. The slide is two eased position keys.
- One text layer per letter, with position, opacity, scale and blur keys. The last letter of each line stretches.
- Tagline text layer and a white background.

This script has not been run in After Effects. It was syntax-checked and dry-run against a mock of the
scripting interface only. If it stops with an error, the line number in the alert is what to report.
If the letters come out in another font, select the letter layers and set Urbanist Bold by hand.
