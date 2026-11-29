import json
D=json.load(open('aedata.json')); F=D['frames']; L=D['layout']; N=len(F); FPS=30
def r(v,d=2): return round(v,d)
def keys(vals):
    """keep a key only where the value changes (plus its neighbours), so held stretches stay held"""
    idx=[i for i in range(N) if i==0 or i==N-1 or vals[i]!=vals[i-1] or vals[i]!=vals[i+1]] if N>1 else [0]
    if all(vals[i]==vals[0] for i in range(N)): idx=[0]
    return idx
def track(vals): 
    idx=keys(vals); return {'t':idx,'v':[vals[i] for i in idx]}
nc=[sum(p[0] for p in f['nose'])/60 if f['nose'] else None for f in F]
noseC=[next(( [sum(p[0] for p in g['nose'])/len(g['nose']), sum(p[1] for p in g['nose'])/len(g['nose'])] for g in F if g['nose']))]
def nose(f):
    if f['nose']: return [[r(x,1),r(y,1)] for x,y in f['nose']]
    return None
# nose: degenerate at the nearest frame's centre when absent
noses=[]
for i,f in enumerate(F):
    if f['nose']: noses.append([[r(x,1),r(y,1)] for x,y in f['nose']])
    else:
        j=min((k for k in range(N) if F[k]['nose']),key=lambda k:abs(k-i)); g=F[j]['nose']
        cx=sum(p[0] for p in g)/len(g); cy=sum(p[1] for p in g)/len(g); noses.append([[r(cx,1),r(cy,1)]]*len(g))
def lid(key):
    paths=[];op=[]
    last=None
    for f in F:
        v=f[key]
        if v: last=v
    cur=last
    for f in F:
        v=f[key]
        if v: cur=v; op.append(100)
        else: op.append(0)
        x0,y0,cx,cy,x1,y1=cur
        paths.append([[r(x0,1),r(y0,1)],[r(x1,1),r(y1,1)],[r((cx-x0)*2/3,2),r((cy-y0)*2/3,2)],[r((cx-x1)*2/3,2),r((cy-y1)*2/3,2)]])
    return track(paths),track(op)
lp1,lo1=lid('lid'); lp2,lo2=lid('lid2')
out={
 'fps':FPS,'frames':N,
 'dog':track([[[r(x,1),r(y,1)] for x,y in f['dog']] for f in F]),
 'nose':track(noses),
 'eyePos':track([[r(f['eye'][0],1),r(f['eye'][1],1)] for f in F]),
 'eyeSize':track([[r(f['eye'][2]*2,1),r(f['eye'][3]*2 if f['eye'][2]>0 else 0,1)] for f in F]),
 'lid1':lp1,'lid1Op':lo1,'lid2':lp2,'lid2Op':lo2,
 'dots':[track([[r(f['bubs'][k][0],1),r(f['bubs'][k][1],1)] for f in F]) for k in range(3)],
 'scale':track([[r(f['scale']*100,2),r(f['scale']*100,2)] for f in F]),
 'tagOp':track([r(f['tag']*100,1) for f in F]),
 'letters':[], 'tag':L['tag'],
}
base=[503.9,613.6]
for li,line in enumerate(L['lines']):
    n=len(line['letters'])
    for i,lt in enumerate(line['letters']):
        lead=(i==n-1)
        ax=lt['w'] if lead else 0
        out['letters'].append({'ch':lt['ch'],'size':line['size'],'lead':lead,'anchor':[ax,0],
          'pos':track([[r(lt['x']+ax+f['letters'][li][i][1],2),base[li]] for f in F]),
          'op':track([r(f['letters'][li][i][0]*100,1) for f in F]),
          'sx':track([[r(f['letters'][li][i][2]*100,2),100] for f in F]),
          'blur':track([r(f['letters'][li][i][3]*2.5,2) for f in F])})
data=json.dumps(out,separators=(',',':'))
jsx=open('template.jsx').read().replace('__DATA__',data)
open('../after-effects/build-dog-logo-reveal.jsx','w').write(jsx)
print(len(jsx),'bytes; dog keys',len(out['dog']['t']),'letters',len(out['letters']))
