import sys,json,numpy as np,cv2
sys.argv=['x'];exec(open('/tmp/stu/face/swap.py').read().split("if __name__")[0])
from PIL import Image,ImageDraw
IDP=np.float32([[225,67],[273,67],[293,86],[276,99],[270,117]])
T0=frame('lion_idle_0')
def gray(t):
    a=t[...,3:]/255.;g=cv2.cvtColor(t[...,:3],cv2.COLOR_RGB2GRAY).astype(np.float32)*a[...,0]+40*(1-a[...,0]);return g
def capc(t):
    h=t.shape[0];top=t[:int(h*.25)];c=top[...,:3].astype(int);m=(top[...,3]>200)&(c.max(-1)<70)
    ys,xs=np.where(m);return np.float32([xs.mean(),ys.mean()]) if len(xs)>200 else None
def ecc(t):
    g0=gray(T0);g1=gray(t);x0,y0,x1,y1=150,0,320,150   # template = idle_0 head box
    tpl=g0[y0:y1,x0:x1];c0=capc(T0);c1=capc(t)
    W=np.eye(2,3,dtype=np.float32);d=(c1-c0) if c0 is not None and c1 is not None else np.float32([0,0])
    W[0,2]=x0+d[0];W[1,2]=y0+d[1]
    # find warp mapping template coords -> target coords
    try:
        cc,W=cv2.findTransformECC(tpl,g1,W,cv2.MOTION_AFFINE,(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,300,1e-5),None,5)
    except cv2.error:return None,0
    P=np.hstack([IDP-np.float32([x0,y0]),np.ones((5,1),np.float32)])@W.T;return P,cc
if __name__=='__main__':
    rows=['idle','walk','jump','block','hit','knockdown','victory'];res={}
    S=130;out=Image.new('RGB',(90+S*8,S*len(rows)),(40,36,44));d=ImageDraw.Draw(out)
    for r,an in enumerate(rows):
        d.text((4,r*S+50),an,fill=(255,255,0))
        for i,n in enumerate(A['animations'][an]):
            t=frame(n);P,cc=ecc(t);res[n]=[None if P is None else P.tolist(),float(cc)]
            sw=swap(t,P,col=1.0,sharp=.9)[0] if P is not None else t
            for j,im in enumerate((t,sw)):
                cx=int(np.median(np.where(t[:int(t.shape[0]*.3),:,3]>100)[1]));c=Image.fromarray(im).crop((max(0,cx-90),0,cx+90,int(t.shape[0]*.3)));c.thumbnail((S-4,S-4))
                bg=Image.new('RGBA',c.size,(40,36,44,255));bg.alpha_composite(c);out.paste(bg.convert('RGB'),(90+(i*2+j)*S,r*S))
            d.text((90+i*2*S+2,r*S+2),f'{cc:.2f}',fill=(0,255,0) if cc>.75 else (255,80,80))
    out.save('/tmp/stu/face/prop.png');json.dump(res,open('/tmp/stu/face/pts.json','w'))
