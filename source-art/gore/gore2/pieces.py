import numpy as np,json
from PIL import Image
from scipy import ndimage as nd
lab=np.load('lab.npy');cells={tuple(map(int,k.split(','))):v for k,v in json.load(open('cells.json')).items()}
A=np.asarray(Image.open('cut.png'))
def piece(ids,pad=3):
    m=np.isin(lab,ids);ys,xs=np.nonzero(m);x0,y0,x1,y1=xs.min()-pad,ys.min()-pad,xs.max()+pad+1,ys.max()+pad+1
    sub=A[y0:y1,x0:x1].copy();keep=nd.binary_dilation(np.isin(lab[y0:y1,x0:x1],ids),iterations=2);sub[...,3]=np.where(keep,sub[...,3],0)
    return Image.fromarray(sub,'RGBA')
def big(c,n=1):return [x[0] for x in sorted(cells[c],key=lambda x:-x[1])[:n]]
P={'skulltop':piece(big((0,0))),'skullface':piece(big((0,1)))}
for i,s in enumerate(sorted(cells[(0,2)],key=lambda x:-x[1])[:4]):P[f'shard{i+1}']=piece([s[0]])
P.update(brain2=piece(big((0,3))),neckstump=piece(big((1,0))),torsocut=piece(big((1,1))),fleshstrip=piece(big((1,2))),fleshchunk=piece(big((1,3))),
 splinters=piece([x[0] for x in cells[(2,0)]]),gutcoil=piece(big((2,1))),hand=piece(big((2,2))),stomach=piece(big((2,3))))
TW={'skulltop':86,'skullface':88,'shard1':40,'shard2':38,'shard3':36,'shard4':24,'brain2':92,'neckstump':80,'torsocut':120,'fleshstrip':130,'fleshchunk':100,'splinters':150,'gutcoil':104,'hand':96,'stomach':90}
out={}
for k,im in P.items():
    w=TW[k];h=max(2,round(im.height*w/im.width))
    a=np.asarray(im).astype(np.float32);al=a[...,3:4]/255;pm=np.concatenate([a[...,:3]*al,a[...,3:4]],2)
    r=np.asarray(Image.fromarray(pm.clip(0,255).astype(np.uint8),'RGBA').resize((w,h),Image.LANCZOS)).astype(np.float32)
    al2=r[...,3:4]/255;rgb=np.where(al2>0,r[...,:3]/np.maximum(al2,1e-3),0)
    out[k]=Image.fromarray(np.concatenate([rgb,r[...,3:4]],2).clip(0,255).astype(np.uint8),'RGBA');out[k].save(f'p_{k}.png')
W=sum(v.width+10 for v in out.values());H=max(v.height for v in out.values())
S=Image.new('RGBA',(W,H+10),(40,40,48,255));x=0
for v in out.values():S.alpha_composite(v,(x,5));x+=v.width+10
S.convert('RGB').resize((W*2,(H+10)*2)).save('preview.jpg',quality=90)
# ink the edge: semi-transparent and outermost pixels become dark outline colour (kills the light halo)
for k in list(out):
    a=np.asarray(out[k]).astype(np.float32).copy();al=a[...,3]
    solid=al>140;ring=solid&~nd.binary_erosion(solid,iterations=1)
    soft=(al>0)&~solid
    ink=np.array([42,14,14],np.float32)
    for m,f in [(soft,1.0),(ring,.85)]:
        a[m,:3]=a[m,:3]*(1-f)+ink*f
    out[k]=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA');out[k].save(f'p_{k}.png')
W=sum(v.width+10 for v in out.values());H=max(v.height for v in out.values())
S=Image.new('RGBA',(W,H+10),(40,40,48,255));x=0
for v in out.values():S.alpha_composite(v,(x,5));x+=v.width+10
S.convert('RGB').resize((W*2,(H+10)*2)).save('preview.jpg',quality=90)
