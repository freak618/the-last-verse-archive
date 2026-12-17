import json,numpy as np
from PIL import Image
im=np.array(Image.open('o/evilinbloom_lossless.webp').convert('RGBA')).astype(np.float32)
A=json.load(open('o/evilinbloom.json'));F=A['frames']
glow=set(A['animations']['special']+A['animations']['ultra'])
nh=ng=0
for n,v in F.items():
    f=v['frame'];sl=(slice(f['y'],f['y']+f['h']),slice(f['x'],f['x']+f['w']))
    c=im[sl];r,g,b,a=c[...,0],c[...,1],c[...,2],c[...,3]
    # A) green spill in hair -> brown at same luminance
    m=(a>0)&((g>np.maximum(r,b)+4)|((g>=0.92*r)&(b<0.62*g)&(r<130)))
    L=0.3*r+0.59*g+0.11*b;k=L/0.78
    c[...,0][m]=np.minimum(255,k[m]);c[...,1][m]=np.minimum(255,0.72*k[m]);c[...,2][m]=np.minimum(255,0.5*k[m]);nh+=m.sum()
    if n in glow:
        r,g,b=c[...,0],c[...,1],c[...,2]
        m2=(a>0)&(((a<245)&(r>=g)&(g>0.4*r)&(b<0.5*g)&(r>40))|((g>0.5*r)&(b<0.38*g)&(r>35)))
        R=np.minimum(255,np.maximum(r,g)*1.12)
        c[...,0][m2]=R[m2];c[...,1][m2]=0.26*R[m2];c[...,2][m2]=0.18*R[m2];ng+=m2.sum()
    im[sl]=c
print('hair px',nh,'glow px',ng)
out=Image.fromarray(np.clip(im+.5,0,255).astype(np.uint8),'RGBA')
out.save('m/evilinbloom_lossless.webp',lossless=True,method=4);out.save('m/evilinbloom_q95.webp',quality=95,method=4)
