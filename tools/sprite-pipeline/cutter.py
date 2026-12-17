import numpy as np, json, sys, os
from PIL import Image
from scipy import ndimage as ndi
SRC='/mnt/user-data/uploads/New folder/'
ROWS={'A':['punch','kick','special','ultra'],'B':['idle','walk','jump','block'],'C':['hit','knockdown','victory']}

KEYCFG={}
def key_green(arr):
    a=arr[...,:3].astype(np.float32)
    r,g,b=a[...,0],a[...,1],a[...,2]
    pink=KEYCFG.get('screen')=='pink'
    if pink:
        # pink/magenta screen: spill shows as red and blue both raised above green
        d=np.minimum(r,b)-g
        strong=(r>200)&(r-g>100)&(b>120)&(b-g>40)
        bgc=np.median(a[strong],0) if strong.sum()>100 else np.array([255,100,180],np.float32)
    else:
        d=g-np.maximum(r,b)
        strong=(g>170)&(d>120)
        bgc=np.median(a[strong],0) if strong.sum()>100 else np.array([0,255,0],np.float32)
    dist=np.sqrt(((a-bgc)**2).sum(-1))
    lo,span,cut=KEYCFG.get('lo',55),KEYCFG.get('span',70),KEYCFG.get('cut',45)
    alpha=np.clip((dist-lo)/span,0,1)
    alpha[(dist<cut)]=0
    m=alpha>0.5
    lab,n=ndi.label(m)
    if n:
        sz=ndi.sum(m,lab,range(1,n+1))
        keep=np.zeros(n+1,bool);keep[1:]=sz>=60
        km=keep[lab]
        near=ndi.binary_dilation(km,iterations=2)
        alpha=np.where(m,alpha*km,alpha*near)
    solid=alpha>0.98
    edge=~ndi.binary_erosion(solid,iterations=2)
    sp=edge&(d>25)&(alpha<0.99)&(dist<KEYCFG.get('edgemax',1e9))
    if pink:
        # un-mix the known screen colour out of see-through pixels (glows, soft edges): fg = (c - (1-a)*screen) / a
        al=alpha[...,None];soft=(alpha>0)&(alpha<0.99)
        fg=np.where(soft[...,None],(a-(1-al)*bgc)/np.maximum(al,0.2),a).clip(0,255)
        # fire glows have less blue than green: stops orange glow edges coming out salmon
        near=(alpha>0)&(ndi.distance_transform_edt(alpha>0.02)<30)
        warm=(soft|near)&(fg[...,0]>170)&(fg[...,0]>fg[...,1]+30)&(fg[...,2]>fg[...,1]*0.85)
        fg[...,2]=np.where(warm,np.minimum(fg[...,2],fg[...,1]*0.85),fg[...,2])
        # outline pixels where black ink blends into the screen: re-read them as ink over pink
        band=(alpha>0)&~ndi.binary_erosion(alpha>0.98,iterations=2)
        pk=band&(a[...,0]-a[...,1]>50)&(a[...,2]-a[...,1]>20)
        t=(a*bgc).sum(-1)/(bgc*bgc).sum()           # how much of the screen colour is in the pixel
        ink=np.clip(1-t,0,1)
        alpha=np.where(pk,np.minimum(alpha,np.clip(ink*1.6,0,1)),alpha)
        fg=np.where(pk[...,None],np.minimum(fg,(a-t[...,None]*bgc).clip(0,255)/np.maximum(ink,0.2)[...,None]),fg)
        return np.dstack([fg.clip(0,255),alpha*255]).clip(0,255).astype(np.uint8)
    g2=np.where(sp,np.maximum(r,b)+6,g)
    return np.dstack([r,g2,b,alpha*255]).clip(0,255).astype(np.uint8)

def _cuts(prof,n,size):
    step=size/n;cuts=[0]
    for k in range(1,n):
        e=int(k*step);w=int(step*0.22)
        lo,hi=max(cuts[-1]+int(step*.5),e-w),min(size-1,e+w)
        seg=prof[lo:hi]
        # prefer centre of the lowest run
        m=seg.min();idx=np.where(seg<=m+max(1,m*0.05))[0]
        # pick run closest to expected
        best=idx[np.argmin(abs(idx+lo-e))]
        cuts.append(int(best+lo))
    cuts.append(size);return cuts

def cells(path,rows,cols=4,inset=0.004):
    im=np.array(Image.open(SRC+path).convert('RGB'))
    H,W=im.shape[:2]
    rgba=key_green(im)
    fg=(rgba[...,3]>128).astype(float)
    rc=_cuts(fg.sum(1),rows,H)
    res=[]
    for i in range(rows):
        y0,y1=rc[i],rc[i+1]
        cc=_cuts(fg[y0:y1].sum(0),cols,W)
        row=[]
        for j in range(cols):
            x0,x1=cc[j],cc[j+1]
            row.append(rgba[y0+int((y1-y0)*inset):y1-int((y1-y0)*inset),x0+int((x1-x0)*inset):x1-int((x1-x0)*inset)])
        res.append(row)
    return res,H/rows

