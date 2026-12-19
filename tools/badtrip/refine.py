import cv2,numpy as np
def refine(L,x,y,r,round_=False):
    """L gray image (1248 space). returns [ix,iy,ir,ex,ey,rx,ry]"""
    best=None
    s=max(3,int(r*.5))
    for dy in range(-s,s+1):
        for dx in range(-s,s+1):
            cx,cy=int(x+dx),int(y+dy);pr=max(1,int(r*.28))
            v=L[cy-pr:cy+pr+1,cx-pr:cx+pr+1].mean()
            if best is None or v<best[0]:best=(v,cx,cy)
    _,cx,cy=best
    row=L[cy-1:cy+2,:].mean(0);col=L[:,cx-1:cx+2].mean(1)
    def edge(arr,c,step,lo,hi):
        # from center outward: first index where value>hi (sclera), then where < lo (outline) after sclera
        i0=None
        for d in range(int(r*.6),int(r*3.5)):
            p=c+step*d
            if p<0 or p>=len(arr):break
            if i0 is None and arr[p]>hi:i0=d
            if i0 is not None and arr[p]<lo:return i0,d
        return i0,None
    hi=150;lo=95
    l=edge(row,cx,-1,lo,hi);rr=edge(row,cx,1,lo,hi);u=edge(col,cy,-1,lo,hi);dd=edge(col,cy,1,lo,hi)
    irs=[a[0] for a in (l,rr) if a[0]] 
    ir=(np.mean(irs)-1) if irs else r
    if l[1] and rr[1]:ex=cx+(rr[1]-l[1])/2;rx=(rr[1]+l[1])/2-1
    else:ex=cx;rx=ir*2
    if u[1] and dd[1]:ey=cy+(dd[1]-u[1])/2;ry=(dd[1]+u[1])/2-1
    elif round_:ey=cy;ry=rx
    else:ey=cy;ry=ir*1.05
    if round_:
        R=min(rx,ry) if (u[1] and dd[1]) else rx;rx=ry=R
    return [cx,cy,round(float(ir),1),round(float(ex),1),round(float(ey),1),round(float(rx),1),round(float(ry),1)]
