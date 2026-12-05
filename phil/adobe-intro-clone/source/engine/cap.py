#!/usr/bin/env python3
"""cap.py sheet F0 F1 STEP out.png [--mb 1]   side-by-side sheet (ref | rebuild) with frame numbers
   cap.py video out.mp4 [--mb 8]              render all 599 frames"""
import sys, io, subprocess, json
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
HERE = Path(__file__).parent; FULL = HERE.parent / 'full'
args = sys.argv[1:]; mb = 1
if '--mb' in args: i = args.index('--mb'); mb = int(args[i + 1]); del args[i:i + 2]

def ssim(a, b):
    a = a.astype(np.float32); b = b.astype(np.float32); G = lambda x: cv2.GaussianBlur(x, (11, 11), 1.5)
    u, v = G(a), G(b); aa = G(a * a) - u * u; bb = G(b * b) - v * v; ab = G(a * b) - u * v
    return float((((2 * u * v + 6.5025) * (2 * ab + 58.5225)) / ((u * u + v * v + 6.5025) * (aa + bb + 58.5225))).mean())

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1920, 'height': 1080})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto((HERE / 'index.html').resolve().as_uri()); pg.wait_for_function('!!window.drawFrame')
    def frame(n):
        pg.evaluate('([t,m])=>drawFrame(t,m)', [n / 30, mb])
        return Image.open(io.BytesIO(pg.screenshot(type='jpeg', quality=95))).convert('RGB')
    if args[0] == 'sheet':
        f0, f1, st, out = int(args[1]), int(args[2]), int(args[3]), args[4]
        rows = []; scores = []
        for n in range(f0, f1 + 1, st):
            ref = Image.open(FULL / f'{n + 1:04d}.jpg').convert('RGB').resize((640, 360)); rb = frame(n).resize((640, 360))
            s = ssim(np.array(ref), np.array(rb)); scores.append(s)
            p = Image.new('RGB', (1286, 360)); p.paste(ref, (0, 0)); p.paste(rb, (646, 0)); d = ImageDraw.Draw(p)
            d.text((6, 6), f'REF f{n}', fill='yellow'); d.text((652, 6), f'CLONE f{n} ssim {s:.3f}', fill='#7f7')
            rows.append(p)
        cols = 2 if len(rows) > 4 else 1; r = -(-len(rows) // cols)
        S = Image.new('RGB', (1286 * cols, 360 * r), '#333')
        for i, p in enumerate(rows): S.paste(p, ((i // r) * 1286, (i % r) * 360))
        S.save(out); print('mean ssim', round(sum(scores) / len(scores), 4), 'min', round(min(scores), 4))
    elif args[0] == 'one':
        frame(int(args[1])).save(args[2])
    elif args[0] == 'video':
        out = args[1]; n = 599
        ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
                               '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
        for i in range(n):
            pg.evaluate('([t,m])=>drawFrame(t,m)', [i / 30, mb]); ff.stdin.write(pg.screenshot(type='jpeg', quality=96))
            if i % 50 == 0: print(i, flush=True)
        ff.stdin.close(); ff.wait()
    br.close()
if errs: print('PAGE ERRORS', errs[:5])