def trim(c):
    al=c[...,3]>20
    if not al.any(): return None
    lab,n=ndi.label(ndi.binary_dilation(al,iterations=2))
    if n>1:
        sz=ndi.sum(al,lab,range(1,n+1));main=int(np.argmax(sz))+1
        H,W=al.shape
        edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0,main}
        ms=ndi.find_objects(lab)[main-1]
        my0,my1,mx0,mx1=ms[0].start,ms[0].stop,ms[1].start,ms[1].stop
        mh=my1-my0
        drop=[]
        for k,o in enumerate(ndi.find_objects(lab)):
            lid=k+1
            if lid==main:continue
            if lid in edge:drop.append(lid);continue
            # gap to main box
            gx=max(0,mx0-o[1].stop,o[1].start-mx1);gy=max(0,my0-o[0].stop,o[0].start-my1)
            small=sz[k]<sz.max()*0.015
            if (small and (gx>12 or gy>12)) or gx>mh*0.9 or gy>mh*0.25: drop.append(lid)
        if drop:
            c=c.copy();c[np.isin(lab,drop),3]=0;al=c[...,3]>20
    ys,xs=np.where(al)
    y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    t=c[y0:y1,x0:x1]
    a=t[...,3]>128
    h=t.shape[0]
    band=a[int(h*.75):]
    w=band.sum(0).astype(float)
    ax=(w*np.arange(len(w))).sum()/max(w.sum(),1) if w.sum() else t.shape[1]/2
    return t,float(ax)

def stand_h(frames):
    hs=[f[0].shape[0] for f in frames if f is not None]
    return float(np.median(hs)) if hs else None

def cells2(path,rows,cols=4):
    """Geodesic split: seed every grid cell from the middle of its own figure, then grow all seeds
    through the art at once, so a head poking over a row line stays with its own body."""
    from skimage.segmentation import watershed
    im=np.array(Image.open(SRC+path).convert('RGB'))
    H,W=im.shape[:2]
    rgba=key_green(im)
    # erase drawn grid lines: long thin straight runs of opaque pixels
    A=rgba[...,3]>40
    vline=ndi.binary_opening(A,structure=np.ones((int(H*.12),1)))
    vline&=~ndi.binary_opening(A,structure=np.ones((1,7)))
    hline=ndi.binary_opening(A,structure=np.ones((1,int(W*.12))))
    hline&=~ndi.binary_opening(A,structure=np.ones((7,1)))
    rgba[ndi.binary_dilation(vline|hline,iterations=1),3]=0
    al=rgba[...,3]>40
    fg=(rgba[...,3]>128).astype(float)
    rc=_cuts(fg.sum(1),rows,H)
    rowcuts=[_cuts(fg[rc[i]:rc[i+1]].sum(0),cols,W) for i in range(rows)]
    markers=np.zeros((H,W),np.int32)
    for i in range(rows):
        rh=rc[i+1]-rc[i];cc=rowcuts[i]
        for j in range(cols):
            cw=cc[j+1]-cc[j]
            y0,y1=rc[i]+int(rh*.25),rc[i+1]-int(rh*.2);x0,x1=cc[j]+int(cw*.12),cc[j+1]-int(cw*.12)
            core=al[y0:y1,x0:x1]
            l,n=ndi.label(core)
            if n==0:continue
            sz=ndi.sum(core,l,range(1,n+1));b=l==(int(np.argmax(sz))+1)
            markers[y0:y1,x0:x1][b]=i*cols+j+1
    reg=ndi.binary_dilation(al,iterations=2)
    dt=ndi.distance_transform_edt(reg)
    lab=watershed(-dt,markers,mask=reg)
    # islands not reached by any seed (fireballs, sparks): give them to the cell holding their centre
    rest=reg&(lab==0);l2,n2=ndi.label(rest)
    if n2:
        coms=ndi.center_of_mass(rest,l2,range(1,n2+1));sz2=ndi.sum(al,l2,range(1,n2+1))
        for k,(cy,cx) in enumerate(coms):
            if sz2[k]<(H/rows)*(W/cols)*0.0004:continue
            i=max(0,min(rows-1,int(np.searchsorted(rc,cy,side='right')-1)))
            jj=max(0,min(cols-1,int(np.searchsorted(rowcuts[i],cx,side='right')-1)))
            lab[l2==k+1]=i*cols+jj+1
    res=[]
    for i in range(rows):
        row=[]
        for j in range(cols):
            mask=(lab==i*cols+j+1)&al
            if not mask.any():row.append(None);continue
            l3,n3=ndi.label(ndi.binary_dilation(mask,iterations=2)&reg)
            if n3>1:
                s3=ndi.sum(mask,l3,range(1,n3+1));mi=int(np.argmax(s3))+1;ob=ndi.find_objects(l3)
                mt,mb=ob[mi-1][0].start,ob[mi-1][0].stop;mh=mb-mt
                for q,o in enumerate(ob):
                    if q+1==mi:continue
                    if s3[q]<s3.max()*0.003 or o[0].start>mt+mh*0.72:mask[l3==q+1]=False
            ys,xs=np.where(mask)
            y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
            t=rgba[y0:y1,x0:x1].copy();t[~mask[y0:y1,x0:x1],3]=0
            row.append(t)
        res.append(row)
    return res,H/rows

def trim2(c):
    if c is None:return None
    al=c[...,3]>20
    if not al.any():return None
    ys,xs=np.where(al);t=c[ys.min():ys.max()+1,xs.min():xs.max()+1]
    a=t[...,3]>128;h=t.shape[0];band=a[int(h*.75):];w=band.sum(0).astype(float)
    ax=(w*np.arange(len(w))).sum()/max(w.sum(),1) if w.sum() else t.shape[1]/2
    return t,float(ax)
