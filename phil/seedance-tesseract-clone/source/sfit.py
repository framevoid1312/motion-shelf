import asyncio,json,math,sys,cv2,numpy as np
from playwright.async_api import async_playwright
import render
from lib import ref
CL='abcdefghjkmnpqrstuvwxyz';CU='ABCDEFGHJKMNPQRSTUVWXYZ0123456789';TH=[18,33,46,57,66,73,80,87,94]
def gch(c,i,k):
    if c.islower():
        u=i+2*k;w=sum(1 for t in TH if u>=t);return CL[(3+7*k+17*i+14*i*k+9*w)%23]
    return CU[(10+7*i+3*i*k)%33]
def mk(tg,L,R,k):
    L=max(0,min(len(tg),L));R=max(0,min(L,R))
    return ''.join(c if (i<R or not c.isalnum()) else gch(c,i,max(0,k)) for i,c in enumerate(tg[:L]))
async def main(only):
    sp=json.load(open('spec.json'));t=sp['time'];H=4/3
    TASKS=['word-by-word transcription','cut dead air','split a-roll + screen','motion graphic b-roll from your refs','build titles','key greenscreen','color grade','mix to YouTube loudness','render 4K']
    E=[('s1h1',"i don't think you understand",t['s1']['h1'],150),('s1h2',"what's happening with",t['s1']['h2'],150),('s1now','right now.',t['s1']['now'],150),
       ('s2tag','30-SECOND AD · MADE WITH SEEDANCE',t['s2']['tag'],300),('s2sub1','imperceptible as AI',[269.75,10.67,1.5],300),('s2sub2','to boomers.',[273.9,5.33,1.5],300),
       ('s3h1','give it an example video.',t['s3']['h1'],470),('s3mO0','TYPE   Outfit 600',t['s3']['meta'][0],470),('s3mO1','COLOR  #FF7700',t['s3']['meta'][1],470),('s3mO2','EASE   expo out',t['s3']['meta'][2],470),
       ('s4h1','then mirage tesseract',t['s4']['h1'],710),('s4h2','edits the whole thing.',t['s4']['h2'],710)]+\
      [(f's4l{k}',TASKS[k],[t['s4']['rowS'][k],t['s4']['labV'],t['s4']['labLag']],710) for k in range(9)]+\
      [('s5h2','finished cuts back.',t['s5']['h2'],870),('s6h1','paying a human',t['s6']['h1'],1010),('s6h2','for this?',t['s6']['h2'],1010)]
    ov=t['ovr']
    async with async_playwright() as p:
        b,pg=await render.page(p,1);await pg.evaluate('__render(0)')
        for id,tg,(s,v,lag),ff in E:
            if only and id not in only: continue
            await pg.evaluate(f"__spec.time.ovr['{id}']=undefined;__render({ff}/30)")
            bb=await pg.evaluate(f"(()=>{{const e=__tx['{id}'];e.textContent={json.dumps(tg)};e._t=null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}})()")
            x0=max(0,int(bb[0])-3);y0=max(0,int(bb[1])-2);x1=min(640,int(bb[2])+4);y1=min(800,int(bb[3])+2);clip=dict(x=x0,y=y0,width=x1-x0,height=y1-y0)
            n=len(tg);f0=int(math.floor(s));fend=int(math.ceil(s+lag+n/v))+4;table=[];Rprev=0
            wide=id.startswith('s2sub')
            for f in range(f0,fend+1):
                j=f-s;R_=cv2.GaussianBlur(ref(f)[y0:y1,x0:x1],(0,0),.6)
                await pg.evaluate(f'__render({f}/30)')
                async def cost(st):
                    await pg.evaluate(f"(()=>{{const e=__tx['{id}'];e.textContent={json.dumps(st)};e._t=null}})()")
                    im=cv2.imdecode(np.frombuffer(await pg.screenshot(clip=clip,type='png'),np.uint8),1).astype(np.float32)
                    return float(np.abs(cv2.GaussianBlur(im,(0,0),.6)-R_).mean())
                L0=min(n,int(math.floor(j*v+1e-9))+1) if j>=0 else 0;R0=min(n,int(math.floor((j-lag)*v+1e-9))+1) if j>=lag else 0;k0=int(math.floor(max(0,j)/1.5+1e-9))
                rng=range(-6,7) if wide else range(-2,3)
                cache={}
                async def c(L,R,k):
                    st=mk(tg,L,R,k)
                    if st not in cache: cache[st]=await cost(st)
                    return cache[st],st
                bL=L0;best=(await c(L0,R0,k0))
                for rnd in range(2):
                    for d in rng:
                        r=await c(L0+d,min(best[2] if len(best)>2 else R0, L0+d) if False else R0,k0)
                    # coordinate search
                    cur=[L0,max(R0,0),k0];bc=(await c(*cur))[0]
                    for it in range(2):
                        for ax,ds in ((0,rng),(1,rng),(2,(-1,0,1))):
                            for d in ds:
                                tr=list(cur);tr[ax]=cur[ax]+d
                                if tr[1]<Rprev and ax==1: continue
                                cc=(await c(*tr))[0]
                                if cc<bc-1e-3: bc=cc;cur=tr
                    break
                st=mk(tg,*cur);Rprev=max(Rprev,min(cur[1],len(tg)) if st[:cur[1]]==tg[:cur[1]] else Rprev)
                if not table or table[-1][1]!=st: table.append([f,st])
            ov[id]=table;print(id,table[:6],'...',table[-2:],flush=True)
            json.dump(sp,open('spec.json','w'),indent=1)
        await b.close()
asyncio.run(main(sys.argv[1:]))
