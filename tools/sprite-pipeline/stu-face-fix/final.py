import sys,json,numpy as np,cv2
sys.argv=['x'];exec(open('/tmp/stu/face/swap.py').read().split("if __name__")[0])
from PIL import Image,ImageDraw
P=json.load(open('/tmp/stu/face/pts.json'))
MAN={  # hand-placed: ear, eye, nose tip, mouth, chin
 'lion_hit_0':[[33,78],[67,35],[83,41],[88,60],[97,80]],
 'lion_hit_1':[[38,64],[70,38],[83,47],[93,62],[98,80]],
 'lion_knockdown_0':[[43,115],[68,80],[90,88],[87,97],[98,115]],
 'lion_knockdown_1':[[40,70],[75,45],[90,52],[90,68],[88,88]],
 'lion_knockdown_2':[[43,130],[83,112],[103,118],[100,137],[97,152]],
 'lion_knockdown_3':[[62,83],[50,46],[70,24],[86,33],[96,48]],
 'lion_block_1':[[205,65],[250,72],[267,85],[253,98],[243,118]],
 'lion_block_2':[[203,60],[262,72],[273,83],[258,98],[250,118]],
}
MOUTH={'lion_hit_0':(14,11),'lion_hit_1':(13,10),'lion_knockdown_0':(9,7),'lion_knockdown_1':(9,7),'lion_knockdown_2':(11,9),
       'lion_block_2':(14,9),'lion_victory_0':(12,8),'lion_victory_1':(12,8),'lion_victory_2':(12,8),'lion_victory_3':(12,8)}
BELOW={'lion_block_1':[(150,92),(300,92)],'lion_block_2':[(150,90),(300,88)]}   # keep the crossed arms: only replace above this line
SKIP={'lion_hit_1'} if False else set()
def keepmask(t,n,TP,M):
    H,W=t.shape[:2];k=np.zeros((H,W),np.float32)
    if n in MOUTH:
        rx,ry=MOUTH[n];ang=np.degrees(np.arctan2(M[1,0],M[0,0]));s=np.hypot(M[0,0],M[1,0])
        cv2.ellipse(k,(int(TP[3][0]),int(TP[3][1]+1)),(int(rx*s),int(ry*s)),ang,0,360,1.0,-1)
    if n in BELOW:
        (x0,y0),(x1,y1)=BELOW[n];cv2.fillPoly(k,[np.int32([[x0,y0],[x1,y1],[x1,H],[x0,H]])],1.0)
    return cv2.GaussianBlur(k,(0,0),2.5)
CLIP={'lion_knockdown_3'}   # keep inside his head outline, and keep the outline itself
def swap2(t,n,TP):
    r,M=swap(t,TP,col=1.0,sharp=.9);k=keepmask(t,n,TP,M)
    if n in CLIP:
        r=r.copy();r[...,3]=np.minimum(r[...,3],t[...,3])
        inside=(t[...,3]>128).astype(np.uint8);core=cv2.erode(inside,np.ones((7,7),np.uint8))
        band=cv2.GaussianBlur((inside-core).astype(np.float32),(0,0),1.2);k=np.maximum(k,np.clip(band*1.5,0,1))
    k=k[...,None]
    if k.max()==0:return r
    ta=t[...,3:]/255.;ra=r[...,3:]/255.;na=ra*(1-k)+ta*k
    col=(r[...,:3]*ra*(1-k)+t[...,:3]*ta*k)/np.maximum(na,1e-4)
    return np.dstack([col,na*255]).clip(0,255).astype(np.uint8)
if __name__=='__main__':
    rows=['idle','walk','jump','block','hit','knockdown','victory']
    sh=SH.copy();prev=[]
    for an in rows:
        for n in A['animations'][an]:
            TP=MAN.get(n) or P[n][0]
            t=frame(n);r=swap2(t,n,np.float32(TP));f=A['frames'][n]['frame'];sh[f['y']:f['y']+f['h'],f['x']:f['x']+f['w']]=r;prev.append((an,n,t,r))
    Image.fromarray(sh).save('/tmp/stu/face/lion_faced_lossless.webp','WEBP',lossless=True,quality=100,method=6,exact=True)
    import io;b=io.BytesIO();Image.fromarray(sh).save(b,'WEBP',quality=95,method=4,alpha_quality=100,exact=True);open('/tmp/stu/face/lion_faced_q95.webp','wb').write(b.getvalue())
    S=130;out=Image.new('RGB',(90+S*8,S*len(rows)),(40,36,44));d=ImageDraw.Draw(out)
    for idx,(an,n,t,r) in enumerate(prev):
        row=rows.index(an);i=A['animations'][an].index(n);d.text((4,row*S+50),an,fill=(255,255,0))
        TP=np.float32(MAN.get(n) or P[n][0]);cx,cy=TP[:,0].mean(),TP[:,1].mean()
        for j,im in enumerate((t,r)):
            c=Image.fromarray(im).crop((int(cx-75),int(cy-75),int(cx+75),int(cy+75)));c=c.resize((S-4,S-4),Image.LANCZOS)
            bg=Image.new('RGBA',c.size,(40,36,44,255));bg.alpha_composite(c);out.paste(bg.convert('RGB'),(90+(i*2+j)*S,row*S))
    out.save('/tmp/stu/face/final.png')
