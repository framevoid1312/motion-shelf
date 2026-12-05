import sys,cv2,numpy as np
n=int(sys.argv[1]);thr=int(sys.argv[2]) if len(sys.argv)>2 else 40
im=cv2.imread(f'full/{n+1:04d}.jpg');g=im.max(axis=2)
m=(g>thr).astype(np.uint8)
k,lab,st,cen=cv2.connectedComponentsWithStats(m,8)
for i in np.argsort(-st[:,4])[1:16]:
    x,y,w,h,a=st[i]
    if a<30: continue
    print(f'comp bbox x{x}-{x+w} y{y}-{y+h} c({x+w/2:.0f},{y+h/2:.0f}) w{w} h{h} area{a}')
