import json,numpy as np
from PIL import Image
from scipy import ndimage as nd
i='clowngirl';A=json.load(open(f'n/{i}.json'));B=json.load(open(f'g/{i}.json'))
bad=[k for k in A['frames'] if (A['frames'][k]['frame']['w'],A['frames'][k]['frame']['h'])!=(B['frames'][k]['frame']['w'],B['frames'][k]['frame']['h'])]
print('mismatch',bad[:5],len(bad))
N=np.asarray(Image.open(f'n/{i}_lossless.webp').convert('RGBA')).copy();G=np.asarray(Image.open(f'g/{i}_lossless.webp').convert('RGBA'))
out=N.copy();tot=0
for k,v in A['frames'].items():
    ra=v['frame'];rb=B['frames'][k]['frame'];an=v['anchor'];ag=B['frames'][k]['anchor']
    dx=round(an['x']-ag['x']);dy=round(an['y']-ag['y'])
    gfull=G[rb['y']:rb['y']+rb['h'],rb['x']:rb['x']+rb['w']]
    g=np.zeros((ra['h'],ra['w'],4),np.uint8)
    # place gfull at offset (dx,dy) inside the N frame box
    sx0=max(0,-dx);sy0=max(0,-dy);tx0=max(0,dx);ty0=max(0,dy)
    w=min(gfull.shape[1]-sx0,ra['w']-tx0);h=min(gfull.shape[0]-sy0,ra['h']-ty0)
    if w>0 and h>0:g[ty0:ty0+h,tx0:tx0+w]=gfull[sy0:sy0+h,sx0:sx0+w];gi=g.astype(int);r,gg,b,a=gi[...,0],gi[...,1],gi[...,2],gi[...,3]
    solid=nd.binary_erosion(a>=200,iterations=2)
    bright=(gg>r+12)&(gg>b+15)&(gg<=250)&(r<=0.92*gg)&(b>=0.21*gg)&(b<=0.7*gg)
    dark=(gg<110)&(gg>r+20)&(gg>b+8)&(b<=0.75*gg)
    m=solid&(bright|dark)&(gg<=200)&((gg-np.maximum(r,b))<=80)
    if '_special_' in k:
        yy=np.arange(m.shape[0])[:,None]<0.28*m.shape[0];m=m&yy
    o=out[ra['y']:ra['y']+ra['h'],ra['x']:ra['x']+ra['w']];o[m]=g[m];tot+=m.sum()
Image.fromarray(out).save(f'{i}_lossless.webp',lossless=True,quality=100,method=6,exact=True)
Image.fromarray(out).save(f'{i}_q95.webp',quality=95,method=6,alpha_quality=100)
json.dump(A,open(f'{i}.json','w'));print('pixels from green-art build:',int(tot))
