#!/usr/bin/env python3
"""Cut a fighter's select-screen picture out of its background: a white/near-white background, or a PNG that is already transparent.
  python3 cut_portrait.py picture.jpg stand.png      (writes stand.png, plus stand_pv.png on a dark background to check)
"""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as ndi
src,dst=sys.argv[1],sys.argv[2]
im=Image.open(src);a=np.array(im.convert('RGBA'))
if a[...,3].min()<10:                     # already transparent: keep the main figure only
    alpha=a[...,3].copy();rgb=a[...,:3].astype(float)
else:
    c=a[...,:3].astype(int);mn=c.min(-1);mx=c.max(-1)
    lab,n=ndi.label((mn>215)&((mx-mn)<30))
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(border));soft=(mn>185)&((mx-mn)<45)
    for _ in range(3):bg=bg|(ndi.binary_dilation(bg)&soft)
    alpha=ndi.gaussian_filter(np.where(bg,0,255).astype(float),0.7).clip(0,255).astype(np.uint8);alpha[bg&~ndi.binary_dilation(~bg,iterations=1)]=0
    k=alpha/255.0;rgb=c.astype(float);e=(k>0)&(k<1);rgb[e]=(rgb[e]-(1-k[e])[:,None]*255)/np.maximum(k[e],0.05)[:,None]
fg=alpha>40;l2,n2=ndi.label(ndi.binary_dilation(fg,iterations=2));sz=ndi.sum(fg,l2,range(1,n2+1))
keep=np.zeros(n2+1,bool);keep[1:]=sz>=sz.max()*0.02;alpha[~keep[l2]]=0
out=Image.fromarray(np.dstack([rgb.clip(0,255).astype(np.uint8),alpha]),'RGBA');ys,xs=np.where(alpha>40)
out=out.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1));out.save(dst)
pv=Image.new('RGBA',out.size,(40,36,44,255));pv.alpha_composite(out);pv.resize((max(1,out.width//3),max(1,out.height//3))).save(dst.rsplit('.',1)[0]+'_pv.png')
print(out.size)
