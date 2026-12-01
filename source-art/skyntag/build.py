import sys,json,os,io,hashlib,numpy as np
sys.path.insert(0,'/home/claude/build')
import cutter
cutter.SRC='/tmp/sk/src/'
from cutter import cells2 as cells,trim2 as trim,ROWS
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
fid='skyntag';OUT='/tmp/sk/out';os.makedirs(OUT,exist_ok=True)
MAXH=1200
SLIME=os.environ.get('SLIME','1')=='1'
sheets={}
cutter.KEYCFG.clear();cutter.KEYCFG.update(edgemax=110)   # only pull green out of edges that are close to the screen colour, not his lime slime
for kind,fn in (('A','skA.jpg'),('B','skB.jpg'),('C','skC.jpg')):
    cl,ch=cells(fn,len(ROWS[kind]));sheets[kind]=({an:[trim(c) for c in cl[i]] for i,an in enumerate(ROWS[kind])},ch)
# jump frame 1 reaches up into the walk row: take it from the separate jump picture, and give walk frame 1 its shoe back
Bsrc=np.array(Image.open('/tmp/sk/src/skB.jpg').convert('RGB'));Jsrc=np.array(Image.open('/tmp/sk/src/skJump.png').convert('RGB'))
kb=cutter.key_green(Bsrc);kj=cutter.key_green(Jsrc)
mj=kj[...,3]>40;lj,nj=ndi.label(mj);szj=ndi.sum(mj,lj,range(1,nj+1));jm=lj==int(np.argmax(szj))+1
jt=kj.copy();jt[~ndi.binary_dilation(jm,iterations=2),3]=0;sheets['B'][0]['jump'][1]=trim(jt)
yy,xx=np.mgrid[0:kb.shape[0],0:kb.shape[1]];w1=(xx>=520)&(xx<1010)&(yy>=500)&(yy<1080)&~ndi.binary_dilation(jm,iterations=3)&(kb[...,3]>20)
lw,nw=ndi.label(ndi.binary_dilation(w1,iterations=2));szw=ndi.sum(w1,lw,range(1,nw+1));mw=(lw==int(np.argmax(szw))+1)&w1
wt=kb.copy();wt[~mw,3]=0;sheets['B'][0]['walk'][1]=trim(wt)
print('jump1',sheets['B'][0]['jump'][1][0].shape[:2],'walk1',sheets['B'][0]['walk'][1][0].shape[:2])
def _ax(t):
    a_=t[...,3]>128;band=a_[int(t.shape[0]*.75):];w=band.sum(0).astype(float);return float((w*np.arange(len(w))).sum()/max(w.sum(),1))
nfix=0
for kk in sheets:
    for an,L in sheets[kk][0].items():
        for ii,fr_ in enumerate(L):
            t=fr_[0].copy();lab,n=ndi.label(t[...,3]>8);hit=False
            if n<2:continue
            sz=ndi.sum(np.ones_like(lab),lab,range(1,n+1));mx_=sz.max()
            for q,ob in enumerate(ndi.find_objects(lab)):
                h_=ob[0].stop-ob[0].start;w_=ob[1].stop-ob[1].start
                if sz[q]<mx_*0.01 and ((min(h_,w_)<=9 and max(h_,w_)>=20) or (h_<=12 and w_>=h_*2)):t[lab==q+1,3]=0;hit=True
            if hit:
                ys,xs=np.where(t[...,3]>20);t=t[ys.min():ys.max()+1,xs.min():xs.max()+1];L[ii]=(t,_ax(t));nfix+=1
# grid-line bars stuck to the top or bottom edge, a few rows away from the art
for kk in sheets:
    for an,L in sheets[kk][0].items():
        for ii,fr_ in enumerate(L):
            t=fr_[0].copy();ch_=False
            for _ in range(3):
                rc=(t[...,3]>170).sum(1);cut=False
                z=np.where(rc[:14]==0)[0]
                if len(z) and 0<z[0]<=10 and rc[:z[0]].max()>0:t=t[z[0]:];cut=True
                rc=(t[...,3]>170).sum(1);H_=len(rc);z=np.where(rc[H_-14:]==0)[0]
                if len(z) and z[-1]<13 and (H_-14+z[-1])>=H_-11:t=t[:H_-14+z[-1]];cut=True
                if not cut:break
                ch_=True;ys,xs=np.where(t[...,3]>20);t=t[ys.min():ys.max()+1,xs.min():xs.max()+1]
            if ch_:L[ii]=(t,_ax(t));nfix+=1;print('  edge bar trimmed',kk,an,ii)
