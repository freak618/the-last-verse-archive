import numpy as np,cv2
src=cv2.imread('/mnt/user-data/uploads/079c0251-image.jpg')
im=src.copy().astype(np.float32)
H,W=im.shape[:2]
def quad_mask(q,grow=2):
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(q,np.int32)],255)
    if grow:m=cv2.dilate(m,np.ones((2*grow+1,2*grow+1),np.uint8))
    return m
# board quads (TL,TR,BR,BL) and the stretches along each board a hand lay across (as x ranges)
boards={
 'A1':([(1208,462),(1455,495),(1450,530),(1203,492)],[]),
 'A2':([(1202,578),(1462,538),(1465,563),(1205,617)],[]),
 'A3':([(1208,635),(1452,648),(1452,687),(1208,677)],[]),
 'A4':([(1210,718),(1457,692),(1458,730),(1212,755)],[(1236,1362)]),
 'B1':([(1482,432),(1728,470),(1727,492),(1478,467)],[(1655,1702)]),
 'B2':([(1480,555),(1728,517),(1730,542),(1485,582)],[(1484,1542),(1660,1718)]),
 'B3':([(1483,585),(1728,615),(1730,645),(1483,617)],[(1626,1690)]),
 'B4':([(1487,635),(1742,619),(1742,658),(1488,673)],[]),
 'B5':([(1483,675),(1727,697),(1727,717),(1483,715)],[]),
}
# 1) a fresh board face where hands crossed it: straighten the board, copy clean wood along the grain, put it back
for nm,(q,bad) in boards.items():
    q=np.float32(q);L=int(np.linalg.norm(q[1]-q[0]));T=int(np.linalg.norm(q[3]-q[0]))
    if not bad:continue
    M=cv2.getPerspectiveTransform(q,np.float32([[0,0],[L,0],[L,T],[0,T]]));Mi=np.linalg.inv(M)
    strip=cv2.warpPerspective(im,M,(L,T),flags=cv2.INTER_CUBIC)
    out=strip.copy();wmask=np.zeros((T,L),np.float32)
    for x0,x1 in bad:
        a=int((x0-q[0][0])/(q[1][0]-q[0][0])*L);b=int((x1-q[0][0])/(q[1][0]-q[0][0])*L);a=max(0,a);b=min(L,b);n=b-a
        # take clean wood from the longer side of the board
        endc=int(L*.04)+4
        R=strip[:,b+4:L-endc];Lf=strip[:,endc:max(endc,a-4)]
        cs=R if R.shape[1]>=Lf.shape[1] else Lf
        parts=[];k=0
        while sum(p_.shape[1] for p_ in parts)<n:parts.append(cs if k%2==0 else cs[:,::-1]);k+=1
        patch=np.concatenate(parts,1)[:,:n].copy()
        lm=strip[:,max(0,a-8):a].mean(1) if a>=4 else strip[:,b:b+8].mean(1)
        rm=strip[:,b:b+8].mean(1) if b+8<=L else lm
        lm=cv2.GaussianBlur(lm[None],(1,9),0)[0] if lm.ndim==2 else lm
        rm=cv2.GaussianBlur(rm[None],(1,9),0)[0] if rm.ndim==2 else rm
        pm=cv2.GaussianBlur(patch.mean(1)[None],(1,9),0)[0]
        tt=np.linspace(0,1,n)[None,:,None]
        target=lm[:,None,:]*(1-tt)+rm[:,None,:]*tt
        out[:,a:b]=patch-pm[:,None,:]+target
        f=np.ones(n,np.float32);e=min(6,n//3)
        f[:e]=np.linspace(0,1,e);f[-e:]=np.linspace(1,0,e)
        wmask[:,a:b]=np.maximum(wmask[:,a:b],f[None,:])
    back=cv2.warpPerspective(out,Mi,(W,H),flags=cv2.INTER_CUBIC)
    wb=cv2.warpPerspective(wmask,Mi,(W,H),flags=cv2.INTER_LINEAR)*(quad_mask(q.tolist(),0)/255.)
    im=im*(1-wb[...,None])+back*wb[...,None]
# 2) frame posts and wall a hand crossed: copy clean rows of the same post from above or below
def rows(x0,x1,y0,y1,sy0,sy1):
    global im
    srcr=im[sy0:sy1,x0:x1].copy();n=y1-y0;k=sy1-sy0
    tile=np.concatenate([srcr]*(n//k+2),0)[:n]
    w=np.ones((n,x1-x0),np.float32);e=4
    w[:e]*=np.linspace(0,1,e)[:,None];w[-e:]*=np.linspace(1,0,e)[:,None]
    im[y0:y1,x0:x1]=im[y0:y1,x0:x1]*(1-w[...,None])+tile*w[...,None]
# window A right post + top rail: the reaching and clawing hands. Mirror the clean left post across; copy rail sideways
def mirror_post(y0,y1,sx0,sx1,dx0,sy0,sy1):
    global im
    srcr=im[sy0:sy1,sx0:sx1][:,::-1].copy();n=y1-y0;k=sy1-sy0;w=sx1-sx0
    tile=np.concatenate([srcr]*(n//k+2),0)[:n]
    keep=(board_m[y0:y1,dx0:dx0+w]>0)[...,None]
    im[y0:y1,dx0:dx0+w]=np.where(keep,im[y0:y1,dx0:dx0+w],tile)
board_m=np.zeros((H,W),np.uint8)
for nm,(q,bad) in boards.items():board_m|=quad_mask(q,1)
mirror_post(437,648,1213,1263,1404,440,462)
# wall right of window A's post where the claw reached: copy the wall just to its right
def soft(y0,y1,x0,x1,patch,fe=4):
    global im
    h,w=y1-y0,x1-x0;m=np.ones((h,w),np.float32)
    m=cv2.copyMakeBorder(m[fe:-fe,fe:-fe],fe,fe,fe,fe,cv2.BORDER_CONSTANT,value=0);m=cv2.GaussianBlur(m,(2*fe+1,2*fe+1),fe/2)
    m*= (board_m[y0:y1,x0:x1]==0)
    im[y0:y1,x0:x1]=im[y0:y1,x0:x1]*(1-m[...,None])+patch*m[...,None]
soft(578,612,1448,1470,im[578:612,1470:1492].copy())
# top rail of window A where fingers crossed it: copy the rail from further left
im[410:438,1370:1404]=im[410:438,1320:1354]
prof=np.median(im[481:491,1466:1522],0);tileB=np.repeat(prof[None],64,0)+np.random.default_rng(3).normal(0,2.2,(64,56,1)).astype(np.float32)
soft(489,553,1466,1522,tileB,3)
rows(1688,1730,480,524,724,752)   # window B right post
# 3) the glass behind the boards: dark night, nothing in it
board_all=np.zeros((H,W),np.uint8)
for nm,(q,bad) in boards.items():board_all|=quad_mask(q,0)
dark=np.zeros((H,W),np.uint8)
for (x0,y0,x1,y1) in [(1262,437,1405,757),(1518,437,1690,757)]:dark[y0:y1,x0:x1]=255
dark&=~board_all
rng=np.random.default_rng(7);ys=np.arange(H)[:,None]
night=np.zeros_like(im);base=np.array([26,27,29],np.float32)  # BGR, matched to the left windows' glass
night[:]=base
night+= ((ys-437)/320.*-4.0)[...,None].astype(np.float32)
night+=rng.normal(0,1.6,(H,W,1)).astype(np.float32)
dm=cv2.GaussianBlur(dark.astype(np.float32)/255.,(5,5),1.2)
im=im*(1-dm[...,None])+night*dm[...,None]
out=np.clip(im,0,255).astype(np.uint8)
cv2.imwrite('/tmp/romero/clean.png',out)
cv2.imwrite('/tmp/romero/board_mask.png',board_all)
c=out[390:780,1180:1760];c=cv2.resize(c,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC);cv2.imwrite('/tmp/romero/clean_win.png',c)
print('ok',np.median(src[500:780,95:240].reshape(-1,3),0))
# last specks of finger tips: inpaint only light pixels inside these small boxes
out=cv2.imread('/tmp/romero/clean.png');g=cv2.cvtColor(out,cv2.COLOR_BGR2GRAY);m=np.zeros_like(g)
for (x0,y0,x1,y1) in [(1395,408,1418,432),(1444,592,1470,628),(1664,476,1706,530),(1600,596,1695,612)]:
    z=g[y0:y1,x0:x1];m[y0:y1,x0:x1]=(z>z.mean()+18).astype(np.uint8)*255
m=cv2.dilate(m,np.ones((3,3),np.uint8))
out=cv2.inpaint(out,m,3,cv2.INPAINT_TELEA);cv2.imwrite('/tmp/romero/clean.png',out)
c=out[390:780,1180:1760];c=cv2.resize(c,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC);cv2.imwrite('/tmp/romero/clean_win.png',c)
print('specks',int((m>0).sum()))
