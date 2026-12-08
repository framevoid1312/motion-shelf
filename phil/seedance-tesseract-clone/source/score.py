import sys,cv2,numpy as np,json
def ssim(a,b):
    a=a.astype(np.float32);b=b.astype(np.float32);G=lambda x:cv2.GaussianBlur(x,(11,11),1.5)
    u,v=G(a),G(b);aa=G(a*a)-u*u;bb=G(b*b)-v*v;ab=G(a*b)-u*v
    return float((((2*u*v+6.5025)*(2*ab+58.5225))/((u*u+v*v+6.5025)*(aa+bb+58.5225))).mean())
ref=cv2.VideoCapture('ref.mp4');cl=cv2.VideoCapture(sys.argv[1]);S=[];i=0
while True:
    a,f=ref.read();b,g=cl.read()
    if not a or not b:break
    S.append((ssim(f,g),float(np.abs(f.astype(int)-g.astype(int)).mean())));i+=1
s=np.array([x[0] for x in S]);np.save(sys.argv[1]+'.ssim.npy',s)
B=[0,5.57,11.17,16.07,24.47,29.37,34.7]
print('frames',len(s),'mean',round(s.mean(),4),'min',round(s.min(),4))
for k in range(6):
    seg=s[int(B[k]*30):int(B[k+1]*30)];print('scene',k+1,'mean',round(seg.mean(),4),'min',round(seg.min(),4),'at f',int(B[k]*30)+int(seg.argmin()))
# half-second buckets
print(' '.join(f"{i/2:g}:{s[i*15:(i+1)*15].mean():.2f}" for i in range(len(s)//15+1) if len(s[i*15:(i+1)*15])))
