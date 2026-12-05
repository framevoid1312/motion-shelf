import sys, io, numpy as np, cv2
from PIL import Image
from playwright.sync_api import sync_playwright
from pathlib import Path
HERE=Path(__file__).parent
def ssim(a,b):
    a=a.astype(np.float32);b=b.astype(np.float32);G=lambda x:cv2.GaussianBlur(x,(11,11),1.5)
    u,v=G(a),G(b);aa=G(a*a)-u*u;bb=G(b*b)-v*v;ab=G(a*b)-u*v
    return float((((2*u*v+6.5025)*(2*ab+58.5225))/((u*u+v*v+6.5025)*(aa+bb+58.5225))).mean())
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=br.new_page(viewport={'width':1920,'height':1080});pg.goto((HERE/'index.html').resolve().as_uri());pg.wait_for_function('!!window.drawFrame')
    out=[]
    for n in range(0,599,4):
        pg.evaluate('t=>drawFrame(t,1)',n/30)
        a=np.array(Image.open(io.BytesIO(pg.screenshot(type='jpeg',quality=90))).convert('RGB').resize((480,270)))
        b=np.array(Image.open(HERE.parent/f'full/{n+1:04d}.jpg').convert('RGB').resize((480,270)))
        out.append((n,ssim(a,b),np.abs(a.astype(int)-b.astype(int)).mean()))
    br.close()
for n,s,d in out: print(n,round(s,3),round(d,1))
