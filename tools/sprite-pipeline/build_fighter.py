#!/usr/bin/env python3
"""Build a Last Verse fighter sprite sheet from three green-screen sheets (4 columns each):
  A = punch / kick / special / ultra      B = idle / walk / jump / block      C = hit / knockdown / victory
  python3 build_fighter.py --id stu --a A.jpg --b B.jpg --c C.jpg --out out/ [--green-art] [--special-from A2.jpg]
--green-art   the fighter has green in his art (slime, green skin): only clean green off the edges, never inside
--special-from take the special row and the ultra power-up frame from a second A sheet
Writes out/<id>_q95.webp (in-game), out/<id>_lossless.webp (archive), out/<id>.json (atlas), out/prev.png (every pose on the ground line).
"""
import argparse,sys,os
ap=argparse.ArgumentParser();ap.add_argument('--id',required=True);ap.add_argument('--a',required=True);ap.add_argument('--b',required=True);ap.add_argument('--c',required=True)
ap.add_argument('--out',required=True);ap.add_argument('--mirror',action='append',default=[],help='flip frames drawn facing the wrong way, e.g. --mirror knockdown:1,2 (frames counted from 0)');ap.add_argument('--green-art',action='store_true');ap.add_argument('--pink',action='store_true',help='sheets drawn on a pink/magenta screen instead of green (use when the art itself has screen-green in it)');ap.add_argument('--special-from')
ap.add_argument('--rows',action='append',default=[],help='a sheet laid out differently, e.g. --rows B=jump,walk,block')
ap.add_argument('--sheet-scale',action='append',default=[],help='correct a whole sheet that came out the wrong size (measured by head size), e.g. --sheet-scale C=1.08; its rows then skip the height-based row fix')
ap.add_argument('--no-auto-size',action='store_true',help='skip the head-size check and automatic rebuild at the end')
ap.add_argument('--skip-row-check',action='store_true',help='build even if a sheet does not look like it has the expected number of rows')
ap.add_argument('--key',help='tighter green key for art whose own green is close to the screen (e.g. a bright green hat): LO,SPAN colour distance where the art starts to show and becomes solid; default 55,70');ap.add_argument('--fill',action='append',default=[],help='make a missing row from other frames, e.g. --fill idle=jump:0,block:3,jump:3,block:3')
AR=ap.parse_args()
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import json,io,hashlib,numpy as np
import cutter
cutter.SRC=''
from cutter import cells2 as cells,trim2 as trim,ROWS
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
fid=AR.id;OUT=AR.out;os.makedirs(OUT,exist_ok=True)
MAXH=1200
sheets={}
cutter.KEYCFG.clear()
for spec in AR.rows:
    k,v=spec.split('=');ROWS[k]=v.split(',')
if AR.green_art:cutter.KEYCFG.update(edgemax=110)
if AR.pink:cutter.KEYCFG.update(screen='pink',edgemax=110)
if AR.key:lo_,sp_=map(float,AR.key.split(','));cutter.KEYCFG.update(lo=lo_,span=sp_,cut=min(lo_,45))   # only pull green out of edges close to the screen colour, never inside the art
def row_score(fn,n):
    """how badly n evenly spaced row cuts slice through the art (0 = clean gaps; above ~0.5 = through figures)"""
    fg=(cutter.key_green(np.array(Image.open(fn).convert('RGB')))[...,3]>128).astype(float);prof=fg.sum(1)
    return {k:float(max(prof[x] for x in cutter._cuts(prof,k,len(prof))[1:-1])/prof.mean()) for k in (2,3,4,5) if k!=1}
if not AR.skip_row_check:
    bad=[]
    for kind,fn in (('A',os.path.abspath(AR.a)),('B',os.path.abspath(AR.b)),('C',os.path.abspath(AR.c))):
        n=len(ROWS[kind]);sc_=row_score(fn,n);alt=min((k for k in sc_ if k!=n),key=lambda k:sc_[k])
        if sc_[n]>0.5 and sc_[alt]<sc_[n]/2:bad.append(f'  sheet {kind} looks like {alt} rows, not {n} ({",".join(ROWS[kind])}); row-cut scores {", ".join(f"{k}:{v:.2f}" for k,v in sorted(sc_.items()))}')
        elif sc_[n]>0.25:print(f'  note: sheet {kind} row cuts are not clean (score {sc_[n]:.2f}); check prev.png closely')
    if bad:sys.exit('ROW LAYOUT PROBLEM, nothing built:\n'+'\n'.join(bad)+'\n  Look at the sheet, then rebuild with --rows <sheet>=<row names> (and --fill for a missing row), or ask the user for a sheet with the usual rows. --skip-row-check builds anyway.')
for kind,fn in (('A',os.path.abspath(AR.a)),('B',os.path.abspath(AR.b)),('C',os.path.abspath(AR.c))):
    cl,ch=cells(fn,len(ROWS[kind]));sheets[kind]=({an:[trim(c) for c in cl[i]] for i,an in enumerate(ROWS[kind])},ch)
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
for spec in AR.fill:
    an,src=spec.split('=');pick=[]
    for it in src.split(','):
        sa,si=it.split(':');kind=[k for k in sheets if sa in sheets[k][0]][0];pick.append((kind,sheets[kind][0][sa][int(si)]))
    kinds={k for k,_ in pick};assert len(kinds)==1,'fill frames must come from one sheet';kind=kinds.pop()
    sheets[kind][0][an]=[f for _,f in pick];print('  filled',an,'from',src)
