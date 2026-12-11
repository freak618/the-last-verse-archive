/* ==================== FATALITIES ====================
   97 finishing moves drawn in code over the loser's own sprite (plus a few prop pictures).
   Each move plays in its own picture space: 1280x720, floor at y=640, loser standing at x=800,
   winner at x=470, 30 frames a second. Every frame is recorded as a short list of drawing
   commands and replayed into the world at the loser's feet, mirrored when the winner stands
   on the right, so it stays sharp at any zoom. Nothing here changes the fight: the move is
   picked and timed inside update(), and the pictures are drawn from their own seeded random. */
const FATAL=(()=>{
const W=1280,H=720,GY=640,LX=800,WX=470,K=640/468,INTRO=18,STRIKE=12,EFF=96,TOTAL=INTRO+STRIKE+EFF,BLOODC=[170,8,14];
const PI=Math.PI,DEG=PI/180;
/* ---------- random: one seeded stream for the pictures, so a move looks the same on every screen ---------- */
function mkRng(seed){let s=(seed>>>0)||1;const f=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
  return{random:f,uniform:(a,b)=>a+(b-a)*f(),randint:(a,b)=>a+Math.floor(f()*(b-a+1)),integers:(a,b)=>a+Math.floor(f()*(b-a)),choice:a=>a[Math.floor(f()*a.length)],
    gauss:(m,sd)=>{let u=0;while(!u)u=f();return m+sd*Math.sqrt(-2*Math.log(u))*Math.cos(2*PI*f())}}}
let VR=mkRng(1);
const U=(a,b)=>VR.uniform(a,b),RI=(a,b)=>VR.randint(a,b),CHO=a=>VR.choice(a),RND=()=>VR.random();
const Rng=seed=>mkRng(Math.imul((seed|0)+7,2654435761)^0x5bd1e995);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mn=Math.min,mx=Math.max,sin=Math.sin,cos=Math.cos,abs=Math.abs,fl=Math.floor,sqrt=Math.sqrt,atan2=Math.atan2;
const ipow=(a,b)=>a<=0?0:Math.pow(a,b);
/* ---------- images are plain canvases ---------- */
function cv(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w)||1);c.height=Math.max(1,Math.round(h)||1);return c}
const g2=c=>c.getContext('2d');
function copy(im){const c=cv(im.width,im.height);g2(c).drawImage(im,0,0);return c}
function crop(im,x0,y0,x1,y1){x0=Math.round(x0);y0=Math.round(y0);const c=cv(Math.round(x1)-x0,Math.round(y1)-y0);g2(c).drawImage(im,-x0,-y0);return c}
function resize(im,w,h){w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));if(w===im.width&&h===im.height)return im;const c=cv(w,h),g=g2(c);g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);return c}
/* PIL rotate: positive degrees turn counter-clockwise; expand grows the picture to hold all of it */
function rot(im,deg,expand=false,center=null){if(!deg)return im;const a=-deg*DEG,w=im.width,h=im.height;
  if(expand){const C=abs(cos(a)),S=abs(sin(a)),nw=Math.ceil(w*C+h*S-1e-6),nh=Math.ceil(w*S+h*C-1e-6),c=cv(nw,nh),g=g2(c);g.translate(nw/2,nh/2);g.rotate(a);g.drawImage(im,-w/2,-h/2);return c}
  const c=cv(w,h),g=g2(c),cx_=center?center[0]:w/2,cy_=center?center[1]:h/2;g.translate(cx_,cy_);g.rotate(a);g.drawImage(im,-cx_,-cy_);return c}
function flipLR(im){const c=cv(im.width,im.height),g=g2(c);g.translate(im.width,0);g.scale(-1,1);g.drawImage(im,0,0);return c}
function flipTB(im){const c=cv(im.width,im.height),g=g2(c);g.translate(0,im.height);g.scale(1,-1);g.drawImage(im,0,0);return c}
function pix(im){const g=im.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,im.width,im.height);return{d:d.data,w:im.width,h:im.height,id:d}}
function unpix(p){const c=cv(p.w,p.h);g2(c).putImageData(p.id,0,0);return c}
function blank(w,h){const c=cv(w,h);return{d:g2(c).createImageData(c.width,c.height),c}}
const BB=new WeakMap();
function bbox(im){let b=BB.get(im);if(b!==undefined)return b;const p=pix(im),d=p.d;let x0=p.w,y0=p.h,x1=-1,y1=-1;
  for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++)if(d[(y*p.w+x)*4+3]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  b=x1<0?null:[x0,y0,x1+1,y1+1];BB.set(im,b);return b}
