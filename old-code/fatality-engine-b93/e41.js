/* ===== e41: Jokesta's crow finishers (his only). The crows are his own art (assets/crows.webp, drawn by the game's crowImg/CROW_FR);
   they fly from his hands, peck, carry, orbit and dive, and every crow leaves the screen or settles on the body by the end. ===== */
const CROWS_OK=()=>typeof crowImg==='function'&&typeof CROW_FR!=='undefined';
const CRC=new Map();
function crowCv(i,sc){if(!CROWS_OK())return null;const im=crowImg();if(!(im.complete&&im.naturalWidth))return null;const k=i+'|'+sc.toFixed(2);let o=CRC.get(k);if(o)return o;
  const f=CROW_FR[i],w=mx(1,Math.round(f[2]*sc)),h=mx(1,Math.round(f[3]*sc));o=cv(w,h);const g=g2(o);g.imageSmoothingQuality='high';g.drawImage(im,f[0],f[1],f[2],f[3],0,0,w,h);CRC.set(k,o);return o}
/* the crow sheet with a thin cold rim of moonlight, made once, so black birds still read on dark stages */
let CRIMC=null;
function crowRim(){if(CRIMC)return CRIMC;const im=crowImg();if(!(im.complete&&im.naturalWidth))return null;const w=im.naturalWidth+8,h=im.naturalHeight+8;
  const sil=cv(w,h),sg=g2(sil);sg.drawImage(im,4,4);sg.globalCompositeOperation='source-in';sg.fillStyle='rgba(190,205,235,1)';sg.fillRect(0,0,w,h);
  const o=cv(w,h),og=g2(o);og.globalAlpha=.3;for(const[dx,dy]of[[-1.6,0],[1.6,0],[0,-1.6],[0,1.6],[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]])og.drawImage(sil,dx,dy);
  og.globalAlpha=1;og.globalCompositeOperation='destination-out';og.drawImage(im,4,4);og.globalCompositeOperation='source-over';og.drawImage(im,4,4);return CRIMC=o}
function cws(cx){return cx.st.cws||(cx.st.cws=[])}
function crow(cx,x,y,o={}){const q=Object.assign({x,y,vx:0,vy:0,s:U(.5,.66),ph:RI(0,30),st:'fly',tx:x,ty:y,spd:1,up:RI(0,2),age:0,delay:0},o);cws(cx).push(q);return q}
/* a flock thrown from the winner's hands toward targets tg(i) */
function flock(cx,n,tg,o={}){const[hx,hy]=hand(cx),L=[];for(let i=0;i<n;i++){const T=tg(i);L.push(crow(cx,hx+U(-10,10),hy+U(-24,8),Object.assign({vx:U(6,11),vy:U(-7,1),tx:T[0],ty:T[1],delay:i*2},typeof o==='function'?o(i):o)))}
  FS('caw',.9);FS('whoosh',.6);feathers(cx,hx+30,hy-10,4);return L}
function feathers(cx,x,y,n=5,sp=3){if(typeof FV!=='undefined'&&FV.i-INTRO-STRIKE>66)return;for(let i=0;i<n;i++){const im=crowCv(5+(i%2),U(.45,.75));if(im)cx.P.add(x+U(-18,18),y+U(-18,18),U(-sp,sp),U(-sp,0),0,null,{img:im,vr:U(-9,9),g:.42,nogore:1})}}
function crowsLeave(cx,list=cws(cx),dir){let n=0;for(const q of list){if(q.st==='gone'||q.st==='leave')continue;n++;q.st='leave';q.follow=null;const d=dir||(q.x<640?-1:1),side=d<0?q.x+160:W+160-q.x;
  if(!dir&&q.y+160<side){q.lx=q.x+d*U(120,320);q.ly=-260}else{q.lx=q.x+d*(side+200);q.ly=q.y-U(160,300)}}if(n){FS('caw');FS('whoosh',.7)}}
