import json,numpy as np,cv2
from PIL import Image
A=json.load(open('/tmp/stu/out/lion.json'));SH=np.array(Image.open('/tmp/stu/out/lion_lossless.webp').convert('RGBA'))
def frame(n):
    f=A['frames'][n]['frame'];return SH[f['y']:f['y']+f['h'],f['x']:f['x']+f['w']].copy()
REF=frame('lion_punch_0')
RP=np.float32([[273,62],[321,69],[337,89],[323,102],[313,117]])          # ear, eye, nose tip, mouth, chin on face 1
POLY=np.float32([[290,51],[372,44],[372,112],[338,117],[320,127],[300,121],[288,100],[286,70]])
def lab_match(src,ref_mask,tgt,tgt_mask,amt=.6):
    s=cv2.cvtColor(src[...,:3],cv2.COLOR_RGB2LAB).astype(np.float32);t=cv2.cvtColor(tgt[...,:3],cv2.COLOR_RGB2LAB).astype(np.float32)
    ms=ref_mask>.5;mt=tgt_mask>.5
    if ms.sum()<50 or mt.sum()<50:return src
    out=s.copy()
    for c in range(3):
        sm,ss=s[...,c][ms].mean(),s[...,c][ms].std()+1e-3;tm,ts=t[...,c][mt].mean(),t[...,c][mt].std()+1e-3
        k=amt if c else amt*.7
        out[...,c]=(s[...,c]-sm)*(1+k*(ts/ss-1))+sm+k*(tm-sm)
    r=src.copy();r[...,:3]=cv2.cvtColor(out.clip(0,255).astype(np.uint8),cv2.COLOR_LAB2RGB);return r
def swap(tgt,TP,feather=5,sharp=.6,col=.6):
    H,W=tgt.shape[:2]
    M,_=cv2.estimateAffinePartial2D(RP,np.float32(TP),method=cv2.LMEDS) if len(TP)>=3 else (None,None)
    wref=cv2.warpAffine(REF,M,(W,H),flags=cv2.INTER_CUBIC,borderValue=(0,0,0,0))
    poly=cv2.transform(POLY[None],M)[0]
    m=np.zeros((H,W),np.float32);cv2.fillPoly(m,[poly.astype(np.int32)],1.0)
    skin=(m>0)&(tgt[...,3]>200)&(wref[...,3]>200)
    wref=lab_match(wref,skin&(wref[...,3]>200),tgt,skin&(tgt[...,3]>200),col)
    if sharp:
        bl=cv2.GaussianBlur(wref[...,:3].astype(np.float32),(0,0),1.2);wref[...,:3]=np.clip(wref[...,:3]+sharp*(wref[...,:3]-bl),0,255).astype(np.uint8)
    inner=cv2.GaussianBlur(m,(0,0),feather);inner=np.minimum(inner*1.6,1)*m+ (cv2.GaussianBlur(m,(0,0),feather)*(1-m))*0
    # where the mask edge runs through the background, use a hard edge (both are transparent there anyway)
    soft=cv2.GaussianBlur(m,(0,0),feather);k=np.clip(soft*1.8-.4,0,1)
    bgside=(tgt[...,3]<10)&(wref[...,3]<10);k[bgside&(m>0)]=1
    out=tgt.astype(np.float32);wr=wref.astype(np.float32)
    # premultiplied blend
    ta=out[...,3:]/255;ra=wr[...,3:]/255;kk=k[...,None]
    na=ra*kk+ta*(1-kk);col_=(wr[...,:3]*ra*kk+out[...,:3]*ta*(1-kk))/np.maximum(na,1e-4)
    res=np.dstack([col_,na*255]).clip(0,255).astype(np.uint8);return res,M
if __name__=='__main__':
    import sys
    t=frame('lion_idle_0');r,M=swap(t,[[225,67],[273,67],[293,86],[276,99],[270,117]])
    out=Image.new('RGBA',(t.shape[1]*2+10,t.shape[0]),(40,36,44,255));out.alpha_composite(Image.fromarray(t),(0,0));out.alpha_composite(Image.fromarray(r),(t.shape[1]+10,0))
    out.crop((0,0,out.width,int(t.shape[0]*.45))).resize((out.width*2,int(t.shape[0]*.45)*2),Image.LANCZOS).save('/tmp/stu/face/test_idle0.png')