function amean(im){const p=pix(im),d=p.d;let s=0;for(let i=3;i<d.length;i+=4)s+=d[i];return s/(p.w*p.h)}
function tint(im,col,amt){if(amt<=0)return im;const c=copy(im),g=g2(c),rgb=`${col[0]|0},${col[1]|0},${col[2]|0}`;
  /* dark tints (shadows, silhouettes) stay flat on purpose; every other tint keeps the sprite's own light and shade (colour blend), so a body
     turning red, green, gold or pink still reads as a shaded body instead of a flat cut-out */
  if(col[0]+col[1]+col[2]<150){g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(${rgb},${mn(1,amt)})`;g.fillRect(0,0,c.width,c.height);return c}
  const a=mn(1,amt);g.globalCompositeOperation='color';g.fillStyle=`rgba(${rgb},${mn(1,a*1.15)})`;g.fillRect(0,0,c.width,c.height);
  g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(${rgb},${a*.28})`;g.fillRect(0,0,c.width,c.height);
  g.globalCompositeOperation='destination-in';g.globalAlpha=1;g.drawImage(im,0,0);return c}
function fade(im,a){if(a>=1)return im;const c=cv(im.width,im.height),g=g2(c);g.globalAlpha=mx(0,a);g.drawImage(im,0,0);return c}
function solid(w,h,col){const c=cv(w,h),g=g2(c);g.fillStyle=rgba(col);g.fillRect(0,0,c.width,c.height);return c}
/* per-pixel pass: fn(i,x,y,d) edits the RGBA array d in place at index i */
function mapPix(im,fn){const p=pix(im),d=p.d,w=p.w,h=p.h;for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4)if(d[i+3])fn(i,x,y,d);return unpix(p)}
function noise(w,h,seed){const r=mkRng(seed*977+31),n=new Float32Array(w*h);for(let i=0;i<n.length;i++)n[i]=r.random();return n}
let NB=false;/* blood off: red turns to dark grime */
function rgba(c,a){if(!c)return'rgba(0,0,0,0)';const A=a!=null?a:c.length>3?c[3]:255;if(NB&&isRed(c))return`rgba(38,34,32,${clamp(A,0,255)/255})`;return`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${clamp(A,0,255)/255})`}
/* ---------- a recorded layer: drawing calls become a list replayed every screen frame ---------- */
class Rec{constructor(){this.ops=[];this.fills=[]}
  put(im,x,y){if(!im)return;if(x>=W+700||y>=H+300||x+im.width<=-700||y+im.height<=-1200)return;x=Math.round(x);y=Math.round(y);this.ops.push(g=>g.drawImage(im,x,y))}
  _pts(p){if(p.length&&Array.isArray(p[0]))return p;const o=[];for(let i=0;i+1<p.length;i+=2)o.push([p[i],p[i+1]]);return o}
  ellipse(b,fill,outline,width=1){const[x0,y0,x1,y1]=b,rx=(x1-x0)/2,ry=(y1-y0)/2;if(rx<=0||ry<=0)return;const cx_=x0+rx,cy_=y0+ry;
    this.ops.push(g=>{g.beginPath();g.ellipse(cx_,cy_,rx,ry,0,0,2*PI);if(fill){g.fillStyle=rgba(fill);g.fill()}
      if(outline){const iw=mn(width/2,rx,ry);g.beginPath();g.ellipse(cx_,cy_,mx(.1,rx-iw),mx(.1,ry-iw),0,0,2*PI);g.lineWidth=width;g.strokeStyle=rgba(outline);g.stroke()}})}
  rectangle(b,fill,outline,width=1){const[x0,y0,x1,y1]=b;
    if(this.screen&&x0<=0&&x1>=W){if(fill)this.fills.push({y0,y1,fill});return}
    this.ops.push(g=>{if(fill){g.fillStyle=rgba(fill);g.fillRect(x0,y0,x1-x0+1,y1-y0+1)}if(outline){g.lineWidth=width;g.strokeStyle=rgba(outline);g.strokeRect(x0+width/2,y0+width/2,x1-x0+1-width,y1-y0+1-width)}})}
  line(p,fill,width=1){p=this._pts(p);if(p.length<2)return;this.ops.push(g=>{g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.lineWidth=width;g.lineJoin='round';g.lineCap=width>2?'round':'butt';g.strokeStyle=rgba(fill);g.stroke()})}
  polygon(p,fill,outline){p=this._pts(p);if(p.length<3)return;this.ops.push(g=>{g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();if(fill){g.fillStyle=rgba(fill);g.fill()}if(outline){g.lineWidth=1;g.strokeStyle=rgba(outline);g.stroke()}})}
  arc(b,a0,a1,fill,width=1){const[x0,y0,x1,y1]=b,rx=(x1-x0)/2,ry=(y1-y0)/2;if(rx<=0||ry<=0)return;const iw=mn(width/2,rx,ry);
    this.ops.push(g=>{g.beginPath();g.ellipse(x0+rx,y0+ry,mx(.1,rx-iw),mx(.1,ry-iw),0,a0*DEG,a1*DEG);g.lineWidth=width;g.strokeStyle=rgba(fill);g.stroke()})}
  fn(f){this.ops.push(f)}}
