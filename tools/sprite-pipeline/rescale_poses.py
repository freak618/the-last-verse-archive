#!/usr/bin/env python3
"""Fix a fighter whose poses change size, using the sheet already in the game (b115).

For older fighters whose original green-screen sheets are not archived. Resizes every frame of the
off-size sheet group (A = punch/kick/special/ultra, C = hit/knockdown/victory) by a factor, moving its
anchors with it, repacks the sheet and saves it at q97. Enlarging a pose by f stretches its pixels,
so those poses get very slightly softer; nothing else changes. With the original sheets, rebuild with
build_fighter.py instead (no loss).

  python3 rescale_poses.py --game <game folder> --id milli --scale C=1.15 --out /tmp/x [--src lossless.webp] [--auto] [--apply]

--frame  extra factor for one frame (on top of its group), e.g. --frame reup_victory_3=1.10
--auto   start from the given factors (or head_check's, if none given), then re-measure and adjust up to
         twice until every group is within 4% of idle head size
--apply  write the new sheet into the game (sheets/<id>-<hash>.webp + its atlas in index.html) and delete
         the old sheet file; the old SHEET_STORE line still has to be swapped when publishing
"""
import argparse,json,hashlib,io,os,sys
import numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import head_check
GROUP={'A':['punch','kick','special','ultra'],'C':['hit','knockdown','victory']}

def load_game(G):
    s=open(G+'/index.html',encoding='utf8').read()
    i=s.find('"lossaint":{"png"');k=s.rfind('"sheets":{',0,i);k=s.find('{',k);sh,e=json.JSONDecoder().raw_decode(s,k)
    return s,k,e,sh

def build(src_img,atlas,scale,fid,out,frame_scale=None):
    F=atlas['frames'];an=atlas['animations'];fac={}
    for g,f in scale.items():
        for a in GROUP.get(g,[g]):
            for n in an.get(a,[]):fac[n]=f
    for n,f in (frame_scale or {}).items():fac[n]=fac.get(n,1.0)*f
    ims=[]
    for n,fr in F.items():
        r=fr['frame'];im=src_img.crop((r['x'],r['y'],r['x']+r['w'],r['y']+r['h']));f=fac.get(n,1.0)
        if f!=1.0:im=im.resize((max(1,round(im.width*f)),max(1,round(im.height*f))),Image.LANCZOS)
        ims.append((n,im,f))
    W=2048;P=2;x=y=P;rh=0;pos=[]
    for n,im,f in ims:
        if x+im.width+P>W:x=P;y+=rh+P;rh=0
        pos.append((x,y));x+=im.width+P;rh=max(rh,im.height)
    H=y+rh+P;sheet=Image.new('RGBA',(W,H),(0,0,0,0));nf={}
    for (n,im,f),(px,py) in zip(ims,pos):
        sheet.alpha_composite(im,(px,py));o=F[n];d={'frame':{'x':px,'y':py,'w':im.width,'h':im.height}}
        sx=im.width/o['frame']['w'];sy=im.height/o['frame']['h']
        for k in ('anchor','root'):
            if k in o:d[k]={'x':round(o[k]['x']*sx,1),'y':round(o[k]['y']*sy,1)}
        nf[n]=d
    na={**atlas,'frames':nf,'meta':{**atlas.get('meta',{}),'size':{'w':W,'h':H}}}
    os.makedirs(out,exist_ok=True)
    b=io.BytesIO();sheet.save(b,'WEBP',quality=97,method=6,alpha_quality=100,exact=True);data=b.getvalue()
    open(f'{out}/{fid}_fixed.webp','wb').write(data);json.dump(na,open(f'{out}/{fid}_fixed.json','w'))
    sheet.save(f'{out}/{fid}_fixed_lossless.webp','WEBP',lossless=True,method=4,exact=True)
    return data,na

def measure(out,fid):
    r=head_check.check(f'{out}/{fid}_fixed.json',f'{out}/{fid}_fixed_lossless.webp')
    if 'B' not in r:return r,{}
    return r,{k:r[k][0]/r['B'][0] for k in 'AC' if k in r and r[k][1]>=2}

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--game',required=True);ap.add_argument('--id',required=True)
    ap.add_argument('--scale',action='append',default=[]);ap.add_argument('--out',required=True);ap.add_argument('--src')
    ap.add_argument('--frame',action='append',default=[],help='extra factor for one frame, on top of its group, e.g. --frame reup_victory_3=1.10');ap.add_argument('--auto',action='store_true');ap.add_argument('--apply',action='store_true');A=ap.parse_args()
    s,k,e,sh=load_game(A.game);fid=A.id;ent=sh[fid];atlas=ent['atlas']
    src=Image.open(A.src or f"{A.game}/{ent['png']}").convert('RGBA')
    sc={g:float(v) for g,v in (x.split('=') for x in A.scale)}
    if not sc and not A.frame:  # --scale accepts a sheet group (A or C) or a single move (hit, special, ...)
        os.makedirs(A.out,exist_ok=True);json.dump(atlas,open(f'{A.out}/orig.json','w'))
        r=head_check.check(f'{A.out}/orig.json',A.src or f"{A.game}/{ent['png']}")
        sc={g:r[g][0]/r['B'][0] for g in 'AC' if g in r and 'B' in r and r[g][1]>=2 and abs(r[g][0]/r['B'][0]-1)>.04}
    for it in range(3):
        data,na=build(src,atlas,sc,fid,A.out,{n:float(v) for n,v in (x.split('=') for x in A.frame)});r,off=measure(A.out,fid)
        print(f'pass {it+1}: scale',{g:round(v,3) for g,v in sc.items()},'-> measured',{g:f'{v[0]:.3f}({v[1]})' for g,v in r.items()},flush=True)
        bad={g:v for g,v in off.items() if abs(v-1)>.04}
        if not A.auto or not bad:break
        for g,v in bad.items():sc[g]=sc.get(g,1.0)*v
    print('RESULT',json.dumps({'id':fid,'scale':{g:round(v,3) for g,v in sc.items()},'frames':A.frame,'left_off':{g:round(v,3) for g,v in off.items() if abs(v-1)>.04},'kb':len(data)//1024}))
    if A.apply:
        fn=f'sheets/{fid}-{hashlib.sha256(data).hexdigest()[:8]}.webp';open(f'{A.game}/{fn}','wb').write(data)
        old=ent['png'];sh[fid]={**ent,'png':fn,'atlas':na}
        s=s[:k]+json.dumps(sh,separators=(',',':'))+s[e:];open(A.game+'/index.html','w',encoding='utf8').write(s)
        if old!=fn and os.path.exists(f'{A.game}/{old}'):os.remove(f'{A.game}/{old}')
        print('APPLIED',json.dumps({'sheet':fn,'replaced_sheet':old}))