/* drop whatever a crow is carrying: it becomes a falling piece that lands */
function crowDrop(cx,q){if(!q.load)return;const L=q.load;cx.P.add(q.x+(L.dx||0),q.y+(L.dy||0),q.vx*.3,2,0,null,{img:L.im,vr:U(-10,10),gp:1,g:.8});q.load=null;FS('caw',.6)}
function crowsStep(cx,c,t){const L=cws(cx);if(!L.length||!CROWS_OK())return;const im=crowImg();if(t>=68)crowsLeave(cx);if(t>=92)for(const q of L)q.st='gone';
  let live=0;
  for(const q of L){if(q.st==='gone')continue;if(q.delay>0){q.delay--;continue}q.age++;live++;
    if(q.st==='orbit'){q.oa+=q.ov;q.or+=(q.or1-q.or)*.04;const x=q.ocx+Math.cos(q.oa)*q.or,y=q.ocy+Math.sin(q.oa*2+q.ph)*q.oh+q.oy;q.vx=x-q.x;q.vy=y-q.y;q.x=x;q.y=y}
    else if(q.st==='dive'){q.x+=q.vx;q.y+=q.vy;if(!q.hitd&&Math.hypot(q.tx-q.x,q.ty-q.y)<q.spdv*.8){q.hitd=1;if(q.onHit)q.onHit(q)}if(q.y>H+200||q.x<-300||q.x>W+300)q.st='gone'}
    else if(q.st==='peck'){const k=q.age+q.ph,f=q.follow,ax=f?f.cx+(f.ox||0)+q.fx:q.ax,ay=f?f.cy+(f.oy||0)+q.fy:q.ay;
      q.x=ax+Math.sin(k*.5)*4;q.y=ay+Math.cos(k*.8)*3+((k%8)<2?4:0);
      if(k%9===0&&q.gore!==false){cx.P.add(ax+U(-4,4),ay+U(0,6),U(-2,2),U(-4,-1),U(1.3,2.6),BLOODC);if(k%27===0)FS('squelch',.35)}if(k%31===0)feathers(cx,q.x,q.y,1,1.5)}
    else{let tx=q.tx,ty=q.ty;if(q.st==='leave'){tx=q.lx;ty=q.ly}else if(q.follow){tx=q.follow.cx+(q.follow.ox||0)+q.fx;ty=q.follow.cy+(q.follow.oy||0)+q.fy}
      const dx=tx-q.x,dy=ty-q.y,dd=Math.hypot(dx,dy)||1,ac=(q.st==='leave'?4:1.4)*q.spd,vm=(q.st==='leave'?32:10.5)*q.spd;
      q.vx+=dx/dd*ac;q.vy+=dy/dd*ac;q.vx*=.9;q.vy*=.9;const v=Math.hypot(q.vx,q.vy);if(v>vm){q.vx*=vm/v;q.vy*=vm/v}
      q.x+=q.vx;q.y+=q.vy+Math.sin((q.age+q.ph)*.35)*.8;
      if(q.st==='fly'&&dd<18){q.st=q.then||'peck';q.ax=tx;q.ay=ty;q.face=q.vx>=0?1:-1;if(q.onArrive)q.onArrive(q,t)}
      if(q.st==='carry'&&q.dropAt!=null&&t>=q.dropAt)crowDrop(cx,q);
      if(q.st==='leave'&&(q.y<-150||q.x<-260||q.x>W+260)){q.st='gone';if(q.load)q.load=null}}}
  if(live){if(t%17===5)FS('caw',.55+U(0,.3));if(t%11===0)FS('wsoft',.3)}
  if(!(im.complete&&im.naturalWidth))return;const RIM=crowRim()||im,RO=RIM===im?0:4;
  c.fn(g=>{g.save();g.imageSmoothingQuality='high';
    for(const q of L){if(q.st==='gone'||q.delay>0)continue;const k=q.age+q.ph,pk=q.st==='peck',up=pk?(k%6<3):(Math.floor(k/3)%3!==2),f=CROW_FR[up?q.up:3],w=f[2]*q.s,h=f[3]*q.s,
      fc=pk?(q.face||1):(Math.abs(q.vx)>.3?(q.vx>=0?1:-1):(q.face||1));q.face=fc;
      if(q.load){const Ld=q.load;g.save();g.translate(q.x+(Ld.dx||0),q.y+(Ld.dy||0));g.rotate((Ld.a||0)+Math.sin(k*.2)*.12);g.drawImage(Ld.im,-Ld.im.width/2,-Ld.im.height*.15);g.restore()}
      g.save();g.translate(q.x,q.y);g.scale(fc,1);if(pk)g.rotate(.35+Math.sin(k*.9)*.15);g.drawImage(RIM,f[0]+RO-2,f[1]+RO-2,f[2]+4,f[3]+4,-w/2-2*q.s,-h/2-2*q.s,w+4*q.s,h+4*q.s);g.restore()}
    g.restore()})}