STD={'punch','kick','special','ultra','idle','walk','jump','block','hit','knockdown','victory'}
for kk in sheets:
    for an in [a for a in sheets[kk][0] if a not in STD]:del sheets[kk][0][an];print('  dropped spare row',an)
if AR.special_from:
    cl2,ch2=cells(os.path.abspath(AR.special_from),4);assert abs(ch2-sheets['A'][1])<2,'second A sheet is a different size'
    sheets['A'][0]['special']=[trim(c) for c in cl2[2]];sheets['A'][0]['ultra'][3]=trim(cl2[3][3])
for spec in AR.mirror:
    an,idx=spec.split(':');kind=[k for k in sheets if an in sheets[k][0]][0]
    for i in map(int,idx.split(',')):
        t,ax=sheets[kind][0][an][i];t=t[:,::-1].copy();sheets[kind][0][an][i]=(t,t.shape[1]-1-ax);print('  mirrored',an,i)
med=lambda L:float(np.median([f[0].shape[0] for f in L if f]))
hB=med(sheets['B'][0]['idle']);hA=med(sheets['A'][0]['punch'])
sc={'B':1.0,'A':hB/hA,'C':sheets['B'][1]/sheets['C'][1]}
FIXED=set()
for spec in AR.sheet_scale:
    k,v=spec.split('=');sc[k]*=float(v);FIXED|=set(sheets[k][0]);print('  sheet',k,'scaled by',v)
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
    if abs(f-1)>0.1 and an not in FIXED:rowf[an]=f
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
if not AR.pink:   # edge-only green spill clean-up (his slime, skin and shirt X stay green); pink screens are cleaned in the key itself
    a=np.asarray(sheet).astype(np.float32);c=a[...,:3];al=a[...,3]/255;kk=np.array([8,251,5],np.float32)
    REF=(lambda x:np.maximum(x[...,0],x[...,2])) if AR.green_art else (lambda x:(x[...,0]+x[...,2])/2)   # no green in the art: measure green against the average of red and blue, so blue glows stay blue and orange stays orange
    d=c[...,1]-REF(c);w2=np.clip((d-25)/15,0,1);dd=ndi.distance_transform_edt(a[...,3]>235)
    mx=np.maximum(c[...,0],c[...,2])+1;keyish=np.clip((c[...,1]/mx-2.2)/1.0,0,1)*np.clip((c[...,0]-c[...,2]+40)/-20+1,0,1)
    if AR.green_art:w2*=np.maximum(np.clip((5-dd)/2,0,1),keyish*np.clip((14-dd)/4,0,1))*np.clip((110-c[...,0])/50,0,1)
    span=kk[1]-max(kk[0],kk[2])
    s2=np.clip(1-w2*np.clip(d,0,None)/span,0.05,1);f2=(c-(1-s2)[...,None]*kk)/s2[...,None]
    f2[...,1]=np.minimum(f2[...,1],REF(f2))*w2+f2[...,1]*(1-w2)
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

# automatic size check: match the head in every frame against idle; rebuild once or twice with corrected --sheet-scale if a sheet is off
if not AR.no_auto_size:
    import subprocess,head_check
    depth=int(os.environ.get('LV_AUTOSIZE',0))
    r=head_check.check(f'{OUT}/{fid}.json',f'{OUT}/{fid}_lossless.webp')
    print('size check (1.00 = same head size as idle):',{k:f'{v[0]:.3f} ({v[1]} frames)' for k,v in r.items()})
    if 'B' not in r:print('  SIZE CHECK: no head matches on sheet B, check the sizes by eye')
    else:
        cur={k:1.0 for k in 'AC'}
        for spec in AR.sheet_scale:k,v=spec.split('=');cur[k]*=float(v)
        fix={}
        for k in 'AC':
            if k not in r:print(f'  SIZE CHECK: no head matches on sheet {k}, check it by eye');continue
            f=r[k][0]   # factor that brings sheet k to idle size (the game sizes fighters by idle); was r[k][0]/r['B'][0], which overshot when walk/jump/block read off idle
            if abs(f-1)<=.04:continue
            if r[k][1]<2 or not .8<f<1.25:print(f'  SIZE CHECK: sheet {k} reads {f:.2f} but on too little evidence ({r[k][1]} frames); check by eye');continue
            fix[k]=cur[k]*f
        if fix and depth<2:
            argv=[a for a in sys.argv[1:]];out=[];i=0
            while i<len(argv):
                if argv[i]=='--sheet-scale' and argv[i+1].split('=')[0] in fix:i+=2;continue
                out.append(argv[i]);i+=1
            for k,v in fix.items():out+=['--sheet-scale',f'{k}={v:.3f}']
            print('  SIZE CHECK: rebuilding with',' '.join(f'--sheet-scale {k}={v:.3f}' for k,v in fix.items()),flush=True)
            sys.exit(subprocess.call([sys.executable,os.path.abspath(__file__)]+out,env={**os.environ,'LV_AUTOSIZE':str(depth+1)}))
        elif fix:print('  SIZE CHECK: still off after two rebuilds:',fix,'- check by eye')
        else:print('  SIZE CHECK OK: every sheet within 4% of idle head size'+(f' (built with {" ".join("--sheet-scale "+x for x in AR.sheet_scale)})' if AR.sheet_scale else ''))
