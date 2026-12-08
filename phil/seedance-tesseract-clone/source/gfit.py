import asyncio,json,sys,cv2,numpy as np
from playwright.async_api import async_playwright
import render
def refframe(n):
    c=cv2.VideoCapture('ref.mp4');c.set(cv2.CAP_PROP_POS_FRAMES,n);return c.read()[1].astype(np.float32)
def getp(sp,path):
    o=sp
    for k in path.split('.'): o=o[int(k)] if isinstance(o,list) else o[k]
    return o
def setjs(path,v):
    return '__spec'+''.join(f'[{k}]' if k.isdigit() else f'["{k}"]' for k in path.split('.'))+f'={v};'
async def run(jobs):
    spec=json.load(open('spec.json'))
    async with async_playwright() as p:
        b,pg=await render.page(p,2)
        for frame,reg,params in jobs:
            x0,y0,x1,y1=reg;clip=dict(x=x0,y=y0,width=x1-x0,height=y1-y0)
            ref=cv2.GaussianBlur(refframe(frame)[y0:y1,x0:x1],(0,0),.5)
            cur={k:float(getp(spec,k)) for k,_ in params}
            async def cost(c):
                await pg.evaluate(''.join(setjs(k,v) for k,v in c.items())+f'__rebuild();__render({frame}/30)')
                png=await pg.screenshot(clip=clip,type='png')
                im=cv2.resize(cv2.imdecode(np.frombuffer(png,np.uint8),1),(x1-x0,y1-y0),interpolation=cv2.INTER_AREA).astype(np.float32)
                return float(np.abs(cv2.GaussianBlur(im,(0,0),.5)-ref).mean())
            best=await cost(cur);c0=best
            for rnd in range(3):
                for k,steps in params:
                    for st in steps:
                        imp=True
                        while imp:
                            imp=False
                            for sg in (1,-1):
                                tr=dict(cur);tr[k]=round(tr[k]+sg*st,3);c=await cost(tr)
                                if c<best-2e-4:best=c;cur=tr;imp=True;break
            await cost(cur)
            for k,v in cur.items():
                o=spec;ks=k.split('.')
                for kk in ks[:-1]: o=o[int(kk)] if isinstance(o,list) else o[kk]
                if isinstance(o,list):o[int(ks[-1])]=v
                else:o[ks[-1]]=v
            print(f"f{frame} {c0:.2f}->{best:.2f} "+' '.join(f"{k}={v}" for k,v in cur.items()),flush=True)
            json.dump(spec,open('spec.json','w'),indent=1)
        await b.close()
P=[1,.4,.15];S=[.4,.15]
JOBS={
 'grid':(872,[44,260,596,624],[('grid.x',P),('grid.y',P),('grid.px',[.3,.1,.03]),('grid.py',[.3,.1,.03]),('grid.w',P),('grid.h',P),('grid.r',S)]),
 'gridE':(750,[44,260,596,624],[('grid.bw',S),('grid.bg',[8,3])]),
 'card':(472,[44,243,596,610],[('card.xA',P),('card.xB',P),('card.y',P),('card.w',P),('card.h',P),('card.sw',S),('card.hd',P),('card.hdh',S),('card.pvx',P),('card.pvy',P),('card.pvw',P),('card.pvh',P),('card.r',S)]),
 'cardin':(472,[58,296,300,480],[('card.dots.0.0',P),('card.dots.1.0',P),('card.dots.2.0',P),('card.dots.0.1',P),('card.dotR',S),('card.cv.0',P),('card.cv.1',P),('card.cv.2',[3,1]),('card.cv.3',[3,1]),('card.cv.4',[3,1]),('card.cv.5',[3,1]),('card.cv.6',P),('card.cv.7',P),('card.cvW',S),('card.cvDot',S)]),
 'box':(1012,[44,586,596,670],[('box.x',P),('box.y',P),('box.w',P),('box.h',P),('box.sw',S),('box.r',S),('box.dx',P),('box.dw',S),('box.dp',P)]),
 'list':(710,[564,255,596,300],[('list.cbx',P),('list.cby',P),('list.cbs',P),('list.cbw',S),('list.cbr',S),('list.ck.0',P),('list.ck.1',P),('list.ck.2',P),('list.ck.3',P),('list.ck.4',P),('list.ck.5',P),('list.ckw',S)]),
 'listy':(710,[564,255,596,650],[('list.y0',P),('list.dy',[.1,.03])]),
 'rule4':(710,[100,285,520,300],[('list.ry',P),('rule.h',S),('rule.g',[8,3])]),
 'rule1':(150,[420,330,560,575],[('s1rule.0',P),('s1rule.1',[.1,.03]),('rule.x',P)]),
 'rulew':(150,[560,330,600,575],[('rule.w',P)]),
 'film':(285,[44,402,596,458],[('film.x',P),('film.y',P),('film.w',P),('film.h',P),('film.r',S),('film.sx',P),('film.sy',P),('film.sh',P),('film.sw',P),('film.sp',[.1,.03,.01]),('film.sr',S),('film.fx',P),('film.fy',P),('film.fh',P)]),
 'frame':(40,[14,14,626,90],[('frame.0',P),('frame.1',P),('frame.4',S),('hr.0',P),('hr.2',S),('sq.0',P),('sq.1',P),('sq.2',P),('sq.3',P)]),
 'frame2':(40,[14,690,626,786],[('frame.3',P),('hr.1',P),('barY.0',P),('barY.1',P)]),
 'frame3':(40,[600,14,626,786],[('frame.2',P)]),
 'arr3':(470,[304,376,334,402],[('arr3.0',P),('arr3.1',P),('arr3.2',P),('arr3.3',P),('arr3.4',P),('arr3.5',S)]),
 'arr6':(1012,[60,634,280,652],[('arr6.0',P),('arr6.1',P),('arr6.2',P),('arr6.3',P),('arr6.4',P),('arr6.5',S),('arr6d',P)]),
 'boxd':(1012,[440,590,470,668],[('box.dx',P),('box.dw',S),('box.dy0',P),('box.dd',S),('box.dg',[.3,.1,.03])]),
 'stamptxt':(325,[380,605,600,700],[('txt.s2stamp.1',[.5,.2]),('txt.s2stamp.2',[.3,.1]),('txt.s2stamp.3',P),('txt.s2stamp.4',P),('stamp.4',S),('stamp.5',S)]),
 'stamp':(325,[380,605,600,700],[('stamp.0',P),('stamp.1',P),('stamp.2',P),('stamp.3',P),('stamp.4',S),('stamp.5',S),('stampRot',[1,.3,.1]),('txt.s2stamp.1',[.5,.2]),('txt.s2stamp.2',[.3,.1]),('txt.s2stamp.3',P),('txt.s2stamp.4',P)]),
 'stampxy':(325,[380,605,600,700],[('txt.s2stamp.3',P),('txt.s2stamp.4',P),('txt.s2stamp.2',[.2,.08]),('txt.s2stamp.1',[.3,.1])]),
 'cv':(472,[58,395,300,480],[('card.cv.2',[2,1,.4]),('card.cv.3',[1,.4]),('card.cv.4',[2,1,.4]),('card.cv.5',[1,.4]),('card.cv.0',[.5,.2]),('card.cv.1',[.5,.2]),('card.cvW',S)]),
 'hl':(555,[38,335,604,390],[('list.hx',P),('list.hw',P),('list.hh',P)]),
}
names=sys.argv[1:] or list(JOBS)
asyncio.run(run([JOBS[n] for n in names]))