# thin bars that only touch the art through faint edge pixels: find them on the solid pixels instead
for kk in sheets:
    for an,L in sheets[kk][0].items():
        for ii,fr_ in enumerate(L):
            t=fr_[0].copy();solid=t[...,3]>170;lab,n=ndi.label(solid)
            if n<2:continue
            sz=ndi.sum(solid,lab,range(1,n+1));main=int(np.argmax(sz))+1;hit=False;H_=t.shape[0]
            for q,ob in enumerate(ndi.find_objects(lab)):
                if q+1==main:continue
                h_=ob[0].stop-ob[0].start;w_=ob[1].stop-ob[1].start
                if h_<=8 and w_>=h_*2.5 and sz[q]<sz.max()*0.01 and (ob[0].start>=H_-16 or ob[0].stop<=16):
                    m=ndi.binary_dilation(lab==q+1,iterations=3)&~ndi.binary_dilation(lab==main,iterations=1);t[m,3]=0;hit=True
            if hit:
                ys,xs=np.where(t[...,3]>20);t=t[ys.min():ys.max()+1,xs.min():xs.max()+1];L[ii]=(t,_ax(t));nfix+=1;print('  thin bar removed',kk,an,ii)
print('grid-line slivers removed from',nfix,'frames')
med=lambda L:float(np.median([f[0].shape[0] for f in L if f]))
hB=med(sheets['B'][0]['idle']);hA=med(sheets['A'][0]['punch'])
sc={'B':1.0,'A':hB/hA,'C':sheets['B'][1]/sheets['C'][1]}
base=min(max(1.0,1/sc['A'],1/sc['C']),MAXH/hB)
print('heights idle',hB,'punch',hA,'scale',{k:round(v,3) for k,v in sc.items()},'lift',round(base,3))
H0={}
for kind in 'ABC':
    for an,L in sheets[kind][0].items():H0[an]=[f[0].shape[0]*sc[kind] if f else None for f in L]
medh=lambda L:float(np.median([h for h in L if h]))
idm=medh(H0['idle'])
rowf={an:1.0 for an in H0}
for an,e in {'walk':1.0,'punch':1.0,'hit':.97}.items():   # block left as drawn: same scale, just a taller pose (checked by beanie size)
    f=e*idm/medh(H0[an])
    if abs(f-1)>0.1:rowf[an]=f
rowf['jump']=rowf['walk'];rowf['knockdown']=rowf['hit'];rowf['victory']=rowf['hit']
framef={}
for an,L in H0.items():
    if an not in ('ultra','special','victory','idle','walk','block','punch','hit'):continue
    hs=[h*rowf[an] for h in L if h];m=float(np.median(hs))
    for i,h in enumerate(L):
        lim,to=(1.08,1.03) if an=='ultra' else (1.15,1.06)
        if an=='ultra' and i==2:continue
        if h and h*rowf[an]>m*lim:framef[(an,i)]=m*to/(h*rowf[an])
print('row fixes',{k:round(v,3) for k,v in rowf.items() if v!=1},'frame fixes',{k:round(v,3) for k,v in framef.items()})
report={an:[round(h*rowf[an]*framef.get((an,i),1)) if h else None for i,h in enumerate(L)] for an,L in H0.items()}
print('final heights (sheet-B pixels):');[print('  ',an,v) for an,v in report.items()]
frames=[]
for kind in 'ABC':
    for an,L in sheets[kind][0].items():
        for i,f in enumerate(L):
            t,ax=f;k=sc[kind]*base*rowf[an]*framef.get((an,i),1.0)
            im=Image.fromarray(t,'RGBA');w,h=max(1,round(im.width*k)),max(1,round(im.height*k))
            if (w,h)!=im.size:im=im.resize((w,h),Image.LANCZOS)
            frames.append((f'{fid}_{an}_{i}',an,im,ax*k))
