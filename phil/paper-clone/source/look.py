import cv2,sys
from PIL import Image,ImageDraw
def look(times,out,cols=3,w=540):
    cap=cv2.VideoCapture('work/source.mp4');ims=[]
    for t in times:
        cap.set(cv2.CAP_PROP_POS_FRAMES,round(t*30)); ok,f=cap.read()
        im=Image.fromarray(f[:,:,::-1]).resize((w,w)); d=ImageDraw.Draw(im)
        for k in range(1,10):
            p=k*w//10; d.line([(p,0),(p,w)],fill=(255,0,0),width=1); d.line([(0,p),(w,p)],fill=(255,0,0),width=1)
            d.text((p+2,2),str(k*100),fill=(255,0,0)); d.text((2,p+2),str(k*100),fill=(255,0,0))
        d.rectangle([w-70,w-18,w,w],fill='black'); d.text((w-66,w-15),f'{t:.2f}s',fill='white'); ims.append(im)
    rows=-(-len(ims)//cols); sh=Image.new('RGB',(cols*w,rows*w),'white')
    for i,im in enumerate(ims): sh.paste(im,((i%cols)*w,(i//cols)*w))
    sh.save(out)
if __name__=='__main__':
    look([float(x) for x in sys.argv[2].split(',')],sys.argv[1])
