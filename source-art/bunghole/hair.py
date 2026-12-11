import json,numpy as np,cv2
from PIL import Image
fr=json.load(open('/tmp/bh_frames.json'))
im=np.array(Image.open('/home/claude/the-last-verse/sheets/bunghole.webp'));rgb=im[...,:3].copy();a=im[...,3]
hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV).astype(np.int32)
hairmask=np.zeros(a.shape,np.uint8)
TARGET_H=108  # blue (OpenCV hue, 0-180)
for k,v in fr.items():
    f=v['frame'];x,y,w,h=f['x'],f['y'],f['w'],f['h']
    H=hsv[y:y+h,x:x+w];A=a[y:y+h,x:x+w]
    core=((H[...,0]>=38)&(H[...,0]<=85)&(H[...,1]>105)&(H[...,2]>70)&(A>200)).astype(np.uint8)
    n,lab,st,cen=cv2.connectedComponentsWithStats(cv2.dilate(core,np.ones((5,5),np.uint8)),8)
    if n<2:
        print('no hair core',k);continue
    big=1+np.argmax(st[1:,cv2.CC_STAT_AREA])
    keep=np.zeros_like(core);keep[lab==big]=1
    # other strong-green pieces close to the hair (loose strands)
    near=cv2.dilate(keep,np.ones((25,25),np.uint8))
    for j in range(1,n):
        if j!=big and (near[lab==j]>0).any():keep[lab==j]=1
    keep&=cv2.dilate(core,np.ones((3,3),np.uint8))
    # every clearly green pixel near the main hair (dark strands are split off by ink lines), off the outline fringe
    inner=cv2.erode((A>0).astype(np.uint8),np.ones((7,7),np.uint8))
    greenish=((H[...,0]>=30)&(H[...,0]<=95)&(H[...,1]>50)&(H[...,2]>10)).astype(np.uint8)
    dist=cv2.distanceTransform((1-keep).astype(np.uint8),cv2.DIST_L2,5)
    hue=H[...,0];solid=(A>230)
    reg=greenish&inner&(((dist<42)|((dist<80)&(hue>=42)&solid))&((hue>=40)|(dist<22))).astype(np.uint8)
    reg=cv2.morphologyEx(reg,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))&greenish
    edge=((H[...,0]>=28)&(H[...,0]<=95)&(H[...,1]>30)&(A>0)).astype(np.uint8)
    reg=reg|(cv2.dilate(reg,np.ones((9,9),np.uint8))&edge)
    soft=reg>0
    hairmask[y:y+h,x:x+w]|=soft.astype(np.uint8)
np.save('/tmp/bh/hair.npy',hairmask)
vis=rgb.copy();vis[hairmask>0]=(255,0,255);vis[a==0]=255
Image.fromarray(vis).resize((879,2628)).save('/tmp/bh/hairpick.png')
print('px',int(hairmask.sum()))