function put(c,im,x,y){c.put(im,x,y)}
/* ---------- particles (same rules as the video renderer) ---------- */
class Parts{constructor(){this.p=[];this.splats=[];this.jets=[];this.ni=[];this.nb=0;this.land=[]}
  add(x,y,vx,vy,r,col=BLOODC,o={}){if(!o.img&&(o.kind||'blood')==='blood'){if(this.p.length>2400)return;if(!this._in)this.nb++}
    if(o.img&&!o.nogore&&!o.gp&&o.kind!=='fadeimg')this.ni.push([x,y]);this.p.push({gore:!!(o.img&&!o.nogore&&o.kind!=='fadeimg'),x,y,vx,vy,r,col:col||BLOODC,life:o.life!=null?o.life:999,img:o.img||null,a:0,vr:o.vr||0,rest:false,g:o.g!=null?o.g:.55,kind:o.kind||'blood',age:0,rb:!!o.rb})}
  step(){/* arterial jets: a wound keeps pumping in beats for a second or so after a big hit */
    for(const j of this.jets){j.t++;if(j.t%6<2){const fade=1-j.t/j.dur*.55;for(let i=0;i<8;i++){const a=j.a+U(-.16,.16),v=j.pw*fade*U(.65,1.1);this.add(j.x+U(-4,4),j.y+U(-4,4),Math.cos(a)*v,Math.sin(a)*v,U(1.8,4.6),j.col)}}}
    this.jets=this.jets.filter(j=>j.t<j.dur);
    this._in=1;   /* broken pieces bleed: a trail of drops while they fly, a pool that keeps oozing where they lie */
    for(const q of this.p)if(q.gore&&q.img){if(!q.rest){if(q.age%2===0&&q.age<100)this.add(q.x+U(-4,4),q.y+U(-4,4),q.vx*.25+U(-.7,.7),q.vy*.25+U(-.5,.8),U(1.4,3.4),BLOODC)}
      else if(q.age%12===0&&q.age<160)this.splats.push([q.x+U(-10,10),GY+4+U(-4,9),U(3,8),BLOODC])}
    this._in=0;
    for(const q of this.p){q.age++;if(q.rest)continue;q.vy+=q.g;q.x+=q.vx;q.y+=q.vy;q.a+=q.vr;q.life--;
      if(q.kind==='smoke'){q.vx*=.98;q.r*=1.015;continue}
      const bot=q.img?(q.rb?(Math.abs(Math.cos(q.a*DEG))*q.img.height+Math.abs(Math.sin(q.a*DEG))*q.img.width)*.38:q.img.height*.35):q.r;
      if(q.y+bot>=GY+6&&q.g>0){q.y=GY+6-bot;
        if(!q.img){if(q.kind==='blood')this.splats.push([q.x,GY+4+U(-6,10),q.r*U(1.4,2.4),q.col]);q.life=0}
        else{if(q.gore&&!q.landed&&q.vy>3){q.landed=1;this.land.push(q.x)}q.vy*=-.35;q.vx*=.6;q.vr*=.5;if(abs(q.vy)<1.5){q.rest=true;q.vy=0}}}}
    this.p=this.p.filter(q=>q.life>0&&q.x>-300&&q.x<W+300&&q.y>-900&&q.y<H+200);
    if(this.splats.length>600)this.splats.splice(0,this.splats.length-400)}
  draw(c){const sp=this.splats.slice(-400),dots=[],imgs=[];
    for(const q of this.p){if(q.img){let al=1;if(q.life<20&&q.kind==='fadeimg')al=mx(0,q.life/20);imgs.push([q.img,q.x,q.y,q.a,al])}
      else{let al=240;if(q.kind==='smoke'||q.kind==='spark'||q.kind==='dust'||q.kind==='rain')al=clamp(q.life/25,0,1)*(q.kind==='smoke'?150:230);dots.push([q.x,q.y,q.r,q.col,al,q.kind==='rain'?[q.vx,q.vy]:null,q.kind,q.rest?0:q.vx,q.rest?0:q.vy])}}
    c.fn(g=>{for(const[x,y,r,col]of sp){g.fillStyle=rgba(col,220);g.beginPath();g.ellipse(x,y,mx(.1,r),mx(.1,r*.3),0,0,2*PI);g.fill()}});
    c.fn(g=>{for(const[x,y,r,col,al,rv,kd,vx,vy]of dots){if(rv){g.strokeStyle=rgba(col,al);g.lineWidth=mx(1,r|0);g.beginPath();g.moveTo(x,y);g.lineTo(x-rv[0]*2,y-rv[1]*2);g.stroke()}
        else if(kd==='smoke'){const rr=mx(2,r*1.9),gr=g.createRadialGradient(x,y,0,x,y,rr);gr.addColorStop(0,rgba(col,al*.55));gr.addColorStop(1,rgba(col,0));g.fillStyle=gr;g.fillRect(x-rr,y-rr,rr*2,rr*2)}
        else if(kd==='blood'&&r>1.2&&(vx||vy)){/* flying blood: a round drop with a short thin tail behind it */const sp_=Math.hypot(vx,vy),rr=r*.85;g.fillStyle=rgba(col,al);g.beginPath();g.arc(x,y,rr,0,2*PI);g.fill();if(sp_>2){const L=mn(rr*2.6,sp_*.5)/sp_;g.strokeStyle=rgba(col,al*.85);g.lineCap='round';g.lineWidth=rr*.9;g.beginPath();g.moveTo(x,y);g.lineTo(x-vx*L,y-vy*L);g.stroke()}}
        else{g.fillStyle=rgba(col,al);g.beginPath();g.arc(x,y,mx(.3,r),0,2*PI);g.fill()}}
      for(const[im,x,y,a,al]of imgs){g.save();g.globalAlpha=al;g.translate(x,y);if(a)g.rotate(-a*DEG);g.drawImage(im,-im.width/2,-im.height/2);g.restore()}})}}
