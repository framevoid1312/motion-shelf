import json,numpy as np,sys
from playwright.sync_api import sync_playwright
car=json.load(open('caret.json'))
_pw=None;_pg=None
def page():
    global _pw,_pg
    if _pg is None:
        _pw=sync_playwright().start(); b=_pw.chromium.launch(); _pg=b.new_page(); _pg.set_content('<canvas id=c></canvas>')
    return _pg
def widths(s,font):
    return page().evaluate("([s,f])=>{const c=document.getElementById('c').getContext('2d');c.font=f;const o=[0];for(let i=1;i<=s.length;i++)o.push(c.measureText(s.slice(0,i)).width);return o}",[s,font])
def plateaus(t0,t1):
    xs=[]
    for i in range(int(t0*30),int(t1*30)):
        c=car[i]
        if c: xs.append((i,c[0]))
    # unique plateaus
    out=[]
    for i,x in xs:
        if not out or abs(x-out[-1][1])>2: out.append((i,x))
    return out
def fit(s,t0,t1,family,weight=400,sizes=range(40,400,2),extra=''):
    P=plateaus(t0,t1); best=None
    base=widths(s,f'{extra} {weight} 100px "{family}"')
    for sz in sizes:
        W=np.array(base)*sz/100
        # each plateau maps to nearest prefix width after removing x0: x0 = x - W[n]; choose x0 by median over assumption of monotone n
        # try x0 from first plateau with n in 0..3
        for n0 in range(0,4):
            x0=P[0][1]-W[n0]; err=0; n=n0; ok=True
            for i,x in P[1:]:
                cand=np.argmin(np.abs(W[n:]+x0-x))+n
                err+=abs(W[cand]+x0-x); n=cand
            err/=max(1,len(P)-1)
            if best is None or err<best[0]: best=(err,sz,x0,n0)
    return best,P
if __name__=='__main__':
    s='let the agents go'
    for fam,w in [('Outfit',400),('Inter',400),('Inter Display',400),('Archivo',400),('Plus Jakarta Sans',400)]:
        b,P=fit('let the ',17.0,18.05,fam,w)
        print(fam,w,[round(v,1) for v in b])
    print(P)
