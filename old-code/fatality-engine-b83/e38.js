/* ===== e38: review fixes, part 3 — real painted art instead of coded shapes =====
   r_* pieces live on the xprops sheet (painted in the game's style). These versions replace the older helpers of the same name. */
function xpDraw(c,nm,x,y,h,ang=0,ax=.5,ay=1,alpha=1,sx=1){const im=xp(nm,mx(4,h));if(!im)return null;c.fn(g=>{g.save();g.globalAlpha=alpha;g.translate(x,y);g.rotate(ang);g.scale(sx,1);g.drawImage(im,-im.width*ax,-im.height*ay);g.restore()});return im}
function xpFly(cx,nm,x,y,h,vx,vy,vr=10){const im=xp(nm,mx(4,h));if(im)cx.P.add(x,y,vx,vy,0,null,{img:im,vr})}
/* crystals: painted crystal clusters burst out of the body along each spike line */
function f_crystals(cx,t,c,d,P={}){const TC=P.tint||[170,0,20],F=P.fill||[200,10,40],nm=F[0]>230&&F[1]>230?'r_crys_dia':F[1]>180&&F[2]<120?'r_crys_gold':F[2]>200?'r_crys_dia':'r_crys_red';
  const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],ox=sx0(cx)+(b[0]+b[2])/2,oy=sy0(cx)+b[1]+(b[3]-b[1])*.45,st=cx.st;
  if(!st.cr){const r=Rng(8);st.cr=[];for(let k=0;k<11;k++)st.cr.push([r.uniform(0,6.28),r.uniform(70,170),r.uniform(-70,70),r.uniform(0,14)])}
  const k=mn(1,t/28);
  if(t<34){put(c,tint(im,TC,k*.45),sx0(cx)+U(-2,2)*k,sy0(cx));
    for(const[a,L_,dy,t0]of st.cr){const kk=mx(0,mn(1,(t-t0)/14));if(kk<=0)continue;const sx=ox+cos(a)*18,sy=oy+dy;xpDraw(c,nm,sx,sy,L_*kk,a+PI/2,.5,.92);if(t===t0+1){bloodburst(cx.P,sx+cos(a)*L_*.6,sy+sin(a)*L_*.6,6,4,4);FS('ice',.35)}}}
  if(t===34){chunks(cx.P,tint(im,TC,.45),sx0(cx),sy0(cx),7,9,14,14);for(const[a,L_,dy]of st.cr)xpFly(cx,nm,ox,oy+dy,L_*.55,cos(a)*12,sin(a)*10-6,20);
    bloodburst(cx.P,ox,oy,P.blood!=null?P.blood:140,14,14);if(P.sparks)for(let q=0;q<90;q++)cx.P.add(ox,oy,U(-10,10),U(-11,3),U(1.5,3),[230,245,255],{life:40,kind:'spark'});cx.shake=12;flash(cx,3,P.flashc||[255,60,80],30)}}
/* glass: painted crack spreading over the body, real glass shards */
function f_glass(cx,t,c,d){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],cp=[(b[0]+b[2])/2,b[1]+(b[3]-b[1])*.38],st=cx.st;
  if(!st.ang){const r=Rng(5);st.ang=[];for(let k=0;k<11;k++)st.ang.push(r.uniform(0,6.283));st.ang.sort((a,b2)=>a-b2);st.rings=[0,40,95,170,400]}const angs=st.ang,rings=st.rings;
  if(t<28){const k=mn(1,t/14),ox=sx0(cx)+cp[0],oy=sy0(cx)+cp[1];
    {const lv=fl(k*6),ck=memo7(cx,'glk'+lv,()=>{const cr=xp('r_crack',400);const o=copy(im);if(cr&&lv>0){const gg=g2(o),sc=1.4*lv/6,w=cr.width*sc,h=cr.height*sc;gg.globalCompositeOperation='source-atop';gg.globalAlpha=.95;gg.drawImage(cr,cp[0]-w/2,cp[1]-h/2,w,h)}return o});put(c,ck,sx0(cx),sy0(cx))}
    if(t===0){bloodburst(cx.P,ox,oy,20,6,6);cx.shake=6}}
  if(t===28){const[ox,oy]=cp;for(let i=0;i<angs.length;i++){const a0=angs[i],a1=angs[(i+1)%angs.length]+(i===angs.length-1?6.283:0);
      for(let j=0;j<rings.length-1;j++){const r0=rings[j],r1=rings[j+1],pts=[[ox+cos(a0)*r0,oy+sin(a0)*r0],[ox+cos(a1)*r0,oy+sin(a1)*r0],[ox+cos(a1)*r1,oy+sin(a1)*r1],[ox+cos(a0)*r1,oy+sin(a0)*r1]];
        const[p,bx]=piece(im,pts);if(!p||amean(p)<15)continue;
        const am=(a0+a1)/2,sp=6+j*3;cx.P.add(sx0(cx)+bx[0]+p.width/2,sy0(cx)+bx[1]+p.height/2,cos(am)*sp,sin(am)*sp-6,0,null,{img:p,vr:U(-18,18)})}}
    for(let q=0;q<80;q++)cx.P.add(sx0(cx)+ox+U(-40,40),sy0(cx)+oy+U(-40,40),U(-9,9),U(-10,2),U(1.5,3),[235,245,255],{life:40,kind:'spark'});for(let q=0;q<5;q++)xpFly(cx,'r_shards',sx0(cx)+ox,sy0(cx)+oy,U(50,90),U(-10,10),U(-12,-2),U(-20,20));bloodburst(cx.P,sx0(cx)+ox,sy0(cx)+oy,90,10,10);cx.shake=12;flash(cx,3,[230,240,255],30)}
  if(t>28&&t%3===0)for(const q of cx.P.p.slice())if(q.img&&RND()<.15)cx.P.add(q.x+U(-10,10),q.y,0,-1,2,[255,255,255],{life:6,g:0,kind:'spark'});
  pool(d,LX,t,30,70,3,100);doflash(cx)}

