(()=>{const A=window.__AUD;
if(!A.ready){if(!window.__NOMAG){const SH=BUILTIN_SHEETS[G.f2.c.sheet],img=SH.img,W=img.naturalWidth||img.width,H=img.naturalHeight||img.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(img,0,0);
  const CH=SH.meta.chars[G.f2.c.sprite],keys=new Set();for(const a in CH.anims)for(const k of CH.anims[a])keys.add(k);
  for(const k of keys){const fr=SH.meta.frames[k];if(!fr)continue;const[x,y,w,h]=fr;const d=g.getImageData(x,y,w,h);let y0=-1,y1=-1,x0=w,x1=-1;
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(d.data[(yy*w+xx)*4+3]>40){if(y0<0)y0=yy;y1=yy;if(xx<x0)x0=xx;if(xx>x1)x1=xx}
    if(y0<0||(y1-y0)<(x1-x0))continue;const hy=y0+(y1-y0)*.15;for(let yy=y0;yy<hy;yy++)for(let xx=0;xx<w;xx++){const i=(yy*w+xx)*4;if(d.data[i+3]>0){d.data[i]=255;d.data[i+1]=0;d.data[i+2]=255}}g.putImageData(d,x,y)}
  SH.img=c;A.mag=1}
A.addSheet('fatal_gore',GORE_META);A.addSheet('fatal_props',PROP_META);A.addSheet('fatal_xprops',XP_META);
  A.canvas=document.createElement('canvas');A.canvas.width=960;A.canvas.height=540;A.ctx=A.canvas.getContext('2d');A.ready=1;step=()=>{}}
window.__runFin=(n,seed,keep)=>{const att=G.f1,def=G.f2;FATAL.reset();G.roundEnd=null;G.fin=null;FATAL.force=n;
  const F=FATAL.start(att,def);if(!F)return{n,err:'nostart'};F.seed=seed;G.fin=F;A.loser=null;
  const out=[],saved=ctx,shots={};
  const draw=(i)=>{A.ctx.setTransform(1,0,0,1,0,0);A.ctx.clearRect(0,0,960,540);A.frame={};ctx=A.ctx;let err=null;try{FATAL.drawWorld()}catch(e){err=String(e)}ctx=saved;const f=A.frame;A.frame=null;{const d=A.ctx.getImageData(0,0,960,540).data;let m=0;for(let p=0;p<d.length;p+=8)if(d[p]>200&&d[p+1]<70&&d[p+2]>200&&d[p+3]>200)m++;f.mag=m}
    if(keep&&keep.includes(i))shots[i]=A.canvas.toDataURL('image/jpeg',.8);return f};
  for(let i=0;i<126;i++){F.t=2*i+1;FATAL.ensure();out.push(draw(i))}
  F.t=FATAL.TICKS;for(let j=0;j<120;j++){FATAL.ensure();if(j%2)out.push(draw(126+(j>>1)))}
  let gy=0;for(let i=60;i<out.length;i++)for(const b of out[i]._b||[])gy=Math.max(gy,b[1]);const last=out[out.length-1],flo=(last._b||[]).filter(b=>b[1]<gy-45).map(b=>b[0]+'@'+(gy-b[1]));const H0=Math.max(1,out[10].mag||0);for(const f of out)f.head=(f.mag||0)/H0;const K=['skull','ribcage','spine','pelvis','heart','brain','jaw','tongue','lungs','liver','eye','head'];
  const r2=v=>Math.round(v*100)/100,max={},fin={},bad=[];
  for(const k of K){let m=0,mi=-1;for(let i=30;i<out.length;i++){const v=out[i][k]||0;if(v>m){m=v;mi=i}}max[k]=[r2(m),mi];let s=0;for(let i=out.length-5;i<out.length;i++)s+=out[i][k]||0;fin[k]=r2(s/5)}
  let skh=0,skhi=-1;for(let i=30;i<out.length;i++){const f=out[i];if(((f.skull||0)>=.6||(f.brain||0)>=.6||(f.jaw||0)>=.6)&&(f.head||0)>=.4){skh++;if(skhi<0)skhi=i}}
  G.fin=null;FATAL.reset();return{n,max,fin,skh,skhi,shots,H0,flo}}
return 'ok'})()