function isRed(c){return c&&c[0]>90&&c[1]<60&&c[2]<60}
/* ---------- sound: the game's sample kit (fatSnd lives outside, in the game). Every effect below calls FS at its moment ---------- */
/* in a tearing fatality the first bit of gore brings the long movie rip with it */
const RIPN=/rip|tear|pull|flay|peel|skin|limb|spine|wishbone|split/i;
function FS(g,v=1){try{if(typeof FV!=='undefined'&&FV.i>=TOTAL)return;if(CUR&&!CUR.st._rs&&FV.fat&&RIPN.test(FV.fat.name)&&(g==='rip'||FS_GORE.test(g))){CUR.st._rs=1;if(g==='rip')g='ripslow';else if(typeof fatSnd==='function')fatSnd('ripslow',1)}if(typeof fatSnd==='function'&&fatSnd(g,v)&&CUR){CUR._snd=1;CUR._ls=FV.i}if(CUR&&CUR._mach&&FS_GORE.test(g))machHit(99);if(CUR&&FV.fat&&FV.i>=INTRO+STRIKE+4&&ACIDN.test(FV.fat.name)&&ACIDS.test(g)&&!(FV.i-(CUR._bl??-99)<45)){CUR._bl=FV.i;fatSnd('boil',g==='scream'?.95:.8)}}catch(e){}}
const FS_GORE=/^(splat|spray|gut|rip|gib|crush|bone|snap|explode|squelch|chop)$/;
/* acid finishers: the acid boils under every scream and sizzle (a 2.5 s boil at most every 1.5 s, so it never stops while he is in it) */
const ACIDN=/acid/i,ACIDS=/^(scream|sizzle|gurgle|burn)$/;
const FS_WORDS=[[/R+I+P|SHR+I|TEAR/,'rip'],[/SNAP|TWANG/,'snap'],[/CRUNCH|KRUNCH|KR+A+C*K|CRACK|KRAK|CRUSH|CRNCH/,'bone'],[/SPL|SPLAT|SPLOSH/,'explode'],[/SHL|SQU|SKWE|BLORT|SLURP|SLORP|GLOOP|SHLOO/,'squelch'],
  [/SH+N+K|SHH+K|SHUNK|CHOP|SLICE|SHHLICK|SHK/,'chop'],[/BOOM|BLAMM|KA-?POW|KABLAM/,'blast'],[/POP|VWOOM|FWOOMP/,'explode'],[/THUMP|THUD|WHAM|BAM|POW|THOOM|THUNK/,'bash'],[/FW|WHOO|WHOOM/,'fireburst'],
  [/SHATTER|KS+H|KRS+H|KSS/,'ice'],[/BZ|ZZ/,'zap'],[/HS+|SS+|SIZZ|CRACKLE/,'sizzle'],[/NN+G|HH+H|GRR/,'breath']];