/* blood on the camera lens: painted splatters that slide and drip down */
function e_camera(cx,t,c,d,crack=false){const im=cx.L,st=cx.st;
  if(t<12){const s=1+(t/12)**2*5,cxp=LX+(W/2-LX)*t/12,cyp=(GY-im.height/2)+(H/2-(GY-im.height/2))*t/12,a=t*8;c.fn(g=>{g.translate(cxp,cyp);g.rotate(-a*DEG);g.drawImage(im,-im.width*s/2,-im.height*s/2,im.width*s,im.height*s)})}
  if(t===12){const r=Rng(7);st.spl=[];for(let k=0;k<28;k++)st.spl.push([W/2+r.gauss(0,160),H/2+r.gauss(0,110),r.uniform(20,90)]);st.drips=[];for(let k=0;k<16;k++)st.drips.push([W/2+r.gauss(0,200),H/2+r.gauss(0,80),r.uniform(5,12),r.uniform(1,3.5)]);cx.shake=10}
  if(t>=12){const tt=t-12;cx.over.push((c2,d2)=>{
    if(crack){const cr=xp('r_crack',640);if(cr)c2.fn(g=>{g.save();g.globalAlpha=.9;g.drawImage(cr,W/2-cr.width/2,H/2-cr.height/2);g.restore()})}
    lensSplats(c2,st.spl,st.drips,tt)})}}

function lensSplats(c2,spl,drips,tt){const L=xp('r_splat',200);if(!L)return;c2.fn(g=>{g.save();for(let si=0;si<spl.length;si+=(spl.length>12?3:1)){const[x,y,r]=spl[si],h=r*(spl.length>12?2.4:2.2),i=xp('r_splat',h);if(!i)continue;const a=((x*13+y*7)%628)/100;g.globalAlpha=.9;g.save();g.translate(x,y+tt*.6);g.rotate(a);g.drawImage(i,-i.width/2,-i.height/2);g.restore()}
  if(drips)for(let di=0;di<drips.length;di+=3){const[x,y,wd,sp]=drips[di],L_=mn(260,tt*sp*3),i=xp('r_splat',wd*4);if(!i)continue;g.globalAlpha=.8;g.drawImage(i,x-i.width/2,y-i.height/2+L_*.5,i.width*.7,i.height+L_*.5)}g.restore()})}

function f_insideout(cx,t,c,d,P={}){const tc=P.tint||[190,40,40],bc=P.blood||BLOODC,fc=P.flash||[200,0,0],sc_=P.splat||[140,0,8];const im=cx.L,ax=cx.lax,ay=cx.lay,st=cx.st;
  if(t<26){const s=1+(t/26)**2*.7,wob=1+sin(t*1.7)*.05,img=resize(tint(im,tc,t/40),im.width*s*wob,im.height*s/wob);put(c,img,LX-img.width/2+(t>12?U(-3,3):0),GY-img.height);
    if(t>14&&t%3===0)bloodburst(cx.P,LX+U(-40,40),GY-U(100,300),4,3,3,bc)}
  if(t===26){chunks(cx.P,P.chunkTint?tint(im,P.chunkTint,.5):im,LX-ax,GY-ay,9,11,22,24);bloodburst(cx.P,LX,GY-200,260,22,24,bc);cx.shake=14;st.flash=5;
    for(let k=0;k<16;k++)cx.P.add(LX,GY-200,U(-16,16),U(-20,-4),0,null,{img:bonePiece(RI(22,44)),vr:U(-30,30)});
    cx.P.add(LX,GY-260,3,-18,0,null,{img:prop('gore_3',{h:56}),vr:15});cx.P.add(LX,GY-200,-5,-15,0,null,{img:prop('gore_2',{h:50}),vr:-12})}
  flashOver(cx,'flash',fc,30);
  if(t>26){if(!st.scr){st.scr=[];for(let k=0;k<10;k++)st.scr.push([U(100,W-100),U(60,H-200),U(15,50)])}cx.over.push((c2,d2)=>lensSplats(c2,st.scr,null,t-26))}}
