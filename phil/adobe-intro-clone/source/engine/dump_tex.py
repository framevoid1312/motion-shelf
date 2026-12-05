#!/usr/bin/env python3
"""dump_tex.py OUTDIR  -> OUTDIR/tex/*.png + tex.json (gradient textures exactly as the preview uses them)"""
import sys, json, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
HERE = Path(__file__).parent; out = Path(sys.argv[1]); (out / 'tex').mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1920, 'height': 1080}); pg.goto((HERE / 'index.html').resolve().as_uri()); pg.wait_for_function('!!window.drawFrame')
    T = pg.evaluate('exportTextures()'); br.close()
meta = {}
for k, v in T.items():
    fn = k + '.png'; (out / 'tex' / fn).write_bytes(base64.b64decode(v['png'].split(',')[1]))
    meta[k] = dict(file=fn, box=v['box'], w=v['w'], h=v['h'])
(out / 'tex' / 'tex.json').write_text(json.dumps(meta))
print(len(meta), 'textures')