/* machines: the sound that runs while the machine works, and the sound when it bites into the body */
const MACH={116:'chainsaw',243:'chainsaw',323:'drill',101:'saw',172:'saw',238:'saw',303:'saw',283:'pend',284:'pend',106:'throw',242:'throw',85:'grinder',
  103:'press',241:'press',301:'press',319:'fan',314:'belt'};
const MRUN={chainsaw:'chainsaw',drill:'drill',saw:'saw',grinder:'saw',press:'press',fan:'fan',belt:'fanup',throw:'sawrev'};
const MHIT={chainsaw:'sawflesh',drill:'sawflesh',saw:'grind',pend:'grind',throw:'grind',grinder:'grind',press:'compact',fan:'grind',belt:'grind'};
const BLAST=new Set([6,152,153,154,157,159,189,245,250,295,296,300,305]);
function machHit(n){const C=CUR;if(!C||!C._mach||n<25||(C._mh|0)>=2||FV.i-(C._mt|0)<25)return;C._mh=(C._mh|0)+1;C._mt=FV.i;FS(MHIT[C._mach]);if(C._mh===1&&C._mach!=='press')FS('scream',1)}
function FS_text(s){const u=String(s).toUpperCase().replace(/[^A-Z-]/g,'');for(const[r,g]of FS_WORDS)if(r.test(u)){FS(g,1);return}}
const BLOOD_X=1.8;   /* every burst throws this many times the drops it asks for, plus a fine mist and, for big ones, a pumping jet */
function bloodburst(P,x,y,n=40,sp=9,up=10,col=BLOODC){if(n>=8)FS(n>=150?'spray':'splat',n<30?.35:mn(1,.5+n/160));const m=fl(n*BLOOD_X);for(let i=0;i<m;i++)P.add(x,y,U(-sp,sp),U(-up,2),U(2,6),col);
  if(n>=6){const k=mn(48,fl(n*.6));for(let i=0;i<k;i++)P.add(x+U(-6,6),y+U(-6,6),U(-sp,sp)*1.3,U(-up*1.25,1),U(.8,1.8),col)}
  if(n>=40&&P.jets&&P.jets.length<4)P.jets.push({x,y,col,t:0,a:U(-2.5,-.65),pw:mn(17,7+n/22),dur:RI(18,32)})}
