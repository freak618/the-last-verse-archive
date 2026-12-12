import numpy as np,cv2,json
from PIL import Image
im=np.array(Image.open('/tmp/pig/art.png').convert('RGB'));m=np.load('/tmp/pig/mask.npy').astype(np.uint8)
n,lb,st,cen=cv2.connectedComponentsWithStats(m,8)
# assign every piece to the nearest bird by x (left, middle, right)
mids=[150,490,760];owner=np.zeros(n,int)-1
for j in range(1,n):owner[j]=int(np.argmin([abs(cen[j][0]-c) for c in mids]))
names=['tophat','bandana','afro'];meta={}
for b in range(3):
    mb=np.isin(lb,[j for j in range(1,n) if owner[j]==b]).astype(np.uint8)
    # soft edge: pull in by a pixel so no parchment fringe shows, then feather
    a=cv2.erode(mb,np.ones((3,3),np.uint8)).astype(np.float32)
    a=cv2.GaussianBlur(a,(3,3),.7)
    ys,xs=np.where(mb>0);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    rgba=np.dstack([im[y0:y1,x0:x1],(a[y0:y1,x0:x1]*255).astype(np.uint8)])
    Image.fromarray(rgba).save(f'/tmp/pig/{names[b]}.png')
    meta[names[b]]=[int(x0),int(y0),int(x1-x0),int(y1-y0)]
json.dump(meta,open('/tmp/pig/meta.json','w'));print(meta)
pv=Image.new('RGBA',(944,620),(60,70,90,255))
for b,nm in enumerate(names):
    x,y,w,h=meta[nm];pv.alpha_composite(Image.open(f'/tmp/pig/{nm}.png'),(x,y))
pv.convert('RGB').save('/tmp/pig/split_pv.png')
