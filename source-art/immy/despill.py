import json,io,numpy as np
from PIL import Image
from scipy import ndimage as ndi
A=json.load(open('newgirl.json'));F=A['frames']
im=np.array(Image.open('newgirl_lossless.webp').convert('RGBA')).astype(np.float32)
for n,fr in F.items():
    f=fr['frame'];y0,y1,x0,x1=f['y'],f['y']+f['h'],f['x'],f['x']+f['w'];t=im[y0:y1,x0:x1]
    r,g,b,a=t[...,0],t[...,1],t[...,2],t[...,3];lim=np.maximum(r,b)
    t[...,1]=np.where(g>lim,lim+(g-lim)*0.1,g)
    solid=a>250;edge=(a>0)&~ndi.binary_erosion(solid,iterations=3)
    t[...,3]=np.where(edge&((g-lim)>12),a*0.25,a)
    if n.endswith('ultra_3') or '_special_' in n:
        r,g,b,a=t[...,0],t[...,1],t[...,2],t[...,3]
        olive=(a<252)&(g>=0.8*r)&(b<0.65*g)&(r>70)
        t[...,1]=np.where(olive,0.62*r,g)
    im[y0:y1,x0:x1]=t
out=Image.fromarray(im.clip(0,255).astype(np.uint8),'RGBA')
out.save('newgirl_lossless.webp','WEBP',lossless=True,method=4,exact=True)
out.save('newgirl_q95.webp','WEBP',quality=95,method=6,alpha_quality=100,exact=True)
