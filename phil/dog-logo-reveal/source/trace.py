import cv2, numpy as np, json, sys
im=cv2.imread('storyboard.png'); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
TILES={0:(18,24,276),4:(1270,24,280),9:(1270,339,280),3:(956,24,281),2:(642,24,281),7:(643,339,280)}
UP=6
def tile(i):
    x,y,w=TILES[i]; r=w/2; cx=x+r; cy=y+r
    pad=14; x0=int(cx-r-pad); y0=int(cy-r-pad); s=int(2*r+2*pad)
    t=g[y0:y0+s, x0:x0+s]
    t=cv2.resize(t,None,fx=UP,fy=UP,interpolation=cv2.INTER_CUBIC)
    t=cv2.GaussianBlur(t,(0,0),UP*0.6)
    c=(cx-x0)*UP, (cy-y0)*UP, r*UP
    return t,c
def contours(i, shrink=0.955):
    t,(cx,cy,r)=tile(i)
    yy,xx=np.mgrid[0:t.shape[0],0:t.shape[1]]
    disc=((xx-cx)**2+(yy-cy)**2<(r*shrink)**2)
    w=((t>128)&disc).astype(np.uint8)
    cs,h=cv2.findContours(w,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    k=113.6/r
    out=[]
    for c,hh in zip(cs,h[0]):
        a=cv2.contourArea(c)*k*k
        if a<6: continue
        p=(c[:,0,:].astype(float)-[cx,cy])*k
        out.append(dict(area=a,hole=hh[3]>=0,pts=p))
    return out,t,(cx,cy,r)
if __name__=='__main__':
    for i in [0,4,9]:
        cs,t,_=contours(i)
        print('tile',i)
        for c in sorted(cs,key=lambda c:-c['area']):
            p=c['pts']; print('  %s area %7.1f  n %5d  x %.0f..%.0f  y %.0f..%.0f  centroid %.1f,%.1f'%('hole ' if c['hole'] else 'white',c['area'],len(p),p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max(),p[:,0].mean(),p[:,1].mean()))
        cv2.imwrite(f'/tmp/tile{i}.png',cv2.resize(t,None,fx=.5,fy=.5))