/* a quiet splash of blood (no sound of its own) */
function splash(P,x,y,n=10,sp=5,up=5,col=BLOODC){P._in=1;for(let i=0;i<n;i++)P.add(x+U(-6,6),y,U(-sp,sp),U(-up,1),U(1.6,4.4),col);P._in=0}
/* the gore and sound director: runs every frame after the finisher's own code */
const CAT=[[/acid|melt|dissolv|sizzl|corro|toxic|slime|ooze|goo|liquef/i,['sizzle','gurgle','squelch']],
  [/burn|fire|flame|inferno|lava|magma|torch|napalm|cook|roast|grill|incinerat|blaze|ember|scorch|molten|furnace|hellfire|combust/i,['burn','fire','sizzle']],[/ice|freez|frost|cryo|snow|glacier|shatter/i,['frost','ice']],
  [/electr|shock|zap|tesla|lightning|volt|thunder|plasma|laser|taser/i,['crackle','zap','electro']],[/stone|petrif|statue|dust|sand|crumbl|gold|glass|crystal|ash/i,['rumble','crush']]];
function direct(cx,t,P){if(t<0)return;const fat=FV.fat;
  if(cx._cat===undefined){cx._cat=null;if(cx._mach)cx._cat=[MRUN[cx._mach]||'grind',MHIT[cx._mach]||'grind'];else for(const[r,b]of CAT)if(r.test(fat.name)){cx._cat=b;break}if(!cx._cat)cx._cat=['gurgle','squelch','gut','breath']}
  /* pieces broke off this frame: blood bursts out where they came from */
  if(P.ni.length){cx._gk=(cx._gk|0)+P.ni.length;cx._gx=(cx._gx||0)+P.ni.reduce((a,b)=>a+b[0],0);cx._gy=(cx._gy||0)+P.ni.reduce((a,b)=>a+b[1],0);P.ni=[]}
  if(cx._gk&&FV.i-(cx._gt|0)>=3){const k=cx._gk,x=cx._gx/k,y=cx._gy/k;cx._gk=cx._gx=cx._gy=0;cx._gt=FV.i;
    bloodburst(P,x,y,mn(110,22+k*7),10,12);splash(P,x,y,mn(40,6+k*3),12,14,[110,4,10]);if(k>=6&&typeof goreBurst==='function'){const first=!cx.st._gb;cx.st._gb=(cx.st._gb|0)+1;if(cx.st._gb<=3)goreBurst(P,x,y,first?11:5,11,18,first);if(first)cx._flash=1}if(k>=3)FS('gib',.75);if(k>=5&&t>16&&!cx.st._sc2){cx.st._sc2=1;FS('scream',.7)}}
  /* pieces hitting the floor */
  if(P.land.length){for(const x of P.land.slice(0,4))splash(P,x,GY-2,8,6,5);if(FV.i-(cx._lt|0)>=4){cx._lt=FV.i;FS(P.land.length>2?'squelch':'fall',.55)}P.land=[]}
  /* blood pouring: wet sounds that follow it */
  const nb=P.nb;P.nb=0;if(nb>40&&FV.i-(cx._ls|0)>3)FS('splat',.5);else if(nb>12&&FV.i%9===0&&FV.i-(cx._ls|0)>5)FS('squelch',.4);
  /* never a dead patch of silence: the finisher's own kind of sound fills any gap */
  /* lights out: the stage drops to near black behind the fighters, coming back as the move ends */
  const lo=t<8?t/8:t<74?1:mx(0,1-(t-74)/18);if(lo>0){cx._pre=cx._pre||[];cx._pre.push({fill:[4,0,8,lo*178|0]})}
  if(cx._flash>0){const a=cx._flash;cx.sops.push(g=>{g.fillStyle=`rgba(255,250,240,${a*.42})`;g.fillRect(0,0,960,540)});cx._flash=a>.34?a-.34:0;if(a===1)cx.shake=mx(cx.shake,16)}
  if(!fat.quiet&&t>3&&t<93&&FV.i-(cx._ls|0)>13){const b=cx._cat;FS(b[(cx._fi=(cx._fi|0)+1)%b.length],.5);if(FV.i-(cx._ls|0)>13)cx._ls=FV.i-6}}