/* hands: the painted demon hand (or the smoky shadow hand for dark ones) replaces the line-drawn hand everywhere.
   (wx,wy)=palm, ang=the way the fingers point, the forearm trails back. curl squeezes the fingers shut a little. */
function drawHand(g,wx,wy,ang,s,curl,side,P={}){const sk=P.skin||'#8e1a12',dark=parseInt(sk.slice(1,3),16)<30&&parseInt(sk.slice(5,7),16)<40&&!P.handFire,
  nm=dark?'r_shand':'r_dhand',arm=P.arm!=null?P.arm:260,h=(arm+80)*s*.78,im=xp(nm,mx(8,h));if(!im)return;
  g.save();g.translate(wx,wy);g.rotate(ang+PI/2);g.scale(side<0?-1:1,1-mn(1,curl||0)*.22);g.drawImage(im,-im.width*.42,-im.height*.2);g.restore()}
/* tentacles: painted tentacles rise from the floor, base on the ground, tip curling over the body (in place of the stroked pink tubes) */
function drawTentacle(g,x0,y0,pts,w0,col,t){const e=pts[pts.length-1],L=Math.hypot(e[0]-x0,e[1]-y0)*1.08,im=xp('r_tent',mx(8,L));if(!im)return;
  const a=atan2(e[1]-y0,e[0]-x0)+PI/2,fl_=(e[0]<x0)?-1:1;g.save();g.translate(x0,y0);g.rotate(a*.6+sin(t*.18+x0)*.05);g.scale(fl_*(w0/42),1);g.drawImage(im,-im.width*.3,-im.height);g.restore()}

/* props drawn with painted art: UFO beam, spring glove, trapdoor, conveyor belt, tenderizer, tornado */
function m_ufo(cx,t,c,d){const im=cx.L,T=top7(cx),ux=t<12?LX+600-(600)*(t/12):t<60?LX:LX-(t-60)*40,uy=T-200-(t>60?(t-60)*10:0),up=t>16?mn(T-uy+im.height,ipow(t-16,1.5)*2.2):0;
  if(t>12&&t<46){const bm=xp('r_ufobeam',300);if(bm)c.fn(g=>{g.save();g.globalAlpha=mn(1,(t-12)/4)*.9;g.drawImage(bm,ux-150,uy+10,300,GY-uy+10);g.restore()})}
  if(t<46){const s=t>16?mx(.2,1-(t-16)/40):1,img=memo7(cx,'uf'+fl(s*10),()=>resize(tint(im,[150,255,150],t>16?.3:0),mx(2,im.width*s),mx(2,im.height*s)));put(c,img,LX-img.width/2+sin(t*.3)*6,GY-img.height-up)}
  c.fn(g=>{g.save();g.translate(ux,uy);inkEll(g,0,6,150,30,'#8a9aa6',5);inkEll(g,0,-14,64,40,'rgba(150,220,255,.7)',4,'#0a0606',PI,2*PI);for(let i=0;i<7;i++){const x=-120+i*40,on=(fl(t/3)+i)%3===0;inkEll(g,x,16,7,7,on?'#ffe860':'#806020',2);if(on)glowC(g,x,16,22,[255,230,90],.6)}g.restore()});
  if(t===52){const sk=memo7(cx,'bones',()=>bonePiece(46));for(let i=0;i<6;i++)cx.P.add(LX+U(-30,30),uy+40,U(-2,2),U(2,5),0,null,{img:sk,vr:U(-20,20)});text(cx,'REJECTED',40,uy-80,[150,255,150])}if(t===16)text(cx,'*VWOOOM*',36,uy-80,[150,255,150])}

function m_glove(cx,t,c,d){const im=cx.L,T=top7(cx),hy=T+hgt7(cx)*.3,ext=t<10?0:t<14?(t-10)/4:t<30?1:mx(0,1-(t-30)/8),gx=W+200-(W+200-(LX+60))*ext;
  if(t<14)stand7(cx,c);else if(t<44){const k=(t-14)/30,r=rot(redTint(cx,.2),-k*900,true);put(c,r,LX-r.width/2-k*1300,GY-im.height/2-r.height/2-sin(k*PI)*300)}
  {const gi=xp('r_glove',150);if(gi)c.fn(g=>{g.save();g.translate(gx-70,hy);g.scale(-1,1);const sw=gi.width*.62,len=mx(0,W+400-gx);g.drawImage(gi,sw,0,gi.width-sw,gi.height,-(gi.width-sw),-gi.height/2,gi.width-sw,gi.height);g.drawImage(gi,0,0,sw,gi.height,-(gi.width-sw)-len,-gi.height/2,len,gi.height);g.restore()})}
  if(t===14){text(cx,'POW!',60,T-80,[255,240,90]);cx.shake=16;bloodburst(cx.P,LX+20,hy,100,16,10);for(const q of cx.P.p.slice(-100))q.vx=-abs(q.vx)-6}if(t===40)text(cx,'K.O.',40,GY-500,[255,255,255])}

