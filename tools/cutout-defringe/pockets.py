import numpy as np
from scipy import ndimage as nd
def pockets(a,near=16,dark=140,ringfrac=.6,maxarea=400,minarea=3,ymax=.75,minmean=215,maxsat=16):
    """Pure-white gaps of leftover background trapped between dark strands (long hair) near the
    silhouette edge. Returns (new array, removed component boxes)."""
    a=a.copy();al=a[...,3];rgb=a[...,:3].astype(np.int32);op=al>20
    lum=(rgb[...,0]*30+rgb[...,1]*59+rgb[...,2]*11)//100;sat=rgb.max(2)-rgb.min(2)
    P=near+3;dist=nd.distance_transform_edt(np.pad(op,P))[P:-P,P:-P]
    light=op&(lum>=165)&(sat<40)
    lab,n=nd.label(light,structure=np.ones((3,3)))
    if n==0:return a,[]
    objs=nd.find_objects(lab);out=[];kill=np.zeros_like(op)
    for k in range(1,n+1):
        sl=objs[k-1]
        if sl[0].start>ymax*a.shape[0]:continue
        y0,y1=max(0,sl[0].start-2),sl[0].stop+2;x0,x1=max(0,sl[1].start-2),sl[1].stop+2
        reg=(lab[y0:y1,x0:x1]==k);area=reg.sum()
        if area<minarea or area>maxarea:continue
        if dist[y0:y1,x0:x1][reg].min()>near:continue
        L=lum[y0:y1,x0:x1][reg];S=sat[y0:y1,x0:x1][reg]
        if L.mean()<minmean or S.mean()>maxsat:continue
        ring=nd.binary_dilation(reg,iterations=2)&~reg
        rl=lum[y0:y1,x0:x1][ring];ro=op[y0:y1,x0:x1][ring]
        f=((~ro)|(rl<dark)).mean()
        if f<ringfrac:continue
        kill[y0:y1,x0:x1]|=reg;out.append((y0,y1,x0,x1,int(area),round(float(f),2)))
    if out:
        grow=nd.binary_dilation(kill)&op&(lum>=150)&(sat<45)
        kill|=grow;a[...,3][kill]=0
        e=nd.binary_dilation(kill)&(a[...,3]>20);a[...,3][e]=np.minimum(a[...,3][e],190)
    return a,out