function smoke(P,x,y,n=3,col=[70,65,62],spread=40){for(let i=0;i<n;i++)P.add(x+U(-spread,spread),y+U(-10,10),U(-.6,.6),U(-1.6,-.6),U(6,14),col,{life:RI(30,60),g:0,kind:'smoke'})}
function chunks(P,im,x0,y0,cw,ch,speed=12,up=18,tintc=null,cx_=null,cy_=null,vxbias=0,vr=25){
  const tw=mx(1,fl(im.width/cw)),th=mx(1,fl(im.height/ch));if(cx_==null)cx_=x0+im.width/2;if(cy_==null)cy_=y0+im.height/2;
  const p=pix(im),d=p.d;
  if(CUR&&CUR.clip&&BLAST.has(CUR.clip.n)&&!CUR.st._bl){CUR.st._bl=1;FS('blast')}
  {/* what kind of thing is breaking: ice, charcoal or stone, else flesh */let r=0,g=0,b=0,k=0;for(let i=0;i<d.length;i+=4*97)if(d[i+3]>100){r+=d[i];g+=d[i+1];b+=d[i+2];k++}if(k){r/=k;g/=k;b/=k;const l=(r+g+b)/3;FS(b>r+18&&l>120?'ice':l<55&&r-b<25?'crush':abs(r-b)<14&&abs(r-g)<14&&l>90?'smash':'explode')}}
  for(let gx=0;gx<cw;gx++)for(let gy=0;gy<ch;gy++){let s=0;for(let yy=gy*th;yy<(gy+1)*th&&yy<p.h;yy++)for(let xx=gx*tw;xx<(gx+1)*tw&&xx<p.w;xx++)s+=d[(yy*p.w+xx)*4+3];
    if(s/(tw*th)<20)continue;let pc=crop(im,gx*tw,gy*th,(gx+1)*tw,(gy+1)*th);if(tintc)pc=tint(pc,tintc[0],tintc[1]);
    const px=x0+gx*tw+tw/2,py=y0+gy*th+th/2,ang=atan2(py-cy_,px-cx_);P.add(px,py,cos(ang)*U(speed*.4,speed)+vxbias,-U(up*.4,up),0,null,{img:pc,vr:U(-vr,vr)})}}
const FLC=new Map();
/* one 128px flame picture per heat level and colour, scaled when drawn */
function FLAME(sz,heat,col){const key=fl(heat*8)+'|'+(col?col.join(','):'');let im=FLC.get(key);if(im)return im;
  const s2=128,hh=fl(heat*8)/8,b=blank(s2,s2),d=b.d.data,cx_=s2/2,cy_=s2*.62;
  for(let y=0;y<s2;y++)for(let x=0;x<s2;x++){const dx=(x-cx_)/(s2*.32);let dy=(y-cy_)/(s2*.5);dy=dy<0?dy*.6:dy*1.4;const r=sqrt(dx*dx+dy*dy),a=ipow(clamp(1-r,0,1),1.4),i=(y*s2+x)*4;
    if(!col){d[i]=255;d[i+1]=clamp(90+160*(1-r)*hh+40,0,255);d[i+2]=clamp(30+200*(1-r*1.6)*hh,0,255)}
    else{const core=clamp((1-r*1.5)*hh,0,1);d[i]=col[0]*(1-core)+255*core;d[i+1]=col[1]*(1-core)+255*core;d[i+2]=col[2]*(1-core)+255*core}
    d[i+3]=clamp(a*255*(.75+.25*hh),0,255)}
  g2(b.c).putImageData(b.d,0,0);im=b.c;FLC.set(key,im);return im}
function flames(c,x,y0,h,w,t,n=50,fadev=1,col=null,seed=0){if(fadev>.15&&CUR){if(!CUR.st._fir){CUR.st._fir=1;FS(h>300?'fireburst':'fire')}else FS('burn',.5*fadev)}const L=[];for(let j=0;j<fl(n*fadev);j++){const ph=((j*.137+t*.045+seed)%1+1)%1,fx=x+(((j*37)%100)/100-.5)*w+sin(t*.3+j)*6,fy=y0-ph*h,
    sz=mx(8,fl((h*.5-ph*h*.32)*(.7+.3*((j*13)%10)/10))+20);L.push([FLAME(sz,1-ph,col),fx-sz/2,fy-sz*.75,sz])}
  c.fn(g=>{const o=g.globalCompositeOperation,oa=g.globalAlpha;g.globalCompositeOperation='lighter';g.globalAlpha=oa*.5;for(const[im,X,Y,S]of L)g.drawImage(im,X,Y,S,S);g.globalCompositeOperation=o;g.globalAlpha=oa})}
