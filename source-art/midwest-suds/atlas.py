import numpy as np,cv2,json
from PIL import Image
art=np.array(Image.open('art.png').convert('RGB'));lb=np.load('blob_lab.npy');m=np.load('mask.npy')
def cut_comp(j):
    mm=(lb==j).astype(np.uint8);mm=cv2.dilate(mm,np.ones((3,3),np.uint8))
    hsv=cv2.cvtColor(art,cv2.COLOR_RGB2HSV).astype(int)
    ys,xs=np.where(mm>0);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    a=cv2.GaussianBlur((lb[y0:y1,x0:x1]==j).astype(np.float32),(3,3),.6)
    return np.dstack([art[y0:y1,x0:x1],(np.clip(a*1.3,0,1)*255).astype(np.uint8)])
mud=cut_comp(81);splat=cut_comp(320)
# the poop swirl the bandana bird holds
hsv=cv2.cvtColor(art,cv2.COLOR_RGB2HSV).astype(int)
x0,y0,x1,y1=466,416,550,486
z=hsv[y0:y1,x0:x1];br=((z[...,0]<=25)&(z[...,1]>70)&(z[...,2]<225)&(z[...,2]>28)).astype(np.uint8)
n,l,st,_=cv2.connectedComponentsWithStats(br,8);big=1+np.argmax(st[1:,cv2.CC_STAT_AREA])
pm=(l==big).astype(np.uint8);pm=cv2.morphologyEx(pm,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
inv=1-pm;n2,l2,s2,_=cv2.connectedComponentsWithStats(inv,4)
for j in range(1,n2):
    if s2[j,cv2.CC_STAT_AREA]<80:pm[l2==j]=1
ys,xs=np.where(pm>0);a=cv2.GaussianBlur(pm.astype(np.float32),(3,3),.6)
drop=np.dstack([art[y0:y1,x0:x1],(a*255).astype(np.uint8)])[ys.min():ys.max()+1,xs.min()+16:xs.max()+1]
birds=[]
for nm in ['tophat','bandana','afro']:
    b=Image.open(f'/tmp/pig/{nm}.png');b=b.resize((round(b.width*.5),round(b.height*.5)),Image.LANCZOS);birds.append(np.array(b))
pieces=birds+[mud,splat,drop];names=['tophat','bandana','afro','mud','splat','drop']
pad=4;Wt=sum(p.shape[1]+pad for p in pieces);Ht=max(p.shape[0] for p in pieces)
at=np.zeros((Ht,Wt,4),np.uint8);fr={};x=0
for nm,p in zip(names,pieces):at[:p.shape[0],x:x+p.shape[1]]=p;fr[nm]=[x,0,p.shape[1],p.shape[0]];x+=p.shape[1]+pad
Image.fromarray(at).save('/tmp/pig/midwestsuds_pigeons.webp',lossless=True,quality=100,method=6)
json.dump(fr,open('/tmp/pig/frames.json','w'));print(fr)
pv=Image.new('RGBA',(Wt,Ht),(70,80,100,255));pv.alpha_composite(Image.fromarray(at));pv.convert('RGB').save('/tmp/pig/atlas_pv.png')
