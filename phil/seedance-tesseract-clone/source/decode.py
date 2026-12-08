import asyncio,json,sys,cv2,numpy as np,os
from playwright.async_api import async_playwright
import render
from lib import ref
LO='abcdefghijklmnopqrstuvwxyz';UP='ABCDEFGHIJKLMNOPQRSTUVWXYZ';DG='0123456789';PU=".,'?+-·#$/:_"
JS_SETUP="""()=>{const s=document.getElementById('stage');const c=document.createElement('div');c.id='cand';
c.style.cssText='position:absolute;left:0;top:0;width:640px;background:#F2F0EA;z-index:99';s.style.overflow='visible';s.style.height='auto';document.getElementById('wrap').style.overflow='visible';s.append(c);
window.__cand=(id,prefix,cands,H)=>{const e=__tx[id],cs=getComputedStyle(e);c.innerHTML='';c.style.height=(H*(cands.length+1))+'px';const out=[];
 const mk=(txt,j)=>{const d=document.createElement('div');d.className='t';d.style.font=cs.font;d.style.letterSpacing=cs.letterSpacing;d.style.color=cs.color;d.style.left=cs.left;d.style.top=(j*H+8)+'px';d.textContent=txt;c.append(d);return d};
 const p=mk(prefix,0);const pw=p.getBoundingClientRect().width;
 cands.forEach((k,j)=>{const d=mk(prefix+k,j+1);out.push(d.getBoundingClientRect().width)});return [pw,out,parseFloat(cs.left),parseFloat(cs.top),parseFloat(cs.fontSize)]}}"""
async def decode(pg,id,target,frames,log=True):
    res={}
    sp=json.load(open('spec.json'))['txt'][id];size=sp[1];H=int(size*1.45)+10
    await pg.evaluate('__render(%d/30)'%frames[-1])
    for n in frames:
        rf=ref(n);s='';done=False
        while not done and len(s)<len(target):
            i=len(s);tc=target[i]
            if not tc.isalnum():
                # punctuation/space kept: check there is ink right of here
                pw,_,left,top,fs=await pg.evaluate('([a,b,c,d])=>__cand(a,b,c,d)',[id,s,[tc],H])
                y0=int(top-2);y1=int(top+fs*1.3);x0=int(left+pw)
                inkr=np.abs(rf[y0:y1,x0:x0+int(fs*1.6)]-np.array([234,240,242])).sum(2)
                if (inkr>120).sum()<3 and tc==' ': done=True;break
                if tc!=' ' and (inkr>120).sum()<2: done=True;break
                s+=tc;continue
            groups=[list(dict.fromkeys([tc]+list(LO if tc.islower() else UP+DG if (tc.isupper() or id in MONOUP) else DG)))+[''], list(UP+DG+LO)]
            if id=='s2price': groups=[list(DG)+['']]
            best=None
            for gi,cands in enumerate(groups):
                pw,ws,left,top,fs=await pg.evaluate('([a,b,c,d])=>__cand(a,b,c,d)',[id,s,cands,H])
                png=await pg.screenshot(clip=dict(x=0,y=0,width=640,height=H*(len(cands)+1)),type='png')
                im=cv2.imdecode(np.frombuffer(png,np.uint8),1).astype(np.float32)
                x0=max(0,int(left+pw)-1);x1=min(640,int(left+max(ws))+2);y0=max(0,int(top)-3);hh=int(fs*1.3)+6
                R=rf[y0:y0+hh,x0:x1]
                costs=[]
                for j,c in enumerate(cands):
                    yy=(j+1)*H+8-3;C=im[yy:yy+hh,x0:x1]
                    # compare only up to this candidate's own right edge (+1), rest: ref ink in the next 2px counts against empty
                    xe=int(left+ws[j])+1-x0 if c else min(R.shape[1],int(np.median(ws)-pw)+1)
                    costs.append(float(np.abs(cv2.GaussianBlur(C,(0,0),.7)-cv2.GaussianBlur(R,(0,0),.7))[:,:max(2,xe)].sum())/max(2,xe))
                j=int(np.argmin(costs))
                if best is None or costs[j]<best[0]: best=(costs[j],cands[j],sorted(costs)[1]-costs[j] if len(costs)>1 else 0)
                if best[0]<THR*hh/60: break
            if best[1]=='': done=True
            else: s+=best[1]
        res[n]=s
        if log: print(n,repr(s),flush=True)
    return res
MONOUP={'s2tag'};THR=float(os.environ.get('THR','900'))
async def main(jobs,out):
    allr=json.load(open(out)) if os.path.exists(out) else {}
    async with async_playwright() as p:
        b,pg=await render.page(p)
        await pg.set_viewport_size({'width':640,'height':14000})
        await pg.evaluate('__render(0)');await pg.evaluate(JS_SETUP)
        for id,target,a,bb in jobs:
            print('==',id,target,flush=True)
            r={};hit=0
            for n in range(a,bb):
                d=await decode(pg,id,target,[n]);r.update(d)
                hit=hit+1 if d[n]==target else 0
                if hit>=3 and id!='s2price':break
            allr[id]={str(k):v for k,v in r.items()};json.dump(allr,open(out,'w'),indent=0)
        await b.close()
if __name__=='__main__':
    jobs=json.loads(sys.argv[1]);asyncio.run(main(jobs,'scr.json'))
