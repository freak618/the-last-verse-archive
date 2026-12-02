import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
rng=np.random.default_rng(7)
src=Image.open('/mnt/user-data/uploads/b699d701-image.png').convert('RGB');W,H=src.size
a=np.asarray(src).astype(np.float32)
# ---- sky mask
sm=ndimage_g=nd.gaussian_filter(a,(3,3,0))
bg=sm[...,2]-sm[...,1]; lum=sm.mean(2)
cls=(bg>4.0)|(lum>70)
cls[1010:]=False
cls=nd.binary_opening(cls,iterations=2)
lab,n=nd.label(cls); top=set(np.unique(lab[0]))-{0}
mask=np.isin(lab,list(top))
mask=nd.binary_fill_holes(mask)
# structures stay original
st=Image.new('L',(W,H),0);d=ImageDraw.Draw(st)
d.rectangle((376,208,533,330),255); d.rectangle((400,325,500,348),255)
d.rectangle((1960,208,2120,330),255); d.rectangle((1985,325,2095,348),255)
d.polygon([(1787,484),(1794,465),(1814,450),(1840,441),(1856,437),(1864,437),(1880,441),(1906,450),(1926,465),(1936,484),(1936,543),(1944,543),(1944,564),(1777,564),(1777,543),(1787,543)],255); d.pieslice((1800,520,1930,610),0,180,255)
d.rectangle((0,600,140,1090),255); d.rectangle((2355,600,W,1090),255)
d.rectangle((972,646,1266,683),255); d.rectangle((994,680,1253,900),255)
d.rectangle((1384,654,1736,802),255); d.rectangle((1430,800,1455,880),255); d.rectangle((1672,800,1697,880),255)
stm=np.asarray(st)>0
lat=Image.new('L',(W,H),0);d2=ImageDraw.Draw(lat)
d2.polygon([(418,345),(480,345),(486,880),(410,880)],255); d2.polygon([(2016,345),(2078,345),(2082,880),(2012,880)],255)
d2.polygon([(1783,560),(1942,560),(1946,770),(1779,770)],255)
latm=nd.gaussian_filter((np.asarray(lat)>0).astype(np.float32),1.0)
mask&=~stm
alpha=nd.gaussian_filter(mask.astype(np.float32),1.2)
# ---- new sky
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
t=np.clip(yy/1000,0,1)
top_c=np.array([3,6,14],np.float32); hor_c=np.array([20,28,46],np.float32)
sky=top_c+(hor_c-top_c)*(t**1.6)[...,None]
# light pollution near horizon
sky+=np.array([10,9,8],np.float32)*np.exp(-((1000-yy)/220)**2)[...,None]*0.8
# clouds: fractal noise
def fbm(oct=6,base=6):
    out=np.zeros((H,W),np.float32);amp=1;tot=0
    for o in range(oct):
        s=base*2**o; n=rng.random((int(H/W*s)+3,s+3)).astype(np.float32)
        up=np.asarray(Image.fromarray(n).resize((W+int(W/s)*3,H+int(H/(H/W*s))*3),Image.BICUBIC))[:H,:W]
        out+=up*amp;tot+=amp;amp*=.5
    return out/tot
c=fbm()
# stretch clouds horizontally (streaky stratus look)
c=np.asarray(Image.fromarray(c).resize((W*2,H),Image.BICUBIC))[:, W//2:W//2+W]
cov=np.clip((c-.47)*3.2,0,1)**1.4
cov*=np.clip(1.15-np.abs(yy-520)/900,0,1)
cloud_col=np.array([34,40,54],np.float32)
# floodlight / moon lighting on clouds
def rad(cx,cy,r): return np.exp(-((xx-cx)**2+(yy-cy)**2)/(2*r*r))
L=rad(452,268,330)+rad(2040,270,330)
mL=rad(1507,192,260)
sky=sky*(1-cov[...,None]*.85)+cloud_col*cov[...,None]*.85
sky+=(np.array([120,130,150],np.float32)*cov[...,None]*(L*.6+mL*.35)[...,None])
# stars (fewer near horizon / under clouds)
star=np.zeros((H,W),np.float32)
N=2600
sx=rng.integers(0,W,N);sy=(rng.random(N)**1.25*900).astype(int)
b=rng.random(N)**3.2
for x,y,v in zip(sx,sy,b):
    star[y,x]+=v
starimg=nd.gaussian_filter(star,0.7)*9+nd.gaussian_filter(star,2.2)*6
vis=(1-cov)**2*np.clip((1000-yy)/500,0,1)*(1-np.clip(L*1.4,0,1))*(1-np.clip(mL*1.2,0,1)*.7)
sky+=(starimg*vis)[...,None]*np.array([235,240,255],np.float32)/1.0
# floodlight halos in the air
sky+=np.array([170,185,215],np.float32)*(rad(452,268,120)*.55+rad(452,268,300)*.28+rad(2040,270,120)*.55+rad(2040,270,300)*.28)[...,None]
# moon: crescent
mx,my,mr=1507,192,46
disk=np.clip(mr-np.hypot(xx-mx,yy-my)+.5,0,1)
bite=np.clip(mr*1.02-np.hypot(xx-(mx-26),yy-(my-12))+.5,0,1)
cres=disk*(1-bite)
tex=nd.gaussian_filter(rng.random((H,W)).astype(np.float32),3)
moonc=np.array([240,236,215],np.float32)*(.9+.25*(tex[...,None]-.5))
sky=sky*(1-cres[...,None])+moonc*cres[...,None]
sky+=np.array([150,160,175],np.float32)*(rad(mx,my,70)*.22+rad(mx,my,200)*.08)[...,None]*(1-cres[...,None])
sky=np.clip(sky,0,255)
# film grain to sit with the drawing
sky+=rng.normal(0,2.2,(H,W,1)).astype(np.float32)
sky=np.clip(sky,0,255)
out=a*(1-alpha[...,None])+sky*alpha[...,None]
band=(nd.binary_dilation(stm,iterations=7)&~nd.binary_erosion(stm,iterations=3)&nd.binary_dilation(mask,iterations=12)).astype(np.float32)
band[200:350,360:550]=0;band[200:350,1945:2135]=0;band[425:570,1765:1955]=0
lb=np.maximum(latm*np.asarray(nd.binary_dilation(mask,iterations=40),np.float32),nd.gaussian_filter(band,1.0))[...,None]
out=out*(1-lb)+np.minimum(a,sky*1.05)*lb
Image.fromarray(out.astype(np.uint8)).save('/tmp/fb/football_sky.png')
Image.fromarray((alpha*255).astype(np.uint8)).save('/tmp/fb/mask.png')
print('done')
