import cv2, numpy as np, json
from rigdata import prep, tips, ear_run   # reuses helpers (module runs its own export first; harmless)
def sm(t): t=np.clip(t,0,1); return t*t*(3-2*t)
def area(p): return 0.5*np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1])
def seg(p,arrs,i0,i1,n,step):
    N=len(p); idx=[i0]
    while idx[-1]!=i1: idx.append((idx[-1]+step)%N)
    q=p[idx]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; t=np.linspace(0,d[-1],n,endpoint=False)
    return np.c_[np.interp(t,d,q[:,0]),np.interp(t,d,q[:,1])],[np.interp(t,d,a[idx]) for a in arrs]
def build(p,L,arrs,counts):
    # L = [BL,TL,S,TH,BR] indices; find direction that visits them in order
    N=len(p)
    def order(step):
        pos=[((i-L[0])*step)%N for i in L]; return pos==sorted(pos)
    step=1 if order(1) else -1
    assert order(step)
    P=[];A=[[] for _ in arrs]
    for a,b,n in zip(L,L[1:]+L[:1],counts):
        q,aa=seg(p,arrs,a,b,n,step); P.append(q)
        for k,x in enumerate(aa): A[k].append(x)
    return np.vstack(P),[np.concatenate(x) for x in A]
counts=[40,130,130,40,20]
# ---------- profile
p,h=prep(0); t=tips(p,6)
T=[i for d,i in t if -30<p[i,0]<10 and p[i,1]<10][0]; TH=[i for d,i in t if p[i,0]>5 and p[i,1]>15][0]
run,w,piv,ln=ear_run(p,T,-1); W=np.zeros(len(p)); W[run]=w; inrun=np.zeros(len(p)); inrun[run]=1
r=np.hypot(p[:,0],p[:,1]); arc=np.where(r>107.6)[0]
BL=arc[np.argmin(p[arc,0])]; BR=arc[np.argmax(p[arc,0])]; S=int(np.argmin(p[:,1]))
k=np.where((p[:,1]<=28)|(inrun>0),1.0,1-sm((p[:,1]-28)/74))
P,(Wp,Kp,Rp)=build(p,[int(BL),T,S,TH,int(BR)],[W,k,r],counts)
eye=h[0]
# ---------- front
f,hf=prep(4); f=f+[4.6,0]; hf=[x+[4.6,0] for x in hf]; t4=tips(f-[4.6,0],8)
cand=[i for d,i in t4 if f[i,1]<25 and 15<abs(f[i,0]-4.6)<45]
TL=[i for i in cand if f[i,0]<4.6][0]; TR=[i for i in cand if f[i,0]>4.6][0]
rl,wl,pl,ll=ear_run(f,TL,-1); rr,wr,pr,lr=ear_run(f,TR,1)
WL=np.zeros(len(f)); WL[rl]=wl; WR=np.zeros(len(f)); WR[rr]=wr; inr=np.zeros(len(f)); inr[rl]=1; inr[rr]=1
rf=np.hypot(f[:,0]-4.6,f[:,1]); arc=np.where(rf>107.6)[0]
BLf=arc[np.argmin(f[arc,0])]; BRf=arc[np.argmax(f[arc,0])]; Sf=int(np.argmin(f[:,1]))
yr=f[:,1]-21; kf=np.where((yr<=28)|(inr>0),1.0,1-sm((yr-28)/74))
F,(WLf,WRf,Kf,Rf)=build(f,[int(BLf),TL,Sf,TR,int(BRf)],[WL,WR,kf,rf],counts)
F[:,1]-=21*Kf; pl=[pl[0],pl[1]-21]; pr=[pr[0],pr[1]-21]
def push(P,R):
    P=P.copy(); m=R>107.3; c=P[m]; n=np.hypot(c[:,0],c[:,1]); P[m]=c*(132/n)[:,None]; return P
P=push(P,Rp); F=push(F,Rf)
if area(P)<0: pass
hs=sorted(hf,key=lambda x:-abs(area(x)))
nose=hs[0]-[0,21]; eyes=sorted([[float(x[:,0].mean()),float(x[:,1].mean()-21)] for x in hs[1:3]])
if np.sign(area(nose))==np.sign(area(P)): nose=nose[::-1]
assert np.sign(area(P))==np.sign(area(F))
data=dict(P=P.round(2).tolist(),F=F.round(2).tolist(),wp=Wp.round(3).tolist(),wl=WLf.round(3).tolist(),wr=WRf.round(3).tolist(),
 kp=Kp.round(3).tolist(),kf=Kf.round(3).tolist(),pivP=piv,pivL=pl,pivR=pr,len=ln,
 eye=[float(eye[:,0].mean()),float(eye[:,1].mean()),7.3],eyeL=eyes[0],eyeR=eyes[1],
 nose=nose.round(2).tolist(),noseC=[float(nose[:,0].mean()),float(nose[:,1].mean())])
json.dump(data,open('dog.json','w'),separators=(',',':'))
print('ok',len(P),len(F),'eyes',eyes,'noseC',data['noseC'],'pivots',piv,pl,pr)
img=np.zeros((330,1650,3),np.uint8)
for j,t in enumerate([0,.25,.5,.75,1]):
    q=(((1-t)*P+t*F)+[130,120])*1.25+[j*330,0]
    cv2.fillPoly(img,[q.astype(np.int32)],(255,255,255))
cv2.imwrite('/tmp/morph.png',img)
