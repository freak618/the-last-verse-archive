import numpy as np,cv2
from PIL import Image
im=np.array(Image.open('art.png').convert('RGB'));H,W=im.shape[:2]
lab=cv2.cvtColor(im,cv2.COLOR_RGB2LAB).astype(np.float32)
# parchment colour from the open areas
samp=np.concatenate([lab[200:260,440:500].reshape(-1,3),lab[630:700,350:450].reshape(-1,3),lab[150:200,880:940].reshape(-1,3)])
ref=np.median(samp,0)
d=np.linalg.norm(lab-ref,axis=2)
cand=(d<30).astype(np.uint8)
# background = parchment-like pixels reachable from the picture edge
n,lab_c=cv2.connectedComponents(cand,connectivity=4)
edge=set(np.unique(np.concatenate([lab_c[0],lab_c[-1],lab_c[:,0],lab_c[:,-1]])))-{0}
bg=np.isin(lab_c,list(edge))
fg=(~bg).astype(np.uint8)
# branch line (picture px, from the grid): everything under it goes, except toes
bx=np.array([0,200,300,400,500,600,700,800,900,944]);by=np.array([405,455,527,545,552,545,545,530,505,495])
line=np.interp(np.arange(W),bx,by)-6
below=np.arange(H)[:,None]>line[None,:]
hsv=cv2.cvtColor(im,cv2.COLOR_RGB2HSV).astype(int)
pink=(((hsv[...,0]<=12)|(hsv[...,0]>=158))&(hsv[...,1]>45)&(hsv[...,2]>80)).astype(np.uint8)
toes=np.zeros((H,W),np.uint8)
for x0,y0,x1,y1 in [(205,500,292,578),(360,515,452,602),(505,518,612,608),(660,498,772,602),(808,482,938,568)]:
    z=np.zeros((H,W),np.uint8);z[y0:y1,x0:x1]=1
    pk=pink&z
    dark=((hsv[...,2]<55)&(hsv[...,1]<130)&z).astype(np.uint8)
    toes|=pk|(dark&cv2.dilate(pk,np.ones((7,7),np.uint8)))
toes=cv2.morphologyEx(toes,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
keep=(fg&(~below).astype(np.uint8))|toes
# no text at the top, no leaves
keep[:30,:]=0
green=((hsv[...,0]>=22)&(hsv[...,0]<=50)&(hsv[...,1]>90)&(hsv[...,2]>90)).astype(np.uint8)
# the yellow hat is yellow too: keep it
hat=np.zeros((H,W),np.uint8);hat[25:200,170:370]=1;green&=(1-hat)   # leaves (pigeon necks are teal/cyan, hue 70+)
keep&=(1-green)
keep=cv2.morphologyEx(keep,cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
n,lb,st,_=cv2.connectedComponentsWithStats(keep,8)
big=[i for i in range(1,n) if st[i,cv2.CC_STAT_AREA]>4000]
m=np.isin(lb,big).astype(np.uint8)
# fill tiny holes (specks of parchment colour inside the birds)
inv=1-m;n2,l2,s2,_=cv2.connectedComponentsWithStats(inv,4)
for j in range(1,n2):
    if s2[j,cv2.CC_STAT_AREA]<120:m[l2==j]=1
# parchment shut in between legs and tails is background too
lowz=np.zeros((H,W),np.uint8);lowz[430:,:]=1
beige=((d<26)&(hsv[...,1]>60)).astype(np.uint8)&lowz
n3,l3,s3,_=cv2.connectedComponentsWithStats(beige&m,4)
for j in range(1,n3):
    if s3[j,cv2.CC_STAT_AREA]>60:m[l3==j]=0
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
n4,l4,s4,_=cv2.connectedComponentsWithStats(m,8)
m=np.isin(l4,[i for i in range(1,n4) if s4[i,cv2.CC_STAT_AREA]>4000]).astype(np.uint8)
tz=toes&(1-green);nt,lt,stt,_=cv2.connectedComponentsWithStats(tz,8)
for j in range(1,nt):
    comp=lt==j
    if stt[j,cv2.CC_STAT_AREA]>=25 and (pink[comp]>0).any():m[comp]=1
m[465:510,872:920]=0
n5,l5,s5,_=cv2.connectedComponentsWithStats(m,8)
for j in range(1,n5):
    if s5[j,cv2.CC_STAT_AREA]<40:m[l5==j]=0
np.save('mask.npy',m)
vis=im.copy();vis[m==0]=(vis[m==0]*.25+np.array([0,0,90])*.75).astype(np.uint8)
Image.fromarray(vis).save('maskvis.png');print('components',len(big),[int(st[i,cv2.CC_STAT_AREA]) for i in big])