function m_trapdoor(cx,t,c,d){const im=cx.L,h=im.height,open=t<12?0:mn(1,(t-12)/4),dy=t>12?mn(h+80,ipow(t-12,1.9)*1.6):0;
  {const tr=xp('r_trapdoor',230);if(tr)c.fn(g=>{if(open<=0){g.save();g.fillStyle='rgba(20,12,8,.5)';g.fillRect(LX-130,GY-3,260,8);g.restore()}else{g.save();g.globalAlpha=mn(1,open*1.5);g.drawImage(tr,LX-tr.width/2,GY-tr.height*.62);g.restore()}})}
  if(dy<h+80)sink7(cx,c,dy,cx.L);if(t===10)FS('snap',.7);if(t===26){text(cx,'*SHUNK*',44,GY-120,[255,220,200]);cx.shake=10;bloodburst(cx.P,LX,GY+4,100,12,16);for(const q of cx.P.p.slice(-100))q.vy=-abs(q.vy)}if(t>26&&t<50&&t%5===0)bloodburst(cx.P,LX+U(-80,80),GY,6,4,8)}

function m_conveyor(cx,t,c,d){const im=cx.L,ch=chest(cx,.25),go=t>12?ipow(t-12,1.5)*2.2:0,cxr=LX+340;
  {const bt=xp('r_conveyor',90);if(bt)c.fn(g=>{const w=bt.width*.9,off=(t*8)%w;g.save();g.beginPath();g.rect(LX-400,GY-80,900,200);g.clip();for(let x=LX-400-off;x<LX+500;x+=w)g.drawImage(bt,x,GY-58,w,90);g.restore();g.strokeStyle='#3a3a40';g.lineWidth=6;g.beginPath();g.moveTo(LX-400,-40);g.lineTo(LX+600,-40);g.stroke()})}
  const x=LX+go,vis=mn(im.width,mx(0,cxr-(x-cx.lax)));if(vis>1)put(c,crop(tint(im,[100,0,0],t>12?.2:0),0,0,vis,im.height),x-cx.lax,sy0(cx)+(t>12?sin(t*.6)*3:0));
  c.fn(g=>{const hx=t<12?LX:x;drawChain(g,hx,-40,hx,ch-8,.9);drawHook(g,hx,ch,0,1,t>=12?1:0);for(let i=0;i<9;i++){const sx=cxr+i*14,sw=(x>cxr-80&&x<cxr+200)?sin(t*.8+i)*14:0;g.fillStyle=`rgba(190,200,210,.55)`;g.beginPath();g.moveTo(sx,-40);g.lineTo(sx+12,-40);g.lineTo(sx+12+sw,GY);g.lineTo(sx+sw,GY);g.fill();g.strokeStyle='rgba(60,60,70,.8)';g.lineWidth=1.5;g.stroke()}});
  if(t===12){bloodburst(cx.P,LX,ch,40,6,6);cx.shake=6}if(x>cxr-40&&x<cxr+300&&t%3===0)bloodburst(cx.P,cxr+30,U(GY-300,GY-40),12,9,6);if(t===60)text(cx,'PROCESSED',40,GY-380,[255,255,255])}

function m_tender(cx,t,c,d){const im=cx.L,h=im.height,hits=[10,22,34,46],n=hits.filter(x=>t>=x).length,s=mx(.12,1-n*.22),T=GY-h*s;
  const img=memo7(cx,'tz'+n,()=>resize(tint(im,[120,0,0],n*.08),im.width*(1+n*.25),mx(4,h*s)));put(c,img,LX-img.width/2,GY-img.height);
  let ph=0;for(const x of hits)if(t>=x-8&&t<x+4)ph=t<x?(t-x+8)/8:1-(t-x)/4;const my=T-260+260*ph*ph;
  {const ml=xp('r_tender',190);if(ml)c.fn(g=>{g.save();g.translate(LX,my+30);g.rotate(PI/2);g.scale(2.3,2.3);g.drawImage(ml,-ml.width,-ml.height/2);g.restore()})}
  for(const x of hits)if(t===x){bloodburst(cx.P,LX,GY-10,50,12,10);cx.shake=10;text(cx,'BAM',40,GY-200-n*20,[255,230,180])}if(t>10)d.ellipse([LX-90-n*20,GY-4,LX+90+n*20,GY+12],[...BLOODC,230])}

