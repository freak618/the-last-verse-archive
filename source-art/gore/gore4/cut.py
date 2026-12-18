import numpy as np,json,sys
from PIL import Image
from scipy import ndimage as nd
im=Image.open('sheet_big.png').convert('RGB');a=np.asarray(im).astype(np.float32)
mn=a.min(2);mx=a.max(2)
white=(mn>228)&(mx-mn<22)
lab,n=nd.label(white);border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
bgm=np.isin(lab,list(border))
# enclosed pure-white holes (pelvis openings, gaps between ribs) are background too
pw=(mn>238)&(mx-mn<14);lh,nh=nd.label(pw&~bgm);hs=nd.sum(pw,lh,range(1,nh+1))
big=[i+1 for i,v in enumerate(hs) if v>30];bgm|=nd.binary_dilation(np.isin(lh,big),iterations=1)&white
fg=~bgm;fg=nd.binary_opening(fg,iterations=1)
core=nd.binary_erosion(fg,iterations=3);ring=fg&~core
al=np.clip((255-mn)/110,0,1);alpha=np.where(core,1.0,np.where(ring,al,0))
rgb=np.where(alpha[...,None]>0.02,(a-(1-alpha[...,None])*255)/np.maximum(alpha[...,None],0.02),0).clip(0,255)
A=np.dstack([rgb,alpha*255]).astype(np.uint8)
lab2,n2=nd.label(fg);sizes=nd.sum(fg,lab2,range(1,n2+1));H,W=fg.shape
cells={}
for i,s in enumerate(sizes,1):
    if s<60:continue
    ys,xs=np.nonzero(lab2==i);r,c=int(ys.mean()/(H/2)),int(xs.mean()/(W/4));cells.setdefault((r,c),[]).append((i,int(s)))
SPEC=json.loads(sys.argv[1]);TW=json.loads(sys.argv[2])
out={}
for key,name in SPEC.items():
    r,c,mode=key.split(',');cl=sorted(cells[(int(r),int(c))],key=lambda x:-x[1])
    groups=[[x[0]] for x in cl] if mode=='split' else [[x[0] for x in cl if x[1]>=.04*cl[0][1]]]
    names=[name] if mode!='split' else [f'{name}{j+1}' for j in range(len(groups))]
    for ids,nm in zip(groups,names):
        if mode=='split' and len(ids)==1 and sizes[ids[0]-1]<.2*cl[0][1]:continue
        m=np.isin(lab2,ids);ys,xs=np.nonzero(m);x0,y0,x1,y1=xs.min()-3,ys.min()-3,xs.max()+4,ys.max()+4
        sub=A[y0:y1,x0:x1].copy();keep=nd.binary_dilation(np.isin(lab2[y0:y1,x0:x1],ids),iterations=2);sub[...,3]=np.where(keep,sub[...,3],0)
        p=Image.fromarray(sub,'RGBA');w=TW.get(nm,TW.get(name,100));h=max(2,round(p.height*w/p.width))
        f=np.asarray(p).astype(np.float32);a1=f[...,3:4]/255;pm=np.concatenate([f[...,:3]*a1,f[...,3:4]],2)
        q=np.asarray(Image.fromarray(pm.clip(0,255).astype(np.uint8),'RGBA').resize((w,h),Image.LANCZOS)).astype(np.float32)
        a2=q[...,3:4]/255;rgb2=np.where(a2>0,q[...,:3]/np.maximum(a2,1e-3),0);q=np.concatenate([rgb2,q[...,3:4]],2)
        alq=q[...,3];solid=alq>140;rg=solid&~nd.binary_erosion(solid,iterations=1);soft=(alq>0)&~solid;ink=np.array([42,14,14],np.float32)
        q[soft,:3]=ink;q[rg,:3]=q[rg,:3]*.15+ink*.85
        out[nm]=Image.fromarray(q.clip(0,255).astype(np.uint8),'RGBA');out[nm].save(f'p_{nm}.png')
Wd=sum(v.width+10 for v in out.values());Hd=max(v.height for v in out.values())
S=Image.new('RGBA',(Wd,Hd+10),(40,40,48,255));x=0
for v in out.values():S.alpha_composite(v,(x,5));x+=v.width+10
S.convert('RGB').resize((Wd*2,(Hd+10)*2)).save('preview.jpg',quality=90);print({k:v.size for k,v in out.items()})
