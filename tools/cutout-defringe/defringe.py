import numpy as np
from scipy import ndimage as nd
def defringe(a,band=3,minl=150,gap=70):
    """Remove a thin light halo (sticker outline / leftover white background) that sits
    outside the figure's darker ink line. A pixel in the outer `band` px is removed when it
    is light and clearly lighter than the figure just inside it. White clothing survives
    because the figure inside a white edge is white too."""
    a=a.copy();al=a[...,3];rgb=a[...,:3].astype(np.int32)
    op=al>20
    if not op.any():return a,0
    lum=(rgb[...,0]*30+rgb[...,1]*59+rgb[...,2]*11)//100
    mx=rgb.max(2);mn=rgb.min(2)
    P=band+3;dist=nd.distance_transform_edt(np.pad(op,P))[P:-P,P:-P]
    inner=op&(dist>band+0.5)
    if not inner.any():return a,0
    lsm=nd.uniform_filter(np.where(inner,lum,0).astype(float),5)/np.maximum(nd.uniform_filter(inner.astype(float),5),1e-6)
    _,(iy,ix)=nd.distance_transform_edt(~inner,return_indices=True)
    il=lsm[iy,ix]
    cand=op&(dist<=band+0.5)&(lum>=minl)&((mx-mn)<90)&(lum-il>=gap)
    # only rings that reach the outside edge
    lab,n=nd.label(cand,structure=np.ones((3,3)))
    if n==0:return a,0
    touch=np.zeros(n+1,bool);touch[np.unique(lab[cand&(dist<=1.5)])]=True;touch[0]=False
    rem=touch[lab]
    a[...,3][rem]=0
    newop=a[...,3]>20;edge=newop&nd.binary_dilation(rem)&(dist<=band+1.5)
    a[...,3][edge]=np.minimum(a[...,3][edge],200)
    return a,int(rem.sum())