function m_tornado(cx,t,c,d){const im=cx.L,T=top7(cx),op=t<8?t/8:t<70?1:mx(0,(80-t)/10),lift=t>14?mn(400,ipow(t-14,1.5)*3):0;
  if(t<38){const r=rot(im,t>10?(t-10)*30:0,true);put(c,r,LX-r.width/2+sin(t*.6)*30*(t>10),GY-r.height/2-im.height/2-lift)}
  if(t===38){chunks(cx.P,im,LX-cx.lax,GY-400-cx.lay*.5,7,9,24,10);bloodburst(cx.P,LX,GY-500,120,22,10);cx.shake=8}
  {const tn=xp('r_tornado',780);if(tn)c.fn(g=>{g.save();g.globalAlpha=op*.85;g.translate(LX+sin(t*.12)*24,GY+20);g.scale(1+sin(t*.4)*.04,1);g.drawImage(tn,-tn.width/2,-tn.height);g.restore()})}
  if(t%2===0&&t<70)cx.P.add(LX+U(-200,200),GY-U(0,600),U(-6,6),U(-3,1),U(2,4),[120,100,80],{life:20,kind:'dust',g:0});
  if(t===58)for(const sx of[-30,30])cx.P.add(LX+sx,-40,U(-1,1),4,0,null,{img:memo7(cx,'shoe',()=>{const s=cv(40,20),g=g2(s);g.fillStyle='#1a1414';g.beginPath();g.ellipse(22,12,18,7,0,0,2*PI);g.fill();g.fillRect(4,4,14,10);return s}),vr:15})}

/* coins, bubbles, portals and the fire snake drawn with painted art */
function m_coins(cx,t,c,d){const im=cx.L,gold=memo7(cx,'gold',()=>lumMix(im,[255,200,40],1,.4));
  if(t<18){put(c,memo7(cx,'gold'+fl(t/3),()=>lumMix(im,[255,200,40],fl(t/3)*3/18,.55)),sx0(cx),sy0(cx));if(t%2===0)sparkleBody(cx,[255,240,150],3)}
  if(t===18){const C=xp('r_coins',22);
    for(let k=0;k<140;k++)cx.P.add(LX+U(-60,60),GY-im.height*U(.1,.9),U(-12,12),U(-20,-4),0,null,{img:C,vr:U(-40,40)});bloodburst(cx.P,LX,GY-160,40,10,10);cx.shake=8;text(cx,'KA-CHING!',54,GY-im.height-40,[255,220,60])}
  if(t>18&&t<60)text(cx,'+1000',36,GY-im.height-100-(t-18)*2,[255,255,255],mx(0,255-(t-18)*6));
  if(t>24){xpDraw(c,'r_coins',LX-60,GY+6,64);xpDraw(c,'r_coins',LX+70,GY+8,52,0,.5,1,1,-1)}}

function f_bubble(cx,t,c,d){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],R_=(b[3]-b[1])*.62,lift=t<44?mn(80,t*4):80,ccx=LX,ccy=GY-(b[3]-b[1])*.5-lift;
  if(t<44){put(c,tint(im,[90,0,0],mn(.4,t/80)),sx0(cx)+(t>14?U(-2,2):0),sy0(cx)-lift);const lvl=mx(0,mn(1,(t-10)/30));
    if(lvl>0){const top=ccy+R_-2*R_*lvl+4*sin(t*.5);c.fn(g=>{g.beginPath();g.ellipse(ccx,ccy,R_,R_,0,0,2*PI);g.clip();g.fillStyle=rgba([150,0,10,205]);g.fillRect(ccx-R_,top,2*R_,ccy+R_-top)})}
    {const bw=xp('r_bub_water',2*R_*1.04),bb=xp('r_bub_blood',2*R_*1.04);c.fn(g=>{g.save();if(bw){g.globalAlpha=.75*(1-lvl);g.drawImage(bw,ccx-bw.width/2,ccy-bw.height/2)}if(bb){g.globalAlpha=.8*lvl;g.drawImage(bb,ccx-bb.width/2,ccy-bb.height/2)}g.restore()})}}
  if(t===44){for(let k=0;k<50;k++){const a=k/50*6.283;cx.P.add(ccx+cos(a)*R_,ccy+sin(a)*R_,cos(a)*6,sin(a)*6,U(3,6))}chunks(cx.P,im,sx0(cx),sy0(cx)-lift,6,8,8,6);bloodburst(cx.P,ccx,ccy,200,10,8);cx.shake=10}
  pool(d,LX,t,46,80,4,130)}

function m_bubble(cx,t,c,d){const P=cx.P,cxp=bodyX(cx),cyp=fracY(cx,.5)-(t<12?t*2:24),r0=hgt7(cx)*.62,sq=t<20?1:t<46?1-(t-20)/26*.55:.45,red=clamp((t-26)/18,0,1);
  if(t===0)FS('wsoft');if(t%8===4&&t<46)FS('gurgle',.5);
  if(t<46){rowsD(cx,c,cx.L,fr=>[U(-2,2)*(t>12),-(t<12?t*2:24)+(fr-.5)*hgt7(cx)*(sq-1),sq,1]);{const r=r0*sq*mn(1,t/10),bw=xp('r_bub_water',mx(8,2*r)),bb=xp('r_bub_blood',mx(8,2*r));c.fn(g=>{g.save();if(bw){g.globalAlpha=.7*(1-red);g.drawImage(bw,cxp-bw.width/2,cyp-bw.height/2)}if(bb&&red>0){g.globalAlpha=.75*red;g.drawImage(bb,cxp-bb.width/2,cyp-bb.height/2)}g.restore()})}}
  if(t===46){chunks(P,cx.L,sx0(cx),sy0(cx)-24,8,10,12,14,null,cxp,cyp);goreBurst(P,cxp,cyp,9,12,16,true);bloodburst(P,cxp,cyp,140,14,14);for(let i=0;i<40;i++)P.add(cxp,cyp,U(-12,12),U(-14,4),U(2,4),[170,215,255],{life:RI(20,40),kind:'spark'});FS('explode');FS('splat');cx._flash=1;cx.shake=16}
  if(t>46)pool(d,cxp,t,50,70,3,170)}