/* body helpers */
const bodyP=cx=>BD(cx)[0];
const onBody=(cx,x,y)=>{const p=bodyP(cx);return p?{follow:p,fx:x-p.cx,fy:y-p.cy}:{}};
function crowFin(o){return function(cx,t,c,d){const S=cx.st;if(t===0){S._gb=3;/* every piece thrown here lands by its turned size, so long pieces lie flat instead of standing on end */
  if(!cx.P._rbw){const ad=cx.P.add.bind(cx.P);cx.P.add=(x,y,vx,vy,r,col,o={})=>ad(x,y,vx,vy,r,col,o&&o.img?Object.assign({rb:1},o):o);cx.P._rbw=1}
  S.A=AN(cx);S.X=tX(cx);moves(cx,o.ch||[[2,20,'special']],'win',o.end||72,o.base||0);if(CROWS_OK())crowImg();if(o.init)o.init(cx,S,S.A)}
  o.fx(cx,t,c,d,S,S.A);crowsStep(cx,c,t);if(o.after)o.after(cx,t,c,d,S,S.A)}}
const c01=v=>v<0?0:v>1?1:v;
const RX01=(a,b)=>a+U(0,1)*(b-a);
/* ---------- the 15 ---------- */
const CROWFINS=[
 [877,'Murder of Crows',crowFin({fx:(cx,t,c,d,S,A)=>{
   if(t===8)flock(cx,10,i=>[A.tx+RX01(-.8,.8)*A.hw,A.y(RX01(.06,.85))],i=>({then:'peck',spd:U(.9,1.2)}));
   if(t===16)FS('scream');if(t===38)FS('scream',.9);
   if(t>=20&&t<60&&t%4===0){const L=cws(cx).filter(q=>q.st==='peck');if(L.length){const q=L[RI(0,L.length-1)];holeB(cx,q.ax,q.ay,U(6,10),U(6,10),RI(1,9),1.2);cx.P.add(q.ax,q.ay,U(-3,3),U(-5,-1),U(1.5,3),BLOODC)}}
   if(t===60)crowsLeave(cx);fallAt(cx,t,62,1);if(t===70){FS('fall');bloodburst(cx.P,S.X+60,GY-8,40,8,4)}
   drawB(cx,c,t,t>18&&t<60?1:0);endPool(cx,d,t,68,S.X+50)}})],
 [878,'Eye Pickers',crowFin({fx:(cx,t,c,d,S,A)=>{const e1=[A.fx-4,A.ey],e2=[A.fx+14,A.ey];
   if(t===8){const L=flock(cx,2,i=>i?e2:e1,{then:'peck',s:.5});S.ep=L}
   if(t===16)FS('scream');if(t>18&&t<40&&t%6===0)FS('squelch',.5);
   if(t===40&&S.ep){S.ep.forEach((q,i)=>{const e=i?e2:e1;holeB(cx,e[0],e[1],5,4,3+i,1);jet(cx,e[0],e[1],7,-PI/2-.6+i*.4);q.st='carry';q.load={im:xp('g_eye',A.h*.06),dy:10};q.tx=e[0]-120+i*260;q.ty=A.top-90;q.dropAt=54+i*4});FS('squelch');FS('scream')}
   if(t===44)flock(cx,4,i=>[A.fx+RX01(-12,20),A.y(RX01(.02,.12))],{then:'peck',s:.48});
   if(t>46&&t<62&&t%5===0){const L=cws(cx).filter(q=>q.st==='peck');if(L.length){const q=L[RI(0,L.length-1)];holeB(cx,q.ax,q.ay,6,6,RI(1,9),1)}}
   if(t===60)crowsLeave(cx,cws(cx).filter(q=>q.st!=='carry'));if(t===64)crowsLeave(cx);
   fallAt(cx,t,60,1);drawB(cx,c,t,t>14&&t<60?1:0);endPool(cx,d,t,66,S.X+40)}})],
 [881,'Feather Storm',crowFin({fx:(cx,t,c,d,S,A)=>{
   if(t===8){S.ob=flock(cx,10,i=>[A.tx,A.y(.5)],i=>({then:'orbit',s:U(.46,.6),onArrive:q=>{q.ocx=A.tx;q.ocy=A.y(.5);q.oa=i*.63;q.or=170;q.or1=72;q.ov=.24+U(0,.05);q.oh=A.h*.38;q.oy=0}}));for(const q of S.ob){q.st='orbit';q.ocx=A.tx;q.ocy=A.y(.5);q.oa=cws(cx).indexOf(q)*.63;q.or=170;q.or1=72;q.ov=.24+U(0,.05);q.oh=A.h*.36;q.oy=0;q.delay=0;q.x=A.tx-170;q.y=A.y(.5)}}
   if(t>10&&t<52&&t%3===0)feathers(cx,A.tx+U(-90,90),A.y(U(.1,.9)),1,3);if(t===14)FS('scream');
   const cuts=[[26,.2,.05],[30,.36,-.06],[34,.52,.05],[38,.68,-.05],[42,.84,.04]];
   for(const[T,f,tl]of cuts)if(t===T){cutH(cx,f,tl,0,8);FS('swipe');FS('chop',.6);bloodburst(cx.P,A.tx,A.y(f),8,6,4);cx.shake=6}
   if(t===48)crowsLeave(cx);
   if(t>=48&&t<56){BD(cx).forEach((p,i)=>{p.ox=(p.ox||0)+(i%2?2.2:-2.2)})}
   if(t===56){fly(cx,BD(cx).slice(),p=>(p.ox>0?1:-1)*U(2,4),()=>U(-3,-1),()=>U(-8,8));FS('splatbig');jet(cx,A.tx,A.y(.4),10)}
   drawB(cx,c,t,t>24&&t<48?.8:0);endPool(cx,d,t,56,S.X)}})],
 [883,'Dive Bomb',crowFin({fx:(cx,t,c,d,S,A)=>{
   if(t===8){flock(cx,6,i=>[A.tx-200+i*20,-260],{then:'gone',spd:1.4});}
   const tg=[[.3,-.5],[.55,.4],[.4,.1],[.7,-.3],[.2,.3],[.06,0]];
   tg.forEach(([fy,fxk],i)=>{if(t===12+i*5){const x=A.tx+fxk*A.hw,y=A.y(fy),sx=x-260-U(0,60),sy=-80-U(0,60),dd=Math.hypot(x-sx,y-sy),sp=26,q=crow(cx,sx,sy,{st:'dive',s:.58,tx:x,ty:y,vx:(x-sx)/dd*sp,vy:(y-sy)/dd*sp,spdv:sp});
     q.onHit=()=>{FS('punch',.7);if(i<5){holeB(cx,x,y,9,10,i+3,1.4);bloodburst(cx.P,x,y,26,7,6);jet(cx,x,y,9,Math.atan2(q.vy,q.vx));feathers(cx,x,y,3,4);cx.shake=8;if(i===1)FS('scream')}else{const{top}=cutH(cx,.165,0,0,8);fly(cx,top,5,3,14);jet(cx,A.tx,A.ny,14);FS('decap');cx.shake=18}}}});
   fallAt(cx,t,50,1);drawB(cx,c,t,t>14&&t<50?.7:0);endPool(cx,d,t,54,S.X+40)}})],
 [884,'Pecking Order',crowFin({fx:(cx,t,c,d,S,A)=>{
   if(t===8)S.pk=flock(cx,4,i=>[A.tx+[-.45,.45,-.2,.2][i]*A.hw,A.ny+[2,2,8,8][i]],{then:'peck',s:.52});
   if(t===14)FS('scream');if(t>18&&t<44&&t%5===0){holeB(cx,A.tx+U(-.4,.4)*A.hw,A.ny+U(-2,8),5,5,t,1);FS('squelch',.5)}
   if(t===44){const{top}=cutH(cx,.165,0,0,8);take(cx,top);jet(cx,A.tx,A.ny+4,15);hit(cx,A.hx,A.ny,70,['decap','ripslow'],12,1);
     const hp=top[0];if(hp&&S.pk){const[a,b]=S.pk;for(const q of[a,b]){q.st='carry';q.tx=WX+40;q.ty=A.top-150}a.load={im:hp.im,dx:0,dy:16};a.dropAt=54;
       for(const q of S.pk.slice(2)){q.st='carry';q.tx=WX+70;q.ty=A.top-170}S.hd=a}
     for(const p of top.slice(1))cx.P.add(p.cx,p.cy,U(-3,3),-6,0,null,{img:p.im,vr:U(-8,8)})}
   if(t===56)crowsLeave(cx,cws(cx),-1);fallAt(cx,t,52,1);drawB(cx,c,t,t>16&&t<44?.6:0);endPool(cx,d,t,58,S.X+40)}})],
 [888,'Blackout',crowFin({fx:(cx,t,c,d,S,A)=>{
   if(t===8)flock(cx,22,i=>[A.tx+RX01(-1,1)*A.hw*1.1,A.y(RX01(-.02,.95))],i=>({then:'peck',s:U(.5,.66),spd:U(1,1.3)}));
   if(t===12)FS('scream');if(t>24&&t<50&&t%3===0){FS(['squelch','gut','splat'][t%3],.5);cx.shake=mx(cx.shake||0,3)}
   if(t===50){crowsLeave(cx);S.sk=skelArt(cx,'skeleton');take(cx,BD(cx).slice());meatBits(cx,A.tx,A.y(.5),8,0,.2);bloodburst(cx.P,A.tx,A.y(.5),80,8,3);FS('splatbig');FS('bone')}
   if(t<50)drawB(cx,c,t,t>20?.6:0);
   if(S.sk&&t>=50&&t<60)put(c,S.sk[0],S.sk[1],S.sk[2]);if(t===60&&S.sk){chunkz(cx.P,S.sk[0],S.sk[1],S.sk[2],30,3,2);FS('bone');FS('crush')}
   endPool(cx,d,t,50,S.X)}})]];
