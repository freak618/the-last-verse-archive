import numpy as np
from PIL import Image
from scipy import ndimage as nd
base=Image.open('/tmp/fb/football_final.png').convert('RGB');A=np.asarray(base).astype(np.float32);H,W=A.shape[:2]
L=np.asarray(Image.open('/mnt/user-data/uploads/bbe9417f-image.png').convert('RGBA')).astype(np.float32)/255
lh,lw=L.shape[:2]
YH,XC,CH,F=1000.0,1248.0,1.79,4155.0     # horizon row, centre line, camera height (yd), focal (px)
WID=9.0; DEP=WID*lh/lw; ZC=26.5           # logo size in yards, centre depth between the hashes
z0,z1=ZC-DEP/2,ZC+DEP/2
ytop=int(YH+CH*F/z1)-2; ybot=int(YH+CH*F/z0)+2
yy,xx=np.mgrid[ytop:ybot,0:W].astype(np.float32)
q=(yy-YH)/CH; Z=F/q; X=(xx-XC)/q
u=(X/WID+.5)*(lw-1); v=(.5-(Z-ZC)/DEP)*(lh-1)
def samp(ch,order=1): return nd.map_coordinates(L[...,ch],[v,u],order=order,mode='constant',cval=0)
# supersample a little across x to avoid shimmer on the stretched axis
col=np.stack([samp(c) for c in range(4)],-1)
a=col[...,3:4]
reg=A[ytop:ybot]
lum=reg.mean(2,keepdims=True); blur=nd.gaussian_filter(A.mean(2),(25,60))[ytop:ybot][...,None]
r=lum/np.maximum(blur,1);detail=np.where(r>1.45,1.0,np.clip(r,.65,1.3))
light=np.clip(blur/ (A[1100:1500,800:1700].mean()),.5,1.6)
paint=col[...,:3]*255*.62*light*detail
out=reg*(1-a*.95)+paint*a*.95
A[ytop:ybot]=out
Image.fromarray(np.clip(A,0,255).astype(np.uint8)).save('/tmp/fb/football_logo.png')
print(ytop,ybot)
