import numpy as np,cv2
R=np.load('/home/claude/fc/ref.npy',mmap_mode='r')
PAPER=np.array([234,240,242],np.float32)
def ref(n): return R[n].astype(np.float32)
def ink(f,x0,y0,x1,y1): return float(np.abs(f[y0:y1,x0:x1]-PAPER).sum())