function lightning(d,x0,y0,x1,y1,col=[190,220,255],w=5,seed=0,branches=2){if(w>=2){if(w>=6&&CUR&&!CUR.st._thu&&y0<40){CUR.st._thu=1;FS('thunder')}FS('zap',w>=5?.8:.45)}const r=Rng(seed);
  const bolt=(xa,ya,xb,yb,wd,depth)=>{const n=10,pts=[[xa,ya]];for(let i=1;i<n;i++){const f=i/n;pts.push([xa+(xb-xa)*f+r.uniform(-28,28),ya+(yb-ya)*f+r.uniform(-10,10)])}pts.push([xb,yb]);
    for(const[ww,al]of[[wd*4,60],[wd*2,120],[wd,255]])d.line(pts,[...col,al],ww);d.line(pts,[255,255,255,255],mx(1,wd>>1));
    if(depth>0)for(let k=0;k<branches;k++){const i=r.randint(2,n-2),[bx,by]=pts[i];bolt(bx,by,bx+r.uniform(-120,120),by+r.uniform(40,160),mx(1,wd>>1),depth-1)}};
  bolt(x0,y0,x1,y1,w,1)}
function text(cx,s,size,y,col=[255,60,40],a=255,top=false){if(s!=='GORETALITY'&&s!=='NO SIGNAL')FS_text(s);cx.texts.push({s,size,y,col,a,top})}
const shadow=(d,x,w=150,a=110)=>d.ellipse([x-w/2,GY-14,x+w/2,GY+14],[0,0,0,a]);
function gore_pool(d,x,t,t0=0,w0=60,grow=2,mxw=110){if(t>t0){const k=mn(mxw,(t-t0)*grow);d.ellipse([x-w0-k,GY-4,x+w0+k,GY+12],[...BLOODC,230])}}
function pool(d,x,t,t0=0,w0=60,g=2,mxw=110){if(t>t0){const k=mn(mxw,(t-t0)*g);d.ellipse([x-w0-k,GY-4,x+w0+k,GY+12],[...BLOODC,230])}}
function bonePiece(sz,h=9,out=[80,30,30]){const rb=typeof realBone==='function'&&realBone(sz);if(rb)return rb;const b=cv(sz,h),g=g2(b);g.fillStyle='rgb(225,210,180)';g.strokeStyle=rgba(out);g.lineWidth=1;g.beginPath();g.roundRect?g.roundRect(.5,1.5,sz-1,h-3,3):g.rect(.5,1.5,sz-1,h-3);g.fill();g.stroke();return b}
function bones_burst(cx,x,y,n=14){FS('bone');FS('snap',.7);for(let i=0;i<n;i++)cx.P.add(x,y,U(-14,14),U(-18,-4),0,null,{img:bonePiece(RI(22,44)),vr:U(-30,30)})}
/* ---------- the loser's frames, rendered from their sprite sheet at picture-space scale ---------- */
const FRC=new Map();
function frames(c,an){const key=c.id+'|'+an+'|'+curStageId();let out=FRC.get(key);if(out)return out;
  const SH=sheetOf(c);if(!SH||!SH.ok)return[];const CH_=SH.meta.chars[c.sprite],A=CH_.anims,L=A[an]&&A[an].length?A[an]:A.idle;const s=CH_.scale*charSize(c)*K,Z=charShape(c);
  out=L.map(k=>{const fr=SH.meta.frames[k],w=fr[2]*s*Z.w,h=fr[3]*s*Z.h,cvs=cv(w,h),g=g2(cvs);g.imageSmoothingQuality='high';g.drawImage(SH.img,fr[0],fr[1],fr[2],fr[3],0,0,cvs.width,cvs.height);return[cvs,fr[4]*s*Z.w,fr[5]*s*Z.h]});
  FRC.set(key,out);if(FRC.size>40)FRC.delete(FRC.keys().next().value);return out}
function nFrames(c,an){const SH=sheetOf(c);if(!SH||!SH.ok)return 1;const A=SH.meta.chars[c.sprite].anims;return(A[an]&&A[an].length?A[an]:A.idle).length||1}
function flipf(f){return[flipLR(f[0]),f[0].width-f[1],f[2]]}