function portal(c,x,y,rx,ry,t,k=1){if(k<=0)return;const im=xp('r_portal',mx(8,ry*2.6*k));if(!im)return;c.fn(g=>{g.save();g.translate(x,y);g.rotate(sin(t*.15)*.04);g.scale((rx*2.3*k)/im.width,1);g.drawImage(im,-im.width/2,-im.height/2);g.restore()})}
function m_firesnake(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,28,'special']]);
  if(t>=6&&t<30){const u=(t-6)/24,a=u*PI*10,y=A.top+u*(GY-A.top);xpDraw(c,'r_firesnake',X+Math.cos(a)*60,y+90,190,sin(a)*.25,.5,.8,1,Math.cos(a)>0?1:-1);fireball(c,X+Math.cos(a)*70,y,10);if(t%3===0)FS('fire',.5)}if(t===8)FS('scream',1);
  if(t===32){SEAMP=SEAM_CHAR;for(const f of[.2,.4,.6,.8])cutH(cx,f,(f*10%2?.05:-.05),0,10);SEAMP=null;FS('fireburst');cx._flash=1;S.r=BD(cx).slice().sort((a,b)=>a.cy-b.cy)}
  if(S.r)S.r.forEach((p,i)=>{if(i<S.r.length-1&&t===36+i*4){fly(cx,[p],i%2?6:-6,-4,i%2?10:-10);FS('gut',.5)}});drawB(cx,c,t);fallAt(cx,t,58,1);if(t>32&&t%3===0)ember(cx,X,A.y(U(.2,.9)),2)}

/* chains everywhere use the painted chain art, link by link */
function drawChain(g,x0,y0,x1,y1,s=1){const im=WPN('chain',.7*s);const L=Math.hypot(x1-x0,y1-y0),a=atan2(y1-y0,x1-x0);if(!im||L<2)return;const st=im.width*.9,n=mx(1,Math.ceil(L/st));
  g.save();g.translate(x0,y0);g.rotate(a);g.beginPath();g.rect(-2,-im.height,L+4,im.height*2);g.clip();for(let i=0;i<n;i++)g.drawImage(im,i*st,-im.height/2);g.restore()}
function f_pulled(cx,t,c,d){const st=cx.st,im=cx.L,ax=cx.lax,ay=cx.lay,h=im.height;if(!st.pl)[st.pl,st.pr,st.pm]=cutLR(im);
  const x0=LX-ax,y0=GY-ay,m=st.pm,cy=y0+h*.45,stretch=t<14?0:mn(40,(t-14)*2),split=t>=30,off=split?ipow(t-30,1.5)*3:0;
  put(c,st.pl,x0-(stretch*.5+off),y0);put(c,st.pr,x0+(stretch*.5+off),y0);
  for(const sg of[-1,1]){const end=x0+m+sg*(40+stretch*.5+off),xs=sg<0?-40:W+40;c.fn(g=>drawChain(g,xs,cy+(t<14?6:0),end,cy,1.3))}
  if(split&&t<34){bloodburst(cx.P,x0+m,cy,40,8,12);cx.shake=8}
  if(split&&t%2===0&&t<60)for(const sg of[-1,1])cx.P.add(x0+m+sg*(40+off),cy+U(-80,80),sg*2,U(-3,1),4);
  if(t>14&&t<30&&t%3===0)bloodburst(cx.P,x0+m,cy+U(-60,60),4,3,3)}

function f_quake(cx,t,c,d,M='blood'){const LAVA=M==='lava',ICE=M==='ice',cf=LAVA?[40,8,0,255]:ICE?[8,16,40,255]:[8,4,4,255],m1=LAVA?[255,110,20]:ICE?[120,220,255]:[255,90,20],m2=LAVA?[255,230,120]:ICE?[235,250,255]:[255,220,120];const im=cx.L,op=t<34?mn(1,t/10):mx(0,1-(t-34)/4),r=Rng(4),xs=[],ys=[];for(let k=0;k<21;k++){xs.push(LX-300+k*30);ys.push(r.uniform(-6,6))}
  const wd=xs.map((_,k)=>sin(k/20*PI)*46*op);
  if(op>.02){const fc=xp('r_floorcrack',300);if(fc)c.fn(g=>{g.save();g.translate(LX,GY+8);g.scale(1.15,.22+op*.3);if(ICE)g.filter='hue-rotate(170deg) saturate(.6) brightness(1.2)';g.drawImage(fc,-fc.width/2,-fc.height*.55);g.restore()});if(LAVA&&t>6&&t<60)flames(c,LX,GY-4,140*op,520,t,30,op)}
  if(t<34)cx.shake=mx(cx.shake,4);
  const im2=ICE?(cx.st.qi||(cx.st.qi=iceOf(im,[150,210,255]))):LAVA?tint(im,[255,100,20],mn(.5,t/40)):im;if(t<12)put(c,ICE&&t>4?im2:im,sx0(cx)+U(-4,4),sy0(cx));else if(t<34){const dy=(t-12)**2*1.2,vis=fl(mx(0,cx.lay-dy))-20;if(vis>1)put(c,crop(im2,0,0,im.width,vis),sx0(cx),sy0(cx)+dy)}
  if(t===38){cx.shake=16;for(let k=0;k<130;k++)cx.P.add(LX+U(-40,40),GY,U(-6,6),U(-22,-8),U(3,7),LAVA?[255,RI(90,200),30]:ICE&&k%2?[220,240,255]:BLOODC,LAVA?{life:50,kind:'spark'}:{});for(let k=0;k<30;k++)cx.P.add(LX+U(-200,200),GY,U(-6,6),U(-10,-3),U(3,6),[90,80,70],{life:40,kind:'dust'})}
  if(t>38)d.line([LX-300,GY+4,LX+300,GY+4],[60,10,10,255],3);pool(d,LX,t,38,50,4,110)}

