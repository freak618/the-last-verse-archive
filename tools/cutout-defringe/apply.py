import sys,json,numpy as np;sys.path.insert(0,'/tmp/jt/df')
from defringe import defringe
from PIL import Image
meta=json.load(open('/tmp/jt/cutsmeta.json'))
src={1:'assets/cuts-e00ea38e.webp',2:'assets/cuts2-76433d6b.webp',4:'assets/cutfix-bunghole.webp'}
ims={k:np.array(Image.open(v).convert('RGBA')) for k,v in src.items()}
fr_a={}
for cid,M in meta['chars'].items():
    for k in ['full','upper','lower']:fr_a[M[k]]=M.get('a',1)
tot=0
for fi,a in fr_a.items():
    x,y,w,h=meta['frames'][fi];c=ims[a][y:y+h,x:x+w]
    b,n=defringe(c);b,n2=defringe(b);ims[a][y:y+h,x:x+w]=b;tot+=n+n2
print('removed',tot)
for k,v in ims.items():np.save('/tmp/jt/df/atlas%d.npy'%k,v)
