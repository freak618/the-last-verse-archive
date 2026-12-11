import numpy as np,cv2
from PIL import Image
def hair_mask(H,A):
    core=((H[...,0]>=38)&(H[...,0]<=85)&(H[...,1]>105)&(H[...,2]>70)&(A>200)).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate(core,np.ones((5,5),np.uint8)),8)
    if n<2:return np.zeros(A.shape,np.uint8)
    big=1+np.argmax(st[1:,cv2.CC_STAT_AREA]);keep=np.zeros_like(core);keep[lab==big]=1
    near=cv2.dilate(keep,np.ones((25,25),np.uint8))
    for j in range(1,n):
        if j!=big and (near[lab==j]>0).any():keep[lab==j]=1
    keep&=cv2.dilate(core,np.ones((3,3),np.uint8))
    inner=cv2.erode((A>0).astype(np.uint8),np.ones((7,7),np.uint8))
    greenish=((H[...,0]>=30)&(H[...,0]<=95)&(H[...,1]>50)&(H[...,2]>10)).astype(np.uint8)
    dist=cv2.distanceTransform((1-keep).astype(np.uint8),cv2.DIST_L2,5);hue=H[...,0];solid=(A>230)
    reg=greenish&inner&(((dist<42)|((dist<80)&(hue>=42)&solid))&((hue>=40)|(dist<22))).astype(np.uint8)
    reg=cv2.morphologyEx(reg,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))&greenish
    edge=((H[...,0]>=28)&(H[...,0]<=95)&(H[...,1]>30)&(A>0)).astype(np.uint8)
    return reg|(cv2.dilate(reg,np.ones((9,9),np.uint8))&edge)
def recolor(rgba,core_from=None):
    rgb=rgba[...,:3];a=rgba[...,3];hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV)
    m=hair_mask(hsv.astype(np.int32),a) if core_from is None else core_from
    m=cv2.GaussianBlur(m.astype(np.float32),(3,3),.6);h=hsv.astype(np.float32)
    w=np.clip((h[...,1]-35)/50,0,1)*np.clip((h[...,2]-12)/30,0,1)*m
    h[...,0]=h[...,0]*(1-w)+np.clip(106+(h[...,0]-57)*.35,0,179)*w;h[...,1]=np.clip(h[...,1]*(1+.08*w),0,255)
    return np.dstack([cv2.cvtColor(h.astype(np.uint8),cv2.COLOR_HSV2RGB),a])
sheet=np.array(Image.open('/home/claude/the-last-verse/assets/cuts-e00ea38e.webp').convert('RGBA'))
R=[[229,834,209,276],[3373,1408,209,146],[2364,1984,209,138]]
outs=[];
for x,y,w,h in R:
    c=sheet[y:y+h,x:x+w].copy();outs.append(recolor(c))
H=sum(o.shape[0] for o in outs)+4;fix=np.zeros((H,209,4),np.uint8);yy=0;pos=[]
for o in outs:fix[yy:yy+o.shape[0]]=o;pos.append([0,yy,o.shape[1],o.shape[0]]);yy+=o.shape[0]+2
Image.fromarray(fix).save('/tmp/bh/cutfix-bunghole.webp',lossless=True,quality=100,method=6)
print(pos)
pv=Image.new('RGBA',(209*2+10,H),(255,255,255,255));
orig=np.zeros_like(fix);yy=0
for x,y,w,h in R:orig[yy:yy+h]=sheet[y:y+h,x:x+w];yy+=h+2
pv.alpha_composite(Image.fromarray(orig),(0,0));pv.alpha_composite(Image.fromarray(fix),(219,0));pv.convert('RGB').resize((428*2,H*2)).save('/tmp/bh/cutpv.png')
