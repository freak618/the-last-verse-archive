#!/usr/bin/env python3
"""Remove green-screen spill/outline from some moves of a fixed sheet and match their colours to idle (b115, used on Kayspaidz).
Run from the folder holding <id>/<id>_fixed.json and <id>/<id>_fixed_lossless.webp made by rescale_poses.py:  python3 despill_frames.py <id> hit,knockdown,victory"""
import json,sys,io,numpy as np
from PIL import Image
from scipy import ndimage as ndi
fid=sys.argv[1];moves=sys.argv[2].split(',');ref='idle'
A=json.load(open(f'{fid}/{fid}_fixed.json'));im=np.array(Image.open(f'{fid}/{fid}_fixed_lossless.webp').convert('RGBA')).astype(np.float32)
F=A['frames'];an=A['animations']
def box(n):r=F[n]['frame'];return r['y'],r['y']+r['h'],r['x'],r['x']+r['w']
def stats(ns):
    px=[]
    for n in ns:
        y0,y1,x0,x1=box(n);t=im[y0:y1,x0:x1];m=ndi.binary_erosion(t[...,3]>250,iterations=4);px.append(t[m][:,:3])
    p=np.concatenate(px);return p.mean(0),p.std(0)
# clean frames first (green out), then colour-match to idle
targets=[n for mv in moves for n in an[mv]]
for n in targets:
    y0,y1,x0,x1=box(n);t=im[y0:y1,x0:x1];r,g,b,a=t[...,0],t[...,1],t[...,2],t[...,3]
    lim=np.maximum(r,b)
    t[...,1]=np.where(g>lim,lim+(g-lim)*0.15,g)          # pull green spill back to neutral
    solid=a>250;edge=(a>0)&~ndi.binary_erosion(solid,iterations=3)
    greenish=(g-lim)>12
    t[...,3]=np.where(edge&greenish,a*0.25,a)           # fade green fringe pixels at the outline
    im[y0:y1,x0:x1]=t
mi,si=stats(an[ref]);mt,st=stats(targets)
print('idle mean',mi.round(1),'target mean',mt.round(1))
for n in targets:
    y0,y1,x0,x1=box(n);t=im[y0:y1,x0:x1]
    t[...,:3]=np.clip((t[...,:3]-mt)*(si/st)+mi,0,255)
    im[y0:y1,x0:x1]=t
print('after',stats(targets)[0].round(1))
out=Image.fromarray(im.clip(0,255).astype(np.uint8),'RGBA')
out.save(f'{fid}/{fid}_fixed_lossless.webp','WEBP',lossless=True,method=4,exact=True)
b=io.BytesIO();out.save(b,'WEBP',quality=97,method=6,alpha_quality=100,exact=True);open(f'{fid}/{fid}_fixed.webp','wb').write(b.getvalue())
