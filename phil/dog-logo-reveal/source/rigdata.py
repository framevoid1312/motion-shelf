import cv2, numpy as np, json
from trace import contours
from scipy.ndimage import gaussian_filter1d
def resample(p,n):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[p,p[:1]],axis=0).T))]; t=np.linspace(0,d[-1],n,endpoint=False)
    q=np.r_[p,p[:1]]; return np.c_[np.interp(t,d,q[:,0]),np.interp(t,d,q[:,1])]
def prep(i,n=420,sig=1.2):
    cs,_,_=contours(i)
    big=max([c for c in cs if not c['hole']],key=lambda c:c['area'])
    p=big['pts']; p=np.c_[gaussian_filter1d(p[:,0],9,mode="wrap"),gaussian_filter1d(p[:,1],9,mode="wrap")]
    p=resample(p,n)
    holes=[resample(np.c_[gaussian_filter1d(c['pts'][:,0],8,mode='wrap'),gaussian_filter1d(c['pts'][:,1],8,mode='wrap')],60) for c in cs if c['hole']]
    return p,holes
def tips(p,want):
    cont=(p*64).astype(np.int32).reshape(-1,1,2)
    hull=cv2.convexHull(cont,returnPoints=False)
    df=cv2.convexityDefects(cont,hull).reshape(-1,4)
    out=sorted([(float(d[3])/256/64,int(d[2])) for d in df],reverse=True)
    return out[:want]
def ear_run(p,T,side):
    n=len(p); yT=p[T,1]
    # direction whose wall is on the ear side
    step=1 if side*(p[(T+12)%n,0]-p[(T-12)%n,0])>0 else -1
    run=[T]; i=T; low=False
    while True:
        i=(i+step)%n; run.append(i)
        if p[i,1]>yT+35: low=True
        if low and p[i,1]<=yT-4: break
        if len(run)>n//2: break
    ys=p[run,1]; yb=ys.max()
    w=np.clip((ys-yT)/(yb-yT)*1.12,0,1); w=w*w*(3-2*w)
    A=p[run[-1]]
    return run,w,[float((p[T,0]+A[0])/2),float(yT)],float(yb-yT)
data={}
p,h=prep(0); t=tips(p,6); print('profile defects',[(round(d,1),i,p[i].round(1).tolist()) for d,i in t])
T=[i for d,i in t if -30<p[i,0]<10 and p[i,1]<10][0]
run,w,piv,ln=ear_run(p,T,-1)
W=np.zeros(len(p)); W[run]=w
eye=h[0]
data['profile']=dict(pts=p.round(2).tolist(),w=W.round(3).tolist(),pivot=piv,len=ln,eye=[float(eye[:,0].mean()),float(eye[:,1].mean()),7.3],tip=float(p[:,0].max()),top=float(p[:,1].min()))
print('profile tip',T,p[T],'pivot',piv,'len',ln,'run',len(run))
p4,h4=prep(4); t4=tips(p4,8); print('front defects',[(round(d,1),i,p4[i].round(1).tolist()) for d,i in t4])
cand=[i for d,i in t4 if p4[i,1]<25 and 15<abs(p4[i,0])<45]
TL=[i for i in cand if p4[i,0]<0][0]; TR=[i for i in cand if p4[i,0]>0][0]
rl,wl,pl,ll=ear_run(p4,TL,-1); rr,wr,pr,lr=ear_run(p4,TR,1)
WL=np.zeros(len(p4)); WL[rl]=wl; WR=np.zeros(len(p4)); WR[rr]=wr
data['front']=dict(pts=p4.round(2).tolist(),wl=WL.round(3).tolist(),wr=WR.round(3).tolist(),pl=pl,pr=pr,holes=[x.round(2).tolist() for x in h4],top=float(p4[:,1].min()))
print('front pivots',pl,pr,ll,lr)
json.dump(data,open('dog.json','w'),separators=(',',':'))
# debug
img=np.zeros((500,1000,3),np.uint8)
for k,(P,Ws) in enumerate([(p,[W]),(p4,[WL,WR])]):
    q=((P+[130,130])*1.9+[k*500,0]).astype(np.int32)
    cv2.fillPoly(img,[q],(255,255,255))
    for Wk in Ws:
        for (x,y),ww in zip(q,Wk):
            if ww>0: cv2.circle(img,(int(x),int(y)),2,(0,int(255*(1-ww)),255),-1)
cv2.imwrite('/tmp/rigdbg.png',img)
import os; print(os.path.getsize('dog.json'))
