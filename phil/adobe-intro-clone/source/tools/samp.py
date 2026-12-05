# samp.py FRAME x,y x,y ...  -> hex of brightest pixel in 9x9 window (for strokes) and median 7x7 (for fills)
import sys,cv2,numpy as np
n=int(sys.argv[1]);im=cv2.imread(f'full/{n+1:04d}.jpg')[:,:,::-1]
for a in sys.argv[2:]:
    x,y=map(int,a.split(','));w=im[max(0,y-4):y+5,max(0,x-4):x+5].reshape(-1,3)
    b=w[np.argmax(w.astype(int).sum(1))];m=np.median(im[max(0,y-3):y+4,max(0,x-3):x+4].reshape(-1,3),0).astype(int)
    print(a,'bright #%02x%02x%02x'%tuple(b),' med #%02x%02x%02x'%tuple(m))
