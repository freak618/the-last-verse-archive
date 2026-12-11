import numpy as np,cv2,json
SX,SY=2048/2576,1156/1438
clean=cv2.imread('/tmp/romero/clean.png')
bg=cv2.resize(clean,(2048,1156),interpolation=cv2.INTER_AREA)
cv2.imwrite('/tmp/romero/romero.webp',bg,[cv2.IMWRITE_WEBP_QUALITY,95])
# boards plate: same pixels as the background where the boards are
bm=cv2.imread('/tmp/romero/board_mask.png',0)
bm=cv2.resize(bm,(2048,1156),interpolation=cv2.INTER_AREA)
bm=cv2.GaussianBlur(bm,(3,3),.7)
x0,y0,x1,y1=int(1190*SX),int(420*SY),int(1760*SX)+1,int(775*SY)+1
plate=np.dstack([bg[y0:y1,x0:x1],bm[y0:y1,x0:x1]])
cv2.imwrite('/tmp/romero/romero_boards.webp',plate,[cv2.IMWRITE_WEBP_QUALITY,101])
print('plate at',x0,y0,plate.shape)
# hands: white-key cut-out, one hand per cell, toned for the dim room
src=cv2.imread('/tmp/romero/hands_src.png');H,W=src.shape[:2]
keep=[(0,0),(1,0),(0,1),(1,1),(2,1)]
out=[];hh=150
for (cx,cy) in keep:
    c=src[cy*512:(cy+1)*512,cx*512:(cx+1)*512]
    fg=(c.min(2)<232).astype(np.uint8)
    fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(fg,8)
    big=1+np.argmax(st[1:,cv2.CC_STAT_AREA]);m=(lab==big).astype(np.uint8)
    # fill holes inside the hand (white highlights between ink lines)
    inv=(1-m).astype(np.uint8);n2,l2,st2,_=cv2.connectedComponentsWithStats(inv,4)
    for j in range(1,n2):
        if st2[j,cv2.CC_STAT_AREA]<160:m[l2==j]=1
    x,y,w,h=cv2.boundingRect(m);c=c[y:y+h,x:x+w].astype(np.float32);m=m[y:y+h,x:x+w].astype(np.float32)
    # tone: darker and colder, like the dim light by the windows, and the forearm fades into the dark at its base
    g=c.mean(2,keepdims=True);c=c*.65+g*.35;c=c*np.array([0.50,0.51,0.48]);
    ramp=np.clip((np.arange(h)-h*.62)/(h*.38),0,1)[:,None,None]
    c=c*(1-ramp*.85)
    a=cv2.GaussianBlur(m,(3,3),.6)*(1-np.clip((np.arange(h)-h*.9)/(h*.1),0,1)[:,None]*.9)
    s=hh/h;c=cv2.resize(c,(int(w*s),hh),interpolation=cv2.INTER_AREA);a=cv2.resize(a,(int(w*s),hh),interpolation=cv2.INTER_AREA)
    out.append(np.dstack([np.clip(c,0,255),np.clip(a*255,0,255)]).astype(np.uint8))
pad=6;Wt=sum(o.shape[1]+pad for o in out);atlas=np.zeros((hh,Wt,4),np.uint8);fr=[];xx=0
for o in out:atlas[:,xx:xx+o.shape[1]]=o;fr.append([xx,0,o.shape[1],hh]);xx+=o.shape[1]+pad
cv2.imwrite('/tmp/romero/romero_hands.webp',atlas,[cv2.IMWRITE_WEBP_QUALITY,101])
json.dump(fr,open('/tmp/romero/hands_frames.json','w'));print('frames',fr)
# preview the hands on grey
pv=np.full((hh,Wt,3),70,np.float32);al=atlas[...,3:4]/255.;pv=pv*(1-al)+atlas[...,:3]*al;cv2.imwrite('/tmp/romero/hands_pv.png',pv.astype(np.uint8))
