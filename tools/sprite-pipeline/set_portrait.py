#!/usr/bin/env python3
"""Replace only a fighter's portrait (cuts2 atlas entry); the sprite sheet and roster line are untouched.
  python3 set_portrait.py --game /path/to/game --id chuck --stand portrait.png
Writes a new assets/cuts2-<hash>.webp; delete the old one it prints."""
import argparse,json,hashlib,io,numpy as np
from PIL import Image
ap=argparse.ArgumentParser();ap.add_argument('--game',required=True);ap.add_argument('--id',required=True);ap.add_argument('--stand',required=True)
A=ap.parse_args();L=A.game.rstrip('/')+'/';fid=A.id
s=open(L+'index.html',encoding='utf8').read()
def obj(key):
    i=s.find(key);assert i>=0,key;j=s.find('{',i);d,e=json.JSONDecoder().raw_decode(s,j);return j,e,d
# 2) portrait into cuts2
j,e,cm=obj('"cutsMeta":')
ci=s.find('"cuts2":"');old=s[ci+9:s.find('"',ci+9)]
orig=Image.open(L+old).convert('RGBA');AW,OH=orig.size;H=276;HIP=138;SC=0.7692307692307692;P=8
im=Image.open(A.stand).convert('RGBA');w=max(1,round(im.width*H/im.height));im=im.resize((w,H),Image.LANCZOS);M=np.array(im)[...,3]>128
band=M[int(H*.8):];wt=band.sum(0).astype(float);ax=float((wt*np.arange(w)).sum()/max(1,wt.sum()))
top=M[:int(H*.22)];wt2=top.sum(0).astype(float);hx=float((wt2*np.arange(w)).sum()/max(1,wt2.sum()))
hs=min(float(w),round(H*.46,1));hx0=min(max(0,hx-hs/2),w-hs)
c2=[v for v in cm['chars'].values() if v.get('a')==2];fr=[cm['frames'][v[q]] for v in c2 for q in ('full','upper','lower')]
ly=max(f[1] for f in fr if f[3]==H);x=max(f[0]+f[2] for f in fr if f[1]>=ly)+P;y=ly
if x+2*w+2*P>AW:x=P;y=OH+P
NH=max(OH,y+146+138+P*2);at=Image.new('RGBA',(AW,NH),(0,0,0,0));at.paste(orig,(0,0))
at.paste(im,(x,y));at.paste(im.crop((0,0,w,146)),(x+w+P,y));at.paste(im.crop((0,138,w,276)),(x+w+P,y+146+P))
frames=cm['frames'];n0=len(frames);frames+=[[x,y,w,H],[x+w+P,y,w,146],[x+w+P,y+146+P,w,138]]
was=fid in cm['chars'];cm['chars'][fid]={'full':n0,'upper':n0+1,'lower':n0+2,'hip':HIP,'ax':round(ax,1),'h':H,'w':w,'scale':SC,'head':[round(hx0,1),0,hs,hs],'a':2}
b=io.BytesIO();at.save(b,'WEBP',lossless=True,quality=100,method=6,exact=True);dd=b.getvalue()
new=f'assets/cuts2-{hashlib.sha1(dd).hexdigest()[:8]}.webp';open(L+new,'wb').write(dd)
s=s[:j]+json.dumps(cm,separators=(',',':'))+s[e:]
assert s.count('"cuts2":"'+old+'"')==1;s=s.replace('"cuts2":"'+old+'"','"cuts2":"'+new+'"',1)
open(L+'index.html','w',encoding='utf8').write(s)
print(json.dumps({'cuts2':new,'old_cuts2':old,'portrait_replaced':was}))