function f_sonic(cx,t,c,d){const im=cx.L,w=im.width,h=im.height;
  if(t%2===0&&t<34)for(let k=0;k<10;k++){const a=U(-1.1,1.1),r0=U(40,120);cx.P.add(cx.wx+90+cos(a)*r0,GY-220+sin(a)*r0,cos(a)*U(10,16),sin(a)*U(10,16),U(2,4),[235,240,255],{life:16,kind:'dust',g:0})}
  if(t<30){const A=mn(26,t*1.2),p=pix(im),a=p.d,o=new Uint8ClampedArray(a.length);for(let y=0;y<h;y++){const s=fl(A*sin(y*.06-t*.9));for(let x=0;x<w;x++){const sx=((x-s)%w+w)%w,i=(y*w+x)*4,j=(y*w+sx)*4;o[i]=a[j];o[i+1]=a[j+1];o[i+2]=a[j+2];o[i+3]=a[j+3]}}
    p.id.data.set(o);put(c,unpix(p),sx0(cx),sy0(cx));if(t%5===0)bloodburst(cx.P,LX,sy0(cx)+U(60,300),6,8,4)}
  if(t===30){const n=10,bh=fl(h/n);for(let k=0;k<n;k++){const p=crop(im,0,k*bh,w,(k+1)*bh);if(amean(p)<10)continue;cx.P.add(sx0(cx)+w/2,sy0(cx)+k*bh+bh/2,U(16,30),U(-6,2),0,null,{img:p,vr:U(-15,15),g:.3})}
    for(let k=0;k<140;k++)cx.P.add(LX,sy0(cx)+U(40,h),U(12,30),U(-6,3),U(2,6));cx.shake=14}}

function f_xray(cx,t,c,d,col=[255,60,40]){const[sk,sx,sy]=skel_for(cx);
  if(t<40){if(t%3!==2)lightning(d,cx.wx+60,GY-200,LX,GY-240,col,5,t);
    if(fl(t/2)%2===0){if(!cx.st.xs)cx.st.xs=lumMix(cx.L,col,.75,.7);put(c,cx.st.xs,LX-cx.lax,GY-cx.lay);put(c,sk,sx,sy)}
    else put(c,cx.L,LX-cx.lax+U(-6,6),GY-cx.lay);
    if(t%4===0)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[...col,16]))}
  else if(t<52){put(c,sk,sx+U(-2,2),sy);smoke(cx.P,LX,sy+40,2);if(t===40)chunks(cx.P,tint(cx.L,[20,10,10],.7),LX-cx.lax,GY-cx.lay,6,8,6,6)}
  else collapse_bones(cx,t-52,c,d,LX)}


/* sound and shock waves: rushing air particles instead of drawn rings */
function m_shockwave(cx,t,c,d){const P=[4,16,28];if(t<36){rowsD(cx,c,t>16?redTint(cx,.2):cx.L,fr=>{let s=1,dx=0;for(const p of P){const pos=1-(t-p)/12;if(t<p||pos<-.2)continue;const gss=Math.exp(-ipow((fr-pos)/.06,2));s+=gss*(.35+P.indexOf(p)*.25);dx+=gss*sin(t)*6}return[dx,0,s,1]},2);for(const p of P){const pos=1-(t-p)/12;if(t<p||pos<0)continue;for(let k=0;k<6;k++){const a=U(0,6.28);cx.P.add(bodyX(cx)+cos(a)*90,fracY(cx,pos)+sin(a)*12,cos(a)*4,sin(a)*1.5,U(2,3.5),[240,235,230],{life:10,kind:'dust',g:0})}}}
  else e_explode(cx,t-36,c,d,null,4,8,16);for(const p of P)if(t===p){cx.shake=6;bloodburst(cx.P,bodyX(cx),GY-10,10,8,6)}if(t===36){cx.shake=14;bloodburst(cx.P,bodyX(cx),fracY(cx,.5),140,16,10)}}

