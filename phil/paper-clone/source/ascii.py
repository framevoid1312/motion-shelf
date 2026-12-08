import cv2,numpy as np,json
CW,RH,X0,Y0=6.17,24.55,0.0,1.2
cols=int((1080-X0)//CW); rows=int((1080-Y0)//RH)
RAMP=' -:=+*omg'
cap=cv2.VideoCapture('work/source.mp4')
out={}
for fr in range(810,1290,2):
    cap.set(cv2.CAP_PROP_POS_FRAMES,fr); ok,f=cap.read()
    if not ok: break
    g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY).astype(np.float32)
    hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV)
    dark=fr<1080
    bg=10.0 if dark else 229.0
    d=np.abs(g-bg)
    fg=(d>150)|(hsv[:,:,1]>70)          # solid text, white type, coloured UI
    fg=cv2.dilate(fg.astype(np.uint8),np.ones((9,9),np.uint8))>0
    d[fg]=0
    rp=d.mean(axis=1)
    ph=max(range(0,25),key=lambda p: sum(rp[int(p+r*RH):int(p+r*RH)+13].sum() for r in range(rows)))
    lines=[]
    for r in range(rows):
        y=int(ph+r*RH); band=d[y:y+13]
        row=[]
        for c in range(cols):
            x=int(X0+c*CW); v=band[:,x:x+6].mean()*(1.45 if dark else 3.0)
            if fg[y:y+13,x:x+6].mean()>0.5: row.append(' '); continue
            # thresholds tuned to the reference's glyph contrast
            k=0 if v<6 else 1 if v<10 else 2 if v<14 else 3 if v<18 else 4 if v<22 else 5 if v<27 else 6 if v<32 else 7 if v<37 else 8 if v<42 else 9
            row.append('paper'[c%5] if k==9 else RAMP[k])
        lines.append(''.join(row).rstrip())
    out[fr]=['\n'.join(lines).rstrip(),ph]
json.dump(dict(cw=CW,rh=RH,x0=X0,y0=Y0,cols=cols,rows=rows,frames=out),open('ascii.json','w'))
print(len(out), sum(len(v) for v in out.values()))
