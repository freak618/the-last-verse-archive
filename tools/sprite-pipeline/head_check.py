#!/usr/bin/env python3
"""Check that a built fighter keeps the same size in every move (b114).

The three source sheets (A punch/kick/special/ultra, B idle/walk/jump/block, C hit/knockdown/victory)
are often drawn at different scales. build_fighter.py guesses A from punch-vs-idle height and C from the
grid cell size; the C guess came out 4-12% small for every fighter built b111-b113, so they shrank
when hit or winning. Height cannot tell (a crouch or a reach changes it), so this matches the HEAD:
SIFT features on the top 30% of each frame against the idle frames, and a RANSAC similarity transform
gives the size ratio. Mirrored frames are tried too.

  python3 head_check.py out/<id>.json out/<id>_lossless.webp

Prints, per sheet, the weighted-median factor that would bring its heads to idle size (1.00 = same),
and the --sheet-scale flags to rebuild with when A or C is more than 4% off sheet B.
Needs opencv (cv2 with SIFT), numpy, Pillow. Takes about a minute per fighter.
"""
import json,sys,cv2,numpy as np
from PIL import Image

SHEETS={'A':['punch','kick','special','ultra'],'B':['walk','jump','block'],'C':['hit','victory']}
SIFT=cv2.SIFT_create(4000)

def head(sh,F,n,frac=.3):
    r=F[n]['frame'];t=sh[r['y']:r['y']+r['h'],r['x']:r['x']+r['w']];a=t[...,3:4]/255.
    g=cv2.cvtColor((t[...,:3]*a+128*(1-a)).astype(np.uint8),cv2.COLOR_RGB2GRAY);m=(t[...,3]>128).astype(np.uint8)
    ys=np.where(m.any(1))[0];top=ys[0];h=int(len(ys)*frac);return g[top:top+h],m[top:top+h]

def ratio(a,b):
    ka,da=SIFT.detectAndCompute(a[0],a[1]);kb,db=SIFT.detectAndCompute(b[0],b[1])
    if da is None or db is None or len(ka)<8 or len(kb)<8:return None
    good=[m for m,n in cv2.BFMatcher().knnMatch(db,da,k=2) if m.distance<.75*n.distance]
    if len(good)<10:return None
    pb=np.float32([kb[m.queryIdx].pt for m in good]);pa=np.float32([ka[m.trainIdx].pt for m in good])
    M,inl=cv2.estimateAffinePartial2D(pb,pa,method=cv2.RANSAC,ransacReprojThreshold=4)
    if M is None:return None
    return float(np.hypot(M[0,0],M[1,0])),int(inl.sum())

def best(a,b):
    c=[r for r in (ratio(a,b),ratio(a,(b[0][:,::-1].copy(),b[1][:,::-1].copy()))) if r]
    return max(c,key=lambda r:r[1]) if c else None

def check(atlas,sheet):
    A=json.load(open(atlas));sh=np.array(Image.open(sheet).convert('RGBA'));F=A['frames'];an=A['animations']
    ref=[head(sh,F,n) for n in an['idle']];out={}
    for k,moves in SHEETS.items():
        v=[]
        for mv in moves:
            for n in an.get(mv,[]):
                b=head(sh,F,n);rs=[r for r in (best(x,b) for x in ref) if r and r[1]>=15 and .6<r[0]<1.6]
                if rs:v.append(max(rs,key=lambda r:r[1]))
        if v:
            s=np.array([x[0] for x in v]);w=np.array([x[1] for x in v],float);o=np.argsort(s);cw=np.cumsum(w[o])
            out[k]=(float(s[o][np.searchsorted(cw,cw[-1]/2)]),len(v))
    return out

if __name__=='__main__':
    if len(sys.argv)!=3:sys.exit(__doc__)
    r=check(*sys.argv[1:])
    for k in 'ABC':print(f'  sheet {k}: '+(f'{r[k][0]:.3f}  ({r[k][1]} frames matched)' if k in r else 'no head matches'))
    if 'B' not in r:sys.exit('  no B matches: check by eye')
    fix=[f'--sheet-scale {k}={r[k][0]/r["B"][0]:.2f}' for k in 'AC' if k in r and abs(r[k][0]/r['B'][0]-1)>.04]
    print('  OK: all sheets within 4% of B' if not fix else '  rebuild with: '+' '.join(fix)+'  (multiply into any --sheet-scale already used)')
