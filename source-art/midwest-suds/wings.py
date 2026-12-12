import numpy as np,cv2,json
from PIL import Image
meta=json.load(open('meta.json'))  # sprite origin in art coords
S=.5
def poly_mask(shape,pts,org):
    m=np.zeros(shape[:2],np.uint8);cv2.fillPoly(m,[np.array([[x-org[0],y-org[1]] for x,y in pts],np.int32)],1);return m
out={}
spec={
 'tophat':{'wing':[(30,130),(155,130),(208,198),(218,262),(188,302),(60,302),(30,220)],'pivot':(200,252),'fill':(168,236),
           'poop':(28,140,122,206)},
 'afro':{'wing':[(732,302),(752,250),(815,150),(850,92),(862,62),(935,62),(935,142),(884,152),(862,222),(826,292),(782,314)],'pivot':(758,296),'fill':None,
         'poop':(840,64,935,138)}}
art=np.array(Image.open('art.png').convert('RGB'))
for nm,sp in spec.items():
    im=np.array(Image.open(f'{nm}.png'));x0,y0,w,h=meta[nm];org=(x0,y0)
    a=im[...,3].astype(np.float32)/255
    wm=poly_mask(im.shape,sp['wing'],org).astype(np.uint8)
    # take the wing's whole outline too: grow the cut a little, only above the shoulder
    grow=cv2.dilate(wm,np.ones((13,13),np.uint8));top=np.zeros_like(wm);top[:sp['pivot'][1]-org[1]-8,:]=1
    wm=(wm|(grow&top)).astype(bool)&(a>0.02)
    if nm=='tophat':
        face=np.zeros_like(wm);face[:215-org[1],190-org[0]:]=True;wm&=~face
    # the mud in the wing tip
    px0,py0,px1,py1=sp['poop'];hsv=cv2.cvtColor(im[...,:3],cv2.COLOR_RGB2HSV).astype(int)
    pz=np.zeros(im.shape[:2],bool);pz[max(0,py0-y0):py1-y0,max(0,px0-x0):px1-x0]=True
    brown=pz&wm&(hsv[...,0]<=25)&(hsv[...,1]>60)&(hsv[...,2]>25)
    brown=cv2.morphologyEx(brown.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)).astype(bool)&wm
    wing=im.copy();wing[...,3]=(wing[...,3]*(wm&~brown)).astype(np.uint8)
    poop=im.copy();poop[...,3]=(poop[...,3]*brown).astype(np.uint8)
    base=im.copy();base[...,3]=(base[...,3]*(~wm)).astype(np.uint8)
    if sp['fill']:
        # a rounded shoulder of real chest feathers (copied from just below) where the wing used to cover the body
        fz=poly_mask(im.shape,[(172,238),(205,232),(222,252),(224,300),(204,314),(176,304),(166,270)],org).astype(bool)
        dy,dx=46,34
        src=np.roll(np.roll(im,-dy,0),-dx,1)
        soft=cv2.GaussianBlur(fz.astype(np.float32),(9,9),2.5)
        rgb=base[...,:3].astype(np.float32)*(1-soft[...,None])+src[...,:3].astype(np.float32)*soft[...,None]
        base=base.copy();base[...,:3]=np.clip(rgb,0,255).astype(np.uint8);base[...,3]=np.maximum(base[...,3],(soft*255).astype(np.uint8))
    feather=lambda A:cv2.GaussianBlur(A.astype(np.float32),(3,3),.6)
    for nmp,arr in (('base',base),('wing',wing),('poop',poop)):
        arr=arr.copy();arr[...,3]=np.clip(feather(arr[...,3]),0,255).astype(np.uint8)
        ys,xs=np.where(arr[...,3]>4);bx0,by0=xs.min(),ys.min();arr=arr[by0:ys.max()+1,bx0:xs.max()+1]
        img=Image.fromarray(arr);img=img.resize((max(1,round(img.width*S)),max(1,round(img.height*S))),Image.LANCZOS)
        out[f'{nm}_{nmp}']=(img,(bx0+x0,by0+y0))
    out[f'{nm}_pivot']=sp['pivot']
# pack: birds' bases + wings + held mud, plus the old pieces (bandana, mud, splat, drop) from the existing sheet
old=Image.open('midwestsuds_pigeons.webp');ofr=json.load(open('frames.json'))
pieces=[];names=[]
for nm in ('tophat','afro'):
    for p in ('base','wing','poop'):pieces.append(out[f'{nm}_{p}'][0]);names.append(f'{nm}_{p}')
for nm in ('bandana','mud','splat','drop'):
    x,y,w,h=ofr[nm];pieces.append(old.crop((x,y,x+w,y+h)));names.append(nm)
pad=4;Wt=sum(p.width+pad for p in pieces);Ht=max(p.height for p in pieces)
at=Image.new('RGBA',(Wt,Ht),(0,0,0,0));fr={};x=0
for nm,p in zip(names,pieces):at.paste(p,(x,0));fr[nm]=[x,0,p.width,p.height];x+=p.width+pad
at.save('midwestsuds_pigeons2.webp',lossless=True,quality=100,method=6)
# where each piece sits inside its bird, in fractions of the full bird sprite (so the game can place them)
geo={}
for nm in ('tophat','afro'):
    X0,Y0,W,H=meta[nm]
    for p in ('base','wing','poop'):
        img,(ax,ay)=out[f'{nm}_{p}'];geo[f'{nm}_{p}']=[(ax-X0)/W,(ay-Y0)/H,(img.width/S)/W,(img.height/S)/H]
    px,py=out[f'{nm}_pivot'];geo[f'{nm}_pivot']=[(px-X0)/W,(py-Y0)/H]
json.dump({'fr':fr,'geo':geo},open('frames2.json','w'));print(json.dumps(geo)[:600])
pv=Image.new('RGBA',at.size,(70,80,100,255));pv.alpha_composite(at);pv.convert('RGB').save('atlas2_pv.png')