for(const[n,nm,fn]of CROWFINS)reg(n,nm,'ultra',fn,{stay:1,only:'jokesta'});

/* older crow finishers Jokesta also gets (everyone else keeps them too) */
const FIN_ALSO={jokesta:[334]};
/* Crow Swarm (334) drew flat black shapes for its birds; it now draws the real crow art with the moonlight rim */
{const _c7=crow7;let cwi=0;crow7=function(g,x,y,s,fl_,dir=1){const im=CROWS_OK()?crowImg():null;if(!(im&&im.complete&&im.naturalWidth))return _c7(g,x,y,s,fl_,dir);
  const RIM=crowRim()||im,RO=RIM===im?0:4,f=CROW_FR[fl_>.15?((Math.floor(x*.37+y*.11)%3+3)%3):3],sc=s*2.7/f[2],w=f[2]*sc,h=f[3]*sc;
  g.save();g.translate(x,y);g.scale(dir,1);g.drawImage(RIM,f[0]+RO-2,f[1]+RO-2,f[2]+4,f[3]+4,-w/2-2*sc,-h/2-2*sc,w+4*sc,h+4*sc);g.restore()}}
/* Crow Swarm: no random gib burst on top of its bone collapse, so nothing is still flying when it ends */
{const F=LIST.find(f=>f.n===334);if(F){const o=F.fx;F.fx=(cx,t,c,d)=>{if(t===0)cx.st._gb=3;o(cx,t,c,d);if(t>=80)for(const q of cx.P.p)if(q.img&&!q.rest)q.g=mx(q.g,1.5)}}}
