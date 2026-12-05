#!/usr/bin/env python3
"""passes.py PASS  — render one element pass (saucer|ground|stars) of the 16:9 film as RGBA PNGs; 'probe' writes probe_169.json"""
import json, sys, io, subprocess, time, socket, shutil
from pathlib import Path
import numpy as np, cv2
from playwright.sync_api import sync_playwright
PASS = sys.argv[1]; P = json.loads(Path('poses_169.json').read_text()); W, H = P['W'], P['H']; F = P['frames']
out = Path('ae169') / PASS; out.mkdir(parents=True, exist_ok=True)
s = socket.socket()
if s.connect_ex(('127.0.0.1', 8765)) != 0:
    subprocess.Popen(['python3', '-m', 'http.server', '8765'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
s.close()
def shot(pg, p):
    q = dict(p); q.pop('sub', None); q['pass'] = PASS
    pg.evaluate('p=>pose(p)', q)
    return cv2.imdecode(np.frombuffer(pg.screenshot(omit_background=True), np.uint8), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = br.new_page(viewport={'width': W, 'height': H}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:8765/scene.html?w={W}&h={H}&alpha=1'); pg.wait_for_function('window.ready===true', timeout=30000)
    pg.evaluate("document.documentElement.style.background='transparent';document.body.style.background='transparent'")
    if PASS == 'probe':
        data = []
        for p in F:
            q = dict(p); q.pop('sub', None); data.append(pg.evaluate('p=>probe(p)', q))
        Path('probe_169.json').write_text(json.dumps(data)); print('probe', len(data))
    else:
        prev_key = None; prev_file = None
        for i, p in enumerate(F):
            f = out / f'{PASS}_{i:04d}.png'
            if PASS == 'ground' and p.get('ground') in (None, 'none'): continue          # no ground in the opening
            if PASS == 'stars':
                key = json.dumps(p['cam'], sort_keys=True)                                 # static camera -> identical frame
                if key == prev_key: shutil.copy2(prev_file, f); continue
                prev_key, prev_file = key, f
            subs = [p] + (p.get('sub', []) if PASS == 'saucer' else [])
            acc = None
            for q in subs:
                im = shot(pg, q); im[:, :, :3] *= im[:, :, 3:4]                              # premultiply, then average (motion blur)
                acc = im if acc is None else acc + im
            acc /= len(subs); a = acc[:, :, 3:4]; acc[:, :, :3] = np.where(a > 1e-4, acc[:, :, :3] / np.maximum(a, 1e-4), 0)
            cv2.imwrite(str(f), (np.clip(acc, 0, 1) * 255 + .5).astype(np.uint8))
        print(PASS, len(list(out.glob('*.png'))))
    br.close()
if errs: print('PAGE ERR', errs[:3])