function m_scream(cx,t,c,d){const P=cx.P,S=skelArt(cx),mus=memo7(cx,'muscle',()=>tint(cx.L,[150,10,20],.72));
  if(t===0){FS('scream',1);FS('wdark')}if(t%9===3&&t<56)FS('rip',.5);
  if(t<58&&t%2===0)for(let k=0;k<8;k++){const a=U(-.7,.7),r=U(20,60);cx.P.add(WX+90+cos(a)*r,fracY(cx,.12)+sin(a)*r,cos(a)*U(9,14),sin(a)*U(9,14),U(2,3.5),[230,220,255],{life:20,kind:'dust',g:0})}
  if(t<22){stand7(cx,c,3);rowsD(cx,c,mus,fr=>[U(-2,2),0,1,clamp((t-6)/14,0,1)*.9])}
  else if(t<40&&S){stand7(cx,c,3,mus);put(c,memo7(cx,'scs'+(t-22>>2),()=>fade(S[0],clamp((t-22)/16,0,1))),S[1],S[2])}
  else if(t<58&&S)put(c,S[0],S[1]+U(-2,2),S[2]);
  if(t>8&&t<40&&t%2===0)splash(P,bodyX(cx)+U(-20,20),fracY(cx,U(.1,.8)),6,9,5);
  if(t===58&&S){chunks(P,S[0],S[1],S[2],5,8,10,12);goreBurst(P,bodyX(cx),chestY(cx),6,9,12,false);FS('bone');FS('crush');cx.shake=12}
  if(t>58){const pile=gp('bonepile',.9);if(pile)put(c,pile,bodyX(cx)-pile.width/2,GY+6-pile.height*mn(1,(t-58)/8))}}

/* tar: the body darkens but keeps its shading, and the floor is a real tar puddle */
var m_tar_new=(cx,t,c,d)=>{if(!cx.st.base)cx.st.base=cx.L;const lv=fl(mn(.8,t/50)*10);cx.L=memo7(cx,'tar'+lv,()=>lumMix(cx.st.base,[22,18,16],lv/10,.4));
  xpDraw(c,'r_tar',LX,GY+34,70,0,.5,1,mn(1,t/6),2.4);e_sink(cx,t,c,d,[8,6,6],null,.8,true,4);if(t%5===0)FS('gurgle',.35)};

for(const f of LIST)if(f.n===290)f.fx=m_tar_new;

/* coal keeps his shading with a smouldering glow; spider wraps him in a real silk cocoon */
function m_coal(cx,t,c,d){const st=cx.st;if(!st.base)st.base=cx.L;const im=st.base;
  if(t<34){{const lv=fl(mn(1,t/16)*8);put(c,memo7(cx,'coal'+lv,()=>lumMix(im,[30,26,24],lv/8,.45)),sx0(cx),sy0(cx));if(t>12){const gl=memo7(cx,'coalG',()=>glowIm(lumMix(im,[30,26,24],1,.45),.9));c.fn(g=>{g.save();g.globalAlpha=.25+.2*sin(t*.7);g.drawImage(gl,sx0(cx),sy0(cx));g.restore()});if(t%2===0)sparkleBody(cx,[255,140,40],3)}}}
  else{if(!st.cl){st.cl=lumMix(im,[30,26,24],1,.45);cx.L=st.cl;st.dn=null}e_dust(cx,t-34+6,c,d,[255,110,30],true);}
  if(t>8&&t<60&&t%3===0)smoke(cx.P,LX,GY-U(60,300),1,[50,48,46],40)}

function p_spider(cx,t,c,d){const A=AN(cx),hgt=A.bot-A.top,sp=xp('r_spider',150),co=xp('r_cocoon',hgt*1.05),down=GY-hgt-40;let sy;
  if(t<16)sy=-200+(down+200)*(t/16);else if(t<30)sy=down;else if(t<60)sy=down-ipow(t-30,1.7)*3;else sy=-900;
  d.line([tX(cx),-10,tX(cx),sy+10],[230,230,230,170],2);
  if(t<26){stand7(cx,c,t>16?3:0);if(t===18){bloodburst(cx.P,tX(cx),A.y(.2),30,6,6);FS('squelch')}}
  else if(t<60&&co){if(t===26){FS('wsoft');FS('scream',.8)}c.fn(g=>g.drawImage(co,tX(cx)-co.width/2,sy+40+(t<30?(A.top-sy-40):0)));if(t%3===0)cx.P.add(tX(cx)+U(-20,20),sy+60+hgt,0,2,3)}
  if(t===62&&co){cx.P.add(tX(cx),-60,U(-1,1),10,0,null,{img:co,vr:U(-4,4)});FS('crush',.8)}if(t===70){bloodburst(cx.P,tX(cx),GY-20,80,10,6);FS('splatbig')}
  if(sp&&t<60)c.fn(g=>g.drawImage(sp,tX(cx)-sp.width/2,sy-sp.height*.6))}
