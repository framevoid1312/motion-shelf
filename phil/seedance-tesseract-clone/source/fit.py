import asyncio,json,sys,io,cv2,numpy as np
from playwright.async_api import async_playwright
import render,os
LOCK=os.environ.get('LOCK')
FR={'s1':150,'s2':328,'s3':472,'s4':710,'s5':872,'s6':1012}
def refframe(n,cache={}):
    if n not in cache:
        c=cv2.VideoCapture('ref.mp4');c.set(cv2.CAP_PROP_POS_FRAMES,n);cache[n]=c.read()[1].astype(np.float32)
    return cache[n]
async def main(only=None):
    spec=json.load(open('spec.json'))
    async with async_playwright() as p:
        b,pg=await render.page(p)
        await pg.evaluate('__render(0)')
        async def shot(clip):
            png=await pg.screenshot(clip=clip,type='png')
            return cv2.imdecode(np.frombuffer(png,np.uint8),1).astype(np.float32)
        for id,v in spec['txt'].items():
            if only and not any(id.startswith(o) for o in only):continue
            n={'s3wait':366}.get(id,FR.get(id[:2],150))
            await pg.evaluate(f'__render({n}/30)')
            bb=await pg.evaluate(f"(()=>{{const r=__tx['{id}'].getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}})()")
            if bb[2]-bb[0]<2: print(id,'empty');continue
            x0=max(0,int(bb[0])-8);y0=max(0,int(bb[1])-6);x1=min(640,int(bb[2])+8);y1=min(800,int(bb[3])+6)
            clip=dict(x=x0,y=y0,width=x1-x0,height=y1-y0);ref=cv2.GaussianBlur(refframe(n)[y0:y1,x0:x1],(0,0),.6)
            async def cost(vv):
                await pg.evaluate(f"__spec.txt['{id}']={json.dumps(vv)};__place('{id}')")
                im=cv2.GaussianBlur(await shot(clip),(0,0),.6)
                return float(np.abs(im-ref).mean())
            cur=list(v);best=await cost(cur);c0=best
            steps={4:[2,1,.5,.25,.1],3:[2,1,.5,.25,.1],1:[max(.5,cur[1]*.03),cur[1]*.012,cur[1]*.005],2:[.3,.1,.04]}
            for rnd in range(3):
                for idx in ((4,3) if LOCK else (4,3,1,2,4,3)):
                    for st in steps[idx]:
                        imp=True
                        while imp:
                            imp=False
                            for sg in (1,-1):
                                tr=list(cur);tr[idx]=round(tr[idx]+sg*st,3)
                                c=await cost(tr)
                                if c<best-1e-4:best=c;cur=tr;imp=True;break
            await cost(cur);spec['txt'][id]=cur
            print(f"{id:9s} {c0:6.2f} -> {best:6.2f}  size {v[1]}->{cur[1]} ls {v[2]}->{cur[2]} x {v[3]}->{cur[3]} base {v[4]}->{cur[4]}",flush=True)
        await b.close()
    json.dump(spec,open('spec.json','w'),indent=1)
asyncio.run(main(sys.argv[1:] or None))
