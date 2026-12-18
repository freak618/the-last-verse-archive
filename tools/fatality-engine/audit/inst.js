/* finisher anatomy auditor (test page only). Tracks which painted body parts (and the loser's own head) end up on the
   audit canvas each frame, following them through crops, rotations, recolours and chunking by region. */
(()=>{
const SUB={
  skeleton:[['skull',.3,0,.7,.13],['ribcage',.2,.13,.8,.38],['spine',.42,.13,.58,.5],['pelvis',.25,.44,.75,.56]],
  charskel:[['skull',.3,0,.7,.13],['ribcage',.2,.13,.8,.38],['spine',.42,.13,.58,.5],['pelvis',.25,.44,.75,.56]],
  skullspine:[['skull',0,0,1,.25],['spine',.2,.2,.8,1]],
  bonepile:[['skull',.35,0,.68,.45]],
  skullburst:[['skull',0,0,1,1],['brain',.2,0,.85,.4],['eye',0,.6,.3,.9]],
  spineskull:[['skull',0,0,1,.3],['spine',.2,.25,.8,1]],
  torsotop:[['ribcage',.2,.4,.9,.8],['spine',.5,.6,.7,1]],
  skullspg:[['skull',0,0,1,.3],['spine',.2,.25,.8,1]],
};
const ONE={skull:'skull',g_skull:'skull',g_skullA:'skull',g_skullB:'skull',ribcage:'ribcage',g_ribcage:'ribcage',spine:'spine',g_spine:'spine',
  pelvis:'pelvis',heart:'heart',g_heart:'heart',brain:'brain',g_brain:'brain',jaw:'jaw',g_jaw:'jaw',tongue:'tongue',g_tongue:'tongue',
  lungs:'lungs',g_lungs:'lungs',liver:'liver',g_liver:'liver',organ_liver:'liver',eye1:'eye',eye2:'eye',g_eye:'eye',skulltop:'skull',skullface:'skull',shard1:'skull',shard2:'skull',shard3:'skull',shard4:'skull',brain2:'brain',stomach:'stomach',ribL:'ribcage',ribR:'ribcage',pelvis2:'pelvis',eyenerve:'eye',heartsplit:'heart',jaw2:'jaw',heart2:'heart',guts2:'gutpile',facepeel:'face',skullgf:'skull',armtorn:'arm',legtorn:'leg'};
const WT={skulltop:.45,skullface:.45,shard1:.1,shard2:.1,shard3:.08,shard4:.05,ribL:.5,ribR:.5};
const SHEETS=[];  // {img: url fragment, meta}
const TG=new WeakMap();
const A={on:false,canvas:null,frame:null,loser:null,stats:null};
window.__AUD=A;
function partsOf(nm,x,y,w,h){if(nm.startsWith('w_'))return[{k:'wpn',x0:x,y0:y,x1:x+w,y1:y+h,w:1}];if(SUB[nm])return SUB[nm].map(([k,a,b,c,d])=>({k,x0:x+a*w,y0:y+b*h,x1:x+c*w,y1:y+d*h,w:1}));
  const k=ONE[nm];return k?[{k,x0:x,y0:y,x1:x+w,y1:y+h,w:WT[nm]||1}]:[]}
function sheetTags(img,sx,sy,sw,sh){const u=img&&img.src;if(!u)return null;for(const S of SHEETS){if(!u.includes(S.img))continue;const out=[];
  for(const nm in S.meta){const[x,y,w,h]=S.meta[nm];if(x>=sx+sw||x+w<=sx||y>=sy+sh||y+h<=sy)continue;out.push(...partsOf(nm,x,y,w,h))}return out}return null}
function addTags(c,list){if(!list.length)return;let a=TG.get(c);if(!a){a=[];TG.set(c,a)}for(const t of list)a.push(t);if(a.length>300)a.splice(0,a.length-300)}
const P=CanvasRenderingContext2D.prototype,_di=P.drawImage,_gid=P.getImageData,_pid=P.putImageData,_cr=P.clearRect;
function mapRect(ctx,x0,y0,x1,y1){const m=ctx.getTransform();let X0=1e9,Y0=1e9,X1=-1e9,Y1=-1e9;
  for(const[x,y]of[[x0,y0],[x1,y0],[x0,y1],[x1,y1]]){const X=m.a*x+m.c*y+m.e,Y=m.b*x+m.d*y+m.f;X0=Math.min(X0,X);Y0=Math.min(Y0,Y);X1=Math.max(X1,X);Y1=Math.max(Y1,Y)}return[X0,Y0,X1,Y1]}
function headTags(c){try{const g=c.getContext('2d'),d=_gid.call(g,0,0,c.width,c.height).data;let y0=-1,y1=-1,x0=c.width,x1=-1;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){if(y0<0)y0=y;y1=y;if(x<x0)x0=x;if(x>x1)x1=x}
  if(y0<0)return[];const h=y1-y0;return[{k:'head',x0,y0,x1:x1+1,y1:y0+h*.16,w:1}]}catch(e){return[]}}
P.drawImage=function(img,...a){const r=_di.call(this,img,...a);try{
  let sx=0,sy=0,sw=img.width||img.naturalWidth,sh=img.height||img.naturalHeight,dx,dy,dw,dh;
  if(a.length>=8){[sx,sy,sw,sh,dx,dy,dw,dh]=a}else if(a.length>=4){[dx,dy,dw,dh]=a}else{[dx,dy]=a;dw=sw;dh=sh}
  if(!sw||!sh)return r;
  const dest=this.canvas,isLoser=A.loser&&img===A.loser;
  let src=sheetTags(img,sx,sy,sw,sh);
  if(isLoser){if(dest!==A.canvas&&dest.width<2000)addTags(dest,headTags(dest));return r}
  if(!src)src=TG.get(img);if(!src||!src.length)return r;
  const kx=dw/sw,ky=dh/sh,al=this.globalAlpha,af=al>=.5?1:al*2;
  for(const t of src){const cx0=Math.max(t.x0,sx),cy0=Math.max(t.y0,sy),cx1=Math.min(t.x1,sx+sw),cy1=Math.min(t.y1,sy+sh);
    if(cx1<=cx0||cy1<=cy0)continue;const fr=((cx1-cx0)*(cy1-cy0))/Math.max(1,(t.x1-t.x0)*(t.y1-t.y0));if(fr<.03)continue;
    const R=mapRect(this,dx+(cx0-sx)*kx,dy+(cy0-sy)*ky,dx+(cx1-sx)*kx,dy+(cy1-sy)*ky);
    if(dest===A.canvas){if(!A.frame||af<=0)continue;const ix0=Math.max(0,R[0]),iy0=Math.max(0,R[1]),ix1=Math.min(dest.width,R[2]),iy1=Math.min(dest.height,R[3]);
      if(ix1<=ix0||iy1<=iy0)continue;const vis=((ix1-ix0)*(iy1-iy0))/Math.max(1,(R[2]-R[0])*(R[3]-R[1]));{const v=t.w*fr*vis*af;if(t.k!=='head'||v>=.5)A.frame[t.k]=(A.frame[t.k]||0)+v;if(v>=.3)(A.frame._b||(A.frame._b=[])).push([t.k,Math.round(R[3]),Math.round((R[0]+R[2])/2)])}}
    else addTags(dest,[{k:t.k,x0:R[0],y0:R[1],x1:R[2],y1:R[3],w:t.w*fr}])}}catch(e){}return r};
P.getImageData=function(x,y,w,h,...o){const id=_gid.call(this,x,y,w,h,...o);try{const t=TG.get(this.canvas);if(t)id.__tg=t.map(q=>({...q,x0:q.x0-x,y0:q.y0-y,x1:q.x1-x,y1:q.y1-y}))}catch(e){}return id};
P.putImageData=function(id,x,y,...o){const r=_pid.call(this,id,x,y,...o);try{if(id.__tg&&this.canvas!==A.canvas)addTags(this.canvas,id.__tg.map(q=>({...q,x0:q.x0+x,y0:q.y0+y,x1:q.x1+x,y1:q.y1+y})))}catch(e){}return r};
P.clearRect=function(x,y,w,h){const r=_cr.call(this,x,y,w,h);try{const c=this.canvas,t=TG.get(c);if(t&&x<=0&&y<=0&&x+w>=c.width&&y+h>=c.height&&this.getTransform().isIdentity)TG.delete(c)}catch(e){}return r};
A.addSheet=(img,meta)=>SHEETS.push({img,meta});
})();