WMAX=2048;P=2;x=y=P;rowH=0;pos=[]
for n,an,im,ax in frames:
    if x+im.width+P>WMAX:x=P;y+=rowH+P;rowH=0
    pos.append((x,y));x+=im.width+P;rowH=max(rowH,im.height)
H=y+rowH+P;sheet=Image.new('RGBA',(WMAX,H),(0,0,0,0))
atlas={'frames':{},'animations':{},'meta':{'app':'Last Verse AI sheet cutter','image':fid+'-sheet.png','size':{'w':WMAX,'h':H},'charHeight':round(hB*base),'rate':0,'facing':'right'}}
for (n,an,im,ax),(px,py) in zip(frames,pos):
    sheet.alpha_composite(im,(px,py))
    atlas['frames'][n]={'frame':{'x':px,'y':py,'w':im.width,'h':im.height},'anchor':{'x':round(ax,1),'y':float(im.height)},'root':{'x':round(ax,1),'y':float(im.height)}}
    atlas['animations'].setdefault(an,[]).append(n)
# edge-only green spill clean-up (his slime, skin and shirt X stay green)
a=np.asarray(sheet).astype(np.float32);c=a[...,:3];al=a[...,3]/255;kk=np.array([8,251,5],np.float32)
d=c[...,1]-np.maximum(c[...,0],c[...,2]);w2=np.clip((d-25)/15,0,1);dd=ndi.distance_transform_edt(a[...,3]>235)
mx=np.maximum(c[...,0],c[...,2])+1;keyish=np.clip((c[...,1]/mx-2.2)/1.0,0,1)*np.clip((c[...,0]-c[...,2]+40)/-20+1,0,1)
w2*=np.maximum(np.clip((5-dd)/2,0,1),keyish*np.clip((14-dd)/4,0,1))*np.clip((110-c[...,0])/50,0,1);span=kk[1]-max(kk[0],kk[2])
s2=np.clip(1-w2*np.clip(d,0,None)/span,0.05,1);f2=(c-(1-s2)[...,None]*kk)/s2[...,None]
f2[...,1]=np.minimum(f2[...,1],np.maximum(f2[...,0],f2[...,2]))*w2+f2[...,1]*(1-w2)
o2=np.dstack([f2.clip(0,255),(al*s2*255)]).clip(0,255).astype(np.uint8);o2[a[...,3]==0]=0
sheet=Image.fromarray(o2,'RGBA')
sheet.save(f'{OUT}/{fid}_lossless.webp','WEBP',lossless=True,quality=100,method=6,exact=True)
b=io.BytesIO();sheet.save(b,'WEBP',quality=95,method=4,alpha_quality=100,exact=True);dq=b.getvalue()
open(f'{OUT}/{fid}_q95.webp','wb').write(dq);json.dump(atlas,open(f'{OUT}/{fid}.json','w'))
print('sheet',sheet.size,'lossless',os.path.getsize(f'{OUT}/{fid}_lossless.webp')//1024,'KB q95',len(dq)//1024,'KB')
# preview on ground line
cw=int(max(im.width for _,_,im,_ in frames)*0.5)+10;chh=int(max(im.height for _,_,im,_ in frames)*0.5)+10
anims=list(atlas['animations']);pv=Image.new('RGBA',(cw*4+120,chh*len(anims)),(60,60,70,255));dr=ImageDraw.Draw(pv)
for r,an in enumerate(anims):
    dr.text((4,r*chh+4),an,fill=(255,255,0));dr.line([(120,r*chh+chh-6),(pv.width,r*chh+chh-6)],fill=(255,0,0))
    for i,(n,a_,im,ax) in enumerate([f for f in frames if f[1]==an]):
        s=im.resize((max(1,im.width//2),max(1,im.height//2)));gx=120+i*cw+cw//2;pv.alpha_composite(s,(int(gx-ax/2),r*chh+chh-6-s.height))
        dr.line([(gx,r*chh+chh-14),(gx,r*chh+chh)],fill=(0,255,255))
pv.save(f'{OUT}/prev.png');print('preview',pv.size)
