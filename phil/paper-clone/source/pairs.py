import sys,io,cv2
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
times=[float(x) for x in sys.argv[2].split(',')]; out=sys.argv[1]; S=300
cap=cv2.VideoCapture('work/source.mp4'); tiles=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files']); pg=b.new_page(viewport={'width':1080,'height':1080})
    pg.goto(Path('work/rebuild/index.html').resolve().as_uri()); pg.wait_for_function('!!window.drawFrame'); pg.evaluate('document.fonts.ready')
    for t in times:
        pg.evaluate('t=>drawFrame(t)',t); r=Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((S,S))
        cap.set(cv2.CAP_PROP_POS_FRAMES,round(t*30)); ok,f=cap.read(); a=Image.fromarray(f[:,:,::-1]).resize((S,S))
        im=Image.new('RGB',(2*S+4,S+16),'#222'); im.paste(a,(0,16)); im.paste(r,(S+4,16)); ImageDraw.Draw(im).text((3,2),f'{t:.2f}s  ref | rebuild',fill='white'); tiles.append(im)
    b.close()
cols=2; rows=-(-len(tiles)//cols); sh=Image.new('RGB',(cols*(2*S+4)+(cols-1)*8,rows*(S+16)+(rows-1)*6),'#000')
for i,im in enumerate(tiles): sh.paste(im,((i%cols)*(2*S+12),(i//cols)*(S+22)))
sh.save(out)
