#!/usr/bin/env python3
"""render.py FMT : poses_FMT.json -> frames_FMT/raw_NNNN.png -> post -> FMT.mp4 (30 fps, drawings held on twos)"""
import json, sys, io, subprocess, time, socket
from pathlib import Path
from multiprocessing import Pool
import cv2, numpy as np
from playwright.sync_api import sync_playwright
FMT = sys.argv[1]; P = json.loads(Path(f'poses_{FMT}.json').read_text()); W, H = P['W'], P['H']
out = Path(f'frames30_{FMT}'); out.mkdir(exist_ok=True)
s = socket.socket()
if s.connect_ex(('127.0.0.1', 8765)) != 0:
    subprocess.Popen(['python3', '-m', 'http.server', '8765'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
s.close()
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = br.new_page(viewport={'width': W, 'height': H}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:8765/scene.html?w={W}&h={H}'); pg.wait_for_function('window.ready===true', timeout=30000)
    for i, p in enumerate(P['frames']):
        subs = [p] + p.pop('sub', [])
        if len(subs) == 1:
            pg.evaluate('p=>pose(p)', p); (out / f'raw_{i:04d}.png').write_bytes(pg.screenshot())
        else:                                   # motion blur: average the sub-frame renders in linear light
            acc = None
            for q in subs:
                pg.evaluate('p=>pose(p)', q)
                im = (cv2.imdecode(np.frombuffer(pg.screenshot(), np.uint8), cv2.IMREAD_COLOR).astype(np.float32) / 255) ** 2.2
                acc = im if acc is None else acc + im
            cv2.imwrite(str(out / f'raw_{i:04d}.png'), (np.clip((acc / len(subs)) ** (1 / 2.2), 0, 1) * 255 + .5).astype(np.uint8))
    br.close()
if errs: print('PAGE ERR', errs[:3])
from post import finish
def job(i):
    cv2.imwrite(str(out / f'f_{i:04d}.png'), finish(cv2.imread(str(out / f'raw_{i:04d}.png')), i, fmt=FMT))
with Pool(4) as pool: pool.map(job, range(len(P['frames'])))
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', str(P['fps']), '-i', str(out / 'f_%04d.png'),
                '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'ufo_{FMT}.mp4'], check=True)
print('wrote', f'ufo_{FMT}.mp4', len(P['frames']), 'drawings')
