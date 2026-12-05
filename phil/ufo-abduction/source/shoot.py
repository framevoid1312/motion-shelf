#!/usr/bin/env python3
"""shoot.py poses.json OUTDIR W H  -> OUTDIR/<name>.png with grain/riso finish"""
import json, sys, io, subprocess, time, socket
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

def port_open(p):
    s = socket.socket(); r = s.connect_ex(('127.0.0.1', p)); s.close(); return r == 0
if not port_open(8765):
    subprocess.Popen(['python3', '-m', 'http.server', '8765', '-d', str(Path(__file__).parent)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)

def finish(im, seed, amt=1.0):
    a = np.asarray(im).astype(np.float32) / 255
    h, w, _ = a.shape; rng = np.random.default_rng(seed)
    # subtle chroma fringe (R left, B right), thin
    s = max(1, round(w / 1080))
    a[:, :, 0] = np.roll(a[:, :, 0], -s, 1); a[:, :, 2] = np.roll(a[:, :, 2], s, 1)
    # mono grain, overlay
    g = rng.normal(0, 1, (h, w)).astype(np.float32) * 0.055 * amt
    a = np.clip(a + g[:, :, None] * (0.35 + 0.65 * np.sqrt(a)), 0, 1)
    # vignette
    yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2))
    a *= (1 - 0.18 * np.clip(r - 0.5, 0, 1) ** 1.5)[:, :, None]
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))

poses = json.loads(Path(sys.argv[1]).read_text()); out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
W, H = int(sys.argv[3]), int(sys.argv[4])
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = br.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://127.0.0.1:8765/scene.html?w={W}&h={H}'); pg.wait_for_function('window.ready===true', timeout=30000)
    for i, (name, p) in enumerate(poses.items()):
        pg.evaluate('p=>pose(p)', p)
        im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
        im.save(out / f'raw_{name}.png')
    br.close()
if errs: print('ERR', errs[:5])
print('ok', len(poses))
