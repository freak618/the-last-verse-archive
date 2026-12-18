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
/* ---------- props: one picture sheet, fetched when the first fight starts ---------- */
const PA={img:null,ok:false};
/* ---------- gore pieces: skull, ribcage, spine, bones, organs and skeletons drawn in the game's comic style (one sheet) ---------- */
const GA={img:null,ok:false},GSRC=new Map();
function preloadGore(){if(GA.img||typeof GORE_FILE==='undefined')return;GA.img=new Image();GA.img.decoding='async';GA.img.onload=()=>{const go=()=>{GA.ok=true};GA.img.decode?GA.img.decode().then(go,go):go()};GA.img.src=GORE_FILE}
/* a gore piece at fighter size: sc scales it (1 = drawn size), flip mirrors it */
function gp(nm,sc=1,flip=false){const M=typeof GORE_META!=='undefined'&&GORE_META[nm];if(!M||!GA.ok)return null;const k=(CUR?CUR.sc:1)*sc/GORE_Q,key=nm+'|'+k.toFixed(3)+(flip?'f':'');let im=GSRC.get(key);if(im)return im;
  const c=cv(M[2],M[3]);g2(c).drawImage(GA.img,M[0],M[1],M[2],M[3],0,0,M[2],M[3]);im=resize(c,mx(2,M[2]*k),mx(2,M[3]*k));if(flip)im=flipLR(im);GSRC.set(key,im);if(GSRC.size>160)GSRC.delete(GSRC.keys().next().value);return im}
const GORE_BITS=['skull','ribcage','spine','pelvis','bone1','bone2','bone3','armbone','armmeat','guts','heart','lungs','brain','eye1','eye2','liver','tongue','meat1','meat2','meat3','jaw'];
/* throw real body parts out of a burst: bones, organs and a skull, they bleed and stay on the floor */
function goreBurst(P,x,y,n=10,speed=14,up=20,skull=true){if(!GA.ok)return;const pick=[];if(CUR){if(CUR.st._skull)skull=false;if(skull)CUR.st._skull=1;CUR.st._gb=(CUR.st._gb|0)+1}if(skull)pick.push('skull','ribcage','spine','pelvis');const rest=GORE_BITS.slice(4);
  while(pick.length<n)pick.push(rest[RI(0,rest.length-1)]);for(const nm of pick.slice(0,n)){const im=gp(nm,U(.85,1.1),U(0,1)>.5);if(!im)continue;const a=U(-PI,0);
    P.add(x+U(-20,20),y+U(-30,20),cos(a)*U(speed*.35,speed),-U(up*.35,up),0,null,{img:im,vr:U(-22,22),gp:1})}}
function preload(){preloadGore();if(PA.img||typeof PROP_FILE==='undefined')return;PA.img=new Image();PA.img.decoding='async';PA.img.onload=()=>{const go=()=>{PA.ok=true;/* cut every prop out of the sheet in idle moments, so no move stalls on it later */
    const names=Object.keys(PROP_META),idle=window.requestIdleCallback||(f=>setTimeout(f,30));const next=()=>{const n=names.shift();if(!n)return;srcOf(n);idle(next)};idle(next)};PA.img.decode?PA.img.decode().then(go,go):go()};PA.img.src=PROP_FILE}
const ALIAS={hands:['demonhand','v'],blade:['hatchet',''],boot:['clownboot',''],ball:['wreckball',''],heavy_2:['safe',''],junk_0:['fridge',''],junk_2:['dumpster',''],
  junk_5:['tomb',''],heavy_0:['chandelier',''],tools_0:['icicle',''],tools_3:['skelhand',''],monsters_2:['spider',''],gore_1:['skeleton',''],gore_2:['heart',''],gore_3:['skull',''],
  traps_4:['spikes',''],traps_2:['chipper',''],weapons_4:['shears','h'],torture_1:['sawblade','']};
/* thrown and dropped things are sized to the fighters: each number is how much smaller than the video version */
const SHRINK={shuriken:.35,roundbomb:.5,dynobundle:.55,pipebomb:.6,molotov:.5,grenade:.45,c4:.55,mine:.8,acidsoda:.5,oildrum:.72,cutoffwheel:.4,
  skull:.75,boulder:.72,wreckball:.65,razorball:.65,anvil:.5,safe:.55,fridge:.9,dumpster:.85,tomb:.55,chandelier:.7,nailblock:.4,neonsign:.7,icicle:.5,
  hatchet:.8,clownboot:.65,heart:.75};
const PRC=new Map(),SRC=new Map();
/* the flat cartoon prop skulls are drawn from the gore sheet's bloody ones instead */
const P2G={skull:'skullgf',skullspine:'skullspg'};
function srcOf(nm){let c=SRC.get(nm);if(c)return c;const G=P2G[nm],GM=G&&typeof GORE_META!=='undefined'&&GORE_META[G];if(GM&&GA.ok){c=cv(GM[2],GM[3]);g2(c).drawImage(GA.img,GM[0],GM[1],GM[2],GM[3],0,0,GM[2],GM[3]);SRC.set(nm,c);return c}const M=PROP_META[nm];c=cv(M[2],M[3]);g2(c).drawImage(PA.img,M[0],M[1],M[2],M[3],0,0,M[2],M[3]);if(!G)SRC.set(nm,c);return c}
function prop(name,o={}){const[nm,ops]=ALIAS[name]||[name,''];const key=nm+'|'+ops+'|'+(o.h||0)+'|'+(o.w||0)+'|'+(o.flip?1:0)+(o.raw?'r':'')+'|'+(CUR?CUR.sc:1).toFixed(3);let im=PRC.get(key);if(im)return im;
  const M=typeof PROP_META!=='undefined'&&PROP_META[nm];if(!M||!PA.ok)return cv(2,2);
  let src=srcOf(nm);
  if(ops.includes('v'))src=flipTB(src);if(ops.includes('h'))src=flipLR(src);
  const k=o.raw?1:(CUR?CUR.sc:1)*(SHRINK[nm]||1);let s=1;if(o.h)s=o.h*k/src.height;else if(o.w)s=o.w*k/src.width;
  im=resize(src,src.width*s,src.height*s);if(o.flip)im=flipLR(im);if(!P2G[nm]||GA.ok)PRC.set(key,im);if(PRC.size>80)PRC.delete(PRC.keys().next().value);return im}
/* ---------- one running move ---------- */
let CUR=null;
const FV={gt:0,key:null,cx:null,i:0,frame:null,shk:0,side:0,dir:1,fs:1,done:false};
function newCx(att,def,fat){const cx={win:att.c,lose:def.c,P:new Parts(),st:{},over:[],texts:[],sops:[],shake:0,wanim:null,pre:null,clip:{move:fat.move,stay:!!fat.stay,n:fat.n,idle:!!fat.idle},wx:WX};
  const hurt=frames(def.c,'hurt').map(flipf);cx.hurt=hurt;[cx.L,cx.lax,cx.lay]=hurt[0];
  const idle=frames(def.c,'idle');cx.lh=idle.length?idle[0][2]:cx.lay;cx.sc=clamp(cx.lh/335,.7,1.6);return cx}
function poseOf(cx,i){const mv=cx.clip.move,n=a=>nFrames(cx.win,a),stay=cx.clip.stay,lunge=['punch','kick','ultra','special'].includes(mv)&&!stay;
  if(i<INTRO)return{an:'idle',k:fl(i/6)%n('idle'),x:WX};
  if(i<INTRO+STRIKE){const k=i-INTRO;if(mv==='none'||mv==='win'){const a=mv==='win'?'win':'idle';return{an:a,k:fl(k/5)%n(a),x:WX}}
    return{an:mv,k:mn(n(mv)-1,fl(k*n(mv)/STRIKE)),x:WX+(lunge?mn(k,8)*16:0)}}
  const t=i-INTRO-STRIKE;if(cx.wanim){const r=cx.wanim(t);if(r)return r}
  if(cx.clip.idle)return{an:'idle',k:fl(t/7)%n('idle'),x:WX};   /* moves where the winner just stands there doing something with their hands */
  if(t<30&&mv!=='none'&&mv!=='win')return{an:mv,k:n(mv)-1,x:WX+(lunge?128:0)};
  return{an:'win',k:fl(t/7)%n('win'),x:WX+40}}
function step(i){const cx=FV.cx,fat=FV.fat,c=new Rec();CUR=cx;cx.over=[];cx.texts=[];cx.sops=[];
  const t=i-INTRO-STRIKE,pose=poseOf(cx,i);cx.wx=pose.x;cx.pose=pose;
  let pre=null;cx._pre=null;if(cx.pre&&t>=0){pre=new Rec();pre.screen=true;cx.pre(pre,pre)}
  if(t<0){const sway=sin(i*.25)*10,f=cx.hurt[fl(i/8)%cx.hurt.length];shadow(c,LX+sway);put(c,f[0],LX+sway-f[1],GY-f[2])}
  else{const sh0=cx.shake;cx._snd=0;if(t===0){window._fatLose=cx.lose&&cx.lose.id;const m=MACH[cx.clip.n];if(m){cx._mach=m;if(MRUN[m])FS(MRUN[m])}if(/electr|tesla|live wire|shock mine|lightning|bolt|thunder/i.test(fat.name))FS('electro');if(!fat.quiet)FS('scream',.85)}fat.fx(cx,t,c,c);if(cx.shake>sh0&&cx.shake>=10&&!cx._snd)FS(cx.shake>=16?'boom':'stomp',mn(1,cx.shake/18));direct(cx,t,cx.P)}
  cx.P.step();cx.P.draw(c);
  const ov=new Rec();ov.screen=true;for(const f of cx.over)f(ov,ov);
  if(t>48&&!cx.st.blank)text(cx,'GORETALITY',100,60,[235,30,30],255,true);
  if(cx.shake>0){FV.shk=mx(FV.shk,cx.shake);cx.shake-=1}
  FV.frame={ops:c.ops,top:ov.ops,fills:ov.fills,pre:(pre||cx._pre)?[...(cx._pre||[]),...(pre?pre.fills:[])]:null,texts:cx.texts,sops:cx.sops,pose};CUR=null}
/* ---------- the list ---------- */
const LIST=[];
function reg(n,name,move,fx,o={}){LIST.push({n,name,move,fx,stay:!!o.stay,props:!!o.props,quiet:!!o.quiet,idle:!!o.idle,only:o.only||null})}
/* ---------- family 1: the coded body effects, the hell and sky moves, the dropped props ---------- */
function e_burn(cx,t,c,d,col=null){const im=cx.L,ax=cx.lax,ay=cx.lay,w=im.width,h=im.height,st=cx.st;
  const ch=mn(1,t/28);if(!st.bn||st.bnw!==w*h){st.bn=noise(w,h,3);st.bnw=w*h}const N=st.bn,th=(t-34)/36,on=t>34;
  const out=mapPix(im,(i,x,y,D)=>{D[i]=D[i]*(1-ch)+25*ch;D[i+1]=D[i+1]*(1-ch)+18*ch;D[i+2]=D[i+2]*(1-ch)+14*ch;if(on&&N[y*w+x]*.6+(1-y/h)*.4<th)D[i+3]=0});
  put(c,out,LX-ax+(t<34?sin(t*.4)*4:0),GY-ay);
  if(34<t&&t<72)for(let k=0;k<4;k++)cx.P.add(LX+U(-70,70),GY-ay+U(0,h),U(-1,1),U(-3,-1),U(1.5,2.5),[255,U(110,180),40],{life:RI(14,30),g:-.03,kind:'spark'});
  if(t<76)flames(c,LX,GY,h*.95,w*.55,t,34,t<50?1:mx(0,(76-t)/26),col);
  if(t>40)d.ellipse([LX-60,GY-6-mn(18,(t-40)*.5),LX+60,GY+10],[55,50,46,255]);
  if(t%3===0&&t<70)smoke(cx.P,LX,GY-h*.8,1)}
function e_shock(cx,t,c,d,col=[170,210,255],sky=false){const im=cx.L,w=im.width,h=im.height,ax=cx.lax,ay=cx.lay,st=cx.st;
  if(t<40){if(sky){if(t<30&&t%3!==2)lightning(d,LX+U(-200,200),-10,LX,GY-h*.7,col,6,t)}else if(t%3!==2)lightning(d,cx.wx+60,GY-190,LX,GY-h*.6,col,5,t);
    for(let k=0;k<3;k++){const r=Rng(t*7+k);lightning(d,LX+r.uniform(-w*.4,w*.4),GY-h*r.uniform(.2,.95),LX+r.uniform(-w*.4,w*.4),GY-h*r.uniform(.1,.9),col,2,t*3+k,0)}
    if(st.shL!==im){st.shL=im;st.shW=mapPix(im,(i,x,y,D)=>{D[i]=255*.65+col[0]*.35;D[i+1]=255*.65+col[1]*.35;D[i+2]=255*.65+col[2]*.35});st.shD=mapPix(im,(i,x,y,D)=>{D[i]*=.3;D[i+1]*=.3;D[i+2]*=.3})}
    put(c,fl(t/2)%2===0?st.shW:st.shD,LX-ax+U(-6,6),GY-ay);
    if(t%4===0)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[...col,40]))}
  else{const tt=t-40;if(!st.sn||st.snw!==w*h){st.sn=noise(w,h,5);st.snw=w*h}const N=st.sn;
    const out=mapPix(im,(i,x,y,D)=>{D[i]=D[i]*.12+8;D[i+1]=D[i+1]*.12+8;D[i+2]=D[i+2]*.12+8;if(N[y*w+x]*.5+(1-y/h)*.5<tt/30)D[i+3]=0});put(c,out,LX-ax,GY-ay);
    if(tt<30){smoke(cx.P,LX,GY-h*(1-tt/30),2);for(let k=0;k<4;k++)cx.P.add(LX+U(-60,60),GY-h*(1-tt/30),U(-2,2),U(-2,1),U(2,4),[30,28,26],{life:50,kind:'dust',g:.3})}
    d.ellipse([LX-55,GY-4-mn(14,tt*.5),LX+55,GY+10],[30,28,26,255])}}
function cutLR(im){const b=bbox(im)||[0,0,im.width,im.height],m=fl((b[0]+b[2])/2),l=copy(im),r=copy(im);g2(l).clearRect(m,0,im.width,im.height);g2(r).clearRect(0,0,m,im.height);const bw=mx(8,(b[2]-b[0])*.09);gutEdge(l,'v',m,'L',bw,11);gutEdge(r,'v',m,'R',bw,12);return[l,r,m]}
function cutTB(im,cut){const tp=copy(im),bt=copy(im);g2(tp).clearRect(0,cut,im.width,im.height);g2(bt).clearRect(0,0,im.width,cut);gutEdge(tp,'h',cut,'T',10,13);gutEdge(bt,'h',cut,'B',10,14);return[tp,bt]}
function e_halves(cx,t,c,d){const st=cx.st,im=cx.L,ax=cx.lax,ay=cx.lay,h=im.height,w=im.width;
  if(!st.hl){[st.hl,st.hr,st.hm]=cutLR(im)}const x0=LX-ax,y0=GY-ay,m=st.hm;
  if(t<8){put(c,im,x0,y0);d.line([x0+m,y0+h*(1-t/8),x0+m,GY],[255,255,255,230],4);if(t%2===0)bloodburst(cx.P,x0+m,y0+h*(1-t/8),8,6,6)}
  else{const tt=t-8,ang=mn(90,tt*tt*.25),lr=rot(st.hl,ang,true),rr=rot(st.hr,-ang,true);
    put(c,lr,x0-(lr.width-w)/2-mn(60,tt*2),ang>40?GY-lr.height+mn(30,tt*1.5):y0-(lr.height-h));
    put(c,rr,x0-(rr.width-w)/2+mn(60,tt*2),ang>40?GY-rr.height+mn(30,tt*1.5):y0-(rr.height-h));
    if(tt<30&&tt%2===0)cx.P.add(x0+m,y0+h*.5,U(-4,4),U(-10,-4),U(3,7))}}
function acidNoise(w,h){const r=mkRng(9),cw=fl(h/8)+2,ch=fl(w/8)+2,G_=new Float32Array(cw*ch);for(let i=0;i<G_.length;i++)G_[i]=r.random();
  const n=new Float32Array(w*h);for(let y=0;y<h;y++){const fy=y/mx(1,h-1)*(cw-1),y0=fl(fy),y1=mn(cw-1,y0+1),ty=fy-y0;
    for(let x=0;x<w;x++){const fx=x/mx(1,w-1)*(ch-1),x0=fl(fx),x1=mn(ch-1,x0+1),tx=fx-x0,v=(G_[y0*ch+x0]*(1-tx)+G_[y0*ch+x1]*tx)*(1-ty)+(G_[y1*ch+x0]*(1-tx)+G_[y1*ch+x1]*tx)*ty;n[y*w+x]=v*.85+r.random()*.15}}return n}
function e_acid(cx,t,c,d,col=[120,255,40]){const im=cx.L,w=im.width,h=im.height,ax=cx.lax,ay=cx.lay,st=cx.st;
  if(!st.an||st.anw!==w*h){st.an=acidNoise(w,h);st.anw=w*h}const N=st.an,th=t/62,edges=[];let ec=0;
  let out=mapPix(im,(i,x,y,D)=>{const v=N[y*w+x];if(v<th){D[i+3]=0;return}if(v<th+.25){D[i]=D[i]*.55+18;D[i+1]=D[i+1]*.55+27;D[i+2]=D[i+2]*.55+4.5}
    if(v<th+.07){D[i]=col[0]*.8+50;D[i+1]=col[1]*.8+50;D[i+2]=col[2]*.8+50;ec++;if(edges.length<6)edges.push([x,y]);else if(RND()<6/ec)edges[RI(0,5)]=[x,y]}});
  const sag=mn(30,mx(0,t-30)*.6);if(sag)out=resize(out,w,mx(1,h-sag));put(c,out,LX-ax,GY-ay+sag);
  if(edges.length&&t<70){for(const[x,y]of edges)cx.P.add(LX-ax+x,GY-ay+y+sag,U(-.5,.5),U(-1,.3),U(2,4),col,{life:25,g:-.02,kind:'spark'});smoke(cx.P,LX-ax+edges[0][0],GY-ay+edges[0][1],1,[150,175,120],30)}
  if(t%3===0&&t<70)cx.P.add(LX+U(-w*.25,w*.25),GY-h*.5,0,U(0,2),U(3,6),col);
  const pr=30+mn(1,t/60)*120;d.ellipse([LX-pr,GY-6,LX+pr,GY+14],[col[0]*.7,col[1]*.7,col[2]*.7,230]);
  if(t%2===0){const bx=LX+U(-pr*.8,pr*.8);d.ellipse([bx-5,GY-2,bx+5,GY+6],[...col,255])}}
function flashOver(cx,key,col,per){if((cx.st[key]||0)>0){cx.st[key]--;const f=cx.st[key],wt=col[0]>200&&col[1]>200&&col[2]>200,a=wt?per*f:mn(70,per*f*.45);cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[...col,a]))}}   /* coloured flashes are kept short and light so the kill stays visible */
function e_explode(cx,t,c,d,col=null,cw=8,ch=10,speed=14,vxbias=0){
  if(t===0){chunks(cx.P,cx.L,LX-cx.lax,GY-cx.lay,cw,ch,speed,20,null,LX,GY-cx.lay*.5,vxbias);gibOut(cx,LX,GY-cx.lay*.5,14,speed,18);bloodburst(cx.P,LX,GY-180,120,16+abs(vxbias),20);if(vxbias)for(const q of cx.P.p)q.vx+=vxbias*.6;cx.st.flash=4}
  flashOver(cx,'flash',[255,220,200],18)}
function iceOf(im,col){/* shaded freeze: keeps the sprite's own light and dark */const tc=[mn(255,col[0]*.6+70),mn(255,col[1]*.6+88),mn(255,col[2]*.6+102)],o=lumMix(im,tc,.82,.62);return mapPix(o,(i,x,y,D)=>{D[i]=mn(255,D[i]*1.08+12);D[i+1]=mn(255,D[i+1]*1.08+16);D[i+2]=mn(255,D[i+2]*1.1+24)})}
function e_freeze(cx,t,c,d,col=[150,210,255]){if(t===2)FS('frost');const im=cx.L,w=im.width,h=im.height,ax=cx.lax,ay=cx.lay,st=cx.st;
  if(t<32){const lvl=h*(1-mn(1,t/24)),ice=memo7(cx,'eFz'+col.join('_'),()=>iceOf(im,col));put(c,im,LX-ax,GY-ay);
    c.fn(g=>{g.save();g.beginPath();g.rect(-4000,GY-ay+lvl,9000,4000);g.clip();g.drawImage(ice,LX-ax,GY-ay);g.restore()});
    if(t%2===0&&typeof sparkleBody==='function')sparkleBody(cx,[230,245,255],2)}
  if(t===32){chunks(cx.P,iceOf(im,col),LX-ax,GY-ay,10,13,13,14,null,LX,GY-h*.5);for(let k=0;k<60;k++)cx.P.add(LX+U(-60,60),GY-h*U(.1,.9),U(-6,6),U(-8,1),U(1.5,3),[230,245,255],{life:40,kind:'spark'});st.flash=3}
  flashOver(cx,'flash',[220,240,255],30)}
function e_dust(cx,t,c,d,col=null,rise=false){const im=cx.L,w=im.width,h=im.height,ax=cx.lax,ay=cx.lay,st=cx.st;
  if(!st.dn||st.dnw!==w*h){const r=noise(w,h,4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)r[y*w+x]=r[y*w+x]*.45+x/w*.55;st.dn=r;st.dnw=w*h}
  const N=st.dn,th=(t-6)/50,k=col?mn(.6,t/30):0,pts=[];let ec=0;
  const out=mapPix(im,(i,x,y,D)=>{const v=N[y*w+x];if(v<th){D[i+3]=0;return}if(col){D[i]=D[i]*(1-k)+col[0]*k;D[i+1]=D[i+1]*(1-k)+col[1]*k;D[i+2]=D[i+2]*(1-k)+col[2]*k}
    if(v<th+.03&&D[i+3]>100){ec++;const q=[x,y,D[i],D[i+1],D[i+2]];if(pts.length<35)pts.push(q);else if(RND()<35/ec)pts[RI(0,34)]=q}});
  put(c,out,LX-ax,GY-ay);
  for(const[x,y,r,g,b]of pts)cx.P.add(LX-ax+x,GY-ay+y,U(1.5,4.5),U(-2.5,-.5)*(rise?1.5:1),U(1.5,3),[r,g,b],{life:RI(25,45),g:-.03,kind:'dust'})}
function e_stone(cx,t,c,d,col=[130,130,128],cracks=true){const im=cx.L,w=im.width,h=im.height,ax=cx.lax,ay=cx.lay,g=mn(1,t/16);
  const img=mapPix(im,(i,x,y,D)=>{const l=(D[i]+D[i+1]+D[i+2])/3;D[i]=D[i]*(1-g)+(l*.5+col[0]*.5)*g;D[i+1]=D[i+1]*(1-g)+(l*.5+col[1]*.5)*g;D[i+2]=D[i+2]*(1-g)+(l*.5+col[2]*.5)*g});
  if(t<36){put(c,img,LX-ax,GY-ay);if(t>18&&cracks){const r=Rng(1);for(let k=0;k<mn(10,t-18);k++){let px=LX+r.uniform(-w*.25,w*.25),py=GY-h*r.uniform(.1,.9);const pts=[[px,py]];for(let j=0;j<4;j++){px+=r.uniform(-25,25);py+=r.uniform(-25,25);pts.push([px,py])}d.line(pts,[25,22,20,255],3)}}}
  if(t===36){chunks(cx.P,img,LX-ax,GY-ay,8,11,4,3,null,LX,GY-h*.3,0,10);for(let k=0;k<40;k++)cx.P.add(LX+U(-70,70),GY-h*U(0,.8),U(-2,2),U(-2,0),U(3,7),col,{life:40,kind:'dust',g:.05})}}
function e_camera(cx,t,c,d,crack=false){const im=cx.L,st=cx.st;
  if(t<12){const s=1+(t/12)**2*5,cxp=LX+(W/2-LX)*t/12,cyp=(GY-im.height/2)+(H/2-(GY-im.height/2))*t/12,a=t*8;c.fn(g=>{g.translate(cxp,cyp);g.rotate(-a*DEG);g.drawImage(im,-im.width*s/2,-im.height*s/2,im.width*s,im.height*s)})}
  if(t===12){const r=Rng(7);st.spl=[];for(let k=0;k<28;k++)st.spl.push([W/2+r.gauss(0,160),H/2+r.gauss(0,110),r.uniform(20,90)]);st.drips=[];for(let k=0;k<16;k++)st.drips.push([W/2+r.gauss(0,200),H/2+r.gauss(0,80),r.uniform(5,12),r.uniform(1,3.5)]);cx.shake=10}
  if(t>=12){const tt=t-12;cx.over.push((c2,d2)=>{
    if(crack){const r=Rng(11);for(let k=0;k<16;k++){let ang=r.uniform(0,6.28),x=W/2,y=H/2;const pts=[[x,y]];for(let s=0;s<6;s++){ang+=r.uniform(-.4,.4);x+=cos(ang)*r.uniform(30,70);y+=sin(ang)*r.uniform(30,70);pts.push([x,y])}d2.line(pts,[255,255,255,200],2);d2.line(pts,[40,40,50,200],1)}
      d2.ellipse([W/2-30,H/2-30,W/2+30,H/2+30],null,[255,255,255,220],3)}
    for(const[x,y,r]of st.spl)d2.ellipse([x-r,y-r*.8-tt*.3,x+r,y+r*.8+tt*.9],[150,0,10,215]);
    for(const[x,y,wd,sp]of st.drips){const L_=tt*sp*4;d2.line([x,y,x,y+L_],[140,0,8,230],wd|0);d2.ellipse([x-wd*.8,y+L_-wd,x+wd*.8,y+L_+wd],[140,0,8,230])}})}}
function e_glitch(cx,t,c,d){const im=cx.L,w=im.width,h=im.height,ax=cx.lax,ay=cx.lay;
  if(t<44){const r=Rng(t+500),p=pix(im),a=p.d,o=new Uint8ClampedArray(a),sh=fl(4+t*.4);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;o[i]=a[(y*w+((x-sh)%w+w)%w)*4];o[i+2]=a[(y*w+((x+sh)%w+w)%w)*4+2]}
    for(let k=0;k<4+fl(t/4);k++){const y=r.integers(0,h-10),hh=r.integers(4,24),s=r.integers(-40,40);for(let yy=y;yy<mn(h,y+hh);yy++){const row=o.slice(yy*w*4,(yy+1)*w*4);for(let x=0;x<w;x++){const sx=((x-s)%w+w)%w;for(let q=0;q<4;q++)o[(yy*w+x)*4+q]=row[sx*4+q]}}}
    for(let y=0;y<h;y+=3)for(let x=0;x<w;x++){const i=(y*w+x)*4;o[i]*=.6;o[i+1]*=.6;o[i+2]*=.6}
    p.id.data.set(o);let img=unpix(p);
    if(t>26){const k=mx(.02,1-(t-26)/16);img=resize(img,w,mx(1,h*k));put(c,img,LX-ax,GY-ay*.5-img.height/2)}else put(c,img,LX-ax+r.integers(-8,8),GY-ay);
    if(t%5===0){const bx=LX+r.integers(-150,150),by=GY-r.integers(30,380);d.rectangle([bx,by,bx+r.integers(30,120),by+r.integers(6,20)],[r.integers(0,255),255,255,160])}}
  else if(t<50)d.line([LX-120*(50-t)/6,GY-ay*.5,LX+120*(50-t)/6,GY-ay*.5],[255,255,255,255],3)}
function e_pillar(cx,t,c,d,col=null,h_=520){if(t<50)flames(c,LX,GY+20,h_*mn(1,t/8),130,t,70,t<35?1:(50-t)/15,col,.3);if(t<3)cx.shake=6;
  const lift=t<30?mn(60,t*5):mx(0,60-(t-30)*6);if(t>=8)e_burn(cx,t-8,c,d,col);else put(c,cx.L,LX-cx.lax,GY-cx.lay-lift)}
function e_implode(cx,t,c,d,col=null){const im=cx.L;
  if(t<22){const s=mx(.04,1-ipow(t/22,1.5)),wob=1+sin(t*1.3)*.12*s;let img=resize(im,mx(2,im.width*s*wob),mx(2,im.height*s/wob));if(col)img=tint(img,col,mn(.6,t/22));put(c,img,LX-img.width/2,GY-im.height/2-img.height/2);
    if(t>10)for(let k=0;k<3;k++){const ang=U(0,6.28),r=U(80,160);cx.P.add(LX+cos(ang)*r,GY-im.height/2+sin(ang)*r,-cos(ang)*8,-sin(ang)*8,2,col||[255,255,255],{life:10,g:0,kind:'spark'})}}
  if(t===22){bloodburst(cx.P,LX,GY-im.height/2,150,18,18);cx.st.flash=4;cx.shake=6;chunks(cx.P,resize(im,im.width/2,im.height/2),LX-im.width/4,GY-im.height*.75,4,5,16,16)}
  flashOver(cx,'flash',[255,255,255],25)}
function e_shrink(cx,t,c,d){const im=cx.L,ax=cx.lax,ay=cx.lay,s=mx(.18,1-t/16);
  if(t<40){const img=resize(im,mx(2,im.width*s),mx(2,im.height*s));put(c,img,LX-ax*s+sin(t)*3*(s<.3?1:0),GY-ay*s);
    if(t<16&&t%2===0)for(let k=0;k<3;k++)cx.P.add(LX+U(-60,60),GY-im.height*s*U(0,1),0,-1,2,[255,120,220],{life:15,g:0,kind:'spark'})}
  if(t===40){for(let k=0;k<40;k++)cx.P.add(LX+U(-10,10),GY-6,CHO([-1,1])*U(3,10),U(-6,-1),U(2,4));cx.shake=6}
  if(t>=40)d.ellipse([LX-50,GY-3,LX+50,GY+8],[...BLOODC,230]);
  cx.wanim=tt=>{const n=a=>nFrames(cx.win,a);if(tt>=22&&tt<40){const k=(tt-22)/18;return{an:'jump',k:mn(n('jump')-1,fl(k*n('jump'))),x:WX+(LX-30-WX)*k,lift:sin(k*PI)*160}}
    if(tt>=40)return{an:'win',k:fl(tt/7)%n('win'),x:LX-30};return null}}
function e_sink(cx,t,c,d,col=[10,8,12],glow=null,speed=1,bubbles=true,delay=0){const im=cx.L,ax=cx.lax,ay=cx.lay,h=im.height,tt=mx(0,t-delay),dy=mn(h+20,ipow(tt,1.6)*.9*speed),pr=mn(130,40+t*6);
  if(glow)d.ellipse([LX-pr-20,GY-14,LX+pr+20,GY+22],[...glow,120]);d.ellipse([LX-pr,GY-8,LX+pr,GY+16],[...col,255]);
  if(h-dy>0&&ay-dy>1){const p=crop(im,0,0,im.width,ay-dy);put(c,p,LX-ax+(tt>0?U(-2,2):0),GY-ay+dy)}
  if(bubbles&&t%3===0&&t<75){const bx=LX+U(-pr*.7,pr*.7);cx.P.add(bx,GY,0,-U(.5,1.5),U(3,7),glow||[60,60,70],{life:15,g:0,kind:'spark'})}
  if(tt>0&&tt<30&&tt%4===0)bloodburst(cx.P,LX,GY-6,6,4,5)}
function e_split(cx,t,c,d,ang=.35,fire=false){const st=cx.st,im=cx.L,ax=cx.lax,ay=cx.lay,h=im.height,w=im.width;
  if(!st.top){const p=pix(im),a=p.d,tp=new Uint8ClampedArray(a),bt=new Uint8ClampedArray(a);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const cut=y<h*.45+(x-w/2)*ang,i=(y*w+x)*4+3;if(cut)bt[i]=0;else tp[i]=0}
    const P1=blank(w,h);P1.d.data.set(tp);g2(P1.c).putImageData(P1.d,0,0);const P2=blank(w,h);P2.d.data.set(bt);g2(P2.c).putImageData(P2.d,0,0);st.top=P1.c;st.bot=P2.c;gutDiag(st.top,h*.45,w/2,ang,-1);gutDiag(st.bot,h*.45,w/2,ang,1);bloodburst(cx.P,LX,GY-h*.45,70,12,14)}
  const x0=LX-ax,y0=GY-ay;
  if(t<28)put(c,st.bot,x0,y0);else{const r=rot(st.bot,-mn(90,(t-28)*7),true);put(c,r,x0+(t-28)*2,GY-r.height+mn(40,(t-28)*3))}
  if(t<5){const yc=y0+h*.45;for(const[wd,al]of[[16,90],[8,170],[3,255]])d.line([LX-170,yc-170*ang,LX+170,yc+170*ang],[255,255,255,al*(1-t/5)],wd)}
  const dx=t*8,dy=mx(0,t-4)**2*.7,rt=mn(120,t*5),r=rot(st.top,rt,true);put(c,r,x0+dx-(r.width-w)/2,mn(GY-r.height*.55,y0+dy));
  if(t%3===0&&t<40)cx.P.add(LX+10,GY-h*.45,U(-3,3),U(-8,-3),U(3,7));if(fire&&t<60)flames(c,LX+10,GY-h*.35,140,140,t,18,mx(0,1-t/60))}
function e_decap(cx,t,c,d,up=false){const st=cx.st,im=cx.L,ax=cx.lax,ay=cx.lay;
  if(!st.head){const bb=bbox(im)||[0,0,im.width,im.height],h=bb[3]-bb[1],cut=fl(bb[1]+h*.22);const[hd,bd]=cutTB(im,cut);st.head=crop(hd,0,bb[1],im.width,cut);st.body=bd;st.cut=cut;
    st.hp=[LX-ax+im.width/2,GY-ay+(bb[1]+cut)/2,up?2:9,up?-26:-14,0]}
  const x0=LX-ax,y0=GY-ay,cut=st.cut;
  if(t<34){put(c,st.body,x0,y0);if(t<30)for(let k=0;k<3;k++)cx.P.add(LX+U(-6,6),y0+cut,U(-3,3),U(-12,-6),U(3,6))}
  else{const r=rot(st.body,-mn(90,(t-34)*8),true);put(c,r,x0+(t-34)*1.5,GY-r.height+mn(45,(t-34)*3))}
  const hp=st.hp;if(t>0){hp[3]+=.7;hp[0]+=hp[2];hp[1]+=hp[3];hp[4]+=18;if(hp[1]>GY-20&&hp[3]>0){hp[1]=GY-20;hp[3]*=-.4;hp[2]*=.6}}
  const hr=rot(st.head,hp[4],true);put(c,hr,hp[0]-hr.width/2,hp[1]-hr.height/2);if(t<3)bloodburst(cx.P,LX,y0+cut,30,8,10)}
function e_crush(cx,t,c,d,delay=0,side=false){const im=cx.L,ax=cx.lax,ay=cx.lay,h=im.height,w=im.width;
  if(t<delay){put(c,im,LX-ax,GY-ay);return}const tt=t-delay,s=mx(.07,1-tt/5);
  if(side){const nw=mx(4,w*s),img=resize(im,nw,h*(1+(1-s)*.15));put(c,img,LX-nw/2,GY-img.height)}
  else{const nh=mx(4,h*s),nw=w*(1+(1-s)*.7),img=resize(im,nw,nh);put(c,img,LX-img.width/2,GY-img.height)}
  if(tt===4){for(let k=0;k<70;k++)cx.P.add(LX+U(-30,30),GY-10,CHO([-1,1])*U(4,16),U(-9,-1),U(2,6));cx.shake=8}
  if(tt>4)d.ellipse([LX-90-mn(40,tt),GY-4,LX+90+mn(40,tt),GY+12],[...BLOODC,230])}
function e_riddled(cx,t,c,d,col=[255,60,60],nh=14,beam=true){const im=cx.L,ax=cx.lax,ay=cx.lay,h=im.height,st=cx.st,bb=bbox(im)||[0,0,im.width,h];
  if(!st.holes){const r=Rng(3);st.holes=[];for(let k=0;k<nh;k++)st.holes.push([r.uniform(bb[0]+20,bb[2]-20),r.uniform(bb[1]+30,bb[3]-30),r.uniform(9,18)])}
  const ns=mn(nh,fl(t/2)+1),img=copy(im),g=g2(img);g.globalCompositeOperation='source-atop';g.strokeStyle='rgb(140,0,8)';
  for(const[hx,hy,r]of st.holes.slice(0,ns)){g.lineWidth=4;g.beginPath();g.arc(hx,hy,r+2,0,2*PI);g.stroke()}
  g.globalCompositeOperation='destination-out';for(const[hx,hy,r]of st.holes.slice(0,ns)){g.beginPath();g.arc(hx,hy,r,0,2*PI);g.fill()}
  if(t<2*nh+4){put(c,img,LX-ax+U(-3,3),GY-ay);
    if(fl(t/2)<nh&&t%2===0){const[hx,hy]=st.holes[fl(t/2)];if(beam)d.line([cx.wx+60,GY-200,LX-ax+hx,GY-ay+hy],[...col,220],4);bloodburst(cx.P,LX-ax+hx,GY-ay+hy,8,6,5);cx.P.add(LX-ax+hx+10,GY-ay+hy,8,-1,4,BLOODC)}}
  else{const tt=t-2*nh-4,r=rot(img,-mn(90,tt*6),true);put(c,r,LX-ax+tt*1.5,GY-r.height+mn(45,tt*3))}}
function e_launch(cx,t,c,d,rain=false){const im=cx.L;
  if(t===0){bloodburst(cx.P,LX,GY-260,50,8,18);cx.st.flash=5}
  if(t<24){const y=GY-t*t*1.6-t*10,r=rot(im,t*28,true);put(c,r,LX+t*3-r.width/2,y-r.height)}
  if(t===36){const n0=cx.P.p.length;chunks(cx.P,im,LX-180,-300,6,8,2,0,null,null,null,0,20);for(const q of cx.P.p.slice(n0)){q.x+=U(-180,180);q.y=-U(40,300);q.vy=U(4,10);q.vx=U(-2,2)}
    for(let k=0;k<(rain?260:80);k++)cx.P.add(rain?U(0,W):U(LX-220,LX+220),-U(0,300),U(-1,1),U(3,9),U(3,8))}
  if(rain&&t>36)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[120,0,0,mn(60,(t-36)*3)]));
  flashOver(cx,'flash',[255,255,255],22)}
/* ---------- universal ---------- */
function u_hellopen(cx,t,c,d,hands=false){const im=cx.L,ax=cx.lax,ay=cx.lay,op=t<70?mn(1,t/10):mx(0,(80-t)/10),R_=150*op,r=Rng(4);
  d.ellipse([LX-R_-30,GY-30,LX+R_+30,GY+40],[255,60,0,70*op]);
  const pts=[[LX-R_,GY+4]];for(let k=1;k<12;k++)pts.push([LX-R_+2*R_*k/12,GY+4+r.uniform(-14,14)*op]);pts.push([LX+R_,GY+4]);const pts2=pts.slice().reverse().map(([x,y])=>[x,GY+4+(GY+4-y)*.3]);
  if(R_>2){d.polygon([...pts,[LX+R_,GY+18],...pts2],[255,120,20,255]);d.polygon([...pts.map(([x,y])=>[x,y+3]),...pts2.map(([x,y])=>[x,y-3])],[255,220,120,255])}
  if(t%2===0&&t>4&&t<75)cx.P.add(LX+U(-R_,R_),GY,U(-.6,.6),U(-4,-1.5),U(2,3.5),[255,RI(120,200),40],{life:35,g:-.02,kind:'spark'});
  if(hands){const hp=prop('hands',{h:440}),rise=mn(1,mx(0,(t-8)/12)),down=mx(0,(t-30)*9),hy=GY+40-hp.height*rise*.75+down,visH=fl(mx(0,GY+10-hy)),tt=t-30,dy=tt>0?mx(0,tt*9):0,vis=mx(0,fl(ay-dy));
    if(vis>0){const img=tint(im,[255,90,20],mn(.5,t/40));put(c,crop(img,0,0,img.width,vis),LX-ax+(t>20?U(-4,4):0),GY-ay+dy)}
    if(visH>0)put(c,crop(hp,0,0,hp.width,mn(hp.height,visH)),LX-hp.width/2,hy);if(t===22)bloodburst(cx.P,LX,GY-120,30,6,8)}
  else{const tt=t-14,dy=tt>0?ipow(tt,1.5)*1.4:0,vis=mx(0,fl(ay-dy));if(vis>0){const img=tint(im,[255,90,20],mn(.6,t/40));put(c,crop(img,0,0,img.width,vis),LX-ax+U(-3,3),GY-ay+dy);if(t>14&&t<60)flames(c,LX,GY+10,160,150,t,26,1)}}
  if(t>4)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[120,20,0,50*op]))}
function u_shadow(cx,t,c,d){const st=cx.st;
  if(t>=30){if(!st.shDone){st.shDone=true;cx.L=st.shImg}e_sink(cx,t-30,c,d,[0,0,0],null,1.4,false);return}
  const im=cx.L,ax=cx.lax,ay=cx.lay,w=im.width,h=im.height;
  if(!st.sil)st.sil=flipTB(mapPix(im,(i,x,y,D)=>{D[i]=D[i+1]=D[i+2]=0;D[i+3]*=.85}));
  const sh=resize(st.sil,w,mx(2,h*.35+mn(1,t/16)*h*.4));if(t<20)put(c,sh,LX-ax+10,GY-4);
  const lvl=h*(1-mn(1,t/26)),img=t>0?mapPix(im,(i,x,y,D)=>{if(y>lvl){D[i]*=.05;D[i+1]*=.05;D[i+2]*=.05}}):im;st.shImg=img;
  put(c,img,LX-ax,GY-ay);if(t>10)for(let k=0;k<5;k++){const r=Rng(k*3+fl(t/4)),x=LX+r.uniform(-w*.35,w*.35);d.line([x,GY,x+r.uniform(-30,30),GY-lvl*r.uniform(.5,1)],[0,0,0,220],8)}}
function u_skybolt(cx,t,c,d){cx.pre=(c2,d2)=>d2.rectangle([0,0,W,H],[0,0,20,t<50?140:mx(0,140-(t-50)*6)]);e_shock(cx,t,c,d,[190,220,255],true)}
function u_acidrain(cx,t,c,d){for(let k=0;k<14;k++)cx.P.add(U(0,W+200),-20,-3,U(16,22),2,[140,255,60],{life:60,g:0,kind:'rain'});
  cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[40,90,0,40]));if(t<10)put(c,cx.L,LX-cx.lax,GY-cx.lay);else e_acid(cx,t-10,c,d)}
/* ---------- props ---------- */
function p_drop(cx,t,c,d,name,ph,then='crush',land=18,x=null,rotd=0,embed=0){x=x==null?LX:x;const pi=prop(name,{h:ph});
  if(t<land){const k=t/land,y=-pi.height+(GY-embed)*k*k,sw=40+100*k;d.ellipse([x-sw,GY-6,x+sw,GY+10],[0,0,0,160*k]);put(c,cx.L,LX-cx.lax,GY-cx.lay);
    const r=rotd?rot(pi,rotd*(1-k),true):pi;put(c,r,x-r.width/2,y);return}
  const tt=t-land;if(tt===0){cx.shake=12;for(let k=0;k<30;k++)cx.P.add(x+U(-pi.width/2,pi.width/2),GY,U(-4,4),U(-6,-1),U(6,14),[110,100,90],{life:40,g:0,kind:'smoke'})}
  if(then==='crush'){if(tt===0)for(let k=0;k<90;k++)cx.P.add(x+U(-30,30),GY-10,CHO([-1,1])*U(5,18),U(-10,-1),U(2,6));
    d.ellipse([x-pi.width/2-40-mn(40,tt),GY-4,x+pi.width/2+40+mn(40,tt),GY+12],[...BLOODC,230]);const bounce=abs(sin(mn(tt,12)*.5))*mx(0,12-tt)*1.2;put(c,pi,x-pi.width/2,GY-pi.height+embed-bounce)}
  else if(then==='halves'){e_halves(cx,tt+8,c,d);put(c,pi,x-pi.width/2,GY-pi.height+embed);if(tt===0)bloodburst(cx.P,LX,GY-200,60,10,12)}
  else if(then==='shards'){if(tt===0){chunks(cx.P,pi,x-pi.width/2,GY-pi.height,6,6,10,10,null,null,null,0,20);for(let k=0;k<50;k++)cx.P.add(x+U(-80,80),GY-40,U(-7,7),U(-9,-2),U(1.5,3),[230,245,255],{life:40,kind:'spark'});
      for(let k=0;k<80;k++)cx.P.add(x+U(-30,30),GY-10,CHO([-1,1])*U(5,16),U(-9,-1),U(2,5))}d.ellipse([x-120,GY-4,x+120,GY+12],[...BLOODC,230])}}
function p_slide(cx,t,c,d,name,ph,then='explode',frm=-1,speed=70,roll=false){const pi=prop(name,{h:ph,flip:frm===1}),st=cx.st;
  const x=frm<0?-pi.width-100+speed*t:W+100-speed*t,front=frm<0?x+pi.width:x,hit=frm<0?front>=LX-30:front<=LX+30,y=GY-pi.height+6+(roll?0:sin(t*2)*3);
  if(!st.hit&&hit){st.hit=true;cx.shake=10;if(then==='explode')e_explode(cx,0,c,d,null,8,10,14,22*(-frm));st.ht=t}
  if(st.hit){const tt=t-st.ht;if(then==='halves')e_halves(cx,tt+8,c,d);else if(then==='crush')e_crush(cx,tt,c,d);else e_explode(cx,tt,c,d)}
  else put(c,cx.L,LX-cx.lax,GY-cx.lay);
  if(roll){const r=rot(pi,frm<0?-frm*-t*25:t*25);put(c,r,x,y)}else put(c,pi,x,y);
  if(-pi.width<x&&x<W&&t%2===0)smoke(cx.P,x+(frm<0?0:pi.width),GY-20,1,[90,85,80],10)}
function p_rise(cx,t,c,d,name,ph,then='sink',speed=1,x=null,behind=false){x=x==null?LX:x;const pi=prop(name,{h:ph});let up=mn(1,mx(0,t/(12/speed)));
  let yb=GY+10-pi.height*up*(then!=='sink'?1:.9);if(then==='sink'){const tt=t-18;if(tt>0)yb+=mn(pi.height+40,ipow(tt,1.5)*1.1)}
  const drawProp=()=>{const vis=fl(mx(0,GY+12-yb));if(vis>0)put(c,crop(pi,0,0,pi.width,mn(pi.height,vis)),x-pi.width/2,yb)};
  if(behind)drawProp();const tt=t-18,dy=tt<=0?0:mn(cx.L.height+40,ipow(tt,1.5)*1.1),vis=mx(0,fl(cx.lay-dy));
  if(vis>1)put(c,crop(cx.L,0,0,cx.L.width,vis),LX-cx.lax+(t>10?U(-3,3):0),GY-cx.lay+dy);if(!behind)drawProp();
  if(t===14)bloodburst(cx.P,LX,GY-140,50,8,10);if(t>14&&t<50&&t%3===0)bloodburst(cx.P,LX,GY-20,5,5,6);d.ellipse([x-110,GY-6,x+110,GY+14],[20,10,10,220])}
function p_swing(cx,t,c,d,name,ph=260){const pi=prop(name,{h:ph}),px=LX-120,py=-40,L_=GY-140-py,ang=-1.25+mn(1,t/14)*1.25+(t>14?.25*mx(0,t-14)/20:0),bx=px+sin(ang)*L_,by=py+cos(ang)*L_;
  d.line([px,py,bx,by-pi.height/2+30],[40,36,34,255],8);if(t>=14&&!cx.st.hit){cx.st.hit=true;e_explode(cx,0,c,d,null,8,10,14,18);cx.shake=12}
  if(!cx.st.hit)put(c,cx.L,LX-cx.lax,GY-cx.lay);else e_explode(cx,t-14,c,d);put(c,pi,bx-pi.width/2,by-pi.height/2)}
function p_spider(cx,t,c,d){const pi=prop('monsters_2',{h:200});let sy;if(t<16)sy=-pi.height+(GY-cx.lay+60)*(t/16);else if(t<26)sy=GY-cx.lay+60;else sy=GY-cx.lay+60-ipow(t-26,1.7)*3;
  d.line([LX,-10,LX,sy+20],[230,230,230,200],2);
  if(t<26){put(c,cx.L,LX-cx.lax+(t>16?U(-3,3):0),GY-cx.lay);if(t===18)bloodburst(cx.P,LX,GY-cx.lay+80,30,6,6)}
  else{if(t>30&&!cx.st.web)cx.st.web=mapPix(cx.L,(i,x,y,D)=>{const l=(D[i]+D[i+1]+D[i+2])/3*.3+175;D[i]=D[i+1]=D[i+2]=l});put(c,t>30?cx.st.web:cx.L,LX-cx.lax,sy-60);if(t%3===0)cx.P.add(LX+U(-30,30),sy+100,0,2,3)}
  put(c,pi,LX-pi.width/2,sy-pi.height/2)}
function meteor(cx,t,c,d){p_drop(cx,t,c,d,'boulder',240,'crush',18,null,120);if(t>=18&&t<70)flames(c,LX,GY,200,200,t,30,1);else if(t<18)flames(c,LX-100+t*5,-240+GY*(t/18)**2+120,220,120,t,20,1)}
function chandelier(cx,t,c,d){if(t<18)d.line([LX,-10,LX,mx(0,-300+GY*(t/18)**2)],[40,30,20,255],4);p_drop(cx,t,c,d,'heavy_0',300,'shards')}
reg(1,'Burn','ultra',(cx,t,c,d)=>e_burn(cx,t,c,d));
reg(2,'Electrocute','special',(cx,t,c,d)=>e_shock(cx,t,c,d,[120,200,255]),{stay:1});
reg(4,'Halves','special',(cx,t,c,d)=>e_halves(cx,t,c,d));
reg(5,'Acid Burn','special',(cx,t,c,d)=>e_acid(cx,t,c,d),{stay:1});
reg(6,'Explode','ultra',(cx,t,c,d)=>e_explode(cx,t,c,d));
reg(10,'Freeze & Shatter','win',(cx,t,c,d)=>e_freeze(cx,t,c,d));
reg(14,'Dust','special',(cx,t,c,d)=>e_dust(cx,t,c,d,[120,255,80]));
reg(15,'Stone','special',(cx,t,c,d)=>e_stone(cx,t,c,d,[190,160,110]),{stay:1});
reg(20,'Camera Splat','kick',(cx,t,c,d)=>e_camera(cx,t,c,d));
reg(21,'Glitch','special',(cx,t,c,d)=>e_glitch(cx,t,c,d),{stay:1});
reg(22,'Fire Pillar','ultra',(cx,t,c,d)=>e_pillar(cx,t,c,d));
reg(23,'Implode','ultra',(cx,t,c,d)=>e_implode(cx,t,c,d));
reg(25,'Shrink & Stomp','special',(cx,t,c,d)=>e_shrink(cx,t,c,d),{stay:1});
reg(26,'Hell Opens','win',(cx,t,c,d)=>u_hellopen(cx,t,c,d));
reg(29,'Cracked Screen','kick',(cx,t,c,d)=>e_camera(cx,t,c,d,true));
reg(31,'Shadow Eats','win',(cx,t,c,d)=>u_shadow(cx,t,c,d));
reg(32,'Sky Bolt','win',(cx,t,c,d)=>u_skybolt(cx,t,c,d));
reg(34,'Acid Rain','win',(cx,t,c,d)=>u_acidrain(cx,t,c,d));
reg(37,'Hell Hands','special',(cx,t,c,d)=>u_hellopen(cx,t,c,d,true),{stay:1,props:1});
reg(39,'Boulder','special',(cx,t,c,d)=>p_drop(cx,t,c,d,'boulder',300,'crush',18,null,60),{stay:1,props:1});
reg(40,'Meteor','special',meteor,{stay:1,props:1});
reg(42,'Giant Hatchet','special',(cx,t,c,d)=>p_drop(cx,t,c,d,'blade',520,'halves',12,null,0,60),{stay:1,props:1});
reg(43,'Clown Boot','special',(cx,t,c,d)=>p_drop(cx,t,c,d,'boot',300),{stay:1,props:1});
reg(44,'Wrecking Ball','special',(cx,t,c,d)=>p_swing(cx,t,c,d,'ball',300),{stay:1,props:1});
reg(49,'Anvil','special',(cx,t,c,d)=>p_drop(cx,t,c,d,'anvil',200,'crush',16),{stay:1,props:1});
reg(51,'Safe','special',(cx,t,c,d)=>p_drop(cx,t,c,d,'heavy_2',280),{stay:1,props:1});
reg(52,'Fridge','special',(cx,t,c,d)=>p_drop(cx,t,c,d,'junk_0',380,'crush',18,null,40),{stay:1,props:1});
reg(54,'Dumpster','special',(cx,t,c,d)=>p_drop(cx,t,c,d,'junk_2',280),{stay:1,props:1});
reg(55,'Headstone','special',(cx,t,c,d)=>p_drop(cx,t,c,d,'junk_5',320,'crush',18,null,-30),{stay:1,props:1});
reg(56,'Chandelier','special',chandelier,{stay:1,props:1});
reg(70,'Grave Grab','special',(cx,t,c,d)=>p_rise(cx,t,c,d,'tools_3',300,'sink',1,null,false),{stay:1,props:1});
reg(72,'Spider','win',p_spider,{stay:1,props:1});
/* ---------- family 2: the gore set (skeletons, stomps, chains, traps) ---------- */
function skel_for(cx){const bb=bbox(cx.L)||[0,0,cx.L.width,cx.L.height],h=bb[3]-bb[1],sk=prop('gore_1',{h:fl(h),raw:1});return[sk,LX-cx.lax+(bb[0]+bb[2])/2-sk.width/2,GY-cx.lay+bb[1]]}
function collapse_bones(cx,t,c,d,x,base=GY){const pile=prop('gore_4',{h:110});if(t===0){FS('bone');FS('fall',.6)}
  if(t===0)for(let k=0;k<20;k++)cx.P.add(x+U(-40,40),base-U(40,300),U(-4,4),U(-6,0),0,null,{img:bonePiece(RI(18,40),8,[70,50,40]),vr:U(-25,25)});
  const k=mn(1,t/10),p=resize(pile,mx(2,pile.width*k),mx(2,pile.height*k));put(c,p,x-p.width/2,base-p.height+8)}
const fall=(c,img,ax,h,t,x0)=>{const r=rot(img,-mn(90,t*8),true);put(c,r,x0+t*1.5,GY-r.height+mn(45,t*3))};
function f_xray(cx,t,c,d,col=[255,60,40]){const[sk,sx,sy]=skel_for(cx);
  if(t<40){if(t%3!==2)lightning(d,cx.wx+60,GY-200,LX,GY-240,col,5,t);
    if(fl(t/2)%2===0){if(!cx.st.xs)cx.st.xs=mapPix(cx.L,(i,x,y,D)=>{D[i]=D[i]*.15+col[0]*.3;D[i+1]=D[i+1]*.15+col[1]*.3;D[i+2]=D[i+2]*.15+col[2]*.3});put(c,cx.st.xs,LX-cx.lax,GY-cx.lay);put(c,sk,sx,sy)}
    else put(c,cx.L,LX-cx.lax+U(-6,6),GY-cx.lay);
    if(t%4===0)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[...col,35]))}
  else if(t<52){put(c,sk,sx+U(-2,2),sy);smoke(cx.P,LX,sy+40,2);if(t===40)chunks(cx.P,tint(cx.L,[20,10,10],.7),LX-cx.lax,GY-cx.lay,6,8,6,6)}
  else collapse_bones(cx,t-52,c,d,LX)}
function f_bone_burn(cx,t,c,d){const[sk,sx,sy]=skel_for(cx);if(t<58)put(c,sk,sx,sy);e_burn(cx,t,c,d);if(t>=58)collapse_bones(cx,t-58,c,d,LX)}
function f_bone_acid(cx,t,c,d){const[sk,sx,sy]=skel_for(cx);if(t<66)put(c,tint(sk,[120,200,60],mn(.3,t/80)),sx,sy);e_acid(cx,mn(t,70),c,d);if(t>=66)collapse_bones(cx,t-66,c,d,LX)}
function f_headstomp(cx,t,c,d){const st=cx.st;if(!st.ko)st.ko=frames(cx.lose,'ko').map(flipf);const ko=st.ko,lie=ko[ko.length-1];
  if(t<10){const f=ko[mn(ko.length-1,fl(t*ko.length/10))];put(c,f[0],LX-f[1],GY-f[2])}
  else{if(!st.head){const bb=bbox(lie[0])||[0,0,lie[0].width,lie[0].height],cutx=fl(bb[2]-(bb[2]-bb[0])*.25),hd=copy(lie[0]),bd=copy(lie[0]);g2(hd).clearRect(0,0,cutx,hd.height);g2(bd).clearRect(cutx,0,bd.width,bd.height);
      st.head=hd;st.body=bd;st.hx=LX-lie[1]+(cutx+bb[2])/2}
    put(c,st.body,LX-lie[1],GY-lie[2]);if(t<30)put(c,st.head,LX-lie[1],GY-lie[2]);
    if(t===30){bloodburst(cx.P,st.hx,GY-30,140,16,14);cx.shake=12;const b=bbox(st.head);if(b)chunks(cx.P,crop(st.head,...b),st.hx-30,GY-60,4,4,14,14)}
    if(t>30)d.ellipse([st.hx-90,GY-6,st.hx+90,GY+14],[...BLOODC,230])}
  cx.wanim=tt=>{const hx=st.hx!=null?st.hx:LX+80,n=a=>nFrames(cx.win,a);if(tt>=12&&tt<30){const k=(tt-12)/18;return{an:'jump',k:mn(n('jump')-1,fl(k*n('jump'))),x:WX+(hx-20-WX)*k,lift:sin(k*PI)*200}}
    if(tt>=30)return{an:'win',k:fl(tt/7)%n('win'),x:hx-20};return null}}
function f_pulled(cx,t,c,d){const st=cx.st,im=cx.L,ax=cx.lax,ay=cx.lay,h=im.height;if(!st.pl)[st.pl,st.pr,st.pm]=cutLR(im);
  const x0=LX-ax,y0=GY-ay,m=st.pm,cy=y0+h*.45,stretch=t<14?0:mn(40,(t-14)*2),split=t>=30,off=split?ipow(t-30,1.5)*3:0;
  put(c,st.pl,x0-(stretch*.5+off),y0);put(c,st.pr,x0+(stretch*.5+off),y0);
  for(const sg of[-1,1]){const end=x0+m+sg*(40+stretch*.5+off),xs=sg<0?0:W,n=18;for(let k=0;k<n;k++){const f=k/n,x=xs+(end-xs)*f,y=cy+sin(f*3.14)*(t<14?8:1);
      d.ellipse([x-11,y-6,x+11,y+6],null,[20,18,16,255],6);d.ellipse([x-11,y-6,x+11,y+6],null,[170,165,155,255],3)}}
  if(split&&t<34){bloodburst(cx.P,x0+m,cy,40,8,12);cx.shake=8}
  if(split&&t%2===0&&t<60)for(const sg of[-1,1])cx.P.add(x0+m+sg*(40+off),cy+U(-80,80),sg*2,U(-3,1),4);
  if(t>14&&t<30&&t%3===0)bloodburst(cx.P,x0+m,cy+U(-60,60),4,3,3)}
function f_spikes(cx,t,c,d){const pi=prop('traps_4',{h:300}),im=cx.L,ax=cx.lax,ay=cx.lay,rise=mn(1,t/5),lift=t<12?mn(90,t*10):90,sy=GY+20-pi.height*rise;
  put(c,t<8?im:tint(im,[120,0,0],mn(.35,(t-8)/40)),LX-ax,GY-ay-lift*rise+(t<30?U(-2,2):0));const vis=fl(mx(0,GY+20-sy));if(vis>0)put(c,crop(pi,0,0,pi.width,mn(pi.height,vis)),LX-pi.width/2,sy);
  if(t===4){bloodburst(cx.P,LX,GY-150,120,12,16);cx.shake=12}if(t>4&&t<70&&t%2===0)cx.P.add(LX+U(-70,70),GY-U(60,200),U(-.5,.5),1,U(3,5));
  if(t>6)d.ellipse([LX-60-mn(90,t*2),GY-4,LX+60+mn(90,t*2),GY+12],[...BLOODC,230])}
function f_chipper(cx,t,c,d){const pi=prop('traps_2',{h:260}),cxp=LX+160,k=mn(1,t/8),px=W+40-(W+40-(cxp-pi.width/2))*k,im=cx.L;put(c,pi,px,GY-pi.height+10);
  const chute=[px+40,GY-pi.height*.55];
  if(t<10)put(c,im,LX-cx.lax,GY-cx.lay);
  else if(t<26){const kk=(t-10)/16,s=1-kk*.6,r=rot(resize(im,mx(2,im.width*s),mx(2,im.height*s)),-kk*200,true),x=LX+(chute[0]-LX)*kk,y=(GY-im.height/2)-sin(kk*PI)*180+(chute[1]-(GY-im.height/2))*kk;put(c,r,x-r.width/2,y-r.height/2)}
  if(t===24){FS('grind');FS('spray',.8)}if(t===44)FS('grind',.8);
  if(t>=24&&t<70){const ex=px+pi.width-30,ey=GY-pi.height*.6;for(let q=0;q<10;q++)cx.P.add(ex,ey,U(8,20),U(-8,1),U(3,7));
    if(t%3===0){const tw=RI(20,40),x0=RI(0,mx(1,im.width-tw)),y0=RI(0,mx(1,im.height-tw)),pc=crop(im,x0,y0,x0+tw,y0+tw);if(amean(pc)>30)cx.P.add(ex,ey,U(6,14),U(-6,0),0,null,{img:pc,vr:30})}
    cx.shake=3;cx.over.push((c2,d2)=>d2.rectangle([W-260,0,W,H],[140,0,0,25]))}}
function f_shears(cx,t,c,d){const sh=prop('weapons_4',{w:300}),im=cx.L;
  if(t<10){const x=W+50-(W+50-(LX+40))*(t/10);put(c,im,LX-cx.lax,GY-cx.lay);put(c,sh,x-sh.width/2,GY-im.height*.9-sh.height/2)}
  else{e_decap(cx,t-10,c,d);const snap=resize(sh,sh.width,t<14?fl(sh.height/3):sh.height);put(c,snap,LX+40+mx(0,t-18)*18-snap.width/2,GY-im.height*.9-snap.height/2)}}
function f_insideout(cx,t,c,d,P={}){const tc=P.tint||[190,40,40],bc=P.blood||BLOODC,fc=P.flash||[200,0,0],sc_=P.splat||[140,0,8];const im=cx.L,ax=cx.lax,ay=cx.lay,st=cx.st;
  if(t<26){const s=1+(t/26)**2*.7,wob=1+sin(t*1.7)*.05,img=resize(tint(im,tc,t/40),im.width*s*wob,im.height*s/wob);put(c,img,LX-img.width/2+(t>12?U(-3,3):0),GY-img.height);
    if(t>14&&t%3===0)bloodburst(cx.P,LX+U(-40,40),GY-U(100,300),4,3,3,bc)}
  if(t===26){chunks(cx.P,P.chunkTint?tint(im,P.chunkTint,.5):im,LX-ax,GY-ay,9,11,22,24);bloodburst(cx.P,LX,GY-200,260,22,24,bc);cx.shake=14;st.flash=5;
    for(let k=0;k<16;k++)cx.P.add(LX,GY-200,U(-16,16),U(-20,-4),0,null,{img:bonePiece(RI(22,44)),vr:U(-30,30)});
    cx.P.add(LX,GY-260,3,-18,0,null,{img:prop('gore_3',{h:56}),vr:15});cx.P.add(LX,GY-200,-5,-15,0,null,{img:prop('gore_2',{h:50}),vr:-12})}
  flashOver(cx,'flash',fc,30);
  if(t>26){if(!st.scr){st.scr=[];for(let k=0;k<10;k++)st.scr.push([U(100,W-100),U(60,H-200),U(15,50)])}cx.over.push((c2,d2)=>{for(const[x,y,r]of st.scr)d2.ellipse([x-r,y-r,x+r,y+r+20],[...sc_,200])})}}
function f_pulped(cx,t,c,d){const im=cx.L,n=6,per=8,k=mn(n,fl(t/per)),sq=mx(.05,1-k*.16);let img=resize(im,im.width*(1+(1-sq)*.8),mx(3,im.height*sq));img=tint(img,[150,0,0],mn(.7,k*.12));
  put(c,img,LX-img.width/2,GY-img.height);if(t%per===0&&fl(t/per)<n){bloodburst(cx.P,LX-30,GY-img.height*.7,30,10,10);cx.shake=6}
  d.ellipse([LX-60-k*15,GY-4,LX+60+k*15,GY+12],[...BLOODC,230]);
  cx.wanim=tt=>{const nf=a=>nFrames(cx.win,a);if(tt<n*per)return{an:'punch',k:mn(nf('punch')-1,fl((tt%per)*nf('punch')/per)),x:LX-150};return{an:'win',k:fl(tt/7)%nf('win'),x:LX-150}}}
function f_floorsaw(cx,t,c,d){const sw=prop('torture_1',{h:360}),k=mn(1,t/6);let sy=GY+30-sw.height*.7*k;
  if(t<6)put(c,cx.L,LX-cx.lax,GY-cx.lay);else{e_halves(cx,t>18?t-6+8:mn(7,t-6),c,d);for(let q=0;q<5;q++)cx.P.add(LX+U(-6,6),sy+20,U(-10,10),U(-14,-4),U(3,6))}
  const r=rot(sw,t*35);if(t>50)sy+=(t-50)*12;const vis=fl(mx(0,GY+10-sy));if(vis>0)put(c,crop(r,0,0,r.width,mn(r.height,vis)),LX-r.width/2,sy);d.rectangle([LX-8,GY-2,LX+8,GY+10],[20,10,10,255])}
function f_headpunt(cx,t,c,d){const st=cx.st,im=cx.L,ax=cx.lax,ay=cx.lay;
  if(!st.hb){const bb=bbox(im)||[0,0,im.width,im.height],cut=fl(bb[1]+(bb[3]-bb[1])*.22),[hd,bd]=cutTB(im,cut);st.hb=bd;st.hh=crop(hd,0,bb[1],im.width,cut);st.hc=cut}
  const x0=LX-ax,y0=GY-ay,hd=st.hh;
  if(t<30){put(c,st.hb,x0,y0);for(let k=0;k<3;k++)cx.P.add(LX,y0+st.hc,U(-3,3),U(-12,-6),U(3,6))}else fall(c,st.hb,ax,im.height,t-30,x0);
  if(t<18){const hx=LX+(cx.wx+90-LX)*(t/18),hy=y0+st.hc-hd.height-sin(t/18*PI)*160+(t/18)*300;put(c,rot(hd,t*20,true),hx-hd.width/2,hy);if(t===0){bloodburst(cx.P,LX,y0+st.hc,60,9,12);cx.shake=6}}
  else if(t<30){const k=(t-18)/12,s=1+k*k*7,a=t*30,cxp=(cx.wx+90)+(W/2-cx.wx-90)*k,cyp=(GY-120)+(H/2-GY+120)*k;c.fn(g=>{g.translate(cxp,cyp);g.rotate(-a*DEG);g.drawImage(hd,-hd.width*s/2,-hd.height*s/2,hd.width*s,hd.height*s)})}
  else{const L0=cx.L;cx.L=hd;e_camera(cx,t-30+12,c,d);cx.L=L0}
  cx.wanim=tt=>{const n=a=>nFrames(cx.win,a);if(tt>=14&&tt<26)return{an:'kick',k:mn(n('kick')-1,fl((tt-14)*n('kick')/12)),x:WX};if(tt>=26)return{an:'win',k:fl(tt/7)%n('win'),x:WX};return{an:'idle',k:fl(tt/6)%n('idle'),x:WX}}}
reg(77,'X-Ray Fry','special',f_xray,{stay:1,props:1});
reg(78,'Burned to the Bone','ultra',f_bone_burn,{props:1});
reg(79,'Acid to the Bone','special',f_bone_acid,{stay:1,props:1});
reg(80,'Head Stomp','kick',f_headstomp);
reg(82,'Pulled Apart','special',f_pulled,{stay:1});
reg(83,'Floor Spikes','win',f_spikes,{props:1});

reg(92,'Hedge Shears','win',f_shears,{props:1});
reg(96,'Inside Out','ultra',f_insideout,{props:1});
reg(97,'Pulped','punch',f_pulped);

reg(102,'Lens Punt','special',f_headpunt,{stay:1});
/* ---------- family 3: machines and monsters ---------- */
function n_press(cx,t,c,d){const pi=prop('press',{h:520}),land=20;let y;
  if(t<land){y=t<8?-pi.height+90+sin(t)*3:-pi.height+(GY-pi.height+20+pi.height)*mn(1,((t-8)/(land-8))**2);put(c,cx.L,LX-cx.lax+(t>6?U(-2,2):0),GY-cx.lay);put(c,pi,LX-pi.width/2,y);if(y>0)d.rectangle([LX-30,0,LX+30,mx(0,y+10)],[70,70,78,255])}
  else{const tt=t-land;y=GY-pi.height+20;if(tt===0){cx.shake=16;for(let k=0;k<160;k++)cx.P.add(LX+U(-40,40),GY-12,CHO([-1,1])*U(6,22),U(-12,-1),U(2,7));bones_burst(cx,LX,GY-20,10)}
    if(tt>30)y-=mn(pi.height+40,ipow(tt-30,1.6)*2);d.ellipse([LX-150-mn(70,tt*3),GY-6,LX+150+mn(70,tt*3),GY+14],[...BLOODC,235]);
    if(tt>30){if(!cx.st.flat)cx.st.flat=tint(resize(cx.L,cx.L.width*1.9,16),[120,0,0],.55);put(c,cx.st.flat,LX-cx.st.flat.width/2,GY-14)}
    if(y>0)d.rectangle([LX-30,0,LX+30,mx(0,y+10)],[70,70,78,255]);put(c,pi,LX-pi.width/2,y)}}
function n_sawthrow(cx,t,c,d){const sw=prop('sawblade',{h:90}),im=cx.L,bb=bbox(im)||[0,0,im.width,im.height],cy=GY-cx.lay+bb[1]+(bb[3]-bb[1])*.5,x=cx.wx+60+t*40,r=rot(sw,-t*45);
  if(x<LX-40){put(c,im,LX-cx.lax,GY-cx.lay);put(c,r,x-r.width/2,cy-r.height/2)}
  else{if(cx.st.cutT==null){cx.st.cutT=t;cx.st.top=null}const tt=t-cx.st.cutT;e_split(cx,tt,c,d,.02);put(c,r,x-r.width/2,cy-r.height/2);if(tt<6)for(let k=0;k<12;k++)cx.P.add(LX,cy,U(-2,18),U(-10,4),U(3,6))}}
function skullImg(h){return prop('skull',{h})}
function n_hellmouth(cx,t,c,d){const dh=prop('demonhead',{h:470}),im=cx.L,rise=mn(1,t/12);let y=GY+30-dh.height*rise;if(t>46)y+=mn(dh.height+40,ipow(t-46,1.5)*3);
  const vis=fl(mx(0,GY+14-y));if(vis>0)put(c,crop(dh,0,0,dh.width,mn(dh.height,vis)),LX-dh.width/2,y);const mxx=LX,my=y+dh.height*.58;
  if(t<14)put(c,im,LX-cx.lax+(t>6?U(-3,3):0),GY-cx.lay-(t>10?mn(60,t*5):0));
  else if(t<34){const k=(t-14)/20,s=1-k*.75,img=rot(resize(im,mx(2,im.width*s),mx(2,im.height*s)),k*260,true),px=LX+(mxx-LX)*k,py=(GY-im.height/2-80)-sin(k*PI)*200+(my-(GY-im.height/2-80))*k;put(c,img,px-img.width/2,py-img.height/2)}
  if(t===34){cx.shake=14;bloodburst(cx.P,mxx,my,140,14,16);for(let k=0;k<4;k++)cx.P.add(mxx+U(-30,30),my,U(-8,8),U(-16,-6),0,null,{img:k===0?skullImg(40):solid(30,9,[225,210,180]),vr:20})}
  if(t>=34&&t<46&&t%2===0)bloodburst(cx.P,mxx,my,8,6,8);if(t>8){const k=mn(1,t/20);cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[120,20,0,45*k]))}}
function n_devilgrab(cx,t,c,d){const hd=prop('demonhand',{h:620}),im=cx.L;let hy;if(t<14)hy=-hd.height+(GY-cx.lay+120)*(t/14)**2;else if(t<22)hy=-hd.height+GY-cx.lay+120;else hy=-hd.height+GY-cx.lay+120-ipow(t-22,1.7)*4;
  if(t<14)put(c,im,LX-cx.lax,GY-cx.lay);
  else{const lift=(GY-cx.lay+120-hd.height)-hy,sq=t>16?.82:1,img=resize(tint(im,[120,0,0],t>16?.2:0),im.width*sq,im.height);
    if(t<30)put(c,img,LX-img.width/2+U(-4,4),GY-cx.lay-lift);if(t===16){cx.shake=10;bloodburst(cx.P,LX,GY-cx.lay+120,60,9,6)}
    if(t===30){bloodburst(cx.P,LX,GY-cx.lay-lift+150,220,20,12);cx.shake=14;chunks(cx.P,img,LX-img.width/2,GY-cx.lay-lift,6,8,14,8)}
    if(t>16&&t<30&&t%2===0)bloodburst(cx.P,LX+U(-30,30),GY-cx.lay-lift+140,6,3,2)}
  put(c,hd,LX-hd.width/2,hy);gore_pool(d,LX,t,30,60,3,120)}
function n_zombies(cx,t,c,d){const zh=prop('zombiehands',{h:330}),im=cx.L,rise=mn(1,t/10),zy=GY+20-zh.height*.85*rise,tt=t-16,dy=tt<=0?0:mn(im.height+40,ipow(tt,1.5)*.9);
  if(tt>0&&tt<40&&tt%2===0)for(let k=0;k<5;k++)cx.P.add(LX+U(-90,90),GY-U(20,160),U(-6,6),U(-10,-2),U(3,6));
  const vis=mx(0,fl(cx.lay-dy));if(vis>1){const ti=tint(im,[90,0,0],mn(.5,mx(0,tt)/30));put(c,crop(ti,0,0,im.width,vis),LX-cx.lax+U(-4,4)*(t>10?1:0),GY-cx.lay+dy)}
  if(tt===6)for(let k=0;k<5;k++){const pw=RI(30,50),px=RI(0,im.width-pw),py=RI(fl(im.height*.35),im.height-pw),p=crop(im,px,py,px+pw,py+pw);if(amean(p)>40)cx.P.add(LX-cx.lax+px,GY-cx.lay+py,U(-10,10),U(-16,-8),0,null,{img:p,vr:30})}
  const zyy=zy+(tt>30?mx(0,tt-30)*8:0),vis2=fl(mx(0,GY+14-zyy));if(vis2>0)put(c,crop(zh,0,0,zh.width,mn(zh.height,vis2)),LX-zh.width/2,zyy);
  d.ellipse([LX-150,GY-8,LX+150,GY+16],[25,15,10,230]);gore_pool(d,LX,t,20,100,2,60)}
function n_meathook(cx,t,c,d){const hk=prop('hook',{h:520}),im=cx.L,bb=bbox(im)||[0,0,im.width,im.height],chest=GY-cx.lay+bb[1]+(bb[3]-bb[1])*.3;let hy;
  if(t<10)hy=-hk.height+(chest-hk.height*.1)*(t/10);else hy=chest-hk.height*.92-(t<16?0:mn(260,(t-16)*14));const tipy=hy+hk.height*.92;
  if(t<10)put(c,im,LX-cx.lax,GY-cx.lay);
  else{if(t===10){cx.shake=10;bloodburst(cx.P,LX,chest,90,10,10)}const sw=t>16?sin((t-16)*.25)*10:0,r=rot(im,sw,true);put(c,tint(r,[100,0,0],mn(.35,(t-10)/40)),LX-cx.lax-(r.width-im.width)/2,tipy-(chest-(GY-cx.lay)));
    if(t%2===0)cx.P.add(LX+U(-15,15),tipy+im.height*.5,0,2,U(3,6))}
  put(c,hk,LX-hk.width/2+20,hy);gore_pool(d,LX,t,12,40,2,110)}
function n_acidvat(cx,t,c,d,lava=false){let av=prop('acidvat',{h:280});if(lava){if(!cx.st.lv)cx.st.lv=mapPix(av,(i,x,y,D)=>{if(D[i+1]>D[i]+30&&D[i+1]>D[i+2]){const l=D[i+1];D[i]=255;D[i+1]=l*.5;D[i+2]=20}});av=cx.st.lv}const AC=lava?[255,140,30]:[120,255,60],AS=lava?[120,90,80]:[150,220,120],AK=lava?[255,200,80]:[160,255,80],im=cx.L,vx=LX+140,vy=GY-av.height+10,rimy=vy+av.height*.32;
  if(t<6)put(c,im,LX-cx.lax,GY-cx.lay);
  else if(t<22){const k=(t-6)/16;let img=rot(im,-k*200,true);const px=LX+(vx-LX)*k,py=(GY-im.height/2)-sin(k*PI)*230+(rimy-(GY-im.height/2))*k;if(k>.75)img=crop(img,0,0,img.width,mx(1,img.height*(1-(k-.75)*4)));put(c,img,px-img.width/2,py-img.height/2)}
  put(c,av,vx-av.width/2,vy);
  if(t>=22){const tt=t-22;if(tt===0){cx.shake=8;for(let k=0;k<60;k++)cx.P.add(vx+U(-80,80),rimy,U(-7,7),U(-12,-4),U(3,7),AC)}
    if(tt<40){for(let k=0;k<2;k++)cx.P.add(vx+U(-90,90),rimy,U(-.5,.5),U(-2,-.5),U(5,10),AS,{life:40,g:0,kind:'smoke'});if(tt%2===0)cx.P.add(vx+U(-80,80),rimy+4,0,-1,U(3,6),AK,{life:10,g:0,kind:'spark'})}if(lava&&tt<50)flames(c,vx,rimy+20,120,av.width*.6,tt,20,mx(0,1-tt/50))
    if(tt===16||tt===24)cx.P.add(vx+U(-40,40),rimy,U(-6,6),-14,0,null,{img:tt===16?skullImg(46):solid(40,10,[225,215,185]),vr:18});
    if(tt>=30&&tt<60){const sk=prop('skeleton',{h:260}),k=mn(1,(tt-30)/10),sy=rimy-sk.height*.6*k;put(c,tint(crop(sk,0,0,sk.width,mx(1,rimy-sy)),lava?[40,20,10]:[120,220,90],lava?.6:.25),vx-sk.width/2,sy);put(c,crop(av,0,av.height*.3,av.width,av.height),vx-av.width/2,vy+av.height*.3)}}}
function n_iciclerain(cx,t,c,d){const ic=prop('icicle',{h:300}),im=cx.L,drops=[[0,-50],[5,45],[10,0],[15,-20],[20,60]],n=drops.filter(q=>t>=q[0]+9).length;
  if(t<32)put(c,tint(im,[150,210,255],n*.12),LX-cx.lax+(n>0?U(-2,2):0),GY-cx.lay);
  for(const[t0,dx]of drops){if(t<t0||t>=32)continue;const k=mn(1,(t-t0)/9),y=-ic.height+(GY-40)*k*k;put(c,ic,LX+dx-ic.width/2,mn(y,GY-ic.height+60));if(t===t0+9){bloodburst(cx.P,LX+dx,GY-180,30,7,9);cx.shake=5}}
  if(t===32){chunks(cx.P,iceOf(im,[150,210,255]),LX-cx.lax,GY-cx.lay,9,12,12,14);for(const[t0,dx]of drops)chunks(cx.P,ic,LX+dx-ic.width/2,GY-ic.height+60,2,5,8,10);
    for(let k=0;k<80;k++)cx.P.add(LX+U(-80,80),GY-U(20,300),U(-7,7),U(-9,1),U(1.5,3),[230,245,255],{life:40,kind:'spark'});bloodburst(cx.P,LX,GY-150,90,10,10);cx.shake=12}
  gore_pool(d,LX,t,32,70,3,100)}
function n_chainsaw_down(cx,t,c,d){if(!cx.st.cs)cx.st.cs=rot(prop('chainsaw',{w:320}),-90,true);const cs=cx.st.cs,im=cx.L,bb=bbox(im)||[0,0,im.width,im.height],top=GY-cx.lay+bb[1];let y;
  if(t<8){put(c,im,LX-cx.lax,GY-cx.lay);y=-cs.height+(top+10)*(t/8)}
  else if(t<34){const k=(t-8)/26;y=top+10-cs.height+k*(bb[3]-bb[1]);e_halves(cx,mn(7,fl(k*8)),c,d);for(let q=0;q<10;q++)cx.P.add(LX+U(-6,6),y+cs.height-20,U(-14,14),U(-12,-2),U(3,6));cx.shake=3}
  else{e_halves(cx,t-34+8,c,d);y=top+10-cs.height+(bb[3]-bb[1])-(t-34)*18}
  put(c,cs,LX-cs.width/2+(t>=8&&t<34?U(-3,3):0),y);gore_pool(d,LX,t,10,40,3,130)}
function n_skinpeel(cx,t,c,d){const im=cx.L,w=im.width,h=im.height,[sk,sx,sy]=skel_for(cx),lvl=h*mn(1,t/30);
  const out=mapPix(im,(i,x,y,D)=>{if(y<lvl){const l=(D[i]+D[i+1]+D[i+2])/3*.3,f=(fl(x/6)%2===0)?.75:1;D[i]=(l+120)*f;D[i+1]=(l+16)*f;D[i+2]=(l+20)*f}});
  if(t<44)put(c,out,LX-cx.lax+U(-2,2),GY-cx.lay);
  if(t<30){const ey=GY-cx.lay+lvl;for(let k=0;k<4;k++)cx.P.add(LX+U(-w*.3,w*.3),ey,U(-5,5),U(-4,2),U(3,6));if(t%3===0&&lvl>14){const strip=crop(im,0,mx(0,lvl-12),w,lvl);cx.P.add(LX,ey,U(-6,6),U(-6,-2),0,null,{img:strip,vr:U(-15,15)})}}
  if(t>=44&&t<52){put(c,sk,sx,sy);if(t===44){chunks(cx.P,out,LX-cx.lax,GY-cx.lay,6,8,8,8);bloodburst(cx.P,LX,GY-200,120,12,12)}}
  if(t>=52&&t<62)put(c,sk,sx+U(-2,2),sy);if(t>=62)collapse_bones(cx,t-62,c,d,LX);gore_pool(d,LX,t,10,50,2,120)}
function n_spikethrow(cx,t,c,d){const sp=prop('spikes',{h:240}),im=cx.L,sx=LX+120,rise=mn(1,t/5),sy=GY+10-sp.height*rise,vis=fl(mx(0,GY+12-sy));
  if(vis>0)put(c,crop(sp,0,0,sp.width,mn(sp.height,vis)),sx-sp.width/2,sy);
  if(t<6)put(c,im,LX-cx.lax,GY-cx.lay);
  else if(t<26){const k=(t-6)/20,img=rot(im,-90*k,true),px=LX+(sx-LX)*k,py=(GY-im.height/2)-sin(k*PI)*260+((GY-sp.height*.55)-(GY-im.height/2))*k;put(c,img,px-img.width/2,py-img.height/2)}
  else{if(t===26){cx.shake=14;bloodburst(cx.P,sx,GY-sp.height*.6,160,14,16)}if(!cx.st.lay)cx.st.lay=tint(rot(im,-90,true),[110,0,0],.35);const img=cx.st.lay;
    put(c,img,sx-img.width/2,GY-sp.height*.55-img.height/2+mn(30,(t-26)*2));put(c,crop(sp,0,0,sp.width,sp.height*.35),sx-sp.width/2,sy);if(t%2===0)cx.P.add(sx+U(-80,80),GY-sp.height*.4,0,1,U(3,6))}
  gore_pool(d,sx,t,26,80,3,120)}
function n_boulderroll(cx,t,c,d){const b=prop('boulder',{h:300}),im=cx.L;let x=W+60-t*34;const stop=LX-b.width/2+10,hit=x<=stop+60;if(hit&&cx.st.ht==null)cx.st.ht=t;
  if(cx.st.ht!=null){x=mx(stop,x);e_crush(cx,t-cx.st.ht,c,d)}else put(c,im,LX-cx.lax+(t>10?U(-2,2):0),GY-cx.lay);
  const r=rot(b,(W+60-x)*.25);put(c,r,x,GY-r.height+12+(cx.st.ht==null?abs(sin(t*.6))*6:0));if(cx.st.ht==null&&t%2===0)smoke(cx.P,x+r.width,GY-10,2,[120,110,100],20)}

reg(106,'Buzzsaw Throw','special',n_sawthrow,{stay:1,props:1});
reg(107,'Swallowed by Hell','win',n_hellmouth,{props:1});
reg(108,"Devil's Grip",'win',n_devilgrab,{props:1});
reg(109,'Zombie Feast','win',n_zombies,{props:1});

reg(112,'Acid Bath','ultra',n_acidvat,{props:1});
reg(115,'Icicle Rain','win',n_iciclerain,{props:1});
reg(116,'Chainsaw Split','special',n_chainsaw_down,{stay:1,props:1});
reg(117,'Skin Peel','special',n_skinpeel,{stay:1,props:1});
reg(118,'Spike Toss','ultra',n_spikethrow,{props:1});
reg(119,'Rolling Boulder','win',n_boulderroll,{props:1});
/* ---------- family 4: the user's props (bombs, rifts, mounds, thrown blades) ---------- */
const chest=(cx,f=.4)=>{const bb=bbox(cx.L)||[0,0,cx.L.width,cx.L.height];return GY-cx.lay+bb[1]+(bb[3]-bb[1])*f};
const arcp=(p0,p1,k,h=120)=>[p0[0]+(p1[0]-p0[0])*k,p0[1]+(p1[1]-p0[1])*k-sin(k*PI)*h];
function big_boom(cx,t,c,d,fire=true){const im=cx.L;
  if(t===0){chunks(cx.P,im,LX-cx.lax,GY-cx.lay,9,11,26,26);bloodburst(cx.P,LX,GY-200,280,26,26);bones_burst(cx,LX,GY-200,16);cx.P.add(LX,GY-250,4,-22,0,null,{img:prop('skull',{h:56}),vr:20});cx.shake=20;cx.st.fl=4}
  if(fire&&t<26)flames(c,LX,GY,380*(1-t/30),300,t,60,mx(0,1-t/26));if(t<40)smoke(cx.P,LX,GY-120,3,[60,55,50],120);
  flashOver(cx,'fl',[255,230,180],16);d.ellipse([LX-140,GY-8,LX+140,GY+16],[30,20,15,255])}
function T_throw(name,h,eff,o={}){const{spin=35,stick=false,hity=.4,count=1,arch=60,n=10}=o;return(cx,t,c,d)=>{const pi=prop(name,{h}),tgt=[LX,chest(cx,hity)],src=[cx.wx+70,GY-260],last=(count-1)*5+n;
  if(t<last){let hits=0;for(let k=0;k<count;k++){const t0=k*5,kk=(t-t0)/n;if(kk<0)continue;
      if(kk<1){const[x,y]=arcp(src,[tgt[0]+Rng(k).uniform(-30,30),tgt[1]+Rng(k+9).uniform(-60,60)],kk,arch),r=spin?rot(pi,-t*spin,true):pi;cx.over.push((c2)=>put(c2,r,x-r.width/2,y-r.height/2))}else hits++;
      if(t===t0+n){bloodburst(cx.P,tgt[0],tgt[1],30,8,8);cx.shake=6}}
    put(c,tint(cx.L,[120,0,0],hits*.1),LX-cx.lax+U(-2,2)*hits,GY-cx.lay)}
  else{eff(cx,t-last,c,d);if(stick&&t-last<22)put(c,pi,tgt[0]-pi.width/2,tgt[1]-pi.height/2)}}}
function T_drop_fx(name,h,eff,land=16,embed=0,rotd=0){return(cx,t,c,d)=>{const pi=prop(name,{h});
  if(t<land){const k=t/land,y=-pi.height+(GY-pi.height+embed+pi.height)*k*k,sw=40+100*k;d.ellipse([LX-sw,GY-6,LX+sw,GY+10],[0,0,0,150*k]);put(c,cx.L,LX-cx.lax,GY-cx.lay);const r=rotd?rot(pi,rotd*(1-k),true):pi;put(c,r,LX-r.width/2,y)}
  else{const tt=t-land;if(tt===0){cx.shake=12;bloodburst(cx.P,LX,GY-120,60,10,10)}eff(cx,tt,c,d);put(c,pi,LX-pi.width/2,GY-pi.height+embed)}}}
function T_floor(name,w,kind='sink',glow=null,squash=1,base=.6,burn=false,acid=false){return(cx,t,c,d)=>{const st=cx.st;
  if(!st.fp){const p0=prop(name,{w});st.fp=resize(p0,p0.width,mx(2,p0.height*squash))}const pi=st.fp,g=t<74?mn(1,t/8):mx(0,(84-t)/10);
  if(g>0){const p=resize(pi,mx(2,pi.width*g),mx(2,pi.height*g));if(glow)d.ellipse([LX-p.width*.55,GY-p.height*.3,LX+p.width*.55,GY+p.height*.25],[...glow,70*g]);put(c,p,LX-p.width/2,GY-p.height*base)}
  const im=cx.L;
  if(kind==='sink'){const tt=t-10,dy=tt<=0?0:mn(im.height+40,ipow(tt,1.55)),vis=mx(0,fl(cx.lay-dy)),src=(burn||acid||glow)?tint(im,glow||[60,0,0],mn(.5,mx(0,tt)/40)):im;
    if(vis>1)put(c,crop(src,0,0,im.width,vis),LX-cx.lax+(t>8?U(-3,3):0),GY-cx.lay+dy);
    if(burn&&t>10&&t<60)flames(c,LX,GY+10,170,140,t,22,1);
    if(acid&&t>10&&t<60&&t%2===0)for(let k=0;k<3;k++)cx.P.add(LX+U(-80,80),GY-6,U(-1,1),-1.5,U(5,9),[150,210,110],{life:35,g:0,kind:'smoke'});
    if(t>10&&t<50&&t%3===0)bloodburst(cx.P,LX,GY-10,5,5,7)}
  else if(kind==='pillar'){if(t<10)put(c,im,LX-cx.lax+U(-3,3),GY-cx.lay);else e_pillar(cx,t-10,c,d,null)}
  else if(kind==='vortex'){const k=mn(1,mx(0,(t-8)/36));if(k<1){const s=mx(.04,1-k),img=rot(resize(tint(im,glow||[200,0,0],k*.6),mx(2,im.width*s),mx(2,im.height*s)),t*t*.5,true),py=(GY-im.height/2)+(GY-10-(GY-im.height/2))*k;put(c,img,LX-img.width/2,py-img.height/2)}
    if(t%2===0&&t<50){const ang=U(0,6.28);cx.P.add(LX+cos(ang)*160,GY+sin(ang)*30,-cos(ang)*6,-sin(ang)*2,3,glow||[200,0,0],{life:14,g:0,kind:'spark'})}}
  if(t>6&&glow)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[...glow,30*g]))}}
function T_mound(name,h,acid=false){return(cx,t,c,d)=>{p_rise(cx,t,c,d,name,h,'sink',1,null,false);if(acid&&t%2===0)cx.P.add(LX+U(-90,90),GY-U(20,h*.6),0,-1.2,U(5,9),[150,200,100],{life:30,g:0,kind:'smoke'})}}
function T_bomb(name,h,kind='boom',fuse=26,where='feet',n=10,tintc=null){return(cx,t,c,d)=>{let pi=prop(name,{h});if(tintc){if(!cx.st.tb)cx.st.tb=tint(pi,tintc,.45);pi=cx.st.tb}const im=cx.L,tgt=where==='feet'?[LX+40,GY-pi.height/2+4]:[LX,chest(cx,.45)];
  if(t<n){const[x,y]=arcp([cx.wx+70,GY-260],tgt,t/n,140),r=rot(pi,-t*30,true);put(c,im,LX-cx.lax,GY-cx.lay);put(c,r,x-r.width/2,y-r.height/2)}
  else if(t<n+fuse){const tt=t-n;put(c,im,LX-cx.lax+(tt>fuse*.5?U(-3,3):0),GY-cx.lay);put(c,pi,tgt[0]-pi.width/2,tgt[1]-pi.height/2);
    for(let k=0;k<3;k++)cx.P.add(tgt[0]+U(-10,10),tgt[1]-pi.height/2,U(-3,3),U(-4,0),U(1.5,3),[255,RI(150,240),60],{life:10,g:.1,kind:'spark'});
    if(fl(tt/4)%2===0)d.ellipse([tgt[0]-10,tgt[1]-10,tgt[0]+10,tgt[1]+10],[255,40,30,200]);
    if(tt%9<6&&kind==='boom')text(cx,''+(3-mn(2,fl(tt*3/fuse))),64,GY-cx.lay-80,[255,230,60])}
  else{const tt=t-n-fuse;
    if(kind==='boom')big_boom(cx,tt,c,d);
    else if(kind==='fire'){if(tt===0){cx.shake=10;for(let k=0;k<40;k++)cx.P.add(tgt[0],tgt[1],U(-6,6),U(-9,-2),U(2,4),[180,160,140],{life:20,kind:'spark'})}e_burn(cx,tt,c,d);if(tt<40)flames(c,LX,GY,260,280,tt,40,1)}
    else if(kind==='launch'){if(tt===0){for(let k=0;k<60;k++)cx.P.add(LX,GY-10,U(-10,10),U(-14,-3),U(6,14),[90,80,70],{life:40,g:0,kind:'smoke'});cx.shake=14}e_launch(cx,tt,c,d);if(tt<20)flames(c,LX,GY,300,200,tt,40,mx(0,1-tt/20))}
    else if(kind==='acid')e_acid(cx,tt,c,d);
    else if(kind==='freeze'){if(tt===0){cx.shake=8;for(let k=0;k<60;k++)cx.P.add(tgt[0],tgt[1],U(-8,8),U(-10,-2),U(1.5,3),[220,240,255],{life:30,kind:'spark'})}e_freeze(cx,tt<11?tt*3:tt-11+32,c,d)}
    else if(kind==='shock'){if(tt===0){cx.shake=10;flash(cx,3,[150,210,255],30)}const w0=cx.wx;cx.wx=tgt[0]-60;e_shock(cx,tt,c,d,[140,210,255],false);cx.wx=w0;doflash(cx)}}}}
function T_floorsaw(name,h){return(cx,t,c,d)=>{const sw=prop(name,{h}),k=mn(1,t/6);let sy=GY+30-sw.height*.7*k;
  if(t<6)put(c,cx.L,LX-cx.lax,GY-cx.lay);else{e_halves(cx,t>18?t-6+8:mn(7,t-6),c,d);for(let q=0;q<5;q++)cx.P.add(LX+U(-6,6),sy+20,U(-10,10),U(-14,-4),U(3,6))}
  if(t>50)sy+=(t-50)*12;const r=rot(sw,t*35),vis=fl(mx(0,GY+10-sy));if(vis>0)put(c,crop(r,0,0,r.width,mn(r.height,vis)),LX-r.width/2,sy)}}
const cutoffFx=(cx,t,c,d)=>{e_halves(cx,t,c,d);if(t<10)for(let k=0;k<10;k++)cx.P.add(LX,chest(cx,.5),U(-12,12),U(-10,2),2,[255,200,80],{life:12,kind:'spark'})};
reg(125,'Oil Drum','win',T_bomb('oildrum',230,'boom',24,'feet'),{props:1});
reg(130,'Razor Ball','win',(cx,t,c,d)=>p_swing(cx,t,c,d,'razorball',300),{props:1});
reg(133,'Shuriken Storm','special',T_throw('shuriken',120,(cx,t,c,d)=>e_riddled(cx,t,c,d,[255,60,60],14,false),{spin:60,count:4,arch:20}),{stay:1,props:1});
reg(137,'Flesh Mass','win',T_mound('fleshmass',380),{props:1});
reg(139,'Offering','win',T_floor('offeringmound',420,'sink',[200,20,20],1,.55),{props:1});
reg(141,'Shambler','win',T_mound('fleshshambler',380),{props:1});
reg(144,'Infernal Rift','win',T_floor('infernalrift',380,'sink',[255,90,20],1,.55,true),{props:1});
reg(146,'Charnel Pit','win',T_floor('charnelpit',420,'sink',[140,60,170],1,.6),{props:1});
reg(147,'Volcanic Vent','win',T_floor('volcanicvent',400,'pillar',[255,100,20],1,.7),{props:1});
reg(148,'Blood Portal','win',T_floor('bloodportal',360,'vortex',[200,10,20],.32,.5),{props:1});
reg(150,'Abyssal Void','win',T_floor('abyssalvoid',380,'sink',[120,160,255],.32,.5),{props:1});
reg(151,'Plague Bog','win',T_floor('plaguebog',430,'sink',[120,220,60],.7,.6,false,true),{props:1});
reg(152,'Cartoon Bomb','special',T_bomb('roundbomb',130,'boom',26,'feet'),{stay:1,props:1});
reg(153,'Dynamite Bundle','special',T_bomb('dynobundle',110,'boom',26,'chest'),{stay:1,props:1});
reg(154,'Pipe Bomb','special',T_bomb('pipebomb',80,'boom',30,'chest'),{stay:1,props:1});
reg(155,'Molotov','special',T_bomb('molotov',130,'fire',6,'chest'),{stay:1,props:1});
reg(156,'Pull the Pin','special',T_bomb('grenade',90,'boom',24,'feet'),{stay:1,props:1});
reg(157,'C4 Hug','special',T_bomb('c4',90,'boom',30,'chest'),{stay:1,props:1});
reg(159,'Land Mine','win',T_bomb('mine',60,'launch',18,'feet'),{props:1});
reg(162,'Acid Soda','special',T_bomb('acidsoda',130,'acid',4,'chest'),{stay:1,props:1});
reg(165,'Last Call','win',T_drop_fx('neonsign',300,(cx,t,c,d)=>e_shock(cx,t,c,d,[255,60,200],false),14,20),{props:1});
reg(166,'Cinder Block','win',T_drop_fx('nailblock',220,(cx,t,c,d)=>e_crush(cx,t,c,d),14,10,60),{props:1});
reg(169,'Rusty Roller','win',(cx,t,c,d)=>p_slide(cx,t,c,d,'rustedsaw',240,'halves',-1,40,true),{props:1});
reg(171,'Cut-Off Wheel','special',T_throw('cutoffwheel',160,cutoffFx,{spin:70}),{stay:1,props:1});
reg(172,'Floor Blade','win',T_floorsaw('diamondblade',340),{props:1});
/* ---------- family 5: the code-only batch ---------- */
const CANF=(()=>{try{const c=cv(2,2).getContext('2d');c.filter='blur(1px)';return c.filter==='blur(1px)'}catch(e){return false}})();
function blurC(src,r){const c=cv(src.width,src.height),g=g2(c);if(CANF){g.filter=`blur(${r}px)`;g.drawImage(src,0,0);return c}
  const n=8;g.globalAlpha=1/n*1.6;for(let k=0;k<n;k++){const a=k/n*2*PI;g.drawImage(src,cos(a)*r,sin(a)*r)}g.globalAlpha=.4;g.drawImage(src,0,0);return c}
function alphaArr(c){const p=pix(c),d=p.d,o=new Float32Array(p.w*p.h);for(let i=0;i<o.length;i++)o[i]=d[i*4+3]/255;return o}
function sx0(cx){return LX-cx.lax}function sy0(cx){return GY-cx.lay}
function flash(cx,n,col=[255,255,255],a=22){cx.st.fl5=n;cx.st.fl5c=[col,a]}
function doflash(cx){const f=cx.st.fl5||0;if(f>0){cx.st.fl5--;const[col,a]=cx.st.fl5c;cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[...col,a*f]))}}
function piece(im,pts){const c=cv(im.width,im.height),g=g2(c);g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))g.lineTo(p[0],p[1]);g.closePath();g.clip();g.drawImage(im,0,0);const b=bbox(c);return b?[crop(c,...b),b]:[null,null]}
function dilate(m,w,h,it){let a=m;for(let k=0;k<it;k++){const o=new Uint8Array(a);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(a[i])continue;if((x>0&&a[i-1])||(x<w-1&&a[i+1])||(y>0&&a[i-w])||(y<h-1&&a[i+w]))o[i]=1}a=o}return a}
function erode(m,w,h,it){let a=m;for(let k=0;k<it;k++){const o=new Uint8Array(a);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!a[i])continue;if(x===0||!a[i-1]||x===w-1||!a[i+1]||y===0||!a[i-w]||y===h-1||!a[i+w])o[i]=0}a=o}return a}
function edgeOutline(im,wd,col){const p=pix(im),w=p.w,h=p.h,al=new Uint8Array(w*h);for(let i=0;i<al.length;i++)al[i]=p.d[i*4+3]>60?1:0;const D=dilate(al,w,h,wd),E=erode(al,w,h,1),b=blank(w,h),o=b.d.data;
  for(let i=0;i<al.length;i++)if(D[i]&&!E[i]){o[i*4]=col[0];o[i*4+1]=col[1];o[i*4+2]=col[2];o[i*4+3]=255}g2(b.c).putImageData(b.d,0,0);return b.c}
function f_combust(cx,t,c,d){const im=cx.L,w=im.width,h=im.height,st=cx.st;
  if(!st.cr){const m=cv(w,h),g=g2(m),r=Rng(3),b=bbox(im)||[0,0,w,h];g.strokeStyle='#fff';g.lineWidth=4;g.lineJoin='round';
    for(let k=0;k<16;k++){let x=r.uniform(b[0]+20,b[2]-20),y=r.uniform(b[1]+30,b[3]-20);g.beginPath();g.moveTo(x,y);for(let j=0;j<9;j++){x+=r.uniform(-18,18);y+=r.uniform(-22,22);g.lineTo(x,y)}g.stroke()}
    st.cr=alphaArr(blurC(m,1.5));st.gl=alphaArr(blurC(m,7));const n=noise(w,h,2);for(let y=0;y<h;y++)for(let x=0;x<w;x++)n[y*w+x]=n[y*w+x]*.3+abs(y-h*.45)/h;st.dist=n}
  const k=mn(1,t/26),ch=mn(1,t/34),pul=.6+.4*sin(t*.6),cr=st.cr,gl=st.gl,ds=st.dist,cracks=[];let ec=0;
  const img=mapPix(im,(i,x,y,D)=>{const j=y*w+x,rv=ds[j]<k*1.1?1:0,cc=cr[j]*rv,gg=gl[j]*rv;let r=D[i]*(1-ch*.85)+20*ch*.85,g=D[i+1]*(1-ch*.85)+12*ch*.85,b=D[i+2]*(1-ch*.85)+8*ch*.85;
    r=r*(1-cc)+255*cc;g=g*(1-cc)+150*cc;b=b*(1-cc)+40*cc;D[i]=r+gg*200*pul;D[i+1]=g+gg*70*pul;D[i+2]=b;if(cc>.5){ec++;if(cracks.length<4)cracks.push([x,y]);else if(RND()<4/ec)cracks[RI(0,3)]=[x,y]}});
  if(t<40){put(c,img,sx0(cx)+U(-2,2)*k,sy0(cx));if(t%2===0&&t>6)for(const[x,y]of cracks)cx.P.add(sx0(cx)+x,sy0(cx)+y,U(-1,1),U(-3,-1),U(1.5,3),[255,RI(120,220),40],{life:22,g:-.03,kind:'spark'});smoke(cx.P,LX,sy0(cx)+h*.4,1,[50,45,40],50)}
  if(t===40){flash(cx,5,[255,160,60],30);cx.shake=12;cx.L=img;st.dn=null;for(let q=0;q<60;q++)cx.P.add(LX+U(-40,40),sy0(cx)+h*.45,U(-9,9),U(-12,-2),U(2,4),[255,RI(100,220),30],{life:40,kind:'spark'})}
  if(t>=40){flames(c,LX,GY,h*mx(0,1-(t-40)/30),w*.6,t,50,mx(0,1-(t-40)/34));e_dust(cx,t-40+10,c,d,[255,120,30],true);d.ellipse([LX-70,GY-6-mn(14,(t-40)*.5),LX+70,GY+10],[40,25,20,255])}
  doflash(cx)}
function f_glass(cx,t,c,d){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],cp=[(b[0]+b[2])/2,b[1]+(b[3]-b[1])*.38],st=cx.st;
  if(!st.ang){const r=Rng(5);st.ang=[];for(let k=0;k<11;k++)st.ang.push(r.uniform(0,6.283));st.ang.sort((a,b2)=>a-b2);st.rings=[0,40,95,170,400]}const angs=st.ang,rings=st.rings;
  if(t<28){put(c,im,sx0(cx),sy0(cx));const k=mn(1,t/14),ox=sx0(cx)+cp[0],oy=sy0(cx)+cp[1];
    for(const a of angs){const L_=260*k;d.line([ox,oy,ox+cos(a)*L_,oy+sin(a)*L_],[240,250,255,230],2)}
    for(const r of rings.slice(1,4))if(r<260*k){const pts=angs.map(a=>[ox+cos(a)*r*(.9+.2*Rng(fl(a*100)).random()),oy+sin(a)*r]);d.line([...pts,pts[0]],[240,250,255,200],2)}
    if(t===0){bloodburst(cx.P,ox,oy,20,6,6);cx.shake=6}}
  if(t===28){const[ox,oy]=cp;for(let i=0;i<angs.length;i++){const a0=angs[i],a1=angs[(i+1)%angs.length]+(i===angs.length-1?6.283:0);
      for(let j=0;j<rings.length-1;j++){const r0=rings[j],r1=rings[j+1],pts=[[ox+cos(a0)*r0,oy+sin(a0)*r0],[ox+cos(a1)*r0,oy+sin(a1)*r0],[ox+cos(a1)*r1,oy+sin(a1)*r1],[ox+cos(a0)*r1,oy+sin(a0)*r1]];
        const[p,bx]=piece(im,pts);if(!p||amean(p)<15)continue;const gp=g2(p);gp.strokeStyle='rgba(255,255,255,.63)';gp.lineWidth=2;gp.beginPath();gp.moveTo(0,0);gp.lineTo(p.width,0);gp.stroke();
        const am=(a0+a1)/2,sp=6+j*3;cx.P.add(sx0(cx)+bx[0]+p.width/2,sy0(cx)+bx[1]+p.height/2,cos(am)*sp,sin(am)*sp-6,0,null,{img:p,vr:U(-18,18)})}}
    for(let q=0;q<80;q++)cx.P.add(sx0(cx)+ox+U(-40,40),sy0(cx)+oy+U(-40,40),U(-9,9),U(-10,2),U(1.5,3),[235,245,255],{life:40,kind:'spark'});bloodburst(cx.P,sx0(cx)+ox,sy0(cx)+oy,90,10,10);cx.shake=12;flash(cx,3,[230,240,255],30)}
  if(t>28&&t%3===0)for(const q of cx.P.p.slice())if(q.img&&RND()<.15)cx.P.add(q.x+U(-10,10),q.y,0,-1,2,[255,255,255],{life:6,g:0,kind:'spark'});
  pool(d,LX,t,30,70,3,100);doflash(cx)}
function f_puppet(cx,t,c,d){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],w=im.width,h=im.height,mxx=(b[0]+b[2])/2,my=b[1]+(b[3]-b[1])*.5,st=cx.st,y3=b[1]+(b[3]-b[1])*.3;
  if(!st.pcs){const regs=[[[0,0],[w,0],[w,y3],[0,y3]],[[0,y3],[mxx,y3],[mxx,my],[0,my]],[[mxx,y3],[w,y3],[w,my],[mxx,my]],[[0,my],[mxx,my],[mxx,h],[0,h]],[[mxx,my],[w,my],[w,h],[mxx,h]]];
    st.pcs=[];regs.forEach((pts,k)=>{const[p,bx]=piece(im,pts);if(p)st.pcs.push([p,bx[0],bx[1],0,0,k])})}
  const lift=t<26?mn(70,t*4):70,anchors=[[LX-160,-10],[LX-60,-10],[LX+60,-10],[LX+160,-10],[LX,-10]],jit=k=>t<26?sin(t*.9+k)*8:0;
  if(t<26){for(const[p,x0,y0,,,k]of st.pcs)put(c,rot(p,jit(k)*.6),sx0(cx)+x0+jit(k)*.5,sy0(cx)+y0-lift);
    for(const[p,x0,y0,,,k]of st.pcs){const[ax,ay]=anchors[k%5];d.line([ax,ay,sx0(cx)+x0+p.width/2,sy0(cx)+y0-lift+(k===0?8:p.height*.3)],[230,230,230,200],2)}
    if(t%6===0)bloodburst(cx.P,LX,sy0(cx)+my-lift,6,4,4)}
  else{const tt=t-26;if(tt===0){cx.shake=12;bloodburst(cx.P,LX,sy0(cx)+my-lift,150,14,14);for(const pc of st.pcs){pc[3]=U(-4,4);pc[4]=pc[5]<3?-U(14,22):U(-4,0)}}
    for(const[p,x0,y0,vx,vy,k]of st.pcs){const[ax,ay]=anchors[k%5];const x=sx0(cx)+x0+vx*tt;let y=sy0(cx)+y0-lift+vy*tt+(k>=3?.6*tt*tt:-.2*tt*tt);y=mn(y,GY-p.height+10);
      put(c,rot(p,tt*(k%2?5:-5),true),x,y);if(k<3)d.line([ax,ay,x+p.width/2,y+10],[230,230,230,200],2);if(tt<30&&tt%2===0)cx.P.add(x+p.width/2,y+p.height,U(-2,2),2,4)}}
  pool(d,LX,t,26,50,3,100)}
function f_pixel(cx,t,c,d){const im=cx.L,st=cx.st;
  if(t<18){const bs=mx(1,fl(2+t*1.3)),sw=mx(1,fl(im.width/bs)),sh=mx(1,fl(im.height/bs)),sm=cv(sw,sh),g=g2(sm);g.imageSmoothingEnabled=true;g.drawImage(im,0,0,sw,sh);
    const px=cv(sw*bs,sh*bs),g2_=g2(px);g2_.imageSmoothingEnabled=false;g2_.drawImage(sm,0,0,px.width,px.height);const out=mapPix(px,(i,x,y,D)=>{D[i+3]=D[i+3]>100?255:0});
    put(c,out,sx0(cx),sy0(cx));st.px=out;st.bs=bs}
  if(t===18){const px=st.px,bs=st.bs,p=pix(px);for(let gx=0;gx<px.width;gx+=bs)for(let gy=0;gy<px.height;gy+=bs){const i=((gy+(bs>>1))*p.w+gx+(bs>>1))*4;if(gy+(bs>>1)>=p.h||gx+(bs>>1)>=p.w||p.d[i+3]<120)continue;
      const q=crop(px,gx,gy,gx+bs,gy+bs),gq=g2(q);gq.strokeStyle='rgba(0,0,0,.55)';gq.lineWidth=1;gq.strokeRect(.5,.5,bs-1,bs-1);cx.P.add(sx0(cx)+gx+bs/2,sy0(cx)+gy+bs/2,U(-2.5,2.5),U(-5,0),0,null,{img:q,vr:0})}
    cx.shake=6;st.pts=['+100','+500','+1000'].map(v=>[LX+U(-80,80),GY-U(150,300),v])}
  for(const pp of st.pts||[]){pp[1]-=2;text(cx,pp[2],34,pp[1],[255,255,120])}
  if(t>50)text(cx,'GAME OVER',46,170,[255,60,60],255,true)}
function comicify(im){const p=pix(im),d=p.d,w=p.w,h=p.h,src=new Uint8ClampedArray(d);let ms=0,n=0;
  for(let i=0;i<d.length;i+=4){d[i]&=0xE0;d[i+1]&=0xE0;d[i+2]&=0xE0}
  for(let i=0;i<d.length;i+=4){const l=d[i]*.299+d[i+1]*.587+d[i+2]*.114;for(let q=0;q<3;q++)d[i+q]=clamp(l+(d[i+q]-l)*1.5,0,255);ms+=d[i]*.299+d[i+1]*.587+d[i+2]*.114;n++}ms/=n;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;for(let q=0;q<3;q++)d[i+q]=clamp(ms+(d[i+q]-ms)*1.3,0,255);
    let e=0;if(x>0&&y>0&&x<w-1&&y<h-1){let s=[0,0,0];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const j=((y+dy)*w+x+dx)*4,k=dx||dy?-1:8;for(let q=0;q<3;q++)s[q]+=src[j+q]*k}e=clamp(s[0],0,255)*.299+clamp(s[1],0,255)*.587+clamp(s[2],0,255)*.114}
    const lum=(d[i]+d[i+1]+d[i+2])/3,dot=((x%6-3)**2+(y%6-3)**2)<3;if(dot&&lum<110){d[i]*=.55;d[i+1]*=.55;d[i+2]*=.55}if(e>40){d[i]=d[i+1]=d[i+2]=15}}
  return unpix(p)}
function f_kaboom(cx,t,c,d,P={}){const im=cx.L,st=cx.st,word=P.word||'KA-BOOM!',oc=P.outer||[255,220,30],ic=P.inner||[230,40,30];
  if(t<10){if(!st.cm)st.cm=comicify(im);put(c,st.cm,sx0(cx)+U(-3,3),sy0(cx));for(let k=0;k<16;k++){const a=k/16*6.283;d.line([LX+cos(a)*200,GY-220+sin(a)*200,LX+cos(a)*600,GY-220+sin(a)*600],[0,0,0,110],4)}}
  if(t===10){chunks(cx.P,st.cm,sx0(cx),sy0(cx),7,9,22,20);bloodburst(cx.P,LX,GY-220,P.blood||160,20,18);cx.shake=14;const r=Rng(9);st.ink=[];for(let k=0;k<14;k++)st.ink.push([LX+r.uniform(-260,260),GY+r.uniform(-8,10),r.uniform(14,40)])}
  if(t>=10){const tt=t-10,s=mn(1,tt/4)*(tt<30?1:mx(0,1-(tt-30)/10));
    if(s>0){const cxp=LX,cyp=GY-230,pts=[];for(let k=0;k<28;k++){const a=k/28*6.283+.1,r=(k%2===0?260:150)*s*(1+.08*sin(tt+k));pts.push([cxp+cos(a)*r*1.3,cyp+sin(a)*r])}
      d.polygon(pts,[...oc,255]);d.line([...pts,pts[0]],[0,0,0,255],6);d.polygon(pts.map(([x,y])=>[cxp+(x-cxp)*.6,cyp+(y-cyp)*.6]),[...ic,255]);text(cx,word,fl(80*s)+10,cyp-45*s,[255,255,255])}
    for(const[x,y,r]of st.ink)d.ellipse([x-r,y-r*.35,x+r,y+r*.35],P.ink||[10,8,12,255])}}
function f_bullet(cx,t,c,d){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],cy=sy0(cx)+b[1]+(b[3]-b[1])*.35,st=cx.st;
  if(!st.drops){const r=Rng(2);st.drops=[];for(let k=0;k<70;k++)st.drops.push([LX-20+r.uniform(-10,10),cy+r.uniform(-25,25),r.uniform(2,11),r.uniform(-6,3),r.uniform(3,8)])}
  if(t<44){const x=sx0(cx)+t*1.6,rt=-t*.9,r=rot(im,rt,true);put(c,r,x-(r.width-im.width)/2,sy0(cx)-(r.height-im.height)-t*.5);
    for(const dr of st.drops){dr[0]+=dr[2]*.3;dr[1]+=dr[3]*.22;d.ellipse([dr[0]-dr[4],dr[1]-dr[4]*.7,dr[0]+dr[4],dr[1]+dr[4]*.7],[...BLOODC,240]);d.line([dr[0],dr[1],dr[0]-dr[2]*2,dr[1]-dr[3]*2],[120,0,0,120],2)}
    cx.over.push((c2,d2)=>{d2.rectangle([0,0,W,70],[0,0,0,255]);d2.rectangle([0,H-70,W,H],[0,0,0,255]);d2.rectangle([0,0,W,H],[40,70,110,60])});
    if(t%10<6)text(cx,'SLOW MO',30,80,[220,230,255],255,true);st.ex=x}
  if(t===44){for(const dr of st.drops)cx.P.add(dr[0],dr[1],dr[2]*2.5,dr[3]*2.5,dr[4]);chunks(cx.P,im,st.ex,sy0(cx)-22,7,9,18,16,null,null,null,12);bloodburst(cx.P,LX+30,cy,160,18,14);cx.shake=14;flash(cx,4)}
  pool(d,LX+60,t,44,70,3,110);doflash(cx)}
function f_negative(cx,t,c,d){const im=cx.L,st=cx.st;if(!st.neg)st.neg=mapPix(im,(i,x,y,D)=>{D[i]=255-D[i];D[i+1]=255-D[i+1];D[i+2]=255-D[i+2]});
  if(t<34){put(c,fl(t/2)%2===0?st.neg:im,sx0(cx)+U(-5,5),sy0(cx));if(t%3!==2)lightning(d,LX+U(-200,200),-10,LX,sy0(cx)+im.height*.4,[40,0,60],7,t);
    if(fl(t/3)%2===0&&S.fx!==false&&!reduceMotion)cx.sops.push(g=>{g.save();g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,960,540);g.restore()})}
  if(t===34){chunks(cx.P,st.neg,sx0(cx),sy0(cx),8,10,16,16);bloodburst(cx.P,LX,GY-200,140,16,16,[20,220,230]);cx.shake=12;flash(cx,4,[180,120,255],30)}
  pool(d,LX,t,36,70,3,100);doflash(cx)}
function f_sonic(cx,t,c,d){const im=cx.L,w=im.width,h=im.height;
  for(let k=0;k<5;k++){const r=((t*14+k*70)%380)+10,x0=cx.wx+80;d.arc([x0-r*.5,GY-220-r,x0+r*.5,GY-220+r],-70,70,[255,255,255,mx(0,220-fl(r*.55))],6)}
  if(t<30){const A=mn(26,t*1.2),p=pix(im),a=p.d,o=new Uint8ClampedArray(a.length);for(let y=0;y<h;y++){const s=fl(A*sin(y*.06-t*.9));for(let x=0;x<w;x++){const sx=((x-s)%w+w)%w,i=(y*w+x)*4,j=(y*w+sx)*4;o[i]=a[j];o[i+1]=a[j+1];o[i+2]=a[j+2];o[i+3]=a[j+3]}}
    p.id.data.set(o);put(c,unpix(p),sx0(cx),sy0(cx));if(t%5===0)bloodburst(cx.P,LX,sy0(cx)+U(60,300),6,8,4)}
  if(t===30){const n=10,bh=fl(h/n);for(let k=0;k<n;k++){const p=crop(im,0,k*bh,w,(k+1)*bh);if(amean(p)<10)continue;cx.P.add(sx0(cx)+w/2,sy0(cx)+k*bh+bh/2,U(16,30),U(-6,2),0,null,{img:p,vr:U(-15,15),g:.3})}
    for(let k=0;k<140;k++)cx.P.add(LX,sy0(cx)+U(40,h),U(12,30),U(-6,3),U(2,6));cx.shake=14}}
function f_fireworks(cx,t,c,d){const im=cx.L;
  if(t<26){const y=GY-t*18,r=rot(im,t*25,true);put(c,r,LX-r.width/2,y-r.height);for(let k=0;k<4;k++)cx.P.add(LX+U(-10,10),y,U(-1,1),U(1,3),U(2,3),[255,200,80],{life:18,g:.05,kind:'spark'});if(t===0)bloodburst(cx.P,LX,GY-200,40,6,12)}
  for(const[t0,x,y,col]of[[26,LX,120,[255,60,60]],[32,LX-180,170,[80,200,255]],[38,LX+190,150,[255,230,80]],[44,LX+30,230,[200,90,255]]])if(t===t0){
    for(let k=0;k<70;k++){const a=k/70*6.283,sp=U(6,11);cx.P.add(x,y,cos(a)*sp,sin(a)*sp,U(2,3.5),col,{life:40,g:.12,kind:'spark'})}flash(cx,3,col,25);cx.shake=6;
    if(t0===26){chunks(cx.P,im,x-im.width/2,y-im.height/2,5,6,10,8);bloodburst(cx.P,x,y,120,12,10)}}
  doflash(cx)}
function f_quake(cx,t,c,d,M='blood'){const LAVA=M==='lava',ICE=M==='ice',cf=LAVA?[40,8,0,255]:ICE?[8,16,40,255]:[8,4,4,255],m1=LAVA?[255,110,20]:ICE?[120,220,255]:[255,90,20],m2=LAVA?[255,230,120]:ICE?[235,250,255]:[255,220,120];const im=cx.L,op=t<34?mn(1,t/10):mx(0,1-(t-34)/4),r=Rng(4),xs=[],ys=[];for(let k=0;k<21;k++){xs.push(LX-300+k*30);ys.push(r.uniform(-6,6))}
  const wd=xs.map((_,k)=>sin(k/20*PI)*46*op);
  if(op>.02){const top=xs.map((x,k)=>[x,GY-6+ys[k]-wd[k]*1.1]),bot=xs.map((x,k)=>[x,GY-6+ys[k]+wd[k]*.35]);d.polygon([...top,...bot.slice().reverse()],cf);
    const mid=top.map((p,k)=>[p[0],(p[1]+bot[k][1])/2]);d.line(mid,[...m1,200*op],mx(1,fl((LAVA?14:8)*op)));d.line(mid,[...m2,220*op],mx(1,fl((LAVA?6:3)*op)));if(LAVA&&t>6&&t<60)flames(c,LX,GY-4,140*op,520,t,30,op);d.line(top,[150,120,90,255],4);d.line(bot,[60,45,35,255],3);
    for(let k=0;k<21;k+=3){const x=xs[k],y=GY-6+ys[k];if(wd[k]>4)d.line([x,y-wd[k],x+r.uniform(-40,40),y-wd[k]-r.uniform(20,60)],[20,12,10,255],3)}}
  if(t<34)cx.shake=mx(cx.shake,4);
  const im2=ICE?(cx.st.qi||(cx.st.qi=iceOf(im,[150,210,255]))):LAVA?tint(im,[255,100,20],mn(.5,t/40)):im;if(t<12)put(c,ICE&&t>4?im2:im,sx0(cx)+U(-4,4),sy0(cx));else if(t<34){const dy=(t-12)**2*1.2,vis=fl(mx(0,cx.lay-dy))-20;if(vis>1)put(c,crop(im2,0,0,im.width,vis),sx0(cx),sy0(cx)+dy)}
  if(t===38){cx.shake=16;for(let k=0;k<130;k++)cx.P.add(LX+U(-40,40),GY,U(-6,6),U(-22,-8),U(3,7),LAVA?[255,RI(90,200),30]:ICE&&k%2?[220,240,255]:BLOODC,LAVA?{life:50,kind:'spark'}:{});for(let k=0;k<30;k++)cx.P.add(LX+U(-200,200),GY,U(-6,6),U(-10,-3),U(3,6),[90,80,70],{life:40,kind:'dust'})}
  if(t>38)d.line([LX-300,GY+4,LX+300,GY+4],[60,10,10,255],3);pool(d,LX,t,38,50,4,110)}
function f_crystals(cx,t,c,d,P={}){const TC=P.tint||[170,0,20],FC=P.fill||[200,10,40,220],HC=P.hi||[255,180,190,230],SC=P.shard||'rgba(210,20,50,.9)';const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],ox=sx0(cx)+(b[0]+b[2])/2,oy=sy0(cx)+b[1]+(b[3]-b[1])*.45,st=cx.st;
  if(!st.cr){const r=Rng(8);st.cr=[];for(let k=0;k<16;k++)st.cr.push([r.uniform(0,6.28),r.uniform(60,170),r.uniform(10,22),r.uniform(-60,60),r.uniform(0,14)])}
  const k=mn(1,t/28);
  if(t<34){put(c,tint(im,TC,k*.5),sx0(cx)+U(-2,2)*k,sy0(cx));
    for(const[a,L_,wd,dy,t0]of st.cr){const kk=mx(0,mn(1,(t-t0)/14));if(kk<=0)continue;const sx=ox+cos(a)*20,sy=oy+dy,ex=sx+cos(a)*L_*kk,ey=sy+sin(a)*L_*kk*.8,px=-sin(a)*wd,py=cos(a)*wd;
      d.polygon([[sx+px,sy+py],[ex,ey],[sx-px,sy-py]],FC);d.line([sx+px*.3,sy+py*.3,ex,ey],HC,2);if(t===t0+1)bloodburst(cx.P,ex,ey,6,4,4)}}
  if(t===34){chunks(cx.P,tint(im,TC,.5),sx0(cx),sy0(cx),7,9,14,14);
    for(const[a,L_,wd,dy]of st.cr){const sh=cv(L_*.6,wd*2),g=g2(sh);g.fillStyle=SC;g.beginPath();g.moveTo(0,0);g.lineTo(sh.width,sh.height/2);g.lineTo(0,sh.height);g.fill();cx.P.add(ox,oy+dy,cos(a)*12,sin(a)*10-6,0,null,{img:rot(sh,-a/DEG,true),vr:20})}
    bloodburst(cx.P,ox,oy,P.blood!=null?P.blood:140,14,14);if(P.sparks)for(let q=0;q<90;q++)cx.P.add(ox,oy,U(-10,10),U(-11,3),U(1.5,3),[230,245,255],{life:40,kind:'spark'});cx.shake=12;flash(cx,3,P.flashc||[255,60,80],30)}
  pool(d,LX,t,34,60,3,100);doflash(cx)}
function f_bubble(cx,t,c,d){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],R_=(b[3]-b[1])*.62,lift=t<44?mn(80,t*4):80,ccx=LX,ccy=GY-(b[3]-b[1])*.5-lift;
  if(t<44){put(c,tint(im,[90,0,0],mn(.4,t/80)),sx0(cx)+(t>14?U(-2,2):0),sy0(cx)-lift);const lvl=mx(0,mn(1,(t-10)/30));
    if(lvl>0){const top=ccy+R_-2*R_*lvl+4*sin(t*.5);c.fn(g=>{g.beginPath();g.ellipse(ccx,ccy,R_,R_,0,0,2*PI);g.clip();g.fillStyle=rgba([150,0,10,205]);g.fillRect(ccx-R_,top,2*R_,ccy+R_-top)})}
    d.ellipse([ccx-R_,ccy-R_,ccx+R_,ccy+R_],null,[230,240,255,210],4);d.arc([ccx-R_*.8,ccy-R_*.8,ccx+R_*.8,ccy+R_*.8],200,250,[255,255,255,230],6)}
  if(t===44){for(let k=0;k<50;k++){const a=k/50*6.283;cx.P.add(ccx+cos(a)*R_,ccy+sin(a)*R_,cos(a)*6,sin(a)*6,U(3,6))}chunks(cx.P,im,sx0(cx),sy0(cx)-lift,6,8,8,6);bloodburst(cx.P,ccx,ccy,200,10,8);cx.shake=10}
  pool(d,LX,t,46,80,4,130)}
function f_chalk(cx,t,c,d){const st=cx.st;if(!st.ko)st.ko=frames(cx.lose,'ko').map(flipf);const ko=st.ko,lie=ko[ko.length-1];
  if(t<10){const f=ko[mn(ko.length-1,fl(t*ko.length/10))];put(c,f[0],LX-f[1],GY-f[2]);if(t===2)bloodburst(cx.P,LX,GY-120,60,9,9)}
  else{if(!st.out)st.out=edgeOutline(lie[0],2,[240,240,235]);const a=t>26?mx(0,1-(t-26)/14):1;if(a>0)put(c,fade(lie[0],a),LX-lie[1],GY-lie[2]);if(t>30)put(c,fade(st.out,mn(1,(t-30)/8)),LX-lie[1],GY-lie[2])}
  pool(d,LX+30,t,4,50,2,90);
  if(t>44){const k=mn(1,(t-44)/8);cx.sops.push(g=>{g.save();g.translate(-150+(1-k)*-960,540-150);g.rotate(6*DEG);g.fillStyle='#fad21e';g.fillRect(0,0,1300,40);g.fillStyle='#000';g.font=`22px ${COND}`;g.textBaseline='middle';
    for(let x=0;x<1300;x+=225)g.fillText('DO NOT CROSS',x+15,21);g.restore()})}}
function f_taffy(cx,t,c,d){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],body=crop(im,...b),st=cx.st;
  if(t<30){const k=t/30,sy=1+k*1.3,sx=1-k*.45,img=copy(resize(body,mx(4,body.width*sx),body.height*sy)),hh=img.height,cols=img.width,pinch=fl(cols*k*.3);
    if(pinch>0){const g=g2(img);g.clearRect(0,hh*.42,pinch,hh*.16);g.clearRect(cols-pinch,hh*.42,pinch,hh*.16)}put(c,img,LX-img.width/2,GY-img.height);if(t%4===0)bloodburst(cx.P,LX,GY-img.height*.5,4,3,3);st.img=img}
  else if(t===30){const img=st.img,hh=img.height;st.top=crop(img,0,0,img.width,fl(hh/2));st.bot=crop(img,0,fl(hh/2),img.width,hh);st.h=hh;bloodburst(cx.P,LX,GY-hh/2,160,12,16);cx.shake=12;text(cx,'SNAP!',60,GY-hh/2-60,[255,255,255])}
  if(t>=30){const tt=t-30,hh=st.h,top=st.top,ty=GY-hh-tt*26;if(ty+top.height>-50)put(c,resize(top,top.width,mx(4,top.height*mx(.4,1-tt*.04))),LX-top.width/2,ty);
    const bot=st.bot,bh=mx(10,fl(bot.height*mx(.35,1-tt*.08))),bi=resize(bot,bot.width*(1+mn(.4,tt*.03)),bh);put(c,bi,LX-bi.width/2,GY-bh);
    if(tt<30)cx.P.add(LX,GY-bh,U(-3,3),U(-12,-5),U(3,6));if(tt>0&&tt<8)text(cx,'SNAP!',60,GY-hh/2-60,[255,255,255])}
  pool(d,LX,t,30,60,3,100)}
function f_ghost(cx,t,c,d){const st=cx.st;if(!st.soul){st.base=cx.L;st.soul=blurC(mapPix(cx.L,(i,x,y,D)=>{D[i]=230*.85;D[i+1]=230*.95;D[i+2]=255;D[i+3]*=.65}),1.2)}
  const soul=st.soul,im=st.base;
  if(t<46){const g=mn(1,t/30),body=mapPix(im,(i,x,y,D)=>{const l=(D[i]+D[i+1]+D[i+2])/3*.5;D[i]=D[i]*(1-g)+l*g;D[i+1]=D[i+1]*(1-g)+l*g;D[i+2]=D[i+2]*(1-g)+l*g});put(c,body,sx0(cx)+U(-1,1),sy0(cx));st.body=body}
  else{if(t===46){cx.L=st.body;st.dn=null}e_dust(cx,t-46+6,c,d,[120,120,125])}
  if(t>6){const k=t-6,y=sy0(cx)-k*7,x=sx0(cx)+sin(k*.25)*18,s2=resize(soul,soul.width*(1+k*.01),soul.height*(1+k*.015));put(c,fade(s2,mx(0,1-k/70)),x-(s2.width-soul.width)/2,y);
    if(k<40&&k%2===0)cx.P.add(x+soul.width/2+U(-40,40),y+soul.height*.6,0,1,3,[200,230,255],{life:20,g:0,kind:'spark'});if(k>8&&k<30)text(cx,'AAAHHH...',34,y-40,[210,230,255])}}
function f_veins(cx,t,c,d,P={}){const VC=P.vein||[255,30,40],GC=P.glow||[180,0,0];if(P.elec&&t<36&&t%3!==2)lightning(d,cx.wx+60,GY-200,LX,GY-240,P.elec,4,t);const im=cx.L,w=im.width,h=im.height,b=bbox(im)||[0,0,w,h],st=cx.st;
  if(!st.segs){const r=Rng(6),ox=(b[0]+b[2])/2,oy=b[1]+(b[3]-b[1])*.32,segs=[];
    const grow=(x,y,ang,L_,depth)=>{for(let q=0;q<fl(L_);q++){const nx=x+cos(ang)*6,ny=y+sin(ang)*6;segs.push([x,y,nx,ny,Math.hypot(nx-ox,ny-oy)]);x=nx;y=ny;ang+=r.uniform(-.35,.35);if(depth<3&&r.random()<.1)grow(x,y,ang+CHO([-1,1])*r.uniform(.4,.9),L_*.6,depth+1)}};
    for(let k=0;k<7;k++)grow(ox,oy,k/7*6.28+r.uniform(-.2,.2),26,0);st.segs=segs;st.o=[ox,oy]}
  const kk=mn(1,t/30)*260,vm=cv(w,h),g=g2(vm);g.strokeStyle='#fff';g.lineWidth=3;g.lineCap='round';g.beginPath();for(const[x0,y0,x1,y1,dd]of st.segs)if(dd<kk){g.moveTo(x0,y0);g.lineTo(x1,y1)}g.stroke();
  const V=alphaArr(vm),Gl=alphaArr(blurC(vm,5)),pul=.7+.3*sin(t*.8);
  const img=mapPix(im,(i,x,y,D)=>{if(D[i+3]<=60)return;const j=y*w+x,v=V[j],gg=Gl[j];D[i]=D[i]*(1-v)+VC[0]*v+gg*GC[0]*pul;D[i+1]=D[i+1]*(1-v)+VC[1]*v+gg*GC[1]*pul;D[i+2]=D[i+2]*(1-v)+VC[2]*v+gg*GC[2]*pul});
  if(t<36){const s=1+.03*sin(t*.8)*mn(1,t/10),im2=resize(img,w*s,h*s);put(c,im2,sx0(cx)-(im2.width-w)/2,sy0(cx)-(im2.height-h))}
  if(t===36){chunks(cx.P,img,sx0(cx),sy0(cx),8,10,20,18);for(const[x0,y0,x1,y1]of st.segs.filter((_,i)=>i%3===0)){const ang=atan2(y1-st.o[1],x1-st.o[0]);cx.P.add(sx0(cx)+x1,sy0(cx)+y1,cos(ang)*12,sin(ang)*12-4,U(3,6))}
    bloodburst(cx.P,LX,sy0(cx)+st.o[1],120,16,16);if(P.elec)for(let q=0;q<80;q++)cx.P.add(LX,sy0(cx)+st.o[1],U(-12,12),U(-12,4),U(1.5,3),[200,240,255],{life:35,kind:'spark'});cx.shake=14;flash(cx,4,P.flashc||[255,40,40],30)}
  pool(d,LX,t,36,70,4,120);doflash(cx)}
reg(176,'Spontaneous Combustion','special',f_combust,{stay:1});
reg(178,'Glass Shatter','punch',f_glass);
reg(179,'Puppet Strings','win',f_puppet);
reg(180,'Game Over','special',f_pixel,{stay:1});
reg(181,'KA-BOOM!','punch',f_kaboom);
reg(182,'Bullet Time','kick',f_bullet);
reg(183,'Black Lightning','special',f_negative,{stay:1});
reg(185,'Sonic Boom','special',f_sonic,{stay:1});
reg(189,'Fireworks','punch',f_fireworks);
reg(190,'Earthquake','win',f_quake);
reg(191,'Blood Crystals','special',f_crystals,{stay:1});
reg(194,'Blood Bubble','special',f_bubble,{stay:1});
reg(195,'Chalk Outline','punch',f_chalk);
reg(196,'Taffy Pull','special',f_taffy,{stay:1});
reg(198,'Soul Rip','special',f_ghost,{stay:1});
reg(199,'Vein Burst','special',f_veins,{stay:1});
/* ---------- batch 6: fifty more, in the styles that were kept ---------- */
const lumMix=(im,col,k,lw=.5)=>mapPix(im,(i,x,y,D)=>{const l=(D[i]+D[i+1]+D[i+2])/3;D[i]=D[i]*(1-k)+(l*lw+col[0]*(1-lw))*k;D[i+1]=D[i+1]*(1-k)+(l*lw+col[1]*(1-lw))*k;D[i+2]=D[i+2]*(1-k)+(l*lw+col[2]*(1-lw))*k});
let COIN=null;function coin(){if(COIN)return COIN;COIN=cv(12,7);const g=g2(COIN);g.fillStyle='#ffd23c';g.strokeStyle='#a87800';g.lineWidth=1.5;g.beginPath();g.ellipse(6,3.5,5.2,2.8,0,0,2*PI);g.fill();g.stroke();return COIN}
const sq=(n,col)=>solid(n,n,col);
function crackLines(d,cx,t,t0,seed,col=[25,22,20,255],n=10){const im=cx.L,w=im.width,h=im.height,r=Rng(seed);for(let k=0;k<mn(n,t-t0);k++){let px=LX+r.uniform(-w*.25,w*.25),py=GY-h*r.uniform(.1,.9);const pts=[[px,py]];for(let j=0;j<4;j++){px+=r.uniform(-25,25);py+=r.uniform(-25,25);pts.push([px,py])}d.line(pts,col,3)}}
function sparkleBody(cx,col,n=3){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height];for(let k=0;k<n;k++)cx.P.add(sx0(cx)+U(b[0],b[2]),sy0(cx)+U(b[1],b[3]),0,U(-1,0),U(1.5,3),col,{life:14,g:0,kind:'spark'})}
/* 201 Midas Touch: turns to gold, then bursts into gold and coins */
function m_midas(cx,t,c,d){const st=cx.st,G_=[255,200,60];if(!st.base)st.base=cx.L;
  if(t<30){put(c,lumMix(st.base,G_,mn(1,t/16),.45),sx0(cx),sy0(cx));if(t>8)sparkleBody(cx,[255,245,180],4)}
  if(t===30){const gi=lumMix(st.base,G_,1,.45);chunks(cx.P,gi,sx0(cx),sy0(cx),8,10,14,16);for(let k=0;k<70;k++)cx.P.add(LX+U(-30,30),GY-U(80,300),U(-9,9),U(-14,-3),0,null,{img:coin(),vr:U(-30,30)});
    for(let k=0;k<60;k++)cx.P.add(LX,GY-200,U(-9,9),U(-10,2),U(1.5,3),[255,240,150],{life:40,kind:'spark'});cx.shake=12;flash(cx,4,[255,220,120],28)}
  if(t>=30&&t<40)text(cx,'CHA-CHING!',54,GY-cx.lay-40,[255,226,90]);doflash(cx)}
/* 202 Rust Away */
function m_rust(cx,t,c,d){const st=cx.st;if(!st.base)st.base=cx.L;
  if(t<22){put(c,lumMix(st.base,[150,70,30],mn(1,t/16),.4),sx0(cx)+(t>14?U(-1,1):0),sy0(cx));crackLines(d,cx,t,12,5,[60,25,10,255],8)}
  else{if(!st.rl){st.rl=lumMix(st.base,[150,70,30],1,.4);cx.L=st.rl;st.dn=null}e_dust(cx,t-22+6,c,d,[140,62,26]);if(t%2===0)for(let k=0;k<3;k++)cx.P.add(LX+U(-60,60),GY-U(40,300),U(.5,3),U(0,1),U(2,4),[120,55,25],{life:50,g:.15,kind:'dust'})}}
/* 203 Ash Statue */
function m_ash(cx,t,c,d){const st=cx.st;if(!st.base)st.base=cx.L;
  if(t<34){put(c,lumMix(st.base,[115,110,105],mn(1,t/20),.35),sx0(cx),sy0(cx));if(t<24&&t%2===0)smoke(cx.P,LX,GY-U(60,300),1,[90,88,86],40);crackLines(d,cx,t,20,9,[40,38,36,255],12)}
  else{if(!st.al){st.al=lumMix(st.base,[115,110,105],1,.35);cx.L=st.al;st.dn=null}e_dust(cx,t-34+6,c,d,[130,126,122],true);if(t<70)for(let k=0;k<3;k++){const y=GY-U(40,360);d.line([LX-200+U(-40,40),y,LX+260,y-U(0,20)],[200,200,200,40],2)}}}
/* 204 Frostbite: frozen solid, ice grows at the feet, then a bolt of ice lightning shatters them */
function m_frostbite(cx,t,c,d){const st=cx.st,col=[150,210,255];
  if(t>6){const r=Rng(21),k=mn(1,(t-6)/18);for(let j=0;j<9;j++){const x=LX+r.uniform(-90,90),hh=r.uniform(40,120)*k,wd=r.uniform(10,22);if(t<41)d.polygon([[x-wd,GY+6],[x+r.uniform(-12,12),GY-hh],[x+wd,GY+6]],[200,235,255,220])}}
  if(t<32)e_freeze(cx,t,c,d,col);
  else if(t<40){if(!st.ice)st.ice=iceOf(cx.L,col);put(c,st.ice,sx0(cx),sy0(cx));if(t>=36&&t%2===0)lightning(d,LX+U(-60,60),-10,LX,GY-cx.lay*.6,[170,230,255],6,t)}
  else{if(t===40){lightning(d,LX,-10,LX,GY-cx.lay*.5,[200,240,255],8,99);for(let k=0;k<40;k++)cx.P.add(LX+U(-90,90),GY-U(0,100),U(-6,6),U(-10,-2),U(1.5,3),[230,245,255],{life:40,kind:'spark'})}e_freeze(cx,t-8,c,d,col)}}
/* 205 Plasma Beam */
function m_plasma(cx,t,c,d){const sx=cx.wx+70,sy=GY-220,ty=chest(cx,.4);
  if(t<38){const fl_=.7+.3*sin(t*2);for(const[w,a]of[[30,50],[16,120],[6,255]])d.line([sx,sy,LX-20,ty],[80,220,255,a*fl_],w);d.line([sx,sy,LX-20,ty],[255,255,255,230],2);d.ellipse([sx-18,sy-18,sx+18,sy+18],[160,240,255,200]);
    for(let k=0;k<4;k++)cx.P.add(LX-20,ty,U(-6,2),U(-6,6),U(1.5,3),[170,240,255],{life:12,g:0,kind:'spark'});cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[40,140,255,22]))}
  e_dust(cx,t,c,d,[80,220,255],true)}
/* 206 Thunderstorm */
function m_storm(cx,t,c,d){const st=cx.st,im=cx.L;cx.pre=(c2,d2)=>d2.rectangle([0,0,W,H],[0,0,25,t<60?150:mx(0,150-(t-60)*6)]);
  if(!st.sw)st.sw=mapPix(im,(i,x,y,D)=>{D[i]=D[i+1]=D[i+2]=255});if(!st.ch)st.ch=tint(im,[60,30,12],.5);
  const hits=[4,12,20];if(t<28){const hit=hits.some(h=>t>=h&&t<h+3);put(c,hit?st.sw:tint(im,[20,16,14],t/40),sx0(cx)+(hit?U(-6,6):0),sy0(cx));
    for(const h of hits)if(t>=h&&t<h+3){lightning(d,LX+U(-160,160),-10,LX,GY-im.height*.7,[200,220,255],7,t+h);if(t===h){cx.shake=10;cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[220,230,255,90]));bloodburst(cx.P,LX,GY-im.height*.6,12,6,6)}}}
  if(t===28){chunks(cx.P,st.ch,sx0(cx),sy0(cx),8,10,16,18);bloodburst(cx.P,LX,GY-200,90,14,16);for(let q=0;q<90;q++)cx.P.add(LX+U(-40,40),GY-U(60,300),U(-10,10),U(-12,2),U(1.5,3),[255,RI(120,230),60],{life:45,kind:'spark'});cx.shake=14;cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[255,255,255,120]))}
  if(t>=28&&t<60)smoke(cx.P,LX,GY-60,2,[50,50,55],60);if(t>=28)d.ellipse([LX-110,GY-6,LX+110,GY+12],[20,18,16,240])}
/* 207 Porcelain Doll */
function m_porcelain(cx,t,c,d){const st=cx.st;if(!st.base)st.base=cx.L;if(t<=28){const lv=fl(mn(1,t/14)*7);cx.L=memo7(cx,'porc'+lv,()=>lumMix(st.base,[245,240,232],lv/7*.85,.62))}f_glass(cx,t,c,d)}
/* 208 Toxic Bloat */
const m_bloat=(cx,t,c,d)=>{f_insideout(cx,t,c,d,{tint:[110,210,40],blood:[110,220,40],flash:[60,200,20],splat:[90,190,30],chunkTint:[90,180,40]});if(t>26&&t<70&&t%2===0)cx.P.add(LX+U(-90,90),GY-U(10,60),0,-1,U(6,12),[150,210,110],{life:40,g:0,kind:'smoke'})};
/* 209 Overload */
const m_overload=(cx,t,c,d)=>f_veins(cx,t,c,d,{vein:[150,235,255],glow:[40,140,255],elec:[150,220,255],flashc:[150,210,255]});
/* 210 Hellfire to the bone */
function m_hellfire(cx,t,c,d){const[sk,sx,sy]=skel_for(cx);if(t<58)put(c,tint(sk,[60,255,40],.12),sx,sy);e_burn(cx,t,c,d,[80,255,60]);if(t>=58)collapse_bones(cx,t-58,c,d,LX);if(t<70)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[30,120,10,28]))}
/* 211 Up in Smoke */
function m_smoke(cx,t,c,d){const st=cx.st;if(!st.base)st.base=cx.L;const im=st.base;
  if(t<14)put(c,tint(im,[30,30,32],t/30),sx0(cx),sy0(cx));else{if(!st.dk){st.dk=tint(im,[30,30,32],.5);cx.L=st.dk;st.dn=null}e_dust(cx,t-14+6,c,d,[40,38,40],true)}
  if(t<60)for(let k=0;k<4;k++)cx.P.add(LX+U(-60,60),GY-U(20,cx.lay),U(-.6,.6),U(-2.4,-.8),U(10,20),[35,33,36],{life:RI(40,70),g:0,kind:'smoke'})}
/* 212 Ice Crystals */
const m_icecrystal=(cx,t,c,d)=>f_crystals(cx,t,c,d,{tint:[120,190,255],fill:[175,228,255,225],hi:[255,255,255,240],shard:'rgba(190,232,255,.95)',blood:60,sparks:1,flashc:[200,235,255]});
/* 213 Magma Core */
function m_magma(cx,t,c,d){f_combust(cx,t,c,d);if(t>=36&&t<66){const k=mn(1,(t-36)/6);flames(c,LX,GY+20,520*k,140,t,60,t<54?1:(66-t)/12,null,.3);if(t<50)for(let q=0;q<5;q++)cx.P.add(LX+U(-30,30),GY-U(0,40),U(-7,7),U(-18,-8),U(2,4),[255,RI(90,190),20],{life:40,kind:'spark'})}}
/* 214 Ice Statue Punch */
function m_icepunch(cx,t,c,d){const st=cx.st,col=[150,210,255];
  if(t<36)e_freeze(cx,mn(t,31),c,d,col);
  if(t===36){chunks(cx.P,iceOf(cx.L,col),sx0(cx),sy0(cx),10,13,16,12,null,LX-40,GY-cx.lay*.5,14);for(let k=0;k<70;k++)cx.P.add(LX-30,GY-U(60,300),U(4,14),U(-8,2),U(1.5,3),[230,245,255],{life:40,kind:'spark'});bloodburst(cx.P,LX,GY-180,50,10,10);cx.shake=12;st.flash=3}
  if(t>36)flashOver(cx,'flash',[220,240,255],30);
  cx.wanim=tt=>{const n=a=>nFrames(cx.win,a);if(tt>=26&&tt<40){const k=mn(1,(tt-26)/8);return{an:'punch',k:mn(n('punch')-1,fl(mx(0,(tt-30)/6)*n('punch'))),x:WX+(LX-170-WX)*k}}if(tt>=40)return{an:'win',k:fl(tt/7)%n('win'),x:LX-170};return null}}
/* 215 Fatal Error: the game crashes on them */
function m_error(cx,t,c,d){const st=cx.st;
  if(t<30)e_glitch(cx,t,c,d);
  if(t>=30&&t<48){cx.sops.push(g=>{g.save();g.fillStyle='rgba(12,30,140,.82)';g.fillRect(0,0,960,540);g.fillStyle='#e8ecff';g.font='bold 40px Consolas,monospace';g.textAlign='center';g.fillText('FATAL ERROR',480,230);
      g.font='18px Consolas,monospace';g.fillText('Player 2 has stopped responding.',480,275);g.fillText('0x000DEAD  ::  body.exe',480,302);g.fillText(t%8<4?'_':'',480,330);g.restore()})}
  if(t===48){const b=bbox(cx.L)||[0,0,cx.L.width,cx.L.height];chunks(cx.P,cx.L,sx0(cx),sy0(cx),14,22,7,10);for(let k=0;k<80;k++)cx.P.add(LX+U(-60,60),GY-U(20,360),U(-6,6),U(-8,2),0,null,{img:sq(RI(4,10),CHO([[0,255,255],[255,0,255],[255,255,255]])),vr:0});cx.shake=10}
  if(t>=48)pool(d,LX,t,48,50,3,90)}
/* 216 Into the Lens */
function m_lens(cx,t,c,d){const st=cx.st,im=cx.L;if(t<12){e_camera(cx,t,c,d);return}
  if(t===12){cx.shake=14;const r=Rng(17);st.cr=[];for(let k=0;k<18;k++){let ang=r.uniform(0,6.28),x=W/2,y=H/2-40;const pts=[[x,y]];for(let s=0;s<7;s++){ang+=r.uniform(-.35,.35);x+=cos(ang)*r.uniform(30,80);y+=sin(ang)*r.uniform(30,80);pts.push([x,y])}st.cr.push(pts)}}
  const tt=t-12,s=3.6,yy=H/2-40+ipow(tt,1.35)*3,al=mx(0,1-mx(0,tt-34)/16);
  cx.over.push((c2,d2)=>{for(const p of st.cr){d2.line(p,[255,255,255,190],2);d2.line(p,[30,30,40,160],1)}d2.ellipse([W/2-36,H/2-76,W/2+36,H/2-4],null,[255,255,255,220],3);
    d2.line([W/2,H/2-40,W/2,yy],[140,0,8,200*al+40],30);if(al>0)c2.fn(g=>{g.globalAlpha=al*.9;g.translate(W/2,yy);g.rotate(-.2);g.drawImage(im,-im.width*s/2,-im.height*s*.35,im.width*s,im.height*s)})})}
/* 217 Rewind */
function m_rewind(cx,t,c,d){const st=cx.st,im=cx.L;
  const vhs=(word)=>cx.sops.push(g=>{g.save();g.fillStyle='rgba(30,40,60,.25)';g.fillRect(0,0,960,540);g.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<540;y+=4)g.fillRect(0,y,960,2);
    for(let k=0;k<3;k++){const y=(t*37+k*170)%540;g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,y,960,6+k*3)}g.fillStyle='#fff';g.font='bold 28px Consolas,monospace';g.textAlign='left';g.fillText(word,60,110);g.restore()});
  if(t<10){put(c,im,sx0(cx)+U(-3,3),sy0(cx));if(t===2){bloodburst(cx.P,LX,chest(cx),40,8,8);cx.shake=8}}
  else if(t<30){vhs('◀◀ REWIND');const k=(t-10)/20,img=fl(t/2)%2?im:tint(im,[160,200,255],.3);put(c,img,sx0(cx)-k*60+U(-8,8),sy0(cx)-sin(k*PI)*40);if(t%3===0){const y=GY-U(40,380);d.rectangle([LX-160,y,LX+160,y+U(4,12)],[255,255,255,90])}}
  else if(t<40){vhs('▶ PLAY');put(c,im,sx0(cx)-60+U(-2,2),sy0(cx))}
  if(t===40){chunks(cx.P,mapPix(im,(i,x,y,D)=>{if(y%3===0){D[i]*=.6;D[i+1]*=.6;D[i+2]*=.6}}),sx0(cx)-60,sy0(cx),9,11,20,20);bloodburst(cx.P,LX-60,GY-200,180,18,18);cx.shake=14;flash(cx,4)}
  if(t>=40)pool(d,LX-60,t,40,70,3,100);doflash(cx)}
/* 218 SPLAT! */
function m_splat(cx,t,c,d){f_kaboom(cx,t,c,d,{word:'SPLAT!',outer:[255,40,40],inner:[150,0,0],blood:320,ink:[120,0,8,255]});
  if(t>=12){const st=cx.st;if(!st.sp){const r=Rng(31);st.sp=[];for(let k=0;k<14;k++)st.sp.push([r.uniform(80,W-80),r.uniform(80,H-160),r.uniform(18,60)])}const tt=t-12;cx.over.push(c2=>lensSplats(c2,st.sp,null,tt))}}
/* 219 POW! uppercut into the sky, comic pieces rain down */
/* 220 Thermal */
function m_thermal(cx,t,c,d){const st=cx.st,im=cx.L;const heat=k=>mapPix(im,(i,x,y,D)=>{let v=clamp((D[i]+D[i+1]+D[i+2])/3/255*.6+.25+k*.5,0,1);const p=[[20,0,90],[140,0,160],[255,40,20],[255,200,0],[255,255,230]],f=v*4,a=mn(3,fl(f)),u=f-a,A=p[a],B=p[a+1];D[i]=A[0]+(B[0]-A[0])*u;D[i+1]=A[1]+(B[1]-A[1])*u;D[i+2]=A[2]+(B[2]-A[2])*u});
  if(t<46)cx.sops.push(g=>{g.save();g.globalCompositeOperation='multiply';g.fillStyle='rgba(40,40,140,.85)';g.fillRect(0,0,960,540);g.restore()});
  if(t<34)put(c,heat(mn(1,t/30)),sx0(cx)+(t>20?U(-3,3):0),sy0(cx));
  if(t===34){chunks(cx.P,heat(1),sx0(cx),sy0(cx),9,11,22,22);bloodburst(cx.P,LX,GY-200,150,18,18);cx.shake=14;flash(cx,4,[255,200,80],34)}
  if(t>=34&&t<60)flames(c,LX,GY,300*(1-(t-34)/30),240,t,40,mx(0,1-(t-34)/26));doflash(cx)}
/* 221 8-Bit Boom */
function m_8bit(cx,t,c,d){const st=cx.st,im=cx.L;
  if(t<18)f_pixel(cx,t,c,d);
  if(t===18){const px=st.px,bs=st.bs,p=pix(px);for(let gx=0;gx<px.width;gx+=bs)for(let gy=0;gy<px.height;gy+=bs){const cxp=gx+(bs>>1),cyp=gy+(bs>>1);if(cyp>=p.h||cxp>=p.w||p.d[(cyp*p.w+cxp)*4+3]<120)continue;
      const q=crop(px,gx,gy,gx+bs,gy+bs);cx.P.add(sx0(cx)+gx+bs/2,sy0(cx)+gy+bs/2,(gx-px.width/2)/px.width*U(14,26),-U(6,18),0,null,{img:q,vr:0})}
    for(let k=0;k<4;k++){const x=LX+U(-200,200),y=GY-U(180,380),col=CHO([[255,60,60],[60,200,255],[255,230,60],[120,255,90]]);for(let j=0;j<24;j++){const a=j/24*6.283,sp=U(5,9);cx.P.add(x,y,cos(a)*sp,sin(a)*sp,0,null,{img:sq(8,col),g:.15,life:40,kind:'fadeimg'})}}cx.shake=10;st.pt=[[LX,GY-200]]}
  if(t>18&&t<56)text(cx,'+9999',44,GY-260-(t-18)*2,[255,255,120])}
/* 222 Freeze Frame */
function m_freezeframe(cx,t,c,d){if(t<8){put(c,cx.L,sx0(cx)+U(-4,4),sy0(cx));if(t===1){bloodburst(cx.P,LX,chest(cx),30,8,8);cx.shake=6}return}
  if(t<36){cx.sops.push(g=>{g.save();g.globalCompositeOperation='saturation';g.fillStyle='#888';g.fillRect(0,0,960,540);g.globalCompositeOperation='source-over';g.fillStyle='rgba(120,90,40,.18)';g.fillRect(0,0,960,540);g.lineWidth=14;g.strokeStyle='rgba(240,235,220,.9)';g.strokeRect(10,10,940,520);g.restore()});
    if(t<14)text(cx,'*RECORD SCRATCH*',30,150,[240,235,220],255,true)}
  f_glass(cx,t-8,c,d)}
/* 223 Meteor Shower */
function m_meteors(cx,t,c,d){const b=prop('boulder',{h:150}),ms=[[0,-170],[6,190],[12,0]];let hit=false;
  for(const[t0,dx]of ms){const k=(t-t0)/14;if(k<0)continue;const x=LX+dx,lx=x-260+260*mn(1,k),y=k<1?-160+(GY-b.height+20+160)*k*k:GY-b.height+20;
    if(k<1){flames(c,lx,y+b.height*.6,160,90,t,18,1);put(c,rot(b,t*15,true),lx-b.width/2,y)}else{if(t-t0===14){cx.shake=10;for(let q=0;q<40;q++)cx.P.add(x+U(-40,40),GY-10,U(-9,9),U(-12,-2),U(2,4),[255,RI(90,200),30],{life:40,kind:'spark'});smoke(cx.P,x,GY-40,12,[80,70,60],60)}
      if(t-t0<70)flames(c,x,GY,120*mx(0,1-(t-t0-14)/50),100,t,14,1);put(c,b,x-b.width/2,y);if(dx===0)hit=true}}
  if(!hit)put(c,tint(cx.L,[255,120,40],t/60),sx0(cx)+(t>6?U(-3,3):0),sy0(cx));else{const tt=t-26;if(tt===0){chunks(cx.P,tint(cx.L,[40,20,10],.6),sx0(cx),sy0(cx),8,10,16,18);bloodburst(cx.P,LX,GY-180,140,16,18)}}
  d.ellipse([LX-120,GY-4,LX+120,GY+12],[40,20,10,t>26?240:0])}
/* 224 Coffin Drop */
const m_coffin=(cx,t,c,d)=>{p_drop(cx,t,c,d,'coffin',330,'crush',18,null,25);if(t>30&&t<44)text(cx,'R.I.P.',46,GY-300,[230,230,230])};
/* 225 Double Swing */
function m_doubleswing(cx,t,c,d){const A=prop('ball',{h:260}),B=prop('razorball',{h:260}),py=-40,L_=GY-150-py,k=mn(1,t/14),ang=1.25*(1-k);
  const squeeze=t>=14,gap=squeeze?mx(18,A.width/2+18-mn(1,(t-14)/4)*(A.width/2)):0;
  const ax=squeeze?LX-gap-A.width/2:LX-160-sin(ang)*L_,ay=squeeze?GY-150:py+cos(ang)*L_,bx=squeeze?LX+gap+B.width/2:LX+160+sin(ang)*L_,by=ay;
  d.line([LX-160,py,ax,ay-A.height/2+20],[40,36,34,255],8);d.line([LX+160,py,bx,by-B.height/2+20],[40,36,34,255],8);
  if(!squeeze)put(c,cx.L,sx0(cx),sy0(cx));else{e_crush(cx,t-14,c,d,0,true);if(t===14){bloodburst(cx.P,LX,GY-200,120,6,22);cx.shake=14}if(t>14&&t<40&&t%2===0)cx.P.add(LX,GY-U(150,260),U(-2,2),U(-14,-6),U(3,6))}
  put(c,A,ax-A.width/2,ay-A.height/2);put(c,B,bx-B.width/2,by-B.height/2)}
/* 226 Ceiling Spikes */
function m_ceilspikes(cx,t,c,d){const st=cx.st;if(!st.sp)st.sp=flipTB(prop('spikes',{h:300}));const sp=st.sp,land=14,yl=GY+14-sp.height,y=t<land?-sp.height+(yl+sp.height)*(t/land)**2:t<54?yl:yl-ipow(t-54,1.6)*4;
  if(t<land)put(c,cx.L,sx0(cx),sy0(cx));else if(t<56)put(c,tint(cx.L,[120,0,0],mn(.4,(t-land)/30)),sx0(cx)+(t<20?U(-2,2):0),sy0(cx));else{if(!st.bd)st.bd=tint(cx.L,[120,0,0],.4);fall(c,st.bd,cx.lax,cx.L.height,t-56,sx0(cx))}
  if(t===land){bloodburst(cx.P,LX,GY-160,150,12,10);cx.shake=14}if(t>land&&t<56&&t%2===0)cx.P.add(LX+U(-60,60),GY-U(40,220),0,1,U(3,5));
  put(c,sp,LX-sp.width/2,y);gore_pool(d,LX,t,land,60,3,120)}
/* 227 Cauldron Drop */
function m_cauldron(cx,t,c,d){const st=cx.st;if(!st.cv)st.cv=flipTB(prop('acidvat',{h:300}));const v=st.cv,land=16,yl=GY-v.height+14,y=t<land?-v.height+(yl+v.height)*(t/land)**2:t<52?yl:yl-ipow(t-52,1.6)*4;
  if(t<land)put(c,cx.L,sx0(cx),sy0(cx));
  if(t===land){cx.shake=12;for(let k=0;k<90;k++)cx.P.add(LX+CHO([-1,1])*U(v.width*.35,v.width*.5),GY-U(0,30),CHO([-1,1])*U(3,12),U(-10,-2),U(3,7),[120,255,60])}
  if(t>=land&&t<56&&t%2===0)cx.P.add(LX+U(-v.width*.5,v.width*.5),GY-10,U(-1,1),-1.5,U(6,12),[150,220,120],{life:40,g:0,kind:'smoke'});
  if(t>=52)collapse_bones(cx,t-52,c,d,LX);if(t>=land)d.ellipse([LX-v.width*.7,GY-6,LX+v.width*.7,GY+14],[90,200,40,220]);put(c,v,LX-v.width/2,y)}
/* 228 Burning Chandelier */
function m_firechandelier(cx,t,c,d){if(t<18)d.line([LX,-10,LX,mx(0,-300+GY*(t/18)**2)],[40,30,20,255],4);p_drop(cx,t,c,d,'heavy_0',300,'crush');
  if(t<18)flames(c,LX,mx(-200,-300+GY*(t/18)**2+120),90,120,t,14,1);else if(t<86){flames(c,LX,GY,130,200,t,26,t<60?1:(86-t)/26);if(t%2===0)smoke(cx.P,LX,GY-160,2,[60,55,50],80)}}
/* 229 Anvil Stack */
function m_anvils(cx,t,c,d){const a=prop('anvil',{h:230}),ah=a.height*.86,land=14;let first=-1;
  for(let k=0;k<3;k++){const t0=k*9,kk=(t-t0)/land;if(kk<0)continue;const base=GY-ah*(k+1)+6,y=kk<1?-a.height+(base+a.height)*kk*kk:base,bounce=kk>=1?abs(sin(mn(t-t0-land,10)*.6))*mx(0,10-(t-t0-land))*1.2:0;
    if(kk>=1&&t-t0===land){cx.shake=10;smoke(cx.P,LX,GY-ah*k,10,[110,100,90],70);if(k===0){for(let q=0;q<90;q++)cx.P.add(LX+U(-30,30),GY-10,CHO([-1,1])*U(5,18),U(-10,-1),U(2,6))}else text(cx,'CLANG!',40,base-40,[255,255,255])}
    if(k===0&&kk>=1)first=t-t0-land;put(c,a,LX-a.width/2+(k%2?10:-6),y-bounce)}
  if(first<0)put(c,cx.L,sx0(cx),sy0(cx));else{d.ellipse([LX-a.width/2-40-mn(60,first*1.5),GY-4,LX+a.width/2+40+mn(60,first*1.5),GY+12],[...BLOODC,230])}}
/* 230 Double Stomp */
function m_doublestomp(cx,t,c,d){const b=prop('boot',{h:300}),st=cx.st;let y;const land=16,rest=GY-b.height+6;
  if(t<land)y=-b.height+(rest+b.height)*(t/land)**2;else if(t<30)y=rest;else if(t<40)y=rest-sin((t-30)/10*PI/2)*160;else if(t<44)y=rest-160+160*((t-40)/4)**2;else y=rest;
  if(t<land)put(c,cx.L,sx0(cx),sy0(cx));else{const tt=t-land;if(t<40)e_crush(cx,tt,c,d);else{if(!st.flat)st.flat=tint(resize(cx.L,cx.L.width*2.2,14),[120,0,0],.6);put(c,st.flat,LX-st.flat.width/2,GY-12)}}
  if(t===44){cx.shake=16;for(let k=0;k<120;k++)cx.P.add(LX+U(-40,40),GY-8,CHO([-1,1])*U(6,22),U(-12,-1),U(2,7));text(cx,'STOMP!',56,GY-320,[255,255,255])}
  if(t>=land)d.ellipse([LX-120-(t>44?mn(80,(t-44)*3):0),GY-4,LX+120+(t>44?mn(80,(t-44)*3):0),GY+12],[...BLOODC,230]);put(c,b,LX-b.width/2,y)}
/* 231 Lava Fissure, 232 Ice Crevasse */
const m_lava=(cx,t,c,d)=>f_quake(cx,t,c,d,'lava'),m_icecrack=(cx,t,c,d)=>f_quake(cx,t,c,d,'ice');
/* 233 Hellfire Geyser */
function hellRing(cx,t,d,R0=150){const op=t<70?mn(1,t/10):mx(0,(80-t)/10),R_=R0*op,r=Rng(4);d.ellipse([LX-R_-30,GY-30,LX+R_+30,GY+40],[255,60,0,70*op]);
  const pts=[[LX-R_,GY+4]];for(let k=1;k<12;k++)pts.push([LX-R_+2*R_*k/12,GY+4+r.uniform(-14,14)*op]);pts.push([LX+R_,GY+4]);const pts2=pts.slice().reverse().map(([x,y])=>[x,GY+4+(GY+4-y)*.3]);
  if(R_>2){d.polygon([...pts,[LX+R_,GY+18],...pts2],[255,120,20,255]);d.polygon([...pts.map(([x,y])=>[x,y+3]),...pts2.map(([x,y])=>[x,y-3])],[255,220,120,255])}return op}
function m_geyser(cx,t,c,d){const op=hellRing(cx,t,d);if(t<10)put(c,cx.L,sx0(cx)+U(-2,2),sy0(cx));else e_pillar(cx,t-10,c,d,null,600);if(t>4)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[120,20,0,50*op]))}
/* 234 Double Hell Hands */
function m_hands2(cx,t,c,d){const st=cx.st;if(!st.hL){const hp=prop('hands',{h:400});st.hL=rot(hp,-14,true);st.hR=rot(flipLR(hp),14,true)}const op=hellRing(cx,t,d,190);
  const rise=mn(1,mx(0,(t-6)/12)),down=mx(0,(t-30)*9),tt=t-30,dy=tt>0?tt*9:0,vis=mx(0,fl(cx.lay-dy));
  if(vis>0){const img=tint(cx.L,[255,90,20],mn(.5,t/40));put(c,crop(img,0,0,img.width,vis),sx0(cx)+(t>18?U(-4,4):0),sy0(cx)+dy)}
  for(const[h,dx]of[[st.hL,-70],[st.hR,70]]){const hy=GY+40-h.height*rise*.78+down,vh=fl(mx(0,GY+10-hy));if(vh>0)put(c,crop(h,0,0,h.width,mn(h.height,vh)),LX+dx-h.width/2,hy)}
  if(t===20){bloodburst(cx.P,LX,GY-160,60,8,10);cx.shake=8}if(t>4)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[120,20,0,50*op]))}
/* 235 Zombie Horde */
function m_horde(cx,t,c,d){const st=cx.st;if(!st.zb)st.zb=flipLR(prop('zombiehands',{h:300}));const z=st.zb,rise=mn(1,mx(0,(t-3)/10));
  for(const dx of[-120,120]){const zy=GY+20-z.height*.8*rise+(t>46?(t-46)*8:0),vh=fl(mx(0,GY+14-zy));if(vh>0)put(c,crop(z,0,0,z.width,mn(z.height,vh)),LX+dx-z.width/2,zy)}
  n_zombies(cx,t,c,d);if(t>16&&t<50&&t%4===0)text(cx,'NOM',30,GY-U(260,340),[200,255,160])}
/* 236 Grave Rise */
function m_grave(cx,t,c,d){p_rise(cx,t,c,d,'tools_3',300,'sink',1,null,false);if(t>=44){const tb=prop('junk_5',{h:230}),k=mn(1,(t-44)/10),y=GY+10-tb.height*k,vh=fl(mx(0,GY+12-y));
    if(t===44)smoke(cx.P,LX,GY-20,14,[90,80,70],70);if(vh>0)put(c,crop(tb,0,0,tb.width,mn(tb.height,vh)),LX-tb.width/2,y);if(t>54&&t<80)text(cx,'R.I.P.',40,GY-tb.height-50,[230,230,230])}}
/* 237 Spike Gauntlet */
function m_gauntlet(cx,t,c,d){if(t>=28){f_spikes(cx,t-28,c,d);return}const st=cx.st,ph=fl(t/14),tt=t%14,hs=[110,190][ph],sp=prop('traps_4',{h:hs}),up=tt<4?tt/4:tt<9?1:mx(0,1-(tt-9)/5),sy=GY+20-sp.height*up,lift=tt<8?sin(tt/8*PI)*(70+ph*50):0;
  put(c,tint(cx.L,[120,0,0],ph*.15+(tt>2?.1:0)),sx0(cx),sy0(cx)-lift);const vis=fl(mx(0,GY+20-sy));if(vis>0)put(c,crop(sp,0,0,sp.width,mn(sp.height,vis)),LX-sp.width/2,sy);
  if(tt===2){bloodburst(cx.P,LX,GY-40-lift,30+ph*30,8,12);cx.shake=6+ph*3}gore_pool(d,LX,t,4,30,2,80)}
/* 238 Double Floor Saw: cut in three */
function m_twosaws(cx,t,c,d){const st=cx.st,im=cx.L,sw=prop('torture_1',{h:300});
  if(!st.th){const b=bbox(im)||[0,0,im.width,im.height],x1=fl(b[0]+(b[2]-b[0])/3),x2=fl(b[0]+(b[2]-b[0])*2/3);const part=(a,z)=>{const p=copy(im),g=g2(p);g.clearRect(0,0,a,p.height);g.clearRect(z,0,p.width,p.height);return p};
    st.th=[part(0,x1),part(x1,x2),part(x2,im.width)];st.cx=[x1,x2]}
  const k=mn(1,t/6);let sy=GY+30-sw.height*.7*k;if(t>50)sy+=(t-50)*12;const x0=sx0(cx),y0=sy0(cx),h=im.height;
  if(t<10)put(c,im,x0,y0);else{const tt=t-10,ang=mn(90,tt*tt*.25),[L_,M_,R_]=st.th,lr=rot(L_,ang,true),rr=rot(R_,-ang,true);
    put(c,lr,x0-(lr.width-im.width)/2-mn(70,tt*2.4),ang>40?GY-lr.height+mn(30,tt*1.5):y0-(lr.height-h));put(c,rr,x0-(rr.width-im.width)/2+mn(70,tt*2.4),ang>40?GY-rr.height+mn(30,tt*1.5):y0-(rr.height-h));
    const sq2=mx(.25,1-tt/30),m=resize(M_,M_.width,M_.height*sq2);put(c,m,x0,GY-m.height);if(tt<30&&tt%2===0)for(const xx of st.cx)cx.P.add(x0+xx,y0+h*.4,U(-4,4),U(-10,-4),U(3,7))}
  for(const xx of st.cx){const r=rot(sw,t*35),vis=fl(mx(0,GY+10-sy));if(vis>0)put(c,crop(r,0,0,r.width,mn(r.height,vis)),x0+xx-r.width/2,sy);if(t>=6&&t<30)for(let q=0;q<3;q++)cx.P.add(x0+xx,sy+20,U(-10,10),U(-14,-4),U(3,6))}
  gore_pool(d,LX,t,12,70,3,120)}
/* 239 Acid Geyser */
function m_acidgeyser(cx,t,c,d){if(t<56)flames(c,LX,GY+20,560*mn(1,t/8),130,t,60,t<40?1:(56-t)/16,[110,255,60],.3);f_bone_acid(cx,t,c,d);if(t<60)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[40,120,0,30]))}
/* 240 Lightning Rod: lifted into the sky and struck until they burst */
function m_rod(cx,t,c,d){const st=cx.st,im=cx.L;if(!st.sw)st.sw=mapPix(im,(i,x,y,D)=>{D[i]=D[i+1]=D[i+2]=255});cx.pre=(c2,d2)=>d2.rectangle([0,0,W,H],[0,0,30,t<56?130:mx(0,130-(t-56)*6)]);
  const lift=mn(110,t*4),y=sy0(cx)-lift;
  if(t<40){const hit=t>8&&t%5<2;put(c,hit?tint(st.sw,[150,210,255],.4):tint(im,[20,20,30],t/60),sx0(cx)+U(-3,3)*(t>8),y);if(hit){lightning(d,LX+U(-200,200),-10,LX,y+im.height*.4,[170,220,255],6,t);cx.shake=6}
    for(let k=0;k<2;k++)cx.P.add(LX+U(-50,50),y+U(0,im.height),U(-1,1),U(-2,0),U(1.5,2.5),[170,220,255],{life:10,g:0,kind:'spark'})}
  if(t===40){chunks(cx.P,tint(im,[20,16,14],.7),sx0(cx),y,8,10,14,14);bloodburst(cx.P,LX,y+im.height*.4,160,16,14);cx.shake=14;cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[230,240,255,120]))}
  if(t>=40)gore_pool(d,LX,t,50,60,3,90)}
/* 241 Side Press: steel walls close from both sides */
let PLATE=null;function plate(){if(PLATE)return PLATE;const c=cv(70,460),g=g2(c),gr=g.createLinearGradient(0,0,70,0);gr.addColorStop(0,'#4a4e56');gr.addColorStop(.5,'#9aa0aa');gr.addColorStop(1,'#3a3d44');g.fillStyle=gr;g.fillRect(0,0,70,460);
  g.fillStyle='#d8b020';for(let y=0;y<460;y+=40){g.beginPath();g.moveTo(0,y);g.lineTo(70,y+20);g.lineTo(70,y+34);g.lineTo(0,y+14);g.fill()}g.fillStyle='#22242a';for(let y=12;y<460;y+=56){g.beginPath();g.arc(14,y,4,0,2*PI);g.fill();g.beginPath();g.arc(56,y,4,0,2*PI);g.fill()}
  g.strokeStyle='#15161a';g.lineWidth=4;g.strokeRect(2,2,66,456);PLATE=c;return c}
function m_sidepress(cx,t,c,d){const p=plate(),lw=cx.L.width*.42,back=t>60?mn(1,(t-60)/14):0;let hg=t<14?420+(lw-420)*(t/14)**2:mx(8,lw*(1-mn(1,(t-14)/5)));hg+=back*320;
  const xl=LX-hg-p.width,xr=LX+hg;
  if(t<14)put(c,cx.L,sx0(cx)+(t>8?U(-3,3):0),sy0(cx));else{const s=mx(.06,1-(t-14)/5),img=resize(cx.L,mx(4,cx.L.width*s),cx.L.height*(1+(1-s)*.1));put(c,img,LX-img.width/2,GY-img.height);
    if(t===18){cx.shake=16;bloodburst(cx.P,LX,GY-300,180,4,26);text(cx,'SQUISH!',56,GY-460,[255,255,255])}if(t>14&&t<50&&t%2===0)cx.P.add(LX+U(-4,4),GY-cx.L.height*.9,U(-2,2),U(-16,-8),U(3,6))}
  d.rectangle([xl-500,GY-p.height+40,xl,GY-p.height+80],[60,62,70,255]);d.rectangle([xr+p.width,GY-p.height+40,xr+p.width+500,GY-p.height+80],[60,62,70,255]);put(c,p,xl,GY-p.height+6);put(c,flipLR(p),xr,GY-p.height+6);
  gore_pool(d,LX,t,16,40,3,110)}
/* 242 Saw Volley: three blades, three pieces */
function slice3(cx,t,c,d){const st=cx.st,im=cx.L;if(!st.s3){const b=bbox(im)||[0,0,im.width,im.height],h=b[3]-b[1],c1=fl(b[1]+h*.33),c2=fl(b[1]+h*.62);st.s3=[crop(im,0,0,im.width,c1),crop(im,0,c1,im.width,c2),crop(im,0,c2,im.width,im.height)];st.c3=[0,c1,c2];bloodburst(cx.P,LX,sy0(cx)+c1,60,10,12);bloodburst(cx.P,LX,sy0(cx)+c2,60,10,12)}
  const[A,B,C]=st.s3,x0=sx0(cx),y0=sy0(cx);put(c,C,x0,y0+st.c3[2]);
  const mv=(img,oy,vx,ang,dly)=>{const tt=mx(0,t-dly),r=rot(img,ang*mn(1,tt/14),true),x=x0+vx*tt-(r.width-img.width)/2,y=mn(GY-r.height*.5,y0+oy+mx(0,tt-4)**2*.8);put(c,r,x,y)};
  mv(B,st.c3[1],-5,40,2);mv(A,0,7,-70,0);if(t<40&&t%2===0)for(const cy of st.c3.slice(1))cx.P.add(LX,y0+cy,U(-3,3),U(-9,-3),U(3,6));pool(d,LX,t,6,60,3,100)}
const m_sawvolley=T_throw('sawblade',90,slice3,{spin:45,count:3,arch:30,stick:false});
/* 243 Chainsaw Uppercut */
function m_chainup(cx,t,c,d){if(!cx.st.cs)cx.st.cs=rot(prop('chainsaw',{w:320}),90,true);const cs=cx.st.cs,im=cx.L,bb=bbox(im)||[0,0,im.width,im.height],top=GY-cx.lay+bb[1];let y;
  if(t<6){put(c,im,sx0(cx),sy0(cx));y=GY+20-cs.height*(t/6)*.3}
  else if(t<30){const k=(t-6)/24;y=GY+20-cs.height*.3-k*(GY+20-cs.height*.3-(top-cs.height*.6));e_halves(cx,mn(7,fl(k*8)),c,d);for(let q=0;q<10;q++)cx.P.add(LX+U(-6,6),y+20,U(-14,14),U(-12,-2),U(3,6));cx.shake=3}
  else{e_halves(cx,t-30+8,c,d);y=top-cs.height*.6-(t-30)*20}
  put(c,cs,LX-cs.width/2+(t>=6&&t<30?U(-3,3):0),y);gore_pool(d,LX,t,8,40,3,130)}
/* 244 Lava Vat */
const m_lavavat=(cx,t,c,d)=>n_acidvat(cx,t,c,d,true);
/* 245 Cluster Grenades */
function m_cluster(cx,t,c,d){const g=prop('grenade',{h:90}),im=cx.L,spots=[[0,-60],[4,10],[8,80]],src=[cx.wx+70,GY-260];let dead=t>=34;
  if(!dead)put(c,im,sx0(cx)+(t>20?U(-3,3):0),sy0(cx));
  spots.forEach(([t0,dx],k)=>{const tt=t-t0,tg=[LX+dx,GY-g.height/2+4],boomT=26+k*4-t0;if(tt<0)return;
    if(tt<10){const[x,y]=arcp(src,tg,tt/10,130),r=rot(g,-tt*30,true);put(c,r,x-r.width/2,y-r.height/2)}
    else if(tt<boomT){put(c,g,tg[0]-g.width/2,tg[1]-g.height/2);if(fl(tt/3)%2===0)d.ellipse([tg[0]-6,tg[1]-14,tg[0]+6,tg[1]-2],[255,40,30,220])}
    else if(tt===boomT){cx.shake=10;for(let q=0;q<50;q++)cx.P.add(tg[0],tg[1],U(-10,10),U(-14,-2),U(2,4),[255,RI(120,220),40],{life:30,kind:'spark'});smoke(cx.P,tg[0],tg[1]-20,10,[70,65,60],50);if(k<2)bloodburst(cx.P,LX,GY-U(40,120),30,8,10)}
    if(tt>=boomT&&tt<boomT+12)flames(c,tg[0],GY,180*(1-(tt-boomT)/14),120,t,20,1)});
  if(t>=34)big_boom(cx,t-34,c,d)}
/* 246 Freeze Grenade, 247 Shock Mine */
const m_freezenade=T_bomb('grenade',90,'freeze',18,'feet',10,[120,200,255]),m_shockmine=T_bomb('mine',60,'shock',16,'feet');
/* 248 Barrel Roll */
function m_barrel(cx,t,c,d){const b=prop('oildrum',{h:230}),st=cx.st,stop=LX-b.width*.5-40,x0=cx.wx+30,x=t<14?x0+(stop-x0)*(t/14):stop;
  if(t<26){put(c,cx.L,sx0(cx)+(t>14?U(-3,3):0),sy0(cx));if(t<14){c.fn(g=>{g.translate(x,GY-b.height/2+4);g.rotate(-t*.5);g.drawImage(b,-b.width/2,-b.height/2)})}else{put(c,b,x-b.width/2,GY-b.height+4);if(t%4<2)d.ellipse([x-8,GY-b.height-10,x+8,GY-b.height+6],[255,40,30,220]);for(let k=0;k<3;k++)cx.P.add(x+U(-8,8),GY-b.height,U(-3,3),U(-4,0),U(1.5,3),[255,RI(150,240),60],{life:10,g:.1,kind:'spark'})}
    if(t>=14&&t%9<6)text(cx,''+(3-mn(2,fl((t-14)/4))),56,GY-cx.lay-80,[255,230,60])}
  else big_boom(cx,t-26,c,d)}
/* 249 Molotov Barrage */
function m_molotovs(cx,t,c,d){const m=prop('molotov',{h:130}),src=[cx.wx+70,GY-260],tg=[[0,chest(cx,.3),-20],[5,chest(cx,.55),25],[10,GY-30,0]];
  tg.forEach(([t0,ty,dx])=>{const tt=t-t0;if(tt<0)return;if(tt<9){const[x,y]=arcp(src,[LX+dx,ty],tt/9,110),r=rot(m,-tt*35,true);put(c,r,x-r.width/2,y-r.height/2);flames(c,x,y-m.height*.4,40,20,t,4,1)}
    else if(tt===9){cx.shake=8;for(let q=0;q<30;q++)cx.P.add(LX+dx,ty,U(-6,6),U(-9,-1),U(1.5,3),[200,230,255],{life:20,kind:'spark'});for(let q=0;q<30;q++)cx.P.add(LX+dx,ty,U(-7,7),U(-8,0),U(2,4),[255,RI(120,220),30],{life:30,kind:'spark'})}});
  if(t<19){put(c,tint(cx.L,[255,100,20],t/50),sx0(cx),sy0(cx));if(t>=9)flames(c,LX,GY,200*((t-9)/10),200,t,30,1)}else{e_burn(cx,t-19,c,d);if(t<60)flames(c,LX,GY,300,280,t,40,1)}}
/* 250 Sticky C4 */
function m_c4(cx,t,c,d){const b=prop('c4',{h:90}),tg=[LX-10,chest(cx,.42)];
  if(t<10){const[x,y]=arcp([cx.wx+70,GY-260],tg,t/10,60),r=rot(b,-t*30,true);put(c,cx.L,sx0(cx),sy0(cx));put(c,r,x-r.width/2,y-r.height/2)}
  else if(t<40){put(c,cx.L,sx0(cx)+(t>28?U(-3,3):0),sy0(cx));put(c,b,tg[0]-b.width/2,tg[1]-b.height/2);if(fl(t/4)%2===0)d.ellipse([tg[0]-6,tg[1]-6,tg[0]+6,tg[1]+6],[255,40,30,240]);
    if(t>12&&t<34&&t%8<4)text(cx,'beep',28,tg[1]-70,[255,120,120]);if(t>=34)text(cx,'CLICK',40,GY-cx.lay-90,[255,255,255])}
  else big_boom(cx,t-40,c,d);
  cx.wanim=tt=>{const n=a=>nFrames(cx.win,a);if(tt>=12&&tt<40)return{an:'win',k:fl(tt/7)%n('win'),x:WX-40};if(tt>=40)return{an:'win',k:fl(tt/7)%n('win'),x:WX-40};return null}}
const B6=[[201,'Midas Touch','special',m_midas,1,0],[202,'Rust Away','special',m_rust,1,0],[203,'Ash Statue','ultra',m_ash,0,0],[204,'Frostbite','win',m_frostbite,0,0],[205,'Plasma Beam','special',m_plasma,1,0],
 [206,'Thunderstorm','win',m_storm,0,0],[207,'Porcelain Doll','punch',m_porcelain,0,0],[208,'Toxic Bloat','ultra',m_bloat,0,1],[209,'Overload','special',m_overload,1,0],[210,'Hellfire','ultra',m_hellfire,0,1],
 [211,'Up in Smoke','special',m_smoke,1,0],[212,'Ice Crystals','special',m_icecrystal,1,0],[213,'Magma Core','ultra',m_magma,0,0],[214,'Ice Statue Punch','special',m_icepunch,1,0],[215,'Fatal Error','special',m_error,1,0],
 [216,'Into the Lens','kick',m_lens,0,0],[217,'Rewind','special',m_rewind,1,0],[218,'SPLAT!','punch',m_splat,0,0],[220,'Thermal','special',m_thermal,1,0],
 [221,'8-Bit Boom','special',m_8bit,1,0],[222,'Freeze Frame','kick',m_freezeframe,0,0],[223,'Meteor Shower','win',m_meteors,0,1],[224,'Coffin Drop','special',m_coffin,1,1],[225,'Double Swing','win',m_doubleswing,0,1],
 [226,'Ceiling Spikes','win',m_ceilspikes,0,1],[227,'Cauldron Drop','special',m_cauldron,1,1],[228,'Burning Chandelier','special',m_firechandelier,1,1],[229,'Anvil Stack','special',m_anvils,1,1],[230,'Double Stomp','special',m_doublestomp,1,1],
 [231,'Lava Fissure','win',m_lava,0,0],[232,'Ice Crevasse','win',m_icecrack,0,0],[233,'Hellfire Geyser','win',m_geyser,0,0],[234,'Double Hell Hands','special',m_hands2,1,1],[235,'Zombie Horde','win',m_horde,0,1],
 [236,'Grave Rise','special',m_grave,1,1],[237,'Spike Gauntlet','win',m_gauntlet,0,1],[239,'Acid Geyser','special',m_acidgeyser,1,1],[240,'Lightning Rod','win',m_rod,0,0],
 [242,'Saw Volley','special',m_sawvolley,1,1],[243,'Chainsaw Uppercut','special',m_chainup,1,1],[244,'Lava Vat','ultra',m_lavavat,0,1],[245,'Cluster Grenades','special',m_cluster,1,1],
 [246,'Freeze Grenade','special',m_freezenade,1,1],[247,'Shock Mine','win',m_shockmine,0,1],[248,'Barrel Roll','win',m_barrel,0,1],[249,'Molotov Barrage','special',m_molotovs,1,1],[250,'Sticky C4','special',m_c4,1,1]];
for(const[n,nm,mv,fx,stay,props]of B6)reg(n,nm,mv,fx,{stay,props});
/* ---------- batch 6b: hands and hooks drawn in code, so they bend, grab and swing ---------- */
/* a clawed hand on an arm: wrist at (wx,wy), pointing along ang, curl 0 open .. 1 closed fist, side 1/-1 flips the thumb */
function drawHand(g,wx,wy,ang,s,curl,side,P={}){const skin=P.skin||'#8e1a12',dark=P.dark||'#3a0705',vein=P.vein||'rgba(255,140,40,.75)',claw=P.claw||'#e9dcc0',arm=P.arm!=null?P.arm:260,line=P.line||'#120202';
  g.save();g.translate(wx,wy);g.rotate(ang+PI/2);g.lineCap='round';g.lineJoin='round';
  /* forearm reaching back down the way it came */
  const aw0=22*s,aw1=30*s;g.beginPath();g.moveTo(-aw0,6*s);g.quadraticCurveTo(-aw1*1.1,arm*s*.5,-aw1,arm*s);g.lineTo(aw1,arm*s);g.quadraticCurveTo(aw1*1.1,arm*s*.5,aw0,6*s);g.closePath();
  const gr=g.createLinearGradient(-aw1,0,aw1,0);gr.addColorStop(0,dark);gr.addColorStop(.45,skin);gr.addColorStop(1,dark);g.fillStyle=gr;g.fill();g.lineWidth=3*s;g.strokeStyle=line;g.stroke();
  g.strokeStyle=vein;g.lineWidth=2*s;g.beginPath();g.moveTo(-6*s,20*s);g.bezierCurveTo(-14*s,70*s,4*s,110*s,-8*s,arm*s*.8);g.moveTo(8*s,30*s);g.bezierCurveTo(16*s,80*s,2*s,130*s,12*s,arm*s*.9);g.stroke();
  /* palm */
  g.beginPath();g.ellipse(0,-14*s,28*s,26*s,0,0,2*PI);g.fillStyle=skin;g.fill();g.lineWidth=3*s;g.strokeStyle=line;g.stroke();
  /* fingers: three bones each, bending toward the palm as they curl */
  const fingers=[[-21,.95],[-7,1.08],[7,1.04],[20,.88]];
  for(const[fx,len]of fingers){let x=fx*s,y=-34*s,a=-PI/2+fx*.012*side;const segs=[22,17,14].map(v=>v*s*len),bend=[.85,1.15,1.0];const pts=[[x,y]];
    for(let k=0;k<3;k++){a+=-side*curl*bend[k];x+=cos(a)*segs[k];y+=sin(a)*segs[k];pts.push([x,y])}
    for(const[w,col]of[[13*s,line],[9*s,skin]]){g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))g.lineTo(p[0],p[1]);g.stroke()}
    const[x2,y2]=pts[3],ca=a;g.fillStyle=claw;g.strokeStyle=line;g.lineWidth=1.5*s;g.beginPath();g.moveTo(x2+cos(ca+PI/2)*4*s,y2+sin(ca+PI/2)*4*s);g.lineTo(x2+cos(ca)*13*s,y2+sin(ca)*13*s);g.lineTo(x2+cos(ca-PI/2)*4*s,y2+sin(ca-PI/2)*4*s);g.closePath();g.fill();g.stroke()}
  /* thumb */
  {let x=26*s*side,y=-12*s,a=-PI/2+.9*side;const pts=[[x,y]];for(const[L,b]of[[18,.5],[15,.7]]){a-=curl*b*side*1.1;x+=cos(a)*L*s;y+=sin(a)*L*s;pts.push([x,y])}
    for(const[w,col]of[[14*s,line],[10*s,skin]]){g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))g.lineTo(p[0],p[1]);g.stroke()}}
  g.restore()}
const floorClip=g=>{g.beginPath();g.rect(-3000,-3000,8000,3000+GY+8);g.clip()};
/* 251 Hell's Grasp: two clawed arms burst out of a hell crack, close around the waist and drag them under */
function m_grasp(cx,t,c,d){const op=hellRing(cx,t,d,190),im=cx.L,h=im.height,grabY=GY-h*.42,rise=mn(1,mx(0,(t-4)/14)),curl=t<18?.05:mn(1,(t-18)/6),drag=t>24?ipow(t-24,1.5)*1.5:0,dy=mn(h+60,drag),vis=mx(0,fl(cx.lay-dy));
  if(vis>1){const img=tint(im,[255,90,20],mn(.45,t/40));put(c,crop(img,0,0,img.width,vis),sx0(cx)+(t>18&&t<60?U(-4,4):0),sy0(cx)+dy)}
  const hy=GY+140-(GY+140-grabY)*rise+dy;
  c.fn(g=>{floorClip(g);for(const sd of[-1,1]){const sw=sin(t*.25+sd)*.05;drawHand(g,LX+sd*(52-12*curl),hy,-PI/2+sd*(.32-.22*curl)+sw,1.15,curl*.9,sd)}});
  if(t===20){bloodburst(cx.P,LX,grabY,70,8,8);cx.shake=8}if(t>24&&t<56&&t%3===0)bloodburst(cx.P,LX+U(-40,40),GY-8,8,6,9);
  if(t>8&&t<70)flames(c,LX,GY+12,90*op,300,t,24,op);if(t>4)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[120,20,0,50*op]))}
/* chain and meat hook drawn in code */
function drawChain(g,x0,y0,x1,y1,s=1){const L=Math.hypot(x1-x0,y1-y0),n=mx(2,fl(L/(16*s))),a=atan2(y1-y0,x1-x0);g.save();g.lineWidth=4*s;
  for(let k=0;k<n;k++){const f=(k+.5)/n,x=x0+(x1-x0)*f,y=y0+(y1-y0)*f;g.save();g.translate(x,y);g.rotate(a);g.beginPath();if(k%2)g.ellipse(0,0,10*s,3*s,0,0,2*PI);else g.ellipse(0,0,10*s,6.5*s,0,0,2*PI);g.strokeStyle='#1c1a18';g.lineWidth=5.5*s;g.stroke();g.strokeStyle=k%2?'#9a9690':'#7a7670';g.lineWidth=2.6*s;g.stroke();g.restore()}g.restore()}
function drawHook(g,x,y,a,s=1,blood=0){g.save();g.translate(x,y);g.rotate(a);g.lineCap='round';
  const path=()=>{g.beginPath();g.moveTo(0,0);g.lineTo(0,38*s);g.arc(-16*s,38*s,16*s,0,PI*.95,false);g.lineTo(-34*s,26*s)};
  for(const[w,col]of[[11*s,'#121212'],[7*s,'#a8adb4'],[2.5*s,'#e8ecf0']]){path();g.lineWidth=w;g.strokeStyle=col;g.stroke()}
  g.fillStyle='#d8dde2';g.strokeStyle='#121212';g.lineWidth=2*s;g.beginPath();g.moveTo(-30*s,30*s);g.lineTo(-40*s,14*s);g.lineTo(-37*s,32*s);g.closePath();g.fill();g.stroke();
  g.beginPath();g.ellipse(0,-6*s,7*s,9*s,0,0,2*PI);g.lineWidth=4*s;g.strokeStyle='#121212';g.stroke();g.lineWidth=2*s;g.strokeStyle='#9a9690';g.stroke();
  if(blood){g.globalAlpha=mn(1,blood);g.strokeStyle=rgba(BLOODC,230);g.lineWidth=5*s;g.beginPath();g.arc(-16*s,38*s,16*s,PI*.35,PI*.95);g.stroke()}g.restore()}
/* 252 Hook Swing: a hook on a chain swings down, catches them by the chest and carries them up and away */
function m_hookswing(cx,t,c,d){const im=cx.L,st=cx.st,px=LX+60,py=-200,cy=chest(cx,.32),L_=Math.hypot(LX-px,cy-py),aHit=atan2(LX-px,cy-py);
  let ang;if(t<12)ang=-1.0+(aHit+1.0)*(t/12)**1.6;else{const tt=t-12;ang=aHit+.9*sin(tt*.075)*Math.exp(-tt*.025)}
  const hx=px+sin(ang)*L_,hy=py+cos(ang)*L_,a=-ang*.9;
  if(t<12)put(c,im,sx0(cx),sy0(cx));
  else{const tt=t-12;if(tt===0){bloodburst(cx.P,LX,cy,80,10,10);cx.shake=10}const off=[LX-sx0(cx),cy-sy0(cx)];
    c.fn(g=>{g.translate(hx,hy);g.rotate(-ang*.85);g.drawImage(tint(im,[110,0,0],mn(.35,tt/40)),-off[0],-off[1]+10)});
    if(t%2===0)cx.P.add(hx+U(-20,20),hy+U(20,120),U(-1,1),1,U(3,6))}
  c.fn(g=>{drawChain(g,px,py,hx,hy-8,1.3);drawHook(g,hx,hy,a,1.5,t>12?1:0)});gore_pool(d,LX,t,12,30,2,90)}
/* 253 Four Hooks: hooks fly in from the corners, catch each limb, chains pull tight and rip them in four */
function m_fourhooks(cx,t,c,d){const im=cx.L,st=cx.st,b=bbox(im)||[0,0,im.width,im.height],mx_=(b[0]+b[2])/2,my=b[1]+(b[3]-b[1])*.5;
  if(!st.q){const w=im.width,h=im.height;st.q=[[[0,0],[mx_,0],[mx_,my],[0,my]],[[mx_,0],[w,0],[w,my],[mx_,my]],[[0,my],[mx_,my],[mx_,h],[0,h]],[[mx_,my],[w,my],[w,h],[mx_,h]]].map(p=>piece(im,p))}
  const anchors=[[-420,-260],[W+420,-260],[-420,GY+40],[W+420,GY+40]],grips=[[b[0]+20,b[1]+60],[b[2]-20,b[1]+60],[b[0]+24,b[3]-40],[b[2]-24,b[3]-40]].map(([x,y])=>[sx0(cx)+x,sy0(cx)+y]);
  const fly=mn(1,t/10),tight=t<16?0:mn(1,(t-16)/10),rip=t>=30,rt=t-30;
  if(!rip){const sxs=1+tight*.18;c.fn(g=>{g.translate(LX,GY);g.scale(sxs,1-tight*.05);g.translate(-LX,-GY);g.drawImage(tint(im,[120,0,0],tight*.3),sx0(cx)+(t>16?U(-3,3):0),sy0(cx))});if(t===10){bloodburst(cx.P,LX,GY-cx.lay*.5,60,10,10);cx.shake=8}}
  else{if(rt===0){bloodburst(cx.P,LX,sy0(cx)+my,220,16,16);cx.shake=14;for(let k=0;k<12;k++)cx.P.add(LX,sy0(cx)+my,U(-12,12),U(-14,-2),0,null,{img:bonePiece(RI(22,40)),vr:U(-30,30)})}
    st.q.forEach(([p,bx],k)=>{if(!p)return;const[ax,ay]=anchors[k],dx=ax-LX,dy=ay-(GY-cx.lay*.5),n=Math.hypot(dx,dy),pull=ipow(rt,1.5)*3.2,x=sx0(cx)+bx[0]+dx/n*pull,y=sy0(cx)+bx[1]+dy/n*pull+(k>1?0:0);
      put(c,rot(p,(k%2?-1:1)*rt*3,true),x,y)});if(rt<40&&rt%2===0)cx.P.add(LX+U(-20,20),sy0(cx)+my,U(-6,6),U(-6,2),U(3,6))}
  c.fn(g=>{grips.forEach(([gx,gy],k)=>{const[ax,ay]=anchors[k];let tx=ax+(gx-ax)*fly,ty=ay+(gy-ay)*fly;if(rip){const dx=ax-LX,dy=ay-(GY-cx.lay*.5),n=Math.hypot(dx,dy),pull=ipow(rt,1.5)*3.2;tx+=dx/n*pull;ty+=dy/n*pull}
    drawChain(g,ax,ay,tx,ty,1.1);drawHook(g,tx,ty,atan2(ty-ay,tx-ax)-PI/2,1.1,t>10?1:0)})});gore_pool(d,LX,t,30,70,3,110)}
/* 254 Shadow Grip: their own shadow grows a giant hand that closes around them */
function m_shadowgrip(cx,t,c,d){const im=cx.L,h=im.height,rise=mn(1,mx(0,(t-6)/16)),curl=t<22?.0:mn(1,(t-22)/7),sink=t>40?ipow(t-40,1.5)*1.6:0,s=2.1;
  d.ellipse([LX-150,GY-10,LX+150,GY+16],[0,0,0,200*mn(1,t/8)]);
  const vis=mx(0,fl(cx.lay-sink));if(t<34){if(vis>1)put(c,crop(tint(im,[20,0,30],mn(.5,t/40)),0,0,im.width,vis),sx0(cx)+(t>22?U(-3,3):0),sy0(cx)+sink)}
  const wy=GY+80-(h*.55+80)*rise+sink;
  c.fn(g=>{floorClip(g);g.shadowColor='rgba(150,60,255,.8)';g.shadowBlur=18;drawHand(g,LX+18,wy,-PI/2,s,curl,1,{skin:'#0b080e',dark:'#000',vein:'rgba(170,90,255,.6)',claw:'#2a2030',line:'#000',arm:220})});
  if(t===30){bloodburst(cx.P,LX,GY-h*.6,220,14,16);cx.shake=14;text(cx,'CRUNCH',50,GY-h-40,[220,200,255])}if(t>30&&t<56&&t%2===0)bloodburst(cx.P,LX+U(-50,50),wy-h*.2,8,5,4);
  if(t%2===0&&t<70)cx.P.add(LX+U(-120,120),GY,U(-.5,.5),U(-2,-.5),U(8,14),[30,10,40],{life:40,g:0,kind:'smoke'});gore_pool(d,LX,t,32,50,3,100)}
/* 255 Tentacles: three tentacles rise, coil round them, squeeze and drag them down */
function drawTentacle(g,x0,y0,pts,w0,col,t){g.save();g.lineCap='round';g.lineJoin='round';const P=[[x0,y0],...pts];
  for(const[k,col2]of[[1.25,'#120610'],[1,col]]){g.beginPath();g.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length-1;i++){const mx2=(P[i][0]+P[i+1][0])/2,my2=(P[i][1]+P[i+1][1])/2;g.quadraticCurveTo(P[i][0],P[i][1],mx2,my2)}const e=P[P.length-1];g.lineTo(e[0],e[1]);g.strokeStyle=col2;g.lineWidth=w0*k;g.stroke()}
  g.fillStyle='rgba(255,200,210,.85)';for(let i=1;i<P.length;i++){const f=i/P.length,r=w0*.18*(1-f*.6);g.beginPath();g.arc(P[i][0]+sin(i+t*.2)*2,P[i][1],r,0,2*PI);g.fill()}g.restore()}
function m_tentacles(cx,t,c,d){const im=cx.L,h=im.height,rise=mn(1,t/14),coil=t<14?0:mn(1,(t-14)/10),sink=t>34?ipow(t-34,1.5)*1.3:0,vis=mx(0,fl(cx.lay-sink)),sq=1-coil*.12;
  d.ellipse([LX-170,GY-10,LX+170,GY+18],[30,0,40,230*mn(1,t/6)]);
  if(vis>1){const img=resize(crop(tint(im,[90,0,40],coil*.3),0,0,im.width,vis),im.width*sq,vis);put(c,img,LX-img.width/2+(t>14?U(-3,3):0),sy0(cx)+sink)}
  c.fn(g=>{floorClip(g);[[-110,0],[100,1.7],[-20,3.4]].forEach(([dx,ph],k)=>{const base=[LX+dx,GY+30],top=GY-h*(.35+k*.18)*rise+sink,pts=[];const n=8;
    for(let i=1;i<=n;i++){const f=i/n,y=base[1]+(top-base[1])*f,wr=(1-coil)*(dx*(1-f))+coil*cos(f*9+ph+t*.15)*(im.width*.28*(1-f*.2)),x=LX+wr+sin(f*4+t*.2+ph)*10*(1-coil);pts.push([x,y])}
    drawTentacle(g,base[0],base[1],pts,42-k*5,k===1?'#b0447a':'#c25288',t)})});
  if(t===24){bloodburst(cx.P,LX,GY-h*.5,100,12,12);cx.shake=10}if(t>24&&t<60&&t%3===0)bloodburst(cx.P,LX+U(-50,50),GY-U(20,200),8,5,6);gore_pool(d,LX,t,30,70,2,100)}
/* 256 Butcher Line: three hooks drop on chains, hoist them up by the shoulders and back, and they hang there swinging */
function m_butcher(cx,t,c,d){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],h=im.height,drop=mn(1,t/10),hoist=t<16?0:mn(170,ipow(t-16,1.4)*5),sw=t>16?sin((t-16)*.16)*8*Math.exp(-(t-16)*.02):0;
  const grips=[[b[0]+18,b[1]+(b[3]-b[1])*.22],[b[2]-18,b[1]+(b[3]-b[1])*.22],[(b[0]+b[2])/2,b[1]+(b[3]-b[1])*.45]].map(([x,y])=>[sx0(cx)+x,sy0(cx)+y]);
  if(t<10)put(c,im,sx0(cx),sy0(cx));else{if(t===10){for(const[x,y]of grips)bloodburst(cx.P,x,y,30,6,6);cx.shake=10}
    c.fn(g=>{g.translate(LX,grips[0][1]-hoist);g.rotate(sw*DEG);g.translate(-LX,-grips[0][1]);g.drawImage(tint(im,[110,0,0],mn(.35,(t-10)/40)),sx0(cx),sy0(cx))});
    if(t%2===0)cx.P.add(LX+U(-30,30),sy0(cx)+h-hoist,U(-.5,.5),1,U(3,6))}
  c.fn(g=>{grips.forEach(([gx,gy],k)=>{const ty=-200+(gy+200)*drop-(t>=10?hoist:0),tx=gx+(t>=10?sin(sw*DEG)*(gy-grips[0][1]):0);drawChain(g,gx+(k-1)*14,-300,tx,ty-6,1.1);drawHook(g,tx,ty,0,1.1,t>=10?1:0)})});
  gore_pool(d,LX,t,14,40,2,100);if(t>30&&t<44)text(cx,'FRESH MEAT',40,GY-420,[255,230,230])}
for(const[n,nm,mv,fx,stay]of[[251,"Hell's Grasp",'win',m_grasp,0],[252,'Hook Swing','special',m_hookswing,1],[253,'Four Hooks','special',m_fourhooks,1],[254,'Shadow Grip','win',m_shadowgrip,0],[255,'Tentacles','win',m_tentacles,0],[256,'Butcher Line','win',m_butcher,0]])reg(n,nm,mv,fx,{stay});
/* ---------- batch 7: fifty more ---------- */
const FIRE_H={skin:'#2a0a04',dark:'#000',vein:'rgba(255,170,40,.95)',claw:'#ffcc66',line:'#000'},
  SHADOW_H={skin:'#0b080e',dark:'#000',vein:'rgba(170,90,255,.5)',claw:'#2a2030',line:'#000'};
/* two hands come out of a hell crack, grab the waist, then drag or burn them */
function grasp(cx,t,c,d,P={}){const im=cx.L,h=im.height,R0=P.R||190,ring=P.ring||'hell';let op=mn(1,t/10);
  if(ring==='hell')op=hellRing(cx,t,d,R0);
  const end=P.end||'drag',grabY=GY-h*.42,rise=mn(1,mx(0,(t-4)/14)),curl=t<18?.05:mn(1,(t-18)/6),drag=end==='drag'&&t>24?ipow(t-24,1.5)*1.5:0,dy=mn(h+60,drag),ret=end!=='drag'&&t>44?ipow(t-44,1.5)*3:0;
  if(end==='drag'){const vis=mx(0,fl(cx.lay-dy));if(vis>1){const img=tint(im,P.tint||[255,90,20],mn(.45,t/40));put(c,crop(img,0,0,img.width,vis),sx0(cx)+(t>18&&t<60?U(-4,4):0),sy0(cx)+dy)}}
  else if(end==='burn'){if(t<20)put(c,im,sx0(cx),sy0(cx));else e_burn(cx,t-20,c,d,P.fire||null)}
  const hy=GY+140-(GY+140-grabY)*rise+dy+ret;
  c.fn(g=>{floorClip(g);for(const sd of[-1,1]){const sw=sin(t*.25+sd)*.05;drawHand(g,LX+sd*(52-12*curl),hy,-PI/2+sd*(.32-.22*curl)+sw,P.s||1.15,curl*.9,sd,P.hand)}});
  if(P.handFire&&t>4&&t<80)flames(c,LX,hy+30,160,180,t,26,1);
  if(t===20){bloodburst(cx.P,LX,grabY,50,8,8);cx.shake=8}if(end==='drag'&&t>24&&t<56&&t%3===0)bloodburst(cx.P,LX+U(-40,40),GY-8,8,6,9);
  if(ring==='hell'&&t>8&&t<70)flames(c,LX,GY+12,90*op,300,t,24,op);
  const oc=P.over||(ring==='hell'?[120,20,0]:null);if(oc&&t>4)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[...oc,50*op]))}
/* 257 Hand from Above */
function m_handabove(cx,t,c,d){const im=cx.L,h=im.height,b=bbox(im)||[0,0,im.width,h],top=sy0(cx)+b[1];cx.pre=(c2,d2)=>d2.rectangle([0,0,W,H],[30,0,0,t<70?110:mx(0,110-(t-70)*5)]);
  const down=mn(1,t/14),curl=t<14?0:mn(1,(t-14)/6),lift=t<20?0:mn(260,ipow(t-20,1.5)*4),wy=-260+(top-40+260)*down-lift;
  if(t<34){const sq=1-curl*.2,img=resize(tint(im,[110,0,0],curl*.3),im.width*sq,h);put(c,img,LX-img.width/2+(curl?U(-3,3):0),sy0(cx)-lift)}
  if(t===34){const y=sy0(cx)-lift;chunks(cx.P,tint(im,[110,0,0],.3),sx0(cx),y,7,9,16,10);bloodburst(cx.P,LX,y+h*.4,260,16,6);cx.shake=14}
  if(t>34&&t<60)for(let k=0;k<4;k++)cx.P.add(LX+U(-120,120),U(-40,100),U(-1,1),U(2,6),U(3,6));
  const wy2=t>40?wy-ipow(t-40,1.5)*4:wy;c.fn(g=>drawHand(g,LX,wy2,PI/2,2.0,t>40?mx(0,curl-(t-40)/10):curl,1,{arm:500}));gore_pool(d,LX,t,40,60,3,120)}
/* 260 Hook Rain */
function m_hookrain(cx,t,c,d){const st=cx.st,im=cx.L,w=im.width,h=im.height,b=bbox(im)||[0,0,w,h];
  if(!st.pcs){const y3=b[1]+(b[3]-b[1])*.28,my=b[1]+(b[3]-b[1])*.55,mx_=(b[0]+b[2])/2;const regs=[[[0,0],[w,0],[w,y3],[0,y3]],[[0,y3],[mx_,y3],[mx_,my],[0,my]],[[mx_,y3],[w,y3],[w,my],[mx_,my]],[[0,my],[mx_,my],[mx_,h],[0,h]],[[mx_,my],[w,my],[w,h],[mx_,h]]];
    st.pcs=regs.map((p,k)=>{const[pc,bx]=piece(im,p);return pc?{pc,x:bx[0],y:bx[1],k,t0:18+k*3}:null}).filter(Boolean)}
  const drop=mn(1,t/10);if(t<18)put(c,tint(im,[120,0,0],t>10?.2:0),sx0(cx)+(t>10?U(-3,3):0),sy0(cx));
  if(t===10){bloodburst(cx.P,LX,GY-h*.5,80,10,10);cx.shake=8}if(t===18){bloodburst(cx.P,LX,GY-h*.5,160,12,12);cx.shake=12}
  c.fn(g=>{for(const p of st.pcs){const gx=sx0(cx)+p.x+p.pc.width/2,gy=sy0(cx)+p.y+p.pc.height*.4,up=t>p.t0?ipow(t-p.t0,1.6)*3:0,hy=-260+(gy+260)*drop-up,hx=gx+(t>p.t0?sin(t*.3+p.k)*6:0);
      if(t>=18){g.save();g.translate(hx,hy);g.rotate(t>p.t0?sin((t-p.t0)*.2+p.k)*.3:0);g.drawImage(p.pc,-p.pc.width/2,-p.pc.height*.4);g.restore()}
      drawChain(g,hx,-400,hx,hy-6,1);drawHook(g,hx,hy,0,1,t>=10?1:0)}});
  if(t>=18&&t<60&&t%2===0)for(const p of st.pcs)if(t>p.t0)cx.P.add(sx0(cx)+p.x+p.pc.width/2+U(-10,10),sy0(cx)+p.y+p.pc.height*.6-ipow(t-p.t0,1.6)*3,U(-1,1),2,U(3,5));gore_pool(d,LX,t,18,60,3,110)}
/* 261 Hook & Reel */
function m_reel(cx,t,c,d){const im=cx.L,src=[cx.wx+60,GY-230],ch=chest(cx,.35),T1=10,T2=26,dest=WX+150,h=im.height;
  if(t<T1){put(c,im,sx0(cx),sy0(cx));const[x,y]=arcp(src,[LX,ch],t/T1,50);c.fn(g=>{drawChain(g,src[0],src[1],x,y,.8);drawHook(g,x,y,-PI/2,1,0)})}
  else if(t<T2+2){const k=mn(1,(t-T1)/(T2-T1)),bx=-(LX-dest)*k*k,r=rot(tint(im,[110,0,0],.2),-12*k,true);put(c,r,sx0(cx)+bx-(r.width-im.width)/2,sy0(cx)-(r.height-im.height)-sin(k*PI)*30);
    if(t===T1){bloodburst(cx.P,LX,ch,60,8,8);cx.shake=8}const hx=LX+bx,hy=ch-sin(k*PI)*30;c.fn(g=>{drawChain(g,src[0],src[1],hx,hy,.8);drawHook(g,hx,hy,-PI/2,1,1)});if(t%2===0)cx.P.add(hx,hy,U(-2,2),1,U(3,5))}
  if(t===T2+2){chunks(cx.P,tint(im,[110,0,0],.2),dest-cx.lax,sy0(cx),8,10,16,18,null,null,null,16);bloodburst(cx.P,dest,GY-h*.5,200,16,16);cx.shake=14;text(cx,'GET OVER HERE!',40,GY-h-80,[255,230,120])}
  if(t>T1)d.line([dest,GY+4,LX,GY+4],[...BLOODC,200],8);pool(d,dest,t,T2+2,60,3,100);
  cx.wanim=tt=>{const n=a=>nFrames(cx.win,a);if(tt<T1)return{an:'special',k:n('special')-1,x:WX};if(tt<T2-2)return{an:'idle',k:fl(tt/6)%n('idle'),x:WX};if(tt<T2+8)return{an:'punch',k:mn(n('punch')-1,fl((tt-T2+2)*n('punch')/6)),x:WX};return{an:'win',k:fl(tt/7)%n('win'),x:WX}}}
/* 263 Twin Hooks */
function m_twinhooks(cx,t,c,d){const st=cx.st,im=cx.L,b=bbox(im)||[0,0,im.width,im.height];if(!st.l)[st.l,st.r,st.m]=cutLR(im);
  const sh=sy0(cx)+b[1]+(b[3]-b[1])*.22,gl=[sx0(cx)+b[0]+25,sh],gr=[sx0(cx)+b[2]-25,sh],anc=[[LX-420,-200],[LX+420,-200]],fly=mn(1,t/10),rip=t>=24,rt=t-24;
  if(!rip){const lift=t>12?mn(50,(t-12)*5):0;st.lift=lift;put(c,tint(im,[120,0,0],t>10?.25:0),sx0(cx)+(t>10?U(-3,3):0),sy0(cx)-lift)}
  else{const off=ipow(rt,1.5)*3.2;for(const[pc,sg]of[[st.l,-1],[st.r,1]]){const r=rot(pc,sg*mn(70,rt*4),true);put(c,r,sx0(cx)+sg*off-(r.width-im.width)/2,sy0(cx)-st.lift-off*.6-(r.height-im.height)/2)}
    if(rt===0){bloodburst(cx.P,sx0(cx)+st.m,sy0(cx)+im.height*.45,220,14,16);cx.shake=14}if(rt<40&&rt%2===0)cx.P.add(sx0(cx)+st.m,sy0(cx)+im.height*.45-st.lift,U(-4,4),U(-6,2),U(3,6))}
  c.fn(g=>{[gl,gr].forEach(([gx,gy],k)=>{const[ax,ay]=anc[k];let tx=ax+(gx-ax)*fly,ty=ay+(gy-ay)*fly-(t>12?(st.lift||0):0);if(rip){const off=ipow(rt,1.5)*3.2;tx+=(k?1:-1)*off;ty-=off*.6}drawChain(g,ax,ay,tx,ty-6,1.1);drawHook(g,tx,ty,atan2(ty-ay,tx-ax)-PI/2,1.1,t>10?1:0)})});
  if(t===10){bloodburst(cx.P,gl[0],gl[1],30,6,6);bloodburst(cx.P,gr[0],gr[1],30,6,6);cx.shake=8}gore_pool(d,LX,t,24,60,3,110)}
/* 266 Shadow Swarm */
function m_swarm(cx,t,c,d){const im=cx.L,h=im.height,R=Rng(41),hands=[];for(let k=0;k<9;k++)hands.push([R.uniform(-110,110),R.uniform(.05,.55),R.uniform(-.5,.5),R.randint(0,8)]);
  d.ellipse([LX-170,GY-12,LX+170,GY+18],[0,0,0,230*mn(1,t/8)]);
  const drag=t>26?ipow(t-26,1.5)*1.3:0,dy=mn(h+60,drag),vis=mx(0,fl(cx.lay-dy));if(vis>1)put(c,crop(tint(im,[20,0,30],mn(.5,t/40)),0,0,im.width,vis),sx0(cx)+(t>14&&t<60?U(-4,4):0),sy0(cx)+dy);
  c.fn(g=>{floorClip(g);g.shadowColor='rgba(150,60,255,.7)';g.shadowBlur=10;for(const[dx,gy,a,dl]of hands){const rise=mn(1,mx(0,(t-dl)/10)),curl=t<16+dl?0:mn(1,(t-16-dl)/6),hy=GY+90-(90+h*gy)*rise+dy;
    drawHand(g,LX+dx*(1-curl*.3),hy,-PI/2+a*(1-curl*.5)+sin(t*.3+dl)*.08,.6,curl,dx<0?1:-1,{...SHADOW_H,arm:160})}});
  if(t%2===0&&t<70)cx.P.add(LX+U(-140,140),GY,U(-.5,.5),U(-2,-.5),U(8,14),[30,10,40],{life:40,g:0,kind:'smoke'});if(t>20&&t<56&&t%4===0)bloodburst(cx.P,LX+U(-40,40),GY-8,8,6,8)}
/* 267 Marble Statue: turns to marble, topples over and shatters on the floor */
function m_marble(cx,t,c,d){const st=cx.st;if(!st.base)st.base=cx.L;const im=st.base,img=lumMix(im,[236,232,224],mn(1,t/14),.35);
  if(t<22){put(c,img,sx0(cx),sy0(cx));if(t>14)crackLines(d,cx,t,14,13,[120,115,110,255],8)}
  else if(t<36){const k=(t-22)/14,a=PI/2*k*k;c.fn(g=>{g.translate(LX+cx.lax*.0,GY);g.rotate(a);g.drawImage(img,-cx.lax,-cx.lay)})}
  if(t===36){const ly=rot(img,-90,true);chunks(cx.P,ly,LX,GY-ly.height,10,6,6,10,null,null,null,0,15);for(let k=0;k<50;k++)cx.P.add(LX+U(0,ly.width),GY-U(0,30),U(-3,3),U(-4,-1),U(4,9),[220,216,210],{life:40,kind:'dust',g:.05});cx.shake=12;text(cx,'CRASH!',50,GY-200,[255,255,255])}}
/* 268 Coal */
function m_coal(cx,t,c,d){const st=cx.st;if(!st.base)st.base=cx.L;const im=st.base;
  if(t<34){put(c,lumMix(im,[22,20,20],mn(1,t/16),.15),sx0(cx),sy0(cx));if(t>12){crackLines(d,cx,t,12,7,[255,120,20,230],12);if(t%2===0)sparkleBody(cx,[255,140,40],3)}}
  else{if(!st.cl){st.cl=lumMix(im,[22,20,20],1,.15);cx.L=st.cl;st.dn=null}e_dust(cx,t-34+6,c,d,[255,110,30],true);d.ellipse([LX-70,GY-6,LX+70,GY+10],[20,18,16,255])}
  if(t>8&&t<60&&t%3===0)smoke(cx.P,LX,GY-U(60,300),1,[50,48,46],40)}
const m_diamond=(cx,t,c,d)=>{f_crystals(cx,t,c,d,{tint:[220,240,255],fill:[235,250,255,230],hi:[255,255,255,255],shard:'rgba(235,250,255,.95)',blood:40,sparks:1,flashc:[255,255,255]});if(t<34)sparkleBody(cx,[255,255,255],3)};
const m_poisonveins=(cx,t,c,d)=>f_veins(cx,t,c,d,{vein:[130,255,60],glow:[40,170,0],flashc:[120,255,60]});
const m_boil=(cx,t,c,d)=>{f_insideout(cx,t,c,d,{tint:[220,30,20]});if(t<26){for(let k=0;k<2;k++)cx.P.add(LX+U(-60,60),GY-U(80,cx.lay),U(-.5,.5),U(-2,-1),U(8,14),[220,210,210],{life:35,g:0,kind:'smoke'});
  const r=Rng(t);for(let k=0;k<5;k++){const x=LX+r.uniform(-60,60),y=GY-cx.lay*r.uniform(.2,.9),rr=r.uniform(4,12)*(1+t/26);d.ellipse([x-rr,y-rr,x+rr,y+rr],[200,20,20,220],[255,120,120,220],2)}}};
const m_goldcrys=(cx,t,c,d)=>f_crystals(cx,t,c,d,{tint:[255,190,40],fill:[255,205,60,230],hi:[255,250,200,240],shard:'rgba(255,210,70,.95)',blood:100,sparks:1,flashc:[255,220,100]});
/* 274 Pause Menu */
function m_pause(cx,t,c,d){const im=cx.L;
  if(t<26){put(c,im,sx0(cx),sy0(cx));if(t>=4){const sel=t<12?0:t<18?1:2,on=t>=22&&t%4<2;cx.sops.push(g=>{g.save();g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,960,540);g.font=`64px ${GOTH}`;g.textAlign='center';g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=6;g.strokeText('PAUSED',480,170);g.fillText('PAUSED',480,170);
    ['RESUME','OPTIONS','DELETE OPPONENT'].forEach((o,i)=>{const y=250+i*50,s=i===sel;if(s){g.fillStyle=i===2&&on?'#fff':'#b3121f';g.fillRect(290,y-22,380,44)}g.font=`30px ${GOTH}`;g.fillStyle=s?(i===2&&on?'#b3121f':'#fff'):'#bbb';g.fillText(o,480,y+10)});g.restore()})}}
  else e_glitch(cx,t,c,d);
  if(t===44)for(let k=0;k<80;k++)cx.P.add(LX+U(-60,60),GY-cx.lay*.5+U(-10,10),U(-8,8),U(-8,3),0,null,{img:sq(RI(4,10),CHO([[0,255,255],[255,0,255],[255,255,255]])),vr:0});
  if(t>50&&t<80)text(cx,'OPPONENT DELETED',40,GY-cx.lay*.5-30,[255,255,255])}
/* 275 Censored */
function m_censor(cx,t,c,d){const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],x0=sx0(cx)+b[0]-30,x1=sx0(cx)+b[2]+30,y0=sy0(cx)+b[1]-20;
  if(t<10){put(c,im,sx0(cx)+U(-3,3),sy0(cx));return}
  if(t===10){chunks(cx.P,im,sx0(cx),sy0(cx),8,10,8,10);bloodburst(cx.P,LX,GY-cx.lay*.5,220,10,12);cx.shake=12}
  if(t<80){const r=Rng(fl(t/3)+300),cs=28,cells=[];for(let y=y0;y<GY+10;y+=cs)for(let x=x0;x<x1;x+=cs){const v=r.random();cells.push([x,y,v<.4?[150+r.random()*60|0,0,10]:v<.7?[60,20,20]:[r.random()*120+60|0,r.random()*60+40|0,r.random()*80+60|0]])}
    c.fn(g=>{for(const[x,y,col]of cells){g.fillStyle=rgba(col);g.fillRect(x,y,cs+.5,cs+.5)}});const by=(y0+GY)/2;d.rectangle([x0-40,by-34,x1+40,by+34],[0,0,0,255]);text(cx,'CENSORED',52,by-26,[255,255,255])}
  pool(d,LX,t,10,70,3,110)}
/* 276 Instant Replay */
function m_replay(cx,t,c,d){const im=cx.L;
  if(t<14)put(c,im,sx0(cx)+(t>6?U(-3,3):0),sy0(cx));if(t===14){chunks(cx.P,im,sx0(cx),sy0(cx),8,10,16,18);bloodburst(cx.P,LX,GY-200,140,14,16);cx.shake=12}
  if(t>=30&&t<38)put(c,tint(im,[140,140,160],.2),sx0(cx),sy0(cx));if(t===38){chunks(cx.P,im,sx0(cx),sy0(cx),10,12,22,22);bloodburst(cx.P,LX,GY-200,260,20,22);cx.shake=14}
  if(t>=28&&t<70)cx.sops.push(g=>{g.save();g.globalCompositeOperation='saturation';g.fillStyle='#888';g.fillRect(0,0,960,540);g.globalCompositeOperation='source-over';g.fillStyle='rgba(0,0,0,.15)';for(let y=0;y<540;y+=4)g.fillRect(0,y,960,2);
    g.font=`34px ${GOTH}`;g.fillStyle='#fff';g.textAlign='left';g.fillText('INSTANT REPLAY',60,470);if(t%10<6){g.fillStyle='#e01010';g.beginPath();g.arc(40,458,12,0,2*PI);g.fill()}g.restore()});
  pool(d,LX,t,14,60,3,110)}
/* 280 Old Film */
function m_film(cx,t,c,d){e_burn(cx,t,c,d);const r=Rng(t+77);if(t<84)cx.sops.push(g=>{g.save();g.globalCompositeOperation='saturation';g.fillStyle='#888';g.fillRect(0,0,960,540);g.globalCompositeOperation='multiply';g.fillStyle='rgb(230,200,150)';g.fillRect(0,0,960,540);g.globalCompositeOperation='source-over';
  g.fillStyle=`rgba(0,0,0,${.05+r.random()*.12})`;g.fillRect(0,0,960,540);g.strokeStyle='rgba(30,20,10,.5)';g.lineWidth=1.5;for(let k=0;k<3;k++){const x=r.random()*960;g.beginPath();g.moveTo(x,0);g.lineTo(x+r.uniform(-10,10),540);g.stroke()}
  for(let k=0;k<6;k++){g.fillStyle='rgba(20,15,10,.5)';g.beginPath();g.arc(r.random()*960,r.random()*540,r.uniform(1,4),0,2*PI);g.fill()}
  if(t>60){const k=mn(1,(t-60)/16),R_=20+k*420;g.globalAlpha=t<74?1:mx(0,(84-t)/10);const gr=g.createRadialGradient(600,280,R_*.55,600,280,R_);gr.addColorStop(0,'rgba(10,6,2,1)');gr.addColorStop(.8,'rgba(255,150,40,1)');gr.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=gr;g.beginPath();g.arc(600,280,R_,0,2*PI);g.fill()}g.restore()})}
/* 281 Church Bell */
function m_bell(cx,t,c,d){const b=prop('bell',{h:360}),land=16,st=cx.st,rest=GY-b.height+18;let y=t<land?-b.height+(rest+b.height)*(t/land)**2:t<52?rest:rest-ipow(t-52,1.5)*4;
  if(t<land)put(c,cx.L,sx0(cx),sy0(cx));if(t===land){cx.shake=16;smoke(cx.P,LX,GY-20,14,[110,100,90],b.width*.5)}
  if(t>=52){if(!st.flat)st.flat=tint(resize(cx.L,cx.L.width*2,16),[120,0,0],.55);put(c,st.flat,LX-st.flat.width/2,GY-14)}
  if(t>=land){d.ellipse([LX-b.width*.5-mn(60,(t-land)*2),GY-4,LX+b.width*.5+mn(60,(t-land)*2),GY+12],[...BLOODC,230]);if(t<52){y+=sin((t-land)*1.5)*mx(0,6-(t-land)*.3);if(t-land<14)text(cx,'DONG!',60,rest-60,[255,230,120]);if(t%2===0)cx.P.add(LX+CHO([-1,1])*U(b.width*.35,b.width*.48),GY-6,CHO([-1,1])*U(1,4),U(-3,-1),U(3,6))}}
  if(t>=land&&t<34){const k=t-land,r=40+k*18;d.ellipse([LX-r,rest+b.height*.4-r*.4,LX+r,rest+b.height*.4+r*.4],null,[255,230,150,mx(0,200-k*12)],3)}
  put(c,b,LX-b.width/2,y)}
const m_belltoll=(cx,t,c,d)=>{p_swing(cx,t,c,d,'bell',240);if(t>=14&&t<26)text(cx,'DONG!',56,GY-380,[255,230,120])};
/* 283 Pendulum, 284 Twin Pendulums */
function pend(c,px,tipY,amp,t,img){const py=tipY-img.height,ang=amp*cos(t*PI/24);c.fn(g=>{g.lineWidth=5;g.strokeStyle='#1c1a18';g.beginPath();g.moveTo(px,-400);g.lineTo(px,py);g.stroke();g.translate(px,py);g.rotate(ang);g.drawImage(img,-img.width/2,0)})}
function m_pendulum(cx,t,c,d){const pi=prop('pendulum',{h:520});if(t<12)put(c,cx.L,sx0(cx),sy0(cx));else e_split(cx,t-12,c,d,.02);pend(c,LX,GY-cx.lay*.5+30,1.0,t,pi);gore_pool(d,LX,t,12,50,3,100)}
function m_twinpend(cx,t,c,d){const pi=prop('pendulum',{h:520}),b=bbox(cx.L)||[0,0,cx.L.width,cx.L.height],H_=b[3]-b[1],y1=sy0(cx)+b[1]+H_*.33,y2=sy0(cx)+b[1]+H_*.62;
  if(t<12)put(c,cx.L,sx0(cx),sy0(cx));else slice3(cx,t-12,c,d);pend(c,LX-30,y1+20,1.0,t,pi);pend(c,LX+30,y2+20,-1.0,t,pi)}
/* 285 Spiked Log */
function m_spikelog(cx,t,c,d){const lg=prop('spikelog',{w:400}),px=LX+lg.width*.35+20,py=-80,cy=GY-cx.lay*.5,L_=cy-py,ang=t<14?-1.2+1.2*(t/14)**1.3:.3*sin((t-14)*.14)*Math.exp(-(t-14)*.03),lx=px-sin(ang)*L_,ly=py+cos(ang)*L_;
  if(t>=14&&!cx.st.hit){cx.st.hit=true;e_explode(cx,0,c,d,null,8,10,14,-14);cx.shake=14;text(cx,'THWACK!',48,GY-cx.lay-40,[255,255,255])}
  if(!cx.st.hit)put(c,cx.L,sx0(cx),sy0(cx));else e_explode(cx,t-14,c,d);
  const top=ly-lg.height*.5;d.line([px-110,py,lx-lg.width*.27,top+8],[50,30,20,255],6);d.line([px+110,py,lx+lg.width*.27,top+8],[50,30,20,255],6);put(c,lg,lx-lg.width/2,top)}
/* 286 Heavy Rain */
function stackDrop(items,gap=9){return(cx,t,c,d)=>{const first=t-14;if(first<0)put(c,cx.L,sx0(cx),sy0(cx));else d.ellipse([LX-140-mn(60,first*1.5),GY-4,LX+140+mn(60,first*1.5),GY+12],[...BLOODC,230]);
  let top=GY;items.forEach(([nm,h],k)=>{const a=prop(nm,{h}),rest=top-a.height+6;top=rest+a.height*.06;const t0=k*gap,kk=(t-t0)/14;if(kk<0)return;
    const y=kk<1?-a.height+(rest+a.height)*kk*kk:rest,bounce=kk>=1?abs(sin(mn(t-t0-14,10)*.6))*mx(0,10-(t-t0-14))*1.2:0;
    if(kk>=1&&t-t0===14){cx.shake=10;smoke(cx.P,LX,rest+a.height,10,[110,100,90],70);if(k===0)for(let q=0;q<90;q++)cx.P.add(LX+U(-30,30),GY-10,CHO([-1,1])*U(5,18),U(-10,-1),U(2,6));else text(cx,'CLANG!',40,rest-30,[255,255,255])}
    put(c,a,LX-a.width/2+(k%2?10:-6),y-bounce)})}}
const m_heavyrain=stackDrop([['heavy_2',300],['anvil',200],['junk_0',260]]);
/* 287 Boulder Avalanche */
function m_avalanche(cx,t,c,d){const b=prop('boulder',{h:220}),stop=LX-b.width/2+10,st=cx.st;if(st.ht==null&&W+60-t*34<=stop+60)st.ht=t;
  if(st.ht!=null)e_crush(cx,t-st.ht,c,d);else put(c,cx.L,sx0(cx)+(t>8?U(-2,2):0),sy0(cx));
  [[0,1],[10,.8],[18,.9],[26,.7]].forEach(([t0,s],k)=>{const tt=t-t0;if(tt<0)return;const bi=k?resize(b,b.width*s,b.height*s):b;let x=W+60-tt*34,y=GY-bi.height+12;
    if(k===0)x=mx(stop,x);else{const hop=stop+b.width*.6;if(x<hop+40){const k2=mn(1,(hop+40-x)/800);y-=sin(k2*PI)*b.height*1.4}}
    const r=rot(bi,(W+60-x)*.25);put(c,r,x,y+(k||st.ht==null?abs(sin(tt*.6))*6:0));if(tt%2===0)smoke(cx.P,x+r.width,GY-10,1,[120,110,100],20)})}
/* 288 Frozen Chandelier */
function m_frozench(cx,t,c,d){const st=cx.st;if(!st.ch)st.ch=lumMix(prop('heavy_0',{h:300}),[170,220,255],.8,.4);const ch=st.ch,land=18;
  if(t<land){const k=t/land,y=-ch.height+GY*k*k;d.line([LX,-10,LX,mx(0,y+10)],[40,30,20,255],4);put(c,t>8?lumMix(cx.L,[150,210,255],(t-8)/20,.5):cx.L,sx0(cx),sy0(cx));put(c,ch,LX-ch.width/2,y);if(t%2===0)cx.P.add(LX+U(-60,60),y+ch.height*.6,0,1,U(1.5,2.5),[230,245,255],{life:20,kind:'spark'})}
  if(t===land){cx.shake=14;chunks(cx.P,ch,LX-ch.width/2,GY-ch.height,6,6,10,10,null,null,null,0,20);chunks(cx.P,iceOf(cx.L,[150,210,255]),sx0(cx),sy0(cx),9,12,12,14);for(let k=0;k<90;k++)cx.P.add(LX+U(-80,80),GY-U(20,300),U(-8,8),U(-10,1),U(1.5,3),[230,245,255],{life:40,kind:'spark'});bloodburst(cx.P,LX,GY-150,60,10,10)}
  if(t>=land)d.ellipse([LX-140,GY-4,LX+140,GY+12],[200,235,255,200])}
/* 289 Quicksand, 290 Tar Pit, 291 Lava Pool */
const m_quicksand=(cx,t,c,d)=>{if(!cx.st.base)cx.st.base=cx.L;cx.L=tint(cx.st.base,[180,140,80],mn(.35,t/90));e_sink(cx,t,c,d,[150,115,60],[200,170,110],.7,false,6);if(t%2===0&&t<80)for(let k=0;k<3;k++)cx.P.add(LX+U(-110,110),GY-4,U(-2,2),U(-4,-1),U(2,4),[190,150,90],{life:30,kind:'dust'});if(t>30&&t<50)text(cx,'HELP!',36,GY-cx.lay*.6,[255,255,255])};
const m_tar=(cx,t,c,d)=>{if(!cx.st.base)cx.st.base=cx.L;cx.L=tint(cx.st.base,[8,6,6],mn(.8,t/50));e_sink(cx,t,c,d,[8,6,6],null,.8,true,4);if(t%3===0)d.ellipse([LX+U(-80,80)-8,GY-6,LX+U(-80,80)+8,GY+4],[30,26,24,255])};
const m_lavapool=(cx,t,c,d)=>{if(!cx.st.base)cx.st.base=cx.L;cx.L=tint(cx.st.base,[255,90,10],mn(.6,t/40));e_sink(cx,t,c,d,[255,90,10],[255,170,40],1.1,true,4);if(t<70){flames(c,LX,GY+10,140,240,t,28,1);if(t%3===0)smoke(cx.P,LX,GY-60,2,[70,60,55],80)}cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[140,40,0,35]))};
/* 295 Dynamite Vest */
function m_vest(cx,t,c,d){const dy_=prop('dynobundle',{h:110}),ch=chest(cx,.42),pos=[[-34,0],[34,0],[0,30]];
  if(t<40){put(c,cx.L,sx0(cx)+(t>24?U(-3,3):0),sy0(cx));for(const[dx,dy]of pos)put(c,dy_,LX+dx-dy_.width/2,ch+dy-dy_.height/2);const fx=LX+40,fy=ch-dy_.height*.6;for(let k=0;k<3;k++)cx.P.add(fx,fy,U(-3,3),U(-4,0),U(1.5,3),[255,RI(150,240),60],{life:10,g:.1,kind:'spark'});
    if(t>8&&t%10<6)text(cx,''+(3-mn(2,fl((t-8)/10))),64,GY-cx.lay-90,[255,230,60])}
  else big_boom(cx,t-40,c,d)}
/* 296 Nuke */
function m_nuke(cx,t,c,d){const st=cx.st,b=prop('roundbomb',{h:200});
  if(t<14){put(c,cx.L,sx0(cx),sy0(cx));const y=-200+(GY-b.height+6+200)*(t/14)**2;put(c,b,LX+50-b.width/2,y);return}
  const tt=t-14;if(tt===0){cx.shake=24;bloodburst(cx.P,LX,GY-200,60,10,10)}
  if(tt<26)cx.sops.push(g=>{g.save();g.fillStyle=`rgba(255,250,230,${mx(0,1-tt/26)})`;g.fillRect(0,0,960,540);g.restore()});
  const k=mn(1,tt/30),fa=mx(0,1-mx(0,tt-50)/30),sh=380*k,cw=120+200*k;
  if(fa>0){d.polygon([[LX-40-k*20,GY],[LX-30,GY-sh],[LX+30,GY-sh],[LX+40+k*20,GY]],[120,80,60,230*fa]);
    for(let i=0;i<8;i++){const a=i/8*2*PI+tt*.05,rx=cw*(.6+.4*abs(sin(i*1.7))),ry=cw*.35,ex=LX+cos(a)*rx*.5,ey=GY-sh-ry*.6+sin(a)*ry*.4;d.ellipse([ex-rx*.5,ey-ry*.5,ex+rx*.5,ey+ry*.5],[180-i*8,110-i*6,70,235*fa])}
    d.ellipse([LX-cw*.7,GY-sh-cw*.35,LX+cw*.7,GY-sh+cw*.25],[255,170,60,200*mx(0,1-tt/50)])}
  if(tt<60&&tt%2===0)smoke(cx.P,LX,GY-sh,3,[90,70,60],cw*.6);flames(c,LX,GY,120*mx(0,1-tt/50),300,t,30,mx(0,1-tt/50));
  if(!st.sil)st.sil=mapPix(cx.L,(i,x,y,D)=>{D[i]=D[i+1]=D[i+2]=10;D[i+3]*=.9});
  if(tt<20)put(c,st.sil,sx0(cx),sy0(cx));else{if(!st.sd){cx.L=st.sil;st.dn=null;st.sd=1}e_dust(cx,tt-20+6,c,d,[40,36,34],true)}}
/* 297 Firecrackers */
function m_crackers(cx,t,c,d){const st=cx.st;if(!st.fc){const r=Rng(55);st.fc=[];for(let k=0;k<14;k++)st.fc.push([r.uniform(-60,60),r.uniform(.1,.95),4+k*2+r.randint(0,2)])}const im=cx.L,h=im.height;
  if(t<44){put(c,tint(im,[60,20,10],t/90),sx0(cx)+(t>6?U(-4,4):0),sy0(cx)-((t%6<2&&t>6)?8:0));
    for(const[dx,fy,t0]of st.fc){const x=LX+dx,y=GY-h*fy;if(t>=t0-4&&t<t0)d.rectangle([x-3,y-9,x+3,y+9],[200,20,20,255]);else if(t>=t0&&t<t0+3){for(let q=0;q<12;q++)cx.P.add(x,y,U(-6,6),U(-6,4),U(1.5,3),[255,RI(180,255),80],{life:12,kind:'spark'});if(t===t0){bloodburst(cx.P,x,y,6,4,4);smoke(cx.P,x,y,2,[150,140,130],10)}d.ellipse([x-14,y-14,x+14,y+14],[255,240,180,200])}}
    if(t>6&&t%6===0)text(cx,['POP','BANG','CRACK'][fl(t/6)%3],26,GY-h-50,[255,240,160])}
  if(t===44){chunks(cx.P,tint(im,[60,20,10],.5),sx0(cx),sy0(cx),8,10,18,20);bloodburst(cx.P,LX,GY-h*.5,200,16,18);for(let q=0;q<80;q++)cx.P.add(LX,GY-h*.5,U(-12,12),U(-14,4),U(1.5,3),CHO([[255,60,60],[255,230,80],[80,200,255]]),{life:40,kind:'spark'});cx.shake=14}
  if(t>=44)pool(d,LX,t,44,60,3,100)}
/* 298 Napalm Strike */
function m_napalm(cx,t,c,d){cx.pre=(c2,d2)=>d2.rectangle([0,0,W,H],[50,10,0,t<80?100:mx(0,100-(t-80)*6)]);
  if(t<14){const jx=-300+t*140;d.line([jx-90,70,jx-500,70],[255,255,255,90],3);d.polygon([[jx,70],[jx-90,56],[jx-70,70],[jx-90,84]],[40,44,50,255]);if(t<10)text(cx,'INCOMING!',44,150,[255,200,80],255,true)}
  const T0=10,S0=WX+120,front=t<T0?-1:mn(W+300,S0+(t-T0)*48),hit=T0+fl((LX-S0)/48);
  if(t<hit)put(c,cx.L,sx0(cx)+(front>LX-200?U(-3,3):0),sy0(cx));else e_burn(cx,t-hit,c,d);
  if(front>S0){const fa=t<70?1:mx(0,(90-t)/20),wd=front-S0;flames(c,S0+wd/2,GY+12,240,wd,t,mx(10,fl(wd/14)),fa);if(t<70&&t%2===0)smoke(cx.P,U(S0,front),GY-180,2,[50,40,35],40)}}
/* 300 Barrel Bomb */
function m_barrelbomb(cx,t,c,d){const b=prop('oildrum',{h:230}),x=LX+60,land=12,rest=GY-b.height+4;let y=t<land?-b.height+(rest+b.height)*(t/land)**2:rest;if(t>=land&&t<land+8)y-=abs(sin((t-land)*.8))*mx(0,8-(t-land))*4;
  if(t<40){put(c,cx.L,sx0(cx)+(t>24?U(-3,3):0),sy0(cx));put(c,b,x-b.width/2,y);if(t===land){cx.shake=10;smoke(cx.P,x,GY-10,10,[110,100,90],60)}
    if(t>land){if(fl(t/4)%2===0)d.ellipse([x-8,y-12,x+8,y+4],[255,40,30,220]);for(let k=0;k<2;k++)cx.P.add(x+U(-8,8),y,U(-3,3),U(-4,0),U(1.5,3),[255,RI(150,240),60],{life:10,g:.1,kind:'spark'});if(t%9<6)text(cx,''+(3-mn(2,fl((t-land)/9.5))),56,GY-cx.lay-80,[255,230,60])}}
  else big_boom(cx,t-40,c,d)}
/* 301 Ceiling Crusher */
function m_ceiling(cx,t,c,d){const st=cx.st;if(!st.slab){const p=plate();st.slab=rot(resize(p,p.width,520),90,true)}const sb=st.slab,top=sy0(cx)+(bbox(cx.L)||[0,0,0,0])[1],stopY=top-sb.height+10,floorY=GY-sb.height+8;let y;
  if(t<12)y=-sb.height-40+(stopY+sb.height+40)*(t/12)**2;else if(t<24)y=stopY+(t-12)*2;else if(t<28)y=stopY+24+(floorY-stopY-24)*((t-24)/4)**2;else if(t<60)y=floorY;else y=floorY-ipow(t-60,1.6)*4;
  if(t<24){const s=t<12?1:1-(t-12)/12*.12,img=resize(cx.L,cx.L.width*(1+(1-s)*.6),cx.L.height*s);put(c,img,LX-img.width/2+(t>12?U(-3,3):0),GY-img.height)}
  else if(t<28){const s=mx(.05,1-(t-24)/4),img=resize(cx.L,cx.L.width*(1+(1-s)*.8),mx(4,cx.L.height*.88*s));put(c,img,LX-img.width/2,GY-img.height)}
  else{if(!st.flat)st.flat=tint(resize(cx.L,cx.L.width*2,16),[120,0,0],.55);put(c,st.flat,LX-st.flat.width/2,GY-14)}
  if(t===28){cx.shake=18;for(let q=0;q<160;q++)cx.P.add(LX+CHO([-1,1])*U(sb.width*.4,sb.width*.55),GY-10,CHO([-1,1])*U(6,22),U(-12,-1),U(2,7));text(cx,'SPLAT!',60,GY-340,[255,255,255])}
  if(t>=28)gore_pool(d,LX,t,28,sb.width*.5,3,90);for(const dx of[-sb.width*.3,sb.width*.3])d.rectangle([LX+dx-18,-20,LX+dx+18,y+4],[70,72,80,255]);put(c,sb,LX-sb.width/2,y)}
/* 302 Spike Walls */
function m_spikewalls(cx,t,c,d){const p=plate(),lw=cx.L.width*.42,back=t>60?mn(1,(t-60)/14):0;let hg=t<14?420+(lw+40-420)*(t/14)**2:t<20?lw+40:mx(20,(lw+40)*(1-mn(1,(t-20)/4)));hg+=back*320;const xl=LX-hg-p.width,xr=LX+hg,spk=40;
  if(t<20)put(c,cx.L,sx0(cx)+(t>10?U(-3,3):0),sy0(cx));else if(t<24)put(c,tint(cx.L,[120,0,0],.4),sx0(cx),sy0(cx));
  if(t===24){chunks(cx.P,tint(cx.L,[120,0,0],.4),sx0(cx),sy0(cx),6,9,4,14);bloodburst(cx.P,LX,GY-cx.lay*.5,260,6,22);cx.shake=16;text(cx,'SHHUNK!',52,GY-460,[255,255,255])}
  d.rectangle([xl-500,GY-p.height+40,xl,GY-p.height+80],[60,62,70,255]);d.rectangle([xr+p.width,GY-p.height+40,xr+p.width+500,GY-p.height+80],[60,62,70,255]);put(c,p,xl,GY-p.height+6);put(c,flipLR(p),xr,GY-p.height+6);
  for(let y=GY-p.height+40;y<GY-10;y+=40){d.polygon([[xl+p.width,y-10],[xl+p.width+spk,y],[xl+p.width,y+10]],[205,205,210,255],[20,20,20,255]);d.polygon([[xr,y-10],[xr-spk,y],[xr,y+10]],[205,205,210,255],[20,20,20,255])}
  gore_pool(d,LX,t,24,50,3,110)}
/* 303 Saw Drop */
function m_sawdrop(cx,t,c,d){const sw=prop('sawblade',{h:300}),im=cx.L,bb=bbox(im)||[0,0,im.width,im.height],top=sy0(cx)+bb[1],H_=bb[3]-bb[1],r=rot(sw,t*40);let y;
  if(t<8){put(c,im,sx0(cx),sy0(cx));y=-r.height+(top-r.height*.5+r.height)*(t/8)}
  else if(t<30){const k=(t-8)/22;y=top-r.height*.5+k*H_;e_halves(cx,mn(7,fl(k*8)),c,d);for(let q=0;q<8;q++)cx.P.add(LX+U(-6,6),y+r.height*.5,U(-14,14),U(-12,-2),U(3,6));cx.shake=3}
  else{e_halves(cx,t-30+8,c,d);y=top-r.height*.5+H_;for(let q=0;q<3;q++)cx.P.add(LX+U(-r.width*.3,r.width*.3),GY-4,U(-6,6),U(-6,-1),U(1.5,2.5),[255,200,90],{life:10,kind:'spark'})}
  const vis=fl(mx(0,GY+6-y));if(vis>0)put(c,crop(r,0,0,r.width,mn(r.height,vis)),LX-r.width/2+(t>=8&&t<30?U(-2,2):0),y);gore_pool(d,LX,t,10,40,3,120)}
/* 304 Electric Floor */
function m_efloor(cx,t,c,d){const col=[120,220,255],[sk,sx,sy]=skel_for(cx),gl=mn(1,t/6);for(let k=-5;k<=5;k++)d.line([LX+k*36,GY+16,LX+k*22,GY-8],[...col,140*gl],2);for(let j=0;j<3;j++)d.ellipse([LX-200+j*30,GY-8+j*3,LX+200-j*30,GY+16-j*3],null,[...col,(120-j*30)*gl],2);
  if(t<40){if(t>=4&&t%2===0)for(let k=0;k<3;k++){const r=Rng(t*9+k);lightning(d,LX+r.uniform(-180,180),GY+4,LX+r.uniform(-30,30),GY-cx.lay*r.uniform(.3,.85),col,3,t*9+k,1)}
    if(t>=4&&fl(t/2)%2===0){if(!cx.st.xs)cx.st.xs=mapPix(cx.L,(i,x,y,D)=>{D[i]=D[i]*.15+col[0]*.3;D[i+1]=D[i+1]*.15+col[1]*.3;D[i+2]=D[i+2]*.15+col[2]*.3});put(c,cx.st.xs,sx0(cx),sy0(cx)-6);put(c,sk,sx,sy-6)}else put(c,cx.L,sx0(cx)+U(-5,5),sy0(cx)-(t>=4?6:0));
    if(t>=4&&t%4===0)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[...col,35]))}
  else if(t<52){put(c,sk,sx+U(-2,2),sy);smoke(cx.P,LX,sy+40,2);if(t===40)chunks(cx.P,tint(cx.L,[20,10,10],.7),sx0(cx),sy0(cx),6,8,6,6)}else collapse_bones(cx,t-52,c,d,LX)}
/* 305 Mine Field */
function m_mines(cx,t,c,d){const mi=prop('mine',{h:60}),im=cx.L,x2=LX+170,h=im.height;if(t<30)put(c,mi,x2-mi.width/2,GY-mi.height+4);
  if(t<10){put(c,im,sx0(cx),sy0(cx));put(c,mi,LX+30-mi.width/2,GY-mi.height+4);if(t>2)text(cx,'click',30,GY-h-40,[255,255,255])}
  if(t===10){cx.shake=12;for(let q=0;q<50;q++)cx.P.add(LX+30,GY-10,U(-8,8),U(-14,-3),U(6,12),[90,80,70],{life:40,g:0,kind:'smoke'});bloodburst(cx.P,LX,GY-60,60,8,14)}
  if(t>=10)d.ellipse([LX+30-50,GY-4,LX+30+50,GY+10],[20,16,14,255]);if(t>=10&&t<24)flames(c,LX+30,GY,200,120,t,24,mx(0,1-(t-10)/14));
  if(t>=10&&t<30){const k=(t-10)/20,x=LX+(x2-LX)*k,y=(GY-h/2)-sin(k*PI)*260,r=rot(im,-k*300,true);put(c,r,x-r.width/2,y-r.height/2)}
  if(t===30){chunks(cx.P,im,x2-im.width/2,GY-h,9,11,22,24);bloodburst(cx.P,x2,GY-150,240,22,22);bones_burst(cx,x2,GY-150,10);cx.shake=18}
  if(t>=30&&t<56)flames(c,x2,GY,300*(1-(t-30)/30),220,t,40,mx(0,1-(t-30)/26));pool(d,x2,t,30,60,3,120)}
/* 306 Loading */
function m_loading(cx,t,c,d){const im=cx.L;
  if(t<44){put(c,t>6?tint(im,[120,120,130],.35):im,sx0(cx),sy0(cx));if(t>4)cx.sops.push(g=>{g.save();g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,0,960,540);const a=t*.35;g.lineWidth=6;g.lineCap='round';
    for(let i=0;i<10;i++){g.strokeStyle=`rgba(255,255,255,${(i+1)/10})`;g.beginPath();g.arc(480,250,34,a+i*.25,a+i*.25+.15);g.stroke()}
    g.font=`30px ${GOTH}`;g.fillStyle='#fff';g.textAlign='center';g.fillText('LOADING'+'.'.repeat(1+fl(t/6)%3),480,320);const p=mn(1,(t-4)/34);g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(330,345,300,18);g.fillStyle='#b3121f';g.fillRect(332,347,296*p,14);
    if(t>=38){g.fillStyle='#ff5050';g.font=`24px ${GOTH}`;g.fillText('ERROR: OPPONENT NOT FOUND',480,400)}g.restore()})}
  else f_pixel(cx,t-44,c,d)}
const B7=[[257,'Hand from Above','win',m_handabove,0,0],
 [260,'Hook Rain','win',m_hookrain,0,0],[261,'Hook & Reel','special',m_reel,1,0],[263,'Twin Hooks','special',m_twinhooks,1,0],
 [265,'Burning Hands','win',(cx,t,c,d)=>grasp(cx,t,c,d,{ring:'hell',hand:FIRE_H,end:'burn',handFire:1}),0,0],
 [266,'Shadow Swarm','win',m_swarm,0,0],[267,'Marble Statue','special',m_marble,1,0],[268,'Coal','special',m_coal,1,0],[269,'Diamond','special',m_diamond,1,0],[270,'Poison Veins','special',m_poisonveins,1,0],
 [271,'Blood Boil','ultra',m_boil,0,1],[272,'Gold Crystals','special',m_goldcrys,1,0],[274,'Pause Menu','special',m_pause,1,0],[275,'Censored','punch',m_censor,0,0],
 [276,'Instant Replay','kick',m_replay,0,0],[280,'Old Film','special',m_film,1,0],
 [281,'Church Bell','special',m_bell,1,1],[282,'Bell Toll','win',m_belltoll,0,1],[285,'Spiked Log','win',m_spikelog,0,1],
 [286,'Heavy Rain','special',m_heavyrain,1,1],[287,'Boulder Avalanche','win',m_avalanche,0,1],[288,'Frozen Chandelier','special',m_frozench,1,1],[289,'Quicksand','win',m_quicksand,0,0],[290,'Tar Pit','win',m_tar,0,0],
 [291,'Lava Pool','win',m_lavapool,0,0],
 [295,'Dynamite Vest','special',m_vest,1,1],[296,'Nuke','win',m_nuke,0,1],[297,'Firecrackers','special',m_crackers,1,0],[298,'Napalm Strike','win',m_napalm,0,0],[299,'Acid Grenade','special',T_bomb('grenade',90,'acid',18,'feet',10,[80,255,60]),1,1],
 [300,'Barrel Bomb','win',m_barrelbomb,0,1],[304,'Electric Floor','win',m_efloor,0,1],
 [305,'Mine Field','win',m_mines,0,1],[306,'Loading...','special',m_loading,1,0]];
for(const[n,nm,mv,fx,stay,props]of B7)reg(n,nm,mv,fx,{stay,props});
/* ---------- batch 8: fifty more (307-356), all drawn in code ---------- */
const bb7=cx=>bbox(cx.L)||[0,0,cx.L.width,cx.L.height];
const top7=cx=>sy0(cx)+bb7(cx)[1];
const hgt7=cx=>{const b=bb7(cx);return b[3]-b[1]};
const stand7=(cx,c,j=0,im=cx.L,dx=0,dy=0)=>put(c,im,sx0(cx)+dx+(j?U(-j,j):0),sy0(cx)+dy);
function memo7(cx,key,f){if(!cx.st[key])cx.st[key]=f();return cx.st[key]}
function sink7(cx,c,dy,im=cx.L,dx=0){const vis=fl(cx.lay-dy);if(vis>1)put(c,crop(im,0,0,im.width,mn(im.height,vis)),sx0(cx)+dx,sy0(cx)+dy)}
const rgbS=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
function glowC(g,x,y,r,col,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,rgbS(col,a));gr.addColorStop(1,rgbS(col,0));g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
function inkPoly(g,pts,fill,lw=3,stroke='#0a0606'){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(lw){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke()}}
function inkEll(g,x,y,rx,ry,fill,lw=3,stroke='#0a0606',a0=0,a1=2*PI){g.beginPath();g.ellipse(x,y,mx(.1,rx),mx(.1,ry),0,a0,a1);if(fill){g.fillStyle=fill;g.fill()}if(lw){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke()}}
function inkRect(g,x,y,w,h,fill,lw=3,stroke='#0a0606'){if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}if(lw){g.lineWidth=lw;g.strokeStyle=stroke;g.strokeRect(x,y,w,h)}}
const redTint=(cx,a)=>memo7(cx,'rt'+fl(a*10),()=>tint(cx.L,[120,0,0],a));
function teeth7(g,x0,x1,y,h,n,dir,col='#f1ead8'){const w=(x1-x0)/n;for(let i=0;i<n;i++){const a=x0+i*w;inkPoly(g,[[a,y],[a+w,y],[a+w/2,y+dir*h*(.7+.3*((i*7)%3)/2)]],col,2)}}
function bat7(g,x,y,s,fl_,col='#0b080e'){g.save();g.translate(x,y);g.fillStyle=col;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-s*.5,-s*.6*fl_-s*.2,-s*1.3,-s*.9*fl_);g.quadraticCurveTo(-s*.9,-s*.2*fl_+s*.1,-s*.6,s*.05);g.quadraticCurveTo(-s*.3,s*.1,0,s*.18);
  g.quadraticCurveTo(s*.3,s*.1,s*.6,s*.05);g.quadraticCurveTo(s*.9,-s*.2*fl_+s*.1,s*1.3,-s*.9*fl_);g.quadraticCurveTo(s*.5,-s*.6*fl_-s*.2,0,0);g.fill();g.beginPath();g.ellipse(0,s*.05,s*.16,s*.22,0,0,2*PI);g.fill();g.restore()}
function crow7(g,x,y,s,fl_,dir=1){g.save();g.translate(x,y);g.scale(dir,1);g.fillStyle='#0a080c';g.beginPath();g.moveTo(-s*.2,0);g.quadraticCurveTo(-s*.7,-s*.9*fl_,-s*1.6,-s*.5*fl_+s*.1);g.quadraticCurveTo(-s*.8,s*.05,-s*.2,s*.15);
  g.lineTo(s*.2,s*.15);g.quadraticCurveTo(s*.8,s*.05,s*1.6,-s*.5*fl_+s*.1);g.quadraticCurveTo(s*.7,-s*.9*fl_,s*.2,0);g.fill();g.beginPath();g.ellipse(0,s*.08,s*.5,s*.16,0,0,2*PI);g.fill();g.fillStyle='#d8b030';g.beginPath();g.moveTo(s*.48,0);g.lineTo(s*.78,s*.06);g.lineTo(s*.48,s*.12);g.fill();g.restore()}
function sparks7(cx,x,y,n,col=[255,200,90]){for(let k=0;k<n;k++)cx.P.add(x,y,U(-7,7),U(-8,1),U(1.5,2.5),col,{life:RI(8,16),kind:'spark'})}
function stripes7(im,n){const w=im.width,out=[];for(let i=0;i<n;i++){const x0=fl(i*w/n),x1=fl((i+1)*w/n);out.push([crop(im,x0,0,x1,im.height),x0])}return out}

/* 308 Chain Drag: burning chains shoot up, wrap them and yank them under */
function m_chaindrag(cx,t,c,d){const im=cx.L,h=im.height,b=bb7(cx),T=top7(cx),H_=hgt7(cx),R=Rng(13),anc=[[-150,.3],[150,.35],[-110,.62],[120,.7],[-60,.9],[80,.15]].map(([dx,f])=>[LX+dx,GY+4,LX+(dx>0?1:-1)*R.uniform(20,40),T+H_*f]);
  const reach=mn(1,t/12),drag=t>30?ipow(t-30,1.6)*1.3:0,dy=mn(h+40,drag);hellRing(cx,t,d,170);
  if(dy<h)sink7(cx,c,dy,tint(im,[255,80,10],mn(.4,t/40)),t>12&&t<34?U(-4,4):0);
  c.fn(g=>{anc.forEach(([fx,fy,tx,ty],i)=>{const k=clamp(reach*1.4-i*.08,0,1);drawChain(g,fx,fy,fx+(tx-fx)*k,fy+(ty+dy-fy)*k,.9)})});
  if(t<60)flames(c,LX,GY+10,140,320,t,26,mn(1,t/10));if(t===12){for(const a of anc)sparks7(cx,a[2],a[3],8);cx.shake=8}if(t>30&&t<60&&t%4===0)bloodburst(cx.P,LX+U(-40,40),GY-6,10,6,9)}
/* 309 Hell Elevator: a rusty cage rises out of a fire pit around them, then drops */
function m_elevator(cx,t,c,d){const im=cx.L,h=im.height,T=top7(cx),cw=200,ch=GY-T+60,rise=mn(1,t/16),drop=t>34?ipow(t-34,1.7)*1.4:0,cy=GY+ch-(ch)*rise+drop;
  d.ellipse([LX-150,GY-12,LX+150,GY+22],[20,4,0,255]);c.fn(g=>glowC(g,LX,GY,190,[255,80,0],.55));
  if(t<34)stand7(cx,c,t>18?3:0);else sink7(cx,c,drop,tint(im,[255,90,20],.3),U(-2,2));
  c.fn(g=>{g.save();g.beginPath();g.rect(0,-2000,W,GY+2014);g.clip();const x0=LX-cw/2,y0=cy-ch;inkRect(g,x0,y0,cw,10,'#5a3018',3);for(let i=0;i<=7;i++){const x=x0+i*cw/7;inkRect(g,x-3,y0,6,ch,'#6b3a1c',2)}inkRect(g,x0,y0+ch*.5,cw,6,'#5a3018',2);drawChain(g,LX,-400,LX,y0,1.2);g.restore()});
  if(t>30&&t<70)flames(c,LX,GY+12,180,300,t,34,1);if(t===34){text(cx,'GOING DOWN',44,GY-h-60,[255,200,90]);cx.shake=10}if(t===44)text(cx,'AAAAAHHH!',36,GY-60,[255,255,255])}
/* 313 Soul Vacuum: a red vortex pulls their ghost out and the empty body flops */
function m_soulvac(cx,t,c,d){const im=cx.L,T=top7(cx),vy=T-140;
  c.fn(g=>{const op=mn(1,t/10)*(t>70?mx(0,(84-t)/14):1);g.save();g.translate(LX,vy);for(let i=0;i<6;i++){g.rotate(t*.12+i);g.strokeStyle=rgbS([255,40+i*20,40],.5*op);g.lineWidth=8-i;g.beginPath();g.ellipse(0,0,140-i*18,40-i*5,0,0,PI*1.4);g.stroke()}g.restore();glowC(g,LX,vy,120,[255,40,40],.4*op)});
  const grey=memo7(cx,'grey',()=>lumMix(im,[120,120,125],1,.7));
  if(t<28)stand7(cx,c,2);else{const k=mn(1,(t-28)/12),r=rot(grey,-90*k*k,true);put(c,r,LX-cx.lax-(r.width-im.width)*.2,GY-r.height+((r.height-im.height)>0?0:0));if(t===40){cx.shake=6;smoke(cx.P,LX,GY-10,6,[120,110,110])}}
  if(t>=10&&t<56){const k=mn(1,(t-10)/40),gh=memo7(cx,'gh',()=>fade(tint(im,[255,230,230],.6),.55)),s=1-k*.6,img=resize(gh,mx(4,gh.width*s*(1-k*.4)),mx(4,gh.height*(s+k*.8)));put(c,img,LX-img.width/2+sin(t*.5)*8*k,sy0(cx)-(sy0(cx)-vy)*k*k-img.height*k*.3)}
  if(t===54){text(cx,'SOUL TAKEN',40,vy-60,[255,90,90]);for(let k=0;k<30;k++)cx.P.add(LX,vy,U(-6,6),U(-6,6),3,[255,120,120],{life:20,g:0,kind:'spark'})}}
/* 314 Conveyor Belt: a hook drags them sideways off screen through a strip curtain */
function m_conveyor(cx,t,c,d){const im=cx.L,ch=chest(cx,.25),go=t>12?ipow(t-12,1.5)*2.2:0,cxr=LX+340;
  c.fn(g=>{inkRect(g,LX-400,GY-6,900,16,'#2a2a30',3);for(let x=LX-400+((t*8)%30);x<LX+500;x+=30){g.strokeStyle='#55555c';g.lineWidth=2;g.beginPath();g.moveTo(x,GY-4);g.lineTo(x,GY+8);g.stroke()}g.strokeStyle='#666';g.lineWidth=6;g.beginPath();g.moveTo(LX-400,-40);g.lineTo(LX+600,-40);g.stroke()});
  const x=LX+go,vis=mn(im.width,mx(0,cxr-(x-cx.lax)));if(vis>1)put(c,crop(tint(im,[100,0,0],t>12?.2:0),0,0,vis,im.height),x-cx.lax,sy0(cx)+(t>12?sin(t*.6)*3:0));
  c.fn(g=>{const hx=t<12?LX:x;drawChain(g,hx,-40,hx,ch-8,.9);drawHook(g,hx,ch,0,1,t>=12?1:0);for(let i=0;i<9;i++){const sx=cxr+i*14,sw=(x>cxr-80&&x<cxr+200)?sin(t*.8+i)*14:0;g.fillStyle=`rgba(190,200,210,.55)`;g.beginPath();g.moveTo(sx,-40);g.lineTo(sx+12,-40);g.lineTo(sx+12+sw,GY);g.lineTo(sx+sw,GY);g.fill();g.strokeStyle='rgba(60,60,70,.8)';g.lineWidth=1.5;g.stroke()}});
  if(t===12){bloodburst(cx.P,LX,ch,40,6,6);cx.shake=6}if(x>cxr-40&&x<cxr+300&&t%3===0)bloodburst(cx.P,cxr+30,U(GY-300,GY-40),12,9,6);if(t===60)text(cx,'PROCESSED',40,GY-380,[255,255,255])}
/* 317 Rack of Hooks: a rail of hooks swings in and carries them off like laundry */
function m_rack(cx,t,c,d){const im=cx.L,T=top7(cx),ch=T+hgt7(cx)*.18,rail=ch-160,go=t>22?ipow(t-22,1.6)*1.8:0,hooks=[-260,-130,0,130,260];
  const swing=t>22?sin((t-22)*.35)*mx(0,1-(t-22)/40)*.3:0;
  if(t<14)stand7(cx,c);else{const r=rot(redTint(cx,.2),swing*57,false,[cx.lax,bb7(cx)[1]+20]);put(c,r,sx0(cx)+go,sy0(cx)-mn(40,(t-14)*5))}
  c.fn(g=>{const rx=t<14?(t-14)*-30:go;g.strokeStyle='#3a3a40';g.lineWidth=8;g.beginPath();g.moveTo(-400,rail);g.lineTo(W+600,rail);g.stroke();for(const hx of hooks){const x=LX+hx+(hx===0?(t<14?(14-t)*-30:go):rx);drawChain(g,x,rail,x,ch-(t>=14?mn(40,(t-14)*5):0)-8,.8);drawHook(g,x,ch-(t>=14?mn(40,(t-14)*5):0),0,1,hx===0&&t>=14?1:0)}});
  if(t===14){bloodburst(cx.P,LX,ch,50,7,8);cx.shake=8}if(t>14&&t<70&&t%2===0)cx.P.add(LX+go+U(-10,10),ch+20,U(-1,1),2,U(3,5))}
/* 318 Tenderizer: a giant meat mallet pounds them flat */
function m_tender(cx,t,c,d){const im=cx.L,h=im.height,hits=[10,22,34,46],n=hits.filter(x=>t>=x).length,s=mx(.12,1-n*.22),T=GY-h*s;
  const img=memo7(cx,'tz'+n,()=>resize(tint(im,[120,0,0],n*.08),im.width*(1+n*.25),mx(4,h*s)));put(c,img,LX-img.width/2,GY-img.height);
  let ph=0;for(const x of hits)if(t>=x-8&&t<x+4)ph=t<x?(t-x+8)/8:1-(t-x)/4;const my=T-260+260*ph*ph;
  c.fn(g=>{g.save();g.translate(LX,my);inkRect(g,-14,-360,28,300,'#6a3a1c',3);inkRect(g,-90,-70,180,90,'#9ea2aa',4);for(let i=0;i<6;i++)for(let j=0;j<2;j++)inkPoly(g,[[-80+i*30,20],[-65+i*30,20],[-72+i*30,34]],'#7a7e86',1.5);g.restore()});
  for(const x of hits)if(t===x){bloodburst(cx.P,LX,GY-10,50,12,10);cx.shake=10;text(cx,'BAM',40,GY-200-n*20,[255,230,180])}if(t>10)d.ellipse([LX-90-n*20,GY-4,LX+90+n*20,GY+12],[...BLOODC,230])}
/* 319 Fan Blades: a huge industrial fan rolls in and turns them into red mist */
function m_fan(cx,t,c,d){const im=cx.L,fx=t<16?LX+700-(700-260)*(t/16):LX+260,fy=GY-260,pull=t>18?mn(1,(t-18)/12):0;
  if(t<30){const s=1-pull*.15;put(c,resize(im,im.width*s,im.height),sx0(cx)+pull*120,sy0(cx)-pull*40)}
  if(t===30){for(let k=0;k<160;k++)cx.P.add(fx+U(-40,40),fy+U(-120,120),U(-26,-6),U(-6,6),U(10,22),[200,20,24],{life:RI(30,60),g:0,kind:'smoke'});bloodburst(cx.P,fx,fy,140,24,10);for(const q of cx.P.p.slice(-140))q.vx=-abs(q.vx)*1.6;cx.shake=14}
  c.fn(g=>{inkRect(g,fx-30,fy,60,GY-fy,'#3a3a40',3);inkEll(g,fx,fy,190,190,'#22242a',5);g.save();g.translate(fx,fy);g.rotate(t*.9);for(let i=0;i<4;i++){g.rotate(PI/2);inkEll(g,0,-90,40,90,t>30?'#8a2020':'#7a7e86',3)}g.restore();
    g.strokeStyle='#0a0606';g.lineWidth=3;for(let r=60;r<190;r+=32){g.beginPath();g.arc(fx,fy,r,0,2*PI);g.stroke()}for(let i=0;i<12;i++){const a=i/12*2*PI;g.beginPath();g.moveTo(fx,fy);g.lineTo(fx+cos(a)*190,fy+sin(a)*190);g.stroke()}inkEll(g,fx,fy,24,24,'#55585e',3)});
  if(t>30)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[150,0,0,mx(0,60-(t-30)*2)]))}
/* 323 Drill from Below: a giant drill bit corkscrews up through them */
function m_drill(cx,t,c,d){const T=top7(cx),H_=hgt7(cx),up=t<6?0:mn(GY-T+80,(t-6)*14),tipY=GY+40-up;
  if(t<22)stand7(cx,c,t>6?6:0,t>8?redTint(cx,.3):cx.L);else e_explode(cx,t-22,c,d,null,8,10,14);
  c.fn(g=>{g.save();g.beginPath();g.rect(0,-3000,W,GY+3008);g.clip();const bw=90;inkPoly(g,[[LX,tipY],[LX+bw/2,tipY+220],[LX-bw/2,tipY+220]],'#9ea2aa',4);g.save();g.beginPath();g.moveTo(LX,tipY);g.lineTo(LX+bw/2,tipY+220);g.lineTo(LX-bw/2,tipY+220);g.closePath();g.clip();
    for(let i=-6;i<14;i++){const y=tipY+((i*26+t*14)%(26*20));g.strokeStyle='#4a4e56';g.lineWidth=7;g.beginPath();g.moveTo(LX-bw,y);g.lineTo(LX+bw,y+30);g.stroke()}g.restore();inkRect(g,LX-bw/2,tipY+220,bw,700,'#5a5e66',4);g.restore()});
  if(t>6&&t<60)for(let k=0;k<2;k++)cx.P.add(LX+U(-50,50),GY-2,U(-8,8),U(-8,-2),U(3,6),[110,90,70],{life:20,kind:'dust',g:.3});if(t>8&&t<22&&t%2===0){bloodburst(cx.P,LX,tipY,14,10,10);cx.shake=4}}
/* 327 Tornado: a twister spins them up, flings them apart and drops the shoes */
function m_tornado(cx,t,c,d){const im=cx.L,T=top7(cx),op=t<8?t/8:t<70?1:mx(0,(80-t)/10),lift=t>14?mn(400,ipow(t-14,1.5)*3):0;
  if(t<38){const r=rot(im,t>10?(t-10)*30:0,true);put(c,r,LX-r.width/2+sin(t*.6)*30*(t>10),GY-r.height/2-im.height/2-lift)}
  if(t===38){chunks(cx.P,im,LX-cx.lax,GY-400-cx.lay*.5,7,9,24,10);bloodburst(cx.P,LX,GY-500,120,22,10);cx.shake=8}
  c.fn(g=>{for(let i=0;i<26;i++){const f=i/25,y=GY-f*720,w=30+f*f*320,a=t*.5+i*.7;g.strokeStyle=`rgba(140,135,130,${(.25+.3*f)*op})`;g.lineWidth=6;g.beginPath();g.ellipse(LX+sin(t*.1+f*3)*30*f,y,w,w*.18,0,a,a+PI*1.3);g.stroke()}});
  if(t%2===0&&t<70)cx.P.add(LX+U(-200,200),GY-U(0,600),U(-6,6),U(-3,1),U(2,4),[120,100,80],{life:20,kind:'dust',g:0});
  if(t===58)for(const sx of[-30,30])cx.P.add(LX+sx,-40,U(-1,1),4,0,null,{img:memo7(cx,'shoe',()=>{const s=cv(40,20),g=g2(s);g.fillStyle='#1a1414';g.beginPath();g.ellipse(22,12,18,7,0,0,2*PI);g.fill();g.fillRect(4,4,14,10);return s}),vr:15})}
/* 328 Sinkhole: the ground crumbles away and they fall into darkness, waving */
function m_sinkhole(cx,t,c,d){const im=cx.L,h=im.height,R_=mn(200,t*14),dy=t>14?mn(h+60,ipow(t-14,1.9)*1.2):0;
  d.ellipse([LX-R_-20,GY-10-R_*.06,LX+R_+20,GY+18+R_*.06],[70,50,35,255]);d.ellipse([LX-R_,GY-6-R_*.05,LX+R_,GY+14+R_*.05],[4,2,2,255]);
  if(dy<h){const wav=t>14?sin(t*.9)*8:0;sink7(cx,c,dy,cx.L,wav)}if(t<70&&t%2===0)for(let k=0;k<3;k++){const a=U(0,2*PI);cx.P.add(LX+cos(a)*R_,GY+sin(a)*R_*.08,-cos(a)*2,U(0,2),U(3,7),[120,90,60],{life:20,kind:'dust',g:.4})}
  if(t===16){text(cx,'BYE!',40,GY-h-40,[255,255,255]);cx.shake=8}if(t>16&&t<40&&t%6===0)smoke(cx.P,LX,GY,2,[110,90,70],R_*.6)}
/* 329 Ball Lightning: glowing orbs circle them, then all strike at once */
/* 330 Sandstorm: the sand blasts the skin off and the skeleton collapses */
function m_sandstorm(cx,t,c,d){const[sk,sx,sy]=skel_for(cx),op=t<10?t/10:t<70?1:mx(0,(80-t)/10);cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[200,160,100,50*op]));
  if(t<44){put(c,sk,sx,sy);e_dust(cx,t*1.25,c,d,[210,170,110])}else if(t<54)put(c,sk,sx+U(-2,2),sy);else collapse_bones(cx,t-54,c,d,LX);
  for(let k=0;k<6;k++)cx.P.add(U(LX-500,LX+500),GY-U(0,500),U(-18,-10),U(-1,1),U(1.5,3),[220,190,130],{life:30,g:0,kind:'rain'})}/* 332 Blizzard Shatter: they freeze in the wind, a gust knocks them over and they shatter */
function m_blizzard(cx,t,c,d){const st=cx.st,im=cx.L,op=t<10?t/10:t<70?1:mx(0,(80-t)/10);cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[200,225,255,55*op]));
  const ice=memo7(cx,'ice',()=>iceOf(im,[160,210,255]));
  if(t<32)e_freeze(cx,mn(31,t),c,d);else if(t<46){const k=(t-32)/14,a=PI/2*k*k;c.fn(g=>{g.translate(LX+cx.lax*.3,GY);g.rotate(-a);g.drawImage(ice,-cx.lax-cx.lax*.3,-cx.lay)})}
  if(t===46){const ly=rot(ice,90,true);chunks(cx.P,ly,LX-ly.width,GY-ly.height,10,5,8,10,null,null,null,-2,20);for(let k=0;k<50;k++)cx.P.add(LX-U(0,200),GY-U(0,30),U(-4,3),U(-5,-1),U(1.5,3),[235,248,255],{life:40,kind:'spark'});cx.shake=12;text(cx,'SHATTER',44,GY-200,[220,240,255])}
  for(let k=0;k<5;k++)cx.P.add(U(LX-200,LX+700),GY-U(0,600),U(-14,-8),U(1,3),U(1.5,3),[245,250,255],{life:40,g:0,kind:'spark'})}
/* 334 Crow Swarm: crows cover them, fly away and leave bones */
function m_crows(cx,t,c,d){const T=top7(cx),H_=hgt7(cx),R=Rng(77),N=40,B=[];for(let i=0;i<N;i++)B.push([R.uniform(-1,1),R.uniform(0,1),R.uniform(0,6.28),R.uniform(.7,1.3)]);const[sk,sx,sy]=skel_for(cx);
  const cover=t<14?t/14:t<40?1:mx(0,1-(t-40)/16);if(t<26)stand7(cx,c,t>10?3:0,t>12?redTint(cx,.3):cx.L);else if(t<60)put(c,sk,sx,sy);else collapse_bones(cx,t-60,c,d,LX);
  c.fn(g=>{for(const[u,v,ph,s]of B){const a=t*.15*s+ph,hx=LX+u*90,hy=T+v*H_,ox=hx+cos(a)*700*(1-cover)+cos(a*2)*20,oy=hy+sin(a)*300*(1-cover)-(t>40?(t-40)*14*s:0)+sin(a*3)*10;crow7(g,ox,oy,22*s,sin(t*.8+ph),cos(a)>0?1:-1)}});
  if(t>14&&t<40&&t%4===0)bloodburst(cx.P,LX+U(-50,50),T+U(0,H_),8,5,5);gore_pool(d,LX,t,20,40,2,90)}
/* 339 Bat Cloud Lift: hundreds of bats lift them up and drop them */
function m_batlift(cx,t,c,d){const im=cx.L,T=top7(cx),N=46,up=t<12?0:t<40?ipow(t-12,1.5)*4:0,fallK=t>=40&&t<52?(t-40)/12:0;let y=-up;
  if(t>=40&&t<52)y=-600+600*fallK*fallK;
  if(t<52)stand7(cx,c,t<12?2:0,cx.L,0,y);else e_crush(cx,t-52+4,c,d);
  c.fn(g=>{const R=Rng(23);const disp=t<40?0:(t-40)*30;for(let i=0;i<N;i++){const t0=R.uniform(0,10),u=R.uniform(-1,1),v=R.uniform(0,1),a=R.uniform(0,6.28);if(t<t0)continue;const k=mn(1,(t-t0)/10),x=LX+u*120+cos(a+t*.2)*(400*(1-k)+disp),y2=T+v*hgt7(cx)+y+sin(a+t*.3)*(200*(1-k)+disp*.6)-disp*.4;bat7(g,x,y2,18+((i*7)%9),sin(t*.9+i))}});
  if(t===52){text(cx,'SPLAT',50,GY-160,[255,200,200]);cx.shake=14;bloodburst(cx.P,LX,GY-20,120,16,10)}}
/* 343 Coin Burst: they burst into spinning gold coins */
function m_coins(cx,t,c,d){const im=cx.L,gold=memo7(cx,'gold',()=>lumMix(im,[255,200,40],1,.4));
  if(t<18){put(c,lumMix(im,[255,200,40],t/18,.4),sx0(cx),sy0(cx));if(t%2===0)sparkleBody(cx,[255,240,150],3)}
  if(t===18){const C=memo7(cx,'coinbig',()=>{const s=cv(26,26),g=g2(s);g.fillStyle='#ffd23c';g.strokeStyle='#8a6000';g.lineWidth=2.5;g.beginPath();g.arc(13,13,11,0,2*PI);g.fill();g.stroke();g.fillStyle='#fff3a0';g.fillRect(9,7,3,10);return s});
    for(let k=0;k<140;k++)cx.P.add(LX+U(-60,60),GY-im.height*U(.1,.9),U(-12,12),U(-20,-4),0,null,{img:C,vr:U(-40,40)});bloodburst(cx.P,LX,GY-160,40,10,10);cx.shake=8;text(cx,'KA-CHING!',54,GY-im.height-40,[255,220,60])}
  if(t>18&&t<60)text(cx,'+1000',36,GY-im.height-100-(t-18)*2,[255,255,255],mx(0,255-(t-18)*6));
  if(t>24)c.fn(g=>{for(let i=0;i<22;i++){const x=LX-120+((i*53)%240),y=GY-6-((i*7)%3)*6;inkEll(g,x,y,12,5,'#ffd23c',2,'#8a6000')}})}
/* 346 Balloon Pop: they inflate like a balloon, float up and pop */
function m_balloon(cx,t,c,d){const im=cx.L,k=mn(1,t/24),fl_=t>24?mn(400,ipow(t-24,1.4)*6):0;
  if(t<46){const img=memo7(cx,'bl'+fl(k*10),()=>resize(tint(im,[255,120,170],k*.3),im.width*(1+k*1.4),im.height*(1+k*.5)));put(c,img,LX-img.width/2+sin(t*.2)*10*(t>24),GY-img.height-fl_);c.fn(g=>{if(t<24)return;g.strokeStyle='#eee';g.lineWidth=2;g.beginPath();g.moveTo(LX,GY-fl_);g.quadraticCurveTo(LX+30,GY-fl_*.5,LX,GY);g.stroke()})}
  if(t===46){bloodburst(cx.P,LX,GY-im.height*1.2-fl_,200,20,16);const sh=memo7(cx,'shred',()=>solid(16,10,[230,90,140]));for(let k2=0;k2<24;k2++)cx.P.add(LX,GY-im.height-fl_,U(-12,12),U(-14,4),0,null,{img:sh,vr:U(-30,30)});cx.shake=14;text(cx,'POP!',60,GY-im.height-fl_-60,[255,255,255])}
  if(t>4&&t<24&&t%6===0)text(cx,'ffffff',28,GY-im.height-40,[220,220,255])}
/* 349 Melt: they melt into a puddle with their eyes still blinking */
function m_melt(cx,t,c,d){const st=cx.st,im=cx.L,w=im.width,h=im.height,k=mn(1,t/44);
  if(!st.mcols){st.mcols=[];for(let x=0;x<w;x+=4)st.mcols.push([x,RND()*.6+.7])}
  if(k<1){c.fn(g=>{for(const[x,sp]of st.mcols){const sh=mn(1,k*sp),nh=h*(1-sh),dy=h-nh;if(nh<2)continue;g.drawImage(im,x,0,4,h,sx0(cx)+x,sy0(cx)+dy+sh*20,4,nh)}})}
  const pw=40+k*170;d.ellipse([LX-pw,GY-8-k*6,LX+pw,GY+14],[150,90,110,mn(255,k*400)]);d.ellipse([LX-pw*.7,GY-6-k*4,LX+pw*.6,GY+6],[190,130,150,mn(255,k*300)]);
  if(t>40)c.fn(g=>{const bl=(t%40)>36?.15:1;for(const ex of[-22,22]){inkEll(g,LX+ex,GY-6,12,12*bl,'#f4f0e8',2);if(bl>.5)inkEll(g,LX+ex+sin(t*.1)*4,GY-6,5,5,'#111',0)}});
  if(t%4===0&&t<44)cx.P.add(LX+U(-w*.3,w*.3),GY-h*(1-k),0,2,U(2,4),[170,100,120]);if(t===50)text(cx,'*blink*',30,GY-60,[255,255,255])}
const B8=[[308,'Chain Drag','win',m_chaindrag,0,0],[309,'Hell Elevator','win',m_elevator,0,0],[313,'Soul Vacuum','special',m_soulvac,1,0],[314,'Conveyor Belt','win',m_conveyor,0,0],[317,'Rack of Hooks','win',m_rack,0,0],[318,'Tenderizer','win',m_tender,0,0],[327,'Tornado','special',m_tornado,1,0],[328,'Sinkhole','win',m_sinkhole,0,0],[330,'Sandstorm','win',m_sandstorm,0,1],[332,'Blizzard Shatter','special',m_blizzard,1,0],[334,'Crow Swarm','win',m_crows,0,1],[339,'Bat Cloud Lift','win',m_batlift,0,0],[343,'Coin Burst','special',m_coins,1,0],[346,'Balloon Pop','special',m_balloon,1,0],
 [349,'Melt','special',m_melt,1,0]];
for(const[n,nm,mv,fx,stay,props]of B8)reg(n,nm,mv,fx,{stay,props});
/* ---------- batch 9 (357-406): more of the kinds that were kept: swarms, body changes, dragged away, cartoon gags, weather, retro ---------- */
/* swarm: N things fly in from all around, cover the body, then scatter. draw(g,x,y,s,i,a) */
function swarm9(cx,t,N,seed,tin,tout,draw,spread=700,body=1){const T=top7(cx),H_=hgt7(cx),cover=t<tin?ipow(t/tin,.8):t<tout?1:mx(0,1-(t-tout)/18);
  return g=>{const R=Rng(seed);for(let i=0;i<N;i++){const u=R.uniform(-1,1),v=R.uniform(0,1),ph=R.uniform(0,6.28),s=R.uniform(.7,1.3),a=t*.12*s+ph,hx=LX+u*72*body*(1-.2*v),hy=T+v*H_,
    x=hx+cos(a)*spread*(1-cover)+cos(a*2.3)*10,y=hy+sin(a)*spread*.45*(1-cover)-(t>tout?(t-tout)*9*s:0)+sin(a*3)*7;draw(g,x,y,s,i,a)}}}
/* 361 Locust Strip: a locust cloud strips them down to the bones */
function m_locust(cx,t,c,d){const[sk,sx,sy]=skel_for(cx);if(t<24)stand7(cx,c,t>8?3:0,t>12?redTint(cx,.3):cx.L);else if(t<62)put(c,sk,sx,sy);else collapse_bones(cx,t-62,c,d,LX);
  if(t>=18&&t<30)e_dust(cx,(t-18)*4+4,c,d,[140,40,30]);c.fn(swarm9(cx,t,90,361,16,44,(g,x,y,s,i,a)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);inkEll(g,0,0,10,3.5,'#6a7a30',1);g.fillStyle='rgba(210,210,180,.6)';g.beginPath();g.ellipse(-1,-3,9,2.5,0,0,2*PI);g.fill();g.strokeStyle='#3a4018';g.lineWidth=1.2;g.beginPath();g.moveTo(2,2);g.lineTo(-6,8);g.stroke();g.restore()},800));
  cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[60,60,20,t<50?mn(50,t*2):mx(0,50-(t-50)*3)]))}
/* 372 Popcorn: they heat up, wobble and pop into a pile of popcorn */
function m_popcorn(cx,t,c,d){const im=cx.L,heat=mn(1,t/30),T=top7(cx);
  if(t<34)stand7(cx,c,heat*6,tint(im,[255,120,40],heat*.4));if(t<34&&t>10&&t%3===0)text(cx,'pop',22+heat*10,T+U(0,hgt7(cx)),[255,255,230]);
  if(t===34){const pc=memo7(cx,'pop',()=>{const s=cv(22,20),g=g2(s);g.fillStyle='#fffbe8';g.strokeStyle='#5a4a2a';g.lineWidth=1.5;for(const[x,y,r]of[[8,10,7],[14,8,6],[11,14,6]]){g.beginPath();g.arc(x,y,r,0,2*PI);g.fill();g.stroke()}g.fillStyle='#e8b040';g.fillRect(9,14,4,3);return s});
    for(let i=0;i<160;i++)cx.P.add(LX+U(-50,50),GY-U(0,im.height),U(-10,10),U(-16,-2),0,null,{img:pc,vr:U(-30,30)});bloodburst(cx.P,LX,GY-100,40,10,10);cx.shake=10;text(cx,'POPPED',50,T-60,[255,240,180])}
  if(t>40)c.fn(g=>{const R=Rng(372);for(let i=0;i<40;i++){const x=LX+R.uniform(-120,120),y=GY-6-R.uniform(0,30)*(1-abs(x-LX)/130);inkEll(g,x,y,8,7,'#fffbe8',1.5,'#5a4a2a')}})}
/* 383 UFO Beam: a saucer beams them up, then drops what's left */
function m_ufo(cx,t,c,d){const im=cx.L,T=top7(cx),ux=t<12?LX+600-(600)*(t/12):t<60?LX:LX-(t-60)*40,uy=T-200-(t>60?(t-60)*10:0),up=t>16?mn(T-uy+im.height,ipow(t-16,1.5)*2.2):0;
  c.fn(g=>{if(t>12&&t<46){const gr=g.createLinearGradient(0,uy,0,GY);gr.addColorStop(0,'rgba(150,255,150,.5)');gr.addColorStop(1,'rgba(150,255,150,.15)');g.fillStyle=gr;g.beginPath();g.moveTo(ux-40,uy+20);g.lineTo(ux+40,uy+20);g.lineTo(ux+130,GY);g.lineTo(ux-130,GY);g.fill()}});
  if(t<46){const s=t>16?mx(.2,1-(t-16)/40):1,img=memo7(cx,'uf'+fl(s*10),()=>resize(tint(im,[150,255,150],t>16?.3:0),mx(2,im.width*s),mx(2,im.height*s)));put(c,img,LX-img.width/2+sin(t*.3)*6,GY-img.height-up)}
  c.fn(g=>{g.save();g.translate(ux,uy);inkEll(g,0,6,150,30,'#8a9aa6',5);inkEll(g,0,-14,64,40,'rgba(150,220,255,.7)',4,'#0a0606',PI,2*PI);for(let i=0;i<7;i++){const x=-120+i*40,on=(fl(t/3)+i)%3===0;inkEll(g,x,16,7,7,on?'#ffe860':'#806020',2);if(on)glowC(g,x,16,22,[255,230,90],.6)}g.restore()});
  if(t===52){const sk=memo7(cx,'bones',()=>bonePiece(46));for(let i=0;i<6;i++)cx.P.add(LX+U(-30,30),uy+40,U(-2,2),U(2,5),0,null,{img:sk,vr:U(-20,20)});text(cx,'REJECTED',40,uy-80,[150,255,150])}if(t===16)text(cx,'*VWOOOM*',36,uy-80,[150,255,150])}
/* 395 Boxing Glove: a spring-loaded glove punches them clean off the screen */
function m_glove(cx,t,c,d){const im=cx.L,T=top7(cx),hy=T+hgt7(cx)*.3,ext=t<10?0:t<14?(t-10)/4:t<30?1:mx(0,1-(t-30)/8),gx=W+200-(W+200-(LX+60))*ext;
  if(t<14)stand7(cx,c);else if(t<44){const k=(t-14)/30,r=rot(redTint(cx,.2),-k*900,true);put(c,r,LX-r.width/2-k*1300,GY-im.height/2-r.height/2-sin(k*PI)*300)}
  c.fn(g=>{g.strokeStyle='#5a5e66';g.lineWidth=6;g.beginPath();for(let i=0;i<=10;i++)g.lineTo(gx+60+i*(W+400-gx)/10,hy+(i%2?-20:20));g.stroke();g.save();g.translate(gx,hy);inkEll(g,0,0,70,58,'#d8242a',5);inkEll(g,-30,-30,28,22,'#d8242a',4);inkRect(g,50,-34,40,68,'#f2f2f2',4);g.restore()});
  if(t===14){text(cx,'POW!',60,T-80,[255,240,90]);cx.shake=16;bloodburst(cx.P,LX+20,hy,100,16,10);for(const q of cx.P.p.slice(-100))q.vx=-abs(q.vx)-6}if(t===40)text(cx,'K.O.',40,GY-500,[255,255,255])}
/* 379 Trapdoor: a lever drops them through a trapdoor onto spikes */
function m_trapdoor(cx,t,c,d){const im=cx.L,h=im.height,open=t<12?0:mn(1,(t-12)/4),dy=t>12?mn(h+80,ipow(t-12,1.9)*1.6):0;
  c.fn(g=>{g.save();g.translate(WX+120,GY);inkRect(g,-6,-90,12,90,'#5a5e66',3);g.rotate(t<10?-.5:.5);inkRect(g,-4,-80,8,80,'#8a5a2a',2);inkEll(g,0,-84,10,10,'#c8242a',2);g.restore();
    inkRect(g,LX-140,GY,280,14,'#100808',0);if(open<1){for(const sd of[-1,1]){g.save();g.translate(LX+sd*140,GY);g.scale(sd,1);g.rotate(-open*PI/2*-1);inkRect(g,-140,-2,140,14,'#6a4a2a',3);g.restore()}}else{for(const sd of[-1,1])inkRect(g,LX+sd*140-7,GY,14,120,'#6a4a2a',3)}});
  if(dy<h+80)sink7(cx,c,dy,cx.L);if(t===10)text(cx,'*CLICK*',34,WX+120,[255,255,255]);if(t===26){text(cx,'*SHUNK*',44,GY-120,[255,220,200]);cx.shake=10;bloodburst(cx.P,LX,GY+4,100,12,16);for(const q of cx.P.p.slice(-100))q.vy=-abs(q.vy)}if(t>26&&t<50&&t%5===0)bloodburst(cx.P,LX+U(-80,80),GY,6,4,8)}
const B9=[[361,'Locust Strip','win',m_locust,0,1],
 [372,'Popcorn','special',m_popcorn,1,0],[379,'Trapdoor','win',m_trapdoor,0,0],[383,'UFO Beam','win',m_ufo,0,0],[395,'Boxing Glove','win',m_glove,0,0]];
for(const[n,nm,mv,fx,stay,props]of B9)reg(n,nm,mv,fx,{stay,props});
/* ---------- batch 10 (407-456): body horror, only the loser's own sprite + blood, glow, smoke, ash ---------- */
/* draw the sprite row by row; f(fr,y) -> [dx,dy,sx,alpha] with fr = 0 at top of body, 1 at feet; sx scales around the body's centre line */
function rowsD(cx,c,im,f,st=3,ox=0,oy=0,clipY=null){const b=bb7(cx),w=im.width,X=sx0(cx)+ox,Y=sy0(cx)+oy,y0=b[1],y1=b[3],H_=mx(1,y1-y0);
  c.fn(g=>{if(clipY!=null){g.save();g.beginPath();g.rect(-3000,-3000,8000,clipY+3000);g.clip()}for(let y=y0;y<y1;y+=st){const r=f((y-y0)/H_,y);if(!r)continue;const dx=r[0]||0,dy=r[1]||0,sx=r[2]==null?1:r[2],a=r[3]==null?1:r[3];if(a<=.01||sx<=.01)continue;const ww=w*sx;g.globalAlpha=mn(1,a);g.drawImage(im,0,y,w,st,X+cx.lax-cx.lax*sx+dx,Y+y+dy,ww,st+.6)}g.globalAlpha=1;if(clipY!=null)g.restore()})}
/* column version; f(fr,x) -> [dx,dy,sy,alpha], sy scales from the feet */
const bodyX=cx=>sx0(cx)+cx.lax, fracY=(cx,f)=>top7(cx)+hgt7(cx)*f;
function partBelow(cx,f){const b=bb7(cx),y=fl(b[1]+(b[3]-b[1])*f);return memo7(cx,'pb'+fl(f*100),()=>crop(cx.L,0,y,cx.L.width,cx.L.height))}
function partAbove(cx,f){const b=bb7(cx),y=fl(b[1]+(b[3]-b[1])*f);return memo7(cx,'pa'+fl(f*100),()=>crop(cx.L,0,0,cx.L.width,y))}
const pale10=(cx,k)=>memo7(cx,'pale'+fl(k*8),()=>lumMix(cx.L,[226,214,206],k*.75,.75));
function m_spaghetti(cx,t,c,d){const im=cx.L,k=mn(1,t/30);if(t<34){const img=memo7(cx,'sp'+fl(k*12),()=>resize(t>10?tint(im,[150,0,0],k*.35):im,mx(4,im.width*(1-k*.82)),mx(4,im.height*(1+k*3.2))));put(c,img,LX-img.width/2+sin(t*.5)*k*6,GY-img.height)}
  else{const bot=partBelow(cx,.8);put(c,bot,sx0(cx),sy0(cx)+bb7(cx)[1]+(bb7(cx)[3]-bb7(cx)[1])*.8);if(t===34){text(cx,'*TWANG*',44,GY-420,[255,230,220]);cx.shake=10}if(t>36&&t<64)for(let q=0;q<4;q++)cx.P.add(LX+U(-120,120),-20,U(-1,1),U(4,8),U(3,6))}gore_pool(d,LX,t,36,40,3,120)}
/* 409 Accordion: crushed down in folds, blood bursting at every fold */
function m_accordion(cx,t,c,d){const hits=[8,16,24,32],n=hits.filter(x=>t>=x).length,s=1-n*.2,im=n?redTint(cx,n*.08):cx.L,lay=cx.lay,b=bb7(cx);
  rowsD(cx,c,im,(fr,y)=>{const yy=lay-(lay-y)*s,fold=n?(fl(fr*(n*2+1))%2?1:-1)*n*7:0;return[fold,yy-y,1+n*.08,1]},2);
  for(const x of hits)if(t===x){bloodburst(cx.P,LX,GY-(b[3]-b[1])*s*.5,40,11,10);cx.shake=8}if(t===34)text(cx,'*CRUNCH*',44,GY-200,[255,230,220]);gore_pool(d,LX,t,8,60,3,120)}
/* 413 Mitosis: the body bulges, splits into two, and both halves burst */
function m_mitosis(cx,t,c,d){const im=cx.L,sep=t<14?0:mn(1,(t-14)/18);if(t<14){const k=t/14;rowsD(cx,c,im,fr=>[0,0,1+k*.45*sin(fr*PI),1],2)}
  else if(t<36){const a=memo7(cx,'mi',()=>fade(tint(im,[255,120,120],.2),.9)),dx=sep*120;put(c,a,sx0(cx)-dx,sy0(cx));put(c,a,sx0(cx)+dx,sy0(cx));c.fn(g=>{glowC(g,LX,fracY(cx,.5),70+dx,[200,30,40],.45*(1-sep*.6));g.strokeStyle='rgba(150,0,10,.8)';g.lineWidth=3;for(let i=0;i<6;i++){const y=fracY(cx,.15+i*.14);g.beginPath();g.moveTo(LX-dx,y);g.quadraticCurveTo(LX,y+sin(t*.4+i)*20,LX+dx,y);g.stroke()}})}
  if(t===36){for(const sd of[-1,1]){chunks(cx.P,im,sx0(cx)+sd*120,sy0(cx),8,10,14,12);bloodburst(cx.P,LX+sd*120,fracY(cx,.5),100,14,12)}cx.shake=14;text(cx,'*SPLIT*',46,top7(cx)-60,[255,200,200])}gore_pool(d,LX,t,36,60,4,150)}
/* 416 Rot Away: they rot green and the flesh sloughs off down to the bones */
function m_rot(cx,t,c,d){const k=mn(1,t/34),[sk,sx,sy]=skel_for(cx);if(t<28)stand7(cx,c,0,memo7(cx,'rot'+fl(k*8),()=>lumMix(cx.L,[90,110,50],k*.8,.45)));else if(t<60){put(c,sk,sx,sy);if(t<40)put(c,memo7(cx,'rotf'+fl((t-28)/3),()=>fade(lumMix(cx.L,[90,110,50],.8,.45),1-(t-28)/12)),sx0(cx),sy0(cx))}else collapse_bones(cx,t-60,c,d,LX);
  if(t>10&&t<44&&t%2===0)for(let q=0;q<3;q++)cx.P.add(bodyX(cx)+U(-45,45),fracY(cx,U(.1,.9)),U(-1,1),U(0,2),U(3,6),[90+U(0,30),100,50]);if(t>6&&t<60&&t%5===0)smoke(cx.P,bodyX(cx),fracY(cx,.3),1,[110,130,70],40);d.ellipse([LX-60-k*60,GY-6,LX+60+k*60,GY+12],[70,80,40,mn(230,t*8)])}
/* 417 Boil Over: blisters swell and boil all over the body until it bursts */
function m_boilover(cx,t,c,d){const k=mn(1,t/40),B=[[.12,0],[.3,1.7],[.45,3.1],[.6,.9],[.78,2.4],[.9,4]];if(t<44){const im=memo7(cx,'bo'+fl(k*6),()=>tint(cx.L,[255,70,50],k*.5));rowsD(cx,c,im,fr=>{let s=1;for(const[fb,ph]of B)s+=k*.3*mx(0,sin(t*.45+ph))*Math.exp(-ipow((fr-fb)/.05,2));return[0,0,s,1]},2);
    c.fn(g=>{const R=Rng(fl(t/2));for(let i=0;i<fl(4+k*10);i++)glowC(g,bodyX(cx)+R.uniform(-40,40),fracY(cx,R.uniform(.05,.95)),6+k*8,[255,150,120],.5)});if(t%2===0)cx.P.add(bodyX(cx)+U(-50,50),fracY(cx,U(0,1)),U(-.5,.5),U(-3,-1),U(4,8),[220,220,225],{life:20,g:0,kind:'smoke'})}
  else{if(t===44){text(cx,'*POP*',50,top7(cx)-50,[255,200,180]);cx.shake=12}e_explode(cx,t-44,c,d,null,8,10,14)}}
/* 423 Head Swell: the head swells to huge size and pops */
function m_headswell(cx,t,c,d){const k=mn(1,t/34),hf=.22;if(t<38){const im=memo7(cx,'hs'+fl(k*6),()=>tint(cx.L,[255,80,80],k*.4));rowsD(cx,c,im,fr=>fr<hf?[sin(t*1.5)*k*3,-(hf-fr)*hgt7(cx)*k*1.6,1+k*1.8*Math.sqrt(mx(0,1-fr/hf)),1]:[0,0,1,1],2);if(t>20)c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.06)-k*40,60+k*60,[255,60,60],.3))}
  else{const bot=partBelow(cx,hf),r=rot(bot,-mn(90,mx(0,t-46)*8),true);put(c,r,sx0(cx)-mn(40,mx(0,t-46)*4),GY-r.height);if(t<60&&t%2===0)cx.P.add(bodyX(cx),fracY(cx,hf),U(-3,3),U(-10,-5),U(4,7))}
  if(t===38){bloodburst(cx.P,bodyX(cx),fracY(cx,.05)-40,180,18,14);cx.shake=14;text(cx,'*POP*',56,top7(cx)-80,[255,200,200])}gore_pool(d,LX,t,38,60,3,130)}
/* 424 Belly Bloat: the belly balloons out and bursts open */
function m_bellybloat(cx,t,c,d){const k=mn(1,t/36);if(t<40){const im=memo7(cx,'bl'+fl(k*6),()=>tint(cx.L,[255,110,110],k*.3));rowsD(cx,c,im,fr=>[sin(t*.9)*k*2,0,1+k*1.9*Math.exp(-ipow((fr-.5)/.16,2)),1],2)}
  else{if(t===40){text(cx,'*BLORT*',48,top7(cx)-50,[255,200,180]);cx.shake=14;bloodburst(cx.P,bodyX(cx),fracY(cx,.5),200,20,10)}e_explode(cx,t-40,c,d,null,8,10,16)}}
/* 426 Floor Pull: something below stretches them down through the floor */
function m_floorpull(cx,t,c,d){const k=mn(1,t/26),im=t>8?redTint(cx,.15):cx.L,b=bb7(cx),down=t>26?ipow(t-26,1.7)*1.6:0;
  c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3000);g.clip();const sy=1+k*2.4,top=top7(cx)+down,hh=hgt7(cx)*sy;g.drawImage(im,0,b[1],im.width,b[3]-b[1],sx0(cx)+sin(t*.4)*k*4,top,im.width,hh);g.restore()});
  if(t>6&&t<50&&t%2===0)bloodburst(cx.P,LX+U(-50,50),GY-4,6,6,6);if(t===14)text(cx,'*SHLUURP*',40,top7(cx)-50,[255,220,220]);gore_pool(d,LX,t,6,50,3,120)}
/* 431 Static: their body breaks up into TV static and blinks out */
function m_static(cx,t,c,d){const k=mn(1,t/40),grey=memo7(cx,'stg',()=>lumMix(cx.L,[180,180,180],.85,.9));if(t<46)rowsD(cx,c,(t%4<2&&k>.3)?grey:cx.L,(fr,y)=>{const R=Rng(fl(y/3)*131+t);const j=R.uniform(-1,1)*k*k*60;return R.uniform(0,1)<k*.5?null:[j,0,1,1-(t>38?(t-38)/8:0)]},3);
  else if(t<52)c.fn(g=>{g.fillStyle='rgba(255,255,255,.9)';g.fillRect(LX-mx(2,90-(t-46)*15),fracY(cx,.5),mx(4,180-(t-46)*30),3)});if(t>20&&t<46&&t%3===0)bloodburst(cx.P,bodyX(cx)+U(-40,40),fracY(cx,U(0,1)),6,4,4);if(t===46)text(cx,'NO SIGNAL',40,top7(cx)-50,[220,220,220])}
/* 432 Offset: a perfect cut down the middle, one half slides up and the other slides down */
function m_offset(cx,t,c,d){const b=bb7(cx),cut=fl(cx.lax),L_=memo7(cx,'ofl',()=>crop(cx.L,0,0,cut,cx.L.height)),Rr=memo7(cx,'ofr',()=>crop(cx.L,cut,0,cx.L.width,cx.L.height)),u=t<10?0:mn(1,(t-10)/16),fall=t>34?ipow(t-34,1.7)*1.4:0;
  if(t<6){stand7(cx,c);return}c.fn(g=>{if(t<10){g.strokeStyle='rgba(220,0,0,.9)';g.lineWidth=2;g.beginPath();g.moveTo(bodyX(cx),top7(cx));g.lineTo(bodyX(cx),GY);g.stroke()}});
  const upL=mn(u*90,90)-mn(fall,GY),downR=mn(u*90,90);put(c,L_,sx0(cx)-u*10,sy0(cx)-u*90+fall*1.1);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3000);g.clip();g.drawImage(Rr,sx0(cx)+cut+u*10,sy0(cx)+downR+fall*.6);g.restore()});if(t>8&&t<40&&t%2===0)bloodburst(cx.P,bodyX(cx),fracY(cx,U(0,1)),8,5,4);if(t===12){cx.shake=8;text(cx,'*SHHK*',40,top7(cx)-50,[255,230,220])}gore_pool(d,LX,t,12,40,3,110)}
/* 433 Blood Rise: all their blood rises out of them into the sky, leaving a pale husk that falls to bones */
function m_bloodrise(cx,t,c,d){const k=mn(1,t/40),[sk,sx,sy]=skel_for(cx);if(t<44)stand7(cx,c,k>.5?1:0,pale10(cx,k),0,-mn(30,t));else if(t<56)put(c,sk,sx,sy);else collapse_bones(cx,t-56,c,d,LX);
  if(t>=44&&t<52)put(c,memo7(cx,'brf'+(t-44),()=>fade(pale10(cx,1),1-(t-44)/8)),sx0(cx),sy0(cx)-30);if(t<46)for(let q=0;q<5;q++)cx.P.add(bodyX(cx)+U(-45,45),fracY(cx,U(0,1))-mn(30,t),U(-.5,.5),U(-4,-1),U(3,6),null,{g:-.25});
  if(t===12)text(cx,'*hhhhhh*',34,top7(cx)-50,[255,200,200]);cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[120,0,0,mn(40,t)]))}
/* 434 Heart Burst: the heart glows through the chest, beats faster and faster, then bursts out */
function m_heartburst(cx,t,c,d){const hy=fracY(cx,.32),hx=bodyX(cx)+8,per=mx(4,16-t*.3),beat=t<40?mx(0,1-((t%per)/per)*3):0,sw=t<40?1+beat*.08:1;
  if(t<40){const im=memo7(cx,'hb'+fl(t/8),()=>tint(cx.L,[255,90,90],t/120));rowsD(cx,c,im,fr=>[0,0,1+beat*.12*Math.exp(-ipow((fr-.32)/.12,2)),1],2);c.fn(g=>{glowC(g,hx,hy,40+beat*40+t,[255,30,40],.4+beat*.5);glowC(g,hx,hy,14+beat*10,[255,180,180],.6+beat*.4)})}
  else e_explode(cx,t-40,c,d,null,8,10,16);if(t===40){bloodburst(cx.P,hx,hy,200,20,10);cx.shake=14;text(cx,'*THUMP*',48,top7(cx)-50,[255,160,160])}if(t<40&&t%fl(per)===0)cx.shake=3}
/* 435 Light Burst: cracks of light split across them, beams shoot out, they explode into ash */
function m_lightburst(cx,t,c,d){const k=mn(1,t/34),R=Rng(435),cr=[];for(let i=0;i<10;i++){const a=R.uniform(0,6.28);cr.push([a,R.uniform(.3,1),R.uniform(0,.6)])}
  if(t<38){stand7(cx,c,t>24?2:0,memo7(cx,'lb'+fl(k*5),()=>lumMix(cx.L,[255,250,220],k*.35,.8)));c.fn(g=>{const cx_=bodyX(cx),cy_=fracY(cx,.38);for(const[a,len,t0]of cr){const kk=clamp((k-t0)/(1-t0),0,1);if(kk<=0)continue;const ex=cx_+cos(a)*70*len*kk,ey=cy_+sin(a)*170*len*kk;g.strokeStyle='rgba(255,250,220,.95)';g.lineWidth=3;g.beginPath();g.moveTo(cx_,cy_);g.lineTo((cx_+ex)/2+sin(a*5)*8,(cy_+ey)/2);g.lineTo(ex,ey);g.stroke();
    if(kk>.7){const bl=(kk-.7)/.3;g.fillStyle=`rgba(255,250,210,${.25*bl})`;g.beginPath();g.moveTo(ex,ey);g.lineTo(ex+cos(a)*600-sin(a)*30*bl,ey+sin(a)*600+cos(a)*30*bl);g.lineTo(ex+cos(a)*600+sin(a)*30*bl,ey+sin(a)*600-cos(a)*30*bl);g.fill()}}glowC(g,cx_,cy_,60+k*120,[255,250,210],.5*k)})}
  else e_dust(cx,(t-38)*2+8,c,d,[60,55,50]);if(t===38){cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[255,255,240,230]));cx.shake=12}}
/* 437 Freeze-Dry: frozen, then freeze-dried to white powder that blows away like snow */
function m_freezedry(cx,t,c,d){if(t<28)e_freeze(cx,t,c,d);else if(t<40)put(c,memo7(cx,'fdw'+fl((t-28)/3),()=>lumMix(iceOf(cx.L,[150,210,255]),[245,248,255],(t-28)/12,.9)),sx0(cx),sy0(cx));else{const wh=memo7(cx,'fdw4',()=>lumMix(iceOf(cx.L,[150,210,255]),[245,248,255],1,.9));if(t<44)put(c,wh,sx0(cx),sy0(cx));if(t===44)for(let q=0;q<220;q++)cx.P.add(sx0(cx)+cx.lax+U(-50,50),fracY(cx,U(0,1)),U(2,9),U(-3,1),U(1.5,3.5),[245,248,255],{life:RI(40,70),kind:'spark',g:.03})}
  if(t===40)text(cx,'*CRACKLE*',36,top7(cx)-50,[230,240,255])}
/* 438 Flesh Cube: crushed by an invisible force into a cube of flesh that drops and splats */
function m_fleshcube(cx,t,c,d){const im=cx.L,k=mn(1,t/28),cs=150,w=im.width+(cs-im.width)*k,h=im.height+(cs-im.height)*k,wob=t<30?sin(t*.9)*(1-k)*8:0;
  if(t<36){const img=memo7(cx,'fc'+fl(k*10),()=>resize(tint(im,[150,10,20],k*.55),mx(4,w),mx(4,h)));put(c,img,LX-img.width/2+wob,GY-img.height-(t>28?(t-28)*12:0))}else if(t<40){const img=memo7(cx,'fc10',()=>resize(tint(im,[150,10,20],.55),cs,cs));put(c,img,LX-cs/2,GY-cs-(40-t)*20)}else{const img=memo7(cx,'fcs',()=>resize(tint(im,[150,10,20],.6),cs*1.8,cs*.4));put(c,img,LX-img.width/2,GY-img.height)}
  if(t%6===0&&t<30){bloodburst(cx.P,LX,GY-h*.5,16,9,6);cx.shake=4}if(t===40){bloodburst(cx.P,LX,GY-20,120,16,8);cx.shake=14;text(cx,'*SPLAT*',50,GY-220,[255,200,200])}gore_pool(d,LX,t,10,60,3,140)}
/* 439 Rubber Snap: stretched out sideways like rubber, then snapped back so hard they burst */
function m_rubber(cx,t,c,d){const im=cx.L,ph=t<20?t/20:t<26?1-(t-20)/6*1.7:-.7+Math.sin((t-26)*.8)*.7*Math.exp(-(t-26)*.06),sx=mx(.2,1+ph*1.6),sy=mx(.35,1-ph*.4);
  if(t<40){const img=memo7(cx,'rb'+fl(sx*10)+'_'+fl(sy*10),()=>resize(t>20?tint(im,[255,90,90],.2):im,mx(4,im.width*sx),mx(4,im.height*sy)));put(c,img,LX-img.width/2,GY-img.height)}else e_explode(cx,t-40,c,d,null,8,10,16);
  if(t===20){text(cx,'*TWANG*',46,GY-cx.lay-40,[255,240,220]);cx.shake=10}if(t===40){bloodburst(cx.P,LX,GY-cx.lay*.5,160,18,10);cx.shake=14}}
/* 446 Band Fling: they break into bands from the feet up, each one flung off spinning */
function m_bandfling(cx,t,c,d){const N=8,b=bb7(cx),bands=memo7(cx,'bf',()=>{const o=[];for(let i=0;i<N;i++){const y0=fl(b[1]+(b[3]-b[1])*i/N),y1=fl(b[1]+(b[3]-b[1])*(i+1)/N);o.push([crop(cx.L,0,y0,cx.L.width,y1),y0])}return o});
  c.fn(g=>{for(let i=0;i<N;i++){const[pc,y0]=bands[i],dl=(N-1-i)*3+6,u=mx(0,t-dl),dir=i%2?1:-1,x=sx0(cx)+dir*u*14,y=sy0(cx)+y0-u*6+.5*.9*u*u*.5,a=dir*u*.12;if(y>GY+200)continue;g.save();g.translate(x+cx.lax,y+pc.height/2);g.rotate(a);g.drawImage(pc,-cx.lax,-pc.height/2);g.restore()}});
  for(let i=0;i<N;i++)if(t===(N-1-i)*3+6){bloodburst(cx.P,bodyX(cx),top7(cx)+hgt7(cx)*(i+.5)/N,20,9,8);cx.shake=4}gore_pool(d,LX,t,6,60,3,130)}
/* 449 Vaporize: they glow white hot and vanish in a flash, leaving only a scorched shadow */
function m_vapor(cx,t,c,d){const k=mn(1,t/32),wh=memo7(cx,'vw'+fl(k*8),()=>lumMix(cx.L,[255,255,240],k*.95,.95)),scorch=memo7(cx,'vs',()=>resize(tint(cx.L,[12,8,6],1),cx.L.width*1.25,cx.L.height*.12));
  if(t<36){stand7(cx,c,k>.5?2:0,wh);c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.5),100+k*200,[255,250,220],.2+k*.6))}if(t===36){cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[255,255,245,255]));cx.shake=12}
  if(t>=36){c.fn(g=>{g.globalAlpha=.85;g.drawImage(scorch,LX-scorch.width/2,GY-scorch.height+4);g.globalAlpha=1});if(t<70&&t%2===0)smoke(cx.P,LX+U(-60,60),GY-10,1,[200,200,205],60)}if(t<36&&t%2===0)cx.P.add(bodyX(cx)+U(-50,50),fracY(cx,U(0,1)),U(-.5,.5),U(-4,-2),U(5,9),[230,230,235],{life:24,g:0,kind:'smoke'});if(t===44)text(cx,'*VAPORIZED*',40,GY-200,[255,240,200])}
/* 451 Smoke Away: they turn to smoke from the feet up and drift away */
function m_smokeaway(cx,t,c,d){const k=t<8?0:(t-8)/40;rowsD(cx,c,t>8?memo7(cx,'sm',()=>lumMix(cx.L,[90,90,95],.5,.6)):cx.L,fr=>{const u=k*1.3-(1-fr);return u>0?[sin(fr*12+t*.3)*u*30,-u*80,1+u*.6,mx(0,1-u*2)]:[0,0,1,1]},2);
  if(t>8&&t<60)for(let q=0;q<3;q++)cx.P.add(bodyX(cx)+U(-45,45),fracY(cx,mx(0,1-k*1.3)+U(-.05,.05)),U(-1,1),U(-3,-1),U(8,16),[100,100,108],{life:RI(30,50),g:0,kind:'smoke'})}
/* 453 Shockwave Tear: rings of force ripple up through them, the third one tears them apart */
function m_shockwave(cx,t,c,d){const P=[4,16,28];if(t<36){rowsD(cx,c,t>16?redTint(cx,.2):cx.L,fr=>{let s=1,dx=0;for(const p of P){const pos=1-(t-p)/12;if(t<p||pos<-.2)continue;const gss=Math.exp(-ipow((fr-pos)/.06,2));s+=gss*(.35+P.indexOf(p)*.25);dx+=gss*sin(t)*6}return[dx,0,s,1]},2);c.fn(g=>{for(const p of P){const pos=1-(t-p)/12;if(t<p||pos<0)continue;g.strokeStyle=`rgba(255,240,230,${.7})`;g.lineWidth=3;g.beginPath();g.ellipse(bodyX(cx),fracY(cx,pos),90,14,0,0,2*PI);g.stroke()}})}
  else e_explode(cx,t-36,c,d,null,4,8,16);for(const p of P)if(t===p){cx.shake=6;bloodburst(cx.P,bodyX(cx),GY-10,10,8,6)}if(t===36){cx.shake=14;bloodburst(cx.P,bodyX(cx),fracY(cx,.5),140,16,10)}}
/* 454 Negative: their colours invert and flicker, then they implode into a point */
function m_negative(cx,t,c,d){const inv=memo7(cx,'inv',()=>{const s=cv(cx.L.width,cx.L.height),g=g2(s);g.filter='invert(1) hue-rotate(180deg)';g.drawImage(cx.L,0,0);return s});
  if(t<34){const on=t>6&&(t%6<3||t>24);stand7(cx,c,t>24?2:0,on?inv:cx.L);if(t>24)cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[0,0,0,60]))}else{const save=cx.L;cx.L=inv;e_implode(cx,t-34,c,d);cx.L=save}if(t===34){cx.shake=10;text(cx,'*VWUMP*',44,top7(cx)-50,[220,220,255])}}
/* 455 Sinew Snap: they are pulled apart at the waist, raw sinew stretching until it snaps */
function m_sinew(cx,t,c,d){const b=bb7(cx),wf=.5,top=partAbove(cx,wf),bot=partBelow(cx,wf),wy=sy0(cx)+b[1]+(b[3]-b[1])*wf,k=t<8?0:mn(1,(t-8)/24),gap=k*150,snap=t>=34,fly=snap?ipow(t-34,1.6)*3:0;
  put(c,bot,sx0(cx),wy+(snap?0:0));if(t>=40){}c.fn(g=>{const ty=wy-gap-fly;g.save();g.translate(bodyX(cx),ty);g.rotate(snap?(t-34)*.08:0);g.drawImage(top,-cx.lax,-(wy-sy0(cx)));g.restore();
    if(!snap&&gap>2){const R=Rng(455);for(let i=0;i<9;i++){const x0=bodyX(cx)+R.uniform(-40,40),x1=bodyX(cx)+R.uniform(-30,30),w=R.uniform(2,6)*(1-k*.6);g.strokeStyle=i%3?'rgba(170,20,30,.95)':'rgba(230,200,190,.9)';g.lineWidth=w;g.beginPath();g.moveTo(x0,wy+4);g.quadraticCurveTo((x0+x1)/2+sin(t*.6+i)*8,wy-gap/2,x1,wy-gap-2);g.stroke()}}});
  if(t>8&&t<34&&t%3===0)cx.P.add(bodyX(cx)+U(-30,30),wy-gap*.5,U(-1,1),U(0,2),U(3,5));if(t===34){bloodburst(cx.P,bodyX(cx),wy-gap*.5,160,14,12);cx.shake=14;text(cx,'*SNAP*',52,wy-gap-120,[255,200,200])}gore_pool(d,LX,t,10,60,3,140)}
const B10=[[408,'Spaghettify','special',m_spaghetti,1,0],[409,'Accordion','special',m_accordion,1,0],[413,'Mitosis','special',m_mitosis,1,0],[416,'Rot Away','special',m_rot,1,0],
 [417,'Boil Over','special',m_boilover,1,0],[423,'Head Swell','special',m_headswell,1,0],[424,'Belly Bloat','special',m_bellybloat,1,0],[426,'Floor Pull','special',m_floorpull,1,0],
 [431,'Static','special',m_static,1,0],
 [432,'Offset','special',m_offset,1,0],[433,'Blood Rise','special',m_bloodrise,1,1],[434,'Heart Burst','special',m_heartburst,1,0],[435,'Light Burst','special',m_lightburst,1,0],[437,'Freeze-Dry','special',m_freezedry,1,0],[438,'Flesh Cube','special',m_fleshcube,1,0],[439,'Rubber Snap','special',m_rubber,1,0],[446,'Band Fling','special',m_bandfling,1,0],
 [449,'Vaporize','special',m_vapor,1,0],[451,'Smoke Away','special',m_smokeaway,1,0],
 [453,'Shockwave Tear','special',m_shockwave,1,0],[454,'Negative','special',m_negative,1,0],[455,'Sinew Snap','special',m_sinew,1,0]];
for(const[n,nm,mv,fx,stay,props]of B10)reg(n,nm,mv,fx,{stay,props});
/* ---------- batch 11 (457-506): lightning, fire, ice, guts, bones and ash. The insides come from the game's own painted gore pile, never drawn shapes ---------- */
let GUTSOL=null,GIBL=null,ICYG=null,GUTG=null;
/* wet, red grade so the painted pile reads as fresh meat at fighter size */
const wetG=im=>mapPix(im,(i,x,y,D)=>{const r=D[i],g=D[i+1],b=D[i+2],l=(r+g+b)/3;D[i]=(l+(r-l)*1.5+12)*.93;D[i+1]=(l+(g-l)*1.3-14)*.9;D[i+2]=(l+(b-l)*1.3-8)*.9});
function GUTS(){if(GUTG)return GUTG;const s=prop('gutpile2',{w:420,raw:1});if(s.width<20)return s;GUTG=s;return GUTG}
/* the solid middle of the painted gut pile: used as the texture for every opened body */
function gutSolid(){if(GUTSOL)return GUTSOL;const s=GUTS();if(s.width<20)return s;GUTSOL=crop(s,s.width*.22,s.height*.36,s.width*.78,s.height*.74);return GUTSOL}
/* small torn pieces of that painting, flung as gore */
function gibs(){if(GIBL)return GIBL;const s=gutSolid();if(s.width<20)return[];const R=Rng(4571),l=[];
  for(let i=0;i<22;i++){const z=fl(R.uniform(28,62)),x=fl(R.uniform(0,s.width-z)),y=fl(R.uniform(0,s.height-z)),o=cv(z,z),g=g2(o);g.beginPath();
    for(let k=0;k<11;k++){const a=k/11*2*PI,r=z*.5*R.uniform(.55,.98),px=z/2+cos(a)*r,py=z/2+sin(a)*r;if(k)g.lineTo(px,py);else g.moveTo(px,py)}
    g.closePath();g.save();g.clip();g.drawImage(s,-x,-y);g.restore();g.lineWidth=2;g.strokeStyle='rgba(35,4,6,.85)';g.stroke();l.push(o)}const OR=['organ_kidney','organ_liver','organ_gut1','organ_gut2','organ_gutbone'];for(let r=0;r<2;r++)for(const n of OR){const p=prop(n,{h:90,raw:1});if(p.width<4)continue;const h=fl(R.uniform(40,62));l.push(resize(p,p.width*h/p.height,h))}GIBL=l;return l}
function icyGibs(){if(ICYG)return ICYG;const G=gibs();if(!G.length)return[];ICYG=G.map(im=>lumMix(im,[175,215,255],.75,.55));return ICYG}
function gibOut(cx,x,y,n,sp=10,up=12,icy=false){FS(icy?'ice':'gib',mn(1,.5+n/30));const G=icy?icyGibs():gibs();if(!G.length)return;for(let i=0;i<n;i++)cx.P.add(x+U(-14,14),y+U(-14,14),U(-sp,sp),U(-up,-1),0,null,{img:G[RI(0,G.length-1)],vr:U(-25,25)})}
/* a heap of guts on the floor, growing with k */
function gutPile(c,x,k,w=200,im=null){const p=im||GUTS();if(p.width<20||k<=0)return;if(CUR&&!CUR.st._gp){CUR.st._gp=1;FS('gut')}const ww=w*(.55+.45*k),hh=p.height*w/p.width*k;c.fn(g=>g.drawImage(p,x-ww/2,GY-hh+8,ww,hh))}
/* the whole body as raw flesh: the sprite's own shape and ink, filled with the gore painting */
function fleshOf(cx,im=cx.L,key='fl'){return memo7(cx,key,()=>{const o=copy(im),g=g2(o),b=bb7(cx),T=gutSolid(),w=b[2]-b[0],h=b[3]-b[1];g.globalCompositeOperation='source-atop';
  g.drawImage(T,b[0]-8,b[1],w+16,h*.52);g.drawImage(T,b[0]-8,b[1]+h*.48,w+16,h*.52);g.globalCompositeOperation='multiply';g.globalAlpha=.5;g.drawImage(im,0,0);return o})}
/* charred skin; cracks of embers glow through while it is still hot */
const vein=(x,y)=>abs(sin(x*.19+sin(y*.11)*2.2)+sin(y*.15+sin(x*.07)*1.8));
function charOf(cx,k,hot=1,im=cx.L,key=''){const q=fl(clamp(k,0,1)*6),hq=fl(hot*4);return memo7(cx,'ch'+key+q+'_'+hq,()=>{const kk=q/6,hh=hq/4;return mapPix(im,(i,x,y,D)=>{const l=(D[i]+D[i+1]+D[i+2])/3;
  D[i]=D[i]*(1-kk)+(30+l*.12)*kk;D[i+1]=D[i+1]*(1-kk)+(22+l*.1)*kk;D[i+2]=D[i+2]*(1-kk)+(18+l*.08)*kk;if(hh>0&&kk>.3){const v=vein(x,y);if(v<.16*kk){const e=(1-v/(.16*kk))*hh;D[i]+=(255-D[i])*e;D[i+1]+=(130-D[i+1])*e;D[i+2]+=(30-D[i+2])*e}}})})}
/* glowing cracks on unburnt skin */
function veinsOf(cx,k){const q=fl(clamp(k,0,1)*6);return memo7(cx,'vn'+q,()=>{const kk=q/6;return mapPix(cx.L,(i,x,y,D)=>{const v=vein(x,y);if(v<.2*kk){const e=1-v/(.2*kk);D[i]+=(255-D[i])*e;D[i+1]+=(150-D[i+1])*e;D[i+2]+=(50-D[i+2])*e*.5}})})}
const ashOf=(cx,col=[128,124,120])=>memo7(cx,'ash'+col[0],()=>lumMix(cx.L,col,1,.4));
function ashHeap(c,cx,k,col=[128,124,120]){if(k<=0)return;const a=memo7(cx,'ah'+col[0],()=>{const b=bb7(cx),cr=crop(ashOf(cx,col),b[0],b[1],b[2],b[3]);return resize(cr,(b[2]-b[0])*1.6,mx(10,(b[3]-b[1])*.12))});
  c.fn(g=>g.drawImage(a,bodyX(cx)-a.width/2,GY-a.height*k+6,a.width,a.height*k))}
/* a band of guts painted on a cut edge of any picture (used by the older cut fatalities too) */
function gutEdge(im,mode,v,side,bw=10,seed=3){const T=gutSolid();if(T.width<20)return im;const g=g2(im),w=im.width,h=im.height,R=Rng(seed),N=18,L=mode==='v'?h:w;g.save();g.beginPath();
  if(mode==='v'){const s=side==='L'?-1:1;g.moveTo(v,0);for(let i=0;i<=N;i++)g.lineTo(v+s*bw*R.uniform(.45,1),i/N*L);g.lineTo(v,h)}else{const s=side==='T'?-1:1;g.moveTo(0,v);for(let i=0;i<=N;i++)g.lineTo(i/N*L,v+s*bw*R.uniform(.45,1));g.lineTo(w,v)}
  g.closePath();g.clip();g.globalCompositeOperation='source-atop';if(mode==='v'){g.drawImage(T,v-bw*1.5,0,bw*3,h*.5);g.drawImage(T,v-bw*1.5,h*.5,bw*3,h*.5)}else g.drawImage(T,0,v-bw*1.5,w,bw*3);g.restore();return im}
/* the same along a slanted cut y = y0 + (x - x0) * ang; dir -1 paints the piece above the line, 1 the piece below */
function gutDiag(im,y0,x0,ang,dir,bw=11){const T=gutSolid();if(T.width<20)return im;const g=g2(im),w=im.width,R=Rng(17),N=18;g.save();g.beginPath();g.moveTo(0,y0+(0-x0)*ang);g.lineTo(w,y0+(w-x0)*ang);
  for(let i=N;i>=0;i--){const x=i/N*w;g.lineTo(x,y0+(x-x0)*ang+dir*bw*R.uniform(.45,1))}g.closePath();g.clip();g.globalCompositeOperation='source-atop';g.drawImage(T,0,y0-abs(ang)*w-bw*2,w,abs(ang)*w*2+bw*4);g.restore();return im}
/* real bones cut from the painted skeleton, for every flying bone */
let RBONE=null;const RBC=new Map();
function realBone(sz){if(!RBONE){const s=prop('skeleton',{h:420,raw:1});if(s.width<20)return null;RBONE=[[.18,.5,.4,.71],[.58,.5,.8,.71],[.2,.71,.42,.92],[.58,.71,.78,.92],[.05,.19,.22,.38],[.8,.19,.97,.38],[.02,.37,.2,.52],[.82,.37,1,.52]].map(([a,b,c,e])=>{const p=crop(s,s.width*a,s.height*b,s.width*c,s.height*e);return layIm(p.width&&p.height?crop(p,...(bbox(p)||[0,0,p.width,p.height])):p,1)})}
  const k=(sz|0)%8+'|'+(sz|0);let im=RBC.get(k);if(im)return im;const src=RBONE[(sz|0)%8],L=sz*1.7;im=resize(src,L,src.height*L/src.width);RBC.set(k,im);return im}
/* the painted bloody skeleton, sized and placed like the body */
function skelR(cx){const bb=bbox(cx.L)||[0,0,cx.L.width,cx.L.height],h=bb[3]-bb[1],sk=prop('skeleton',{h:fl(h),raw:1});return[sk,LX-cx.lax+(bb[0]+bb[2])/2-sk.width/2,GY-cx.lay+bb[1]]}
const ivorySkel=cx=>memo7(cx,'isk',()=>{const[sk]=skelR(cx);return lumMix(sk,[232,222,200],.4,.75)});
const charSkel=cx=>memo7(cx,'csk',()=>{const[sk]=skelR(cx);return lumMix(sk,[62,50,42],.7,.55)});
const bloodSkel=cx=>memo7(cx,'bsk',()=>{const[sk]=skelR(cx);return tint(sk,[120,6,10],.12)});
/* fire is drawn additively so it glows over the body instead of hiding it like a wall */
function fireL(c,x,y0,h,w,t,n=40,fv=1,col=null,seed=0){if(fv<=0)return;flames(c,x,y0,h,w,t,n,fv,col,seed)}
const withL=(cx,im,f)=>{const s=cx.L;cx.L=im;f();cx.L=s};
const ember=(cx,x,y,n=1)=>{for(let q=0;q<n;q++)cx.P.add(x+U(-6,6),y+U(-6,6),U(-1.2,1.2),U(-3.5,-1),U(1.5,2.6),[255,U(110,180),40],{life:RI(14,32),kind:'spark',g:-.03})};
const ashFlakes=(cx,n,col=[95,92,90])=>{for(let q=0;q<n;q++)cx.P.add(bodyX(cx)+U(-50,50),fracY(cx,U(0,1)),U(-1.5,1.5),U(-2,.5),U(1.5,3.5),col,{life:RI(30,60),kind:'dust',g:.07})};
const flashS=(cx,col,a)=>cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[...col,a]));
/* any picture standing at (x,y) toppling around a point on the floor: dir 1 falls away from the winner */
function topple(c,im,x,y,px,ang,dir=1){if(CUR&&ang>=PI/2*.96){const k='_tp'+fl(px);if(!CUR.st[k]){CUR.st[k]=1;FS('fall')}}c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+6+3000);g.clip();g.translate(px,GY);g.rotate(dir*ang);g.drawImage(im,x-px,y-GY);g.restore()})}
const tang=(u,sp=.0045)=>mn(PI/2*.97,u>0?u*u*sp:0);
const pivot=(cx,dir)=>{const b=bb7(cx);return bodyX(cx)+dir*(b[2]-b[0])*.32};
/* any picture crumbling to dust from the top down */
function crumble(cx,c,im,x,y,t,dur=40,col=[90,86,82],key='cr'){if(t===0){FS('wsoft');FS('rumble',.5)}const w=im.width,h=im.height,th=t/dur;if(th>=1.02)return;
  const N=memo7(cx,key+'n',()=>{const r=noise(w,h,5);for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)r[yy*w+xx]=r[yy*w+xx]*.3+(yy/h)*.7;return r});
  put(c,mapPix(im,(i,xx,yy,D)=>{if(N[yy*w+xx]<th)D[i+3]=0}),x,y);const bb=bbox(im)||[0,0,w,h],ey=y+h*mn(1,th);
  if(th<1&&ey>y+bb[1])for(let q=0;q<5;q++)cx.P.add(x+(bb[0]+bb[2])/2+U(-(bb[2]-bb[0])*.4,(bb[2]-bb[0])*.4),ey+U(-6,6),U(-1.5,1.5),U(-1.5,.5),U(2,4),col,{life:RI(30,50),kind:'dust',g:.12})}
/* tear the sprite along a ragged line; both parts keep the sprite's size and get a band of guts on the torn edge */
function tearTB(cx,f,key='w',im=cx.L,tex=null,sl=0){return memo7(cx,'tt'+key,()=>{const b=bb7(cx),yc=b[1]+(b[3]-b[1])*f,xm=(b[0]+b[2])/2,R=Rng(fl(f*1000)+7),N=16,pts=[];for(let i=0;i<=N;i++)pts.push([i/N*im.width,yc+(i/N*im.width-xm)*sl+R.uniform(-9,9)]);
  const T=tex||gutSolid(),bw=mx(10,(b[3]-b[1])*.06);
  const mk=up=>{const o=cv(im.width,im.height),g=g2(o),e=up?-2:im.height+2;g.save();g.beginPath();g.moveTo(-2,e);for(const p of pts)g.lineTo(p[0],p[1]);g.lineTo(im.width+2,e);g.closePath();g.clip();g.drawImage(im,0,0);g.restore();
    g.save();g.globalCompositeOperation='source-atop';g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts)g.lineTo(p[0],p[1]);for(let i=N;i>=0;i--)g.lineTo(pts[i][0],pts[i][1]+(up?-1:1)*bw*(.6+.4*sin(i*1.7)));g.closePath();g.clip();
    const ex=abs(sl)*im.width*.5;g.drawImage(T,b[0]-10,yc-bw*1.4-ex,b[2]-b[0]+20,bw*2.8+ex*2);g.restore();g.save();g.globalCompositeOperation='source-atop';g.strokeStyle='rgba(70,0,6,.9)';g.lineWidth=3;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.restore();return o};
  return[mk(true),mk(false),yc]})}
function tearLR(cx,key='v',im=cx.L,tex=null){return memo7(cx,'tl'+key,()=>{const b=bb7(cx),xc=(b[0]+b[2])/2,R=Rng(733),N=18,pts=[];for(let i=0;i<=N;i++)pts.push([xc+R.uniform(-7,7),i/N*im.height]);
  const T=tex||gutSolid(),bw=mx(9,(b[2]-b[0])*.1);
  const mk=lf=>{const o=cv(im.width,im.height),g=g2(o),e=lf?-2:im.width+2;g.save();g.beginPath();g.moveTo(e,-2);for(const p of pts)g.lineTo(p[0],p[1]);g.lineTo(e,im.height+2);g.closePath();g.clip();g.drawImage(im,0,0);g.restore();
    g.save();g.globalCompositeOperation='source-atop';g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts)g.lineTo(p[0],p[1]);for(let i=N;i>=0;i--)g.lineTo(pts[i][0]+(lf?-1:1)*bw*(.6+.4*sin(i*1.3)),pts[i][1]);g.closePath();g.clip();
    g.drawImage(T,xc-bw*1.4,b[1],bw*2.8,(b[3]-b[1])*.5);g.drawImage(T,xc-bw*1.4,b[1]+(b[3]-b[1])*.5,bw*2.8,(b[3]-b[1])*.5);g.restore();
    g.save();g.globalCompositeOperation='source-atop';g.strokeStyle='rgba(70,0,6,.9)';g.lineWidth=3;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.restore();return o};
  return[mk(true),mk(false),xc]})}
/* ragged holes torn in the body, showing guts (and whatever inner() paints) through them */
function holePts(cx,h,k){const b=bb7(cx),R=Rng(h[4]||11),x=sx0(cx)+b[0]+(b[2]-b[0])*h[0],y=sy0(cx)+b[1]+(b[3]-b[1])*h[1],o=[];for(let i=0;i<14;i++){const a=i/14*2*PI,r=R.uniform(.7,1.15)*k;o.push([x+cos(a)*h[2]*r,y+sin(a)*h[3]*r])}return o}
function holed(cx,c,holes,k,im=cx.L,inner=null,key='h'){if(k>0&&!cx.st._ho){cx.st._ho=1;FS('squelch');FS('rip',.7)}const q=fl(clamp(k,0,1)*10),kk=q/10;if(kk<=0){put(c,im,sx0(cx),sy0(cx));return}const P=holes.map(h=>holePts(cx,h,kk)),T=gutSolid(),X=sx0(cx),Y=sy0(cx);
  c.fn(g=>{for(let j=0;j<P.length;j++){const p=P[j],h=holes[j];g.save();g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath();g.clip();g.fillStyle='#3a0306';g.fillRect(p[0][0]-h[2]*3,p[0][1]-h[3]*3,h[2]*6,h[3]*6);
    const cx_=(p[0][0]+p[7][0])/2,cy_=(p[3][1]+p[10][1])/2;g.drawImage(T,cx_-h[2]*1.3,cy_-h[3]*1.3,h[2]*2.6,h[3]*2.6);if(inner)inner(g,j);const gr=g.createRadialGradient(cx_,cy_,h[2]*.3,cx_,cy_,h[2]*1.2);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(30,0,0,.7)');g.fillStyle=gr;g.fillRect(cx_-h[2]*2,cy_-h[3]*2,h[2]*4,h[3]*4);g.restore()}});
  const cut=memo7(cx,key+q+(im===cx.L?'':im.width+'x'),()=>{const o=copy(im),g=g2(o);for(const p of P){g.globalCompositeOperation='destination-out';g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0]-X,v[1]-Y):g.moveTo(v[0]-X,v[1]-Y));g.closePath();g.fill();
    g.globalCompositeOperation='source-atop';g.strokeStyle='rgba(90,0,8,.95)';g.lineWidth=5;g.stroke()}return o});put(c,cut,X,Y)}
/* a rope of intestine: torn gore pieces strung along a curve */
function gutRope(c,x0,y0,x1,y1,sag,ph=0){const G=gibs();if(!G.length)return;const L=Math.hypot(x1-x0,y1-y0),n=mx(2,fl(L/11)),pts=[];for(let i=0;i<=n;i++){const u=i/n;pts.push([x0+(x1-x0)*u+sin(u*9+ph)*4,y0+(y1-y0)*u+sag*4*u*(1-u),G[i%G.length]])}
  c.fn(g=>{for(let i=0;i<pts.length;i++){const[x,y,im]=pts[i];g.save();g.translate(x,y);g.rotate(i*1.3);g.drawImage(im,-9,-9,18,18);g.restore()}})}
function layIm(im,dir){const o=cv(im.height,im.width),g=g2(o);g.translate(o.width/2,o.height/2);g.rotate(dir*PI/2);g.drawImage(im,-im.width/2,-im.height/2);return o}
const arcs=(cx,d,t,col=[190,215,255],n=3)=>{for(let k=0;k<n;k++){const r=Rng(t*7+k);lightning(d,bodyX(cx)+r.uniform(-45,45),fracY(cx,r.uniform(0,.9)),bodyX(cx)+r.uniform(-45,45),fracY(cx,r.uniform(.1,1)),col,2,t*3+k,0)}};

/* 457 Skeleton Strike: a bolt from the sky; they flicker between flesh and bone, then stand as a smoking charred skeleton that falls apart */
function m_skelstrike(cx,t,c,d){const[sk,sx,sy]=skelR(cx);
  if(t<4)stand7(cx,c);else if(t<30){if((t>>1)%2){put(c,memo7(cx,'xsk',()=>lumMix(sk,[205,230,255],.55,.7)),sx,sy);c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.45),220,[150,200,255],.45))}else stand7(cx,c,4,memo7(cx,'wfl',()=>lumMix(cx.L,[235,245,255],.7,.8)));
    if(t<26&&t%3!==2)lightning(d,LX+(t%5-2)*26,-10,bodyX(cx),top7(cx)+20,[205,225,255],7,t);arcs(cx,d,t)}
  else if(t<64){put(c,charSkel(cx),sx,sy);if(t%2===0)smoke(cx.P,bodyX(cx)+U(-30,30),fracY(cx,U(.1,.8)),1,[60,58,58],20);if(t<46&&t%2===0)ember(cx,bodyX(cx)+U(-30,30),fracY(cx,U(.1,.9)))}else collapse_bones(cx,t-64,c,d,LX);
  if(t===4){cx.shake=16;flashS(cx,[230,240,255],210);text(cx,'*KRA-KOOM*',50,top7(cx)-60,[220,235,255])}if(t===30){ashFlakes(cx,90,[45,42,40]);bloodburst(cx.P,bodyX(cx),fracY(cx,.5),40,8,6,[40,10,10])}
  if(t>4)d.ellipse([LX-100,GY-6,LX+100,GY+12],[22,18,16,200])}
/* 458 Chain Lightning: a stream of lightning from the winner chars them black, and they blow away as ash */
/* 459 Thunder Split: one huge bolt splits them down the middle; the burning halves fall apart */
function m_thundersplit(cx,t,c,d){const[l,r]=tearLR(cx,'ts',charOf(cx,.35,1)),X=sx0(cx),Y=sy0(cx);
  if(t<8){stand7(cx,c);if(t>3)lightning(d,bodyX(cx),-10,bodyX(cx),GY,[230,240,255],9,t)}else{const u=t-8;topple(c,l,X-mn(20,u*2),Y,pivot(cx,-1),tang(u-4,.006),-1);topple(c,r,X+mn(20,u*2),Y,pivot(cx,1),tang(u-4,.006),1);
    if(u<50){fireL(c,bodyX(cx)-30-mn(130,u*8),GY,60,50,t,10,1);fireL(c,bodyX(cx)+30+mn(130,u*8),GY,60,50,t,10,1)}if(u<30&&u%2===0)bloodburst(cx.P,bodyX(cx),fracY(cx,U(.2,.8)),10,6,8)}
  if(t===8){cx.shake=18;flashS(cx,[240,245,255],230);gibOut(cx,bodyX(cx),fracY(cx,.45),10,6,10);text(cx,'*KRAKK*',54,top7(cx)-60,[230,240,255])}gore_pool(d,LX,t,12,40,3,140)}
/* 460 Overcharge: electricity builds in them until they burst into charred meat */
function m_overcharge(cx,t,c,d){const k=mn(1,t/36);if(t<38){const on=t%3<2;stand7(cx,c,1+k*5,on?memo7(cx,'oc'+fl(k*5),()=>lumMix(cx.L,[180,215,255],k*.55,.8)):charOf(cx,k*.6,1));arcs(cx,d,t,[190,220,255],2+fl(k*5));c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.45),80+k*140,[150,200,255],.2+k*.4));if(t%6===0)cx.shake=3}
  else withL(cx,charOf(cx,.8,1),()=>e_explode(cx,t-38,c,d,null,9,11,17));if(t===38){gibOut(cx,bodyX(cx),fracY(cx,.45),26,14,16);ember(cx,bodyX(cx),fracY(cx,.5),40);cx.shake=16;flashS(cx,[220,235,255],200);text(cx,'*BZZZT-POP*',46,top7(cx)-60,[210,230,255])}
  if(t>38&&t<90&&t%3===0)smoke(cx.P,LX+U(-120,120),GY-10,1,[60,58,58],20);gore_pool(d,LX,t,38,60,4,150)}
/* 461 Tesla Cage: arcs leap from the floor into them; they cook, smoking, and fall stiff */
/* 462 Arc Burst: a surge blows the upper body apart into burnt meat, leaving the smoking legs standing */
function m_arcburst(cx,t,c,d){const[top,bot]=tearTB(cx,.58,'ab',charOf(cx,.5,1));if(t<24){stand7(cx,c,4,memo7(cx,'ab0',()=>lumMix(cx.L,[200,225,255],.35,.8)));arcs(cx,d,t,[200,225,255],4)}
  else{put(c,bot,sx0(cx),sy0(cx));if(t<70&&t%2===0)smoke(cx.P,bodyX(cx),fracY(cx,.58),1,[60,58,58],16);if(t<60&&t%2===0)bloodburst(cx.P,bodyX(cx),fracY(cx,.58),5,4,10)}
  if(t===24){chunks(cx.P,top,sx0(cx),sy0(cx),8,8,16,18,null,bodyX(cx),fracY(cx,.4));chunks(cx.P,fleshOf(cx),sx0(cx),sy0(cx),5,5,12,16,null,bodyX(cx),fracY(cx,.4));gibOut(cx,bodyX(cx),fracY(cx,.35),24,15,18);bloodburst(cx.P,bodyX(cx),fracY(cx,.35),160,18,16);cx.shake=18;flashS(cx,[220,235,255],200);text(cx,'*BLAMM*',54,top7(cx)-60,[220,235,255])}
  gore_pool(d,LX,t,26,50,3,140)}
/* 463 Bolt Rain: bolt after bolt strikes, each one blasting more of them away to ash */
/* 464 Ball Lightning: a ball of lightning bores straight through their chest and out the back */
function m_ballthrough(cx,t,c,d){const hy=fracY(cx,.36),bx=t<14?cx.wx+60+(bodyX(cx)-cx.wx-60)*t/14:bodyX(cx)+(t-14)*30,H=[[.5,.34,26,24,7]];
  if(t<14)stand7(cx,c);else if(t<38){holed(cx,c,H,mn(1,(t-14)/4),charOf(cx,.15,1),null,'bh');if(t%2===0)smoke(cx.P,bodyX(cx),hy,1,[80,78,78],10)}else{const u=t-38;topple(c,memo7(cx,'bhc',()=>{const o=copy(charOf(cx,.15,1)),g=g2(o),p=holePts(cx,H[0],1);g.globalCompositeOperation='destination-out';g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0]-sx0(cx),v[1]-sy0(cx)):g.moveTo(v[0]-sx0(cx),v[1]-sy0(cx)));g.fill();g.globalCompositeOperation='source-atop';g.strokeStyle='rgba(90,0,8,.95)';g.lineWidth=5;g.stroke();return o}),sx0(cx),sy0(cx),pivot(cx,1),tang(u),1)}
  if(t<40)c.fn(g=>{glowC(g,bx,hy,70,[160,210,255],.8);glowC(g,bx,hy,22,[240,250,255],1)});if(t<40&&t%2===0)lightning(d,bx,hy,bx+U(-50,50),hy+U(-50,50),[190,220,255],2,t,0);
  if(t===14){cx.shake=14;bloodburst(cx.P,bodyX(cx)+20,hy,120,16,6);for(const q of cx.P.p)if(q.vx<0)q.vx=-q.vx;gibOut(cx,bodyX(cx)+30,hy,14,12,8);text(cx,'*THOOM*',46,top7(cx)-60,[210,230,255])}gore_pool(d,LX+40,t,14,40,3,130)}
/* 465 Immolation: fire climbs them from the feet, burns the flesh away, and the burning skeleton falls in a heap */
function m_immolate(cx,t,c,d){const k=mn(1,t/40),[,sx,sy]=skelR(cx),h=hgt7(cx);if(t<44)stand7(cx,c,t>10?2:0,charOf(cx,k,1));else if(t<70){put(c,charSkel(cx),sx,sy);if(t<52)put(c,memo7(cx,'imf'+(t-44>>1),()=>fade(charOf(cx,1,1),1-(t-44)/8)),sx0(cx),sy0(cx))}else collapse_bones(cx,t-70,c,d,LX);
  const fh=t<44?h*mn(1.1,t/30):t<70?h:mx(40,h-(t-70)*8);if(t<110)fireL(c,bodyX(cx),GY,fh,70,t,22,t<90?1:mx(0,(110-t)/20));if(t%3===0)smoke(cx.P,bodyX(cx),mn(GY-fh,top7(cx))-30,1,[95,92,90],30);if(t%2===0)ember(cx,bodyX(cx)+U(-40,40),GY-U(0,fh));
  if(t===10)text(cx,'*WHOOOSH*',42,top7(cx)-50,[255,190,100]);if(t===70)cx.shake=6;d.ellipse([LX-90,GY-6,LX+90,GY+12],[24,18,14,mn(200,t*6)])}
/* 466 Inferno Pillar: a roaring column of fire swallows them; when it dies, a charred skeleton crumbles to ash */
function m_pillar(cx,t,c,d){const[,sx,sy]=skelR(cx),k=t<50?1:mx(0,1-(t-50)/14);if(t<20)stand7(cx,c,2,charOf(cx,t/20,1));else if(t<70)put(c,charSkel(cx),sx,sy);else crumble(cx,c,charSkel(cx),sx,sy,t-70,36,[70,66,62],'pc');
  if(t<64){fireL(c,bodyX(cx),GY,620*mn(1,t/8),140,t,60,k);c.fn(g=>glowC(g,bodyX(cx),GY-200,300,[255,140,40],.35*k))}if(t>50&&t%3===0)smoke(cx.P,bodyX(cx),top7(cx)-20,1,[95,92,90],40);if(t===2){cx.shake=12;text(cx,'*FWOOOOM*',50,GY-430,[255,180,80])}ashHeap(c,cx,clamp((t-80)/20,0,1))}
/* 467 Combust: smoke pours out of them, embers glow through cracks, then they burst into flame from the inside */
function m_combust(cx,t,c,d){const k=mn(1,t/30);if(t<34){stand7(cx,c,t>20?3:0,veinsOf(cx,k));if(t%2===0)smoke(cx.P,bodyX(cx),fracY(cx,U(.1,.7)),1,[90,88,88],30);c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.45),60+k*80,[255,140,40],.15+k*.3))}
  else if(t<46){stand7(cx,c,4,charOf(cx,(t-34)/12,1));fireL(c,bodyX(cx),GY,hgt7(cx)*1.1,80,t,50,1)}else withL(cx,charOf(cx,1,1),()=>e_explode(cx,t-46,c,d,null,9,11,15));
  if(t===46){gibOut(cx,bodyX(cx),fracY(cx,.45),18,13,15);ember(cx,bodyX(cx),fracY(cx,.5),60);cx.shake=16;flashS(cx,[255,200,120],180);text(cx,'*KA-FWOOM*',50,top7(cx)-60,[255,190,90])}if(t>46&&t<100)fireL(c,LX,GY,60,220,t,24,mx(0,1-(t-46)/54));gore_pool(d,LX,t,46,50,3,120)}

/* 469 Melt to Bone: the heat melts their flesh so it slides off the skeleton into a puddle; then the bones go */
function m_meltbone(cx,t,c,d){const[,sx,sy]=skelR(cx),k=clamp((t-12)/40,0,1),fl_=memo7(cx,'mbf',()=>{const o=copy(cx.L),g=g2(o);g.globalCompositeOperation='source-atop';g.globalAlpha=.55;g.drawImage(fleshOf(cx),0,0);return o});
  if(t<70)put(c,bloodSkel(cx),sx,sy);else collapse_bones(cx,t-70,c,d,LX);
  if(t<12)stand7(cx,c,0,memo7(cx,'mb0',()=>tint(cx.L,[255,90,40],.25)));else if(k<1)rowsD(cx,c,fl_,fr=>{const u=k*1.6-(1-fr)*.6;return u>0?[sin(fr*20+t*.3)*u*6,u*hgt7(cx)*(1-fr*.5)*.9,1+u*.5,mx(0,1-u*.6)]:[0,0,1,1]},2,0,0,GY);
  gutPile(c,LX,k,190);c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.5),180,[255,120,40],.25*(1-k*.6)));if(t===14)text(cx,'*SSSSSLLLRRP*',40,top7(cx)-50,[255,180,120]);gore_pool(d,LX,t,14,60,3,150)}

/* 471 Blue Flame: blue fire burns so hot they turn white and fall to pale ash */
function m_blueflame(cx,t,c,d){const k=mn(1,t/36),BL=[90,150,255];if(t<40)stand7(cx,c,2,memo7(cx,'bf'+fl(k*6),()=>lumMix(cx.L,[235,240,255],k*.9,.6)));else withL(cx,memo7(cx,'bf6',()=>lumMix(cx.L,[235,240,255],.9,.6)),()=>e_dust(cx,(t-40)*1.3+6,c,d,[210,212,218]));
  if(t<60)fireL(c,bodyX(cx),GY,hgt7(cx)*1.15,80,t,28,t<44?1:mx(0,(60-t)/16),BL);c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.5),200,[120,170,255],.3*(t<44?1:mx(0,(60-t)/16))));ashHeap(c,cx,clamp((t-44)/20,0,1),[205,205,210]);if(t===6)text(cx,'*FWOOSH*',42,top7(cx)-50,[150,190,255])}


/* 474 Frozen Guts: frozen solid and shattered, frozen guts and a frozen heart skidding across the floor */
function m_frozenguts(cx,t,c,d){e_freeze(cx,t,c,d);if(t===32){gibOut(cx,bodyX(cx),fracY(cx,.45),22,12,12,true);const ht=memo7(cx,'fh',()=>lumMix(prop('heart',{h:64}),[170,210,255],.55,.6));cx.P.add(bodyX(cx),fracY(cx,.35),-6,-10,0,null,{img:ht,vr:12});cx.shake=14;text(cx,'*KSSSHH*',48,top7(cx)-60,[220,240,255])}
  if(t>32)d.ellipse([LX-140,GY-5,LX+140,GY+12],[190,225,255,mn(170,(t-32)*12)])}
/* 475 Frost Fall: frost creeps up them from the feet; frozen stiff they tip over and smash on the floor */
function m_frostfall(cx,t,c,d){const ice=memo7(cx,'ffi',()=>iceOf(cx.L,[150,210,255])),line=GY-hgt7(cx)*mn(1.05,t/26),dir=-1,pv=pivot(cx,dir);
  if(t<30){stand7(cx,c);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,line,8000,3000);g.clip();g.drawImage(ice,sx0(cx),sy0(cx));g.restore()});if(t%2===0)sparkleBody(cx,[230,245,255],2)}
  else if(t<48)topple(c,ice,sx0(cx),sy0(cx),pv,tang(t-30,.006),dir);
  if(t===47){const ly=layIm(ice,dir),b=bb7(cx);chunks(cx.P,ly,pv-b[3],GY-(ice.width-b[0]),12,6,9,14,null,pv-hgt7(cx)*.5,GY-30);gibOut(cx,pv-hgt7(cx)*.5,GY-30,10,8,10,true);for(let q=0;q<60;q++)cx.P.add(pv-U(0,hgt7(cx)),GY-U(0,30),U(-6,6),U(-8,-1),U(1.5,3),[235,248,255],{life:40,kind:'spark'});cx.shake=16;flashS(cx,[220,240,255],150);text(cx,'*SHATTER*',50,GY-240,[220,240,255])}
  if(t>47)d.ellipse([pv-hgt7(cx)-40,GY-5,pv+40,GY+12],[190,225,255,mn(170,(t-47)*14)])}
/* 476 Ice Spikes: spears of ice burst from the floor straight through them; the blood freezes on the ice */
function m_icespikes(cx,t,c,d){const S=[[-34,.95,4],[10,1.2,7],[44,.85,10],[-8,.7,13]],ic=memo7(cx,'isp',()=>flipTB(prop('icicle',{h:300,raw:1}))),fr=memo7(cx,'ifz',()=>lumMix(cx.L,[160,200,240],.45,.6)),k=clamp((t-16)/30,0,1);
  stand7(cx,c,0,t<16?cx.L:fr,0,-mn(30,mx(0,t-8)*4));const L=[];for(const[dx,s,t0]of S){const u=mn(1,mx(0,t-t0)/4);if(u>0)L.push([bodyX(cx)+dx,s,u])}
  c.fn(g=>{for(const[x,s,u]of L){const h=ic.height*s*.85*u,w=ic.width*s*.42;g.drawImage(ic,x-w/2,GY-h+6,w,h)}});
  for(const[dx,s,t0]of S)if(t===t0){bloodburst(cx.P,bodyX(cx)+dx,fracY(cx,.4),40,9,12);cx.shake=8}if(t===4)text(cx,'*SHUNK*',46,top7(cx)-80,[220,240,255]);if(t>8&&t<40&&t%3===0)bloodburst(cx.P,bodyX(cx)+U(-30,30),fracY(cx,U(.3,.6)),4,3,2,[130,30,50]);
  if(t>16&&t%4===0)sparkleBody(cx,[230,245,255],2);gore_pool(d,LX,t,6,40,2,90);if(t>20)d.ellipse([LX-130,GY-5,LX+130,GY+12],[200,230,255,mn(120,(t-20)*6)])}

/* 478 Cryo Crack: frozen solid, they crack down the middle and the halves fall open on frozen guts */
function m_cryocrack(cx,t,c,d){const ice=memo7(cx,'cci',()=>iceOf(cx.L,[150,210,255])),tex=memo7(cx,'cct',()=>lumMix(gutSolid(),[170,210,250],.45,.6)),[l,r]=tearLR(cx,'cc',ice,tex),X=sx0(cx),Y=sy0(cx);
  if(t<22){stand7(cx,c);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,GY-hgt7(cx)*mn(1.05,t/16),8000,3000);g.clip();g.drawImage(ice,X,Y);g.restore()})}else if(t<30){put(c,ice,X,Y);c.fn(g=>{g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=3;g.beginPath();g.moveTo(bodyX(cx),top7(cx));g.lineTo(bodyX(cx),top7(cx)+hgt7(cx)*mn(1,(t-22)/6));g.stroke()})}
  else{const u=t-30;topple(c,l,X-mn(14,u),Y,pivot(cx,-1),tang(u,.005),-1);topple(c,r,X+mn(14,u),Y,pivot(cx,1),tang(u,.005),1);if(u===19){cx.shake=12;for(const s of[-1,1])gibOut(cx,bodyX(cx)+s*hgt7(cx)*.5,GY-20,6,6,8,true)}}
  if(t===30){cx.shake=10;text(cx,'*KRAKK*',48,top7(cx)-60,[220,240,255])}if(t%3===0&&t<60)sparkleBody(cx,[235,248,255],2);if(t>20)d.ellipse([LX-200,GY-5,LX+200,GY+12],[190,225,255,mn(150,(t-20)*8)])}
/* 479 Frostbite: frozen, they break off piece by piece from the top, each piece smashing on the floor */
function m_frostbit2(cx,t,c,d){const ice=memo7(cx,'fbi',()=>iceOf(cx.L,[150,210,255])),N=5,b=bb7(cx),parts=memo7(cx,'fbp',()=>{const o=[];for(let i=0;i<N;i++){const y0=fl(b[1]+(b[3]-b[1])*i/N),y1=fl(b[1]+(b[3]-b[1])*(i+1)/N);o.push([crop(ice,0,y0,ice.width,y1),y0])}return o});
  if(t<20){stand7(cx,c);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,GY-hgt7(cx)*mn(1.05,t/16),8000,3000);g.clip();g.drawImage(ice,sx0(cx),sy0(cx));g.restore()});return}
  for(let i=0;i<N;i++){const[pc,y0]=parts[i],t0=20+i*8,u=t-t0,dir=i%2?1:-1,Y=sy0(cx)+y0;if(u<0){put(c,pc,sx0(cx),Y);continue}const fallH=GY-(Y+pc.height),tl=Math.sqrt(2*fallH/1.2),land=u>=tl;
    if(!land){const dy=.6*u*u;c.fn(g=>{g.save();g.translate(bodyX(cx)+dir*u*3,Y+pc.height/2+dy);g.rotate(dir*u*.06);g.drawImage(pc,-cx.lax,-pc.height/2);g.restore()})}
    if(land&&u-1<tl){chunks(cx.P,pc,sx0(cx)+dir*u*3,GY-pc.height,8,3,8,10,null,bodyX(cx)+dir*u*3,GY);gibOut(cx,bodyX(cx)+dir*u*3,GY-10,3,6,8,true);bloodburst(cx.P,bodyX(cx)+dir*u*3,GY-10,10,5,6,[130,30,50]);cx.shake=7}}
  if(t===28)text(cx,'*CRACK*',44,top7(cx)-50,[220,240,255]);d.ellipse([LX-140,GY-5,LX+140,GY+12],[190,225,255,mn(150,(t-20)*8)])}
/* 482 Torn in Half: ripped apart at the waist; the guts string out between the halves, snap, and spill */
function m_torn(cx,t,c,d){const[top,bot,yc]=tearTB(cx,.5,'tn'),X=sx0(cx),Y=sy0(cx),k=t<6?0:mn(1,(t-6)/22),snap=t>=30,u=t-30,wy=Y+yc;
  const tx=snap?-u*7:-k*30,ty=snap?-k*120-u*8+.5*1.1*u*u:-k*120,ang=snap?-u*.07:-k*.15;
  if(t<46)put(c,bot,X,Y);else topple(c,bot,X,Y,pivot(cx,1),tang(t-46),1);
  const hit=snap&&wy+ty>GY-40;if(!hit||!cx.st.tnL){if(hit){cx.st.tnL=[tx,ty,ang];cx.shake=10;bloodburst(cx.P,bodyX(cx)+tx,GY-20,60,10,6)}}
  const[TX,TY,TA]=cx.st.tnL||[tx,ty,ang];c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3006);g.clip();g.translate(bodyX(cx)+TX,wy+TY);g.rotate(TA);g.drawImage(top,-cx.lax,-yc);g.restore()});
  if(!snap&&k>0){gutRope(c,bodyX(cx)-10,wy-2,bodyX(cx)+tx-6,wy+ty+6,30*k,t*.3);gutRope(c,bodyX(cx)+14,wy,bodyX(cx)+tx+18,wy+ty+4,50*k,t*.4+2)}
  if(t>6&&t<30&&t%3===0)bloodburst(cx.P,bodyX(cx),wy-k*60,6,5,4);if(t===30){gibOut(cx,bodyX(cx),wy-60,16,10,10);bloodburst(cx.P,bodyX(cx),wy-60,140,14,12);cx.shake=14;text(cx,'*SHRRRIP*',52,wy-220,[255,200,200])}
  if(t===24)text(cx,'*nnnggHH*',34,wy-240,[255,220,220]);gutPile(c,LX+30,clamp((t-30)/20,0,1),170);gore_pool(d,LX,t,30,60,4,160)}
/* 483 Disembowel: the belly tears open and the guts pour out onto the floor; they fall into them */
function m_disembowel(cx,t,c,d){const H=[[.5,.5,34,30,48]],k=mn(1,t/14),hy=fracY(cx,.5);if(t<46)holed(cx,c,H,k,cx.L,null,'db');else{topple(c,memo7(cx,'dbc',()=>{const o=copy(cx.L),g=g2(o),p=holePts(cx,H[0],1),X=sx0(cx),Y=sy0(cx);g.save();g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0]-X,v[1]-Y):g.moveTo(v[0]-X,v[1]-Y));g.closePath();g.clip();g.globalCompositeOperation='source-atop';g.drawImage(gutSolid(),bodyX(cx)-X-45,hy-Y-40,90,80);g.restore();return o}),sx0(cx),sy0(cx),pivot(cx,-1),tang(t-46),-1)}
  if(t>=12&&t<44&&t%2===0)gibOut(cx,bodyX(cx)-6,hy+10,2,3,-1);if(t>10&&t<44&&t%3===0)bloodburst(cx.P,bodyX(cx),hy+14,6,3,1);gutPile(c,LX-10,clamp((t-14)/30,0,1),180);
  if(t===2){bloodburst(cx.P,bodyX(cx),hy,60,8,6);cx.shake=10;text(cx,'*SHLUCK*',46,top7(cx)-50,[255,200,200])}if(t===65)cx.shake=8;gore_pool(d,LX,t,10,60,3,160)}
/* 484 Ribcage Rip: the chest is torn open down to the ribs, the heart beating inside, then it is ripped out */
function m_ribrip(cx,t,c,d){const[sk,sx,sy]=skelR(cx),H=[[.5,.3,40,46,84]],k=mn(1,t/10),hy=fracY(cx,.3),ht=prop('heart',{h:64}),out=t>=30,beat=1+(out?0:.12*mx(0,sin(t*.9)));
  const rc=prop('ribcage',{h:fl(hgt7(cx)*.36),raw:1}),rcx=bodyX(cx)-rc.width/2,rcy=hy-rc.height*.42;const inner=g=>{g.drawImage(rc,rcx,rcy);if(!out){const w=ht.width*.6*beat,h=ht.height*.6*beat;g.drawImage(ht,bodyX(cx)-w/2+4,hy-h/2+8,w,h)}};
  if(t<46)holed(cx,c,H,k,cx.L,inner,'rr');else topple(c,memo7(cx,'rrc',()=>{const o=copy(cx.L),g=g2(o),p=holePts(cx,H[0],1),X=sx0(cx),Y=sy0(cx);g.save();g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0]-X,v[1]-Y):g.moveTo(v[0]-X,v[1]-Y));g.closePath();g.clip();g.globalCompositeOperation='source-atop';g.fillStyle='#3a0306';g.fillRect(0,0,o.width,o.height);g.drawImage(rc,rcx-X,rcy-Y);g.restore();return o}),sx0(cx),sy0(cx),pivot(cx,1),tang(t-46),1);
  if(out){const u=t-30,x=bodyX(cx)+(cx.wx+70-bodyX(cx))*mn(1,u/10),y=hy-sin(mn(1,u/10)*PI)*80+(u>10?mn(GY-30-hy,(u-10)*u*.3):0);if(y<GY)c.fn(g=>g.drawImage(ht,x-ht.width/2,y-ht.height/2));if(u>12&&y>=GY-31&&!cx.st.rrH){cx.st.rrH=1;bloodburst(cx.P,x,GY-10,30,6,4)}if(cx.st.rrH)c.fn(g=>g.drawImage(ht,cx.wx+70-ht.width/2,GY-ht.height+6))}
  if(t===2){bloodburst(cx.P,bodyX(cx),hy,80,10,8);cx.shake=10;text(cx,'*KRRRACK*',46,top7(cx)-50,[255,200,200])}if(t===30){bloodburst(cx.P,bodyX(cx),hy,120,14,12);cx.shake=12;text(cx,'*SHLUKK*',46,top7(cx)-50,[255,200,200])}if(t>2&&t<44&&t%4===0)bloodburst(cx.P,bodyX(cx),hy+30,5,3,2);gore_pool(d,LX,t,8,50,3,140)}
/* 485 Spine Rip: the head is torn off with the spine still hanging from it; the body drops like a sack */
function m_spinerip(cx,t,c,d){const[sk,sx,sy]=skelR(cx),[head,body,yc]=tearTB(cx,.21,'sr'),b=bb7(cx),sp=memo7(cx,'srs',()=>{const ss=prop('skullspine',{h:fl(hgt7(cx)*.62),raw:1});return crop(ss,0,ss.height*.36,ss.width,ss.height)}),X=sx0(cx),Y=sy0(cx);
  const k=t<4?0:mn(1,(t-4)/16),lift=k*sp.height*.9,u=t-24,hx=u>0?-u*8:0,hy=-lift+(u>0?-u*6+.5*.9*u*u:0),ang=u>0?-u*.09:0,land=Y+yc+hy+sp.height>GY;
  if(land&&!cx.st.srL){cx.st.srL=[hx,hy,ang];cx.shake=8;bloodburst(cx.P,bodyX(cx)+hx,GY-20,40,8,6)}const[HX,HY,HA]=cx.st.srL||[hx,hy,ang];
  if(t<26)put(c,body,X,Y);else topple(c,body,X,Y+mn(60,(t-26)*6),pivot(cx,1),tang(t-30),1);
  c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3006);g.clip();g.translate(bodyX(cx)+HX,Y+yc+HY);g.rotate(HA);g.drawImage(sp,-sp.width/2,-4);g.drawImage(head,-cx.lax,-yc);g.restore()});
  if(t>4&&t<30&&t%2===0)bloodburst(cx.P,bodyX(cx),Y+yc,8,4,6);if(t===8){cx.shake=10;text(cx,'*SHHRRRK*',46,top7(cx)-80,[255,200,200])}gore_pool(d,LX,t,8,60,3,150)}
/* 486 Riddled: wound after wound tears open across them until the whole body bursts into guts */
function m_riddled(cx,t,c,d){const H=[[.4,.32,20,18,3],[.62,.55,22,20,5],[.35,.7,18,16,9],[.6,.18,16,14,12],[.5,.45,24,22,15]],T=[4,10,16,22,28];const n=T.filter(x=>t>=x).length;
  if(t<38)holed(cx,c,H.slice(0,mx(1,n)),n?1:0,cx.L,null,'rd'+n);else{if(t===38){chunks(cx.P,fleshOf(cx),sx0(cx),sy0(cx),6,7,15,16,null,bodyX(cx),fracY(cx,.45));chunks(cx.P,cx.L,sx0(cx),sy0(cx),6,8,15,16,null,bodyX(cx),fracY(cx,.45));gibOut(cx,bodyX(cx),fracY(cx,.45),30,15,16);bloodburst(cx.P,bodyX(cx),fracY(cx,.45),200,18,14);cx.shake=18;text(cx,'*SPLURCH*',52,top7(cx)-60,[255,200,200])}gutPile(c,LX,clamp((t-40)/14,0,1),220)}
  T.forEach((x,i)=>{if(t===x){bloodburst(cx.P,sx0(cx)+bb7(cx)[0]+(bb7(cx)[2]-bb7(cx)[0])*H[i][0],fracY(cx,H[i][1]),40,9,8);gibOut(cx,sx0(cx)+bb7(cx)[0]+(bb7(cx)[2]-bb7(cx)[0])*H[i][0],fracY(cx,H[i][1]),3,6,8);cx.shake=6}});gore_pool(d,LX,t,6,60,4,170)}
/* 487 Quartered: torn into four pieces that fly apart, every edge raw */
function m_quarter(cx,t,c,d){const[top,bot,yc]=tearTB(cx,.47,'q'),[tl,tr]=tearLR(cx,'qt',top),[bl,br]=tearLR(cx,'qb',bot),X=sx0(cx),Y=sy0(cx),u=mx(0,t-8);
  if(t<8){stand7(cx,c,t>2?4:0);c.fn(g=>{g.strokeStyle='rgba(150,0,10,.9)';g.lineWidth=3;g.beginPath();g.moveTo(bodyX(cx),top7(cx));g.lineTo(bodyX(cx),GY);g.moveTo(bodyX(cx)-60,Y+yc);g.lineTo(bodyX(cx)+60,Y+yc);g.stroke()});return}
  const fly=(im,dir)=>{const lim=GY-(Y+yc)+10,dy=mn(lim,-u*12+.5*1.2*u*u),dx=dir*mn(230,u*9),a=dir*mn(1.4,u*.1);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3006);g.clip();g.translate(bodyX(cx)+dx,Y+yc+dy);g.rotate(a);g.drawImage(im,-cx.lax,-yc);g.restore()})};
  fly(tl,-1);fly(tr,1);topple(c,bl,X-mn(40,u*4),Y,pivot(cx,-1)-mn(40,u*4),tang(u,.006),-1);topple(c,br,X+mn(40,u*4),Y,pivot(cx,1)+mn(40,u*4),tang(u,.006),1);
  if(t===8){gibOut(cx,bodyX(cx),Y+yc,24,12,14);bloodburst(cx.P,bodyX(cx),Y+yc,220,18,14);cx.shake=18;text(cx,'*RRRIPP*',54,top7(cx)-60,[255,200,200])}gutPile(c,LX,clamp((t-14)/16,0,1),150);gore_pool(d,LX,t,8,80,5,220)}
/* 488 Peeled: their skin peels away in strips from the head down, leaving raw flesh that slumps to the floor */
function m_peel(cx,t,c,d){const k=clamp((t-4)/34,0,1),F=fleshOf(cx),R=Rng(488);if(t<44)put(c,F,sx0(cx),sy0(cx));else rowsD(cx,c,F,fr=>{const u=clamp((t-44)/16,0,1);return[0,hgt7(cx)*u*(1-fr)*.8,1+u*.6*(fr),1]},2,0,0,GY);
  if(t<44)rowsD(cx,c,cx.L,(fr,y)=>{const u=k*1.25-fr;if(u<=0)return[0,0,1,1];const side=((y>>3)%2?1:-1);return[side*u*120,u*u*60,1+u*.5,mx(0,1-u*2.2)]},2);
  gutPile(c,LX,clamp((t-48)/16,0,1),200);if(t>4&&t<44&&t%3===0){bloodburst(cx.P,bodyX(cx)+U(-40,40),fracY(cx,k),5,4,4)}if(t===8)text(cx,'*SKRRRRCH*',40,top7(cx)-50,[255,200,200]);gore_pool(d,LX,t,10,60,3,150)}
/* 489 Hollowed: their insides are pulled out through the belly one by one; the empty body crumples */
function m_hollow(cx,t,c,d){const H=[[.5,.5,28,26,22]],hy=fracY(cx,.5),G=gibs(),sk=prop('gore_0',{h:150,raw:1}),ht=prop('heart',{h:64}),sh=mx(.55,1-mx(0,t-12)/60),pale=pale10(cx,mn(1,mx(0,t-10)/40));
  if(t<54){const im=memo7(cx,'hw'+fl(sh*20),()=>{const o=cv(cx.L.width,cx.L.height),g=g2(o),w=cx.L.width*sh;g.drawImage(pale,cx.lax-cx.lax*sh,0,w,cx.L.height);return o});holed(cx,c,H,mn(1,t/8),im,null,'hw'+fl(sh*20))}else topple(c,pale,sx0(cx),sy0(cx)+mn(30,(t-54)*3),pivot(cx,-1),tang(t-54),-1);
  const items=[[12,ht,60],[18,G[23]||G[0],52],[22,G[24]||G[3],58],[26,sk,120],[32,G[22]||G[5],48],[36,G[25]||G[8],58],[40,G[26]||G[11],58]];
  for(const[t0,im,s]of items){if(!im)continue;const u=t-t0;if(u<0)continue;const p=mn(1,u/12),x=bodyX(cx)+(cx.wx+40-bodyX(cx))*p,y=hy-sin(p*PI)*120+(p>=1?mn(GY-hy-s*.3,(u-12)*(u-12)*.8):0);const w=s*(im.width/mx(1,im.height));c.fn(g=>g.drawImage(im,x-w/2,y-s/2,w,s));if(u===0)bloodburst(cx.P,bodyX(cx),hy,20,6,6)}
  if(t===4){bloodburst(cx.P,bodyX(cx),hy,60,8,6);text(cx,'*SHLORP*',44,top7(cx)-50,[255,200,200])}gore_pool(d,LX,t,10,50,3,140)}

/* 491 Ripped Apart: pulled from every side, the body splits along raw seams and comes apart in pieces */
function m_ripapart(cx,t,c,d){const k=mn(1,t/24),im=memo7(cx,'rpa',()=>{const o=copy(cx.L),g=g2(o),b=bb7(cx),R=Rng(491),T=gutSolid();g.globalCompositeOperation='source-atop';for(let i=0;i<6;i++){g.save();g.beginPath();let x=b[0]+R.uniform(0,b[2]-b[0]),y=b[1]+R.uniform(0,b[3]-b[1]);g.moveTo(x,y);const pts=[[x,y]];for(let j=0;j<5;j++){x+=R.uniform(-30,30);y+=R.uniform(-30,30);pts.push([x,y])}for(const p of pts)g.lineTo(p[0],p[1]);for(let j=pts.length-1;j>=0;j--)g.lineTo(pts[j][0]+7,pts[j][1]+5);g.closePath();g.clip();g.drawImage(T,b[0],b[1],b[2]-b[0],b[3]-b[1]);g.restore()}return o});
  if(t<26){rowsD(cx,c,t>8?im:cx.L,fr=>[sin(fr*13+t)*k*5,0,1+k*.35,1],2);if(t%4===0)bloodburst(cx.P,bodyX(cx)+U(-40,40),fracY(cx,U(0,1)),8,6,5)}
  if(t===26){chunks(cx.P,im,sx0(cx),sy0(cx),4,5,16,14,null,bodyX(cx),fracY(cx,.5),0,30);gibOut(cx,bodyX(cx),fracY(cx,.45),26,14,14);bloodburst(cx.P,bodyX(cx),fracY(cx,.45),220,18,14);cx.shake=18;text(cx,'*RRRRIP*',54,top7(cx)-60,[255,200,200])}if(t===12)text(cx,'*nnngh*',34,top7(cx)-50,[255,220,220]);gutPile(c,LX,clamp((t-28)/14,0,1),200);gore_pool(d,LX,t,26,70,5,220)}
/* 492 Split Open: they unzip from the skull down, the halves peel apart on their insides, and fall */
function m_splitopen(cx,t,c,d){const[l,r]=tearLR(cx,'so'),X=sx0(cx),Y=sy0(cx),k=clamp((t-4)/22,0,1);
  if(t<34){const f=s=>fr=>{const u=mx(0,k*1.25-fr);return[s*u*u*90,0,1,1]};c.fn(g=>{const gap=k*90;if(gap>2){g.save();g.beginPath();g.moveTo(bodyX(cx),GY-hgt7(cx)*mx(0,1-k*1.25));g.lineTo(bodyX(cx)-gap,top7(cx));g.lineTo(bodyX(cx)+gap,top7(cx));g.closePath();g.clip();g.drawImage(gutSolid(),bodyX(cx)-gap,top7(cx),gap*2,hgt7(cx)*.7);g.restore()}});rowsD(cx,c,l,f(-1),2);rowsD(cx,c,r,f(1),2)}
  else{const u=t-34;topple(c,l,X-60,Y,pivot(cx,-1)-60,tang(u,.006),-1);topple(c,r,X+60,Y,pivot(cx,1)+60,tang(u,.006),1);if(u===0)gibOut(cx,bodyX(cx),fracY(cx,.5),18,6,6)}
  if(t>4&&t<34&&t%2===0)bloodburst(cx.P,bodyX(cx),fracY(cx,mx(0,1-k*1.25)),10,6,8);if(t===6)text(cx,'*ZZZRRRIP*',44,top7(cx)-60,[255,200,200]);gutPile(c,LX,clamp((t-36)/16,0,1),150);gore_pool(d,LX,t,8,60,4,190)}
/* 493 Inside Out: their body turns inside out into a writhing lump of flesh that slumps into a pile */
function m_insideout(cx,t,c,d){const k=mn(1,t/30),F=fleshOf(cx);if(t<30){rowsD(cx,c,cx.L,fr=>[sin(fr*10+t*.6)*k*14,0,1-k*.2,1-k],2);rowsD(cx,c,F,fr=>[sin(fr*10+t*.6+2)*k*16,0,1+k*.3*sin(fr*7+t*.4),k],2)}
  else if(t<52){const u=(t-30)/22;rowsD(cx,c,F,fr=>[sin(fr*10+t*.6)*(1-u)*14,hgt7(cx)*u*(1-fr)*.85,1+u*.8*fr,1],2,0,0,GY)}if(t>=44)gutPile(c,LX,clamp((t-44)/12,0,1),210);
  if(t===30){cx.shake=10;bloodburst(cx.P,bodyX(cx),fracY(cx,.5),100,10,10);bones_burst(cx,bodyX(cx),fracY(cx,.5),6);text(cx,'*SHLLORRP*',44,top7(cx)-50,[255,200,200])}if(t%5===0&&t<50)bloodburst(cx.P,bodyX(cx)+U(-40,40),fracY(cx,U(.2,.9)),6,5,4);gore_pool(d,LX,t,20,60,4,170)}
/* 494 Flesh Slide: all their flesh slides off the skeleton in one wet sheet; the bare skeleton stands, then drops */
function m_fleshslide(cx,t,c,d){const[,sx,sy]=skelR(cx),k=clamp((t-8)/30,0,1),F=memo7(cx,'fsf',()=>{const o=copy(cx.L),g=g2(o);g.globalCompositeOperation='source-atop';g.globalAlpha=.35;g.drawImage(fleshOf(cx),0,0);return o});
  if(t<70)put(c,bloodSkel(cx),sx,sy);else collapse_bones(cx,t-70,c,d,LX);if(t<8)stand7(cx,c,t>3?2:0);else if(k<1)rowsD(cx,c,F,fr=>{const dy=ipow(k,1.6)*hgt7(cx)*1.05;return[sin(fr*14)*k*6,dy,1+k*.3,1]},2,0,0,GY);
  gutPile(c,LX,k,190);if(t>8&&t<40&&t%2===0)bloodburst(cx.P,bodyX(cx)+U(-30,30),fracY(cx,U(0,.4)),6,2,0);if(t===10)text(cx,'*SHLUUUUP*',44,top7(cx)-50,[255,200,200]);gore_pool(d,LX,t,14,60,3,150)}
/* 495 Skeleton Escape: their skeleton tears itself out of the body; the empty skin sags to the floor, the bones fall */
function m_skelescape(cx,t,c,d){const[sk,sx,sy]=skelR(cx),bs=bloodSkel(cx),k=clamp((t-6)/24,0,1),sk_dx=-k*110,sk_dy=-sin(k*PI)*40,sag=clamp((t-10)/30,0,1),P=pale10(cx,.6);
  rowsD(cx,c,t<10?cx.L:P,fr=>[sin(fr*8)*sag*10,ipow(sag,1.4)*hgt7(cx)*(1-fr)*.9,1+sag*.6*fr,1],2,0,0,GY);
  if(t>=6&&t<56)put(c,bs,sx+sk_dx,sy+sk_dy);else if(t>=56)collapse_bones(cx,t-56,c,d,LX-110);if(t>6&&t<30&&t%2===0){bloodburst(cx.P,bodyX(cx)-30,fracY(cx,U(.1,.8)),8,6,6);gibOut(cx,bodyX(cx)-40,fracY(cx,U(.2,.7)),1,4,4)}
  if(t===8){cx.shake=10;text(cx,'*SHRRRK*',46,top7(cx)-60,[255,200,200])}gore_pool(d,LX-40,t,8,70,3,160)}
/* 496 Bone Burst: every bone bursts out through the skin at once; what is left flops to the floor */
function m_boneburst(cx,t,c,d){const k=clamp((t-12)/20,0,1);if(t<12)stand7(cx,c,t>4?3:0,t>4?redTint(cx,.15):cx.L);else rowsD(cx,c,redTint(cx,.3),fr=>[sin(fr*11)*k*12,ipow(k,1.3)*hgt7(cx)*(1-fr)*.9,1+k*.9*fr,1],2,0,0,GY);
  if(t===12){bones_burst(cx,bodyX(cx),fracY(cx,.4),26);const s=prop('skull',{h:48});cx.P.add(bodyX(cx),fracY(cx,.08),-5,-14,0,null,{img:s,vr:15});gibOut(cx,bodyX(cx),fracY(cx,.4),14,12,14);bloodburst(cx.P,bodyX(cx),fracY(cx,.4),200,16,16);cx.shake=16;text(cx,'*KRRAKKK*',52,top7(cx)-60,[255,220,200])}
  gutPile(c,LX,clamp((t-26)/14,0,1),160);gore_pool(d,LX,t,12,70,4,180)}
/* 497 Skull Roll: a red flash strips them to a wet skeleton, it falls to bits and the skull rolls to the winner's feet */
function m_skullroll(cx,t,c,d){const[,sx,sy]=skelR(cx),s=prop('skull',{h:48});if(t<8)stand7(cx,c,3,redTint(cx,t/16));else if(t<40)put(c,bloodSkel(cx),sx,sy);else collapse_bones(cx,t-40,c,d,LX);
  if(t===8){chunks(cx.P,fleshOf(cx),sx0(cx),sy0(cx),6,7,12,12,null,bodyX(cx),fracY(cx,.5));gibOut(cx,bodyX(cx),fracY(cx,.5),20,12,12);bloodburst(cx.P,bodyX(cx),fracY(cx,.5),200,16,12);cx.shake=16;flashS(cx,[200,0,0],160);text(cx,'*SPLASSH*',50,top7(cx)-60,[255,200,200])}
  if(t>=40){const u=t-40,p=1-Math.exp(-u/18),x=bodyX(cx)+(cx.wx+90-bodyX(cx))*p,a=-(x-bodyX(cx))/24;c.fn(g=>{g.save();g.translate(x,GY-s.height/2+2);g.rotate(a);g.drawImage(s,-s.width/2,-s.height/2);g.restore()})}gore_pool(d,LX,t,8,80,4,170)}
/* 498 Acid Fog: a green fog eats their skin, then their flesh, then their bones, down to nothing */
function m_acidfog(cx,t,c,d){const[,sx,sy]=skelR(cx),G=[120,190,60],k1=clamp(t/30,0,1),k2=clamp((t-26)/26,0,1),sk=memo7(cx,'afs',()=>lumMix(bloodSkel(cx),[200,215,150],.3,.7));
  if(t<84)(t<56?put(c,sk,sx,sy):crumble(cx,c,sk,sx,sy,t-56,28,[170,190,120],'afc'));
  const w=cx.L.width,h=cx.L.height,N=memo7(cx,'afn',()=>{const r=noise(w,h,8);for(let y=0;y<h;y++)for(let x=0;x<w;x++)r[y*w+x]=r[y*w+x]*.5+(.5+.5*sin(x*.13+y*.07))*.5;return r});
  if(k2<1)put(c,memo7(cx,'aff'+fl(k2*10),()=>mapPix(fleshOf(cx),(i,x,y,D)=>{if(N[y*w+x]<k2*1.1)D[i+3]=0})),sx0(cx),sy0(cx));if(k1<1)put(c,memo7(cx,'afk'+fl(k1*10),()=>mapPix(lumMix(cx.L,G,k1*.5,.5),(i,x,y,D)=>{if(N[y*w+x]<k1*1.1)D[i+3]=0})),sx0(cx),sy0(cx));
  if(t<70&&t%2===0)for(let q=0;q<3;q++)cx.P.add(bodyX(cx)+U(-60,60),fracY(cx,U(0,1)),U(-.6,.6),U(-1.2,-.2),U(1.2,2.4),[150,210,90],{life:RI(20,40),g:-.01,kind:'dust'});cx.over.push((c2,d2)=>d2.rectangle([0,0,W,H],[60,110,20,mn(50,t*2)*(t<80?1:mx(0,1-(t-80)/20))]));
  if(t>8&&t<56&&t%3===0)bloodburst(cx.P,bodyX(cx)+U(-40,40),fracY(cx,U(0,1)),3,2,1,[110,140,40]);if(t===6)text(cx,'*HSSSSSSS*',40,top7(cx)-50,[170,230,110]);d.ellipse([LX-100,GY-6,LX+100,GY+12],[90,110,40,mn(220,t*5)])}

/* 500 Skull Pull: the skull is ripped out through the face; the body drops */
function m_skullpull(cx,t,c,d){const H=[[.5,.09,24,26,77],[.5,.24,12,22,78]],s=prop('skullspine',{h:fl(hgt7(cx)*.48),raw:1}),hy=fracY(cx,.09);
  if(t<6)stand7(cx,c,3);else if(t<36)holed(cx,c,H,mn(1,(t-6)/4),cx.L,null,'sp');else topple(c,memo7(cx,'spc',()=>{const o=copy(cx.L),g=g2(o),p=holePts(cx,H[0],1),X=sx0(cx),Y=sy0(cx);g.save();g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0]-X,v[1]-Y):g.moveTo(v[0]-X,v[1]-Y));g.closePath();g.clip();g.globalCompositeOperation='source-atop';g.fillStyle='#4a0408';g.fillRect(0,0,o.width,o.height);g.restore();return o}),sx0(cx),sy0(cx),pivot(cx,1),tang(t-36),1);
  if(t>=6){const u=t-6,x=bodyX(cx)+(cx.wx+80-bodyX(cx))*mn(1,u/14),y=hy-sin(mn(1,u/14)*PI)*90+(u>14?mn(GY-s.width*.42-hy+60,(u-14)*(u-14)*.9):0);const ra=-mn(PI/2,u*.1);c.fn(g=>{g.save();g.translate(x,mn(GY-s.width*.42,y));g.rotate(ra);g.drawImage(s,-s.width/2,-s.height*.2);g.restore()});if(u<14&&u%2===0)bloodburst(cx.P,x,y,6,3,2)}
  if(t===6){bloodburst(cx.P,bodyX(cx),hy,120,12,10);cx.shake=12;text(cx,'*SHHLOOP*',46,top7(cx)-70,[255,200,200])}if(t>6&&t<40&&t%3===0)bloodburst(cx.P,bodyX(cx),hy,6,4,6);gore_pool(d,LX,t,8,60,3,150)}
/* 501 Bone Dust: a flash blasts the flesh off as red mist, and the bare skeleton crumbles into bone dust */
function m_bonedust(cx,t,c,d){const[,sx,sy]=skelR(cx),sk=ivorySkel(cx);if(t<10)stand7(cx,c,t>4?3:0,t>4?memo7(cx,'bdw',()=>lumMix(cx.L,[255,240,230],.6,.8)):cx.L);else if(t<34)put(c,sk,sx,sy);else crumble(cx,c,sk,sx,sy,t-34,40,[226,214,192],'bdc');
  if(t===10){chunks(cx.P,fleshOf(cx),sx0(cx),sy0(cx),7,8,13,12,null,bodyX(cx),fracY(cx,.5));bloodburst(cx.P,bodyX(cx),fracY(cx,.5),260,18,14);cx.shake=14;flashS(cx,[255,230,220],190);text(cx,'*FSHHH*',48,top7(cx)-60,[255,220,220])}
  if(t>34)d.ellipse([LX-80-mn(40,t-34),GY-5,LX+80+mn(40,t-34),GY+12],[220,210,190,mn(220,(t-34)*7)]);gore_pool(d,LX,t,10,80,4,170)}

/* 503 Cinder Collapse: burnt through and glowing, they fold down into a smoking heap of embers with the skull on top */
function m_cinder(cx,t,c,d){const k=mn(1,t/24),im=charOf(cx,k,1),s=memo7(cx,'cns',()=>lumMix(prop('skull',{h:48}),[60,48,40],.6,.5)),u=clamp((t-28)/20,0,1);
  if(t<52)rowsD(cx,c,im,fr=>[sin(fr*9)*u*10,ipow(u,1.5)*hgt7(cx)*(1-fr)*.9,1+u*.8*fr,1],2,0,0,GY);ashHeap(c,cx,clamp((t-40)/14,0,1),[60,54,50]);if(t>=48)c.fn(g=>{g.drawImage(s,bodyX(cx)-s.width/2,GY-hgt7(cx)*.12*1-s.height+10);glowC(g,bodyX(cx),GY-10,140,[255,110,30],.25+.1*sin(t*.3))});
  if(t%2===0)smoke(cx.P,bodyX(cx),GY-hgt7(cx)*(1-u*.9),1,[60,58,58],40);if(t%2===0)ember(cx,bodyX(cx)+U(-60,60),GY-U(0,hgt7(cx)*(1-u)));if(t===48){cx.shake=8;ashFlakes(cx,40,[50,46,44])}if(t===6)text(cx,'*CRACKLE*',38,top7(cx)-50,[255,170,80])}

/* 505 Charcoal: burnt to charcoal, they crack and fall apart in smoking black lumps */
function m_charcoal(cx,t,c,d){const k=mn(1,t/24),hot=t<24?1:mx(0,1-(t-24)/16),im=charOf(cx,k,hot);if(t<44){stand7(cx,c,t>36?2:0,im);if(t>30){const R=Rng(505),n=fl((t-30)/2);c.fn(g=>{g.strokeStyle='rgba(255,130,40,.9)';g.lineWidth=2;for(let i=0;i<n;i++){let x=bodyX(cx)+R.uniform(-40,40),y=fracY(cx,R.uniform(.05,.95));g.beginPath();g.moveTo(x,y);for(let j=0;j<4;j++){x+=R.uniform(-20,20);y+=R.uniform(-20,20);g.lineTo(x,y)}g.stroke()}})}}
  if(t===44){chunks(cx.P,im,sx0(cx),sy0(cx),7,10,7,8,null,bodyX(cx),fracY(cx,.5));ashFlakes(cx,60,[40,36,34]);ember(cx,bodyX(cx),fracY(cx,.5),30);cx.shake=10;text(cx,'*KRUNCH*',46,top7(cx)-50,[220,170,120])}if(t%2===0&&t<110)smoke(cx.P,LX+U(-80,80),t<44?fracY(cx,U(0,.6)):GY-14,1,[70,68,66],30);ashHeap(c,cx,clamp((t-46)/16,0,.5),[50,46,44])}

const B11=[[457,'Skeleton Strike',m_skelstrike],[459,'Thunder Split',m_thundersplit],[460,'Overcharge',m_overcharge],[462,'Arc Burst',m_arcburst],[464,'Ball Lightning',m_ballthrough],
 [465,'Immolation',m_immolate],[466,'Inferno Pillar',m_pillar],[467,'Combust',m_combust],[469,'Melt to Bone',m_meltbone],[471,'Blue Flame',m_blueflame],
 [474,'Frozen Guts',m_frozenguts],[475,'Frost Fall',m_frostfall],[476,'Ice Spikes',m_icespikes],[478,'Cryo Crack',m_cryocrack],[479,'Frost Crumble',m_frostbit2],
 [482,'Torn in Half',m_torn],[483,'Disembowel',m_disembowel],[484,'Ribcage Rip',m_ribrip],[485,'Spine Rip',m_spinerip],[486,'Riddled',m_riddled],[487,'Quartered',m_quarter],[488,'Peeled',m_peel],[489,'Hollowed',m_hollow],[491,'Ripped Apart',m_ripapart],[492,'Split Open',m_splitopen],[493,'Turned Inside Out',m_insideout],
 [494,'Flesh Slide',m_fleshslide],[495,'Skeleton Escape',m_skelescape],[496,'Bone Burst',m_boneburst],[497,'Skull Roll',m_skullroll],[498,'Acid Fog',m_acidfog],[500,'Skull and Spine',m_skullpull],[501,'Bone Dust',m_bonedust],
 [503,'Cinder Collapse',m_cinder],[505,'Charcoal',m_charcoal]];
for(const[n,nm,fx]of B11)reg(n,nm,'special',fx,{stay:1,props:1});
/* ---------- batch 12 (507-556): more realistic lightning, guts, bones, fire and ice ---------- */
/* body picture with its wounds painted in (for pieces that fall or fly) */
function holedIm(cx,holes,im=cx.L,key='hi'){return memo7(cx,key,()=>{const o=copy(im),g=g2(o),X=sx0(cx),Y=sy0(cx),T=gutSolid();
  for(const h of holes){const p=holePts(cx,h,1).map(v=>[v[0]-X,v[1]-Y]),path=()=>{g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath()};
    g.save();path();g.clip();g.globalCompositeOperation='source-atop';g.fillStyle='#3a0306';g.fillRect(0,0,o.width,o.height);const mx_=(p[0][0]+p[7][0])/2,my_=(p[3][1]+p[10][1])/2;g.drawImage(T,mx_-h[2]*1.3,my_-h[3]*1.3,h[2]*2.6,h[3]*2.6);g.restore();
    g.save();g.globalCompositeOperation='source-atop';g.strokeStyle='rgba(90,0,8,.95)';g.lineWidth=5;path();g.stroke();g.restore()}return o})}
/* a piece of the body (same size as the sprite) thrown from where it stands; it stops where it hits the floor */
function flyPiece(cx,c,im,key,pxI,pyI,vx,vy,vr,u,r=30,gr=1.1,ox=0,oy=0){const X=sx0(cx)+ox,Y=sy0(cx)+oy;let s=cx.st[key],x,y,a;if(s)[x,y,a]=s;else{u=mx(0,u);x=X+pxI+vx*u;y=Y+pyI+vy*u+.5*gr*u*u;a=vr*u;
    if(u>2&&y>GY-r){y=GY-r;cx.st[key]=[x,y,a];bloodburst(cx.P,x,GY-10,30,7,5);cx.shake=mx(cx.shake,6)}}
  c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3006);g.clip();g.translate(x,y);g.rotate(a);g.drawImage(im,-pxI,-pyI);g.restore()});return[x,y,!!s]}
const xraySk=cx=>memo7(cx,'xsk',()=>{const[sk]=skelR(cx);return lumMix(sk,[205,230,255],.55,.7)});
function vcol(cx,k,col,key){const q=fl(clamp(k,0,1)*6);return memo7(cx,'vc'+key+q,()=>{const kk=q/6;return mapPix(cx.L,(i,x,y,D)=>{const v=vein(x,y);if(v<.2*kk){const e=1-v/(.2*kk);D[i]+=(col[0]-D[i])*e;D[i+1]+=(col[1]-D[i+1])*e;D[i+2]+=(col[2]-D[i+2])*e}})})}
const iceIm=cx=>memo7(cx,'iceI',()=>iceOf(cx.L,[150,210,255]));
const icyTex=()=>{if(!icyTex.v&&gutSolid().width>20)icyTex.v=lumMix(gutSolid(),[170,210,250],.45,.6);return icyTex.v||gutSolid()};
function frostCreep(cx,c,t,dur=16,im=iceIm(cx)){if(t===1)FS('frost');stand7(cx,c);const line=GY-hgt7(cx)*mn(1.05,t/dur);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,line,8000,3000);g.clip();g.drawImage(im,sx0(cx),sy0(cx));g.restore()});if(t%2===0)sparkleBody(cx,[230,245,255],2)}
const shards=(cx,x,y,n=60)=>{for(let q=0;q<n;q++)cx.P.add(x+U(-50,50),y+U(-60,60),U(-8,8),U(-10,1),U(1.5,3),[235,248,255],{life:RI(30,50),kind:'spark'})};
const iceFloor=(d,x,t,t0,w=130)=>{if(t>t0)d.ellipse([x-w,GY-5,x+w,GY+12],[190,225,255,mn(160,(t-t0)*10)])};

/* 507 Lightning Fork: one bolt forks three ways and blows open the head, chest and legs */
function m_fork(cx,t,c,d){const H=[[.5,.1,16,16,5],[.45,.42,26,24,6],[.55,.74,16,20,7]],T=[6,10,14],n=T.filter(x=>t>=x).length,im=charOf(cx,n*.15,1);
  if(t<40)put(c,n?holedIm(cx,H.slice(0,n),im,'fk'+n):cx.L,sx0(cx)+(t<20&&t>4?U(-3,3):0),sy0(cx));else topple(c,holedIm(cx,H,charOf(cx,.45,1),'fk4'),sx0(cx),sy0(cx),pivot(cx,1),tang(t-40),1);
  T.forEach((x,i)=>{const hx=sx0(cx)+bb7(cx)[0]+(bb7(cx)[2]-bb7(cx)[0])*H[i][0],hy=fracY(cx,H[i][1]);if(t>=x-2&&t<x+3){lightning(d,LX,-10,LX+20,GY-460,[215,230,255],8,x);lightning(d,LX+20,GY-460,hx,hy,[215,230,255],5,x+i)}if(t===x){bloodburst(cx.P,hx,hy,50,10,8);gibOut(cx,hx,hy,5,9,9);ember(cx,hx,hy,10);cx.shake=10;flashS(cx,[225,235,255],140)}});
  if(t>14&&t<60&&t%3===0)smoke(cx.P,bodyX(cx),fracY(cx,U(0,.8)),1,[90,88,86],20);if(t===10)text(cx,'*KRAKA-KOOM*',48,top7(cx)-70,[220,235,255]);gore_pool(d,LX,t,8,60,3,150)}
/* 508 Electric Dance: jerked around by the current, flickering to bone, until they drop as charred bones */
function m_edance(cx,t,c,d){const R=Rng(t*13+5),k=mn(1,t/44),[,sx,sy]=skelR(cx);
  if(t<44){const a=t>4?R.uniform(-.2,.2):0,dx=R.uniform(-10,10),xr=t>10&&t%4<2,im=xr?xraySk(cx):charOf(cx,k*.7,1),x0=xr?sx:sx0(cx),y0=xr?sy:sy0(cx),px=bodyX(cx);
    c.fn(g=>{g.save();g.translate(px+dx,GY);g.rotate(a);g.drawImage(im,x0-px,y0-GY);g.restore()});if(xr)c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.45),200,[150,200,255],.4));if(t%3!==2)lightning(d,cx.wx+60,GY-190,bodyX(cx)+dx,fracY(cx,.35),[195,220,255],5,t);arcs(cx,d,t)}
  else collapse_bones(cx,t-44,c,d,LX);if(t===44){ashFlakes(cx,60,[40,36,34]);bloodburst(cx.P,bodyX(cx),fracY(cx,.5),40,8,6,[60,10,10]);cx.shake=8}if(t===10)text(cx,'*BZZZZZZT*',44,top7(cx)-60,[210,230,255]);if(t>44)d.ellipse([LX-90,GY-6,LX+90,GY+12],[22,18,16,200])}
/* 509 Head Blowout: a bolt hits them on the crown and the head bursts; the body stands spurting, then falls */
function m_headblow(cx,t,c,d){const[head,body,yc]=tearTB(cx,.2,'hbo',charOf(cx,.25,1)),Y=sy0(cx)+yc;
  if(t<8){stand7(cx,c,t>4?3:0);if(t>3)lightning(d,bodyX(cx)+10,-10,bodyX(cx),top7(cx)+10,[220,235,255],8,t)}else if(t<44){put(c,body,sx0(cx),sy0(cx));if(t%2===0)bloodburst(cx.P,bodyX(cx),Y,10,4,14);if(t%3===0)smoke(cx.P,bodyX(cx),Y-10,1,[90,88,86],10)}else topple(c,body,sx0(cx),sy0(cx),pivot(cx,1),tang(t-44),1);
  if(t===8){chunks(cx.P,head,sx0(cx),sy0(cx),6,4,14,18,null,bodyX(cx),Y-30);gibOut(cx,bodyX(cx),Y-30,10,12,16);bloodburst(cx.P,bodyX(cx),Y-20,160,16,18);ember(cx,bodyX(cx),Y-30,20);cx.shake=16;flashS(cx,[225,235,255],180);text(cx,'*KA-POW*',52,top7(cx)-70,[220,235,255])}gore_pool(d,LX,t,10,60,3,150)}
/* 510 Lightning Lift: the current lifts them off the floor, cooks them, then drops them so hard they burst */
function m_elift(cx,t,c,d){const lift=t<10?0:t<40?mn(160,(t-10)*8):mx(0,160-.5*1.6*ipow(t-40,2)),k=mn(1,t/40);
  if(!cx.st.elS){stand7(cx,c,t>8?4:0,charOf(cx,k*.7,1),0,-lift);if(t<40){if(t%3!==2)lightning(d,cx.wx+60,GY-190,bodyX(cx),fracY(cx,.35)-lift,[195,220,255],5,t);arcs(cx,d,t);lightning(d,bodyX(cx),GY-lift+4,bodyX(cx)+sin(t)*40,GY,[195,220,255],3,t+7,0)}
    if(t>41&&lift<=0){cx.st.elS=1;withL(cx,charOf(cx,.7,1),()=>chunks(cx.P,cx.L,sx0(cx),sy0(cx),9,11,15,16,null,bodyX(cx),GY-40));gibOut(cx,bodyX(cx),GY-40,26,15,14);bloodburst(cx.P,bodyX(cx),GY-30,220,18,10);cx.shake=18;text(cx,'*SPLATT*',54,GY-250,[255,200,200])}}
  if(cx.st.elS)gutPile(c,LX,1,200);if(t===12)text(cx,'*BZZZRRT*',42,top7(cx)-80,[210,230,255]);if(cx.st.elS)d.ellipse([LX-170,GY-5,LX+170,GY+12],[...BLOODC,230])}
/* 511 Thunderclap: charred black by the bolts, then a thunderclap blows them into burnt meat */
function m_thunderclap(cx,t,c,d){const k=mn(1,t/28);if(t<30){stand7(cx,c,t>20?3:0,charOf(cx,k,1));if(t%6<3)lightning(d,bodyX(cx)+(t%12<6?-20:20),-10,bodyX(cx),fracY(cx,.2),[215,230,255],6,t)}
  if(t===30){chunks(cx.P,charOf(cx,1,1),sx0(cx),sy0(cx),12,15,15,14,null,bodyX(cx),fracY(cx,.5));chunks(cx.P,fleshOf(cx),sx0(cx),sy0(cx),6,7,13,12,null,bodyX(cx),fracY(cx,.5));gibOut(cx,bodyX(cx),fracY(cx,.5),20,14,14);ember(cx,bodyX(cx),fracY(cx,.5),50);bloodburst(cx.P,bodyX(cx),fracY(cx,.5),160,16,12);cx.shake=22;flashS(cx,[240,245,255],240);text(cx,'*BOOOM*',60,top7(cx)-60,[230,240,255])}
  if(t>30&&t<90&&t%3===0)smoke(cx.P,LX+U(-140,140),GY-10,1,[70,68,66],20);gore_pool(d,LX,t,30,70,4,170)}
/* 512 Live Wire: a whip of lightning slices them diagonally; the burning top half slides off */
function m_livewire(cx,t,c,d){const im=charOf(cx,.3,1),[top,bot,yc]=tearTB(cx,.42,'lw',im,null,-.55),X=sx0(cx),Y=sy0(cx);
  if(t<8){stand7(cx,c);if(t>3)lightning(d,cx.wx+60,GY-190,bodyX(cx)+80,Y+yc-50,[200,225,255],5,t)}else{if(t<44)put(c,bot,X,Y);else topple(c,bot,X,Y,pivot(cx,1),tang(t-44),1);const u=t-8;
    if(u<10)put(c,top,X+u*u*.5,Y+u*u*.3);else flyPiece(cx,c,top,'lwT',cx.lax,yc,5,2,.12,u-10,40,1.1,50,30);if(t<40)fireL(c,bodyX(cx),Y+yc+30,50,70,t,10,1)}
  if(t===8){cx.shake=12;bloodburst(cx.P,bodyX(cx),Y+yc,80,10,10);gibOut(cx,bodyX(cx),Y+yc,8,8,8);text(cx,'*SSSHHK*',46,top7(cx)-60,[220,235,255])}if(t>8&&t<44&&t%2===0)bloodburst(cx.P,bodyX(cx)+10,Y+yc+6,6,4,8);gore_pool(d,LX,t,10,60,3,150)}
/* 513 Overload Melt: the current cooks the flesh off the bones in a burning slide; the black skeleton falls */
function m_overmelt(cx,t,c,d){const[,sx,sy]=skelR(cx),k=clamp((t-10)/30,0,1),F=charOf(cx,.55,1);if(t<70)put(c,charSkel(cx),sx,sy);else collapse_bones(cx,t-70,c,d,LX);
  if(t<10)stand7(cx,c,3);else if(k<1)rowsD(cx,c,F,fr=>[sin(fr*14+t)*k*6,ipow(k,1.5)*hgt7(cx)*1.05,1+k*.3,1],2,0,0,GY);if(t<44){arcs(cx,d,t,[195,220,255],3);if(t%3!==2)lightning(d,cx.wx+60,GY-190,bodyX(cx),fracY(cx,.35),[195,220,255],4,t)}
  gutPile(c,LX,k,180,GUTS().width>20?memo7(cx,'omp',()=>lumMix(GUTS(),[50,30,24],.55,.6)):null);if(t>10&&t<60&&t%2===0)ember(cx,bodyX(cx)+U(-40,40),fracY(cx,U(.2,1)));if(t%3===0&&t<80)smoke(cx.P,bodyX(cx),fracY(cx,.3),1,[90,88,86],30);if(t===12)text(cx,'*SSSSZZZT*',42,top7(cx)-50,[210,230,255])}
/* 514 Storm Cell: the sky goes black, bolts walk toward them, the last one turns them to a burning statue that crumbles */
/* 515 Static Strip: the current strips their skin off in burning strips, then blasts the raw flesh off the bones */
function m_staticstrip(cx,t,c,d){const[,sx,sy]=skelR(cx),k=clamp((t-4)/30,0,1),F=fleshOf(cx);if(t<42){put(c,F,sx0(cx),sy0(cx));rowsD(cx,c,(t>>1)%2?memo7(cx,'ssb',()=>lumMix(cx.L,[190,220,255],.4,.8)):cx.L,(fr,y)=>{const u=k*1.25-fr;if(u<=0)return[0,0,1,1];return[((y>>3)%2?1:-1)*u*130,u*u*70,1+u*.5,mx(0,1-u*2.4)]},2);arcs(cx,d,t,[195,220,255],3)}
  else if(t<70)put(c,bloodSkel(cx),sx,sy);else collapse_bones(cx,t-70,c,d,LX);if(t<40&&t%3!==2)lightning(d,cx.wx+60,GY-190,bodyX(cx),fracY(cx,k),[195,220,255],4,t);
  if(t===42){chunks(cx.P,F,sx0(cx),sy0(cx),8,9,13,12,null,bodyX(cx),fracY(cx,.5));gibOut(cx,bodyX(cx),fracY(cx,.5),20,12,12);bloodburst(cx.P,bodyX(cx),fracY(cx,.5),200,16,12);cx.shake=16;text(cx,'*SHPLATT*',50,top7(cx)-60,[255,200,200])}if(t===6)text(cx,'*KZZZRRK*',42,top7(cx)-60,[210,230,255]);gore_pool(d,LX,t,10,60,4,170)}
/* 516 Plasma Core: a white-hot core swells in their chest, blue veins spread, then it detonates */
function m_plasmacore(cx,t,c,d){const k=mn(1,t/36),hy=fracY(cx,.38);if(t<38){stand7(cx,c,t>24?3:0,vcol(cx,k,[200,230,255],'pl'));c.fn(g=>{glowC(g,bodyX(cx),hy,40+k*160,[140,190,255],.25+k*.5);glowC(g,bodyX(cx),hy,10+k*30,[255,255,255],.9)});if(t>20)arcs(cx,d,t,[200,230,255],2)}
  if(t===38){withL(cx,charOf(cx,.6,1),()=>chunks(cx.P,cx.L,sx0(cx),sy0(cx),10,12,20,16,null,bodyX(cx),hy));gibOut(cx,bodyX(cx),hy,30,18,16);bloodburst(cx.P,bodyX(cx),hy,220,20,14);cx.shake=22;flashS(cx,[220,235,255],255);text(cx,'*VWOOOM*',58,top7(cx)-60,[210,230,255])}
  if(t>38&&t<48)c.fn(g=>glowC(g,bodyX(cx),hy,300*(1-(t-38)/10),[160,200,255],.6*(1-(t-38)/10)));gore_pool(d,LX,t,38,70,5,180)}
/* 517 Lightning Impale: a standing bolt holds them in the air until only the skeleton is left, which drops */
function m_eimpale(cx,t,c,d){const[,sx,sy]=skelR(cx),k=clamp((t-10)/34,0,1),lift=t<50?mn(50,t*3):0;
  if(t<50){put(c,xraySk(cx),sx+U(-2,2),sy-lift);put(c,memo7(cx,'eif'+fl(k*8),()=>fade(charOf(cx,k,1),1-k)),sx0(cx)+U(-3,3),sy0(cx)-lift);lightning(d,bodyX(cx),-10,bodyX(cx),GY,[215,235,255],7+(t%3),t);arcs(cx,d,t);c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.45)-lift,180,[150,200,255],.35))}
  else collapse_bones(cx,t-50,c,d,LX);if(t===50){cx.shake=10;ashFlakes(cx,50,[50,46,44])}if(t===6)text(cx,'*ZZZZZRRRAAK*',42,top7(cx)-90,[220,235,255]);if(t<50&&t%2===0)ember(cx,bodyX(cx)+U(-40,40),fracY(cx,U(0,1))-lift);d.ellipse([LX-100,GY-6,LX+100,GY+12],[22,18,16,mn(200,t*8)])}
/* 518 Arc Dismember: arcs slice them into pieces that fly off burning */
function m_arcdis(cx,t,c,d){const im=charOf(cx,.3,1),[top,bot,yc]=tearTB(cx,.45,'ad',im),[tl,tr]=tearLR(cx,'adl',top),X=sx0(cx),Y=sy0(cx);
  if(t<10){stand7(cx,c,4);arcs(cx,d,t,[195,220,255],4);return}const u=t-10;flyPiece(cx,c,tl,'adA',cx.lax,yc,-8,-15,-.12,u,40);flyPiece(cx,c,tr,'adB',cx.lax,yc,9,-13,.14,u,40);
  if(t<40)put(c,bot,X,Y);else topple(c,bot,X,Y,pivot(cx,1),tang(t-40),1);if(u<8)for(let i=0;i<3;i++)lightning(d,bodyX(cx)-80,Y+yc+i*20-20,bodyX(cx)+80,Y+yc-i*20+20,[195,220,255],3,t*3+i,0);
  if(t===10){gibOut(cx,bodyX(cx),Y+yc,16,12,14);bloodburst(cx.P,bodyX(cx),Y+yc,160,15,14);ember(cx,bodyX(cx),Y+yc,30);cx.shake=16;text(cx,'*KZZAKK*',50,top7(cx)-60,[220,235,255])}if(t>10&&t<40&&t%2===0)bloodburst(cx.P,bodyX(cx),Y+yc,6,4,10);gore_pool(d,LX,t,10,70,4,180)}
/* 519 Torso Toss: the upper body is torn off and hurled at the winner's feet; the legs stand spurting */
function m_torsotoss(cx,t,c,d){const[top,bot,yc]=tearTB(cx,.48,'tts'),X=sx0(cx),Y=sy0(cx);
  if(t<10){rowsD(cx,c,redTint(cx,t/30),fr=>[sin(t*2)*3,fr<.48?-t*1.5:0,1,1],2)}else{if(t<46)put(c,bot,X,Y);else topple(c,bot,X,Y,pivot(cx,1),tang(t-46),1);flyPiece(cx,c,top,'tsT',cx.lax,yc,-11,-15,-.13,t-10,45)}
  if(t===10){gibOut(cx,bodyX(cx),Y+yc,18,10,12);bloodburst(cx.P,bodyX(cx),Y+yc,160,14,14);cx.shake=16;text(cx,'*RRRIPP*',54,top7(cx)-60,[255,200,200])}if(t>10&&t<46&&t%2===0)bloodburst(cx.P,bodyX(cx),Y+yc,10,4,15);if(t===4)text(cx,'*nnggh*',34,top7(cx)-40,[255,220,220]);gutPile(c,LX,clamp((t-12)/20,0,1),150);gore_pool(d,LX,t,10,60,4,180)}
/* 520 Belly Burst: the belly bursts and an avalanche of guts pours out; they sink to their knees in it */
function m_bellyburst(cx,t,c,d){const H=[[.5,.52,40,34,61]],k=mn(1,mx(0,t-4)/5),hy=fracY(cx,.52),sink=clamp((t-20)/24,0,1)*hgt7(cx)*.22;
  if(t<50){if(t<4)stand7(cx,c,3,redTint(cx,.2));else rowsD(cx,c,holedIm(cx,H,cx.L,'bbI'),fr=>[0,fr<.6?sink:fr<.75?sink*(.75-fr)/.15:0,1+(fr>.6&&fr<.75?sink/200:0),1],2,0,0,GY)}else topple(c,holedIm(cx,H,cx.L,'bbI'),sx0(cx),sy0(cx)+sink,pivot(cx,-1),tang(t-50),-1);
  if(t>=6&&t<46)gibOut(cx,bodyX(cx)-6,hy+sink,3,4,-1);gutPile(c,LX-10,clamp((t-6)/30,0,1),270);
  if(t===5){bloodburst(cx.P,bodyX(cx),hy,160,12,8);gibOut(cx,bodyX(cx),hy,16,10,8);cx.shake=14;text(cx,'*SPLOOSH*',50,top7(cx)-50,[255,200,200])}gore_pool(d,LX,t,6,80,4,190)}
/* 521 Back Breaker: they bend backwards at the waist until the spine snaps and the top half hangs open */
function m_backbreak(cx,t,c,d){const[top,bot,yc]=tearTB(cx,.5,'bk'),X=sx0(cx),Y=sy0(cx),b=bb7(cx),hx=bodyX(cx)+(b[2]-b[0])*.3,hy=Y+yc,a=t<4?0:mn(2.7,ipow((t-4)/24,1.4)*2.7);
  if(t<54)put(c,bot,X,Y);if(t<54)c.fn(g=>{g.save();g.translate(hx,hy);g.rotate(a);g.drawImage(top,X-hx,Y-hy);g.restore()});else{topple(c,bot,X,Y,pivot(cx,1),tang(t-54),1);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3006);g.clip();g.translate(pivot(cx,1),GY);g.rotate(tang(t-54));g.translate(hx-pivot(cx,1),hy-GY);g.rotate(2.7);g.drawImage(top,X-hx,Y-hy);g.restore()})}
  if(t===20){cx.shake=14;bloodburst(cx.P,hx-20,hy,140,12,10);gibOut(cx,hx-20,hy,12,8,10);text(cx,'*KRRAAACK*',52,top7(cx)-60,[255,220,200])}if(t>20&&t<54&&t%2===0)bloodburst(cx.P,hx-20,hy,6,4,4);gutPile(c,LX+10,clamp((t-24)/20,0,1),140);gore_pool(d,LX,t,20,60,4,170)}
/* 522 Diagonal Slice: cut clean through on a slant; the top half slides down the cut and drops */
function m_diag(cx,t,c,d){const[top,bot,yc]=tearTB(cx,.45,'dg',cx.L,null,.7),X=sx0(cx),Y=sy0(cx);
  if(t<6){stand7(cx,c);if(t>2)c.fn(g=>{g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2;g.beginPath();g.moveTo(bodyX(cx)-70,Y+yc-49);g.lineTo(bodyX(cx)+70,Y+yc+49);g.stroke()});return}
  const u=t-6;if(t<46)put(c,bot,X,Y);else topple(c,bot,X,Y,pivot(cx,-1),tang(t-46),-1);if(u<14)put(c,top,X+u*u*.45,Y+u*u*.31);else flyPiece(cx,c,top,'dgT',cx.lax,yc,9,6,.13,u-14,40,1.1,88,61);
  if(t===6){bloodburst(cx.P,bodyX(cx),Y+yc,60,8,8);cx.shake=8;text(cx,'*SHHNK*',46,top7(cx)-60,[255,230,220])}if(t>6&&t<46&&t%2===0)bloodburst(cx.P,bodyX(cx),Y+yc,8,5,10);gutPile(c,LX,clamp((t-20)/20,0,1),130);gore_pool(d,LX,t,8,60,4,170)}
/* 523 Gut Geyser: the head is ripped off and guts and blood erupt out of the neck like a geyser */
function m_gutgeyser(cx,t,c,d){const[head,body,yc]=tearTB(cx,.2,'gy'),X=sx0(cx),Y=sy0(cx),ny=Y+yc,sink=clamp((t-36)/12,0,1)*hgt7(cx)*.2;
  if(t<4){stand7(cx,c,3);return}flyPiece(cx,c,head,'gyH',cx.lax,yc*.6,3,-22,.22,t-4,24);
  if(t<50)rowsD(cx,c,body,fr=>[0,fr<.6?sink:fr<.75?sink*(.75-fr)/.15:0,1,1],2,0,0,GY);else topple(c,body,X,Y+sink,pivot(cx,1),tang(t-50),1);
  if(t<40){gibOut(cx,bodyX(cx),ny,t%2?2:1,4,22);bloodburst(cx.P,bodyX(cx),ny,14,4,22)}if(t===4){cx.shake=14;text(cx,'*SHPLORRT*',50,top7(cx)-90,[255,200,200])}gutPile(c,LX,clamp((t-14)/30,0,1),200);gore_pool(d,LX,t,8,80,5,210)}
/* 524 Pancake: slammed flat into the floor by an unseen weight; guts splash out of the sides */
function m_pancake(cx,t,c,d){const k=t<4?0:mn(1,(t-4)/5),b=bb7(cx),w=(b[2]-b[0])*(1+k*1.6),h=(b[3]-b[1])*(1-k*.86);if(t<4){stand7(cx,c,0,cx.L,0,0);return}
  const im=memo7(cx,'pcI',()=>{const o=copy(cx.L),g=g2(o);g.globalCompositeOperation='source-atop';g.globalAlpha=.45;g.drawImage(fleshOf(cx),0,0);return crop(o,b[0],b[1],b[2],b[3])});c.fn(g=>g.drawImage(im,bodyX(cx)-w/2,GY-h+4,w,h));
  if(t===9){gibOut(cx,bodyX(cx),GY-20,30,18,8);bloodburst(cx.P,bodyX(cx),GY-20,260,20,6);bones_burst(cx,bodyX(cx),GY-20,10);cx.shake=22;text(cx,'*SPLUTCH*',56,GY-220,[255,200,200])}gutPile(c,LX,clamp((t-9)/8,0,1),260);gore_pool(d,LX,t,8,120,8,260)}
/* 525 Crusher: their waist is squeezed to nothing, guts bursting out of the sides, until the top falls off */
function m_crusher(cx,t,c,d){const k=clamp((t-4)/30,0,1),[top,bot,yc]=tearTB(cx,.5,'cr'),X=sx0(cx),Y=sy0(cx),wy=Y+yc;
  if(t<36){rowsD(cx,c,t>10?memo7(cx,'crI',()=>holedIm(cx,[[.2,.5,14,16,71],[.8,.5,14,16,72]],cx.L,'crH')):cx.L,fr=>[0,0,mx(.08,1-k*.92*Math.exp(-ipow((fr-.5)/.07,2)))+k*.25*Math.exp(-ipow((fr-.38)/.08,2))+k*.25*Math.exp(-ipow((fr-.62)/.08,2)),1],2);if(t>8&&t%2===0){gibOut(cx,bodyX(cx)-40,wy,1,8,4);gibOut(cx,bodyX(cx)+40,wy,1,8,4);bloodburst(cx.P,bodyX(cx),wy,10,10,4)}}
  else{put(c,bot,X,Y);flyPiece(cx,c,top,'crT',cx.lax,yc,-3,-2,-.1,t-36,40)}if(t===36){cx.shake=14;gibOut(cx,bodyX(cx),wy,14,10,10);bloodburst(cx.P,bodyX(cx),wy,140,12,10);text(cx,'*SKWELCH*',50,top7(cx)-60,[255,200,200])}gutPile(c,LX,clamp((t-14)/30,0,1),170);gore_pool(d,LX,t,10,60,4,180)}
/* 526 Shred: unseen blades slice them into strips that slide apart and slump into a heap */
function m_shred(cx,t,c,d){const N=7,b=bb7(cx),T=gutSolid(),S=memo7(cx,'shS',()=>{const o=[];for(let i=0;i<N;i++){const y0=fl(b[1]+(b[3]-b[1])*i/N),y1=fl(b[1]+(b[3]-b[1])*(i+1)/N),pc=crop(cx.L,0,y0,cx.L.width,y1),g=g2(pc);g.globalCompositeOperation='source-atop';if(i)g.drawImage(T,b[0],0,b[2]-b[0],6);if(i<N-1)g.drawImage(T,b[0],pc.height-6,b[2]-b[0],6);o.push([pc,y0])}return o});
  if(t<6){stand7(cx,c);return}const u=t-6;for(let i=0;i<N;i++){const[pc,y0]=S[i],dir=i%2?1:-1,dx=dir*mn(50,u*u*.4)*(1-i/N*.4),Y0=sy0(cx)+y0,fall=u>14?mn(GY-(Y0+pc.height)-(N-1-i)*7,.5*1.1*ipow(u-14,2)):0;put(c,pc,sx0(cx)+dx,Y0+mx(0,fall))}
  if(t===6){for(let i=1;i<N;i++)bloodburst(cx.P,bodyX(cx),fracY(cx,i/N),20,9,6);cx.shake=14;text(cx,'*SHK-SHK-SHK*',46,top7(cx)-60,[255,230,220])}if(u>0&&u<30&&u%3===0)bloodburst(cx.P,bodyX(cx),fracY(cx,U(.1,.9)),6,5,4);gutPile(c,LX,clamp((t-26)/16,0,1),170);gore_pool(d,LX,t,8,70,4,190)}
/* 527 Vivisection: a long cut opens them from chest to groin; the organs slide out and they fall back */
function m_vivisect(cx,t,c,d){const w=t<4?0:mn(1,(t-4)/14),H=[[.5,.5,4+w*28,70,91]],ht=prop('heart',{h:64});if(t<44)holed(cx,c,H,t<4?0:1,cx.L,null,'vv'+fl(w*8));else topple(c,holedIm(cx,[[.5,.5,32,70,91]],cx.L,'vvI'),sx0(cx),sy0(cx),pivot(cx,1),tang(t-44),1);
  if(t>=12&&t<42&&t%2===0)gibOut(cx,bodyX(cx),fracY(cx,U(.45,.6)),2,3,-1);if(t===20)cx.P.add(bodyX(cx),fracY(cx,.4),-2,-1,0,null,{img:ht,vr:6});if(t>4&&t<44&&t%3===0)bloodburst(cx.P,bodyX(cx),fracY(cx,U(.3,.7)),6,3,1);
  if(t===5){cx.shake=8;text(cx,'*SHHHLICK*',46,top7(cx)-60,[255,200,200])}gutPile(c,LX-10,clamp((t-14)/26,0,1),200);gore_pool(d,LX,t,8,60,4,170)}
/* 528 Decompression: their whole body swells, veins straining, then blows apart leaving only the boots */
function m_decomp(cx,t,c,d){const k=mn(1,t/32),boots=partBelow(cx,.9);if(t<34)rowsD(cx,c,vcol(cx,k,[150,10,20],'dc'),fr=>[sin(t*1.7)*k*3,0,1+k*.4*sin(fr*PI)+k*.06*sin(t*1.3+fr*9),1],2);else put(c,boots,sx0(cx),sy0(cx)+bb7(cx)[1]+(bb7(cx)[3]-bb7(cx)[1])*.9);
  if(t===34){chunks(cx.P,cx.L,sx0(cx),sy0(cx),10,12,22,18,null,bodyX(cx),fracY(cx,.45));chunks(cx.P,fleshOf(cx),sx0(cx),sy0(cx),6,7,20,16,null,bodyX(cx),fracY(cx,.45));gibOut(cx,bodyX(cx),fracY(cx,.45),40,20,18);bloodburst(cx.P,bodyX(cx),fracY(cx,.45),300,22,16);cx.shake=22;flashS(cx,[255,200,200],140);text(cx,'*KA-SPLOOSH*',56,top7(cx)-60,[255,200,200])}
  if(t>34&&t<70&&t%2===0)bloodburst(cx.P,bodyX(cx),GY-30,6,3,10);gutPile(c,LX,clamp((t-36)/14,0,1),230);gore_pool(d,LX,t,34,90,6,240)}
/* 529 Meat Rain: blasted up out of sight; a moment later they come down as a rain of meat and blood */
function m_meatrain(cx,t,c,d){const up=t<8?0:ipow(t-8,2)*3;if(t<8)stand7(cx,c,3);else if(sy0(cx)-up+cx.L.height>-50)stand7(cx,c,0,redTint(cx,.2),0,-up);
  if(t===8){bloodburst(cx.P,bodyX(cx),GY-20,80,10,20);cx.shake=12;text(cx,'*FWOOMP*',48,top7(cx)-60,[255,220,220])}if(t>30&&t<74){const G=gibs();if(G.length&&t%2===0)for(let q=0;q<2;q++)cx.P.add(LX+U(-160,160),-20,U(-1,1),U(4,9),0,null,{img:G[RI(0,G.length-1)],vr:U(-20,20)});for(let q=0;q<4;q++)cx.P.add(LX+U(-180,180),-10,U(-.5,.5),U(6,12),U(2,4))}
  if(t===52)text(cx,'*splat splat splat*',36,GY-300,[255,200,200]);gutPile(c,LX,clamp((t-40)/34,0,1),240);gore_pool(d,LX,t,36,90,3,230)}
/* 530 Clean Through: a hole is blasted clean through their chest; light shows through it before they fall */
function m_through(cx,t,c,d){const H=[[.5,.36,26,28,103]],X=sx0(cx),Y=sy0(cx),im=memo7(cx,'thI',()=>{const o=copy(cx.L),g=g2(o),p=holePts(cx,H[0],1).map(v=>[v[0]-X,v[1]-Y]),path=()=>{g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath()};
    g.save();g.globalCompositeOperation='source-atop';g.lineWidth=22;g.strokeStyle=g.createPattern(gutSolid(),'repeat');path();g.stroke();g.lineWidth=3;g.strokeStyle='rgba(70,0,6,.9)';g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0]*1.0,v[1]):g.moveTo(v[0],v[1]));g.stroke();g.restore();g.globalCompositeOperation='destination-out';path();g.fill();return o});
  if(t<6)stand7(cx,c);else if(t<40)put(c,im,X,Y);else topple(c,im,X,Y,pivot(cx,-1),tang(t-40),-1);
  if(t===6){bloodburst(cx.P,bodyX(cx)+20,fracY(cx,.36),180,16,6);for(const q of cx.P.p)if(q.vx<0&&!q.img)q.vx=-q.vx*1.3;gibOut(cx,bodyX(cx)+30,fracY(cx,.36),16,10,6);for(const q of cx.P.p)if(q.img&&q.vx<0)q.vx=-q.vx;cx.shake=16;flashS(cx,[255,240,220],120);text(cx,'*KA-THUNK*',50,top7(cx)-60,[255,220,200])}
  if(t>6&&t<40&&t%3===0)bloodburst(cx.P,bodyX(cx),fracY(cx,.42),5,3,1);gore_pool(d,LX+40,t,8,60,4,170)}
/* 531 Head Split: the skull splits in two, the halves falling to either side, and the body drops */
function m_headsplit(cx,t,c,d){const[head,body,yc]=tearTB(cx,.21,'hs2'),[hl,hr]=tearLR(cx,'hsL',head),X=sx0(cx),Y=sy0(cx),sink=clamp((t-30)/12,0,1)*hgt7(cx)*.2;
  if(t<6){stand7(cx,c,t>2?3:0);return}const u=t-6;flyPiece(cx,c,hl,'hsA',cx.lax,yc*.6,-5,-8,-.15,u,22);flyPiece(cx,c,hr,'hsB',cx.lax,yc*.6,6,-7,.16,u,22);
  if(t<46)rowsD(cx,c,body,fr=>[0,fr<.6?sink:fr<.75?sink*(.75-fr)/.15:0,1,1],2,0,0,GY);else topple(c,body,X,Y+sink,pivot(cx,-1),tang(t-46),-1);
  if(t===6){bloodburst(cx.P,bodyX(cx),Y+yc-20,140,12,14);gibOut(cx,bodyX(cx),Y+yc-10,8,8,10);cx.shake=14;text(cx,'*KRAK*',52,top7(cx)-80,[255,220,200])}if(t>6&&t<46&&t%2===0)bloodburst(cx.P,bodyX(cx),Y+yc,8,4,14);gore_pool(d,LX,t,8,70,4,180)}
/* 532 Organ Burst: every organ bursts out of their chest at once; the empty body topples */
function m_organburst(cx,t,c,d){const H=[[.5,.4,36,40,111]],hy=fracY(cx,.4),ht=prop('heart',{h:64}),sp=prop('gore_0',{h:150,raw:1});
  if(t<10){stand7(cx,c,t>3?4:0,vcol(cx,t/10,[140,10,20],'ob'));return}if(t<44)put(c,holedIm(cx,H,cx.L,'obI'),sx0(cx),sy0(cx));else topple(c,holedIm(cx,H,cx.L,'obI'),sx0(cx),sy0(cx),pivot(cx,1),tang(t-44),1);
  if(t===10){gibOut(cx,bodyX(cx),hy,30,16,16);cx.P.add(bodyX(cx),hy,-9,-14,0,null,{img:ht,vr:14});if(sp.width>4)cx.P.add(bodyX(cx),hy,8,-12,0,null,{img:resize(sp,sp.width*.6,sp.height*.6),vr:-10});bloodburst(cx.P,bodyX(cx),hy,220,18,14);cx.shake=18;text(cx,'*SPLORCH*',54,top7(cx)-60,[255,200,200])}
  if(t>10&&t<44&&t%2===0)bloodburst(cx.P,bodyX(cx),hy+20,6,3,2);gutPile(c,LX,clamp((t-14)/16,0,1),170);gore_pool(d,LX,t,10,70,4,190)}
/* 533 Skeleton Yank: the skeleton is ripped up and out through the top of the head; the skin collapses */
function m_skelyank(cx,t,c,d){const[,sx,sy]=skelR(cx),bs=bloodSkel(cx),k=clamp((t-6)/16,0,1),up=k*hgt7(cx)*1.15+(t>22?ipow(t-22,2)*2:0),sag=clamp((t-12)/24,0,1),P=pale10(cx,.6);
  rowsD(cx,c,t<8?cx.L:P,fr=>[sin(fr*8)*sag*10,ipow(sag,1.4)*hgt7(cx)*(1-fr)*.92,1+sag*.7*fr,1],2,0,0,GY);if(t>=6&&sy-up+bs.height>-20)c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,top7(cx)+3000);g.clip();g.drawImage(bs,sx,sy-up);g.restore()});
  if(t>6&&t<26&&t%2===0){bloodburst(cx.P,bodyX(cx),top7(cx),14,6,14);gibOut(cx,bodyX(cx),top7(cx),1,5,10)}if(t>=60){if(t===60){for(let q=0;q<22;q++)cx.P.add(LX+U(-60,60),-20-U(0,200),U(-2,2),U(4,8),0,null,{img:bonePiece(RI(18,40),8,[70,50,40]),vr:U(-25,25)});cx.P.add(LX,-30,0,6,0,null,{img:prop('skull',{h:48}),vr:8})}collapse_bones(cx,mx(0,t-74),c,d,LX)}
  if(t===8){cx.shake=12;text(cx,'*SHHLOOOORP*',48,top7(cx)-60,[255,200,200])}gore_pool(d,LX,t,8,60,4,170)}
/* 534 Burnt to Bone: fire climbs them and the burnt flesh drops off in chunks, bottom to top, baring the black skeleton */
function m_burnbone(cx,t,c,d){const[,sx,sy]=skelR(cx),k=clamp((t-6)/32,0,1),line=GY-hgt7(cx)*k,im=charOf(cx,mn(1,t/16),1);
  if(t<66)put(c,charSkel(cx),sx,sy);else collapse_bones(cx,t-66,c,d,LX);if(k<1)rowsD(cx,c,im,fr=>fr>1-k?null:[0,0,1,1],2);
  if(t>6&&k<1){fireL(c,bodyX(cx),line+20,80,90,t,16,1);if(t%2===0){const b=bb7(cx),strip=memo7(cx,'bbs'+fl(k*20),()=>{const y0=fl(b[1]+(b[3]-b[1])*(1-k)-6);return crop(im,0,mx(0,y0),im.width,mn(im.height,y0+14))});chunks(cx.P,strip,sx0(cx),line-8,5,1,5,6,null,bodyX(cx),line)}}
  if(t>30&&t<80&&t%3===0)smoke(cx.P,bodyX(cx),top7(cx)-10,1,[95,92,90],30);if(t>38&&t<66&&t%2===0)ember(cx,bodyX(cx)+U(-30,30),fracY(cx,U(0,1)));if(t===8)text(cx,'*FWOOSH*',42,top7(cx)-50,[255,180,90]);d.ellipse([LX-100,GY-6,LX+100,GY+12],[24,18,14,mn(200,t*6)])}
/* 535 Flayed: a red flash takes the skin, the raw muscle stands a moment, then slides off the bones */
function m_flayed(cx,t,c,d){const[,sx,sy]=skelR(cx),F=fleshOf(cx),k=clamp((t-30)/26,0,1);if(t<74)put(c,bloodSkel(cx),sx,sy);else collapse_bones(cx,t-74,c,d,LX);
  if(t<6)stand7(cx,c,3,redTint(cx,t/12));else if(k<1)rowsD(cx,c,F,fr=>[sin(fr*14)*k*6+(t<30?U(-1,1):0),ipow(k,1.6)*hgt7(cx)*1.05,1+k*.3,1],2,0,0,GY);
  if(t===6){chunks(cx.P,cx.L,sx0(cx),sy0(cx),7,9,10,10,null,bodyX(cx),fracY(cx,.5));bloodburst(cx.P,bodyX(cx),fracY(cx,.5),200,14,10);cx.shake=14;flashS(cx,[200,0,0],150);text(cx,'*SKRRRTCH*',48,top7(cx)-60,[255,200,200])}
  if(t>6&&t<56&&t%3===0)bloodburst(cx.P,bodyX(cx)+U(-40,40),fracY(cx,U(0,1)),4,2,0);gutPile(c,LX,k,190);gore_pool(d,LX,t,6,70,4,180)}
/* 536 Skeleton Shatter: the flesh flickers away to bare bone, then the skeleton explodes into pieces */
function m_skelshatter(cx,t,c,d){const[,sx,sy]=skelR(cx);if(t<20){if(t>4&&(t>>1)%2)put(c,xraySk(cx),sx,sy);else stand7(cx,c,t>4?3:0,t>4?memo7(cx,'ssw',()=>lumMix(cx.L,[255,240,230],.5,.8)):cx.L)}else if(t<36)put(c,ivorySkel(cx),sx+(t>30?U(-3,3):0),sy);
  if(t===20){chunks(cx.P,fleshOf(cx),sx0(cx),sy0(cx),7,8,13,12,null,bodyX(cx),fracY(cx,.5));bloodburst(cx.P,bodyX(cx),fracY(cx,.5),200,16,12);cx.shake=12;text(cx,'*SPLASH*',46,top7(cx)-60,[255,200,200])}
  if(t===36){bones_burst(cx,bodyX(cx),fracY(cx,.4),34);cx.P.add(bodyX(cx),fracY(cx,.06),-6,-16,0,null,{img:prop('skull',{h:48}),vr:18});chunks(cx.P,ivorySkel(cx),sx,sy,6,10,16,14,null,bodyX(cx),fracY(cx,.45));cx.shake=16;text(cx,'*KRAKKK*',52,top7(cx)-60,[255,240,220])}
  gore_pool(d,LX,t,20,70,4,180)}
/* 537 Melt Pool: they melt into a pool of blood and flesh and the skeleton sinks down into it */
function m_meltpool(cx,t,c,d){const[,sx,sy]=skelR(cx),k=clamp((t-6)/30,0,1),sink=clamp((t-34)/30,0,1)*hgt7(cx)*1.05,F=memo7(cx,'mpF',()=>{const o=copy(cx.L),g=g2(o);g.globalCompositeOperation='source-atop';g.globalAlpha=.5;g.drawImage(fleshOf(cx),0,0);return o});
  if(sink<hgt7(cx))c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3000);g.clip();g.drawImage(bloodSkel(cx),sx,sy+sink);g.restore()});if(k<1)rowsD(cx,c,t<6?cx.L:F,fr=>{const u=k*1.6-(1-fr)*.6;return u>0?[sin(fr*20+t*.3)*u*8,u*hgt7(cx)*(1-fr*.5),1+u*.7,1]:[0,0,1,1]},2,0,0,GY);
  c.fn(g=>{if(k>0){g.fillStyle=`rgba(110,6,10,${mn(.95,k)})`;g.beginPath();g.ellipse(bodyX(cx),GY+2,60+k*110,6+k*12,0,0,2*PI);g.fill()}});gutPile(c,LX,k*.7,200);if(t>34&&t<64&&t%3===0)bloodburst(cx.P,bodyX(cx)+U(-40,40),GY-6,4,3,5);
  if(t===8)text(cx,'*BLLRRRBBLE*',44,top7(cx)-50,[255,190,170]);if(t>6&&t<70&&t%4===0)cx.P.add(bodyX(cx)+U(-90,90),GY-4,0,-1.5,U(3,6),[160,20,20],{life:12,g:-.05})}
/* 538 Bone Spear: the skeleton tears out through their front and flies at the winner; the empty body slumps */
function m_bonespear(cx,t,c,d){const[,sx,sy]=skelR(cx),bs=bloodSkel(cx),u=t-8,sag=clamp((t-10)/24,0,1),P=pale10(cx,.5);
  rowsD(cx,c,t<8?cx.L:P,fr=>[sin(fr*8)*sag*10,ipow(sag,1.4)*hgt7(cx)*(1-fr)*.9,1+sag*.6*fr,1],2,0,0,GY);
  if(u>=0&&u<14){const x=sx-u*24,y=sy-sin(u/14*PI)*40;c.fn(g=>{g.save();g.translate(x+bs.width/2,y+bs.height/2);g.rotate(-u*.03);g.drawImage(bs,-bs.width/2,-bs.height/2);g.restore()})}else if(u>=14)collapse_bones(cx,u-14,c,d,LX-330);
  if(u===14){cx.shake=12;bloodburst(cx.P,LX-330,GY-40,40,8,8)}if(t===8){bloodburst(cx.P,bodyX(cx)-20,fracY(cx,.4),200,16,8);for(const q of cx.P.p)if(q.vx>0&&!q.img)q.vx=-q.vx;gibOut(cx,bodyX(cx)-20,fracY(cx,.4),14,10,8);cx.shake=16;text(cx,'*SHHRRRAK*',50,top7(cx)-60,[255,200,200])}gore_pool(d,LX,t,8,70,4,180)}
/* 539 Skull Crush: the head is crushed down into the shoulders until it bursts; the body drops */
function m_skullcrush(cx,t,c,d){const k=clamp((t-2)/20,0,1),hf=.2,[,body,yc]=tearTB(cx,hf,'skc'),Y=sy0(cx);
  if(t<22){rowsD(cx,c,t>8?redTint(cx,k*.4):cx.L,fr=>fr<hf?[sin(t*2)*k*3,(hf-fr)*hgt7(cx)*k*.85,1+k*.8*(1-fr/hf),1]:[0,0,1,1],2);if(t%4===0)bloodburst(cx.P,bodyX(cx),fracY(cx,hf*.6),12,6,6)}
  else if(t<46){put(c,body,sx0(cx),Y);if(t%2===0)bloodburst(cx.P,bodyX(cx),Y+yc,8,4,12)}else topple(c,body,sx0(cx),Y,pivot(cx,-1),tang(t-46),-1);
  if(t===22){bloodburst(cx.P,bodyX(cx),Y+yc-10,200,16,12);gibOut(cx,bodyX(cx),Y+yc-10,12,10,10);bones_burst(cx,bodyX(cx),Y+yc-10,6);cx.shake=16;text(cx,'*KRUNCH*',54,top7(cx)-60,[255,220,200])}gore_pool(d,LX,t,10,70,4,180)}
/* 540 Ribs Out: the ribcage bursts out through the chest; the heart goes with it and they fall back */
function m_ribsout(cx,t,c,d){const[sk,sx,sy]=skelR(cx),H=[[.5,.32,34,40,121]],hy=fracY(cx,.32),rib=prop('ribcage',{h:fl(hgt7(cx)*.34),raw:1});
  if(t<10)stand7(cx,c,t>3?4:0,vcol(cx,t/10,[140,10,20],'ro'));else if(t<44)put(c,holedIm(cx,H,cx.L,'roI'),sx0(cx),sy0(cx));else topple(c,holedIm(cx,H,cx.L,'roI'),sx0(cx),sy0(cx),pivot(cx,1),tang(t-44),1);
  if(t===10){cx.P.add(bodyX(cx),hy,-8,-12,0,null,{img:rib,vr:-9});cx.P.add(bodyX(cx),hy,-4,-16,0,null,{img:prop('heart',{h:64}),vr:12});bones_burst(cx,bodyX(cx),hy,14);for(const q of cx.P.p)if(q.vx>0)q.vx=-q.vx;gibOut(cx,bodyX(cx),hy,14,12,12);bloodburst(cx.P,bodyX(cx),hy,200,16,12);cx.shake=18;text(cx,'*KRRAAACK*',52,top7(cx)-60,[255,220,200])}
  if(t>10&&t<44&&t%2===0)bloodburst(cx.P,bodyX(cx),hy+10,6,3,3);gore_pool(d,LX,t,10,70,4,180)}
/* 541 Fossil: they turn to stone; the stone bursts off a red skeleton, which crumbles to dust */
function m_fossil(cx,t,c,d){const[,sx,sy]=skelR(cx),k=mn(1,t/22),S=memo7(cx,'fsS',()=>{const w=cx.L.width,N=noise(w,cx.L.height,13);return mapPix(lumMix(cx.L,[150,140,128],1,.55),(i,x,y,D)=>{const v=N[y*w+x]*30-15;D[i]+=v;D[i+1]+=v;D[i+2]+=v})});
  if(t<34)stand7(cx,c,0,memo7(cx,'fs'+fl(k*6),()=>{const o=copy(cx.L),g=g2(o);g.globalAlpha=k;g.drawImage(S,0,0);return o}));else if(t<62)put(c,bloodSkel(cx),sx,sy);else crumble(cx,c,bloodSkel(cx),sx,sy,t-62,34,[200,180,160],'fsc');
  if(t===34){chunks(cx.P,S,sx0(cx),sy0(cx),9,12,12,12,null,bodyX(cx),fracY(cx,.5));for(let q=0;q<50;q++)cx.P.add(bodyX(cx)+U(-50,50),fracY(cx,U(0,1)),U(-4,4),U(-5,0),U(2,4),[150,140,128],{life:40,kind:'dust',g:.15});bloodburst(cx.P,bodyX(cx),fracY(cx,.5),80,10,8);cx.shake=14;text(cx,'*KRAKKK*',52,top7(cx)-60,[220,210,200])}
  if(t===10)text(cx,'*grrnnk*',34,top7(cx)-50,[200,200,200]);gore_pool(d,LX,t,34,50,3,130)}
/* 542 Bone Cage: the body blows apart and leaves the bloody skeleton standing a moment before it drops */
function m_bonecage(cx,t,c,d){const[,sx,sy]=skelR(cx);if(t<10)stand7(cx,c,t>4?4:0,vcol(cx,t/10,[140,10,20],'bc'));else if(t<48)put(c,bloodSkel(cx),sx+(t>40?U(-2,2):0),sy);else collapse_bones(cx,t-48,c,d,LX);
  if(t===10){chunks(cx.P,cx.L,sx0(cx),sy0(cx),9,11,17,16,null,bodyX(cx),fracY(cx,.45));chunks(cx.P,fleshOf(cx),sx0(cx),sy0(cx),6,7,15,14,null,bodyX(cx),fracY(cx,.45));gibOut(cx,bodyX(cx),fracY(cx,.45),30,16,16);bloodburst(cx.P,bodyX(cx),fracY(cx,.45),280,20,14);cx.shake=20;text(cx,'*SPLOOOSH*',56,top7(cx)-60,[255,200,200])}
  if(t>10&&t<48&&t%3===0)bloodburst(cx.P,bodyX(cx)+U(-30,30),fracY(cx,U(.1,.7)),4,2,0);gutPile(c,LX,clamp((t-14)/14,0,1),220);gore_pool(d,LX,t,10,90,5,220)}
/* 543 Napalm: burning fuel rains on them, the fire runs down their body, and they fall burning */
function m_napalm2(cx,t,c,d){const k=clamp((t-6)/24,0,1),line=top7(cx)+hgt7(cx)*k,im=charOf(cx,mn(1,t/40),1);
  if(t<40){stand7(cx,c,t>10?2:0,t<6?cx.L:im);fireL(c,bodyX(cx),line+10,mx(30,line-top7(cx)+40),80,t,mx(6,fl(26*k)),1)}else{topple(c,im,sx0(cx),sy0(cx),pivot(cx,1),tang(t-40),1);fireL(c,LX+hgt7(cx)*.45*mn(1,(t-40)/18),GY,90,hgt7(cx)*.9*mn(1,(t-40)/18)+60,t,28,mx(0,1-(t-80)/40))}
  if(t<34)for(let q=0;q<3;q++)cx.P.add(bodyX(cx)+U(-70,70),-10-U(0,40),U(-.5,.5),U(8,12),U(2,3.5),[255,U(120,190),40],{life:60,kind:'spark',g:.2});if(t%3===0&&t<110)smoke(cx.P,bodyX(cx)+(t>40?60:0),top7(cx)-30+(t>40?hgt7(cx)*.6:0),1,[95,92,90],40);if(t===4)text(cx,'*SPLASH-FWOOM*',44,top7(cx)-80,[255,180,80])}
/* 544 Flash Burn: a white flash bakes them into a smoking black statue that a gust breaks apart */
function m_flashburn(cx,t,c,d){const hot=t<6?0:mx(0,1-(t-6)/30);if(t<6)stand7(cx,c,0,memo7(cx,'fbw',()=>lumMix(cx.L,[255,255,240],.9,.95)));else if(t<44){stand7(cx,c,0,charOf(cx,1,hot));if(t%2===0)smoke(cx.P,bodyX(cx)+U(-30,30),fracY(cx,U(0,.6)),1,[90,88,86],20)}
  if(t===6){flashS(cx,[255,255,240],255);cx.shake=10}if(t===44){withL(cx,charOf(cx,1,0),()=>chunks(cx.P,cx.L,sx0(cx),sy0(cx),10,13,10,8,null,bodyX(cx)-80,fracY(cx,.5),9));ashFlakes(cx,80,[45,42,40]);for(const q of cx.P.p)q.vx+=6;text(cx,'*FWHOOSH*',46,top7(cx)-50,[200,200,200])}ashHeap(c,cx,clamp((t-48)/16,0,.4),[50,46,44])}
/* 545 Fireball Through: a fireball burns straight through their chest and out the back; they fall burning */
function m_fireball(cx,t,c,d){const H=[[.5,.36,26,26,131]],hy=fracY(cx,.36),bx=t<12?cx.wx+60+(bodyX(cx)-cx.wx-60)*t/12:bodyX(cx)+(t-12)*30,im=charOf(cx,clamp((t-12)/30,0,.8),1);
  if(t<12)stand7(cx,c);else if(t<42)put(c,holedIm(cx,H,im,'fbI'+fl(clamp((t-12)/30,0,.8)*6)),sx0(cx),sy0(cx));else topple(c,holedIm(cx,H,charOf(cx,.8,1),'fbI4'),sx0(cx),sy0(cx),pivot(cx,1),tang(t-42),1);
  if(t<40)c.fn(g=>{glowC(g,bx,hy,90,[255,140,40],.7);glowC(g,bx,hy,30,[255,240,200],1)});if(t>=12&&t<42)fireL(c,bodyX(cx),hy+30,90,50,t,12,1);if(t>=42&&t<100)fireL(c,LX+hgt7(cx)*.5,GY,60,hgt7(cx)*.7,t,18,mx(0,1-(t-70)/30));
  if(t===12){bloodburst(cx.P,bodyX(cx)+20,hy,120,14,6);for(const q of cx.P.p)if(q.vx<0)q.vx=-q.vx;gibOut(cx,bodyX(cx)+30,hy,12,10,6);ember(cx,bodyX(cx)+20,hy,30);cx.shake=14;text(cx,'*FWHUMP*',48,top7(cx)-60,[255,180,80])}if(t%3===0&&t>12&&t<100)smoke(cx.P,bodyX(cx)+(t>42?80:0),hy-40,1,[95,92,90],20)}
/* 546 Skull Burn: fire bursts out of their head and burns it down to a black skull; the body drops */
function m_skullburn(cx,t,c,d){const hf=.21,[,body,yc]=tearTB(cx,hf,'sb'+fl(clamp((t-16)/30,0,.7)*6),charOf(cx,clamp((t-16)/30,0,.7),1)),Y=sy0(cx),hk=clamp((t-4)/18,0,1),s=memo7(cx,'sbs',()=>lumMix(prop('skull',{h:48}),[50,40,34],.6,.5)),hy=Y+yc;
  if(t<22)stand7(cx,c,t>4?2:0,memo7(cx,'sbh'+fl(hk*6),()=>{const o=copy(cx.L),g=g2(o);g.save();g.beginPath();g.rect(0,0,o.width,yc);g.clip();g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(30,20,16,${hk})`;g.fillRect(0,0,o.width,yc);g.restore();return o}));
  else if(t<48){put(c,body,sx0(cx),Y);c.fn(g=>g.drawImage(s,bodyX(cx)-s.width*.6,hy-s.height*1.15,s.width*1.2,s.height*1.2))}else{const ang=tang(t-48);topple(c,body,sx0(cx),Y,pivot(cx,1),ang,1);if(!cx.st.sbS&&t===48){cx.st.sbS=1;cx.P.add(bodyX(cx),hy-s.height*.6,4,-4,0,null,{img:resize(s,s.width*1.2,s.height*1.2),vr:10})}}
  if(t>4&&t<60)fireL(c,bodyX(cx),t<22?hy:hy+10,90,60,t,16,t<48?1:mx(0,(60-t)/12));if(t>4&&t%2===0&&t<70)smoke(cx.P,bodyX(cx),hy-90,1,[90,88,86],20);if(t===22){ember(cx,bodyX(cx),hy-20,30);bloodburst(cx.P,bodyX(cx),hy,40,6,6,[60,10,10])}if(t===6)text(cx,'*FWOOOSH*',44,top7(cx)-90,[255,180,80])}
/* 547 Burning Split: fire eats through their waist; the burning top half falls off the burning legs */
function m_burnsplit(cx,t,c,d){const im=charOf(cx,clamp(t/30,0,.7),1),[top,bot,yc]=tearTB(cx,.5,'bsp'+fl(clamp(t/30,0,.7)*6),im,memo7(cx,'bspT',()=>lumMix(gutSolid(),[60,30,20],.5,.6))),X=sx0(cx),Y=sy0(cx),wy=Y+yc;
  if(t<28){stand7(cx,c,2,im);fireL(c,bodyX(cx),wy+20,60,90,t,14,1)}else{if(t<56)put(c,bot,X,Y);else topple(c,bot,X,Y,pivot(cx,-1),tang(t-56),-1);flyPiece(cx,c,cx.st.bspTop||(cx.st.bspTop=top),'bsT',cx.lax,yc,4,-3,.12,t-28,40);fireL(c,bodyX(cx),wy+10,70,70,t,14,mx(0,1-(t-70)/30))}
  if(t===28){cx.shake=12;ember(cx,bodyX(cx),wy,40);bloodburst(cx.P,bodyX(cx),wy,60,8,8,[90,15,10]);gibOut(cx,bodyX(cx),wy,6,6,8);text(cx,'*KRSSHH*',46,top7(cx)-60,[255,180,80])}if(t%3===0&&t<100)smoke(cx.P,bodyX(cx),wy-60,1,[95,92,90],30)}
/* 548 Hellfire Burst: fire roars up under them and blows them into burning pieces */
function m_hellburst(cx,t,c,d){const k=mn(1,t/18);if(t<20){stand7(cx,c,3,charOf(cx,k*.6,1));fireL(c,bodyX(cx),GY,60+k*120,110,t,20,1)}
  if(t===20){withL(cx,charOf(cx,.7,1),()=>chunks(cx.P,cx.L,sx0(cx),sy0(cx),9,11,14,22,null,bodyX(cx),GY-20));gibOut(cx,bodyX(cx),GY-60,24,12,22);ember(cx,bodyX(cx),GY-100,60);bloodburst(cx.P,bodyX(cx),GY-80,140,14,20);cx.shake=20;flashS(cx,[255,190,100],180);text(cx,'*KA-FWOOM*',56,GY-420,[255,180,80])}
  if(t>=20&&t<60)fireL(c,bodyX(cx),GY,mx(60,480-(t-20)*10),140,t,40,mx(0,1-(t-30)/30));if(t>40&&t<100&&t%3===0)smoke(cx.P,LX+U(-120,120),GY-20,1,[95,92,90],30);gore_pool(d,LX,t,24,70,4,170)}
/* 549 Spike Shatter: frozen solid, then one huge ice spike bursts up through them and they explode in ice and guts */
function m_spikeshatter(cx,t,c,d){const ic=memo7(cx,'ssI',()=>flipTB(prop('icicle',{h:300,raw:1}))),u=mn(1,mx(0,t-22)/4),ice=iceIm(cx);if(t<22)frostCreep(cx,c,t);else if(t<23)stand7(cx,c,0,ice);
  if(u>0){const h=ic.height*1.6*u,w=ic.width*.7;c.fn(g=>g.drawImage(ic,bodyX(cx)-w/2,GY-h+6,w,h))}if(t===23){chunks(cx.P,ice,sx0(cx),sy0(cx),11,14,15,18,null,bodyX(cx),fracY(cx,.5));gibOut(cx,bodyX(cx),fracY(cx,.45),20,14,16,true);bloodburst(cx.P,bodyX(cx),fracY(cx,.45),100,14,14,[140,30,50]);shards(cx,bodyX(cx),fracY(cx,.5));cx.shake=18;flashS(cx,[220,240,255],160);text(cx,'*KSSSHHHANG*',50,top7(cx)-80,[220,240,255])}
  iceFloor(d,LX,t,22,170)}
/* 550 Frozen Halves: frozen, sliced through the waist; the top half slides off and smashes, the frozen guts showing */
function m_frozenhalves(cx,t,c,d){const ice=iceIm(cx),[top,bot,yc]=tearTB(cx,.5,'fh2',ice,icyTex()),X=sx0(cx),Y=sy0(cx);if(t<20){frostCreep(cx,c,t);return}
  put(c,bot,X,Y);const u=t-22;if(u<0)put(c,top,X,Y);else if(!cx.st.fhB){const[x,y,landed]=flyPiece(cx,c,top,'fhT',cx.lax,yc,5,-2,.1,u,40);if(landed){cx.st.fhB=1;chunks(cx.P,layIm(top,1),x-60,GY-top.width*.6,10,6,9,12,null,x,GY-20);gibOut(cx,x,GY-20,8,8,10,true);shards(cx,x,GY-30,50);cx.shake=14;text(cx,'*SHATTER*',50,GY-220,[220,240,255])}}
  if(t===22){shards(cx,bodyX(cx),Y+yc,30);text(cx,'*SHHNK*',44,top7(cx)-60,[220,240,255]);cx.shake=8}if(t%3===0&&t<80)sparkleBody(cx,[235,248,255],2);iceFloor(d,LX+60,t,20,190)}
/* 551 Freeze and Bolt: frozen in place, then a bolt of lightning blows the ice body apart */
function m_freezebolt(cx,t,c,d){const ice=iceIm(cx);if(t<20)frostCreep(cx,c,t);else if(t<30)stand7(cx,c,0,ice);if(t>=26&&t<31)lightning(d,bodyX(cx)+20,-10,bodyX(cx),top7(cx)+20,[220,235,255],9,t);
  if(t===30){chunks(cx.P,ice,sx0(cx),sy0(cx),12,15,16,16,null,bodyX(cx),fracY(cx,.4));gibOut(cx,bodyX(cx),fracY(cx,.4),20,15,16,true);shards(cx,bodyX(cx),fracY(cx,.5),80);bloodburst(cx.P,bodyX(cx),fracY(cx,.4),80,14,14,[140,30,50]);cx.shake=20;flashS(cx,[230,240,255],230);text(cx,'*KRA-KSSHH*',54,top7(cx)-70,[220,235,255])}
  if(t>30&&t<40)arcs(cx,d,t,[200,225,255],2);iceFloor(d,LX,t,18,170)}
/* 552 Shed Ice: frozen; the frozen flesh shatters off a frosted skeleton, and then the skeleton shatters too */
function m_shedice(cx,t,c,d){const[,sx,sy]=skelR(cx),ice=iceIm(cx),fs=memo7(cx,'shs',()=>lumMix(ivorySkel(cx),[200,225,250],.35,.7));if(t<22)frostCreep(cx,c,t);else if(t<26)stand7(cx,c,0,ice);else if(t<46)put(c,fs,sx,sy);
  if(t===26){chunks(cx.P,ice,sx0(cx),sy0(cx),10,13,11,12,null,bodyX(cx),fracY(cx,.5));gibOut(cx,bodyX(cx),fracY(cx,.5),12,10,10,true);shards(cx,bodyX(cx),fracY(cx,.5));cx.shake=14;text(cx,'*KSSHH*',48,top7(cx)-60,[220,240,255])}
  if(t===46){bones_burst(cx,bodyX(cx),fracY(cx,.4),30);cx.P.add(bodyX(cx),fracY(cx,.06),5,-14,0,null,{img:prop('skull',{h:48}),vr:-16});chunks(cx.P,fs,sx,sy,6,10,14,14,null,bodyX(cx),fracY(cx,.45));shards(cx,bodyX(cx),fracY(cx,.5),60);cx.shake=16;text(cx,'*KRAKK*',50,top7(cx)-60,[220,240,255])}iceFloor(d,LX,t,20,170)}
/* 553 Ice Crush: frozen solid, then crushed down from the top, the ice body breaking away band by band */
function m_icecrush(cx,t,c,d){const ice=iceIm(cx),k=clamp((t-20)/30,0,1);if(t<20){frostCreep(cx,c,t);return}if(k<1)rowsD(cx,c,ice,fr=>fr<k?null:[0,0,1,1],2);
  if(t>20&&t<51&&t%3===0){const b=bb7(cx),y0=fl(b[1]+(b[3]-b[1])*k),strip=crop(ice,0,mx(0,y0-14),ice.width,mn(ice.height,y0+2));chunks(cx.P,strip,sx0(cx),sy0(cx)+y0-14,7,2,7,5,null,bodyX(cx),sy0(cx)+y0-30);if(t%6===0)gibOut(cx,bodyX(cx),sy0(cx)+y0,2,6,6,true);bloodburst(cx.P,bodyX(cx),sy0(cx)+y0,6,6,4,[140,30,50]);cx.shake=5}
  if(t===22)text(cx,'*KRNCH KRNCH*',42,top7(cx)-60,[220,240,255]);iceFloor(d,LX,t,20,180)}
/* 554 Cryo Burst: frost veins spread through them from inside, then they burst into ice and frozen guts */
function m_cryoburst(cx,t,c,d){const k=mn(1,t/32);if(t<34){stand7(cx,c,t>22?3:0,vcol(cx,k,[200,235,255],'cb'));c.fn(g=>glowC(g,bodyX(cx),fracY(cx,.4),40+k*120,[170,220,255],.15+k*.35));if(t%3===0)sparkleBody(cx,[235,248,255],2)}
  if(t===34){chunks(cx.P,iceIm(cx),sx0(cx),sy0(cx),11,14,17,16,null,bodyX(cx),fracY(cx,.45));chunks(cx.P,fleshOf(cx),sx0(cx),sy0(cx),5,6,14,14,null,bodyX(cx),fracY(cx,.45));gibOut(cx,bodyX(cx),fracY(cx,.45),24,16,16,true);bloodburst(cx.P,bodyX(cx),fracY(cx,.45),120,16,14,[140,30,50]);shards(cx,bodyX(cx),fracY(cx,.45),90);cx.shake=20;flashS(cx,[220,240,255],200);text(cx,'*KSSSHHH*',54,top7(cx)-60,[220,240,255])}
  if(t===10)text(cx,'*krrrkkk*',34,top7(cx)-50,[220,240,255]);iceFloor(d,LX,t,34,180)}
/* 555 Frost Peel: a shell of ice forms over them and shatters off, leaving raw flesh that slumps into a heap */
function m_frostpeel(cx,t,c,d){const F=fleshOf(cx),ice=iceIm(cx),k=clamp((t-36)/18,0,1);if(t<20)frostCreep(cx,c,t);else if(t<28)stand7(cx,c,0,ice);else rowsD(cx,c,F,fr=>[sin(fr*10+t*.5)*k*8,hgt7(cx)*ipow(k,1.4)*(1-fr)*.85,1+k*.7*fr,1],2,0,0,GY);
  if(t===28){chunks(cx.P,ice,sx0(cx),sy0(cx),10,13,10,10,null,bodyX(cx),fracY(cx,.5));shards(cx,bodyX(cx),fracY(cx,.5),70);bloodburst(cx.P,bodyX(cx),fracY(cx,.5),120,10,8);cx.shake=14;text(cx,'*KRSSSHH*',50,top7(cx)-60,[220,240,255])}
  if(t>28&&t<56&&t%3===0)bloodburst(cx.P,bodyX(cx)+U(-40,40),fracY(cx,U(0,1)),4,2,0);gutPile(c,LX,k,200);iceFloor(d,LX,t,20,170);gore_pool(d,LX,t,30,50,3,130)}
/* 556 Blood Spikes: their blood freezes and bursts out of them as red ice spikes, then they shatter */
function m_bloodspikes(cx,t,c,d){const ic=memo7(cx,'bsI',()=>lumMix(prop('icicle',{h:300,raw:1}),[160,10,24],.7,.55)),S=[[.3,-2.4,1],[.45,2.3,1.1],[.55,-1.9,.8],[.25,1.7,.9],[.7,-2.8,.7],[.62,2.7,.8],[.4,3.1,.9]],k=mn(1,mx(0,t-8)/6),fr=memo7(cx,'bsF',()=>lumMix(cx.L,[170,200,240],.45,.6));
  if(t<44){stand7(cx,c,t<8?3:0,t<8?vcol(cx,t/8,[150,10,20],'bsv'):fr);const L=S.map(([f,a,s])=>[bodyX(cx),fracY(cx,f),a,s]);c.fn(g=>{for(const[x,y,a,s]of L){const h=ic.height*.42*s*k,w=ic.width*.28*s;if(h<2)continue;g.save();g.translate(x,y);g.rotate(a);g.drawImage(ic,-w/2,-h*.15,w,h);g.restore()}})}
  if(t===8){bloodburst(cx.P,bodyX(cx),fracY(cx,.45),140,14,10,[140,20,30]);cx.shake=14;text(cx,'*SHUNK-SHUNK*',46,top7(cx)-70,[255,200,210])}
  if(t===44){chunks(cx.P,fr,sx0(cx),sy0(cx),10,13,13,14,null,bodyX(cx),fracY(cx,.5));chunks(cx.P,resize(ic,ic.width*.5,ic.height*.6),bodyX(cx)-ic.width*.25,fracY(cx,.3),4,6,14,12,null,bodyX(cx),fracY(cx,.45));gibOut(cx,bodyX(cx),fracY(cx,.45),16,12,12,true);shards(cx,bodyX(cx),fracY(cx,.5),60);cx.shake=18;text(cx,'*SHATTER*',54,top7(cx)-60,[255,210,220])}
  if(t%3===0&&t<44&&t>8)sparkleBody(cx,[255,220,230],2);gore_pool(d,LX,t,8,50,3,140);iceFloor(d,LX,t,44,160)}
const B12=[[507,'Lightning Fork',m_fork],[508,'Electric Dance',m_edance],[509,'Head Blowout',m_headblow],[510,'Lightning Lift',m_elift],[511,'Thunderclap',m_thunderclap],[512,'Live Wire',m_livewire],[513,'Overload Melt',m_overmelt],[515,'Static Strip',m_staticstrip],[516,'Plasma Core',m_plasmacore],[517,'Lightning Impale',m_eimpale],[518,'Arc Dismember',m_arcdis],
 [519,'Torso Toss',m_torsotoss],[520,'Belly Burst',m_bellyburst],[521,'Back Breaker',m_backbreak],[522,'Diagonal Slice',m_diag],[523,'Gut Geyser',m_gutgeyser],[524,'Pancake',m_pancake],[525,'Crusher',m_crusher],[526,'Shred',m_shred],[527,'Vivisection',m_vivisect],[528,'Decompression',m_decomp],[529,'Meat Rain',m_meatrain],[530,'Clean Through',m_through],[531,'Head Split',m_headsplit],[532,'Organ Burst',m_organburst],
 [533,'Skeleton Yank',m_skelyank],[534,'Burnt to Bone',m_burnbone],[535,'Flayed',m_flayed],[536,'Skeleton Shatter',m_skelshatter],[537,'Melt Pool',m_meltpool],[538,'Bone Spear',m_bonespear],[539,'Skull Crush',m_skullcrush],[540,'Ribs Out',m_ribsout],[541,'Fossil',m_fossil],[542,'Bone Cage',m_bonecage],
 [543,'Napalm',m_napalm2],[544,'Flash Burn',m_flashburn],[545,'Fireball',m_fireball],[546,'Skull Burn',m_skullburn],[547,'Burning Split',m_burnsplit],[548,'Hellfire Burst',m_hellburst],
 [549,'Spike Shatter',m_spikeshatter],[550,'Frozen Halves',m_frozenhalves],[551,'Freeze and Bolt',m_freezebolt],[552,'Shed Ice',m_shedice],[553,'Ice Crush',m_icecrush],[554,'Cryo Burst',m_cryoburst],[555,'Frost Peel',m_frostpeel],[556,'Blood Spikes',m_bloodspikes]];
for(const[n,nm,fx]of B12)reg(n,nm,'special',fx,{stay:1,props:1});
/* ---------- batch 20: one-offs ---------- */
/* porcelain "tink": a few bell-like sine partials and a tiny click, made right here (no recorded sound) */
function TINK(v=1,f=1){try{if(window.__TINK)return window.__TINK(v,f);if(typeof AC==='undefined'||!AC||!sfxBus||G.demo||(typeof NET!=='undefined'&&NET.resim))return;const t0=AC.currentTime+.005,out=AC.createGain();out.gain.value=.3*v;out.connect(sfxBus);
  const base=2380*f*(1+(Math.random()-.5)*.02);
  for(const[r,a,d]of[[1,1,1.1],[2.31,.5,.6],[4.17,.3,.38],[6.62,.16,.24],[9.3,.07,.14]]){const os=AC.createOscillator(),g=AC.createGain();os.type='sine';os.frequency.value=base*r;
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(a,t0+.002);g.gain.exponentialRampToValueAtTime(.0005,t0+d);os.connect(g).connect(out);os.start(t0);os.stop(t0+d+.05)}
  const n=AC.createBuffer(1,AC.sampleRate*.012|0,AC.sampleRate),D=n.getChannelData(0);for(let i=0;i<D.length;i++)D[i]=(Math.random()*2-1)*(1-i/D.length);
  const s=AC.createBufferSource(),hp=AC.createBiquadFilter(),gn=AC.createGain();s.buffer=n;hp.type='highpass';hp.frequency.value=3500;gn.gain.value=.35;s.connect(hp).connect(gn).connect(out);s.start(t0)}catch(e){}}
/* where the winner's front hand is in a frame: the furthest-forward solid pixel between the shoulders and the belly */
const HANDC=new WeakMap();
function handIn(im){let h=HANDC.get(im);if(h)return h;const b=bbox(im)||[0,0,im.width,im.height],p=pix(im),hh=b[3]-b[1],y0=fl(b[1]+hh*.24),y1=fl(b[1]+hh*.56);let bx=-1,by=fl(b[1]+hh*.4);
  for(let y=y0;y<y1;y+=2)for(let x=p.w-1;x>bx;x--)if(p.d[(y*p.w+x)*4+3]>90){bx=x;by=y;break}
  h=[bx<0?b[2]:bx,by,hh];HANDC.set(im,h);return h}
function winHand(cx,P){const F=frames(cx.win,P.an),f=F[mn(F.length-1,P.k|0)]||F[0];if(!f)return[WX+90,GY-230,330];const[bx,by,hh]=handIn(f[0]);return[P.x-f[1]+bx,GY-f[2]+by-(P.lift||0),hh]}
/* a china teacup on its saucer, handle on the drinker's side; tilt lifts it toward the face */
function teacup(g,x,y,s,tilt=0){g.save();g.translate(x,y);g.rotate(-tilt);g.scale(s,s);
  inkEll(g,0,2,30,7,'#f3efe6',2.2);inkEll(g,0,1,19,4,'#e3ddd0',0);
  g.beginPath();g.moveTo(-19,-28);g.bezierCurveTo(-19,-8,-12,0,-8,0);g.lineTo(8,0);g.bezierCurveTo(12,0,19,-8,19,-28);g.closePath();
  const gr=g.createLinearGradient(-19,0,19,0);gr.addColorStop(0,'#d9d3c7');gr.addColorStop(.35,'#fbf9f4');gr.addColorStop(.7,'#f2eee6');gr.addColorStop(1,'#c9c2b4');g.fillStyle=gr;g.fill();g.lineWidth=2.2;g.strokeStyle='#0a0606';g.stroke();
  g.strokeStyle='#2e4f9c';g.lineWidth=2.4;g.beginPath();g.moveTo(-17.5,-17);g.bezierCurveTo(-8,-13,8,-13,17.5,-17);g.stroke();
  for(let i=-2;i<=2;i++){g.fillStyle='#2e4f9c';g.beginPath();g.arc(i*6.5,-11.5+Math.abs(i)*.6,1.4,0,2*PI);g.fill()}
  inkEll(g,0,-28,19,4.6,'#f8f5ee',2.2);inkEll(g,0,-27.4,16,3.4,'#5a2f12',0);g.fillStyle='rgba(255,220,170,.35)';g.beginPath();g.ellipse(-5,-28,6,1.2,0,0,2*PI);g.fill();
  g.strokeStyle='#c9a24a';g.lineWidth=1.3;g.beginPath();g.ellipse(0,-28,19,4.6,0,PI,2*PI);g.stroke();
  g.lineWidth=5;g.strokeStyle='#0a0606';g.beginPath();g.ellipse(-22,-17,7,8,0,PI*.45,PI*1.55);g.stroke();g.lineWidth=2.6;g.strokeStyle='#f3efe6';g.stroke();
  g.restore()}
function spoon(g,x0,y0,x1,y1,s){const a=Math.atan2(y1-y0,x1-x0),L=Math.hypot(x1-x0,y1-y0);g.save();g.translate(x0,y0);g.rotate(a);g.lineCap='round';
  g.strokeStyle='#0a0606';g.lineWidth=4.6*s;g.beginPath();g.moveTo(0,0);g.lineTo(L-7*s,0);g.stroke();g.strokeStyle='#d6dbe2';g.lineWidth=2.4*s;g.stroke();
  g.fillStyle='#0a0606';g.beginPath();g.ellipse(L-3*s,0,7.5*s,4.6*s,0,0,2*PI);g.fill();const gr=g.createLinearGradient(0,-4*s,0,4*s);gr.addColorStop(0,'#ffffff');gr.addColorStop(1,'#8f98a6');g.fillStyle=gr;g.beginPath();g.ellipse(L-3*s,0,6*s,3.3*s,0,0,2*PI);g.fill();
  g.fillStyle='#0a0606';g.beginPath();g.ellipse(0,0,3.2*s,2.4*s,0,0,2*PI);g.fill();g.restore()}
/* 557 The Sunken Place: they stir a cup of tea, tap the rim with the spoon, and the other fighter freezes and sinks through the floor into a black nothing */
const SUNK_TAPS=[10,20,30,40];
function m_sunken(cx,t,c,d){const n=a=>nFrames(cx.win,a),st=cx.st;
  st.blank=t<88;
  const P={an:'idle',k:fl(t/7)%n('idle'),x:WX},[hx,hy,whh]=winHand(cx,P),ws=clamp(whh/335,.7,1.6),cxp=hx-2*ws,cyp=hy-3*ws,sip=t>=88?clamp((t-88)/6,0,1):0,cupX=cxp-sip*16*ws,cupY=cyp-sip*44*ws,tilt=sip*.35,s=ws*1.25,
    pop=clamp(t/5,0,1),rimX=cupX+15*s,rimY=cupY-28*s;
  /* the spoon: stirs inside the cup, then lifts and taps the rim four times */
  let sx0_,sy0_,sx1,sy1;
  if(t<12){const a=t*.9,A=-2.05+Math.cos(a)*.12;sx1=cupX+Math.cos(a)*8*s;sy1=cupY-25*s+Math.sin(a)*2*s;sx0_=sx1+Math.cos(A)*40*s;sy0_=sy1+Math.sin(A)*40*s}
  else if(t<48){let near=99;for(const T of SUNK_TAPS){const dt=t-T;if(dt>-4&&dt<=2&&Math.abs(dt)<Math.abs(near))near=dt}
    const up=near===99?1:near<=0?ipow(-near/4,.7):mn(1,near/2),A=-2.25-up*.35;sx1=rimX+2*s+up*5*s;sy1=rimY-1*s-up*11*s;sx0_=sx1+Math.cos(A)*40*s;sy0_=sy1+Math.sin(A)*40*s}
  /* the floor opens under them and they sink, slow at first */
  const hk=t<42?0:t<88?clamp((t-42)/6,0,1):clamp((94-t)/6,0,1),hr=hk*175*cx.sc,dy=t<44?0:ipow(t-44,1.8)*1.7;
  if(hr>2){d.ellipse([LX-hr*1.12,GY-hr*.25,LX+hr*1.12,GY+hr*.25],[60,20,90,110]);d.ellipse([LX-hr,GY-hr*.21,LX+hr,GY+hr*.21],[3,2,6,255]);
    c.fn(g=>{const gr=g.createRadialGradient(LX,GY,0,LX,GY,hr);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.8,'rgba(12,4,22,1)');gr.addColorStop(1,'rgba(70,30,110,.0)');g.save();g.translate(LX,GY);g.scale(1,.21);g.translate(-LX,-GY);g.fillStyle=gr;g.beginPath();g.arc(LX,GY,hr,0,2*PI);g.fill();g.restore()})}
  const gk=clamp((t-6)/36,0,1),im=gk>0?memo7(cx,'skg'+fl(gk*6),()=>tint(cx.L,[34,30,48],gk*.38)):cx.L;
  if(t<44){if(hr<2||t<42)shadow(c,LX);stand7(cx,c,t>=10?mn(2,(t-10)/10):0,im)}else if(dy<cx.lay+4)sink7(cx,c,dy,im,sin(t*.3)*2);
  /* each tap sends a ring of sound across to them */
  c.fn(g=>{for(const T of SUNK_TAPS){const e=t-T;if(e<0||e>=16)continue;const r=(e+1)*24*s,a=(1-e/16)*.55;g.strokeStyle=`rgba(225,235,255,${a})`;g.lineWidth=3*(1-e/16)+1;g.beginPath();g.ellipse(rimX,rimY,r,r*.7,0,-.75,.75);g.stroke()}
    if(pop<1){g.globalAlpha=pop}teacup(g,cupX,cupY,s*(.6+.4*pop),tilt);if(sx1!==undefined)spoon(g,sx0_,sy0_,sx1,sy1,s);g.globalAlpha=1});
  if(t<4)sparkleAt(cx,cupX,cupY-14*s);
  for(const T of SUNK_TAPS)if(t===T){TINK(T===40?1.15:.85,T===40?.94:1);if(T===10||T===30)text(cx,'*tink*',30,top7(cx)-40,[230,236,255])}
  if(t===2){TINK(.35,1.3)}if(t===42){text(cx,'SINK.',62,top7(cx)-70,[214,196,255]);FS('wdark',.9)}if(t===46)FS('scream',.45);if(t===60)FS('wdark',.7);
  /* the light closes in while the spoon taps */
  const dk=t<42?gk*.55:t<88?.55:mx(0,.55-(t-88)*.09);
  if(dk>0)cx.sops.push(g=>{const gr=g.createRadialGradient(480,300,90,480,300,620);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,`rgba(0,0,0,${dk})`);g.fillStyle=gr;g.fillRect(0,0,960,540)});
  /* down in the dark: the room is a far-off window above, and they drift down, small and still */
  if(t>=62&&t<92){const a=clamp((t-62)/4,0,1)*clamp((92-t)/4,0,1),L=memo7(cx,'skP',()=>tint(cx.L,[20,18,40],.45)),k=(t-62)/30;
    cx.sops.push(g=>{g.save();g.globalAlpha=a;g.fillStyle='#000';g.fillRect(0,0,960,540);
      const ww=230-k*140,wh=ww*.56,wx=480-ww/2,wy=92+k*10;const gl=g.createRadialGradient(480,wy+wh/2,10,480,wy+wh/2,ww*1.1);gl.addColorStop(0,'rgba(255,226,180,.16)');gl.addColorStop(1,'rgba(255,226,180,0)');g.fillStyle=gl;g.fillRect(0,0,960,540);
      const wg=g.createLinearGradient(0,wy,0,wy+wh);wg.addColorStop(0,'rgba(255,238,205,.85)');wg.addColorStop(1,'rgba(190,150,110,.6)');g.fillStyle=wg;g.fillRect(wx,wy,ww,wh);
      for(let i=0;i<40;i++){const px=(i*137.5)%960,py=((i*91.3)-(t-60)*(2+i%4))%540;g.fillStyle=`rgba(180,170,220,${.08+(i%5)*.03})`;g.fillRect(px,(py+540)%540,2,2)}
      const sc=(.62-k*.38)*(270/mx(1,L.height)),w=L.width*sc,h=L.height*sc;g.translate(480+sin(t*.12)*26,170+k*190);g.rotate(sin(t*.09)*.35);g.drawImage(L,-w/2,-h/2,w,h);g.restore()})}
  if(t===92){TINK(.5,.97)}}
function sparkleAt(cx,x,y){for(let k=0;k<3;k++)cx.P.add(x+U(-14,14),y+U(-12,8),U(-1.5,1.5),U(-2.5,-.5),U(1.5,2.5),[255,250,235],{life:RI(6,12),kind:'spark'})}
reg(557,'The Sunken Place','none',m_sunken,{stay:1,quiet:1,idle:1});
/* ---------- batch 21: moves learned from the MK Project video, built on the loser's own sprite and the gore sheet ---------- */
/* the gore sheet's skeleton, sized and placed over the loser (facing the same way) */
function skelArt(cx,kind='skeleton'){const b=bb7(cx),A=typeof AN==='function'?AN(cx):null,h=A?A.h:b[3]-b[1],M=typeof GORE_META!=='undefined'&&GORE_META[kind];
  if(!GA.ok||!M)return null;const im=memo7(cx,'sa_'+kind,()=>{const c0=cv(M[2],M[3]);g2(c0).drawImage(GA.img,M[0],M[1],M[2],M[3],0,0,M[2],M[3]);const s=h*1.02/M[3];return flipLR(resize(c0,mx(2,M[2]*s),mx(2,M[3]*s)))});
  /* line the bones up with the real body (head top to feet, torso centre), not the sprite box, which can include sparks or a raised arm */
  return A?[im,A.tx-im.width/2,A.bot-im.height]:[im,LX-cx.lax+(b[0]+b[2])/2-im.width/2,GY-cx.lay+b[3]-im.height]}
/* every older skeleton move now uses the new skeleton art when it is loaded */
{const _sk=skelR;skelR=function(cx){const a=skelArt(cx);return a||_sk(cx)}}
/* gibs: about half of every handful of meat is now real organs, bones and eyes */
{const _gib=gibOut;gibOut=function(cx,x,y,n,sp=10,up=12,icy=false){if(icy||!GA.ok)return _gib(cx,x,y,n,sp,up,icy);const k=Math.ceil(n*.55);_gib(cx,x,y,k,sp,up,icy);
  const B=['heart','guts','meat1','meat2','meat3','eye1','eye2','liver','tongue','bone2','bone3','armbone','jaw','lungs','brain'];for(let i=k;i<n;i++){const im=gp(B[RI(0,B.length-1)],U(.75,1),U(0,1)>.5);if(im)cx.P.add(x+U(-14,14),y+U(-14,14),U(-sp,sp),U(-up,-1),0,null,{img:im,vr:U(-25,25),gp:1})}}}
/* pieces of the loser: rows of the sprite between two heights (0 = top of head, 1 = feet) */
function rowsOf(cx,f0,f1,im=cx.L){const b=bb7(cx),h=b[3]-b[1],y0=fl(b[1]+h*f0),y1=fl(b[1]+h*f1);return[memo7(cx,'ro'+f0+'_'+f1+(im===cx.L?'':im.width),()=>crop(im,0,y0,im.width,mx(y0+2,y1))),sx0(cx),sy0(cx)+y0]}
function colsOf(cx,side,im=cx.L){const b=bb7(cx),m=fl((b[0]+b[2])/2);return side<0?[memo7(cx,'coL',()=>crop(im,0,0,m,im.height)),sx0(cx),sy0(cx)]:[memo7(cx,'coR',()=>crop(im,m,0,im.width,im.height)),sx0(cx)+m,sy0(cx)]}
const neckY=cx=>fracY(cx,.17),chestY=cx=>fracY(cx,.34),handX=()=>WX+118;
function neckJet(cx,y,pw=13){cx.P.jets.push({x:bodyX(cx),y,col:BLOODC,t:0,a:-PI/2+U(-.25,.25),pw,dur:RI(36,48)})}
function bodyFall(cx,c,im,x,y,u,dir=-1,sp=.006){topple(c,im,x,y,pivot(cx,dir),tang(u,sp),dir)}
/* e43: stick a painted piece onto the loser's body (it then turns, falls and lands with him), centred at x,y, turned by ang (radians, canvas sense) */
function attachB(cx,im,x,y,ang=0){if(!im)return null;const r=ang?rot(im,-ang/DEG,true):im,p=mkPiece(r,x-r.width/2,y-r.height/2);if(p)BD(cx).push(p);return p}
function halfIm(im,side){const w=fl(im.width/2),c=cv(w,im.height);g2(c).drawImage(im,side>0?im.width-w:0,0,w,im.height,0,0,w,im.height);return c}
function heldPiece(c,im,x,y,s=1,a=0){if(!im)return;c.fn(g=>{g.save();g.translate(x,y);if(a)g.rotate(a);g.scale(s,s);g.drawImage(im,-im.width/2,-im.height/2);g.restore()})}
function drip(cx,x,y,every=3,t=0){if(t%every===0)cx.P.add(x+U(-4,4),y,U(-.4,.4),U(0,1),U(1.6,3.2),BLOODC)}

/* 558 Heart Rip */
function m_heartrip(cx,t,c,d){const hx=handX(),hy=chestY(cx)-6,P=cx.P;
  if(t<10)stand7(cx,c,t>6?2:0);
  if(t===10){FS('rip');FS('scream',.8);bloodburst(P,bodyX(cx)-20,chestY(cx),80,12,10);cx._flash=1;cx.shake=12}
  if(t>=10&&t<36){stand7(cx,c,3,redTint(cx,.25));c.fn(g=>{g.fillStyle='#2a0004';g.beginPath();g.ellipse(bodyX(cx)-22,chestY(cx),16,20,0,0,7);g.fill();g.fillStyle='#8a0510';g.beginPath();g.ellipse(bodyX(cx)-24,chestY(cx)+2,10,13,0,0,7);g.fill()});drip(cx,bodyX(cx)-22,chestY(cx)+18,2,t)}
  if(t>=36){bodyFall(cx,c,redTint(cx,.25),sx0(cx),sy0(cx),t-36,-1);pool(d,bodyX(cx)-60,t,40,50,2.5,150)}
  if(t>=10&&t<62){const s=1.25+Math.max(0,Math.sin(t*.7))*.18;heldPiece(c,gp('heart',1),hx,hy,s);drip(cx,hx,hy+24,2,t);if(t%14===4)FS('squelch',.5)}
  if(t===62){bloodburst(P,hx,hy,90,9,8);splash(P,hx,hy,24,8,6);FS('splat');FS('gut')}}
/* 559 Uppercut Decap */
function m_updecap(cx,t,c,d){const P=cx.P;
  if(t<8){stand7(cx,c);return}
  const[body,bx,by]=rowsOf(cx,.17,1);
  if(t===8){const[hd,hx,hy]=rowsOf(cx,0,.18);P.add(hx+hd.width/2,hy+hd.height/2,U(-2,3),-24,0,null,{img:hd,vr:U(-18,-10)});FS('decap');FS('snap');bloodburst(P,bodyX(cx),neckY(cx),70,8,16);neckJet(cx,neckY(cx),15);cx._flash=1;cx.shake=14}
  if(t<34)put(c,body,bx+(t<20?U(-2,2):0),by);else{bodyFall(cx,c,body,bx,by,t-34,1);pool(d,bodyX(cx)+40,t,38,50,2.5,140)}
  if(t>=8&&t<34&&t%7===0)neckJet(cx,neckY(cx),11)}
/* 560 Limb Rip: the front arm, then the back one, torn off and thrown */
function m_limbrip(cx,t,c,d){const P=cx.P,b=bb7(cx),w=b[2]-b[0],h=b[3]-b[1],L=cx.L;
  const arm=side=>memo7(cx,'arm'+side,()=>{const x0=side<0?b[0]:fl(b[0]+w*.68),x1=side<0?fl(b[0]+w*.32):b[2];return[crop(L,x0,fl(b[1]+h*.16),x1,fl(b[1]+h*.6)),x0,fl(b[1]+h*.16)]});
  const body=memo7(cx,'armless'+(t>=34?2:1),()=>{const o=copy(L),g=g2(o);g.globalCompositeOperation='destination-out';const[a1,x1,y1]=arm(-1);g.drawImage(a1,x1,y1);if(t>=34){const[a2,x2,y2]=arm(1);g.drawImage(a2,x2,y2)}return o});
  if(t<14){stand7(cx,c,t>8?2:0);return}
  for(const[tt,side]of[[14,-1],[34,1]])if(t===tt){const[a,ax,ay]=arm(side);P.add(sx0(cx)+ax+a.width/2,sy0(cx)+ay+a.height/2,side<0?-14:9,-15,0,null,{img:a,vr:side<0?-20:20});FS('rip');FS('bone');bloodburst(P,sx0(cx)+ax+a.width/2,sy0(cx)+ay+20,70,10,10);neckJet(cx,sy0(cx)+ay+16,10);cx.shake=10;if(side<0)FS('scream',.8)}
  if(t<56)put(c,body,sx0(cx)+U(-2,2),sy0(cx));else{bodyFall(cx,c,body,sx0(cx),sy0(cx),t-56,-1);pool(d,bodyX(cx)-50,t,58,50,2.5,140)}}
/* 561 Laser Fry: a red beam heats them glowing red, then they burst into bones */
function m_laserfry(cx,t,c,d){const P=cx.P,k=mn(1,t/28),hot=memo7(cx,'lf'+fl(k*7),()=>tint(cx.L,[255,40,16],k*.85));
  if(t<30){const ex=WX+96,ey=fracY(cx,.06);c.fn(g=>{g.save();g.globalCompositeOperation='lighter';for(const[wd,a]of[[14,.25],[7,.5],[3,1]]){g.strokeStyle=`rgba(255,${wd>7?40:120},${wd>7?20:90},${a})`;g.lineWidth=wd;g.beginPath();g.moveTo(ex,ey);g.lineTo(bodyX(cx),chestY(cx));g.stroke()}g.restore()});
    stand7(cx,c,k*4,hot);c.fn(g=>{g.save();g.globalCompositeOperation='lighter';glowC(g,bodyX(cx),chestY(cx),120*k+30,[255,60,20],.5*k);g.restore()});if(t%2===0)ember(cx,bodyX(cx)+U(-30,30),fracY(cx,U(.1,.8)));if(t===2)FS('plasma');if(t%10===5)FS('sizzle',.6)}
  if(t===30){chunks(P,hot,sx0(cx),sy0(cx),9,12,15,19);goreBurst(P,bodyX(cx),chestY(cx),12,15,20,true);smoke(P,bodyX(cx),chestY(cx),10);FS('explode');FS('blast');cx._flash=1;cx.shake=18}
  if(t>30)pool(d,bodyX(cx),t,32,70,3,170)}
/* 562 Flamethrower: the flesh burns off, a skeleton stands, then drops into a heap */
function m_flamethrow(cx,t,c,d){const P=cx.P,S=skelArt(cx),k=clamp((t-14)/22,0,1);
  if(t<40)for(let i=0;i<5;i++)P.add(WX+90+U(-4,4),chestY(cx)+U(-6,6),U(14,20),U(-2.5,1.5),U(5,10),[255,RI(120,200),40],{life:RI(10,18),kind:'spark',g:-.05});
  if(t===2)FS('fireburst');if(t%12===6&&t<60)FS('burn',.7);
  if(t<36){stand7(cx,c,3,charOf(cx,k,1));fireL(c,bodyX(cx),GY,hgt7(cx)*1.08,85,t,40,1)}
  else if(t<64&&S){const[sk,sx,sy]=S;if(t<44)put(c,memo7(cx,'ftc'+(t-36>>1),()=>fade(charOf(cx,1,1),1-(t-36)/8)),sx0(cx),sy0(cx));put(c,sk,sx+(t<50?U(-1,1):0),sy);fireL(c,bodyX(cx),GY,hgt7(cx)*.9,70,t,24,mx(0,(64-t)/28));if(t%3===0)ember(cx,bodyX(cx)+U(-30,30),fracY(cx,U(.1,.9)))}
  if(t===64&&S){const[sk,sx,sy]=S;(P._u||(P._u={})).skull=1;/* the bone pile below holds the skull */chunks(P,sk,sx,sy,4,7,6,8,null,null,GY-40);FS('bone');FS('fall')}
  if(t>=64){const pile=gp('bonepile',.9);if(pile)put(c,pile,bodyX(cx)-pile.width/2,GY+6-pile.height*mn(1,(t-64)/8));smoke(P,bodyX(cx),GY-40,1)}}
/* 563 Fire Kiss: it lights at the lips and burns down the body to a charred skeleton that crumbles */
function m_firekiss(cx,t,c,d){const P=cx.P,line=clamp((t-6)/30,0,1),ch=charOf(cx,1,1),S=skelArt(cx,'charskel');
  if(t===4){FS('fireburst');text(cx,'*MWAH*',30,top7(cx)-30,[255,120,160])}if(t%12===8&&t<60)FS('burn',.7);
  if(t<40){rowsD(cx,c,cx.L,fr=>fr>line?[0,0,1,1]:null);rowsD(cx,c,ch,fr=>fr<=line?[U(-1,1),0,1,1]:null);fireL(c,bodyX(cx),fracY(cx,line*1.05),hgt7(cx)*mx(.15,line*1.05),80,t,30,1)}
  else if(t<62&&S){put(c,S[0],S[1],S[2]);if(t<46)put(c,memo7(cx,'fkc'+(t-40>>1),()=>fade(ch,1-(t-40)/6)),sx0(cx),sy0(cx));if(t%2===0)ember(cx,bodyX(cx)+U(-26,26),fracY(cx,U(.05,.9)),2)}
  else if(S)crumble(cx,c,S[0],S[1],S[2],t-62,30,[60,46,40],'fkcr')}
/* 564 Swallowed: pulled stretching into the winner's mouth, then the bones get spat out */
function m_swallow(cx,t,c,d){const P=cx.P,mx_=WX+70,my=fracY(cx,.1),k=clamp(t/30,0,1);
  if(t===0)FS('whoosh');if(t<30){const dx=(mx_-bodyX(cx))*k*k;rowsD(cx,c,cx.L,fr=>[dx*(1-fr*.5),-(fracY(cx,fr)-my)*k*k*.8,mx(.05,1-k*.9),1]);if(t%4===0)FS('gurgle',.5)}
  if(t>=30&&t<44){if(t===34)FS('gurgle');if(t%3===0)FS('squelch',.4)}
  if(t===46){for(const nm of['skull','ribcage','spine','pelvis','bone1','bone2','bone3','armbone','jaw']){const im=gp(nm,U(.85,1),U(0,1)>.5);if(im)P.add(mx_+10,my+U(-6,6),U(8,17),U(-12,-4),0,null,{img:im,vr:U(-20,20),gp:1})}
    bloodburst(P,mx_+10,my,100,6,6);for(let i=0;i<50;i++)P.add(mx_+8,my,U(6,16),U(-6,2),U(2,5),BLOODC);FS('splat');FS('gut');cx.shake=10}
  if(t>46)pool(d,mx_+180,t,60,60,2,160)}
/* 566 Scream Strip: sound waves strip the skin, then the muscle, to a skeleton that shatters */
function m_scream(cx,t,c,d){const P=cx.P,S=skelArt(cx),mus=memo7(cx,'muscle',()=>tint(cx.L,[150,10,20],.72));
  if(t===0){FS('scream',1);FS('wdark')}if(t%9===3&&t<56)FS('rip',.5);
  if(t<58)c.fn(g=>{for(let i=0;i<4;i++){const r=((t*14+i*60)%240),a=(1-r/240)*.6;g.strokeStyle=`rgba(230,220,255,${a})`;g.lineWidth=4;g.beginPath();g.ellipse(WX+90,fracY(cx,.12),r,r*1.1,0,-.7,.7);g.stroke()}});
  if(t<22){stand7(cx,c,3);rowsD(cx,c,mus,fr=>[U(-2,2),0,1,clamp((t-6)/14,0,1)*.9])}
  else if(t<40&&S){stand7(cx,c,3,mus);put(c,memo7(cx,'scs'+(t-22>>2),()=>fade(S[0],clamp((t-22)/16,0,1))),S[1],S[2])}
  else if(t<58&&S)put(c,S[0],S[1]+U(-2,2),S[2]);
  if(t>8&&t<40&&t%2===0)splash(P,bodyX(cx)+U(-20,20),fracY(cx,U(.1,.8)),6,9,5);
  if(t===58&&S){chunks(P,S[0],S[1],S[2],5,8,10,12);goreBurst(P,bodyX(cx),chestY(cx),6,9,12,false);FS('bone');FS('crush');cx.shake=12}
  if(t>58){const pile=gp('bonepile',.9);if(pile)put(c,pile,bodyX(cx)-pile.width/2,GY+6-pile.height*mn(1,(t-58)/8))}}
/* 567 Blood Drain: the blood streams out to the winner and they shrivel to a husk that crumbles */
function m_drain(cx,t,c,d){const P=cx.P,k=clamp(t/48,0,1),husk=memo7(cx,'hk'+fl(k*6),()=>tint(cx.L,[96,78,60],k*.8));
  if(t===0)FS('gurgle');if(t%10===4&&t<50)FS('squelch',.5);if(t===20)FS('breath');
  if(t<50)for(let i=0;i<4;i++){const u=U(0,1),sx=bodyX(cx)+U(-25,25),sy=fracY(cx,U(.15,.7)),ex=WX+100,ey=fracY(cx,.3);P.add(sx,sy,(ex-sx)/14+U(-1,1),(ey-sy)/14-6+U(-1,1),U(2,4),BLOODC,{g:.45})}
  if(t<56)rowsD(cx,c,husk,fr=>[U(-k,k),k*(1-fr)*10,1-k*.42*(1-Math.abs(fr-.5)),1]);
  else crumble(cx,c,husk,sx0(cx),sy0(cx)+10,t-56,32,[110,90,70],'drc')}
/* 568 Vertical Split: cut straight down the middle, the halves fall apart and the organs drop out */
function m_vsplit(cx,t,c,d){const P=cx.P,[lh,lx,ly]=colsOf(cx,-1),[rh,rx,ry]=colsOf(cx,1),mid=bodyX(cx);
  if(t<10){stand7(cx,c);if(t>6)c.fn(g=>{g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=6;g.beginPath();g.moveTo(mid,top7(cx)-40);g.lineTo(mid,GY+10);g.stroke()});return}
  if(t===10){FS('chop');FS('rip');cx._flash=1;cx.shake=12}
  if(t<24){const s=(t-10)*.7;put(c,lh,lx-s,ly);put(c,rh,rx+s,ry);c.fn(g=>{g.fillStyle='#7a0510';g.fillRect(mid-s-2,top7(cx),s*2+4,hgt7(cx))});if(t%2===0)splash(P,mid,fracY(cx,U(.1,.9)),5,4,3)}
  else{topple(c,lh,lx-10,ly,mid-60,tang(t-24,.008),-1);topple(c,rh,rx+10,ry,mid+60,tang(t-24,.008),1);pool(d,mid,t,26,60,3,170)}
  if(t===24){for(const nm of['guts','heart','liver','lungs','meat1']){const im=gp(nm,U(.85,1.05));if(im)P.add(mid+U(-10,10),chestY(cx)+U(0,60),U(-3,3),U(-4,0),0,null,{img:im,vr:U(-6,6),gp:1})}bloodburst(P,mid,chestY(cx)+30,90,6,6);FS('gut');FS('splat')}}
/* 570 Slam Dance: lifted with a glow and slammed into the floor until they burst */
function m_slam(cx,t,c,d){const P=cx.P,ph=[[0,14,18],[20,32,36],[38,50,54]],aura=memo7(cx,'sla',()=>tint(cx.L,[90,255,140],.25));let dy=0,hit=-1;
  for(const[a,b,e]of ph){if(t>=a&&t<b)dy=-170*Math.sin((t-a)/(b-a)*PI/2);else if(t>=b&&t<e)dy=-170*(1-(t-b)/(e-b));if(t===e)hit=e}
  if(t<54){stand7(cx,c,0,aura,0,dy);c.fn(g=>{g.save();g.globalCompositeOperation='lighter';glowC(g,bodyX(cx),chestY(cx)+dy,160,[80,255,140],.35);g.restore()})}
  if(hit>=0&&hit<54){FS('slam');FS('bone');bloodburst(P,bodyX(cx),GY-20,60,14,8);splash(P,bodyX(cx),GY-4,20,12,4);cx.shake=16;if(hit===18)FS('scream',.7)}
  if(t===54){chunks(P,cx.L,sx0(cx),sy0(cx),9,12,14,18);goreBurst(P,bodyX(cx),GY-60,11,14,22,true);FS('explode');cx._flash=1;cx.shake=18}
  if(t>18)pool(d,bodyX(cx),t,18,50,2.5,170)}
/* 572 Juggle Slice: thrown spinning into the air and sliced into rings that rain down */
function m_juggle(cx,t,c,d){const P=cx.P,up=t<16?-140*Math.sin(t/16*PI/2):-140;
  if(t<30){c.fn(g=>{g.save();g.translate(bodyX(cx),chestY(cx)+up);g.rotate(t*.18);g.drawImage(cx.L,sx0(cx)-bodyX(cx),sy0(cx)-chestY(cx));g.restore()});if(t>=16)c.fn(g=>{g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=4;for(let i=0;i<3;i++){const y=chestY(cx)+up+U(-100,100);g.beginPath();g.moveTo(bodyX(cx)-120,y-20);g.lineTo(bodyX(cx)+120,y+20);g.stroke()}});if(t===2)FS('whoosh');if(t>=16&&t%3===0)FS('chop',.6)}
  if(t===30){const n=6;for(let i=0;i<n;i++){const[im,x,y]=rowsOf(cx,i/n,(i+1)/n);P.add(x+im.width/2,y+im.height/2+up,U(-6,6),U(-10,-2),0,null,{img:im,vr:U(-20,20)})}FS('gut');FS('splat');cx._flash=1;cx.shake=14}
  if(t>30)pool(d,bodyX(cx),t,38,60,3,170)}
/* 573 Spine Trophy: the head comes away with the whole spine and is held up dripping */
function m_spinetrophy(cx,t,c,d){const P=cx.P,[body,bx,by]=rowsOf(cx,.17,1),ss=gp('skullspine',.62,true),hx=handX()-10,hy=top7(cx)-20;
  if(t<10){stand7(cx,c,t>5?2:0);return}
  if(t===10){FS('rip');FS('bone');FS('scream',.6);bloodburst(P,bodyX(cx),neckY(cx),100,10,16);neckJet(cx,neckY(cx),16);cx._flash=1;cx.shake=14}
  const lift=mn(1,(t-10)/10);if(ss){heldPiece(c,ss,hx+(bodyX(cx)-hx)*(1-lift),hy+ss.height*.45+(1-lift)*40,1,(1-lift)*.6);drip(cx,hx,hy+ss.height*.9,2,t)}
  if(t<34)put(c,body,bx+U(-1,1),by);else{bodyFall(cx,c,body,bx,by,t-34,1);pool(d,bodyX(cx)+30,t,36,60,3,170)}
  if(t>=10&&t<34&&t%6===0)neckJet(cx,neckY(cx),12)}
/* 574 X-Ray Shock: the skeleton flashes through, then the head pops */
function m_xshock(cx,t,c,d){const P=cx.P,S=skelArt(cx),blue=S&&memo7(cx,'xsb',()=>tint(S[0],[120,200,255],.45)),[body,bx,by]=rowsOf(cx,.18,1);
  if(t<42){if(t%3!==2)lightning(d,WX+70,fracY(cx,.3),bodyX(cx),chestY(cx),[170,215,255],5,t);if(S&&t%4<2)put(c,blue,S[1]+U(-2,2),S[2]);else stand7(cx,c,4);if(t===1){FS('electro');FS('zap')}if(t%8===3)FS('crackle',.6)}
  if(t===42){const[hd,hx,hy]=rowsOf(cx,0,.19);chunks(P,hd,hx,hy,5,5,12,16);const sk=gp('skull',.9,true),br=gp('brain',.8);if(sk)P.add(bodyX(cx),neckY(cx)-30,U(2,6),-16,0,null,{img:sk,vr:14,gp:1});if(br)P.add(bodyX(cx),neckY(cx)-30,U(-6,-2),-14,0,null,{img:br,vr:-10,gp:1});
    bloodburst(P,bodyX(cx),neckY(cx)-20,110,12,16);neckJet(cx,neckY(cx),15);FS('explode');FS('splat');cx._flash=1;cx.shake=16}
  if(t>=42){if(t<58)put(c,body,bx,by);else bodyFall(cx,c,body,bx,by,t-58,-1);if(t%7===0&&t<58)neckJet(cx,neckY(cx),11);pool(d,bodyX(cx),t,46,50,2.5,150)}}
/* 575 Drowning Bubble: a bubble closes round them, squeezes in turning red, and bursts */
function m_bubble(cx,t,c,d){const P=cx.P,cxp=bodyX(cx),cyp=fracY(cx,.5)-(t<12?t*2:24),r0=hgt7(cx)*.62,sq=t<20?1:t<46?1-(t-20)/26*.55:.45,red=clamp((t-26)/18,0,1);
  if(t===0)FS('wsoft');if(t%8===4&&t<46)FS('gurgle',.5);
  if(t<46){rowsD(cx,c,cx.L,fr=>[U(-2,2)*(t>12),-(t<12?t*2:24)+(fr-.5)*hgt7(cx)*(sq-1),sq,1]);c.fn(g=>{g.save();const r=r0*sq*mn(1,t/10);g.fillStyle=`rgba(${80+170*red|0},${160-140*red|0},${255-220*red|0},.28)`;g.beginPath();g.arc(cxp,cyp,r,0,7);g.fill();g.strokeStyle='rgba(220,240,255,.8)';g.lineWidth=3;g.stroke();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(cxp-r*.4,cyp-r*.45,r*.18,r*.1,-.6,0,7);g.fill();g.restore()})}
  if(t===46){chunks(P,cx.L,sx0(cx),sy0(cx)-24,8,10,12,14,null,cxp,cyp);goreBurst(P,cxp,cyp,9,12,16,true);bloodburst(P,cxp,cyp,140,14,14);for(let i=0;i<40;i++)P.add(cxp,cyp,U(-12,12),U(-14,4),U(2,4),[170,215,255],{life:RI(20,40),kind:'spark'});FS('explode');FS('splat');cx._flash=1;cx.shake=16}
  if(t>46)pool(d,cxp,t,50,70,3,170)}
reg(558,'Heart Rip','special',m_heartrip,{stay:1});reg(559,'Uppercut Decap','special',m_updecap,{stay:1});reg(560,'Limb Rip','ultra',m_limbrip,{stay:1});
reg(561,'Laser Fry','special',m_laserfry);reg(562,'Flamethrower','special',m_flamethrow,{stay:1});reg(563,'Fire Kiss','win',m_firekiss,{stay:1});
reg(564,'Swallowed','none',m_swallow);reg(566,'Scream Strip','special',m_scream,{stay:1});
reg(567,'Blood Drain','none',m_drain,{stay:1});reg(568,'Vertical Split','special',m_vsplit,{stay:1});
reg(570,'Slam Dance','special',m_slam);reg(572,'Juggle Slice','special',m_juggle);
reg(573,'Spine Trophy','special',m_spinetrophy,{stay:1});reg(574,'X-Ray Shock','special',m_xshock,{stay:1});reg(575,'Drowning Bubble','special',m_bubble);
/* ---------- batch 22: more moves from the Mortal Kombat series, on the loser's own sprite plus gore art ---------- */
const faceX=cx=>bodyX(cx)-14,eyeY=cx=>fracY(cx,.065);
function holeIm(cx,key,x,y,rx,ry){return memo7(cx,key,()=>{const o=copy(cx.L),g=g2(o),X=x-sx0(cx),Y=y-sy0(cx),N=22,rr=[];for(let i=0;i<N;i++)rr.push(.75+.5*Math.abs(Math.sin(i*2.7+key.length)));
  const path=(s)=>{g.beginPath();for(let i=0;i<=N;i++){const a=i/N*PI*2,r=rr[i%N]*s;g.lineTo(X+Math.cos(a)*rx*r,Y+Math.sin(a)*ry*r)}g.closePath()};
  g.globalCompositeOperation='source-atop';path(1.45);g.fillStyle='rgba(90,0,8,.85)';g.fill();path(1.2);g.fillStyle='#8a0a14';g.fill();
  g.globalCompositeOperation='destination-out';path(1);g.fill();return o})}
function slashFx(c,x0,y0,x1,y1,e){if(e>4)return;const a=1-e/5;c.fn(g=>{g.save();g.globalCompositeOperation='lighter';const gr=g.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,`rgba(255,250,235,${a})`);gr.addColorStop(1,'rgba(255,255,255,0)');
  g.strokeStyle=gr;g.lineCap='round';for(const[w,al]of[[14,.25],[5,1]]){g.globalAlpha=al;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}g.restore()})}
/* 576 Head Clap: the head is crushed flat from both sides, then bursts */
function m_headclap(cx,t,c,d){const P=cx.P,hf=.2,k=clamp((t-8)/6,0,1),[body,bx,by]=rowsOf(cx,.18,1);
  if(t<16){rowsD(cx,c,cx.L,fr=>fr<hf?[0,-(hf-fr)*hgt7(cx)*k*.9,1-k*.75*Math.sqrt(1-fr/hf),1]:[t>8?U(-1,1):0,0,1,1]);
    if(t===12){FS('smash');FS('bone');splash(P,faceX(cx),fracY(cx,.09),14,7,6);cx.shake=8}if(t>12&&t%2)drip(cx,faceX(cx),fracY(cx,.12),2,t);return}
  if(t===16){const[hd,hx,hy]=rowsOf(cx,0,.19);chunks(P,hd,hx,hy,5,5,12,16);for(const nm of['brain','eye1','eye2','jaw']){const im=gp(nm,.8,U(0,1)>.5);if(im)P.add(faceX(cx),fracY(cx,.08),U(-9,9),U(-15,-6),0,null,{img:im,vr:U(-20,20),gp:1})}
    bloodburst(P,faceX(cx),fracY(cx,.08),120,12,16);neckJet(cx,neckY(cx),15);FS('explode');FS('splat');cx._flash=1;cx.shake=16}
  if(t<44){put(c,body,bx,by);if(t%7===0)neckJet(cx,neckY(cx),11)}else{bodyFall(cx,c,body,bx,by,t-44,-1);pool(d,bodyX(cx)-40,t,46,50,2.5,150)}}
/* 577 Leg Beatdown: a leg is torn off and used as a club */
function m_legbeat(cx,t,c,d){const P=cx.P,b=bb7(cx),w=b[2]-b[0],h=b[3]-b[1],leg=memo7(cx,'leg',()=>{const x0=fl(b[0]+w*.48),y0=fl(b[1]+h*.52);return[crop(cx.L,x0,y0,b[2],b[3]),x0,y0]}),
  rest=memo7(cx,'legless',()=>{const o=copy(cx.L),g=g2(o);g.globalCompositeOperation='destination-out';g.drawImage(leg[0],leg[1],leg[2]);return o}),[lg,lx,ly]=leg,hx=handX(),hy=chestY(cx);
  if(t<10){stand7(cx,c,t>6?2:0);return}
  if(t===10){FS('rip');FS('bone');FS('scream',.8);bloodburst(P,sx0(cx)+lx+lg.width/2,sy0(cx)+ly,80,10,10);neckJet(cx,sy0(cx)+ly+10,11);cx.shake=12}
  if(t<20)put(c,rest,sx0(cx)+U(-2,2),sy0(cx));else{bodyFall(cx,c,rest,sx0(cx),sy0(cx),t-20,1,.01);pool(d,bodyX(cx)+90,t,24,60,3,170)}
  const hitX=bodyX(cx)+h*.55,hits=[34,46,58,70];let a=-.4;for(const T of hits){const e=t-T;if(e>-8&&e<=0)a=-.4-1.6*(1+e/8);else if(e>0&&e<4)a=-2+e*.4}
  if(t<82)c.fn(g=>{g.save();g.translate(hx,hy);g.rotate(a+PI/2);g.drawImage(lg,-lg.width/2,-lg.height*.15);g.restore()});
  for(const T of hits)if(t===T){bloodburst(P,hitX,GY-20,60,12,12);splash(P,hitX,GY-6,16,10,6);gibOut(cx,hitX,GY-30,3,8,10);FS('bash');FS('squelch');cx.shake=12;if(T===70)text(cx,'*WHAM*',44,top7(cx)-20,[255,230,200])}
  if(t===82){P.add(hx,hy,4,-6,0,null,{img:lg,vr:10});FS('fall')}}
/* 578 Make a Wish: pulled apart from the legs up and torn in two */
function m_wish(cx,t,c,d){const P=cx.P,[lh,lx,ly]=colsOf(cx,-1),[rh,rx,ry]=colsOf(cx,1),mid=bodyX(cx),py=top7(cx)+10,ang=t<10?0:t<40?(t-10)/30*.42:.42;
  if(t<10){stand7(cx,c,t>5?2:0);return}
  if(t===10){FS('ripslow');FS('scream',.9)}if(t%6===0&&t<40)FS('rip',.5);
  if(t<40){const sp=gp('spine',.9),gs=gp('guts',.8),k=ang/.42;if(k>.25){if(sp)heldPiece(c,sp,mid,fracY(cx,.42),1,PI/2);if(gs)heldPiece(c,gs,mid,fracY(cx,.55)+k*20,k,0)}
    for(const[im,x,y,s]of[[lh,lx,ly,1],[rh,rx,ry,-1]])c.fn(g=>{g.save();g.translate(mid,py);g.rotate(s*ang);g.drawImage(im,x-mid,y-py);g.restore()});
    if(t%2===0){splash(P,mid,fracY(cx,U(.4,.95)),6,5,4);drip(cx,mid,fracY(cx,U(.5,.9)),2,t)}}
  if(t===40){P.add(lx+lh.width/2,ly+lh.height/2,-9,-10,0,null,{img:lh,vr:-12});P.add(rx+rh.width/2,ry+rh.height/2,9,-10,0,null,{img:rh,vr:12});
    for(const nm of['guts','heart','liver','spine','pelvis']){const im=gp(nm,U(.85,1.05));if(im)P.add(mid+U(-10,10),fracY(cx,U(.3,.6)),U(-4,4),U(-6,0),0,null,{img:im,vr:U(-8,8),gp:1})}bloodburst(P,mid,fracY(cx,.5),130,10,12);FS('gut');FS('splat');cx._flash=1;cx.shake=16}
  if(t>40)pool(d,mid,t,44,70,3,180)}
/* 579 Split Decision: cut across the waist, then the top half is cut down the middle */
function m_splitdec(cx,t,c,d){const P=cx.P,wf=.5,[low,lx,ly]=rowsOf(cx,wf,1),[up,ux,uy]=rowsOf(cx,0,wf+.01),wy=fracY(cx,wf),mid=bodyX(cx),
  halves=memo7(cx,'sdh',()=>{const m=fl(mid-ux);return[crop(up,0,0,m,up.height),crop(up,m,0,up.width,up.height),m]});
  if(t<8){stand7(cx,c);if(t>5)slashFx(c,mid-170,wy+8,mid+170,wy-8,t-5);return}
  if(t===8){FS('chop');cx.shake=8}
  if(t<18){put(c,low,lx,ly);put(c,up,ux+(t-8)*.8,uy);if(t>14)slashFx(c,mid+(t-8)*.8-6,uy-40,mid+(t-8)*.8+6,wy,t-14)}
  if(t===18){const[hl,hr,m]=halves;P.add(ux+m/2,uy+up.height/2,-7,-9,0,null,{img:hl,vr:-14});P.add(ux+m+hr.width/2+8,uy+up.height/2,7,-8,0,null,{img:hr,vr:14});
    bloodburst(P,mid,wy-30,110,10,12);goreBurst(P,mid,wy-20,6,9,12,false);neckJet(cx,wy,14);FS('chop');FS('gut');cx._flash=1;cx.shake=14}
  if(t>=18){if(t<52){put(c,low,lx,ly);if(t%7===0)neckJet(cx,wy,12)}else{topple(c,low,lx,ly,pivot(cx,1),tang(t-52,.008),1)}pool(d,mid,t,22,60,3,170)}}
/* 580 Brain Drain: the top of the skull pops off and the brain is pulled out */
function m_brain(cx,t,c,d){const P=cx.P,[cap,cxp,cyp]=rowsOf(cx,0,.075),[rest,rx,ry]=rowsOf(cx,.07,1),hx=handX(),hy=chestY(cx)+20,bx_=faceX(cx)+6,by_=fracY(cx,.06);
  if(t<8){stand7(cx,c,t>4?2:0);return}
  if(t===8){P.add(cxp+cap.width/2,cyp+cap.height/2,4,-16,0,null,{img:cap,vr:22});FS('bone');bloodburst(P,bx_,cyp+8,60,6,14);cx.shake=10}
  if(t<46){put(c,rest,rx+(t>8?U(-1,1):0),ry);c.fn(g=>{g.fillStyle='#4a0006';g.beginPath();g.ellipse(bx_,ry+4,26,9,0,0,7);g.fill()})}else{bodyFall(cx,c,rest,rx,ry,t-46,-1);pool(d,bodyX(cx)-40,t,48,50,2.5,150)}
  const k=clamp((t-12)/14,0,1),br=gp('brain',.95);if(t>=12&&t<44&&br){heldPiece(c,br,bx_+(hx-bx_)*k,by_+(hy-by_)*k-10*Math.sin(k*PI),1+.06*Math.sin(t*.8));drip(cx,bx_+(hx-bx_)*k,by_+(hy-by_)*k+20,2,t)}
  if(t===12){FS('squelch');FS('scream',.6)}
  if(t===44){bloodburst(P,hx,hy,80,8,6);splash(P,hx,hy,26,8,6);FS('splat');FS('gut')}}
/* 581 Punch Through: a fist goes straight through the chest, the guts spill out of the hole */
function m_punchthru(cx,t,c,d){const P=cx.P,hxp=bodyX(cx)-4,hyp=chestY(cx)+10,holed=holeIm(cx,'pth',hxp,hyp,24,30);
  if(t<10){stand7(cx,c,t>6?2:0);return}
  if(t===10){FS('bash');FS('gut');bloodburst(P,hxp+30,hyp,120,16,8);const ht=gp('heart',.9);if(ht)P.add(hxp+30,hyp,14,-6,0,null,{img:ht,vr:10,gp:1});cx._flash=1;cx.shake=16}
  const gs=gp('guts',.85);
  if(t<44){put(c,holed,sx0(cx)+(t<16?U(-3,3):0),sy0(cx));if(gs)put(c,gs,hxp-gs.width/2,hyp+16+mn(40,(t-10)*1.6));if(t%3===0)drip(cx,hxp,hyp+30,1,0)}
  else{bodyFall(cx,c,holed,sx0(cx),sy0(cx),t-44,-1);pool(d,bodyX(cx)-40,t,46,60,3,160)}
  if(t===24){for(const nm of['meat1','liver','meat2']){const im=gp(nm,.9);if(im)P.add(hxp,hyp+20,U(-2,2),U(-2,1),0,null,{img:im,vr:U(-5,5),gp:1})}FS('squelch')}}
/* 582 Neck Stretch: the head is pulled up until the neck gives */
function m_neckstretch(cx,t,c,d){const P=cx.P,[hd,hx,hy]=rowsOf(cx,0,.16),[nk,nx,ny]=rowsOf(cx,.15,.21),[body,bx,by]=rowsOf(cx,.2,1),s=t<6?0:t<30?((t-6)/24)**1.4*110:110;
  if(t<30){put(c,body,bx+U(-1,1)*(t>6),by);c.fn(g=>{const top=ny-s,hh=nk.height+s;g.drawImage(nk,nx,top,nk.width,hh);g.fillStyle=`rgba(150,10,20,${mn(.55,s/150)})`;g.fillRect(nx+nk.width*.3,top,nk.width*.4,hh)});put(c,hd,hx,hy-s);if(t%8===4)FS('rip',.5);if(t===8)FS('scream',.8)}
  if(t===30){P.add(hx+hd.width/2,hy-s+hd.height/2,U(-2,2),-18,0,null,{img:hd,vr:U(-14,14)});FS('snap');FS('decap');bloodburst(P,bodyX(cx),by,100,8,16);neckJet(cx,by,16);cx._flash=1;cx.shake=14}
  if(t>=30){if(t<52){put(c,body,bx,by);if(t%7===0)neckJet(cx,by,12)}else bodyFall(cx,c,body,bx,by,t-52,1);pool(d,bodyX(cx)+20,t,34,50,2.5,150)}}
/* 583 Corkscrew: the top half is twisted round and round until it tears off */
function m_corkscrew(cx,t,c,d){const P=cx.P,wf=.48,[up,ux,uy]=rowsOf(cx,0,wf+.01),[low,lx,ly]=rowsOf(cx,wf,1),wy=fracY(cx,wf),ang=t<8?0:((t-8)/28)**2*PI*7,mid=bodyX(cx);
  if(t<36){put(c,low,lx,ly);const sx=Math.cos(ang);c.fn(g=>{g.save();g.translate(mid,0);g.scale(Math.abs(sx)<.08?.08*Math.sign(sx||1):sx,1);g.drawImage(up,ux-mid,uy);g.restore()});
    c.fn(g=>{g.fillStyle='#7a0610';for(let i=0;i<5;i++){g.beginPath();g.ellipse(mid+U(-30,30),wy+U(-4,4),U(5,10),U(2,4),U(0,3),0,7);g.fill()}});if(t%5===0&&t>10){splash(P,mid,wy,8,9,6);FS('rip',.5)}if(t===10)FS('scream',.8)}
  if(t===36){P.add(mid,uy+up.height/2,U(4,8),-18,0,null,{img:up,vr:28});bloodburst(P,mid,wy,120,10,14);goreBurst(P,mid,wy-10,6,8,12,false);neckJet(cx,wy,15);FS('rip');FS('gut');cx._flash=1;cx.shake=14}
  if(t>=36){if(t<56){put(c,low,lx,ly);if(t%7===0)neckJet(cx,wy,12)}else topple(c,low,lx,ly,pivot(cx,1),tang(t-56,.008),1);pool(d,mid,t,40,60,3,170)}}
/* 584 Eye Pop: the head is squeezed until the eyes pop out on their nerves, then it bursts */
function m_eyepop(cx,t,c,d){const P=cx.P,hf=.19,k=clamp((t-6)/18,0,1),ex=faceX(cx),ey=eyeY(cx),e1=gp('eye1',.55),e2=gp('eye2',.55),[body,bx,by]=rowsOf(cx,.18,1);
  if(t<50){rowsD(cx,c,redTint(cx,k*.3),fr=>fr<hf?[U(-k,k)*2,0,1-k*.28,1]:[0,0,1,1]);if(t%9===5&&t<24)FS('breath',.6)}
  if(t===24){FS('squelch');FS('splat');bloodburst(P,ex,ey,50,6,8);cx.shake=8}
  if(t>=24&&t<50&&e1&&e2){const sw=Math.sin(t*.4)*14,dy=mn(70,(t-24)*5);for(const[im,o]of[[e1,-8],[e2,8]]){const px=ex+o+sw*(o>0?1:-1)*.6,py=ey+dy;c.fn(g=>{g.strokeStyle='#5a0a14';g.lineWidth=3;g.beginPath();g.moveTo(ex+o*.6,ey);g.quadraticCurveTo(ex+o,ey+dy*.5,px,py-im.height*.3);g.stroke()});put(c,im,px-im.width/2,py-im.height/2)}drip(cx,ex,ey+6,3,t)}
  if(t===50){const[hd,hx,hy]=rowsOf(cx,0,hf);chunks(P,hd,hx,hy,5,5,12,16);for(const nm of['brain','eye1','eye2']){const im=gp(nm,.6);if(im)P.add(ex,ey,U(-9,9),U(-14,-5),0,null,{img:im,vr:U(-20,20),gp:1})}bloodburst(P,ex,ey,120,12,16);neckJet(cx,neckY(cx),15);FS('explode');FS('splat');cx._flash=1;cx.shake=16}
  if(t>=50){if(t<64)put(c,body,bx,by);else bodyFall(cx,c,body,bx,by,t-64,-1);pool(d,bodyX(cx)-30,t,52,50,2.5,150)}}
/* 585 Jaw Rip: the lower jaw is torn off and the tongue hangs out */
function m_jawrip(cx,t,c,d){const P=cx.P,jx=faceX(cx)-2,jy=fracY(cx,.135),hx=handX(),hy=chestY(cx)-20,jw=gp('jaw',.75,true),tg=gp('tongue',.55,true),
  torn=holeIm(cx,'jaw',jx+4,jy+4,17,11);
  if(t<10){stand7(cx,c,t>6?2:0);return}
  if(t===10){FS('rip');FS('bone');bloodburst(P,jx,jy,80,10,10);cx.shake=12;cx._flash=1}
  if(t<48){put(c,torn,sx0(cx)+(t<20?U(-2,2):0),sy0(cx));if(tg)c.fn(g=>{g.save();g.translate(jx,jy);g.rotate(PI/2+Math.sin(t*.3)*.2);g.drawImage(tg,-tg.width*.1,-tg.height/2);g.restore()});drip(cx,jx,jy+12,2,t);if(t%9===3)FS('gurgle',.6)}
  else{bodyFall(cx,c,torn,sx0(cx),sy0(cx),t-48,-1);pool(d,bodyX(cx)-40,t,50,50,2.5,150)}
  if(t>=10&&t<70&&jw){const k=mn(1,(t-10)/8);heldPiece(c,jw,jx+(hx-jx)*k,jy+(hy-jy)*k,1,-.3+Math.sin(t*.2)*.1);drip(cx,jx+(hx-jx)*k,jy+(hy-jy)*k+14,3,t)}}
reg(576,'Head Clap','special',m_headclap,{stay:1});reg(577,'Leg Beatdown','ultra',m_legbeat,{stay:1});reg(578,'Make a Wish','ultra',m_wish);
reg(579,'Split Decision','special',m_splitdec,{stay:1});reg(580,'Brain Drain','special',m_brain,{stay:1});reg(581,'Punch Through','special',m_punchthru,{stay:1});
reg(582,'Neck Stretch','special',m_neckstretch,{stay:1});reg(583,'Corkscrew','special',m_corkscrew,{stay:1});reg(584,'Eye Pop','special',m_eyepop,{stay:1});reg(585,'Jaw Rip','special',m_jawrip,{stay:1});
/* ---------- batch 23+: the Mortal Kombat catalogue. Shared tools: a body that can be cut along any line, weapons from the gore sheet, winner choreography ---------- */
/* where the body parts really are in this sprite (rows with real pixels, the head's centre, the neck's narrowest row) */
function AN(cx){return memo7(cx,'anat',()=>{const im=cx.L,w=im.width,h=im.height,D=g2(im).getImageData(0,0,w,h).data,cnt=new Int32Array(h),sx=new Float64Array(h),mnx=new Int32Array(h).fill(w),mxx=new Int32Array(h).fill(-1);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(D[(y*w+x)*4+3]>140){cnt[y]++;sx[y]+=x;if(x<mnx[y])mnx[y]=x;if(x>mxx[y])mxx[y]=x}
  let y0=0;while(y0<h-1&&cnt[y0]<10)y0++;let y1=h-1;while(y1>y0&&cnt[y1]<6)y1--;const H_=y1-y0,X0=sx0(cx),Y0=sy0(cx),rowc=(a,b)=>{let s=0,n=0;for(let y=fl(y0+H_*a);y<fl(y0+H_*b);y++){s+=sx[y];n+=cnt[y]}return n?s/n:w/2};
  let ny=fl(y0+H_*.17),best=1e9;for(let y=fl(y0+H_*.11);y<fl(y0+H_*.24);y++){if(cnt[y]&&cnt[y]<best){best=cnt[y];ny=y}}
  /* e43: the narrowest row can be the eyes when hair or raised fists widen the rows around the neck; keep the neck at chin level */ny=clamp(ny,fl(y0+H_*.165),fl(y0+H_*.21));
  const hx=rowc(0,.13),tx=rowc(.3,.5);let hw=0;for(let y=fl(y0+H_*.03);y<fl(y0+H_*.12);y++)hw=mx(hw,mxx[y]-mnx[y]);
  return{top:Y0+y0,bot:Y0+y1,h:H_,hx:X0+hx,hy:Y0+y0+(ny-y0)*.5,hw,ny:Y0+ny,tx:X0+tx,ey:Y0+y0+(ny-y0)*.42,fx:X0+hx-hw*.22,y:f=>Y0+y0+H_*f}})}
const nY=cx=>AN(cx).ny,cY=cx=>AN(cx).y(.34),wY=cx=>AN(cx).y(.5),tX=cx=>AN(cx).tx,hX=cx=>AN(cx).hx;
/* break an image into pieces about sz px across (chunks() takes grid counts, not sizes) */
function chunkz(P,im,x,y,sz=40,sp=10,up=12){if(!im)return;chunks(P,im,x,y,mx(1,mn(8,fl(im.width/sz))),mx(1,mn(10,fl(im.height/sz))),sp,up)}
const WPN=(nm,sc=1,f=false)=>gp('w_'+nm,sc,f);
function mkPiece(im,x,y){const b=bbox(im);if(!b)return null;const o=crop(im,b[0],b[1],b[2],b[3]);return{im:o,x:x+b[0],y:y+b[1],cx:x+(b[0]+b[2])/2,cy:y+(b[1]+b[3])/2}}
function BD(cx){return cx.st.B||(cx.st.B=[mkPiece(cx.L,sx0(cx),sy0(cx))].filter(Boolean))}
let SEAMP=null;const SEAM_ICE=['rgba(110,160,205,.9)','#bfe2ff','#ffffff','#e8f6ff'],SEAM_CHAR=['rgba(18,8,4,.95)','#4a1606','#ff8a2a','#ffd070'];
function seamOn(im,x0,y0,x1,y1,w){const SP=SEAMP||['rgba(55,0,5,.95)','#7d0812','#b31a28','#e6d6bc'];const g=g2(im),dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,D=Math.hypot(im.width,im.height)+40;
  /* the cut face: a thin ragged band of dark meat with brighter flesh and a few bone specks, never a flat stripe */
  const band=(depth,col,ph)=>{for(const sd of[1,-1]){g.beginPath();const nx=-uy*sd,ny=ux*sd;g.moveTo(x0-ux*D,y0-uy*D);for(let u=-D;u<=D;u+=5){const k=depth*(.45+.55*Math.abs(Math.sin(u*.11+ph)*Math.cos(u*.047+ph*2)));g.lineTo(x0+ux*u+nx*k,y0+uy*u+ny*k)}g.lineTo(x0+ux*D,y0+uy*D);g.closePath();g.fillStyle=col;g.fill()}};
  g.save();g.globalCompositeOperation='source-atop';band(w*1.05,SP[0],1.3);band(w*.7,SP[1],2.1);band(w*.38,SP[2],.4);
  for(let i=0;i<16;i++){const u=U(-D,D),k=U(0,w*.5),px=x0+ux*u-uy*k*(i%2?1:-1),py=y0+uy*u+ux*k*(i%2?1:-1);g.fillStyle=i%5===0?SP[3]:i%2?SP[2]:SP[0];g.beginPath();g.ellipse(px,py,U(1.2,w*.32),U(1,w*.22),U(0,3),0,7);g.fill()}g.restore();return im}
/* cut every standing piece (or the ones `only` accepts) along a line; returns [side +1, side -1]; for a line drawn left to right, +1 is below; top to bottom, +1 is left */
function cutLine(cx,x0,y0,x1,y1,seam=9,only=null){const B=BD(cx),out=[],A=[],Z=[],dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy,ny=ux;
  for(const p of B){if(only&&!only(p)){out.push(p);continue}for(const s of[1,-1]){const c=cv(p.im.width,p.im.height),g=g2(c),ax=x0-p.x-ux*4000,ay=y0-p.y-uy*4000,bx=x0-p.x+ux*4000,by=y0-p.y+uy*4000;
    g.save();g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.lineTo(bx+nx*s*4000,by+ny*s*4000);g.lineTo(ax+nx*s*4000,ay+ny*s*4000);g.closePath();g.clip();g.drawImage(p.im,0,0);g.restore();
    const q=mkPiece(c,p.x,p.y);if(!q||q.im.width*q.im.height<80)continue;if(seam)seamOn(q.im,x0-q.x,y0-q.y,x1-q.x,y1-q.y,seam);q.side=s;q.tag=p.tag;q.ox=p.ox||0;q.oy=p.oy||0;out.push(q);(s>0?A:Z).push(q)}}
  cx.st.B=out;return[A,Z]}
const cutH=(cx,f,tilt=0,dy=0,seam=9,only=null)=>{const y=(f===.165?nY(cx):AN(cx).y(f))+dy,x=tX(cx);const[a,b]=cutLine(cx,x-300,y-tilt*300,x+300,y+tilt*300,seam,only);return{top:b,bot:a}};
const cutV=(cx,dx=0,tilt=0,seam=9,only=null)=>{const x=tX(cx)+dx;const[a,b]=cutLine(cx,x-tilt*400,AN(cx).top-80,x+tilt*400,GY+60,seam,only);return{left:a,right:b}};
/* a line through (x,y) at angle a: returns {a:[one side],b:[other]} */
const cutA=(cx,x,y,a,seam=9,only=null)=>{const[p,q]=cutLine(cx,x-Math.cos(a)*400,y-Math.sin(a)*400,x+Math.cos(a)*400,y+Math.sin(a)*400,seam,only);return{a:p,b:q}};
const above=(cx,y)=>p=>p.cy<y,below=(cx,y)=>p=>p.cy>=y;
function take(cx,ps){const B=BD(cx);for(const p of ps){const i=B.indexOf(p);if(i>=0)B.splice(i,1)}return ps}
function fly(cx,ps,vx,vy,vr=0,o={}){take(cx,ps);for(const p of ps){const f=v=>typeof v==='function'?v(p):v;cx.P.add(p.cx+(p.ox||0),p.cy+(p.oy||0),f(vx),f(vy),0,null,{img:p.im,vr:f(vr),...o})}}
function moveB(cx,dx,dy,ps=BD(cx)){for(const p of ps){p.x+=dx;p.y+=dy;p.cx+=dx;p.cy+=dy}}
function putP(c,p,dx=0,dy=0){const x=p.x+(p.ox||0)+dx,y=p.y+(p.oy||0)+dy;if(p.a||p.sy||p.sx){c.fn(g=>{g.save();const px=p.px!=null?p.px:p.cx,py=p.py!=null?p.py:p.cy;g.translate(px,py);if(p.a)g.rotate(p.a);g.scale(p.sx||1,p.sy||1);g.drawImage(p.im,x-px,y-py);g.restore()})}else put(c,p.im,x,y)}
/* draw what still stands; cx.st.fall=[t0,dir] topples it all, p.fall=[t0,dir] topples one piece about its own outer foot */
function drawB(cx,c,t,j=0){const f=cx.st.fall;for(const p of BD(cx)){const pf=p.fall||f;if(pf&&t>=pf[0]){const px=p.fall?(pf[1]<0?p.x:p.x+p.im.width):pivot(cx,pf[1]);topple(c,p.im,p.x+(p.ox||0),p.y+(p.oy||0),px,tang(t-pf[0],pf[2]||.007),pf[1])}else putP(c,p,j?U(-j,j):0,0)}}
const fallAt=(cx,t,T,dir=-1,sp)=>{if(t===T)cx.st.fall=[T,dir,sp]};
function holeB(cx,x,y,rx,ry,seed=1,rim=1.5){for(const p of BD(cx)){const X=x-p.x,Y=y-p.y;if(X<-rx||Y<-ry||X>p.im.width+rx||Y>p.im.height+ry)continue;const g=g2(p.im),N=20,rr=[];for(let i=0;i<N;i++)rr.push(.72+.55*Math.abs(Math.sin(i*2.7+seed)));
  const path=s=>{g.beginPath();for(let i=0;i<=N;i++){const a=i/N*PI*2,r=rr[i%N]*s;g.lineTo(X+Math.cos(a)*rx*r,Y+Math.sin(a)*ry*r)}g.closePath()};
  g.save();g.globalCompositeOperation='source-atop';path(rim);g.fillStyle='rgba(80,0,8,.85)';g.fill();path(1+(rim-1)*.45);g.fillStyle='#8c0a14';g.fill();g.globalCompositeOperation='destination-out';path(1);g.fill();g.restore()}}
function tintB(cx,col,a){for(const p of BD(cx))p.im=tint(p.im,col,a)}
function mapB(cx,f){for(const p of BD(cx))p.im=f(p.im)}
/* weapons: art points right; wpn draws centred, wHeld puts the grip in the winner's hand */
function wpn(c,nm,x,y,a=0,sc=1,f=false,al=1){const im=WPN(nm,sc,f);if(!im)return;c.fn(g=>{g.save();g.globalAlpha=al;g.translate(x,y);g.rotate(a);g.drawImage(im,-im.width/2,-im.height/2);g.restore()})}
function aim(nm,x,y,a=0,sc=1,depth=16){const r=wLen(nm,sc)*.46-depth;return[x-Math.cos(a)*r,y-Math.sin(a)*r]}
function wLen(nm,sc=1){const im=WPN(nm,sc);return im?im.width:100}
function hand(cx){try{return winHand(cx,cx.pose||{an:'idle',k:0,x:WX})}catch(e){return[WX+110,GY-230,300]}}
function wHeld(c,cx,nm,a,sc=1,grip=.12,f=false){const[hx,hy]=hand(cx),w=wLen(nm,sc),r=w*(.5-grip),x=hx+Math.cos(a)*r,y=hy+Math.sin(a)*r;wpn(c,nm,x,y,a,sc,f);return[hx+Math.cos(a)*w*(1-grip)*.95,hy+Math.sin(a)*w*(1-grip)*.95]}
function wfly(c,nm,x0,y0,x1,y1,t,t0,t1,o={}){if(t<t0)return -1;const u=clamp((t-t0)/mx(1,t1-t0),0,1),pos=v=>{const e=o.ease?1-(1-v)**2:v;return[x0+(x1-x0)*e,y0+(y1-y0)*e-(o.arc||0)*Math.sin(v*PI)]};
  const base=o.a!=null?o.a:Math.atan2(y1-y0,x1-x0),ang=v=>base+(o.spin||0)*v*(t1-t0)*.7;if(u<1||o.keep){if(u<1&&o.trail!==0)for(const k of[.16,.08]){const[gx,gy]=pos(mx(0,u-k));wpn(c,nm,gx,gy,ang(mx(0,u-k)),o.sc||1,o.f,.22)}
    const[x,y]=pos(u);wpn(c,nm,x,y,ang(u),o.sc||1,o.f)}if(t===t0)FS(o.snd||'whoosh',.7);return u}
function rope(c,x0,y0,x1,y1,sag=18){c.fn(g=>{const mx_=(x0+x1)/2,my=(y0+y1)/2+sag;g.save();g.lineCap='round';for(const[w,col]of[[7,'#24160a'],[4.5,'#94733f'],[1.6,'#d6ba86']]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(mx_,my,x1,y1);g.stroke()}
  g.setLineDash([3,5]);g.strokeStyle='#4e381c';g.lineWidth=2;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(mx_,my,x1,y1);g.stroke();g.restore()})}
function chainTo(c,x0,y0,x1,y1){const im=WPN('chain',.8);if(!im)return rope(c,x0,y0,x1,y1,4);const L=Math.hypot(x1-x0,y1-y0),a=Math.atan2(y1-y0,x1-x0),n=mx(1,Math.ceil(L/(im.width*.9)));c.fn(g=>{g.save();g.translate(x0,y0);g.rotate(a);for(let i=0;i<n;i++)g.drawImage(im,i*im.width*.9,-im.height/2);g.restore()})}
/* winner choreography: [t0,dur,anim,dx]; outside the list the winner idles (or holds `end` from t>=endT) */
function moves(cx,list,end='win',endT=70,base=0){cx.wanim=t=>{for(const[t0,dur,an,dx=0]of list)if(t>=t0&&t<t0+dur){const n=nFrames(cx.win,an)||1;return{an,k:mn(n-1,fl((t-t0)/mx(1,dur)*n*1.15)),x:WX+dx}}
  if(t>=endT)return{an:end,k:fl(t/7)%(nFrames(cx.win,end)||1),x:WX+base};return{an:'idle',k:fl(t/7)%(nFrames(cx.win,'idle')||1),x:WX+base}}}
function hit(cx,x,y,n=80,snd=['splat'],sh=12,flash=0){bloodburst(cx.P,x,y,n,10,12);splash(cx.P,x,y,mn(30,fl(n/4)),8,6);for(const s of snd)FS(s);cx.shake=mx(cx.shake||0,sh);if(flash)cx._flash=1}
function organs(c,x,y,k=1,list=['spine','guts']){for(const[i,nm]of list.entries()){const im=gp(nm,.9);if(im)heldPiece(c,im,x,y+i*28,k,nm==='spine'?PI/2:0)}}
function jet(cx,x,y,pw=14,a=-PI/2){cx.P.jets.push({x,y,col:BLOODC,t:0,a:a+U(-.25,.25),pw,dur:RI(36,48)})}
function decap(cx,vx=-4,vy=-16,vr=-18,tilt=0){const{top,bot}=cutH(cx,.165,tilt);fly(cx,top,vx,vy,vr);jet(cx,tX(cx),nY(cx)+6,15);hit(cx,hX(cx),nY(cx),90,['decap','splat'],12,1);return{top,bot}}
const headOf=cx=>cutH(cx,.165,0,0,0);   /* separate the head without a visible seam */
function sprayAt(cx,x,y,t,every=3,n=10){if(t%every===0)bloodburst(cx.P,x,y,n,6,8)}
const endPool=(cx,d,t,t0,x=bodyX(cx))=>{if(t>t0)pool(d,x,t,t0,60,3,170)};

const jetY=(cx,y,pw=13)=>jet(cx,tX(cx),y,pw);
/* ===== A: thrown and edged weapons ===== */
function m_fanslice(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0){moves(cx,[[2,10,'special'],[18,10,'special']]);S.h=hand(cx)}const[hx,hy]=S.h;
  wfly(c,'fan',hx,hy,X+460,nY(cx),t,5,15,{spin:1.2});if(t===10)decap(cx,7,-17,22);
  wfly(c,'fan',hx,hy+30,X+460,AN(cx).y(.5),t,21,31,{spin:1.2});if(t===26){const{top}=cutH(cx,.5,.06);fly(cx,top,7,-9,14);goreBurst(cx.P,X,AN(cx).y(.5),5,8,10,false);jetY(cx,AN(cx).y(.5),13);hit(cx,X,AN(cx).y(.5),100,['chop','gut'],14,1)}
  drawB(cx,c,t);fallAt(cx,t,60,1);endPool(cx,d,t,12)}
function m_fanlift(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[2,26,'special']]);const B=BD(cx);
  if(t>=6&&t<26){moveB(cx,0,-6);if(t%3===0)FS('whoosh',.5);smoke(cx.P,X+U(-60,60),GY-10,2,[120,110,100],60);if(t%2===0)cx.P.add(X+U(-80,80),GY-U(0,200),U(-3,3),U(-9,-4),U(1.5,3),[90,80,70])}
  if(t===4)FS('scream',.8);const ly=(clamp(t,6,26)-6)*-6;
  const cutsAt=[[28,.3],[33,.62]];for(const[T,f]of cutsAt){wfly(c,'fan',WX+80,AN(cx).y(f)+ly,X+460,AN(cx).y(f)+ly,t,T-4,T+4,{spin:1.3});if(t===T){cutH(cx,f,.04,ly);hit(cx,X,AN(cx).y(f)+ly,70,['chop'],10)}}
  if(t===38){const ps=BD(cx).slice().sort((a,b)=>a.cy-b.cy);fly(cx,ps,p=>U(-6,6),p=>U(-4,2),p=>U(-15,15));goreBurst(cx.P,X,AN(cx).y(.45)+ly,7,9,8,false);FS('gut');cx._flash=1}
  if(t<38)drawB(cx,c,t,t>6&&t<26?1:0);endPool(cx,d,t,44)}
function m_hatsplit(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0){moves(cx,[[2,10,'special']]);S.h=hand(cx)}const[hx,hy]=S.h;
  wfly(c,'disc',hx,hy,X,GY-10,t,4,11,{spin:2,arc:60});if(t>=11&&t<22){const y=GY-10-(t-11)/10*(hgt7(cx)+40);wpn(c,'disc',X,y,-PI/2+t*.9);if(t%2===0){splash(cx.P,X,y,8,7,5);FS('sawflesh',.5)}}
  if(t===21){const{left,right}=cutV(cx);for(const p of left)p.fall=[24,-1,.006];for(const p of right)p.fall=[24,1,.006];hit(cx,X,AN(cx).y(.4),110,['chop','gut'],14,1);wfly(c,'disc',X,AN(cx).top,X+300,AN(cx).top-200,t,21,30,{spin:2})}
  if(t>=22)wfly(c,'disc',X,AN(cx).top-40,X+260,AN(cx).top-260,t,22,32,{spin:2});if(t>=22&&t<60)organs(c,X,AN(cx).y(.36),mn(1,(t-22)/6));drawB(cx,c,t);if(t>24&&t<50)drip(cx,X,AN(cx).y(.6),2,t);endPool(cx,d,t,26)}
function m_hathalves(cx,t,c,d){const S=cx.st,X=tX(cx),wy=AN(cx).y(.5);if(t===0){moves(cx,[[2,10,'special']]);S.h=hand(cx)}const[hx,hy]=S.h;
  wfly(c,'disc',hx,hy,X+520,wy,t,6,16,{spin:2});if(t===12){const{top}=cutH(cx,.5,-.03);S.top=top;hit(cx,X,wy,90,['chop'],12,1)}
  if(S.top&&t<34)for(const p of S.top)p.ox=(t-12)*1.6;if(t===34){fly(cx,S.top,6,-3,9);goreBurst(cx.P,X,wy,6,7,6,false);FS('gut')}if(t>14&&t<60&&t%6===0)jetY(cx,wy,12);
  drawB(cx,c,t);fallAt(cx,t,62,1);endPool(cx,d,t,16)}
function m_discfloor(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0){moves(cx,[[2,10,'special'],[16,14,'special']]);S.h=hand(cx)}const[hx,hy]=S.h;
  wfly(c,'disc',hx,hy,X,GY-30,t,4,12,{spin:2,arc:50});if(t>=12){wpn(c,'disc',X+U(-1,1),GY-30,-PI/2+t*1.3);if(t%2===0)sparks7&&cx.P.add(X,GY-50,U(-6,6),U(-8,-2),2,[255,220,150])}
  if(t>=18&&t<30){moveB(cx,0,4);if(t%2===0){splash(cx.P,X,GY-60,12,9,8);FS('sawflesh',.6)}}
  if(t===24){const{left,right}=cutV(cx);S.l=left;S.r=right;hit(cx,X,GY-80,120,['gut','chop'],16,1)}
  if(t===32){fly(cx,S.l,-8,-10,-14);fly(cx,S.r,8,-10,14);goreBurst(cx.P,X,GY-120,8,9,14,false);FS('gut')}
  if(t<32){c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3000);g.clip()});drawB(cx,c,t,1);c.fn(g=>g.restore())}endPool(cx,d,t,20)}
function m_spearyank(cx,t,c,d){const S=cx.st,X=tX(cx),cy=cY(cx);if(t===0){moves(cx,[[2,8,'special'],[24,16,'special']]);S.h=hand(cx)}const[hx,hy]=S.h;
  const[kx0,ky0]=aim('kunai',X-14,cy);wfly(c,'kunai',hx,hy,kx0,ky0,t,4,9,{keep:0});if(t>=4&&t<=9){const k=clamp((t-4)/5,0,1);rope(c,hx,hy,hx+(kx0-hx)*k-wLen('kunai')*.47,hy+(ky0-hy)*k,4)}
  if(t===9){FS('chop');hit(cx,X,cy,40,['squelch'],8);FS('scream',.8)}const pull=t<12?0:t<24?(t-12)*-8:-96;if(t>=12&&t<24)moveB(cx,-8,0);
  if(t>=9&&t<26){const kx=kx0+pull;wpn(c,'kunai',kx,ky0,0);rope(c,hand(cx)[0],hand(cx)[1],kx-wLen('kunai')*.47,ky0,5)}
  if(t===26){holeB(cx,X+pull,cy,22,26,3);hit(cx,X+pull-20,cy,110,['rip','gut'],14,1);S.ht=1}
  if(S.ht){const k=clamp((t-26)/8,0,1),ht=gp('heart',.9),[ax,ay]=hand(cx),x=X+pull+(ax-X-pull)*k,y=cy+(ay-cy)*k;if(ht)heldPiece(c,ht,x,y,1,Math.sin(t*.4)*.2);drip(cx,x,y+12,2,t);if(t<34)rope(c,ax,ay,x,y,4)}
  drawB(cx,c,t,t>9&&t<24?1.5:0);fallAt(cx,t,46,-1);endPool(cx,d,t,30,X+pull)}
function m_speardecap(cx,t,c,d){const S=cx.st,X=tX(cx),ny=nY(cx);if(t===0){moves(cx,[[2,8,'special'],[20,14,'special']]);S.h=hand(cx)}const[hx,hy]=S.h;
  const[kx0,ky0]=aim('kunai',X-10,ny);wfly(c,'kunai',hx,hy,kx0,ky0,t,4,9,{keep:0});if(t>=4&&t<=9){const k=clamp((t-4)/5,0,1);rope(c,hx,hy,hx+(kx0-hx)*k-wLen('kunai')*.47,hy+(ky0-hy)*k,4)}if(t===9){FS('chop');hit(cx,X,ny,40,['squelch'],8)}
  if(t===12){const{top}=headOf(cx);S.hd=top}if(S.hd&&t>=12&&t<22){for(const p of S.hd)p.ox=-(t-12)*3;if(t%3===0)FS('rip',.5);drip(cx,X-(t-12)*3,ny+8,2,t)}
  if(t===22){take(cx,S.hd);jetY(cx,ny+6,17);hit(cx,X,ny,100,['decap','rip'],14,1)}
  if(t>=9){const[ax,ay]=hand(cx);let kx=kx0-(t>=12?mn(10,t-12)*3:0),ky=ky0;if(t>=22){const k=clamp((t-22)/8,0,1);kx=kx+(ax+40-kx)*k;ky=ny+(ay+30-ny)*k-60*Math.sin(k*PI)}
    if(S.hd&&t>=22){for(const p of S.hd)heldPiece(c,p.im,kx+18,ky+10,1,Math.sin(t*.25)*.3)}wpn(c,'kunai',kx,ky,t>=22?.4:0);if(t<34)rope(c,ax,ay,kx-Math.cos(t>=22?.4:0)*wLen('kunai')*.47,ky-Math.sin(t>=22?.4:0)*wLen('kunai')*.47,t<22?5:14);if(t>=22)drip(cx,kx+18,ky+30,3,t)}
  drawB(cx,c,t,t>12&&t<22?1:0);fallAt(cx,t,52,1);endPool(cx,d,t,26)}
function m_kunaistorm(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0){moves(cx,[[2,16,'special'],[26,12,'special']]);S.h=hand(cx);S.k=[[-10,.1],[-30,.3],[0,.42],[-20,.58],[10,.72],[-25,.88]].map(([dx,f])=>aim('kunai',X+dx,AN(cx).y(f)))}const[hx,hy]=S.h;
  S.k.forEach(([kx,ky],i)=>{const t0=3+i*2;wfly(c,'kunai',hx,hy,kx,ky,t,t0,t0+5,{keep:0});if(t===t0+5)hit(cx,kx,ky,30,['chop'],6);if(t>=t0+5&&t<28){wpn(c,'kunai',kx,ky,0);rope(c,hand(cx)[0],hand(cx)[1],kx-wLen('kunai')*.47,ky,5+i*2)}});
  if(t===20)FS('scream',.8);if(t===28){cutH(cx,.3,.05);cutH(cx,.6,-.05);cutV(cx,-4,.08);fly(cx,BD(cx).slice(),p=>U(-12,-5),p=>U(-12,-3),p=>U(-20,20));goreBurst(cx.P,X,AN(cx).y(.45),9,10,12);hit(cx,X,AN(cx).y(.45),160,['rip','gut','explode'],16,1)}
  if(t>=28&&t<40)for(const[i,[kx,ky]]of S.k.entries()){const k=(t-28)/12,[ax,ay]=hand(cx);wpn(c,'kunai',kx+(ax-kx)*k,ky+(ay-ky)*k,0);rope(c,ax,ay,kx+(ax-kx)*k-wLen('kunai')*.47,ky+(ay-ky)*k,4)}
  if(t<28)drawB(cx,c,t,t>14?1:0);endPool(cx,d,t,30)}
function m_katanax(cx,t,c,d){const S=cx.st,X=tX(cx),cy=AN(cx).y(.42);if(t===0)moves(cx,[[0,8,'walk',60],[8,10,'ultra',140]],'win',60,140);
  if(t>=8&&t<20)wHeld(c,cx,'katana',-1.1+(t-8)*.22);if(t===10){slashFx(c,X-150,cy-150,X+150,cy+150,0);FS('swipe')}if(t===14){slashFx(c,X+150,cy-150,X-150,cy+150,0);FS('swipe')}
  if(t>10&&t<14)slashFx(c,X-150,cy-150,X+150,cy+150,t-10);if(t>14&&t<18)slashFx(c,X+150,cy-150,X-150,cy+150,t-14);
  if(t===22){cutA(cx,X,cy,PI/4);cutA(cx,X,cy,-PI/4);S.cut=1;hit(cx,X,cy,60,['chop'],10);FS('scream',.6)}
  if(S.cut&&t<34)for(const p of BD(cx)){const a=Math.atan2(p.cy-cy,p.cx-X);p.ox=Math.cos(a)*(t-22)*.8;p.oy=Math.sin(a)*(t-22)*.8}
  if(t===34){const B=BD(cx).slice();for(const p of B){const a=Math.atan2(p.cy-cy,p.cx-X);if(p.cy>cy+40&&Math.abs(p.cx-X)<60){p.ox=p.oy=0;continue}fly(cx,[p],Math.cos(a)*7,Math.sin(a)*7-6,U(-12,12))}goreBurst(cx.P,X,cy,9,10,12);hit(cx,X,cy,150,['gut','splatbig'],16,1)}
  drawB(cx,c,t);fallAt(cx,t,56,1);endPool(cx,d,t,24)}
function m_katanalift(cx,t,c,d){const S=cx.st,X=tX(cx),by=AN(cx).y(.5);if(t===0)moves(cx,[[0,8,'walk',60],[8,40,'ultra',120]],'win',60,120);
  const a=t<8?0:t<12?-.05:t<32?-.05-(t-12)/20*.75:-.8+(t-32)*.12;if(t>=8&&t<40){const[tx,ty]=wHeld(c,cx,'katana',a,1.05);if(t>=12&&t%2===0)drip(cx,(tx+hand(cx)[0])/2,(ty+hand(cx)[1])/2,1,0)}
  if(t===11){holeB(cx,X-10,by,14,18,2);hit(cx,X,by,80,['chop','squelch'],12,1);FS('scream',.8)}if(t>=12&&t<32)moveB(cx,-1.2,-6.5);
  if(t===36){fly(cx,BD(cx).slice(),10,-6,14);hit(cx,X+40,by-130,90,['squelch','spray'],10)}if(t<36)drawB(cx,c,t,t>11?1:0);endPool(cx,d,t,14,X-20)}
function m_scissor(cx,t,c,d){const S=cx.st,X=tX(cx),ny=nY(cx);if(t===0)moves(cx,[[2,12,'special']]);
  wfly(c,'katana',X-500,ny-200,X-40,ny,t,4,12,{keep:0,a:.38});wfly(c,'katana',X+500,ny-200,X+40,ny,t,4,12,{keep:0,a:PI-.38,f:true});
  if(t>=12&&t<40){wpn(c,'katana',X-40,ny,.38);wpn(c,'katana',X+40,ny,PI-.38,1,true)}if(t===12){FS('swipe');FS('chop')}
  if(t===14){const{top}=cutH(cx,.165,0);fly(cx,top,U(-1,1),-3,U(-6,6));jetY(cx,ny+6,17);hit(cx,X,ny,100,['decap'],14,1)}
  drawB(cx,c,t);fallAt(cx,t,48,-1);endPool(cx,d,t,16)}
function m_saifrenzy(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0){moves(cx,[[0,6,'walk',60],[6,4,'punch',120],[10,4,'punch',120],[14,4,'punch',120],[18,4,'punch',120],[22,4,'punch',120],[26,4,'punch',120],[30,4,'punch',120]],'win',60,120);S.n=0}
  if(t>=6&&t<34){const ph=(t-6)%4;wHeld(c,cx,'sai',ph<2?-.1:.15,.9)}if(t>=7&&t<35&&(t-7)%3===0){const x=X+U(-30,20),y=AN(cx).y(U(.25,.7));holeB(cx,x,y,9,11,S.n++);hit(cx,x,y,30,['chop','squelch'],6)}
  if(t===20)FS('scream',.7);if(t>=36&&t<44)moveB(cx,0,5);drawB(cx,c,t);fallAt(cx,t,44,1,.01);endPool(cx,d,t,10)}
function m_saieyes(cx,t,c,d){const S=cx.st,X=tX(cx),ey=AN(cx).ey,fx=AN(cx).fx;if(t===0){moves(cx,[[2,10,'special']]);S.h=hand(cx)}const[hx,hy]=S.h;
  const[s1x,s1y]=aim('sai',fx-4,ey,0,1,10),[s2x,s2y]=aim('sai',fx+10,ey,0,1,10);wfly(c,'sai',hx,hy-10,s1x,s1y,t,4,10,{keep:0});wfly(c,'sai',hx,hy+10,s2x,s2y,t,6,12,{keep:0});if(t===10||t===12){hit(cx,fx,ey,20,['chop'],6);FS('scream',.9)}
  if(t===16){const{top}=headOf(cx);S.hd=top;const hx=hX(cx);const{left,right}=cutV(cx,hx-X,0,7,p=>top.includes(p));S.L=left;S.R=right;for(const p of[...left,...right]){p.px=hx;p.py=nY(cx)}}
  const k=t<16?0:clamp((t-16)/12,0,1);if(S.L){for(const p of S.L)p.a=-k*.8;for(const p of S.R)p.a=k*.8;if(t>=18&&t<60)organs(c,hX(cx),AN(cx).hy,k,['brain']);if(t===20)hit(cx,hX(cx),ey,35,['rip','gut'],12,1);if(t>20&&t%6===0)jetY(cx,nY(cx),11)}
  if(t>=12){const dx=Math.sin(k*.8)*40;wpn(c,'sai',s1x-dx,s1y-6*k,-.25*k);wpn(c,'sai',s2x+dx*.4,s2y-6*k,.25*k)}if(t>=10)drip(cx,fx,ey+8,2,t);
  drawB(cx,c,t);fallAt(cx,t,54,1);endPool(cx,d,t,22)}
function m_scythereap(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,8,'kick',130],[22,8,'ultra',130]],'win',56,130);
  if(t>=6&&t<16)wHeld(c,cx,'scythe',1.4-(t-6)*.25);if(t===10){const{top}=cutH(cx,.84,0);S.up=top;hit(cx,X,AN(cx).y(.84),100,['chop','bone'],12,1);FS('scream',.9)}
  if(S.up&&t>10&&t<16)moveB(cx,0,7,S.up);if(t===16){cx.shake=10;FS('fall',.6)}if(t>=22&&t<30)wHeld(c,cx,'scythe',-1.6+(t-22)*.3);
  if(t===26)decap(cx,8,-16,20);drawB(cx,c,t);fallAt(cx,t,50,-1);endPool(cx,d,t,12)}
function m_axehack(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,12,'ultra',110],[20,12,'ultra',110]],'win',56,110);
  if(t>=6&&t<18)wHeld(c,cx,'axe',-2.3+(t-6)*.24);if(t===12){const ny=nY(cx);const r=cutLine(cx,X-120,cY(cx)+70,X+10,ny-10);const sh=r[0].filter(p=>p.cx<X-15);fly(cx,sh,-5,-6,-16);hit(cx,X-30,ny+30,100,['chop','bone'],14,1);FS('scream',1)}
  if(t>12&&t<20&&t%3===0)jetY(cx,cY(cx)-20,10);if(t>=20&&t<32)wHeld(c,cx,'axe',-2.1+(t-20)*.26);if(t===26)decap(cx,9,-15,20);
  drawB(cx,c,t);fallAt(cx,t,50,1);endPool(cx,d,t,14)}
function m_lumberjack(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,8,'ultra',110],[14,8,'ultra',110],[22,8,'ultra',110],[30,8,'ultra',110]],'win',60,110);
  const fr=[.2,.4,.6,.8];fr.forEach((f,i)=>{const T=10+i*8;if(t>=T-4&&t<T+2)wHeld(c,cx,'axe',-.9+(t-T+4)*.2);if(t===T){cutH(cx,f,(i%2?.06:-.06));hit(cx,X,AN(cx).y(f),60,['chop'],10);if(i===0)FS('scream',.8)}});
  if(t>=44){const B=BD(cx).slice().sort((a,b)=>a.cy-b.cy);B.forEach((p,i)=>{if(i<B.length-1&&t===44+i*4){fly(cx,[p],i%2?7:-7,-5,i%2?12:-12);FS('gut',.6)}})}if(t>40&&t<70&&t%7===0)jetY(cx,AN(cx).y(.8),10);
  drawB(cx,c,t);fallAt(cx,t,64,-1);endPool(cx,d,t,14)}
function m_machete(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,22,'special',120]],'win',50,120);
  if(t>=6&&t<28){wHeld(c,cx,'machete',Math.sin(t*1.7)*1.2);if(t%3===0){S.sl=[X+U(-90,30),AN(cx).y(U(.05,.5)),X+U(-30,90),AN(cx).y(U(.5,.95)),t];FS('swipe',.6);splash(cx.P,X,AN(cx).y(U(.2,.8)),8,8,6)}}
  if(S.sl&&t-S.sl[4]<4)slashFx(c,S.sl[0],S.sl[1],S.sl[2],S.sl[3],t-S.sl[4]);
  if(t===32){for(const dx of[-48,-16,16,48])cutV(cx,dx,U(-.03,.03),7);S.st=BD(cx).slice().sort((a,b)=>a.cx-b.cx);hit(cx,X,AN(cx).y(.4),120,['gut','rip'],14,1);FS('scream',.6)}
  if(S.st)S.st.forEach((p,i)=>{if(t===34+i*3)fly(cx,[p],(p.cx-X)*.08,-U(2,6),(p.cx-X)*.2)});drawB(cx,c,t);endPool(cx,d,t,34)}
function m_harpoon(cx,t,c,d){const S=cx.st,X=tX(cx),cy=cY(cx);if(t===0){moves(cx,[[2,8,'special'],[30,8,'punch',40]]);S.h=hand(cx)}const[hx,hy]=S.h;
  const[kx0,ky0]=aim('harpoon',X-12,cy);wfly(c,'harpoon',hx,hy,kx0,ky0,t,4,9,{keep:0});if(t===9){holeB(cx,X-4,cy,8,10,6);hit(cx,X,cy,50,['chop','squelch'],10);FS('scream',.8)}
  const px=t<12?0:-mn(18,t-12)*8;if(t>=12&&t<30)moveB(cx,-8,0);if(t>=9){const[ax,ay]=hand(cx);wpn(c,'harpoon',kx0+px,ky0,0);if(t<36)rope(c,ax,ay,kx0+px-wLen('harpoon')*.47,ky0,6)}
  if(t===33)decap(cx,10,-16,22);drawB(cx,c,t,t>9&&t<30?1:0);fallAt(cx,t,52,1);endPool(cx,d,t,34,X+px)}
function m_trident(cx,t,c,d){const S=cx.st,X=tX(cx),cy=cY(cx);if(t===0){moves(cx,[[2,8,'special'],[12,26,'ultra',100]],'win',60,100);S.h=hand(cx)}const[hx,hy]=S.h;
  const[kx0,ky0]=aim('trident',X-14,cy);wfly(c,'trident',hx,hy,kx0,ky0,t,4,9,{keep:0});if(t===9){holeB(cx,X-6,cy,14,14,7);hit(cx,X,cy,70,['chop','squelch'],12);FS('scream',.9)}
  if(t>=12&&t<26)moveB(cx,-2,-9);if(t>=26&&t<30)moveB(cx,0,31);const lift=t<12?0:t<26?(t-12)*-9:t<30?-126+(t-26)*31:0;
  if(t>=9&&t<30)wpn(c,'trident',kx0-(t>=12?mn(14,t-12)*2:0),ky0+lift,0);
  if(t===30){cutH(cx,.45,.05);fly(cx,BD(cx).slice(),p=>U(-8,8),p=>U(-14,-6),p=>U(-20,20));goreBurst(cx.P,X-30,GY-40,9,10,14);hit(cx,X-30,GY-40,160,['slam','gut','splatbig'],18,1)}
  if(t>=30)wpn(c,'trident',X-40,GY-70,1.2);if(t<30)drawB(cx,c,t,1);endPool(cx,d,t,30,X-30)}
function m_bladegut(cx,t,c,d){const S=cx.st,X=tX(cx),by=AN(cx).y(.55);if(t===0)moves(cx,[[0,6,'walk',60],[6,24,'special',120]],'win',56,120);
  const ky=t<10?by:t<26?by-(t-10)*7:by-112;if(t>=8&&t<30){wHeld(c,cx,'machete',-.1-(t>=10?mn(16,t-10)*.06:0),.8)}
  if(t>=10&&t<26){holeB(cx,X-8,ky,10,13,t);if(t%2===0){hit(cx,X-8,ky,20,['rip'],6)}if(t===12)FS('scream',1)}
  if(t===26){for(const nm of['guts','liver','meat1','meat2','lungs']){const im=gp(nm,.9);if(im)cx.P.add(X-8,by-30,U(-5,3),U(-3,1),0,null,{img:im,vr:U(-6,6),gp:1})}hit(cx,X,by,90,['gut','squelch'],12,1)}
  if(t>26&&t<50)drip(cx,X-8,by,1,t);drawB(cx,c,t,t>10&&t<26?1:0);fallAt(cx,t,48,-1);endPool(cx,d,t,26)}
function m_bladelift(cx,t,c,d){const S=cx.st,X=tX(cx),by=AN(cx).y(.5);if(t===0)moves(cx,[[0,6,'walk',60],[6,30,'ultra',110]],'win',56,110);
  if(t===10){holeB(cx,X-10,by-14,10,12,8);holeB(cx,X-10,by+14,10,12,9);hit(cx,X,by,80,['chop','squelch'],12,1);FS('scream',1)}if(t>=12&&t<28)moveB(cx,0,-7);const lift=t<12?0:-mn(16,t-12)*7;
  if(t>=8&&t<32){const sp=t<28?0:(t-28)*.15;wHeld(c,cx,'machete',-.5-sp,.85);wHeld(c,cx,'machete',-.25+sp,.85)}
  if(t===30){const{left,right}=cutV(cx);fly(cx,left,-6,-8,-14);fly(cx,right,7,-8,14);goreBurst(cx.P,X,by+lift,8,9,12);hit(cx,X,by+lift,150,['rip','gut','splatbig'],16,1)}
  if(t>12&&t<30)drip(cx,X-20,by+lift+20,2,t);drawB(cx,c,t,t>12?1:0);endPool(cx,d,t,32)}
reg(586,'Fan Slice','special',m_fanslice,{stay:1});reg(587,'Fan Lift','special',m_fanlift,{stay:1});reg(588,'Razor Hat Split','special',m_hatsplit,{stay:1});reg(589,'Razor Hat Halves','special',m_hathalves,{stay:1});
reg(590,'Spinning Disc','special',m_discfloor,{stay:1});reg(592,'Spear Yank','special',m_spearyank,{stay:1});reg(593,'Spear Decap','special',m_speardecap,{stay:1});
reg(594,'Kunai Storm','special',m_kunaistorm,{stay:1});reg(595,'Katana X','ultra',m_katanax,{stay:1});reg(596,'Katana Lift','ultra',m_katanalift,{stay:1});reg(597,'Scissor Swords','special',m_scissor,{stay:1});
reg(598,'Sai Frenzy','special',m_saifrenzy,{stay:1});reg(599,'Sai Eyes','special',m_saieyes,{stay:1});
reg(602,'Scythe Reap','ultra',m_scythereap,{stay:1});reg(604,'Axe Hack','ultra',m_axehack,{stay:1});reg(605,'Lumberjack','ultra',m_lumberjack,{stay:1});
reg(606,'Machete Frenzy','special',m_machete,{stay:1});reg(607,'Harpoon Reel','special',m_harpoon,{stay:1});reg(608,'Trident Slam','ultra',m_trident,{stay:1});reg(609,'Blade Gut','special',m_bladegut,{stay:1});reg(610,'Blade Lift','ultra',m_bladelift,{stay:1});
/* ===== B: power and strength (611-635) ===== */
/* cut standing pieces by a polygon (world coords): returns {inn,out} */
function cutPoly(cx,poly,seam=8,only=null,edges=null){const B=BD(cx),out=[],I=[],O=[];for(const p of B){if(only&&!only(p)){out.push(p);continue}
  for(const s of[1,0]){const c=cv(p.im.width,p.im.height),g=g2(c);g.save();g.beginPath();if(!s)g.rect(-10,-10,p.im.width+20,p.im.height+20);g.moveTo(poly[0][0]-p.x,poly[0][1]-p.y);for(const[x,y]of poly.slice(1))g.lineTo(x-p.x,y-p.y);g.closePath();g.clip('evenodd');g.drawImage(p.im,0,0);g.restore();
    const q=mkPiece(c,p.x,p.y);if(!q||q.im.width*q.im.height<80)continue;if(seam){const gg=g2(q.im);gg.save();gg.globalCompositeOperation='source-atop';gg.lineJoin='round';for(const[w,col]of[[seam*2,'rgba(55,0,5,.9)'],[seam*1.1,'#8a0a15'],[seam*.4,'#c8283a']]){gg.strokeStyle=col;gg.lineWidth=w;gg.beginPath();const E=edges||poly.map((_,i)=>i);for(const i of E){const a=poly[i],b=poly[(i+1)%poly.length];gg.moveTo(a[0]-q.x,a[1]-q.y);gg.lineTo(b[0]-q.x,b[1]-q.y)}gg.stroke()}gg.restore()}
    q.ox=p.ox||0;q.oy=p.oy||0;out.push(q);(s?I:O).push(q)}}cx.st.B=out;return{inn:I,out:O}}
const tW=cx=>mx(26,AN(cx).hw*.95);
/* the arm on the winner's side (front, -1) or the far side (+1) */
function armOff(cx,side=-1,seam=8){const A=AN(cx),x=tX(cx)+side*tW(cx),y0=A.ny+12,y1=A.y(.62),far=side*600;return cutPoly(cx,[[x,y0-30],[x+far,y0-60],[x+far,y1],[x,y1]],seam,null,[0]).inn}
function legOff(cx,side=-1,seam=8){const A=AN(cx),x=tX(cx),y0=A.y(.52);return cutPoly(cx,[[x,y0],[x+side*600,y0-40],[x+side*600,GY+40],[x,GY+40]],seam,null,[0]).inn}
function rotB(cx,a,px,py,ps=BD(cx)){for(const p of ps){p.a=a;p.px=px;p.py=py}}
function scaleB(ps,sx,sy,px,py){for(const p of ps){p.sx=sx;p.sy=sy;p.px=px;p.py=py}}
function held(c,p,x,y,a=0,s=1){if(p)c.fn(g=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);g.drawImage(p.im,-p.im.width/2,-p.im.height/2);g.restore()})}
function bloodSpots(cx,n=3){for(let i=0;i<n;i++)cx.P.splats.push([tX(cx)+U(-90,90),GY+4+U(-6,10),U(6,16),BLOODC])}

function m_skullhomer(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,12,'ultra',110]],'win',56,110);
  if(t>=6&&t<18)wHeld(c,cx,'hammer',2.2-(t-6)*.36,1);if(t===12){const{top}=cutH(cx,.165,.08);S.hd=take(cx,top)[0];jet(cx,X,nY(cx)+6,17);hit(cx,X,nY(cx),90,['bash','decap'],16,1)}
  if(S.hd&&t<26){const u=(t-12)/14,p=S.hd,s=1+u*u*7,x=p.cx+(W*.5-p.cx)*u,y=p.cy+(H*.45-p.cy)*u;held(c,p,x,y,u*5,s)}if(t===26){cx._flash=1;FS('splatbig');FS('smash');for(let i=0;i<140;i++)cx.P.add(W*.5+U(-320,320),H*.45+U(-220,220),U(-2,2),U(0,2),U(3,10))}
  drawB(cx,c,t);if(t>12&&t<44&&t%7===0)jetY(cx,nY(cx),12);fallAt(cx,t,48,1);endPool(cx,d,t,14)}
function m_hammerpound(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,40,'ultra',110]],'win',60,110);const hits=[12,22,32,42];let a=-1.9;
  for(const T of hits){const e=t-T;if(e>-8&&e<=0)a=-1.9+1.95*(1+e/8);else if(e>0&&e<3)a=.05}if(t>=6&&t<46)wHeld(c,cx,'hammer',a,1.05);
  hits.forEach((T,i)=>{if(t===T){const sy=[.8,.6,.4,.18][i];scaleB(BD(cx),1+(1-sy)*.5,sy,X,GY);hit(cx,X,GY-hgt7(cx)*sy*.7,50+i*25,['bash','bone','crush'],12+i*2,i===3);bloodSpots(cx,3);if(i===3){goreBurst(cx.P,X,GY-40,10,12,14);gibOut(cx,X,GY-30,10,12,10)}}});drawB(cx,c,t);endPool(cx,d,t,14)}
function m_groundpound(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[2,12,'special']]);
  if(t===10){FS('stomp');FS('rumble');cx.shake=18}if(t>=10&&t<20){const x=WX+120+(t-10)*(X-WX-120)/10;for(let i=0;i<4;i++)cx.P.add(x+U(-20,20),GY,U(-3,3),U(-9,-3),U(2,5),[95,85,75]);smoke(cx.P,x,GY-6,2,[110,100,90],40)}
  if(t>=20&&t<34){moveB(cx,0,-(34-t)*1.6);rotB(cx,(t-20)*.12,X,AN(cx).y(.5)-(t-20)*10)}if(t===20){hit(cx,X,GY-60,60,['bone','crush'],14);FS('scream',.9)}
  if(t===34){rotB(cx,0,0,0);for(const p of BD(cx))p.a=0;const{top,bot}=cutH(cx,.5,.1,-180);fly(cx,top,-5,-4,-14);fly(cx,bot,6,-3,12);goreBurst(cx.P,X,AN(cx).y(.5)-180,8,9,6);hit(cx,X,AN(cx).y(.5)-180,140,['rip','gut','splatbig'],14,1)}
  if(t<34)drawB(cx,c,t);endPool(cx,d,t,40)}
function m_armrip2(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,50,'special',100]],'win',60,100);
  if(t===10){S.a1=take(cx,armOff(cx,-1))[0];hit(cx,X-tW(cx),nY(cx)+30,90,['rip','bone'],14,1);FS('scream',1)}if(t===18){fly(cx,armOff(cx,1),7,-9,14);hit(cx,X+tW(cx),nY(cx)+30,90,['rip','bone'],14,1)}
  if(t>10&&t<44&&t%6===0){jet(cx,X-tW(cx),nY(cx)+26,9,-PI*.8);jet(cx,X+tW(cx),nY(cx)+26,9,-PI*.2)}
  const sw=[30,40];let a=-.4;for(const T of sw){const e=t-T;if(e>-6&&e<=0)a=-.4-2.2*(1+e/6);else if(e>0&&e<4)a=-2.6+e*.55}
  if(S.a1&&t>=10&&t<50){const[hx,hy]=hand(cx);c.fn(g=>{g.save();g.translate(hx,hy);g.rotate(a+PI/2);g.drawImage(S.a1.im,-S.a1.im.width/2,-S.a1.im.height*.1);g.restore()})}
  for(const T of sw)if(t===T){hit(cx,hX(cx),AN(cx).hy,60,['bash','squelch'],12);if(T===40){decap(cx,9,-12,20)}}if(t===50&&S.a1){cx.P.add(hand(cx)[0],hand(cx)[1],4,-6,0,null,{img:S.a1.im,vr:9})}
  drawB(cx,c,t,t>10&&t<30?1:0);fallAt(cx,t,52,1);endPool(cx,d,t,12)}
function m_armskick(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,24,'special',100],[30,10,'kick',130]],'win',56,130);
  if(t===10){fly(cx,armOff(cx,-1),-7,-10,-16);hit(cx,X-tW(cx),nY(cx)+30,90,['rip','bone'],14,1);FS('scream',1)}if(t===20){fly(cx,armOff(cx,1),6,-12,16);hit(cx,X+tW(cx),nY(cx)+30,90,['rip','bone'],14,1)}
  if(t===34){holeB(cx,X,cY(cx)+20,30,36,4);fly(cx,BD(cx).slice(),13,-7,12);goreBurst(cx.P,X+20,cY(cx),8,12,8);hit(cx,X,cY(cx),160,['punch','gut','splatbig'],18,1)}
  if(t>10&&t<34&&t%6===0)jetY(cx,nY(cx)+26,9);if(t<34)drawB(cx,c,t,1);endPool(cx,d,t,12)}
function m_foldup(cx,t,c,d){const S=cx.st,X=tX(cx),wy=AN(cx).y(.52);if(t===0)moves(cx,[[0,6,'walk',60],[6,30,'special',100]],'win',56,100);
  if(t===6){const{top}=cutH(cx,.52,0,0,0);S.up=top;for(const p of top){p.px=X+10;p.py=wy}FS('scream',.9)}const k=t<8?0:clamp((t-8)/26,0,1);if(S.up)for(const p of S.up)p.a=k*k*2.2;
  if(t>8&&t<34&&t%5===0){FS(t%10?'bone':'snap',.7);splash(cx.P,X+10,wy,6,4,4)}if(t===34){fly(cx,S.up,6,-8,16);jetY(cx,wy,15);hit(cx,X,wy,140,['rip','gut'],16,1);goreBurst(cx.P,X,wy,6,8,10,false)}
  if(t>=30&&t<70)organs(c,X,wy-10,1,['spine','guts']);drawB(cx,c,t);fallAt(cx,t,64,1);endPool(cx,d,t,34)}
function m_flykick(cx,t,c,d){const S=cx.st,X=tX(cx);if(t===0)moves(cx,[[2,8,'jump',60],[10,10,'kick',170]],'win',50,170);if(t===12){decap(cx,13,-14,26);cx._flash=1}
  drawB(cx,c,t);fallAt(cx,t,44,1);endPool(cx,d,t,14)}
function m_contort(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,40,'special']]);
  if(t===4){S.aL=armOff(cx,-1,5);S.aR=armOff(cx,1,5);S.lL=legOff(cx,-1,5);S.lR=legOff(cx,1,5);const sh=A.ny+14,hip=A.y(.52);for(const p of S.aL){p.px=X-tW(cx);p.py=sh}for(const p of S.aR){p.px=X+tW(cx);p.py=sh}for(const p of[...S.lL,...S.lR]){p.px=X;p.py=hip}}
  if(S.aL){const k=t<6?0:clamp((t-6)/30,0,1),j=Math.sin(t*1.7)*.15;for(const p of S.aL)p.a=k*2.6+j;for(const p of S.aR)p.a=-k*2.4-j;for(const p of S.lL)p.a=-k*.9+j;for(const p of S.lR)p.a=k*1.1-j}
  if(t>6&&t<38&&t%4===0){FS(t%8?'snap':'bone',.8);const im=gp(['bone1','bone2','bone3','armbone'][t%4],.7);if(im)cx.P.add(X+U(-50,50),A.y(U(.25,.8)),U(-6,6),U(-10,-3),0,null,{img:im,vr:U(-20,20),gp:1});splash(cx.P,X+U(-40,40),A.y(U(.2,.8)),8,6,5)}
  if(t===10)FS('scream',1);if(t===40){fly(cx,BD(cx).slice(),p=>U(-3,3),p=>U(-3,0),p=>U(-8,8));hit(cx,X,A.y(.5),100,['crush','gut'],12,1)}if(t<40)drawB(cx,c,t,1);endPool(cx,d,t,20)}
function m_skullpunch(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,16,'punch',110]],'win',56,110);
  if(t===10){holeB(cx,hX(cx),A.top+12,16,12,2);hit(cx,hX(cx),A.top+10,70,['crush','bone','squelch'],14,1)}if(t===14){const im=gp('brain',.9);if(im)cx.P.add(hX(cx)-10,A.ny,-2,1,0,null,{img:im,vr:-6,gp:1});hit(cx,hX(cx)-10,A.ny,60,['squelch'],8)}
  if(t>10&&t<44)drip(cx,hX(cx)-8,A.ny-6,2,t);drawB(cx,c,t,t>10&&t<30?1.5:0);fallAt(cx,t,46,-1);endPool(cx,d,t,12)}
function m_tripleupper(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,8,'punch',110],[16,8,'punch',110],[26,10,'ultra',110]],'win',56,110);
  if(t===10){const im=gp('jaw',.85,true);if(im)cx.P.add(A.fx,A.ny-8,-2,-16,0,null,{img:im,vr:-18,gp:1});hit(cx,A.fx,A.ny-6,60,['punch','bone'],12)}
  if(t===20)decap(cx,1,-22,-16);if(t===30){const{top}=cutH(cx,.44,-.05);fly(cx,top,2,-20,18);jetY(cx,A.y(.44),15);goreBurst(cx.P,X,A.y(.44),7,9,16);hit(cx,X,A.y(.44),130,['punch','gut','rip'],16,1)}
  drawB(cx,c,t);fallAt(cx,t,54,1);endPool(cx,d,t,22)}
function m_heartslap(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,8,'punch',110],[28,8,'punch',110]],'win',56,110);
  if(t===10){holeB(cx,X-8,cy,18,22,6);hit(cx,X,cy,100,['rip','gut'],14,1)}const ht=gp('heart',1);
  if(t>=10&&t<44&&ht){const[hx,hy]=hand(cx);const sw=t>=26&&t<32?Math.sin((t-26)/6*PI)*1.6:0;heldPiece(c,ht,hx+10,hy-10,1,sw);drip(cx,hx+10,hy,2,t)}
  if(t===31){const{top}=headOf(cx);for(const p of top){p.px=hX(cx);p.py=A.ny;p.a=.5}splash(cx.P,A.fx,A.hy,30,10,6);FS('squelch');FS('punch');cx.shake=10}
  drawB(cx,c,t);fallAt(cx,t,44,1);endPool(cx,d,t,14)}
function m_wishleg(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),hy=A.y(.52);if(t===0)moves(cx,[[0,6,'walk',70],[6,30,'special',110]],'win',56,110);
  if(t===8){const{left,right}=cutV(cx,0,0,0);S.L=left;S.R=right;for(const p of left){p.px=X;p.py=top7(cx)}FS('scream',1)}const k=t<8?0:clamp((t-8)/22,0,1);
  if(S.L){for(const p of S.L)p.a=k*.5;if(t%4===0&&t>8&&t<30){FS('rip',.5);splash(cx.P,X,A.y(U(.4,.95)),6,5,4)}}if(t>12&&t<32){organs(c,X,A.y(.45),k,['spine','guts'])}
  if(t===30){fly(cx,S.L,-9,-12,-16);goreBurst(cx.P,X,A.y(.5),8,9,12,false);hit(cx,X,A.y(.5),150,['rip','gut','splatbig'],16,1);for(const p of S.R)p.fall=[32,1,.008]}
  drawB(cx,c,t);endPool(cx,d,t,30)}
function m_headspine(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,40,'ultra',100]],'win',56,100);
  if(t>=8&&t<18&&t%3===0){FS('rip',.6);splash(cx.P,hX(cx),A.ny,8,4,6)}if(t===18){const{top}=cutH(cx,.165,0);S.hd=take(cx,top)[0];jet(cx,X,A.ny+4,17);hit(cx,X,A.ny,100,['rip','decap','bone'],16,1)}
  if(S.hd){const k=clamp((t-18)/8,0,1),[hx,hy]=hand(cx),x=S.hd.cx+(hx-S.hd.cx)*k,y=S.hd.cy+(hy-140-S.hd.cy)*k,sw=t>30&&t<40?Math.sin((t-30)/10*PI*2)*.8:0,sp=gp('spine',1.15),sk=gp('ribcage',.6);
    c.fn(g=>{g.save();g.translate(x,y);g.rotate(sw);if(sp){g.save();g.translate(0,S.hd.im.height*.4);g.rotate(PI/2);g.drawImage(sp,0,-sp.height/2);g.restore()}g.drawImage(S.hd.im,-S.hd.im.width/2,-S.hd.im.height/2);g.restore()});if(t%2===0)drip(cx,x,y+90,1,0);if(t===34){hit(cx,X,A.y(.4),60,['bash'],10)}}
  drawB(cx,c,t);fallAt(cx,t,36,1);endPool(cx,d,t,20)}
function m_kneelkick(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),ky=A.y(.76);if(t===0)moves(cx,[[0,6,'walk',60],[6,6,'kick',110],[14,6,'kick',110],[30,10,'kick',130]],'win',56,130);
  if(t===4){const{top,bot}=cutH(cx,.76,0,0,0);S.up=top;S.sh=bot;for(const p of bot){p.px=p.cx;p.py=ky}}if(t===10||t===18){hit(cx,X,ky,40,['snap','bone'],12);FS('scream',1)}
  if(S.sh){const k=t<10?0:clamp((t-10)/12,0,1);for(const p of S.sh)p.a=k*1.2;if(t>=10&&t<24)moveB(cx,0,3,S.up)}
  if(t===34)decap(cx,12,-15,24);drawB(cx,c,t);fallAt(cx,t,52,1);endPool(cx,d,t,12)}
function m_stompflat(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'kick',100],[16,10,'jump',200],[26,8,'idle',260],[34,10,'jump',260],[44,8,'idle',300]],'win',60,300);
  if(t===8){hit(cx,X,A.y(.4),40,['punch'],8);FS('scream',.8)}if(t===8)cx.st.fall=[8,1,.02];const hx=X+hgt7(cx)*.85;
  if(t===26){hit(cx,hx,GY-10,140,['crush','splatbig','bone'],18,1);goreBurst(cx.P,hx,GY-20,8,10,12);for(const nm of['brain','eye1','eye2','jaw'])cx.P.add(hx,GY-20,U(-8,8),U(-12,-4),0,null,{img:gp(nm,.8),vr:U(-20,20),gp:1})}
  if(t===44){hit(cx,hx-120,GY-10,120,['crush','bone','gut'],16,1);const rc=gp('ribcage',.9);if(rc)cx.P.add(hx-120,GY-20,-4,-12,0,null,{img:rc,vr:-10,gp:1})}drawB(cx,c,t);if(t>26)pool(d,hx,t,26,60,3,170);endPool(cx,d,t,44,hx-120)}
function m_kneecrush(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),ky=A.y(.74);if(t===0)moves(cx,[[0,6,'walk',60],[6,8,'kick',110],[24,10,'ultra',110]],'win',56,110);
  if(t===4){const{top,bot}=cutH(cx,.74,0,0,0);S.up=top;S.sh=bot;for(const p of bot){p.px=p.cx;p.py=ky}}if(t===10){hit(cx,X,ky,70,['snap','bone','crush'],14,1);FS('scream',1);for(let i=0;i<2;i++){const im=gp('bone2',.6);if(im)cx.P.add(X+U(-20,20),ky,U(-5,5),U(-9,-4),0,null,{img:im,vr:U(-20,20),gp:1})}}
  if(S.sh){const k=t<10?0:clamp((t-10)/6,0,1);for(const p of S.sh)p.a=-k*1.3;if(t>=10&&t<18)moveB(cx,0,5,S.up)}
  if(t===28){const{top}=cutH(cx,.165,0,40);fly(cx,top,1,6,8);hit(cx,hX(cx),A.ny+40,110,['crush','bone'],16,1);jet(cx,X,A.ny+46,15)}drawB(cx,c,t);fallAt(cx,t,50,-1);endPool(cx,d,t,12)}
function m_bearhug(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),wy=A.y(.56);if(t===0)moves(cx,[[0,8,'walk',140],[8,30,'block',180]],'win',56,150);
  if(t===8){const{top}=cutH(cx,.56,0,0,0);S.up=top;FS('scream',1)}const k=t<10?0:clamp((t-10)/22,0,1);if(S.up){scaleB(S.up,1-k*.35,1+k*.08,X,wy);if(t%4===0&&t>10&&t<32)FS(t%8?'bone':'crush',.7)}
  if(t===32){fly(cx,S.up,p=>U(-8,8),p=>U(-16,-8),p=>U(-20,20));cutH(cx,.3,0,0);goreBurst(cx.P,X,wy-60,10,11,16);hit(cx,X,wy-60,180,['explode','gut','splatbig'],18,1);jetY(cx,wy,15)}
  drawB(cx,c,t,k>0&&t<32?k*2:0);fallAt(cx,t,58,1);endPool(cx,d,t,32)}
function m_twofists(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,10,'ultra',110]],'win',56,110);
  if(t===12){holeB(cx,X-tW(cx)*.5,cy,16,20,2);holeB(cx,X+tW(cx)*.5,cy,16,20,5);for(const s of[-1,1])for(let i=0;i<3;i++){const im=gp(['bone1','bone2','bone3'][i],.7);if(im)cx.P.add(X+s*tW(cx)*.5,cy,s*U(4,9),U(-10,-3),0,null,{img:im,vr:U(-20,20),gp:1})}
    const rc=gp('ribcage',.8);if(rc)cx.P.add(X,cy,8,-10,0,null,{img:rc,vr:12,gp:1});hit(cx,X,cy,160,['punch','bone','crush','gut'],18,1)}drawB(cx,c,t,t>12&&t<26?1.5:0);fallAt(cx,t,40,1);endPool(cx,d,t,14)}
reg(611,'Skull Homer','ultra',m_skullhomer,{stay:1});reg(612,'Hammer Pound','ultra',m_hammerpound,{stay:1});reg(613,'Ground Pound','special',m_groundpound,{stay:1});reg(614,'Double Arm Rip','special',m_armrip2,{stay:1});
reg(615,'Arms and Kick','special',m_armskick,{stay:1});reg(617,'Fold Up','special',m_foldup,{stay:1});reg(618,'Fly Kick Decap','special',m_flykick,{stay:1});
reg(620,'Contortion','special',m_contort,{stay:1});reg(622,'Skull Punch','special',m_skullpunch,{stay:1});
reg(623,'Triple Uppercut','special',m_tripleupper,{stay:1});reg(625,'Heart Slap','special',m_heartslap,{stay:1});reg(626,'Leg Wishbone','special',m_wishleg,{stay:1});
reg(628,'Head and Spine','ultra',m_headspine,{stay:1});reg(629,'Kneel and Kick','special',m_kneelkick,{stay:1});reg(630,'Stomp Flat','special',m_stompflat,{stay:1});
reg(631,'Knee Crush','special',m_kneecrush,{stay:1});reg(633,'Bear Hug Burst','ultra',m_bearhug,{stay:1});reg(634,'Two Fists','ultra',m_twofists,{stay:1});
/* ===== C: fire (636-650)  D: ice (651-665) ===== */
function setBody(cx,im){cx.st.B=[mkPiece(im,sx0(cx),sy0(cx))].filter(Boolean)}
const charIm=im=>lumMix(im,[40,28,22],.88,.32),iceI=im=>{const o=lumMix(im,[175,220,255],.82,.62);return mapPix(o,(i,x,y,D)=>{D[i]=mn(255,D[i]*1.08+12);D[i+1]=mn(255,D[i+1]*1.08+16);D[i+2]=mn(255,D[i+2]*1.1+24)})},glowIm=(im,k)=>lumMix(im,[255,120,30],mn(1,k*1.1),.62);
const charBody=cx=>memo7(cx,'chB',()=>charIm(cx.L)),iceBody=cx=>memo7(cx,'icB',()=>iceI(cx.L));
const ICEBL=new Map();function iceBlade(sc=1){const k=(CUR?CUR.sc:1)*sc;let im=ICEBL.get(k.toFixed(2));if(im)return im;const w=WPN('icedagger',sc);if(!w)return null;im=crop(w,fl(w.width*.36),0,w.width,w.height);ICEBL.set(k.toFixed(2),im);return im}
function fireStream(c,x0,y0,x1,y1,t,w=26,k=1){c.fn(g=>{g.save();g.globalCompositeOperation='lighter';for(let i=0;i<22;i++){const u=((i/22+t*.09)%1),x=x0+(x1-x0)*u+U(-6,6),y=y0+(y1-y0)*u+Math.sin(u*9+t)*6,r=w*(.4+u*.9)*k,gr=g.createRadialGradient(x,y,0,x,y,r);
  gr.addColorStop(0,'rgba(255,240,180,.55)');gr.addColorStop(.4,'rgba(255,140,30,.38)');gr.addColorStop(1,'rgba(160,20,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.restore()})}
function fireball(c,x,y,r=26,trailA=null){c.fn(g=>{g.save();g.globalCompositeOperation='lighter';if(trailA!=null)for(let i=1;i<6;i++){const tx=x-Math.cos(trailA)*i*r*.7,ty=y-Math.sin(trailA)*i*r*.7,rr=r*(1-i*.14),gr=g.createRadialGradient(tx,ty,0,tx,ty,rr);gr.addColorStop(0,'rgba(255,170,60,.35)');gr.addColorStop(1,'rgba(150,20,0,0)');g.fillStyle=gr;g.beginPath();g.arc(tx,ty,rr,0,7);g.fill()}
  const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,220,.95)');gr.addColorStop(.35,'rgba(255,170,40,.85)');gr.addColorStop(1,'rgba(180,30,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.restore()})}
function burn(c,cx,t,k=1,x=tX(cx),h=hgt7(cx)*.95,w=110){if(k>0)flames(c,x,GY,h*k,w,t,46,k)}
function shatter(cx,ps=BD(cx).slice(),sp=11){take(cx,ps);for(const p of ps)chunkz(cx.P,p.im,p.x,p.y,36,sp,14);FS('ice');FS('ice',.7);shards(cx,tX(cx),AN(cx).y(.5),80);cx.shake=mx(cx.shake||0,14)}
function crumbleB(cx,c,t,T,col=[70,60,54],dur=36){const B=BD(cx);if(t>=T)for(const p of B)crumble(cx,c,p.im,p.x,p.y,t-T,dur,col,'cb'+fl(p.x)+fl(p.y))}
function frostSpread(c,cx,x,y,r){const im=iceBody(cx);c.fn(g=>{g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();g.drawImage(im,sx0(cx),sy0(cx));g.restore()});if(CUR&&r>0&&fl(r)%20<3)sparkleBody(cx,[230,245,255],1)}
function iceSpike(c,x,y,a,sc=1.4){const im=iceBlade(sc);if(!im)return;c.fn(g=>{g.save();g.translate(x,y);g.rotate(a);g.drawImage(im,-im.width/2,-im.height/2);g.restore()})}
const SET=(cx,t,T,im)=>{if(t===T)setBody(cx,im)};

/* fire */
function m_firebreath(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,26,'special']]);const[hx,hy]=hand(cx);
  if(t>=6&&t<28){fireStream(c,hx+10,hy-60,X,A.y(.35),t,30);if(t%4===0)FS('fire',.6)}if(t===8)FS('scream',1);const k=clamp((t-8)/20,0,1);
  if(t<30){put(c,k>.5?charBody(cx):memo7(cx,'glw'+fl(k*8),()=>glowIm(cx.L,fl(k*8)/8*.6)),sx0(cx)+U(-1,1),sy0(cx));burn(c,cx,t,k)}
  if(t>=30){const sk=skelArt(cx,'charskel');if(sk&&t<44)put(c,sk[0],sk[1],sk[2]);if(t===30){FS('fireburst');cx._flash=1;for(let i=0;i<40;i++)ember(cx,X+U(-60,60),A.y(U(.1,.9)),1)}
    if(t===44&&sk){chunkz(cx.P,sk[0],sk[1],sk[2],36,6,8);FS('bone');FS('crush')}burn(c,cx,t,mx(0,1-(t-30)/30))}}
function m_firefist(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,12,'punch',110]],'win',50,110);
  if(t===10){holeB(cx,X,cy,20,24,3);hit(cx,X,cy,80,['punch','fireburst'],14,1)}if(t>=10){const k=clamp((t-10)/26,0,1);if(t<40){fireball(c,X,cy,18+k*30);flames(c,X,cy+30,60+k*200,40+k*80,t,30,1)}
    if(t===22)mapB(cx,charIm);if(t%3===0)ember(cx,X+U(-40,40),cy+U(-60,60),2);if(t===16)FS('scream',1)}
  if(t<40)drawB(cx,c,t,t>10?1:0);else crumbleB(cx,c,t,40,[60,50,44])}
function m_burningrain(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0){moves(cx,[[2,30,'special']]);S.f=[[-30,.2],[25,.45],[-10,.6],[30,.3],[0,.75],[-35,.5]].map(([dx,f],i)=>[X+dx,A.y(f),8+i*4])}
  for(const[fx,fy,T]of S.f){if(t>=T-8&&t<T){const u=(t-T+8)/8,x=fx+120*(1-u),y=fy-420*(1-u);fireball(c,x,y,20,Math.atan2(420,-120))}if(t===T){hit(cx,fx,fy,30,['fireburst'],8);holeB(cx,fx,fy,14,14,T,1.25);for(let i=0;i<8;i++)ember(cx,fx,fy,1)}}
  if(t===16)FS('scream',1);if(t===24)mapB(cx,charIm);if(t>=8)burn(c,cx,t,clamp((t-8)/20,0,1)*.9);
  if(t===38){cutH(cx,.35,.05);cutH(cx,.65,-.05);cutV(cx,0,.06);fly(cx,BD(cx).slice(),p=>U(-6,6),p=>U(-8,-2),p=>U(-12,12));FS('crush');FS('fireburst');for(let i=0;i<30;i++)ember(cx,X+U(-60,60),A.y(U(.1,.9)),1)}if(t<38)drawB(cx,c,t,1)}
function m_firesnake(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,28,'special']]);
  if(t>=6&&t<30){const u=(t-6)/24;for(let i=0;i<14;i++){const v=u-i*.012;if(v<0)continue;const a=v*PI*10,y=A.top+v*(GY-A.top);fireball(c,X+Math.cos(a)*70,y,14-i*.6)}if(t%3===0)FS('fire',.5)}if(t===8)FS('scream',1);
  if(t===32){SEAMP=SEAM_CHAR;for(const f of[.2,.4,.6,.8])cutH(cx,f,(f*10%2?.05:-.05),0,10);SEAMP=null;FS('fireburst');cx._flash=1;S.r=BD(cx).slice().sort((a,b)=>a.cy-b.cy)}
  if(S.r)S.r.forEach((p,i)=>{if(i<S.r.length-1&&t===36+i*4){fly(cx,[p],i%2?6:-6,-4,i%2?10:-10);FS('gut',.5)}});drawB(cx,c,t);fallAt(cx,t,58,1);if(t>32&&t%3===0)ember(cx,X,A.y(U(.2,.9)),2)}
function m_volcano(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,20,'special']]);
  if(t>=4&&t<20){c.fn(g=>{g.save();g.globalCompositeOperation='lighter';const k=(t-4)/16;const gr=g.createRadialGradient(X,GY,0,X,GY,160*k);gr.addColorStop(0,'rgba(255,200,80,.9)');gr.addColorStop(1,'rgba(255,60,0,0)');g.fillStyle=gr;g.fillRect(X-200,GY-60,400,90);g.restore()});if(t%4===0)FS('rumble',.6);cx.shake=4}
  if(t===20){FS('fireburst');FS('blast');mapB(cx,charIm);cutH(cx,.4,.05);cutV(cx,0,.05);fly(cx,BD(cx).slice(),p=>U(-6,6),p=>U(-24,-14),p=>U(-20,20));cx._flash=1;cx.shake=18;goreBurst(cx.P,X,GY-80,8,8,26)}
  if(t>=20&&t<60){flames(c,X,GY,380*mx(0,1-(t-20)/40),120,t,60,1);for(let i=0;i<3;i++)cx.P.add(X+U(-40,40),GY-10,U(-5,5),U(-18,-8),U(2,4),[255,U(120,200),40],{life:RI(20,40),kind:'spark'})}if(t<20)drawB(cx,c,t,t>8?1:0)}
function m_headblaze(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,24,'special']]);
  if(t===4){const{top}=headOf(cx);S.hd=top;for(const p of top){p.px=p.cx;p.py=p.y+p.im.height}}const k=clamp((t-6)/18,0,1);if(S.hd&&t<24){for(const p of S.hd){p.sx=p.sy=1+k*.6;p.im=p.im}flames(c,hX(cx),A.ny,80+k*80,40+k*40,t,20,k)}
  if(t===8)FS('scream',1);if(t===24){take(cx,S.hd);fireball(c,hX(cx),A.hy,90);hit(cx,hX(cx),A.hy,120,['explode','fireburst'],18,1);goreBurst(cx.P,hX(cx),A.hy,6,10,14);for(let i=0;i<30;i++)ember(cx,hX(cx),A.hy,1);jet(cx,X,A.ny+4,15)}
  if(t>24&&t<30)fireball(c,hX(cx),A.hy,90-(t-24)*12);drawB(cx,c,t);fallAt(cx,t,50,1);if(t>24)flames(c,X,A.ny+10,50,30,t,14,mx(0,1-(t-24)/30))}
function m_torchup(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,10,'special']]);const[hx,hy]=hand(cx);
  if(t>=4&&t<12)fireball(c,hx+(X-hx)*(t-4)/8,hy+(GY-30-hy)*(t-4)/8,18,0);if(t===12)FS('fireburst');const line=GY-clamp((t-12)/28,0,1)*(GY-A.top+20);
  if(t>=12&&t<44){put(c,cx.L,sx0(cx),sy0(cx));const ch=charBody(cx);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,line,8000,3000);g.clip();g.drawImage(ch,sx0(cx),sy0(cx));g.restore()});flames(c,X,GY,GY-line+40,110,t,50,1);if(t===16)FS('scream',1)}else if(t<12)put(c,cx.L,sx0(cx),sy0(cx));
  if(t>=44){const sk=skelArt(cx,'charskel');if(sk){if(t<60)put(c,sk[0],sk[1],sk[2]);else crumble(cx,c,sk[0],sk[1],sk[2],t-60,30,[50,40,34],'tsk')}flames(c,X,GY,hgt7(cx)*mx(0,1-(t-44)/30),110,t,40,1)}}
function m_gutball(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),by=A.y(.5);if(t===0)moves(cx,[[2,10,'special']]);const[hx,hy]=hand(cx);
  if(t>=4&&t<12)fireball(c,hx+(X-hx)*(t-4)/8,hy+(by-hy)*(t-4)/8,22,0);if(t===12){holeB(cx,X,by,22,24,4,1.25);hit(cx,X,by,60,['fireburst','squelch'],12);FS('scream',1)}
  if(t>=12&&t<26){fireball(c,X,by,20+(t-12)*2);if(t%3===0)FS('burn',.6)}if(t===26){holeB(cx,X,by,50,60,6,1.3);for(const nm of['guts','liver','meat1','meat2','lungs','meat3']){const im=gp(nm,1);if(im)cx.P.add(X,by,U(-10,10),U(-14,-4),0,null,{img:im?charIm(im):im,vr:U(-20,20),gp:1})}hit(cx,X,by,140,['explode','fireburst','gut'],18,1)}
  if(t>26)flames(c,X,by+40,120,70,t,26,mx(0,1-(t-26)/30));drawB(cx,c,t,t>12&&t<26?1:0);fallAt(cx,t,46,1);endPool(cx,d,t,28)}
function m_firecross(cx,t,c,d){const S=cx.st,X=tX(cx),cy=AN(cx).y(.42);if(t===0)moves(cx,[[2,8,'special'],[12,8,'special']]);
  for(const[T,a]of[[6,PI/4],[14,-PI/4]]){if(t>=T&&t<T+4){const u=(t-T)/4;fireStream(c,X-Math.cos(a)*180,cy-Math.sin(a)*180,X-Math.cos(a)*180+Math.cos(a)*360*u,cy-Math.sin(a)*180+Math.sin(a)*360*u,t,22)}if(t===T+3){SEAMP=SEAM_CHAR;cutA(cx,X,cy,a,10);SEAMP=null;FS('fireburst');FS('swipe')}}
  if(t===24){for(const p of BD(cx).slice()){const a=Math.atan2(p.cy-cy,p.cx-X);if(p.cy>cy+40&&Math.abs(p.cx-X)<60)continue;fly(cx,[p],Math.cos(a)*7,Math.sin(a)*7-6,U(-12,12))}mapB(cx,charIm);cx._flash=1;FS('gut');for(let i=0;i<30;i++)ember(cx,X+U(-60,60),cy+U(-80,80),1)}
  if(t>20&&t<60)flames(c,X,GY,160,60,t,24,mx(0,1-(t-20)/40));drawB(cx,c,t);fallAt(cx,t,50,1)}
function m_napalmkiss(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.45);if(t===0)moves(cx,[[2,14,'win']]);const k=clamp((t-10)/22,0,1);
  if(t>=4&&t<10){const[hx,hy]=hand(cx),u=(t-4)/6;fireball(c,hx+(X-hx)*u,hy-80+(my-hy+80)*u,10)}if(t===10){FS('fireburst');FS('scream',1)}
  if(t<32){const im=memo7(cx,'gl3'+fl(k*8),()=>glowIm(cx.L,fl(k*8)/8*.7));c.fn(g=>{g.save();g.translate(X,GY);g.scale(1+k*.45,1+k*.12);g.drawImage(im,sx0(cx)-X+U(-k*3,k*3),sy0(cx)-GY);g.restore()});if(k>0)flames(c,X,GY,hgt7(cx)*k,120,t,40,k);if(t%4===0&&k>0)FS('burn',.6)}
  if(t===32){setBody(cx,charIm(cx.L));cutH(cx,.3,.05);cutH(cx,.6,-.05);cutV(cx,0,.05);fly(cx,BD(cx).slice(),p=>U(-12,12),p=>U(-16,-4),p=>U(-20,20));fireball(c,X,my,160);hit(cx,X,my,160,['explode','fireburst','gut'],20,1);goreBurst(cx.P,X,my,10,12,16)}
  if(t>32&&t<40)fireball(c,X,my,160-(t-32)*18)}

/* ice */
function m_icespike(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,12,'special']]);const L=(iceBlade(2.2)||{width:300}).width;
  if(t>=6&&t<16){const u=(t-6)/10,ty=GY+60-u*(GY+60-A.top+60);iceSpike(c,X,ty+L/2,-PI/2,2.2);if(t===6)FS('frost')}if(t===12){holeB(cx,X,A.y(.5),10,10,2);hit(cx,X,A.hy,80,['ice','squelch','bone'],16,1);FS('scream',1)}
  if(t>=16)iceSpike(c,X,A.top-60+L/2,-PI/2,2.2);if(t===24){mapB(cx,iceI);FS('frost')}if(t<16||t<40)drawB(cx,c,t);if(t>12&&t<24){c.fn(()=>{});frostSpread(c,cx,X,A.y(.5),(t-12)*30)}
  if(t===40)shatter(cx);if(t>12&&t<40)drip(cx,X,A.y(.6),3,t)}
function m_freezekick(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,10,'special'],[30,10,'kick',130]],'win',56,130);
  if(t<26){if(t===4)FS('frost');frostCreep(cx,c,t-4,18,iceBody(cx))}if(t===26)setBody(cx,iceBody(cx));if(t>=26&&t<34)drawB(cx,c,t);if(t===34){shatter(cx,BD(cx).slice(),13);hit(cx,X,A.y(.5),40,['ice','punch'],16,1)}}
function m_iceslicer(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,8,'special'],[20,16,'special']]);if(t<16){if(t===2)FS('frost');frostCreep(cx,c,t-2,14,iceBody(cx))}SET(cx,t,16,iceBody(cx));
  if(t>=20&&t<34){const ln=[[X-150,A.y(.3),X+150,A.y(.3)],[X-150,A.y(.55),X+150,A.y(.58)],[X-30,A.top-30,X+20,GY],[X-150,A.y(.8),X+150,A.y(.78)]][fl((t-20)/3.5)]||null;if(ln&&t%3===0){slashFx(c,...ln,0);FS('swipe',.7)}}
  if(t===34){SEAMP=SEAM_ICE;cutH(cx,.3,0,0,7);cutH(cx,.56,.02,0,7);cutV(cx,-5,.03,7);cutH(cx,.79,-.01,0,7);SEAMP=null;S.c=BD(cx).slice()}if(S.c&&t>=36&&t<52)for(const p of S.c){p.ox=(p.cx-X)*.02*(t-36);p.oy=(t-36)*(t-36)*.06*(p.cy<A.y(.75)?1:0)}
  if(t===52){shatter(cx,S.c.filter(p=>p.cy<A.y(.78)));FS('ice')}if(t>=16)drawB(cx,c,t)}
function m_headshatter(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,10,'special'],[18,16,'special',90]],'win',56,90);
  if(t===4){FS('frost');const{top}=headOf(cx);S.hd=top}const k=clamp((t-4)/12,0,1);if(S.hd&&t===16){for(const p of S.hd)p.im=iceI(p.im)}if(S.hd&&t>=4&&t<16)frostSpread(c,cx,hX(cx),A.hy,k*60);
  if(t===22&&S.hd){take(cx,S.hd);jet(cx,X,A.ny+4,15);hit(cx,X,A.ny,70,['snap','ice'],12);S.h2=S.hd[0];FS('scream',.6)}
  if(S.h2&&t>=22){const[hx,hy]=hand(cx);if(t<34)held(c,S.h2,hx+20,hy-30,Math.sin(t*.3)*.2);else if(t<40){const u=(t-34)/6;held(c,S.h2,hx+20+(X-hx)*u*.3,hy-30+(GY-hy+20)*u*u,u*3)}if(t===40){chunkz(cx.P,S.h2.im,X-40,GY-50,22,9,12);shards(cx,X-20,GY-20,60);FS('ice');FS('ice',.7);cx.shake=12}}
  if(t<16)drawB(cx,c,t);else drawB(cx,c,t);fallAt(cx,t,54,1)}
function m_iceupper(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,8,'special'],[24,10,'punch',120]],'win',56,120);if(t<18){if(t===2)FS('frost');frostCreep(cx,c,t-2,16,iceBody(cx))}SET(cx,t,18,iceBody(cx));
  if(t===28){const{top}=cutH(cx,.5,.05,0,0);shatter(cx,top,14);hit(cx,X,A.y(.4),20,['punch','ice'],16,1)}if(t>=18)drawB(cx,c,t);fallAt(cx,t,62,1,.01);if(t===62+20)shatter(cx)}
function m_iceburst(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0){moves(cx,[[2,22,'special']]);S.sp=[[-20,.25,-2.4],[15,.35,-.7],[-5,.5,-1.9],[25,.6,-.3],[-30,.7,-2.8],[5,.15,-1.4],[10,.8,.2]]}
  const k=clamp((t-4)/16,0,1);if(t<20){const im=t>12?iceBody(cx):cx.L;c.fn(g=>{g.save();g.translate(X,A.y(.5));g.scale(1+k*.12*Math.abs(Math.sin(t)),1+k*.06);g.drawImage(im,sx0(cx)-X,sy0(cx)-A.y(.5));g.restore()});if(t===6)FS('frost');if(t===8)FS('scream',1)}
  if(t===20){setBody(cx,iceBody(cx));for(const[dx,f]of S.sp)holeB(cx,X+dx,A.y(f),8,8,dx,1.1);hit(cx,X,A.y(.5),60,['ice','squelch'],14,1)}
  if(t>=20&&t<44){drawB(cx,c,t);const u=clamp((t-20)/4,0,1);for(const[dx,f,a]of S.sp)iceSpike(c,X+dx+Math.cos(a)*34*u,A.y(f)+Math.sin(a)*34*u,a,.45+u*.25)}if(t===44)shatter(cx);if(t>20&&t<44)drip(cx,X,A.y(.6),3,t)}
function m_cryostomp(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),ky=A.y(.55);if(t===0)moves(cx,[[2,10,'special'],[20,10,'kick',120]],'win',56,120);
  if(t===4){const{top,bot}=cutH(cx,.55,0,0,0);S.up=top;S.lo=bot;FS('frost')}if(S.lo&&t===14)for(const p of S.lo)p.im=iceI(p.im);if(t>=4&&t<14)frostSpread(c,cx,X,GY,(t-4)*14);
  if(t===24){shatter(cx,S.lo.slice(),12);FS('scream',1);hit(cx,X,ky+40,30,['ice'],12)}if(S.up&&t>24&&t<36)moveB(cx,0,(t-24)*2.4,S.up);if(t===36){mapB(cx,iceI);cx.shake=10;FS('fall')}
  if(t===44){shatter(cx)}drawB(cx,c,t)}
function m_frosthammer(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,8,'special'],[20,6,'walk',60],[26,12,'ultra',110]],'win',56,110);if(t<18){if(t===2)FS('frost');frostCreep(cx,c,t-2,16,iceBody(cx))}SET(cx,t,18,iceBody(cx));
  if(t>=26&&t<38)wHeld(c,cx,'hammer',-1.9+(t-26)*.19);if(t===34){shatter(cx,BD(cx).slice(),15);hit(cx,X,A.y(.4),30,['bash','ice'],18,1)}if(t>=18)drawB(cx,c,t)}
function m_glacier(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,20,'special']]);const L=(iceBlade(1.1)||{width:200}).width,k=t<8?0:clamp((t-8)/8,0,1),gap=150-k*105;
  if(t>=4&&t<40){for(const s of[-1,1])for(const f of[.12,.32,.52,.72,.92])iceSpike(c,X+s*(gap+L*.45),A.y(f),s<0?0:PI,1.1)}if(t===4)FS('frost');
  if(t>=14&&t<22){scaleB(BD(cx),1-(t-14)/8*.55,1,X,GY);if(t%2===0)FS('crush',.6)}if(t===22){mapB(cx,iceI);hit(cx,X,A.y(.5),120,['crush','bone','gut'],16,1)}if(t===30){shatter(cx);goreBurst(cx.P,X,A.y(.5),6,9,12,false)}drawB(cx,c,t)}
function m_icespine(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,8,'special'],[20,20,'ultra',100]],'win',56,100);if(t<16){if(t===2)FS('frost');frostCreep(cx,c,t-2,14,iceBody(cx))}SET(cx,t,16,iceBody(cx));
  const sp=gp('spine',1.3);if(t>=24&&sp){const u=clamp((t-24)/12,0,1),[hx,hy]=hand(cx),x=X+(hx-X)*u,y=A.y(.4)+(hy-60-A.y(.4))*u;heldPiece(c,iceI(sp),x,y,1,PI/2+u*.6);if(t===24){FS('rip');FS('ice');FS('snap')}}
  if(t===24){cutV(cx,0,.05,0);cutH(cx,.4,.05,0,0);cutH(cx,.7,-.04,0,0)}if(t>=24&&t<40)for(const p of BD(cx))p.ox=(p.cx-X)*.012*(t-24);if(t===40)shatter(cx);if(t>=16)drawB(cx,c,t)}
function m_snowflake(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0){moves(cx,[[2,26,'special']]);S.h=hand(cx)}const[hx,hy]=S.h,dirs=[[.2,.05],[.45,-.04],[.68,.03],[.88,-.02]];
  dirs.forEach(([f,tl],i)=>{const T=6+i*5;wfly(c,'chakram',hx,hy,X+520,A.y(f),t,T,T+8,{spin:3,sc:.7});if(t===T+5){SEAMP=SEAM_ICE;cutH(cx,f,tl,0,7);SEAMP=null;hit(cx,X,A.y(f),40,['chop','frost'],8);shards(cx,X,A.y(f),20)}});
  if(t===8)FS('scream',1);if(t===30){mapB(cx,iceI);FS('frost')}if(t===40){const B=BD(cx).slice().sort((a,b)=>a.cy-b.cy);fly(cx,B.slice(0,-1),p=>U(-6,6),p=>U(-6,-2),p=>U(-12,12));FS('ice');shards(cx,X,A.y(.5),60)}drawB(cx,c,t);fallAt(cx,t,56,1)}
function m_freezedrykick(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,8,'special'],[20,8,'special'],[34,10,'kick',130]],'win',56,130);if(t<16){if(t===2)FS('frost');frostCreep(cx,c,t-2,14,iceBody(cx))}SET(cx,t,16,iceBody(cx));
  if(t>=20&&t<30){const k=(t-20)/10;fireball(c,X,A.y(.45),40+k*120);if(t===20)FS('fireburst')}if(t===30){mapB(cx,im=>lumMix(im,[120,110,100],.9,.5));FS('sizzle')}
  if(t>=16&&t<38)drawB(cx,c,t);if(t===38){FS('punch');cx.shake=12;cx._flash=1}if(t>=38)for(const p of BD(cx))crumble(cx,c,p.im,p.x,p.y,t-38,26,[150,140,130],'fd'+fl(p.x))}
function m_deepfreeze(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,10,'special'],[24,10,'kick',120]],'win',56,120);if(t<20){if(t===2)FS('frost');frostCreep(cx,c,t-2,18,iceBody(cx))}SET(cx,t,20,iceBody(cx));
  if(t===28){SEAMP=SEAM_ICE;const{top}=cutH(cx,.165,.05,0,8);SEAMP=null;const p=take(cx,top)[0];if(p){cx.P.add(p.cx,p.cy,9,-12,0,null,{img:p.im,vr:20});}FS('ice');FS('snap');shards(cx,X,A.ny,30);jet(cx,X,A.ny+4,12)}
  if(t>=20)drawB(cx,c,t);fallAt(cx,t,40,1,.012);if(t===58)shatter(cx)}
reg(636,'Fire Breath Bones','special',m_firebreath,{stay:1});reg(637,'Fire Fist','special',m_firefist,{stay:1});
reg(640,'Burning Rain','special',m_burningrain,{stay:1});reg(643,'Fire Snake','special',m_firesnake,{stay:1});
reg(644,'Volcano Under','ultra',m_volcano,{stay:1});reg(645,'Head Blaze','special',m_headblaze,{stay:1});reg(646,'Torch Up','special',m_torchup,{stay:1});reg(647,'Fireball Gut','special',m_gutball,{stay:1});
reg(648,'Fire Cross','special',m_firecross,{stay:1});reg(650,'Napalm Kiss','special',m_napalmkiss,{stay:1});
reg(651,'Ice Spike Skull','special',m_icespike,{stay:1});reg(652,'Freeze Kick','special',m_freezekick,{stay:1});reg(653,'Ice Slicer','special',m_iceslicer,{stay:1});reg(654,'Frozen Head Pop','special',m_headshatter,{stay:1});
reg(656,'Ice Uppercut','special',m_iceupper,{stay:1});reg(657,'Ice Burst Inside','special',m_iceburst,{stay:1});reg(658,'Cryo Stomp','special',m_cryostomp,{stay:1});
reg(659,'Frost Hammer','ultra',m_frosthammer,{stay:1});reg(660,'Glacier Crush','special',m_glacier,{stay:1});reg(661,'Ice Spine','ultra',m_icespine,{stay:1});reg(662,'Snowflake Cuts','special',m_snowflake,{stay:1});
reg(664,'Freeze-Dry Kick','special',m_freezedrykick,{stay:1});reg(665,'Deep Freeze','special',m_deepfreeze,{stay:1});
/* ===== E: lightning (666-680)  F: acid and blood (681-695) ===== */
const ACIDC=[110,210,40],SEAM_ACID=['rgba(30,60,0,.95)','#4a8a10','#a8ff40','#e0ffa0'];
function eball(c,x,y,r=26,trailA=null){c.fn(g=>{g.save();g.globalCompositeOperation='lighter';if(trailA!=null)for(let i=1;i<6;i++){const tx=x-Math.cos(trailA)*i*r*.7,ty=y-Math.sin(trailA)*i*r*.7,rr=r*(1-i*.14),gr=g.createRadialGradient(tx,ty,0,tx,ty,rr);gr.addColorStop(0,'rgba(140,200,255,.35)');gr.addColorStop(1,'rgba(20,40,160,0)');g.fillStyle=gr;g.beginPath();g.arc(tx,ty,rr,0,7);g.fill()}
  const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.35,'rgba(140,200,255,.85)');gr.addColorStop(1,'rgba(30,60,200,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.restore()})}
function aball(c,x,y,r=18){c.fn(g=>{g.save();const gr=g.createRadialGradient(x-r*.3,y-r*.3,0,x,y,r);gr.addColorStop(0,'#e8ffb0');gr.addColorStop(.4,'#7ad020');gr.addColorStop(1,'rgba(40,90,0,.2)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.restore()})}
function borb(c,cx,x,y,r,t){c.fn(g=>{g.save();g.beginPath();for(let i=0;i<=24;i++){const a=i/24*PI*2,rr=r*(1+.08*Math.sin(a*5+t*.7)+.05*Math.sin(a*3-t));g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.closePath();const gr=g.createRadialGradient(x-r*.35,y-r*.35,1,x,y,r*1.1);gr.addColorStop(0,'#ff7070');gr.addColorStop(.25,'#c0101e');gr.addColorStop(1,'#4a0006');g.fillStyle=gr;g.fill();g.fillStyle='rgba(255,220,220,.55)';g.beginPath();g.ellipse(x-r*.4,y-r*.45,r*.18,r*.1,-.6,0,7);g.fill();g.restore()});if(t%2===0)cx.P.add(x+U(-r*.6,r*.6),y+r*.8,U(-.3,.3),U(0,1),U(2,4),BLOODC)}
function xray(c,cx,t,on=t%4<2){const sk=skelArt(cx);if(!sk||!on)return;c.fn(g=>{g.save();g.globalAlpha=.85;g.drawImage(sk[0],sk[1],sk[2]);g.globalCompositeOperation='lighter';g.globalAlpha=.35;g.drawImage(sk[0],sk[1],sk[2]);g.restore()})}
function zapBody(d,cx,t,n=3){const A=AN(cx),X=tX(cx);for(let i=0;i<n;i++){const y0=A.y(U(0,.9));lightning(d,X+U(-60,60),y0,X+U(-60,60),y0+U(40,140),[190,220,255],3,t*7+i,1)}}
const LM=(cx,key,col,k,lw)=>{const q=fl(clamp(k,0,1)*8);return memo7(cx,key+q,()=>lumMix(cx.L,col,q/8,lw))};
const elecIm=im=>lumMix(im,[150,200,255],.55,.7),acidIm=im=>lumMix(im,[110,190,40],.6,.6),muscleIm=im=>lumMix(im,[150,20,24],.8,.72),rotIm=im=>lumMix(im,[70,80,40],.75,.45);
function acidDrip(cx,x,y,t,every=2){if(t%every===0)cx.P.add(x+U(-6,6),y,U(-.4,.4),U(0,1),U(1.8,3.4),ACIDC)}
function acidPool(d,x,t,t0,w=80){if(t>t0)pool(d,x,t,t0,w,3,180)}

/* lightning */
function m_thunderupper(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,8,'special',100],[14,10,'punch',110]],'win',56,110);const[hx,hy]=hand(cx);
  if(t>=6&&t<18){eball(c,hx,hy,22+Math.sin(t)*4);if(t%2===0)lightning(d,hx,hy,hx+U(-30,30),hy-U(40,90),[190,220,255],2,t,1)}if(t===8)FS('electro');
  if(t===18){const{top}=headOf(cx);take(cx,top);eball(c,hX(cx),A.hy,90);for(const nm of['skull','brain','eye1','eye2','jaw']){const im=gp(nm,.85);if(im)cx.P.add(hX(cx),A.hy,U(-9,9),U(-18,-6),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,hX(cx),A.hy,120,['explode','zap'],18,1);jet(cx,X,A.ny+4,16)}
  if(t>18&&t<30){lightning(d,X,A.ny,X+U(-80,80),A.ny-U(60,140),[190,220,255],3,t,2)}drawB(cx,c,t);fallAt(cx,t,46,1);endPool(cx,d,t,20)}
function m_shocktherapy(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',80],[6,30,'special',130]],'win',56,130);const[hx,hy]=hand(cx);
  if(t===8){FS('electro');FS('scream',1);const{top}=headOf(cx);S.hd=top;for(const p of top){p.px=p.cx;p.py=p.y+p.im.height}}const k=clamp((t-8)/24,0,1);
  if(t>=8&&t<32){lightning(d,hx,hy,hX(cx),A.hy,[190,220,255],4,t,2);if(S.hd)for(const p of S.hd){p.sx=p.sy=1+k*.45}if(t%3===0)FS('zap',.6)}drawB(cx,c,t,t>8&&t<32?2:0);if(t>=8&&t<32)xray(c,cx,t);
  if(t===32){take(cx,S.hd);eball(c,hX(cx),A.hy,100);for(const nm of['skull','brain','eye1','eye2','jaw','meat1']){const im=gp(nm,.9);if(im)cx.P.add(hX(cx),A.hy,U(-10,10),U(-18,-6),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,hX(cx),A.hy,150,['explode','zap','splatbig'],20,1);jet(cx,X,A.ny+4,17)}
  fallAt(cx,t,52,1);endPool(cx,d,t,34)}
function m_lightsplit(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,16,'special']]);if(t>=10&&t<16){lightning(d,X+U(-10,10),0,hX(cx),A.top,[220,235,255],8,t,3);lightning(d,hX(cx),A.top,X,GY,[220,235,255],6,t+3,2);cx._flash=1}
  if(t===12){FS('thunder');SEAMP=SEAM_CHAR;const{left,right}=cutV(cx,hX(cx)-X,.02,10);SEAMP=null;for(const p of BD(cx))p.im=charIm(p.im);for(const p of left)p.fall=[16,-1,.008];for(const p of right)p.fall=[16,1,.008];hit(cx,X,A.y(.4),80,['zap','rip'],16,1)}
  if(t>12&&t<50){organs(c,X,A.y(.4),1,['spine']);if(t%3===0)smoke(cx.P,X+U(-40,40),A.y(U(.2,.8)),1)}drawB(cx,c,t);endPool(cx,d,t,16)}
function m_eflight(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,36,'special']]);const[hx,hy]=hand(cx);
  if(t>=6&&t<36){lightning(d,hx,hy,X,A.y(.45)-(t>10?(t-10)*8:0),[190,220,255],4,t,2);zapBody(d,cx,t,2);if(t>10)moveB(cx,0,-8);if(t%3===0)FS('zap',.6);if(t===8)FS('scream',1)}drawB(cx,c,t,t>6&&t<36?2:0);if(t>=6&&t<36)xray(c,cx,t);
  if(t===36){const B=BD(cx).slice(),y=B.length?B[0].cy:200;cutH(cx,.3,0,-208);cutH(cx,.6,0,-208);cutV(cx,0,.05);fly(cx,BD(cx).slice(),p=>U(-10,10),p=>U(-8,4),p=>U(-20,20));eball(c,X,y,140);goreBurst(cx.P,X,y,10,12,8);hit(cx,X,y,180,['explode','thunder','splatbig'],20,1)}if(t>36)endPool(cx,d,t,50)}
function m_thunderclap(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,14,'special']]);if(t===10){FS('thunder');FS('boom');cx._flash=1;cx.shake=20}
  if(t>=10&&t<22){const r=(t-10)*40;smoke(cx.P,WX+120+r,A.y(U(.3,.95)),2,[150,145,140],30);for(let i=0;i<6;i++)cx.P.add(WX+120+r*U(.8,1),A.y(U(.2,.9)),8,U(-2,2),U(2,4),[180,170,160])}
  if(t===16){cutH(cx,.165,0);cutH(cx,.4,.06);cutH(cx,.6,-.05);cutV(cx,0,.06);armOff(cx,-1);fly(cx,BD(cx).slice(),p=>U(8,18),p=>U(-12,-2),p=>U(-25,25));goreBurst(cx.P,X,A.y(.4),10,14,12);hit(cx,X,A.y(.4),180,['explode','gut','splatbig'],18,1)}if(t<16)drawB(cx,c,t);endPool(cx,d,t,30,X+120)}
function m_lspear(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0){moves(cx,[[2,10,'special']]);S.h=hand(cx)}const[hx,hy]=S.h,[ax,ay]=aim('javelin',X-10,cy,0,1,26);
  wfly(c,'javelin',hx,hy,ax,ay,t,4,9,{keep:0});if(t===9){holeB(cx,X,cy,10,10,2);hit(cx,X,cy,60,['chop','zap'],12);FS('scream',1)}if(t>=9&&t<36){wpn(c,'javelin',ax,ay,0);lightning(d,ax-wLen('javelin')*.4,ay,X,cy,[190,220,255],3,t,2);zapBody(d,cx,t,2);if(t%3===0)FS('zap',.6)}
  if(t===20)mapB(cx,charIm);drawB(cx,c,t,t>9&&t<36?2:0);if(t>9&&t<36)xray(c,cx,t);if(t===36){cutH(cx,.3,.05);cutH(cx,.6,-.04);cutV(cx,0,.05);fly(cx,BD(cx).slice(),p=>U(-10,10),p=>U(-14,-4),p=>U(-20,20));eball(c,X,cy,120);hit(cx,X,cy,160,['explode','thunder'],18,1);goreBurst(cx.P,X,cy,8,10,12)}}
function m_boltcuts(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,40,'special']]);const bolts=[[8,'armL'],[16,'armR'],[24,'head'],[32,'top']];
  for(const[T,what]of bolts){if(t>=T-2&&t<T+2){const x=what==='armL'?X-tW(cx):what==='armR'?X+tW(cx):X;lightning(d,x+U(-20,20),0,x,A.y(what==='top'?.45:.2),[220,235,255],7,t,2);cx._flash=t===T?1:cx._flash}
    if(t===T){FS('thunder');SEAMP=SEAM_CHAR;if(what==='armL')fly(cx,armOff(cx,-1,9),-8,-10,-16);if(what==='armR')fly(cx,armOff(cx,1,9),8,-10,16);if(what==='head'){const{top}=cutH(cx,.165,0,0,9);fly(cx,top,2,-18,14);jet(cx,X,A.ny+4,14)}if(what==='top'){const{top}=cutH(cx,.45,.05,0,9);fly(cx,top,-4,-12,-14);jet(cx,X,A.y(.45),15)}SEAMP=null;hit(cx,X,A.y(.3),70,['zap','rip'],14);if(T===8)FS('scream',1)}}
  drawB(cx,c,t);fallAt(cx,t,56,1);endPool(cx,d,t,10)}
function m_ballburst(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.42);if(t===0)moves(cx,[[2,12,'special']]);const[hx,hy]=hand(cx);
  if(t>=4&&t<12){const u=(t-4)/8;eball(c,hx+(A.fx-hx)*u,hy+(A.ny-10-hy)*u,22,0)}if(t===12){FS('electro');FS('scream',1)}const k=clamp((t-12)/20,0,1);
  if(t>=12&&t<32){c.fn(g=>{g.save();g.translate(X,GY);g.scale(1+k*.35*(1+.2*Math.sin(t*2)),1+k*.1);g.drawImage(memo7(cx,'elB',()=>elecIm(cx.L)),sx0(cx)-X,sy0(cx)-GY);g.restore()});eball(c,X,my,30+k*50);zapBody(d,cx,t,2);if(t%3===0)FS('zap',.6)}else if(t<12)drawB(cx,c,t);
  if(t===32){cutH(cx,.165,0);cutH(cx,.4,.05);cutH(cx,.65,-.05);cutV(cx,0,.05);fly(cx,BD(cx).slice(),p=>U(-14,14),p=>U(-16,-2),p=>U(-25,25));eball(c,X,my,170);goreBurst(cx.P,X,my,10,13,14);hit(cx,X,my,200,['explode','zap','splatbig'],20,1)}if(t>32&&t<40)eball(c,X,my,170-(t-32)*20);endPool(cx,d,t,34)}
function m_stormlift(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,40,'special']]);if(t>=6&&t<22){moveB(cx,0,-5);if(t%4===0)FS('rumble',.5)}if(t===8)FS('scream',1);
  for(const T of[20,26,32]){if(t>=T&&t<T+3){lightning(d,X+U(-30,30),0,X,A.y(.3)-80,[220,235,255],7,t,3);cx._flash=t===T?1:cx._flash}if(t===T){FS('thunder');mapB(cx,charIm);hit(cx,X,A.y(.3)-80,40,['zap'],12)}}
  if(t===34){SEAMP=SEAM_CHAR;const{top,bot}=cutH(cx,.5,.08,-80,9);SEAMP=null;fly(cx,top,-5,-2,-14);fly(cx,bot,5,0,14);goreBurst(cx.P,X,A.y(.5)-80,7,8,6);hit(cx,X,A.y(.5)-80,120,['gut','rip'],14,1)}drawB(cx,c,t,t>6&&t<34?1:0);endPool(cx,d,t,40)}
function m_teslaarms(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,40,'special']]);const[hx,hy]=hand(cx);
  if(t>=6&&t<34){lightning(d,hx,hy,X-tW(cx),A.y(.35),[190,220,255],3,t,1);lightning(d,hx,hy-20,X+tW(cx),A.y(.35),[190,220,255],3,t+5,1);if(t%3===0)FS('zap',.6)}if(t===8)FS('scream',1);
  if(t===18){fly(cx,armOff(cx,-1),-9,-12,-18);eball(c,X-tW(cx),A.y(.3),60);hit(cx,X-tW(cx),A.y(.3),90,['explode','zap'],14,1)}if(t===26){fly(cx,armOff(cx,1),9,-12,18);eball(c,X+tW(cx),A.y(.3),60);hit(cx,X+tW(cx),A.y(.3),90,['explode','zap'],14,1)}
  if(t===34){const{top}=headOf(cx);take(cx,top);for(const nm of['skull','brain','eye1','eye2'])cx.P.add(hX(cx),A.hy,U(-9,9),U(-16,-6),0,null,{img:gp(nm,.85),vr:U(-20,20),gp:1});eball(c,hX(cx),A.hy,90);hit(cx,hX(cx),A.hy,120,['explode','zap'],18,1);jet(cx,X,A.ny+4,15)}
  if(t>18&&t%6===0&&t<50){jet(cx,X-tW(cx),A.ny+26,8,-PI*.8)}drawB(cx,c,t,t>6&&t<34?1.5:0);fallAt(cx,t,52,1);endPool(cx,d,t,20)}
function m_eheart(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0)moves(cx,[[2,30,'special']]);const k=clamp((t-6)/20,0,1);
  if(t>=6&&t<28){eball(c,X-4,cy,10+k*40);if(t%3===0)FS('zap',.6);lightning(d,X-4,cy,X+U(-80,80),cy+U(-80,80),[190,220,255],2,t,1)}if(t===8)FS('scream',1);
  if(t===28){holeB(cx,X-4,cy,22,26,3);const ht=gp('heart',1);if(ht)cx.P.add(X-4,cy,-10,-14,0,null,{img:charIm(ht),vr:-18,gp:1});eball(c,X,cy,110);hit(cx,X,cy,130,['explode','zap','gut'],16,1)}drawB(cx,c,t,t>6&&t<28?1.5:0);if(t>=6&&t<28)xray(c,cx,t,t%5<2);fallAt(cx,t,46,1);endPool(cx,d,t,30)}
function m_lhands(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,40,'special']]);const[hx,hy]=hand(cx);
  if(t>=6&&t<30){for(const s of[-1,1])lightning(d,hx,hy+s*15,X+s*tW(cx),A.y(.3),[190,220,255],4,t+s*3,2);if(t%2===0)FS('zap',.6)}if(t===8)FS('scream',1);
  if(t>=14&&t<30){const u=(t-14)/16;for(const p of BD(cx))p.ox=0}if(t===30){fly(cx,armOff(cx,-1),-10,-8,-18);fly(cx,armOff(cx,1),-6,-10,-18);hit(cx,X,A.y(.3),100,['rip','zap'],14,1)}
  if(t===38){cutH(cx,.4,.05);cutV(cx,0,.05,9,p=>p.cy<A.y(.42));fly(cx,BD(cx).filter(p=>p.cy<A.y(.45)),p=>U(-12,4),p=>U(-14,-4),p=>U(-20,20));eball(c,X,A.y(.3),120);goreBurst(cx.P,X,A.y(.3),8,10,12);hit(cx,X,A.y(.3),160,['explode','zap','gut'],18,1)}
  drawB(cx,c,t,t>6&&t<30?2:0);fallAt(cx,t,54,1);endPool(cx,d,t,30)}
function m_arcdecap(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,8,'special'],[10,8,'ultra',100]],'win',50,100);const[hx,hy]=hand(cx);
  if(t>=4&&t<18){const ex=hx+mn(1,(t-4)/8)*(X+120-hx),ey=t<12?hy:A.ny;lightning(d,hx,hy,ex,ey,[190,220,255],5,t,2);if(t%2===0)FS('zap',.7)}if(t===13){decap(cx,4,-18,16);for(let i=0;i<30;i++)cx.P.add(X,A.ny,U(-8,8),U(-8,2),U(1.5,3),[200,230,255],{life:RI(10,24),kind:'spark'})}
  drawB(cx,c,t);fallAt(cx,t,46,1);endPool(cx,d,t,14)}
function m_chargedstomp(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,8,'jump'],[10,8,'kick',20]],'win',50,20);if(t===12){FS('stomp');FS('thunder');cx.shake=16}
  if(t>=12&&t<20){const x=WX+80+(t-12)/8*(X-WX-80);lightning(d,WX+80,GY-6,x,GY-6,[190,220,255],5,t,3)}const parts=[[20,.78],[26,.5],[32,.3],[36,.165]];
  for(const[T,f]of parts)if(t===T){const{top,bot}=cutH(cx,f,U(-.04,.04));fly(cx,bot,p=>U(-10,10),p=>U(-14,-6),p=>U(-20,20));eball(c,X,A.y(f),70);hit(cx,X,A.y(f),80,['explode','zap'],12,T===20)}
  if(t===38)fly(cx,BD(cx).slice(),2,-16,14);if(t>=20&&t<38)zapBody(d,cx,t,2);drawB(cx,c,t,t>12?1.5:0);endPool(cx,d,t,22)}

/* acid and blood */
function m_acidshower(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,30,'special']]);
  if(t>=4&&t<44)for(let i=0;i<5;i++)cx.P.add(X+U(-110,110),A.top-U(80,200),U(-.5,.5),U(6,10),U(2,4),ACIDC);if(t===8){FS('sizzle');FS('scream',1)}if(t===12)mapB(cx,acidIm);
  const k=clamp((t-12)/30,0,1);scaleB(BD(cx),1+k*.25,1-k*.92,X,GY);if(t>12&&t%3===0){smoke(cx.P,X+U(-50,50),GY-hgt7(cx)*(1-k),1,[150,190,90]);FS('sizzle',.4)}
  const bp=gp('bonepile',.9);if(t>=34&&bp)heldPiece(c,bp,X,GY-bp.height*.4,mn(1,(t-34)/6));drawB(cx,c,t,1);acidPool(d,X,t,14,100)}
function m_bloodblades(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0){moves(cx,[[2,22,'special']]);S.sp=[[-20,.2,-2.5],[15,.33,-.6],[-5,.48,-2],[25,.6,-.2],[-28,.72,-2.9],[5,.12,-1.5],[12,.82,.3]]}
  if(t===8)FS('scream',1);if(t>=8&&t<22&&t%3===0){FS('gurgle',.5);splash(cx.P,X+U(-30,30),A.y(U(.2,.8)),6,4,4)}
  if(t===22){for(const[dx,f]of S.sp)holeB(cx,X+dx,A.y(f),8,8,dx);hit(cx,X,A.y(.5),100,['rip','gut'],14,1)}
  if(t>=22&&t<36){const u=clamp((t-22)/3,0,1);for(const[dx,f,a]of S.sp){const im=iceBlade(.6);if(im)c.fn(g=>{g.save();g.translate(X+dx+Math.cos(a)*30*u,A.y(f)+Math.sin(a)*30*u);g.rotate(a);g.filter='none';g.drawImage(memo7(cx,'bbI',()=>tint(im,[170,10,20],.75)),-im.width/2,-im.height/2);g.restore()})}}
  if(t===36){cutH(cx,.3,.05);cutH(cx,.6,-.05);cutV(cx,0,.05);fly(cx,BD(cx).slice(),p=>U(-9,9),p=>U(-12,-3),p=>U(-20,20));goreBurst(cx.P,X,A.y(.45),10,11,12);hit(cx,X,A.y(.45),170,['explode','gut','splatbig'],18,1)}if(t<36)drawB(cx,c,t,t>8?1:0);endPool(cx,d,t,24)}
function m_bloodgrid(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,26,'special']]);const L=[[X-150,A.y(.3),X+150,A.y(.32)],[X-30,A.top-40,X-20,GY],[X-150,A.y(.55),X+150,A.y(.53)],[X+25,A.top-40,X+35,GY],[X-150,A.y(.78),X+150,A.y(.8)]];
  L.forEach((ln,i)=>{const T=6+i*4;if(t===T){FS('swipe',.8);splash(cx.P,(ln[0]+ln[2])/2,(ln[1]+ln[3])/2,14,8,6)}if(t>=T&&t<T+5)c.fn(g=>{const e=t-T,a=1-e/5;g.save();const gr=g.createLinearGradient(ln[0],ln[1],ln[2],ln[3]);gr.addColorStop(0,'rgba(200,10,20,0)');gr.addColorStop(.5,`rgba(230,30,40,${a})`);gr.addColorStop(1,'rgba(200,10,20,0)');g.strokeStyle=gr;g.lineCap='round';for(const[w,al]of[[12,.35],[4,1]]){g.globalAlpha=al;g.lineWidth=w;g.beginPath();g.moveTo(ln[0],ln[1]);g.lineTo(ln[2],ln[3]);g.stroke()}g.restore()})});
  if(t===8)FS('scream',1);if(t===28){for(const ln of L)cutLine(cx,ln[0],ln[1],ln[2],ln[3],7);S.c=BD(cx).slice();hit(cx,X,A.y(.5),100,['gut','rip'],14,1)}
  if(S.c){if(t>=30&&t<44)for(const p of S.c){p.ox=(p.cx-X)*.012*(t-30);p.oy=0}if(t===44)fly(cx,S.c.filter(p=>p.cy<A.y(.8)),p=>(p.cx-X)*.06,p=>U(-5,-1),p=>U(-12,12))}drawB(cx,c,t);endPool(cx,d,t,28)}
function m_bloodboil(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.45);if(t===0)moves(cx,[[2,30,'special']]);const k=clamp((t-6)/24,0,1);if(t===8)FS('scream',1);
  if(t<32){put(c,LM(cx,'bbl',[200,20,30],k*.7,.6),sx0(cx)+U(-k*2,k*2),sy0(cx));if(t%2===0&&k>.2)c.fn(g=>{for(let i=0;i<6;i++){const x=X+U(-50,50),y=A.y(U(.05,.9)),r=U(3,9)*k;g.fillStyle='rgba(120,0,10,.9)';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='rgba(255,90,90,.6)';g.beginPath();g.arc(x-r*.3,y-r*.3,r*.35,0,7);g.fill()}});if(t%4===0&&k>0)FS('gurgle',.6)}
  if(t===32){setBody(cx,lumMix(cx.L,[200,20,30],.7,.6));cutH(cx,.165,0);cutH(cx,.42,.05);cutH(cx,.66,-.05);cutV(cx,0,.05);fly(cx,BD(cx).slice(),p=>U(-13,13),p=>U(-15,-3),p=>U(-25,25));goreBurst(cx.P,X,my,10,12,14);hit(cx,X,my,220,['explode','splatbig','gut'],20,1)}endPool(cx,d,t,32)}
function m_plaguerot(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,30,'special']]);const k=clamp((t-4)/20,0,1);if(t===6){FS('gurgle');FS('scream',1)}
  if(t===24){setBody(cx,rotIm(cx.L));for(const f of[.25,.45,.65,.85])cutH(cx,f,U(-.04,.04),0,6);S.sl=BD(cx).slice().sort((a,b)=>a.cy-b.cy)}
  if(t<24){put(c,LM(cx,'rot',[70,80,40],k*.75,.45),sx0(cx),sy0(cx));if(t%3===0)cx.P.add(X+U(-50,50),A.y(U(.1,.9)),U(-1,1),U(0,1),U(2,3),[90,100,40])}const sk=skelArt(cx);
  if(t>=24){if(sk&&t<60)put(c,sk[0],sk[1],sk[2]);if(S.sl)S.sl.forEach((p,i)=>{if(t===26+i*3){fly(cx,[p],U(-3,3),U(-2,1),U(-6,6));FS('squelch',.6)}});drawB(cx,c,t);if(sk&&t===60){chunkz(cx.P,sk[0],sk[1],sk[2],36,6,8);FS('bone');FS('crush')}}acidPool(d,X,t,26)}
reg(666,'Thunder Uppercut','special',m_thunderupper,{stay:1});reg(667,'Shock Therapy','special',m_shocktherapy,{stay:1});reg(668,'Lightning Split','special',m_lightsplit,{stay:1});reg(669,'Electric Flight','special',m_eflight,{stay:1});
reg(671,'Double Thunder','special',m_thunderclap,{stay:1});reg(672,'Lightning Spear','special',m_lspear,{stay:1});reg(673,'Bolt Cuts','special',m_boltcuts,{stay:1});
reg(674,'Ball Burst','special',m_ballburst,{stay:1});reg(675,'Storm Lift','special',m_stormlift,{stay:1});reg(676,'Tesla Arms','special',m_teslaarms,{stay:1});reg(677,'Overcharged Heart','special',m_eheart,{stay:1});
reg(678,'Lightning Hands','special',m_lhands,{stay:1});reg(679,'Arc Decap','special',m_arcdecap,{stay:1});reg(680,'Charged Stomp','special',m_chargedstomp,{stay:1});
reg(682,'Acid Shower','special',m_acidshower,{stay:1});
reg(686,'Blood Blades','special',m_bloodblades,{stay:1});reg(687,'Blood Grid','special',m_bloodgrid,{stay:1});
reg(692,'Blood Boil Burst','special',m_bloodboil,{stay:1});
reg(693,'Plague Rot','special',m_plaguerot,{stay:1});
/* ===== G: shadow and magic (696-710)  H: weapons II (711-725) ===== */
/* a copy of the winner's own sprite (for shadow clones), tinted */
const CLN=new Map();function clone(c,cx,an,k,x,flip=false,al=.85,col=[40,0,60],amt=.75){const F=frames(cx.win,an),f=F[mn(F.length-1,k|0)]||F[0];if(!f)return;const key=cx.win.id+an+(k|0)+col.join()+amt+(flip?1:0);let im=CLN.get(key);if(!im){im=tint(f[0],col,amt);if(flip)im=flipLR(im);CLN.set(key,im);if(CLN.size>60)CLN.delete(CLN.keys().next().value)}
  const ox=flip?im.width-f[1]:f[1];c.fn(g=>{g.save();g.globalAlpha=al;g.drawImage(im,x-ox,GY-f[2]);g.restore()})}
function portal(c,x,y,rx,ry,t,k=1){if(k<=0)return;c.fn(g=>{g.save();g.translate(x,y);const gr=g.createRadialGradient(0,0,2,0,0,rx*k);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.6,'rgba(40,0,70,.95)');gr.addColorStop(.85,'rgba(150,60,255,.8)');gr.addColorStop(1,'rgba(120,40,220,0)');g.scale(1,ry/rx);g.fillStyle=gr;g.beginPath();g.arc(0,0,rx*k,0,7);g.fill();
  g.strokeStyle='rgba(200,140,255,.6)';g.lineWidth=3;for(let i=0;i<3;i++){g.beginPath();g.arc(0,0,rx*k*(.4+i*.2),t*.3+i*2,t*.3+i*2+2.5);g.stroke()}g.restore()})}
const shadowIm=im=>lumMix(im,[30,0,50],.8,.4),ghostIm=im=>lumMix(im,[150,230,255],.7,.7),grayIm=im=>lumMix(im,[120,120,120],.9,.5);
function darkSpike(c,x,y,a,sc=1){const im=iceBlade(sc);if(!im)return;c.fn(g=>{g.save();g.translate(x,y);g.rotate(a);g.filter='brightness(.25) sepia(1) hue-rotate(230deg) saturate(3)';g.drawImage(im,-im.width/2,-im.height/2);g.restore()})}
function tkGlow(c,cx,t,a=.35){const A=AN(cx),X=tX(cx);c.fn(g=>{g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a*(.8+.2*Math.sin(t));const gr=g.createRadialGradient(X,A.y(.45),20,X,A.y(.45),220);gr.addColorStop(0,'rgba(120,255,140,.5)');gr.addColorStop(1,'rgba(0,120,40,0)');g.fillStyle=gr;g.fillRect(X-240,A.top-80,480,GY-A.top+120);g.restore()})}
const TKB=new Map();function tkBody(c,cx,t,a=.5){/* green telekinetic outline glow around the standing pieces */for(const p of BD(cx)){c.fn(g=>{g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a*(.6+.4*Math.sin(t*.8));g.filter='blur(6px) brightness(2) sepia(1) hue-rotate(60deg) saturate(6)';g.drawImage(p.im,p.x+(p.ox||0),p.y+(p.oy||0));g.restore()})}}

function m_portaldrop(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),H_=GY-A.top;if(t===0)moves(cx,[[2,40,'special']]);const top=A.top-H_-60;
  portal(c,X,GY+4,120,26,t,clamp((t-4)/6,0,1));portal(c,X,top+H_-10,120,26,t,clamp((t-4)/6,0,1));if(t===6)FS('wdark');if(t===8)FS('scream',1);
  const cyc=[[10,24],[26,40]];let dy=0;for(const[a,b]of cyc)if(t>=a&&t<b)dy=(t-a)/(b-a)*(H_+H_+60);const shift=t>=10&&t<40?dy:0;
  if(t===24){cutH(cx,.5,.04);FS('chop');hit(cx,X,GY-10,60,['gut'],10)}if(t===40){cutV(cx,0,.04);FS('chop')}
  if(t<44){c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3004);g.clip()});for(const p of BD(cx)){putP(c,p,0,shift);putP(c,p,0,shift-(H_+H_+60))}c.fn(g=>g.restore())}
  if(t===44){const B=BD(cx).slice();for(const p of B){p.oy=top+H_-A.top-H_*0}fly(cx,B,p=>U(-5,5),p=>U(2,6),p=>U(-15,15));goreBurst(cx.P,X,top+H_,8,8,2);FS('gut');FS('splatbig')}endPool(cx,d,t,46)}
function m_portalhalves(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),wy=A.y(.5);if(t===0)moves(cx,[[2,30,'special']]);const k=t<6?0:t<26?clamp((t-6)/8,0,1):clamp(1-(t-26)/6,0,1);
  if(t===8)FS('wdark');if(t===10)FS('scream',1);if(t===24){const{top}=cutH(cx,.5,0,0,8);S.top=take(cx,top);hit(cx,X,wy,100,['rip','gut'],14,1);jetY(cx,wy,16)}
  if(S.top&&t<34)for(const p of S.top){const u=clamp((t-24)/8,0,1);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,wy-600,8000,600-u*0);g.clip();g.globalAlpha=1-u;g.drawImage(p.im,p.x,p.y-u*40);g.restore()})}
  drawB(cx,c,t);portal(c,X,wy,150,40,t,k);fallAt(cx,t,58,1);endPool(cx,d,t,26)}
function m_shadowpull(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,40,'special']]);const k=clamp((t-6)/6,0,1);
  if(t>=6&&t<40){clone(c,cx,'block',0,X-150,false,.75*k);clone(c,cx,'block',0,X+150,true,.75*k);if(t===6)FS('wdark')}if(t===10)FS('scream',1);
  if(t===14){S.aL=armOff(cx,-1);S.aR=armOff(cx,1);S.lL=legOff(cx,-1);S.lR=legOff(cx,1)}if(t>=14&&t<30){const u=(t-14)/16;for(const p of S.aL)p.ox=-u*14;for(const p of S.aR)p.ox=u*14;for(const p of S.lL)p.ox=-u*8;for(const p of S.lR)p.ox=u*8;if(t%4===0)FS('rip',.6)}
  if(t===30){fly(cx,S.aL,-12,-10,-18);fly(cx,S.aR,12,-10,18);fly(cx,S.lL,-10,-4,-14);fly(cx,S.lR,10,-4,14);goreBurst(cx.P,X,A.y(.45),8,10,10);hit(cx,X,A.y(.45),170,['rip','gut','splatbig'],18,1)}
  if(t===36){fly(cx,BD(cx).slice(),0,2,6)}if(t<36)drawB(cx,c,t,t>14?1:0);endPool(cx,d,t,30)}
function m_soulsteal(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,40,'special']]);const[hx,hy]=hand(cx),k=clamp((t-8)/24,0,1);if(t===8){FS('wdark');FS('scream',1)}
  if(t<36)put(c,memo7(cx,'gry'+fl(k*6),()=>lumMix(cx.L,[120,120,120],fl(k*6)/6*.9,.5)),sx0(cx),sy0(cx));if(t>=36)crumble(cx,c,memo7(cx,'gry6',()=>lumMix(cx.L,[120,120,120],.9,.5)),sx0(cx),sy0(cx),t-36,30,[110,110,110],'sst');
  if(t>=8&&t<40){const g_=memo7(cx,'gho',()=>ghostIm(cx.L)),u=clamp((t-8)/26,0,1),x=sx0(cx)+(hx-80-sx0(cx)-cx.L.width/2+80)*u,y=sy0(cx)-u*60;c.fn(g=>{g.save();g.globalAlpha=.55*(1-u*.5);g.globalCompositeOperation='lighter';g.drawImage(g_,x+Math.sin(t)*4,y);g.restore()});if(t%4===0)FS('wsoft',.6)}}
function m_tkslam(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,44,'special']]);const seq=[[6,14,0,-140],[14,20,-90,0],[20,26,0,-160],[26,32,120,0],[32,38,0,-180],[38,42,0,0]];let ox=0,oy=0;
  for(const[a,b,x1,y1]of seq){if(t>=a&&t<b){const u=(t-a)/(b-a),pv=S.pv||[0,0];ox=pv[0]+(x1-pv[0])*u;oy=pv[1]+(y1-pv[1])*u;if(t===b-1)S.pv=[x1,y1]}}
  for(const T of[20,32])if(t===T){hit(cx,X+(T===20?-90:120),GY-60,60,['slam','bone'],14);FS('scream',.8)}if(t===14)hit(cx,X,A.top-140,30,['bash'],8);
  for(const p of BD(cx)){p.ox=ox;p.oy=oy;p.a=(t>6&&t<42)?Math.sin(t*.5)*.4:0;p.px=X;p.py=A.y(.5)}if(t>4&&t<42){tkBody(c,cx,t);if(t%4===0)FS('wsoft',.5)}
  if(t===42){for(const p of BD(cx)){p.ox=p.oy=p.a=0}cutH(cx,.3,.05);cutH(cx,.6,-.05);cutV(cx,0,.05);fly(cx,BD(cx).slice(),p=>U(-12,12),p=>U(-14,-4),p=>U(-20,20));goreBurst(cx.P,X,GY-80,10,12,14);hit(cx,X,GY-60,190,['slam','explode','gut'],20,1)}if(t<42)drawB(cx,c,t);endPool(cx,d,t,42)}
function m_mindrip(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,44,'special']]);if(t>=6&&t<20)moveB(cx,0,-5);if(t===8)FS('scream',1);
  if(t===22){cutH(cx,.165,0);cutH(cx,.45,.05);cutH(cx,.7,-.05);cutV(cx,0,.04,9,p=>p.cy>A.y(.2)-70);armOff(cx,-1);S.c=BD(cx).slice();hit(cx,X,A.y(.45)-70,80,['rip','gut'],12,1)}
  if(S.c&&t>=22&&t<42){const u=(t-22)/20;for(const p of S.c){const a=Math.atan2(p.cy-(A.y(.45)-70),p.cx-X);p.ox=Math.cos(a)*u*50;p.oy=Math.sin(a)*u*50;p.a=u*Math.sin(p.cx)*.8;p.px=p.cx;p.py=p.cy}if(t%3===0)drip(cx,X+U(-40,40),A.y(.45)-70,1,0)}
  if(t===42){for(const p of S.c){p.a=0}fly(cx,S.c.map(p=>{p.x+=p.ox;p.y+=p.oy;p.cx+=p.ox;p.cy+=p.oy;p.ox=p.oy=0;return p}),p=>(p.cx-X)*.12,p=>U(-8,-2),p=>U(-20,20));goreBurst(cx.P,X,A.y(.45)-70,8,10,8);hit(cx,X,A.y(.45)-70,160,['explode','gut'],18,1)}
  if(t>4&&t<42)tkBody(c,cx,t);if(t<42)drawB(cx,c,t);endPool(cx,d,t,44)}
function m_mindcrush(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.5);if(t===0)moves(cx,[[2,40,'special']]);const k=clamp((t-8)/26,0,1);if(t===8)FS('scream',1);
  scaleB(BD(cx),1-k*.8,1-k*.85,X,my);for(const p of BD(cx))p.a=k*k*6;if(t>8&&t<34&&t%3===0){FS(t%6?'crush':'bone',.7);splash(cx.P,X,my,8,6,6)}if(t>4&&t<34)tkBody(c,cx,t);
  if(t===34){take(cx,BD(cx).slice());goreBurst(cx.P,X,my,12,13,14);gibOut(cx,X,my,12,12,12);hit(cx,X,my,200,['explode','splatbig'],18,1)}drawB(cx,c,t);endPool(cx,d,t,34)}
function m_strangle(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.45);if(t===0)moves(cx,[[2,36,'special']]);const k=clamp((t-4)/14,0,1);if(t===6)FS('wdark');if(t===10)FS('scream',1);
  if(t>=18&&t<34){scaleB(BD(cx),1-(t-18)/16*.35,1+(t-18)/16*.05,X,my);if(t%3===0)FS(t%6?'crush':'bone',.7)}drawB(cx,c,t,t>18?1.5:0);
  if(t>=4&&t<34){for(let i=0;i<6;i++){const a=t*.5+i*1.05,y=GY-((t*14+i*60)%(GY-A.top+40)),r=70-((t-4)/30)*30;cx.P.add(X+Math.cos(a)*r,y,-Math.sin(a)*3,-1.5,U(10,18),[26,0,40],{kind:'smoke',life:RI(16,26)})}c.fn(g=>{g.save();g.globalAlpha=.35*k;g.filter='blur(10px)';g.fillStyle='#14001f';for(const p of BD(cx))g.drawImage(p.im,p.x-6,p.y-4);g.restore()})}
  if(t===34){cutH(cx,.165,0);cutH(cx,.4,.05);cutH(cx,.65,-.05);cutV(cx,0,.04);fly(cx,BD(cx).slice(),p=>U(-12,12),p=>U(-15,-3),p=>U(-22,22));goreBurst(cx.P,X,my,10,12,14);hit(cx,X,my,190,['explode','gut','splatbig'],20,1)}endPool(cx,d,t,34)}
function m_possessed(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,36,'special']]);if(t===6){const{top}=headOf(cx);S.hd=top;for(const p of top){p.px=hX(cx);p.py=A.hy}FS('wdark')}
  if(S.hd&&t<34){const u=clamp((t-8)/24,0,1);for(const p of S.hd){p.sx=Math.cos(u*u*PI*8);if(Math.abs(p.sx)<.06)p.sx=.06}if(t%5===0&&t>8)FS(t%10?'snap':'bone',.6);if(t>20)drip(cx,X,A.ny,2,t)}if(t===10)FS('scream',1);
  if(t===34){fly(cx,S.hd,3,-18,24);jet(cx,X,A.ny+4,17);hit(cx,X,A.ny,110,['snap','decap'],14,1)}drawB(cx,c,t,t>8&&t<34?1:0);fallAt(cx,t,54,1);endPool(cx,d,t,36)}
function m_ghosthands(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,40,'special']]);const hand_=prop('demonhand',{h:fl(hgt7(cx)*.75)});const k=clamp((t-4)/10,0,1);if(t===6)FS('wdark');
  if(t===16){S.lL=legOff(cx,-1);S.lR=legOff(cx,1);FS('scream',1)}if(S.lL&&t>=16&&t<26){const u=(t-16)/10;for(const p of[...S.lL,...S.lR])p.oy=u*u*120;if(t===24){take(cx,S.lL);take(cx,S.lR);hit(cx,X,A.y(.55),130,['rip','gut','bone'],16,1);jetY(cx,A.y(.55),15)}}
  if(S.lL&&t>=24&&t<40)moveB(cx,0,(t-24)*1.6,BD(cx));if(t===40){fly(cx,BD(cx).slice(),0,2,4);goreBurst(cx.P,X,GY-30,8,8,12);FS('gut')}
  c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3004);g.clip()});if(t<40)drawB(cx,c,t,t>8?1:0);c.fn(g=>g.restore());
  if(hand_&&t>=4&&t<44){for(const s of[-1,1]){const x=X+s*30,y=GY+hand_.height*(1-k*.55)-(S.lL&&t>16?0:0);c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3004);g.clip();g.translate(x,y);g.scale(s>0?-.8:.8,-.8);g.drawImage(hand_,-hand_.width/2,0);g.restore()})}}endPool(cx,d,t,24)}
function m_rewind(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,44,'special']]);if(t===6){const{left,right}=cutV(cx,0,.02,9);S.L=left;S.R=right;FS('chop');hit(cx,X,A.y(.4),60,['rip'],12,1);FS('scream',1)}
  const sep=t<6?0:t<16?(t-6)/10:t<24?1-(t-16)/8:t<34?(t-24)/10:1;if(S.L){for(const p of S.L)p.ox=-sep*40;for(const p of S.R)p.ox=sep*40}if(t>=16&&t<24){cx._flash=t%3===0?1:0;if(t===16)FS('wsoft');c.fn(g=>{g.save();g.globalAlpha=.2;g.fillStyle='#80c0ff';g.fillRect(0,0,W,H);g.restore()})}
  if(t>=6&&t<38&&sep>.15)organs(c,X,A.y(.4),sep,['spine','guts']);if(t===24)FS('chop');if(t===38){fly(cx,S.L,-6,-6,-12);fly(cx,S.R,6,-6,12);for(const[i,nm]of['spine','guts'].entries()){const im=gp(nm,.9);if(im)cx.P.add(X,A.y(.4)+i*28,U(-2,2),U(-6,-3),0,null,{img:nm==='spine'?rot(im,-90,true):im,vr:U(-6,6),gp:1})}goreBurst(cx.P,X,A.y(.4),7,8,10,false);hit(cx,X,A.y(.4),120,['gut','splatbig'],14,1)}drawB(cx,c,t);endPool(cx,d,t,8)}
function m_gravcrush(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,36,'special']]);const k=clamp((t-8)/24,0,1);if(t===8){FS('wdark');FS('rumble');FS('scream',1)}
  if(t>=4)c.fn(g=>{g.save();g.globalAlpha=.4*clamp((t-4)/6,0,1);const gr=g.createLinearGradient(0,A.top-200,0,GY);gr.addColorStop(0,'rgba(60,0,90,.8)');gr.addColorStop(1,'rgba(60,0,90,0)');g.fillStyle=gr;g.fillRect(X-150,A.top-200,300,GY-A.top+200);g.restore()});
  scaleB(BD(cx),1+k*.7,1-k*.85,X,GY);if(t>8&&t<34&&t%3===0){FS(t%6?'crush':'bone',.7);const im=gp(['bone1','bone2','bone3'][t%3],.7);if(im)cx.P.add(X+U(-40,40),GY-hgt7(cx)*(1-k)*.5,U(-9,9),U(-8,-2),0,null,{img:im,vr:U(-20,20),gp:1});splash(cx.P,X,GY-20,10,9,4)}
  if(t===32){hit(cx,X,GY-14,180,['crush','splatbig','gut'],18,1);goreBurst(cx.P,X,GY-20,8,12,10)}drawB(cx,c,t);endPool(cx,d,t,14,X)}
function m_clonepunch(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,36,'special']]);if(t===6)FS('wdark');const pos=[[-130,false,10],[130,true,14],[-110,false,18],[110,true,22]];
  for(const[dx,fl_,T]of pos){if(t>=6&&t<34){const pu=t>=T&&t<T+4;clone(c,cx,pu?'punch':'idle',pu?mn(3,t-T):0,X+dx+(pu?(fl_?-30:30):0),fl_,.8)}if(t===T){hit(cx,X+(fl_?20:-20),A.y(U(.25,.55)),50,['punch','bone'],10);holeB(cx,X+(fl_?20:-20),A.y(U(.3,.55)),12,14,T)}}if(t===10)FS('scream',1);
  if(t===30){cutH(cx,.165,0);cutH(cx,.42,.05);cutH(cx,.66,-.05);cutV(cx,0,.04);fly(cx,BD(cx).slice(),p=>U(-12,12),p=>U(-15,-3),p=>U(-22,22));goreBurst(cx.P,X,A.y(.45),10,12,14);hit(cx,X,A.y(.45),190,['explode','gut','splatbig'],20,1)}if(t<30)drawB(cx,c,t,t>10?1.5:0);endPool(cx,d,t,30)}

/* weapons II */
function m_boomsaw(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0){moves(cx,[[2,10,'special']]);S.h=hand(cx)}const[hx,hy]=S.h,saw=prop('sawblade',{h:fl(110*cx.sc)});
  const path=u=>{const a=u*PI*2;return[X+40-Math.cos(a)*(X+40-hx)*.5-(X+40-hx)*.5,(hy+A.y(.5))/2+Math.sin(a)*140]};
  if(t>=4&&t<34&&saw){const u=(t-4)/30;const[x,y]=u<.5?[hx+(X+260-hx)*(u*2),A.y(.5)+(hy-A.y(.5))*(1-u*2)*.3]:[X+260-(X+260-hx)*((u-.5)*2),A.y(.5)+(A.ny-A.y(.5))*Math.min(1,(u-.5)*3)];c.fn(g=>{g.save();g.translate(x,y);g.rotate(t*1.4);g.drawImage(saw,-saw.width/2,-saw.height/2);g.restore()});if(t%3===0)FS('saw',.5)}
  if(t===11){const{top}=cutH(cx,.5,0);S.top=top;hit(cx,X,A.y(.5),90,['sawflesh','gut'],14,1);FS('scream',1)}if(t===26)decap(cx,-6,-14,-18);
  if(S.top&&t>11&&t<40)for(const p of S.top)p.ox=(t-11)*.8;if(t===40&&S.top)fly(cx,S.top,6,-2,10);drawB(cx,c,t);fallAt(cx,t,58,1);endPool(cx,d,t,12)}
function m_chainsawtorso(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),by=A.y(.52);if(t===0)moves(cx,[[0,6,'walk',60],[6,30,'special',100]],'win',56,100);const cs=prop('chainsaw',{w:fl(240*cx.sc)});
  if(t>=6&&t<34&&cs){const[hx,hy]=hand(cx),dx=t>=10&&t<30?(t-10)*2:0;c.fn(g=>{g.save();g.translate(hx+cs.width*.4+dx*0,by+U(-2,2));g.drawImage(cs,-cs.width/2,-cs.height/2);g.restore()});if(t%2===0)FS('chainsaw',.6)}
  if(t>=10&&t<30){if(t%2===0){holeB(cx,X-tW(cx)+(t-10)*(tW(cx)*2/20),by,10,9,t,1.15);splash(cx.P,X-tW(cx)+(t-10)*(tW(cx)*2/20),by,12,10,8)}if(t===12)FS('scream',1)}
  if(t===30){const{top}=cutH(cx,.52,0);fly(cx,top,-3,-6,-14);for(const nm of['guts','liver','meat1','meat2']){const im=gp(nm,.9);if(im)cx.P.add(X,by,U(-5,5),U(-6,0),0,null,{img:im,vr:U(-8,8),gp:1})}hit(cx,X,by,140,['sawflesh','gut','splatbig'],16,1);jetY(cx,by,15)}drawB(cx,c,t,t>10&&t<30?2:0);fallAt(cx,t,56,1);endPool(cx,d,t,12)}
function m_drillskull(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',40],[6,30,'special',80]],'win',56,80);
  if(t>=6&&t<34){const pr=t<10?0:mn(1,(t-10)/16),[hx,hy]=hand(cx),tipx=A.fx-10+pr*20,[cx_,cy_]=aim('drill',tipx,A.hy,0,1,6);wpn(c,'drill',cx_+U(-1.5,1.5),cy_,0);if(t%2===0)FS('drill',.6);if(t>=10){if(t%2===0)holeB(cx,tipx,A.hy,6+pr*8,6+pr*8,t,1.1);for(let i=0;i<3;i++){const a=U(-PI,PI);cx.P.add(tipx,A.hy,Math.cos(a)*7,Math.sin(a)*5-2,U(1.5,3))}}if(t===10)FS('scream',1)}
  if(t===34){const{top}=headOf(cx);take(cx,top);for(const nm of['skull','brain','eye1','eye2','jaw']){const im=gp(nm,.85);if(im)cx.P.add(hX(cx),A.hy,U(-9,9),U(-16,-6),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,hX(cx),A.hy,140,['explode','splatbig'],18,1);jet(cx,X,A.ny+4,16)}drawB(cx,c,t,t>10&&t<34?1.5:0);fallAt(cx,t,54,1);endPool(cx,d,t,20)}
function m_butcher(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,40,'ultra',100]],'win',60,100);const chops=[[12,.165],[20,.33],[28,.5],[36,.68]];
  for(const[T,f]of chops){if(t>=T-6&&t<T+1)wHeld(c,cx,'cleaver',-1.7+(t-T+6)*.28,1.1);if(t===T){const{top}=cutH(cx,f,U(-.04,.04));fly(cx,top,p=>U(-4,4),p=>U(-6,-2),p=>U(-14,14));hit(cx,X,A.y(f),70,['chop','bone'],12);if(T===12)FS('scream',.6)}}
  if(t>36&&t<60&&t%7===0)jetY(cx,A.y(.68),12);drawB(cx,c,t);fallAt(cx,t,60,1);endPool(cx,d,t,14)}
function m_clubpound(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,40,'ultra',100]],'win',56,100);const hits=[14,24,34];let a=-1.8;for(const T of hits){const e=t-T;if(e>-8&&e<=0)a=-1.8+1.75*(1+e/8);else if(e>0&&e<3)a=0}
  if(t>=6&&t<40)wHeld(c,cx,'club',a,1.05);hits.forEach((T,i)=>{if(t===T){holeB(cx,hX(cx)+U(-8,8),A.hy+U(-8,8),10,10,T);hit(cx,hX(cx),A.hy,50+i*30,['bash','bone','squelch'],12+i*2,i===2);if(i===2){const{top}=headOf(cx);take(cx,top);for(const nm of['skull','brain','eye1','jaw']){const im=gp(nm,.8);if(im)cx.P.add(hX(cx),A.hy,U(-9,9),U(-15,-5),0,null,{img:im,vr:U(-20,20),gp:1})}jet(cx,X,A.ny+4,16)}}});
  drawB(cx,c,t,t>14&&t<34?1:0);fallAt(cx,t,52,1);endPool(cx,d,t,16)}
function m_javpin(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0){moves(cx,[[2,10,'special']]);S.h=hand(cx)}const[hx,hy]=S.h,[ax,ay]=aim('javelin',X-10,cy,0,1,40);
  wfly(c,'javelin',hx,hy,ax,ay,t,4,9,{keep:0});if(t===9){holeB(cx,X,cy,10,10,2);hit(cx,X,cy,60,['chop','squelch'],14,1);FS('scream',1)}const push=t<9?0:mn(1,(t-9)/10)*(W-160-X);
  if(t>=9){for(const p of BD(cx))p.ox=push;wpn(c,'javelin',ax+push,ay,0);if(t>=9&&t<20){for(let i=0;i<3;i++)cx.P.add(X+push-40,cy+U(-20,20),-U(3,8),U(-2,2),U(2,4))}}if(t===19){FS('slam');cx.shake=14;bloodburst(cx.P,X+push+30,cy,80,6,8)}
  if(t>19&&t%3===0)drip(cx,X+push,cy+20,1,0);drawB(cx,c,t,t>19&&t<30?1:0);if(t>20)pool(d,X+push,t,20,50,2,120)}
function m_chakrams(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0){moves(cx,[[2,8,'special'],[10,8,'special']]);S.h=hand(cx)}const[hx,hy]=S.h;
  wfly(c,'chakram',hx,hy,X+520,A.y(.33),t,4,12,{spin:3,sc:.7});wfly(c,'chakram',hx,hy,X+520,A.y(.66),t,12,20,{spin:3,sc:.7});if(t===9){cutH(cx,.33,.04);hit(cx,X,A.y(.33),70,['chop'],10);FS('scream',1)}if(t===17){cutH(cx,.66,-.04);hit(cx,X,A.y(.66),70,['chop'],10)}
  if(t===28){const B=BD(cx).slice().sort((a,b)=>a.cy-b.cy);fly(cx,[B[0]],-5,-6,-14);if(B[1])fly(cx,[B[1]],6,-3,12);goreBurst(cx.P,X,A.y(.5),7,9,8,false);hit(cx,X,A.y(.5),120,['gut','splatbig'],14,1)}drawB(cx,c,t);fallAt(cx,t,52,-1);endPool(cx,d,t,10)}
function m_shurikenhead(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0){moves(cx,[[2,10,'special']]);S.h=hand(cx)}const[hx,hy]=S.h,sh=prop('shuriken',{h:fl(120*cx.sc)});
  if(sh&&t>=4&&t<16){const u=(t-4)/12,x=hx+(X+420-hx)*u,y=hy+(A.hy-hy)*mn(1,u*1.6);c.fn(g=>{g.save();g.translate(x,y);g.rotate(t*1.5);g.drawImage(sh,-sh.width/2,-sh.height/2);g.restore()});if(t===4)FS('whoosh')}
  if(t===9){const{top}=headOf(cx);const{a,b}=cutA(cx,hX(cx),A.hy,.08,8,p=>top.includes(p));fly(cx,b,4,-12,16);S.lo=a;hit(cx,hX(cx),A.hy,90,['chop','squelch'],14,1);jet(cx,hX(cx),A.hy+6,13)}
  drawB(cx,c,t);fallAt(cx,t,48,1);endPool(cx,d,t,10)}
reg(696,'Portal Drop','special',m_portaldrop,{stay:1});reg(697,'Portal Halves','special',m_portalhalves,{stay:1});reg(698,'Shadow Pull Apart','special',m_shadowpull,{stay:1});reg(699,'Soul Stealer','special',m_soulsteal,{stay:1});
reg(700,'Telekinetic Slam','special',m_tkslam,{stay:1});reg(701,'Mind Rip','special',m_mindrip,{stay:1});reg(702,'Mind Crush','special',m_mindcrush,{stay:1});
reg(704,'Shadow Bind','special',m_strangle,{stay:1});reg(705,'Possessed Head','special',m_possessed,{stay:1});reg(707,'Ghost Hands','special',m_ghosthands,{stay:1});
reg(708,'Rewind Split','special',m_rewind,{stay:1});reg(709,'Gravity Crush','special',m_gravcrush,{stay:1});reg(710,'Clone Punch','special',m_clonepunch,{stay:1});
reg(712,'Boomerang Saw','special',m_boomsaw,{stay:1});reg(713,'Chainsaw Torso','ultra',m_chainsawtorso,{stay:1});
reg(715,'Drill Skull','special',m_drillskull,{stay:1});reg(716,'Butcher Block','ultra',m_butcher,{stay:1});
reg(719,'Club Pound','ultra',m_clubpound,{stay:1});reg(721,'Javelin Pin','special',m_javpin,{stay:1});
reg(724,'Chakram Pair','special',m_chakrams,{stay:1});reg(725,'Shuriken Head','special',m_shurikenhead,{stay:1});
/* ===== I: brutal combos (726-750) ===== */
function gutRopeD(c,x0,y0,x1,y1,t,sag=40){c.fn(g=>{g.save();g.lineCap='round';g.lineJoin='round';const n=14,pts=[];for(let i=0;i<=n;i++){const u=i/n;pts.push([x0+(x1-x0)*u+Math.sin(u*11+t*.4)*5,y0+(y1-y0)*u+Math.sin(u*PI)*sag])}
  for(const[w,col]of[[14,'#4a0810'],[10,'#9a2c36'],[5,'#c95a62'],[2,'#f0a0a0']]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))g.lineTo(p[0],p[1]);g.stroke()}
  g.fillStyle='rgba(90,10,18,.9)';for(let i=1;i<n;i+=2){const p=pts[i];g.beginPath();g.ellipse(p[0],p[1],6,4,0,0,7);g.fill()}g.restore()})}
function m_headdunk(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,12,'special',100],[20,18,'jump',100]],'win',56,100);
  if(t===12){const{top}=cutH(cx,.165,0);S.hd=take(cx,top)[0];jet(cx,X,A.ny+4,17);hit(cx,X,A.ny,90,['rip','decap'],14,1)}const[hx,hy]=hand(cx);
  if(S.hd&&t<34){const u=clamp((t-20)/10,0,1),x=hx+(X-hx)*u,y=hy-80*(1-u)+(A.ny-hy+20)*u-120*Math.sin(u*PI);held(c,S.hd,x,y,0)}
  if(t===32){S.hd=null;cutH(cx,.4,.05);cutV(cx,0,.05);fly(cx,BD(cx).slice(),p=>U(-12,12),p=>U(-14,-2),p=>U(-20,20));goreBurst(cx.P,X,A.y(.35),10,12,14);hit(cx,X,A.y(.35),190,['slam','explode','gut','splatbig'],20,1)}if(t<32)drawB(cx,c,t);endPool(cx,d,t,32)}
function m_headpunt(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,12,'special',100],[22,10,'kick',100]],'win',56,100);
  if(t===12){const{top}=cutH(cx,.165,0);S.hd=take(cx,top)[0];jet(cx,X,A.ny+4,17);hit(cx,X,A.ny,90,['rip','decap'],14,1)}const[hx,hy]=hand(cx);
  if(S.hd){if(t<24){const u=clamp((t-14)/8,0,1);held(c,S.hd,hx+10,hy-20+u*100,0)}else{const u=clamp((t-24)/16,0,1);held(c,S.hd,hx+10+u*700,hy+80-u*500+u*u*200,u*20)}if(t===24){FS('punch');FS('bone');bloodburst(cx.P,hx+10,hy+80,60,10,8);cx.shake=10}}drawB(cx,c,t);fallAt(cx,t,40,1);endPool(cx,d,t,14)}
function m_facerip(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,30,'special',100]],'win',56,100);
  if(t===10){const{top}=headOf(cx);const{a,b}=cutA(cx,AN(cx).hx-AN(cx).hw*.12,A.hy,PI/2,7,p=>top.includes(p));S.face=b.length&&b[0].cx<a[0]?.cx?b:a;S.back=S.face===b?a:b;FS('scream',1)}
  if(S.face&&t>=10&&t<20){for(const p of S.face)p.ox=-(t-10)*1.2;if(t%3===0)FS('rip',.6)}if(t===20){const f=take(cx,S.face)[0];S.f=f;hit(cx,A.fx,A.hy,90,['rip','gut'],14,1);const sk=gp('skull',1.05);if(sk)attachB(cx,resize(sk,sk.width*.9,sk.height*.9),A.fx+4,A.hy)}
  if(S.f){const[hx,hy]=hand(cx),u=clamp((t-20)/8,0,1);held(c,S.f,A.fx+(hx-A.fx)*u,A.hy+(hy-30-A.hy)*u,0);drip(cx,A.fx+(hx-A.fx)*u,A.hy+(hy-A.hy)*u+20,3,t)}
  if(t>20&&t<50)drip(cx,A.fx,A.ny,2,t);drawB(cx,c,t);fallAt(cx,t,46,1);endPool(cx,d,t,22)}
function m_skinrip(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,30,'ultra',100]],'win',56,100);
  if(t===8){S.mus=memo7(cx,'mus',()=>muscleIm(cx.L));FS('scream',1)}const k=clamp((t-10)/14,0,1);
  if(t>=8){put(c,S.mus,sx0(cx),sy0(cx));if(t<26){c.fn(g=>{g.save();g.beginPath();g.rect(-3000,A.top-20-k*(GY-A.top)*0,8000,(GY-A.top+40)*(1-k));g.translate(0,0);g.clip();g.drawImage(cx.L,sx0(cx),sy0(cx)-k*(GY-A.top)*.9);g.restore()});if(t%3===0)FS('rip',.7);splash(cx.P,X,A.top+(GY-A.top)*(1-k),6,6,4)}}
  if(t===26){const[hx,hy]=hand(cx);cx.P.add(hx,hy-60,-2,-4,0,null,{img:resize(cx.L,fl(cx.L.width*.5),fl(cx.L.height*.3)),vr:-6});hit(cx,X,A.y(.4),60,['gut'],10)}
  if(t>=26&&t<70&&t%2===0)drip(cx,X+U(-40,40),A.y(U(.1,.95)),1,0);if(t===34)setBody(cx,S.mus);if(t<8)drawB(cx,c,t);if(t>=34){drawB(cx,c,t);fallAt(cx,t,46,1)}endPool(cx,d,t,26)}
function m_jawsplit(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.hy+(A.ny-A.hy)*.45;if(t===0)moves(cx,[[0,6,'walk',60],[6,30,'special',100]],'win',56,100);
  if(t===8){const{top}=headOf(cx);const{top:up,bot}=cutH(cx,(my-A.top)/A.h,0,0,7,p=>top.includes(p));S.up=up;S.lo=bot;for(const p of up){p.px=hX(cx)+A.hw*.4;p.py=my}for(const p of bot){p.px=hX(cx)+A.hw*.4;p.py=my}FS('scream',1)}
  const k=t<8?0:clamp((t-8)/20,0,1);if(S.up){for(const p of S.up)p.a=k*1.3;for(const p of S.lo)p.a=-k*.5;if(t%4===0&&k<1)FS('rip',.6);if(k>.3){const tg=gp('tongue',.6);if(tg)heldPiece(c,tg,A.fx+6,my+6,.9,PI/2)}if(t===28){hit(cx,A.fx,my,120,['rip','snap','gut'],14,1);jet(cx,hX(cx),my,15,-PI*.7)}}
  drawB(cx,c,t);fallAt(cx,t,50,1);endPool(cx,d,t,28)}
function m_eyegouge(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',70],[6,30,'special',110]],'win',56,110);
  if(t===10){for(const nm of['eye1','eye2']){const im=gp(nm,.6);if(im)cx.P.add(A.fx,A.ey,U(-8,-3),U(-10,-4),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,A.fx,A.ey,60,['squelch'],10);FS('scream',1)}
  if(t===14){const{top}=headOf(cx);S.hd=top;for(const p of top){p.px=hX(cx);p.py=A.hy}}const k=clamp((t-14)/14,0,1);if(S.hd){for(const p of S.hd){p.sx=1-k*.5;p.sy=1+k*.15}if(t%4===0&&k<1)FS(t%8?'crush':'bone',.6);drip(cx,A.fx,A.ey+6,2,t)}
  if(t===28){take(cx,S.hd);for(const nm of['skull','brain','jaw','meat1']){const im=gp(nm,.8);if(im)cx.P.add(hX(cx),A.hy,U(-9,9),U(-15,-5),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,hX(cx),A.hy,140,['explode','splatbig'],18,1);jet(cx,X,A.ny+4,16)}drawB(cx,c,t);fallAt(cx,t,48,1);endPool(cx,d,t,14)}
function m_throatrip(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),tx=A.fx+6,ty=A.ny+8;if(t===0)moves(cx,[[0,6,'walk',60],[6,14,'special',100]],'win',56,100);
  if(t===12){holeB(cx,tx,ty,14,12,4);hit(cx,tx,ty,120,['rip','gut','spray'],14,1);S.m=gp('meat2',.9);jet(cx,tx,ty,16,-PI*.85);jet(cx,tx,ty,13,-PI*.6)}if(S.m){const[hx,hy]=hand(cx);heldPiece(c,S.m,hx+10,hy-10,1);drip(cx,hx+10,hy,2,t)}
  if(t>12&&t<44){if(t%5===0)jet(cx,tx,ty,12,-PI*.9);if(t%6===0)FS('gurgle',.6)}drawB(cx,c,t,t>12&&t<30?1:0);fallAt(cx,t,40,-1,.009);endPool(cx,d,t,14,X-20)}
function m_lungpull(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,30,'ultra',100]],'win',56,100);const lg=gp('lungs',1.1);
  if(t===10){holeB(cx,X+tW(cx)*.4,cy,20,24,5);hit(cx,X+20,cy,90,['rip','bone','gut'],14,1);FS('scream',1);for(let i=0;i<3;i++){const im=gp(['bone1','bone2','bone3'][i],.6);if(im)cx.P.add(X+20,cy,U(3,8),U(-9,-3),0,null,{img:im,vr:U(-20,20),gp:1})}}
  if(t>=10&&t<40&&lg){const u=clamp((t-10)/14,0,1);heldPiece(c,lg,X+tW(cx)*.4+u*60,cy-u*30,1,u*.3);if(t<40)drip(cx,X+tW(cx)*.4+u*60,cy+20,2,t)}if(t===40&&lg)cx.P.add(X+tW(cx)*.4+60,cy-30,4,-4,0,null,{img:lg,vr:8,gp:1});
  drawB(cx,c,t,t>10&&t<24?1:0);fallAt(cx,t,42,-1);endPool(cx,d,t,12)}
function m_organtoss(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),by=A.y(.48);if(t===0)moves(cx,[[0,6,'walk',60],[6,42,'special',100]],'win',56,100);
  if(t===8){holeB(cx,X-6,by,22,26,4);hit(cx,X,by,80,['rip','gut'],12,1);FS('scream',1)}const org=['heart','liver','guts','lungs','meat1'];
  org.forEach((nm,i)=>{const T=12+i*6,im=gp(nm,.9);if(!im)return;if(t>=T&&t<T+4){const u=(t-T)/4,[hx,hy]=hand(cx);heldPiece(c,im,X-6+(hx-X+6)*u,by+(hy-by)*u,1)}if(t===T+4){const[hx,hy]=hand(cx);cx.P.add(hx,hy,-U(5,9),-U(12,16),0,null,{img:im,vr:U(-15,15),gp:1});FS('squelch',.7)}});
  if(t>8&&t<50)drip(cx,X-6,by+20,2,t);drawB(cx,c,t);fallAt(cx,t,46,-1);endPool(cx,d,t,10)}
function m_bonebreak(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',70],[6,8,'punch',110],[14,8,'kick',110],[22,8,'punch',110],[30,8,'kick',110]],'win',56,110);
  if(t===4){S.aL=armOff(cx,-1,0);S.aR=armOff(cx,1,0);const ky=A.y(.74),{top,bot}=cutH(cx,.74,0,0,0);S.sh=bot;S.up=top;for(const p of S.aL){p.px=X-tW(cx);p.py=A.ny+14}for(const p of S.aR){p.px=X+tW(cx);p.py=A.ny+14}for(const p of bot){p.px=p.cx;p.py=ky}}
  const snaps=[[10,'aL',-1.6],[18,'sh',-1.1],[26,'aR',1.8]];for(const[T,k,a]of snaps){if(t>=T&&t<T+4&&S[k])for(const p of S[k])p.a=a*(t-T+1)/4;if(t===T){hit(cx,X,A.y(k==='sh'?.74:.35),60,['snap','bone'],12);FS('scream',.9);for(let i=0;i<2;i++){const im=gp('bone3',.6);if(im)cx.P.add(X+U(-30,30),A.y(k==='sh'?.74:.35),U(-6,6),U(-10,-3),0,null,{img:im,vr:U(-20,20),gp:1})}}}
  if(S.up&&t>=18&&t<26)moveB(cx,0,4,[...S.up,...S.aL,...S.aR]);if(t===34){hit(cx,X,A.y(.3),80,['snap','crush'],14,1);cx.st.fall=[34,1,.012]}drawB(cx,c,t);endPool(cx,d,t,12)}
function m_kneecaprip(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),ky=A.y(.74);if(t===0)moves(cx,[[0,6,'walk',60],[6,12,'special',100],[26,10,'jump',100],[36,8,'kick',100]],'win',56,100);
  if(t===10){for(const s of[-1,1])holeB(cx,X+s*tW(cx)*.45,ky,10,10,s+3,1.3);hit(cx,X,ky,80,['rip','bone'],12,1);FS('scream',1);for(const s of[-1,1]){const im=gp('bone1',.45);if(im)cx.P.add(X+s*20,ky,s*4,-8,0,null,{img:im,vr:U(-20,20),gp:1})}}
  if(t===12){const{top}=cutH(cx,.74,0,0,6);S.up=top}if(S.up&&t>12&&t<20)moveB(cx,0,6,S.up);if(t===38){const{top}=cutH(cx,.165,0,48);fly(cx,top,2,4,8);hit(cx,hX(cx),A.ny+48,140,['crush','bone','splatbig'],18,1);jet(cx,X,A.ny+52,15)}drawB(cx,c,t);fallAt(cx,t,54,1);endPool(cx,d,t,12)}
function m_armspear(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,12,'special',100],[20,10,'ultra',110]],'win',56,110);
  if(t===10){S.arm=take(cx,armOff(cx,-1))[0];hit(cx,X-tW(cx),A.ny+30,90,['rip','bone'],14,1);FS('scream',1)}if(S.arm&&t>=10){const[hx,hy]=hand(cx);if(t<24)held(c,S.arm,hx+20,hy-20,-PI/2+(t-10)*.05);else{held(c,S.arm,X-30,cy,-PI/2-.15)}if(t===24){holeB(cx,X-10,cy,10,10,3);hit(cx,X,cy,110,['chop','gut','squelch'],16,1)}}
  if(t>10&&t<44&&t%6===0)jet(cx,X-tW(cx),A.ny+26,9,-PI*.8);drawB(cx,c,t,t>24&&t<36?1:0);if(S.arm&&t>=24)held(c,S.arm,X-30,cy,-PI/2-.15);fallAt(cx,t,46,1);endPool(cx,d,t,12)}
function m_chestburst(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0)moves(cx,[[2,30,'special']]);const k=clamp((t-6)/16,0,1);if(t===6)FS('scream',1);
  if(t<22){c.fn(g=>{});drawB(cx,c,t,k*2);if(t>8&&t%3===0){FS(t%6?'squelch':'bone',.6);splash(cx.P,X,cy,4,3,3)}c.fn(g=>{g.save();g.globalAlpha=k*.6;g.fillStyle='#3a0006';g.beginPath();g.ellipse(X,cy+Math.sin(t*1.3)*6,10+k*14,8+k*12,0,0,7);g.fill();g.restore()})}
  if(t===22){holeB(cx,X,cy,tW(cx)*.8,36,6,1.35);const rc=gp('ribcage',1);if(rc)cx.P.add(X,cy,-6,-14,0,null,{img:rc,vr:-14,gp:1});for(const nm of['heart','lungs','spine','meat1','meat2','liver']){const im=gp(nm,.95);if(im)cx.P.add(X,cy,U(-12,6),U(-16,-4),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,X,cy,200,['explode','gut','splatbig'],18,1)}
  if(t>=22)drawB(cx,c,t);fallAt(cx,t,44,1);endPool(cx,d,t,22)}
function m_fistburst(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.42);if(t===0)moves(cx,[[0,6,'walk',60],[6,10,'punch',110]],'win',40,110);if(t===10){hit(cx,X,my,30,['punch'],10);FS('scream',.6)}
  const k=clamp((t-12)/18,0,1);if(t>12&&t<30){for(const p of BD(cx)){p.sx=1+k*.12*Math.sin(t*2);p.sy=1;p.px=X;p.py=GY}if(t%4===0)FS('gurgle',.5)}
  if(t===30){cutH(cx,.165,0);cutH(cx,.42,.05);cutH(cx,.66,-.05);cutV(cx,0,.04);armOff(cx,1);for(const p of BD(cx)){p.sx=1}fly(cx,BD(cx).slice(),p=>U(-13,13),p=>U(-16,-3),p=>U(-25,25));goreBurst(cx.P,X,my,10,13,14);hit(cx,X,my,220,['explode','gut','splatbig'],20,1)}if(t<30)drawB(cx,c,t,t>12?k*2:0);endPool(cx,d,t,30)}
function m_headsqueeze(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',80],[6,30,'block',120]],'win',56,120);
  if(t===8){const{top}=headOf(cx);S.hd=top;for(const p of top){p.px=hX(cx);p.py=A.hy}FS('scream',1)}const k=clamp((t-10)/18,0,1);if(S.hd){for(const p of S.hd){p.sy=1-k*.45;p.sx=1+k*.25}if(t%4===0&&k<1)FS(t%8?'crush':'bone',.6);if(k>.4)drip(cx,A.fx,A.ey,2,t)}
  if(t===28){take(cx,S.hd);for(const nm of['skull','brain','eye1','eye2','jaw']){const im=gp(nm,.8);if(im)cx.P.add(hX(cx),A.hy,U(-9,9),U(-15,-5),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,hX(cx),A.hy,150,['explode','splatbig'],18,1);jet(cx,X,A.ny+4,16)}drawB(cx,c,t);fallAt(cx,t,48,1);endPool(cx,d,t,28)}
function m_dice(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,24,'special',110]],'win',50,110);
  if(t>=6&&t<30){wHeld(c,cx,'katana',Math.sin(t*1.9)*1.3);if(t%2===0){S.sl=[X+U(-120,0),A.y(U(0,1)),X+U(0,120),A.y(U(0,1)),t];FS('swipe',.5)}}if(S.sl&&t-S.sl[4]<3)slashFx(c,S.sl[0],S.sl[1],S.sl[2],S.sl[3],t-S.sl[4]);
  if(t===34){for(const f of[.2,.4,.6,.8])cutH(cx,f,0,0,6);for(const dx of[-30,0,30])cutV(cx,dx,0,6);S.c=BD(cx).slice();hit(cx,X,A.y(.5),80,['gut','rip'],12,1);FS('scream',.6)}
  if(S.c&&t>=36)for(const p of S.c){const drop=mx(0,t-36-(p.cy-A.top)/(GY-A.top)*0)*1;const ty=GY-((1-(p.cy-A.top)/(GY-A.top))*40)-p.im.height*.5;p.oy=mn(p.oy+(t-36)*.8,mx(0,ty-p.cy));p.ox=(p.cx-X)*mn(.6,(t-36)*.03)}drawB(cx,c,t);endPool(cx,d,t,36)}
function m_ribskick(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0)moves(cx,[[0,6,'walk',70],[6,12,'kick',130]],'win',50,130);
  if(t===12){holeB(cx,X,cy+10,24,28,5,1.3);const rc=gp('ribcage',.95);if(rc)cx.P.add(X+20,cy,14,-8,0,null,{img:rc,vr:16,gp:1});for(let i=0;i<5;i++){const im=gp(['bone1','bone2','bone3'][i%3],.7);if(im)cx.P.add(X+20,cy,U(8,16),U(-10,0),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,X+30,cy,150,['punch','bone','crush','gut'],18,1);for(let i=0;i<60;i++)cx.P.add(X+20,cy,U(6,16),U(-5,3),U(2,5))}
  drawB(cx,c,t,t>12&&t<24?1.5:0);fallAt(cx,t,30,1,.012);endPool(cx,d,t,14)}
reg(729,'Head Dunk','ultra',m_headdunk,{stay:1});
reg(730,'Head Punt','special',m_headpunt,{stay:1});reg(731,'Face Rip','special',m_facerip,{stay:1});reg(732,'Skin Rip','ultra',m_skinrip,{stay:1});reg(733,'Jaw Split','special',m_jawsplit,{stay:1});
reg(734,'Eye Gouge Burst','special',m_eyegouge,{stay:1});reg(735,'Throat Rip','special',m_throatrip,{stay:1});reg(736,'Lung Pull','ultra',m_lungpull,{stay:1});
reg(738,'Organ Toss','special',m_organtoss,{stay:1});reg(739,'Bone Breaker','special',m_bonebreak,{stay:1});reg(741,'Kneecap Rip','special',m_kneecaprip,{stay:1});
reg(742,'Arm Spear','special',m_armspear,{stay:1});reg(743,'Chest Burst','special',m_chestburst,{stay:1});reg(745,'Fist Burst','special',m_fistburst,{stay:1});
reg(747,'Head Squeeze','special',m_headsqueeze,{stay:1});reg(748,'Slice and Dice','special',m_dice,{stay:1});reg(749,'Ribs Out Kick','special',m_ribskick,{stay:1});
/* ===== J: blade finishers III (751-765)  K: big finishes (766-785) ===== */
function shred(cx,lines){for(const[a,f,dx]of lines)cutA(cx,tX(cx)+(dx||0),AN(cx).y(f),a,7)}
function burstAll(cx,y,n=10){cutH(cx,.165,0);cutH(cx,.42,.05);cutH(cx,.66,-.05);cutV(cx,0,.04);fly(cx,BD(cx).slice(),p=>U(-13,13),p=>U(-16,-3),p=>U(-25,25));goreBurst(cx.P,tX(cx),y,n,13,14);hit(cx,tX(cx),y,210,['explode','gut','splatbig'],20,1)}

function m_dashthrough(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,4,'walk',100],[4,6,'ultra',560],[10,40,'idle',560]],'win',60,560);
  if(t===6){FS('swipe');FS('whoosh');for(const[a,y]of[[.5,A.y(.3)],[-.45,A.y(.6)]])slashFx(c,X-200,y-Math.tan(a)*200,X+200,y+Math.tan(a)*200,0)}if(t>6&&t<10)for(const[a,y]of[[.5,A.y(.3)],[-.45,A.y(.6)]])slashFx(c,X-200,y-Math.tan(a)*200,X+200,y+Math.tan(a)*200,t-6);
  if(t===24){cutA(cx,X,A.y(.3),.5);cutA(cx,X,A.y(.6),-.45);S.c=BD(cx).slice();hit(cx,X,A.y(.45),80,['chop','gut'],12,1);FS('scream',.6)}
  if(S.c){if(t>=24&&t<36)for(const p of S.c){p.ox=(p.cy<A.y(.3)?-1:p.cy>A.y(.6)?0:1)*(t-24)*1.5}if(t===36){const B=S.c.slice().sort((a,b)=>a.cy-b.cy);fly(cx,B.slice(0,-1),p=>U(-6,6),p=>U(-6,-2),p=>U(-14,14));goreBurst(cx.P,X,A.y(.45),7,9,10,false)}}drawB(cx,c,t);fallAt(cx,t,52,1);endPool(cx,d,t,24)}
function m_bladetornado(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',80],[6,26,'special',120]],'win',50,120);
  if(t>=6&&t<32){const a=t*1.1;wHeld(c,cx,'katana',a);if(t%2===0){FS('swipe',.5);splash(cx.P,X+U(-40,40),A.y(U(.1,.9)),8,9,6)}if(t%3===0)slashFx(c,X-140,A.y(U(0,1)),X+140,A.y(U(0,1)),0)}if(t===8)FS('scream',1);
  if(t===32){shred(cx,[[.3,.2],[-.4,.35],[.1,.5],[-.2,.65],[.35,.8],[PI/2,.5,-12]]);fly(cx,BD(cx).slice(),p=>U(-12,12),p=>U(-14,-2),p=>U(-25,25));goreBurst(cx.P,X,A.y(.45),10,12,12);hit(cx,X,A.y(.45),180,['gut','rip','splatbig'],18,1)}if(t<32)drawB(cx,c,t,t>6?1:0);endPool(cx,d,t,32)}
function m_sawarms(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,30,'special',100]],'win',56,100);const cs=prop('chainsaw',{w:fl(220*cx.sc)});
  const ys=[[8,18,.82],[22,32,.5]];for(const[a,b,f]of ys){if(t>=a&&t<b&&cs){const[hx]=hand(cx);c.fn(g=>{g.save();g.translate(hx+cs.width*.35,A.y(f)+U(-2,2));g.drawImage(cs,-cs.width/2,-cs.height/2);g.restore()});if(t%2===0){FS('chainsaw',.6);splash(cx.P,X-tW(cx),A.y(f),10,9,7)}}if(t===b-1){const{top,bot}=cutH(cx,f,0);if(f>.7){S.up=top;fly(cx,bot,6,-6,14)}else{fly(cx,top,4,-10,14)}hit(cx,X,A.y(f),110,['sawflesh','gut','bone'],14,1);if(f>.7)FS('scream',1)}}
  if(S.up&&t>=18&&t<22)moveB(cx,0,8,S.up);drawB(cx,c,t);fallAt(cx,t,52,1);endPool(cx,d,t,18)}
function m_swordplunge(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,8,'jump',80],[10,10,'special',120]],'win',56,120);const L=wLen('katana',1.3);
  const y=t<10?-L:t<16?-L+(t-10)/6*(A.top-40+L*.95):A.top-40+L*.95;if(t>=6&&t<36)wpn(c,'katana',hX(cx),y-L/2,PI/2,1.3);if(t===16){hit(cx,hX(cx),A.top,90,['chop','bone','squelch'],16,1);FS('scream',.6)}
  if(t>=16&&t<30){const u=(t-16)/14;if(t%3===0)drip(cx,hX(cx),A.y(.5),1,0)}if(t===30){const{left,right}=cutV(cx,hX(cx)-X,0,9);for(const p of left)p.fall=[34,-1,.008];for(const p of right)p.fall=[34,1,.008];hit(cx,X,A.y(.4),120,['rip','gut'],14,1)}
  if(t>30&&t<60)organs(c,X,A.y(.4),1,['spine','guts']);drawB(cx,c,t);if(t>=30&&t<36)wfly(c,'katana',hX(cx),A.top-40+L*.45,hX(cx)-80,-400,t,30,36,{a:PI/2,spin:.3,sc:1.3});endPool(cx,d,t,30)}
function m_spearspin(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.45);if(t===0)moves(cx,[[0,6,'walk',60],[6,36,'special',100]],'win',56,100);
  if(t===8){holeB(cx,X,my,10,10,3);hit(cx,X,my,70,['chop','squelch'],12,1);FS('scream',1)}if(t>=8&&t<36){const a=t<14?0:(t-14)**1.6*.06;rotB(cx,a,X,my);wpn(c,'staff',X,my,0,1);for(let i=0;i<4;i++){const q=a+i*1.57;cx.P.add(X+Math.cos(q)*80,my+Math.sin(q)*80,Math.cos(q+1.57)*10,Math.sin(q+1.57)*10,U(2,4))}if(t%4===0)FS('whoosh',.6)}
  if(t===36){for(const p of BD(cx))p.a=0;fly(cx,BD(cx).slice(),11,-10,22);hit(cx,X,my,100,['splatbig'],12)}if(t<36)drawB(cx,c,t);endPool(cx,d,t,40,X+120)}
function m_hammerhead(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,14,'ultra',100]],'win',56,100);if(t>=6&&t<20)wHeld(c,cx,'hammer',-2.2+(t-6)*.17,1.1);
  if(t===4){const{top}=headOf(cx);S.hd=top}if(t===16&&S.hd){take(cx,S.hd);scaleB(BD(cx),1.12,.82,X,GY);for(const nm of['skull','brain','eye1','eye2','jaw']){const im=gp(nm,.8);if(im)cx.P.add(hX(cx),A.ny,U(-10,10),U(-12,-3),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,X,A.ny+20,160,['bash','crush','bone','splatbig'],20,1);jet(cx,X,A.ny+40,14)}
  drawB(cx,c,t);fallAt(cx,t,46,1);endPool(cx,d,t,16)}
function m_scythehalves(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),wy=A.y(.5);if(t===0)moves(cx,[[0,4,'walk',80],[4,16,'ultra',560]],'win',56,560);
  if(t>=6&&t<18){const[hx,hy]=hand(cx);wpn(c,'scythe',hx-60,wy,PI+(t-6)*.3,1.1)}if(t===12){const{top}=cutH(cx,.5,-.04);S.top=top;hit(cx,X,wy,90,['chop','gut'],14,1);FS('scream',.6)}
  if(S.top&&t>12&&t<30)for(const p of S.top){p.ox=-(t-12)*1.2;p.oy=(t-12)*.3}if(t===30)fly(cx,S.top,-5,-2,-10);if(t>14&&t<60&&t%6===0)jetY(cx,wy,13);drawB(cx,c,t);fallAt(cx,t,56,-1);endPool(cx,d,t,14)}
function m_fanstorm(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,30,'special']]);const[hx,hy]=hand(cx);
  for(let i=0;i<8;i++){const T=4+i*3,y=A.y(.08+i*.11);wfly(c,'fan',hx,hy,X+500,y,t,T,T+7,{spin:1.6,sc:.8});if(t===T+5)splash(cx.P,X,y,10,9,5)}if(t===8)FS('scream',1);
  if(t===34){for(let i=1;i<8;i++)cutH(cx,.08+i*.11,U(-.04,.04),0,6);S.c=BD(cx).slice().sort((a,b)=>a.cy-b.cy);hit(cx,X,A.y(.5),100,['gut','rip'],14,1)}
  if(S.c)S.c.forEach((p,i)=>{if(i<S.c.length-1&&t===36+i*2)fly(cx,[p],U(-6,6),U(-4,0),U(-14,14))});drawB(cx,c,t);endPool(cx,d,t,34)}
function m_limbchop(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,40,'special',100]],'win',56,100);const ch=[[10,'aL'],[16,'aR'],[22,'lL'],[28,'lR']];
  for(const[T,k]of ch){if(t>=T-4&&t<T+1)wHeld(c,cx,'machete',-1.5+(t-T+4)*.4);if(t===T){const ps=k==='aL'?armOff(cx,-1):k==='aR'?armOff(cx,1):k==='lL'?legOff(cx,-1):legOff(cx,1);fly(cx,ps,k.endsWith('L')?-7:7,-8,k.endsWith('L')?-14:14);hit(cx,X,A.y(k[0]==='a'?.3:.6),80,['chop','bone'],12);if(T===10)FS('scream',1)}}
  if(t>=29&&t<40)moveB(cx,0,mn(9,(t-29)*1.6));if(t===40){hit(cx,X,GY-40,80,['slam','gut'],12,1)}drawB(cx,c,t);if(t>10&&t<60&&t%6===0)jet(cx,X,A.y(.55),9,-PI*.6);endPool(cx,d,t,12)}
function m_cleavertoss(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0){moves(cx,[[2,10,'special']]);S.h=hand(cx)}const[hx,hy]=S.h;
  wfly(c,'cleaver',hx,hy,hX(cx)-25,A.top+24,t,4,11,{spin:2.4,keep:0});if(t===11){const{top}=headOf(cx);const{a,b}=cutA(cx,hX(cx),A.hy,PI/2+.1,7,p=>top.includes(p));for(const p of[...a,...b]){p.px=hX(cx);p.py=A.ny}S.L=a;S.R=b;hit(cx,hX(cx),A.hy,90,['chop','bone'],14,1)}
  if(S.L){const k=clamp((t-11)/6,0,1);for(const p of S.L)p.a=k*.35;for(const p of S.R)p.a=-k*.35;wpn(c,'cleaver',hX(cx)-14,A.top+30,PI/2+.25);if(t%6===0&&t<50)jet(cx,hX(cx),A.top+30,8)}drawB(cx,c,t);fallAt(cx,t,40,-1);endPool(cx,d,t,12)}
function m_tridenthead(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,40,'ultra',90]],'win',56,90);
  if(t>=6&&t<40){const lift=t<14?0:mn(1,(t-14)/12),[tx,ty]=wHeld(c,cx,'trident',-lift*.9,1.1);if(t===12){hit(cx,A.fx,A.hy,80,['chop','squelch','bone'],14,1);FS('scream',1)}if(t>=12&&t<28){moveB(cx,0,-6);if(t%2===0)drip(cx,X,A.ny,1,0)}if(t===28){const{top}=headOf(cx);S.hd=take(cx,top)[0];jet(cx,X,A.ny-96,16);hit(cx,X,A.ny-96,100,['rip','decap'],14,1);cx.st.drop=1}if(S.hd)held(c,S.hd,tx-10,ty,0)}
  if(cx.st.drop&&t>28&&t<40)moveB(cx,0,8);drawB(cx,c,t);fallAt(cx,t,42,1);endPool(cx,d,t,30)}

function m_fountain(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,26,'special']]);if(t===8){const{left,right}=cutV(cx,0,0,9);S.L=left;S.R=right;hit(cx,X,A.top,60,['rip'],10);FS('scream',.8)}
  const k=t<8?0:clamp((t-8)/10,0,1);if(S.L){for(const p of S.L)p.ox=-k*24;for(const p of S.R)p.ox=k*24;if(t>=10&&t<44){for(let i=0;i<14;i++)cx.P.add(X+U(-8,8),A.y(U(.1,.6)),U(-4,4),-U(14,26),U(2.5,5));if(t%3===0)FS('spray',.7)}if(t>=10&&t<60)organs(c,X,A.y(.4),k,['spine','guts'])}
  if(t===44){fly(cx,S.L,-6,-4,-12);fly(cx,S.R,6,-4,12);goreBurst(cx.P,X,A.y(.4),8,8,14)}drawB(cx,c,t);endPool(cx,d,t,12)}
function m_pressurepop(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,36,'special']]);if(t===6)FS('scream',1);const seq=[[12,'aL'],[18,'aR'],[24,'head']];
  for(const[T,k]of seq){if(t>T-6&&t<T&&t%2===0)FS('gurgle',.5);if(t===T){if(k==='aL'){const ps=armOff(cx,-1);take(cx,ps);gibOut(cx,X-tW(cx),A.y(.35),8,8,8);hit(cx,X-tW(cx),A.y(.35),80,['explode'],12,1)}if(k==='aR'){const ps=armOff(cx,1);take(cx,ps);gibOut(cx,X+tW(cx),A.y(.35),8,8,8);hit(cx,X+tW(cx),A.y(.35),80,['explode'],12,1)}
    if(k==='head'){const{top}=headOf(cx);take(cx,top);for(const nm of['skull','brain','eye1','eye2'])cx.P.add(hX(cx),A.hy,U(-9,9),U(-15,-5),0,null,{img:gp(nm,.8),vr:U(-20,20),gp:1});hit(cx,hX(cx),A.hy,100,['explode'],14,1);jet(cx,X,A.ny+4,14)}if(k==='all')burstAll(cx,A.y(.45),10)}}if(t<32)drawB(cx,c,t,1);endPool(cx,d,t,12)}
function m_bloodeagle(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),cy=cY(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,34,'ultra',100]],'win',56,100);const lg=gp('lungs',.75),rc=gp('ribcage',.9);if(t===10){FS('rip');FS('bone');FS('scream',1);hit(cx,X,cy,100,['rip','bone'],14,1)}
  if(!S.wg&&lg&&rc)S.wg=[-1,1].map(s=>({s,rib:gp(s<0?'ribR':'ribL',.95)||halfIm(rc,s),lung:halfIm(lg,s)}));
  const k=clamp((t-10)/14,0,1),wing=(w,f)=>{const s=w.s,rx=X+s*(w.rib.width/2+k*40),lx=X+s*(w.lung.width/2+10+k*70);f(w.rib,rx,cy,s*k*.9);f(w.lung,lx,cy-10,s*k*.6)};
  if(t>=26&&t<34)moveB(cx,0,5);drawB(cx,c,t);
  if(t>=10&&t<24&&S.wg){for(const w of S.wg)wing(w,(im,x,y,a)=>c.fn(g=>{g.save();g.translate(x,y);g.rotate(a);g.drawImage(im,-im.width/2,-im.height/2);g.restore()}));if(t%3===0)drip(cx,X+U(-60,60),cy+20,1,0)}
  if(t===24&&S.wg)for(const w of S.wg)wing(w,(im,x,y,a)=>attachB(cx,im,x,y,a));
  if(t>=24&&t<50&&t%3===0)drip(cx,X+U(-60,60),cy+20,1,0);fallAt(cx,t,50,-1);endPool(cx,d,t,12)}
function m_foldforward(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),wy=A.y(.55);if(t===0)moves(cx,[[0,6,'walk',60],[6,36,'special',100]],'win',56,100);
  if(t===6){const{top}=cutH(cx,.55,0,0,0);S.up=top;for(const p of top){p.px=X-14;p.py=wy}FS('scream',1)}const k=t<8?0:clamp((t-8)/28,0,1);if(S.up)for(const p of S.up)p.a=-k*k*PI*.92;
  if(t>8&&t<38&&t%4===0)FS(t%8?'bone':'snap',.8);if(t===36){const im=gp('spine',1.1);if(im)cx.P.add(X+10,wy-30,6,-14,0,null,{img:im,vr:14,gp:1});hit(cx,X+10,wy-20,140,['snap','gut','bone'],16,1);jet(cx,X+20,wy-20,15,-PI*.3)}drawB(cx,c,t);fallAt(cx,t,56,-1,.01);endPool(cx,d,t,36)}
function m_doubledecap(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,8,'ultra',110],[22,8,'ultra',110]],'win',56,110);
  if(t>=6&&t<14)wHeld(c,cx,'katana',-1.4+(t-6)*.35);if(t===10){const{top}=cutH(cx,.165,.05);S.hd=take(cx,top)[0];jet(cx,X,A.ny+4,17);hit(cx,X,A.ny,100,['decap'],14,1)}
  if(S.hd&&!S.hh){const u=clamp((t-10)/14,0,1),x=S.hd.cx-u*20,y=S.hd.cy-Math.sin(u*PI)*160;held(c,S.hd,x,y,u*3);if(t===24){S.hh=1;const H=S.hd,c1=cv(H.im.width,H.im.height),c2=cv(H.im.width,H.im.height);g2(c1).drawImage(H.im,0,0);g2(c2).drawImage(H.im,0,0);const w=H.im.width/2;g2(c1).clearRect(w,0,w+1,H.im.height);g2(c2).clearRect(0,0,w,H.im.height);seamOn(c1,w,0,w,10,6);seamOn(c2,w,0,w,10,6);cx.P.add(x-10,y,-6,-6,0,null,{img:c1,vr:-16});cx.P.add(x+10,y,6,-6,0,null,{img:c2,vr:16});hit(cx,x,y,90,['chop','squelch'],12,1)}}
  if(t>=22&&t<30)wHeld(c,cx,'katana',-2+(t-22)*.4);drawB(cx,c,t);fallAt(cx,t,50,1);endPool(cx,d,t,12)}
function m_cartwheel(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'jump',80],[6,10,'kick',160],[16,20,'idle',160]],'win',56,160);
  if(t>=8&&t<14){const a=(t-8)/6;slashFx(c,X-20,A.top-20,X+20,GY,mx(0,t-10))}if(t===10){FS('swipe');FS('whoosh')}if(t===26){const{left,right}=cutV(cx,0,.03);for(const p of left)p.fall=[30,-1,.007];for(const p of right)p.fall=[30,1,.007];hit(cx,X,A.y(.4),100,['rip','gut'],14,1);FS('scream',.5)}
  if(t>26&&t<60)organs(c,X,A.y(.4),1,['spine','guts']);drawB(cx,c,t);endPool(cx,d,t,26)}
function m_cubefold(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',80],[6,30,'special',120],[40,8,'kick',140]],'win',56,140);const st=[[10,1,.55],[16,.6,.55],[22,.6,.3],[28,.35,.3]];let sx=1,sy=1;
  for(const[T,x,y]of st){if(t>=T){sx=x;sy=y}if(t===T){FS('crush');FS('bone',.7);splash(cx.P,X,GY-hgt7(cx)*y*.5,14,8,6);cx.shake=8;if(T===10)FS('scream',.6)}}scaleB(BD(cx),sx,sy,X,GY);
  if(t===42){fly(cx,BD(cx).slice(),16,-14,30);hit(cx,X,GY-40,80,['punch','squelch'],12,1)}if(t<42)drawB(cx,c,t);endPool(cx,d,t,12)}
function m_spincycle(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,40,'special']]);const sp=t<6?0:((t-6)/30)**2*PI*10;if(t===8)FS('scream',1);
  if(t===14){armOff(cx,-1);armOff(cx,1);cutH(cx,.165,0,0,6);S.c=1}const B=BD(cx);for(const p of B){p.sx=Math.cos(sp)||.05;if(Math.abs(p.sx)<.06)p.sx=.06;p.px=X;p.py=p.cy}if(t%3===0&&t>8)FS('whoosh',.5);
  if(S.c)for(const T of[22,27,32]){if(t===T&&B.length>1){const p=B.slice().sort((a,b)=>Math.abs(b.cx-X)-Math.abs(a.cx-X))[0];fly(cx,[p],(p.cx<X?-1:1)*12,-10,20);hit(cx,X,A.y(.3),60,['rip','gut'],10)}}
  if(t===38){for(const p of BD(cx))p.sx=1;burstAll(cx,A.y(.5),8)}if(t<38)drawB(cx,c,t);endPool(cx,d,t,22)}
function m_wallsmear(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',80],[6,10,'kick',140]],'win',56,140);const wx=W-60;
  if(t===10){hit(cx,X,A.y(.45),40,['punch'],10);FS('scream',1)}if(t>10&&t<18)for(const p of BD(cx))p.ox=(t-10)/8*(wx-X-30);if(t===18){FS('splatbig');FS('slam');cx.shake=16;bloodburst(cx.P,wx,A.y(.45),120,4,8);scaleB(BD(cx),.55,1,wx,A.y(.45))}
  if(t>=18){const k=clamp((t-18)/30,0,1);for(const p of BD(cx))p.oy=k*(GY-A.top)*.6;c.fn(g=>{g.save();const gr=g.createLinearGradient(0,A.top,0,A.top+(GY-A.top)*.6*k+60);gr.addColorStop(0,'rgba(120,0,10,.85)');gr.addColorStop(1,'rgba(160,10,20,.5)');g.fillStyle=gr;g.beginPath();g.moveTo(wx-50,A.top+20);for(let y=A.top+20;y<A.top+(GY-A.top)*.6*k+60;y+=12)g.lineTo(wx-50+Math.sin(y*.1)*10,y);g.lineTo(wx+40,A.top+(GY-A.top)*.6*k+60);g.lineTo(wx+40,A.top+20);g.fill();g.restore()});if(t%4===0)drip(cx,wx-20,A.top+(GY-A.top)*.6*k+40,1,0)}drawB(cx,c,t);if(t>30)pool(d,wx-40,t,30,60,2,140)}
function m_grinderhands(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',80],[6,36,'special',120]],'win',56,120);const line=A.top-10+clamp((t-8)/28,0,1)*(A.y(.6)-A.top+10);
  if(t>=8&&t<36){for(const p of BD(cx)){const cut=line-p.y;if(cut>0&&!p.done){if(!p.full)p.full=p.im;const c2=cv(p.full.width,p.full.height),g=g2(c2);g.drawImage(p.full,0,0);g.clearRect(0,0,p.full.width,cut);seamOn(c2,0,cut,10,cut,8);p.im=c2}}
    for(let i=0;i<8;i++)cx.P.add(X+U(-50,50),line,U(-8,8),U(-10,-2),U(2,5));if(t%2===0)FS(t%4?'grind':'squelch',.6);if(t===10)FS('scream',1)}if(t===36){S.lo=1;cx.st.fall=[38,1,.01];hit(cx,X,line,60,['gut'],10)}drawB(cx,c,t,t>8&&t<36?1:0);endPool(cx,d,t,12)}
function m_quarterspin(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.48);if(t===0)moves(cx,[[2,12,'special']]);if(t>=6&&t<10){slashFx(c,X,A.top-30,X,GY,t-6);slashFx(c,X-160,my,X+160,my,t-6)}if(t===6){FS('swipe');FS('chop')}
  if(t===12){cutV(cx,0,0);cutH(cx,.48,0);S.c=BD(cx).slice();hit(cx,X,my,90,['rip','gut'],14,1);FS('scream',.6)}if(S.c&&t>=12&&t<26)for(const p of S.c){const sx=p.cx<X?-1:1,sy=p.cy<my?-1:1;p.ox=sx*(t-12)*2;p.oy=sy*(t-12)*1.2;p.a=sx*sy*(t-12)*.06;p.px=p.cx;p.py=p.cy}
  if(t===26){for(const p of S.c){p.x+=p.ox;p.y+=p.oy;p.cx+=p.ox;p.cy+=p.oy;p.ox=p.oy=0;p.a=0}fly(cx,S.c,p=>(p.cx<X?-1:1)*U(6,10),p=>p.cy<my?-U(8,12):-U(2,5),p=>U(-20,20));goreBurst(cx.P,X,my,8,9,10,false)}if(t<26)drawB(cx,c,t);endPool(cx,d,t,14)}
function m_bonestorm(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[2,30,'special']]);if(t===6)FS('scream',1);if(t>8&&t<26&&t%3===0){FS('bone',.7);splash(cx.P,X+U(-40,40),A.y(U(.1,.9)),5,4,4)}
  if(t===26){FS('explode');FS('crush');cx._flash=1;cx.shake=16;const sk=skelArt(cx);if(sk)chunkz(cx.P,sk[0],sk[1],sk[2],36,14,18);for(let i=0;i<10;i++){const im=gp(['bone1','bone2','bone3','armbone','skull','pelvis','ribcage','spine'][i%8],.9);if(im)cx.P.add(X+U(-40,40),A.y(U(.1,.9)),U(-12,12),U(-18,-6),0,null,{img:im,vr:U(-25,25),gp:1})}bloodburst(cx.P,X,A.y(.45),200,12,14)}
  if(t>=26){const k=clamp((t-26)/10,0,1);scaleB(BD(cx),1+k*.4,1-k*.85,X,GY)}drawB(cx,c,t,t>8&&t<26?1.5:0);endPool(cx,d,t,26)}
function m_finalburst(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.42);if(t===0)moves(cx,[[0,6,'walk',60],[6,5,'punch',110],[11,5,'kick',110],[16,6,'punch',110]],'win',50,110);
  for(const T of[8,13,18])if(t===T){hit(cx,X,A.y(U(.25,.55)),30,['punch'],8);holeB(cx,X+U(-20,20),A.y(U(.25,.55)),8,8,T)}if(t===20)FS('scream',.7);if(t>20&&t<36){for(const p of BD(cx)){p.sx=1+(t-20)*.01*Math.sin(t*3);p.px=X;p.py=GY}if(t%4===0)FS('gurgle',.5)}
  if(t===36){for(const p of BD(cx))p.sx=1;burstAll(cx,my,12)}if(t<36)drawB(cx,c,t,t>20?1:0);endPool(cx,d,t,36)}
function m_headlaunch(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,10,'ultra',100]],'win',56,100);
  if(t===10){const{top}=cutH(cx,.165,0);S.hd=take(cx,top)[0];FS('decap');FS('blast');cx._flash=1}if(S.hd){const u=clamp((t-10)/16,0,1),y=S.hd.cy-u*u*900;if(t<26){held(c,S.hd,S.hd.cx,y,u*6);for(let i=0;i<6;i++)cx.P.add(S.hd.cx+U(-6,6),y+30,U(-2,2),U(6,12),U(2,5))}
    if(t===40){cx.P.add(X+30,-60,0,14,0,null,{img:S.hd.im,vr:20});FS('fall')}}if(t>=10&&t<26)jet(cx,X,A.ny+4,18);drawB(cx,c,t);fallAt(cx,t,48,1);endPool(cx,d,t,12)}
function m_triplex(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.45);if(t===0)moves(cx,[[2,8,'special'],[10,8,'special'],[18,8,'special']]);const L=[[6,PI/4],[12,-PI/4],[18,0]];
  for(const[T,a]of L){if(t>=T&&t<T+4)slashFx(c,X-Math.cos(a)*200,my-Math.sin(a)*200,X+Math.cos(a)*200,my+Math.sin(a)*200,t-T);if(t===T)FS('swipe')}if(t===8)FS('scream',.6);
  if(t===26){for(const[,a]of L)cutA(cx,X,my,a,7);S.c=BD(cx).slice();hit(cx,X,my,90,['gut','rip'],14,1)}if(S.c&&t>=26&&t<36)for(const p of S.c){const a=Math.atan2(p.cy-my,p.cx-X);p.ox=Math.cos(a)*(t-26)*1.2;p.oy=Math.sin(a)*(t-26)*1.2}
  if(t===36){const keep=S.c.filter(p=>p.cy>my+30&&Math.abs(p.cx-X)<40);for(const p of S.c){if(keep.includes(p)){p.ox=p.oy=0;continue}const a=Math.atan2(p.cy-my,p.cx-X);fly(cx,[p],Math.cos(a)*8,Math.sin(a)*8-6,U(-16,16))}goreBurst(cx.P,X,my,8,9,10,false)}drawB(cx,c,t);fallAt(cx,t,54,1);endPool(cx,d,t,26)}
function m_diagslide(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),my=A.y(.4),a=-.55;if(t===0)moves(cx,[[0,6,'walk',60],[6,10,'ultra',110]],'win',56,110);if(t>=8&&t<14)wHeld(c,cx,'katana',-1.8+(t-8)*.5);if(t===10){FS('swipe');slashFx(c,X-200,my-Math.tan(a)*200,X+200,my+Math.tan(a)*200,0)}
  if(t===18){const r=cutA(cx,X,my,a,9);S.top=r.b.length&&r.b[0].cy<my?r.b:r.a;FS('scream',.5)}if(S.top&&t>=18&&t<44){const u=(t-18)*(t-18)*.13;for(const p of S.top){p.ox=-Math.cos(a)*u;p.oy=-Math.sin(a)*u}if(t%3===0)drip(cx,X,my,1,0)}
  if(t===44){for(const p of S.top){p.x+=p.ox;p.y+=p.oy;p.cx+=p.ox;p.cy+=p.oy;p.ox=p.oy=0}fly(cx,S.top,-4,2,-10);hit(cx,X,my,100,['gut','splatbig'],12,1);jetY(cx,my,14)}drawB(cx,c,t);fallAt(cx,t,60,1);endPool(cx,d,t,30)}
function m_annihilate(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);if(t===0)moves(cx,[[0,6,'walk',60],[6,6,'ultra',110],[14,6,'special',110],[22,6,'kick',110],[30,10,'ultra',110]],'win',60,110);
  if(t===10)decap(cx,4,-18,16);if(t===16){fly(cx,armOff(cx,-1),-8,-10,-16);fly(cx,armOff(cx,1),8,-10,16);hit(cx,X,A.y(.3),80,['rip','bone'],12)}if(t===24){const{top}=cutH(cx,.5,.05);fly(cx,top,6,-12,18);jetY(cx,A.y(.5),15);hit(cx,X,A.y(.5),120,['rip','gut'],14,1)}
  if(t===34){burstAll(cx,A.y(.7),12);cx._flash=1}if(t<34)drawB(cx,c,t);endPool(cx,d,t,12)}
reg(751,'Dash Through','ultra',m_dashthrough,{stay:1});reg(752,'Blade Tornado','special',m_bladetornado,{stay:1});reg(753,'Saw Arms','special',m_sawarms,{stay:1});reg(754,'Sword Plunge','special',m_swordplunge,{stay:1});
reg(755,'Spear Spin','special',m_spearspin,{stay:1});reg(756,'Hammer Head','ultra',m_hammerhead,{stay:1});
reg(759,'Scythe Halves','ultra',m_scythehalves,{stay:1});reg(761,'Fan Storm','special',m_fanstorm,{stay:1});reg(762,'Limb Chop','special',m_limbchop,{stay:1});
reg(763,'Cleaver Toss','special',m_cleavertoss,{stay:1});reg(765,'Trident Head','ultra',m_tridenthead,{stay:1});
reg(766,'Gore Fountain','special',m_fountain,{stay:1});reg(768,'Pressure Pop','special',m_pressurepop,{stay:1});reg(769,'Blood Eagle','ultra',m_bloodeagle,{stay:1});
reg(770,'Fold Forward','special',m_foldforward,{stay:1});reg(771,'Double Decap','ultra',m_doubledecap,{stay:1});reg(772,'Cartwheel Split','special',m_cartwheel,{stay:1});
reg(774,'Cube Fold','special',m_cubefold,{stay:1});reg(775,'Spin Cycle','special',m_spincycle,{stay:1});reg(776,'Wall Smear','special',m_wallsmear,{stay:1});reg(777,'Grinder Hands','special',m_grinderhands,{stay:1});
reg(778,'Quarter Spin','special',m_quarterspin,{stay:1});reg(779,'Bone Storm','special',m_bonestorm,{stay:1});reg(781,'Final Burst','special',m_finalburst,{stay:1});
reg(782,'Head Launch','ultra',m_headlaunch,{stay:1});reg(784,'Triple Slash','special',m_triplex,{stay:1});reg(785,'Diagonal Slide','ultra',m_diagslide,{stay:1});reg(786,'Total Annihilation','ultra',m_annihilate,{stay:1});
/* ===== realistic layered props: the body goes INSIDE them (back layer, body, front layer) and they stand on the floor ===== */
/* realistic props live in their own sheet (RP_FILE), loaded with the gore sheet */
const RPA={img:null,ok:false};function preloadRP(){if(RPA.img||typeof RP_FILE==='undefined')return;RPA.img=new Image();RPA.img.decoding='async';RPA.img.onload=()=>{const go=()=>{RPA.ok=true};RPA.img.decode?RPA.img.decode().then(go,go):go()};RPA.img.src=RP_FILE}
{const _pg=preloadGore;preloadGore=function(){_pg();preloadRP()}}
const PROPC=new Map();function propH(nm,h){const M=typeof RP_META!=='undefined'&&RP_META[nm];if(!M||!RPA.ok)return null;const k=nm+'|'+fl(h);let im=PROPC.get(k);if(im)return im;const c=cv(M[2],M[3]);g2(c).drawImage(RPA.img,M[0],M[1],M[2],M[3],0,0,M[2],M[3]);im=resize(c,mx(2,fl(M[2]*h/M[3])),mx(2,fl(h)));PROPC.set(k,im);if(PROPC.size>60)PROPC.delete(PROPC.keys().next().value);return im}
const propW=(nm,w)=>{const M=typeof RP_META!=='undefined'&&RP_META[nm];return M?propH(nm,w*M[3]/M[2]):null};
function halfOf(im,side){const k='half'+side+im.width+'x'+im.height;let o=PROPC.get(k);if(o)return o;const w=fl(im.width/2);o=side<0?crop(im,0,0,w,im.height):crop(im,w,0,im.width,im.height);PROPC.set(k,o);return o}
/* draw an image squeezed horizontally toward an edge (a door turning on its hinge) */
function hingeDraw(c,im,hx,y,w,sx,anchorRight){if(!im||sx<=.01)return;c.fn(g=>{g.save();g.translate(hx,y);g.scale(sx,1);g.drawImage(im,anchorRight?-w:0,0,w,im.height);g.restore()})}
function floorShadow(c,x,w,a=.5){c.fn(g=>{g.save();const gr=g.createRadialGradient(x,GY+4,2,x,GY+4,w);gr.addColorStop(0,`rgba(0,0,0,${a})`);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,GY+4,w,w*.14,0,0,7);g.fill();g.restore()})}

function m_ironmaiden(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),Hs=(GY-A.top)*1.24,sh=propH('im_shell',Hs),cl=propH('im_closed',Hs*1.01),dL=propH('im_doorL',Hs*.99),dR=propH('im_doorR',Hs*.99);if(!sh||!cl||!dL||!dR){drawB(cx,c,t);return}
  if(t===0)moves(cx,[[2,12,'special'],[18,10,'special'],[48,10,'special']],'win',62);const Ws=sh.width,top=GY+6-Hs,rise=t<12?(1-clamp(t/10,0,1))**2*Hs:0,y0=top+rise,hxL=X-Ws*.46,hxR=X+Ws*.46,dw=dL.width,half=Ws*.48;
  if(t>=0&&t<12){if(t%3===0){FS('rumble',.6);cx.shake=6}for(let i=0;i<3;i++)cx.P.add(X+U(-Ws*.6,Ws*.6),GY,U(-3,3),U(-6,-2),U(2,5),[90,80,70]);if(t===10){FS('slam');cx.shake=12;smoke(cx.P,X,GY-6,6,[120,110,100],60)}}if(t===6)FS('scream',1);
  /* door state: 0 = open beside the case, 1 = shut */
  const kc=t<20?0:t<28?(t-20)/8:t<50?1:t<58?1-(t-50)/8:0;
  const clipFloor=()=>c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3006);g.clip()}),unclip=()=>c.fn(g=>g.restore());
  floorShadow(c,X,Ws*.9,.55);clipFloor();put(c,sh,X-Ws/2,y0);unclip();
  const bodyIn=t<28||t>=50;if(bodyIn&&t<58)drawB(cx,c,t,t>=20&&t<28?1.5:0);
  clipFloor();for(const[side,im,hx]of[[-1,dL,hxL],[1,dR,hxR]]){const yy=y0+Hs*.01;if(kc<.5){const sx=1-kc*2;hingeDraw(c,im,hx,yy,dw,sx,side<0)}else{const sx=(kc-.5)*2,hf=halfOf(cl,side);hingeDraw(c,hf,hx,y0,half,sx,side>0)}}unclip();
  if(t>=58)drawB(cx,c,t);
  if(t===27){FS('slam');FS('crush');FS('gut');FS('bone');cx.shake=20;cx._flash=1;for(let i=0;i<26;i++)cx.P.add(X+U(-3,3),top+Hs*U(.15,.9),U(-0,0)+(U(0,1)<.5?-1:1)*U(2,6),U(-3,1),U(1.2,2.6));S.st=[...Array(7)].map(()=>[U(-4,4),top+Hs*U(.12,.7),U(2.5,5.5),U(.6,1.4),U(0,6)])}
  if(t>27&&t<50){if(t%5===0)FS(t%10?'squelch':'gurgle',.7);if(t%3===0)cx.P.add(X+U(-2,2),GY-U(2,10),U(-.4,.4),U(0,1),U(1.5,3));if(t===40){FS('crush',.8);cx.shake=8}}
  /* blood running out of the seam and down the iron while it is shut */
  if(S.st&&t>=27&&t<52){const e=t-27;c.fn(g=>{g.save();for(const[dx,y,w,sp,ph]of S.st){const L=mn(GY-y,e*14*sp);g.strokeStyle='rgba(70,0,6,.9)';g.lineCap='round';g.lineWidth=w+2;g.beginPath();g.moveTo(X+dx,y);for(let v=0;v<=L;v+=8)g.lineTo(X+dx+Math.sin(v*.05+ph)*3,y+v);g.stroke();g.strokeStyle='#8e0a16';g.lineWidth=w;g.stroke();g.strokeStyle='rgba(255,90,90,.35)';g.lineWidth=1;g.stroke()}g.restore()})}
  if(t===49){const sp=[.13,.2,.34,.4,.5,.55,.68,.74,.84,.89];S.h=[];for(const f of sp)for(const s of[-1,1]){const y=top+Hs*f;if(y>A.top+10&&y<GY-10){const x=X+s*Ws*U(.08,.2);holeB(cx,x,y,U(8,12),U(8,12),f*100+s,1.4);S.h.push([x,y])}}mapB(cx,im=>lumMix(im,[140,8,18],.55,.6))}
  if(S.h&&t>=50&&t<70)for(const[x,y]of S.h)if((t+fl(x))%4===0)cx.P.add(x,y+6,U(-.4,.4),U(.5,1.5),U(1.6,2.8));if(S.h&&t>=50&&t<58)scaleB(BD(cx),1,1-(t-50)*.006,X,GY);
  if(t>=50&&t<60&&t%2===0)drip(cx,X+U(-30,30),A.y(U(.2,.8)),2,0);if(t===50)FS('ripslow',.8);if(t===56){cx.st.fall=[58,-1,.011];FS('fall')}
  if(t===62){for(const nm of['meat1','meat2','guts']){const im=gp(nm,.85);if(im)cx.P.add(X-40,A.y(.5),U(-5,-1),U(-4,0),0,null,{img:im,vr:U(-8,8),gp:1})}hit(cx,X-hgt7(cx)*.5,GY-20,80,['splatbig','bone'],10)}
  if(t>30)pool(d,X,t,30,Ws*.7,3,200);if(t>62)pool(d,X-hgt7(cx)*.55,t,62,70,3,180)}
reg(787,'Iron Maiden','ultra',m_ironmaiden,{stay:1});
/* ===== 50 layered prop finishers (788-837), all on the Iron Maiden pattern:
   photoreal parts from RP sheet, the body drawn between back and front layers, props enter from the floor or on a chain from above,
   gore at the contact points (holes, seam streaks, drips, pool), and everything ends on the floor ===== */
const FH=cx=>GY-AN(cx).top;
const phit=(cx,x,y,n,snd,sh,fl)=>hit(cx,x,y,fl_n(n),snd,sh,fl),fl_n=n=>mx(12,fl(n*.35));
function PD(c,nm,x,yb,h,o={}){const im=o.w?propW(nm,o.w):propH(nm,h);if(!im)return null;const W_=im.width,H_=im.height;c.fn(g=>{g.save();if(o.clip!==false){g.beginPath();g.rect(-4000,-4000,9000,GY+4006);g.clip()}if(o.al!=null)g.globalAlpha=o.al;
  if(o.a){const px=o.px!=null?o.px:x,py=o.py!=null?o.py:yb-H_/2;g.translate(px,py);g.rotate(o.a);g.translate(-px,-py)}if(o.fx){g.translate(x,0);g.scale(-1,1);g.translate(-x,0)}g.drawImage(im,x-W_*(o.ax!=null?o.ax:.5),yb-H_);g.restore()});return im}
function PC(nm,h,fx0,fy0,fx1,fy1){const im=propH(nm,h);if(!im)return null;const k='c'+nm+fl(h)+[fx0,fy0,fx1,fy1].join();let o=PROPC.get(k);if(!o){o=crop(im,fl(im.width*fx0),fl(im.height*fy0),mx(fl(im.width*fx0)+1,fl(im.width*fx1)),mx(fl(im.height*fy0)+1,fl(im.height*fy1)));PROPC.set(k,o)}return o}
function img(c,im,x,y,w,h,clip=true,a=0,px,py){if(!im)return;c.fn(g=>{g.save();if(clip){g.beginPath();g.rect(-4000,-4000,9000,GY+4006);g.clip()}if(a){g.translate(px,py);g.rotate(a);g.translate(-px,-py)}g.drawImage(im,x,y,w==null?im.width:w,h==null?im.height:h);g.restore()})}
const riseK=(t,t0,t1)=>t<t0?1:t>=t1?0:(1-(t-t0)/(t1-t0))**2,sinkK=(t,t0,t1)=>t<t0?0:t>=t1?1:((t-t0)/(t1-t0))**2;
function arrive(cx,t,t0,t1,x,w){if(t>=t0&&t<t1){if((t-t0)%3===0){FS('rumble',.6);cx.shake=mx(cx.shake||0,5)}for(let i=0;i<3;i++)cx.P.add(x+U(-w,w),GY,U(-3,3),U(-6,-2),U(2,5),[90,80,70])}if(t===t1){FS('slam');cx.shake=mx(cx.shake||0,12);smoke(cx.P,x,GY-6,6,[120,110,100],60)}}
function leave(cx,t,t0,t1,x,w){if(t>=t0&&t<t1){if((t-t0)%4===0)FS('rumble',.5);for(let i=0;i<2;i++)cx.P.add(x+U(-w,w),GY,U(-3,3),U(-5,-2),U(2,4),[90,80,70])}}
/* blood running down a surface from points: list of [x,y,width,speed,phase] started at t0 */
function streaks(c,list,t,t0,maxY=GY){if(!list||t<t0)return;const e=t-t0;c.fn(g=>{g.save();g.lineCap='round';for(const[x,y,w,sp,ph]of list){const L=mn(maxY-y,e*12*sp);if(L<=0)continue;g.beginPath();g.moveTo(x,y);for(let v=0;v<=L;v+=8)g.lineTo(x+Math.sin(v*.05+ph)*3,y+v);
  g.strokeStyle='rgba(70,0,6,.9)';g.lineWidth=w+2;g.stroke();g.strokeStyle='#8e0a16';g.lineWidth=w;g.stroke();g.strokeStyle='rgba(255,90,90,.3)';g.lineWidth=1;g.stroke()}g.restore()})}
const mkStreaks=(n,x0,x1,y0,y1)=>[...Array(n)].map(()=>[U(x0,x1),U(y0,y1),U(2.5,5.5),U(.6,1.4),U(0,6)]);
function chainStrip(c,x,y0,y1,w){const L=propH('hook',w*560/85);if(!L||y1<=y0)return;const seg=PC('hook',w*560/85,0,.12,1,.5);if(!seg)return;const sh=seg.height;c.fn(g=>{g.save();g.beginPath();g.rect(x-w,y0,w*2,y1-y0);g.clip();for(let y=y1-sh;y>y0-sh;y-=sh)g.drawImage(seg,x-seg.width/2,y);g.restore()})}
function soak(cx,k=.55){mapB(cx,im=>lumMix(im,[140,8,18],k,.6))}
function punct(cx,pts,r=10,rim=1.4){const out=[];for(const[x,y]of pts){holeB(cx,x,y,r*U(.8,1.2),r*U(.8,1.2),x+y,rim);out.push([x,y])}return out}
function holeDrips(cx,H,t,every=4){if(H)for(const[x,y]of H)if((t+fl(x))%every===0)cx.P.add(x,y+6,U(-.4,.4),U(.5,1.5),U(1.6,2.8))}
function meatOut(cx,x,y,vx,n=3){for(let i=0;i<n;i++)cx.P.add(x+U(-6,6),y+U(-4,4),vx+U(-1,1),U(-1,1),U(3,6),[U(110,170),U(10,30),U(20,35)]);if(U(0,1)<.35){const im=gp(['meat1','meat2','meat3'][RI(0,2)],U(.35,.55));if(im)cx.P.add(x,y,vx*.6,U(-2,0),0,null,{img:im,vr:U(-6,6),gp:1})}}

/* ---------- iron maiden variants (788-793) ---------- */
function maidenRun(cx,t,c,d,cfg){const S=cx.st,X0=tX(cx),A=AN(cx),X=X0+(cfg.kick?70:0),Hs=(GY-A.top)*1.24,sh=propH('im_shell',Hs),cl=propH('im_closed',Hs*1.01),dL=propH('im_doorL',Hs*.99),dR=propH('im_doorR',Hs*.99);if(!sh||!cl||!dL||!dR){drawB(cx,c,t);return}
  if(t===0){moves(cx,cfg.mv||[[2,12,'special'],[18,10,'special']],'win',62);S.st=mkStreaks(8,-4,4,0,0)}const Ws=sh.width,top=GY+6-Hs,y0=top+riseK(t,0,12)*Hs,hxL=X-Ws*.46,hxR=X+Ws*.46,dw=dL.width,half=Ws*.48;
  arrive(cx,t,0,12,X,Ws*.6);if(t===6)FS('scream',1);
  if(cfg.kick){if(t>=16&&t<22){moveB(cx,(X-X0)/6,0);if(t===16){FS('punch');phit(cx,X0,A.y(.4),30,['punch'],10)}}}
  let kc=0,ci=-1;for(const[i,[c0,c1,o0,o1]]of cfg.cyc.entries()){if(t>=c0&&t<c1){kc=(t-c0)/(c1-c0);ci=i}else if(t>=c1&&t<o0){kc=1;ci=i}else if(t>=o0&&t<o1){kc=1-(t-o0)/(o1-o0);ci=i}}
  const jit=cfg.shake&&t>=cfg.shake[0]&&t<cfg.shake[1]?U(-4,4):0,clipF=()=>c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3006);g.clip()}),unclip=()=>c.fn(g=>g.restore());
  floorShadow(c,X,Ws*.9,.55);clipF();put(c,sh,X-Ws/2+jit,y0);unclip();
  const lastO=cfg.cyc[cfg.cyc.length-1][3];if(kc<1&&!S.gone)drawB(cx,c,t,(kc>0&&kc<1)||cfg.slow&&kc>0?1.5:0);
  clipF();for(const[side,im,hx]of[[-1,dL,hxL],[1,dR,hxR]]){if(kc<.5)hingeDraw(c,im,hx+jit,y0+Hs*.01,dw,1-kc*2,side<0);else hingeDraw(c,halfOf(cl,side),hx+jit,y0,half,(kc-.5)*2,side>0)}unclip();
  for(const[i,[c0,c1,o0]]of cfg.cyc.entries()){
    if(t===c1){FS('slam');FS('crush');FS(i?'bone':'gut');cx.shake=20;cx._flash=1;for(let k=0;k<22;k++)cx.P.add(X+U(-3,3),top+Hs*U(.15,.9),(U(0,1)<.5?-1:1)*U(2,6),U(-3,1),U(1.2,2.6));S.st=mkStreaks(7+i*3,-4,4,top+Hs*.12,top+Hs*.7).map(s=>(s[0]+=X,s));S.st0=t}
    if(t>c1&&t<o0){if(t%5===0)FS(t%10?'squelch':'gurgle',.7);if(t%3===0)cx.P.add(X+U(-2,2),GY-U(2,10),U(-.4,.4),U(0,1),U(1.5,3));if(cfg.shake&&t>=cfg.shake[0]&&t<cfg.shake[1]&&t%4===0){FS('bash',.6);cx.shake=8;cx.P.add(X,top+Hs*U(.2,.8),U(-5,5),U(-3,0),U(2,4))}}
    if(t===o0-1){const sp=[.13,.2,.34,.4,.5,.55,.68,.74,.84,.89];const H=[];for(const f of sp)for(const s of[-1,1]){const y=top+Hs*f;if(y>A.top+10&&y<GY-10)H.push([X+s*Ws*U(.08,.2),y])}S.h=(S.h||[]).concat(punct(cx,H,i?11:9,1.4));soak(cx,i?.65:.5);
      if(cfg.end==='skel'&&i===cfg.cyc.length-1){S.gone=1;S.sk=skelArt(cx)}if(cfg.end==='pieces'&&i===cfg.cyc.length-1){for(const f of[.2,.4,.6,.8])cutH(cx,f,U(-.05,.05),0,7);cutV(cx,0,.04,7)}if(cfg.end==='mash'&&i===cfg.cyc.length-1)scaleB(BD(cx),.62,1,X0+(cfg.kick?X-X0:0),GY)}}
  if(S.st0!=null&&kc>=1)streaks(c,S.st,t,S.st0);
  if(t>=lastO-8&&t<lastO+10)holeDrips(cx,S.h,t);if(t===lastO-8)FS('ripslow',.8);
  if(S.sk&&t>=lastO-8){const sk=S.sk,u=t-(lastO-8);if(u<16)put(c,sk[0],sk[1]+(cfg.kick?X-X0:0),sk[2]);if(u===16){chunkz(cx.P,sk[0],sk[1]+(cfg.kick?X-X0:0),sk[2],36,6,8);FS('bone');FS('crush');for(const nm of['meat1','meat2','guts'])cx.P.add(X,A.y(.5),U(-4,-1),U(-3,0),0,null,{img:gp(nm,.8),vr:U(-8,8),gp:1})}}
  if(cfg.end==='pieces'&&t===lastO){fly(cx,BD(cx).slice(),p=>U(-6,-1),p=>U(-5,-1),p=>U(-12,12));FS('gut');FS('splatbig')}
  if((cfg.end==='fall'||cfg.end==='mash')&&t===lastO+2){cx.st.fall=[lastO+3,-1,.011];FS('fall')}
  if(t>cfg.cyc[0][1])pool(d,X,t,cfg.cyc[0][1],Ws*.7,3,200)}
const m_maidenmince=(cx,t,c,d)=>maidenRun(cx,t,c,d,{cyc:[[18,26,50,58]],shake:[32,44],end:'pieces'});
/* ---------- guillotine (794-797): standing, neck in the lunette, blade in the grooves ---------- */
function guil(cx,t,c,d,cfg){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Hg=fh*1.55,fr=propH('gu_frame',Hg);if(!fr){drawB(cx,c,t);return}const Wf=fr.width,ow=Wf*.48,lw=Wf*.8,lh=lw*183/306,bw=ow*1.06,bh=bw*337/176*.58;
  if(t===0){moves(cx,cfg.mv||[[2,12,'special']]);S.hd=null}const rk=riseK(t,0,12),sk=sinkK(t,cfg.sink||64,(cfg.sink||64)+12),dy=(rk+sk)*Hg,top=GY+4-Hg+dy,ny=nY(cx),ly=ny-lh*.12+dy;
  arrive(cx,t,0,12,X,Wf*.6);if(t===8)FS('scream',1);leave(cx,t,cfg.sink||64,(cfg.sink||64)+12,X,Wf*.6);
  /* basket on the floor in front, to the winner's side */
  const bx=X-Wf*.62,bsk=propW('gu_basket',lw*.62);if(cfg.basket!==false&&bsk)PD(c,'gu_basket',bx,GY+4,0,{w:lw*.62});
  floorShadow(c,X,Wf*.8,.5);PD(c,'gu_frame',X,top+Hg,Hg);
  /* blade: rests under the top beam, drops along the grooves */
  const yT=top+Hg*.085,yStop=ly+lh*.06-bh*.98;let by=yT;for(const[t0,t1,to]of cfg.drops){if(t>=t0&&t<t1){const u=(t-t0)/(t1-t0);by=yT+(to-yT)*(cfg.slow?u:u*u)}if(t>=t1)by=to}
  const by2=cfg.lift&&t>=cfg.lift[0]&&t<cfg.lift[1]?by-(by-yT)*clamp((t-cfg.lift[0])/(cfg.lift[1]-cfg.lift[0]),0,1):by;
  if(!S.hd||true)drawB(cx,c,t);
  const dropped=cfg.drops.some(([t0])=>t>=t0);img(c,PC('gu_blade',bw*337/176,0,.42,1,1),X-bw/2,dropped?(cfg.lift&&t>=cfg.lift[0]&&t<cfg.lift[1]?by2:by)+sk*Hg:yT,bw,bh);
  img(c,propW('gu_lunette',lw),X-lw/2,ly,lw,lh);
  /* head into the basket, or flying */
  if(S.hd){const p=S.hd,u=clamp((t-S.t0)/(cfg.fly?18:12),0,1);if(cfg.fly){const x=p.cx+(-260)*u,y=p.cy-140*Math.sin(u*PI)+(GY-30-p.cy)*u;if(u<1)held(c,p,x,y,u*8);else if(!S.fl){S.fl=1;cx.P.add(x,y,-3,0,0,null,{img:p.im,vr:-6});FS('bone',.6)}}
    else{const x=p.cx+(bx-p.cx)*u,y=p.cy+(GY-lw*.45-p.cy)*u-90*Math.sin(u*PI);if(u<1){held(c,p,x,y,u*4);if(bsk)PD(c,'gu_basket',bx,GY+4,0,{w:lw*.62})}else if(!S.in){S.in=1;FS('splat',.7);bloodburst(cx.P,bx,GY-lw*.3,20,3,4)}}}
  if(cfg.onCut)cfg.onCut(t)}
function guilCut(cx,t,T){const S=cx.st,A=AN(cx),X=tX(cx);if(t===T){const{top}=headOf(cx);S.hd=take(cx,top)[0];S.t0=t;FS('chop');FS('decap');cx.shake=16;cx._flash=1;jet(cx,X,A.ny+4,16);for(let i=0;i<18;i++)cx.P.add(X+U(-20,20),A.ny,U(-4,4),U(-6,0),U(1.5,3))}if(t>T&&t<T+30&&t%7===0)jet(cx,X,A.ny+4,12)}
/* simpler explicit versions: target y is computed inside guil from cfg.drops "to" values, so pass a function */
function guilMove(cx,t,c,d,o){const fh=FH(cx),Hg=fh*1.55,fr=propH('gu_frame',Hg);if(!fr){drawB(cx,c,t);return}const lw=fr.width*.8,lh=lw*183/306,ly=nY(cx)-lh*.12,bw=fr.width*.48*1.06,bh=bw*337/176*.58,yStop=ly+lh*.22-bh,yHalf=yStop-bh*.3;
  guil(cx,t,c,d,{mv:o.mv,drops:o.drops.map(([a,b,k])=>[a,b,k==='half'?yHalf:yStop]),lift:o.lift,slow:o.slow,fly:o.fly,basket:!o.fly,sink:o.sink});
  for(const T of o.cutT)guilCut(cx,t,T);if(o.nick&&t===o.nick){FS('chop');FS('scream',1);cx.shake=10;holeB(cx,hX(cx),nY(cx)+4,14,6,3,1.3);for(let i=0;i<14;i++)cx.P.add(hX(cx),nY(cx),U(-4,4),U(-5,0),U(1.5,3))}if(o.nick&&t>o.nick&&t<o.cutT[0]&&t%3===0)drip(cx,hX(cx),nY(cx)+8,1,0);
  if(t===(o.sink||64)+4){cx.st.fall=[(o.sink||64)+4,1,.012];FS('fall')}endPool(cx,d,t,o.cutT[0])}
const m_guil1=(cx,t,c,d)=>guilMove(cx,t,c,d,{drops:[[24,28]],cutT:[28]});
const m_guil3=(cx,t,c,d)=>guilMove(cx,t,c,d,{mv:[[2,10,'special'],[18,10,'kick',60]],drops:[[23,27]],cutT:[27],fly:1});
/* ---------- hydraulic press (798-803): rises out of the floor around him, ram comes down in front ---------- */
function press(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Hp=fh*2,fr=propH('pr_frame',Hp);if(!fr){drawB(cx,c,t);return}const Wf=fr.width,ow=Wf*.42,rw=ow*1.08,rh=rw*517/227,ram=o.spike?'pr_spikeram':'pr_ram';
  if(t===0){moves(cx,o.mv||[[2,12,'special'],[16,10,'special']]);S.fl=1}const sk=sinkK(t,o.sink||66,(o.sink||66)+12),dy=(riseK(t,0,12)+sk)*Hp,fb=GY+Hp*.12+dy,ftop=fb-Hp,openTop=ftop+Hp*.33,plat=ftop+Hp*.3;
  arrive(cx,t,0,12,X,Wf*.6);leave(cx,t,o.sink||66,(o.sink||66)+12,X,Wf*.6);if(t===8)FS('scream',1);
  /* ram bottom position over time */
  const rb0=openTop+rh*.02;let rb=rb0;for(const[t0,t1,to]of o.path){const tgt=to==='top'?rb0:to<=1.5?GY-fh*to:to;if(t>=t0&&t<t1){const u=(t-t0)/(t1-t0);rb=(S.rb!=null?S.rb:rb0)+(tgt-(S.rb!=null?S.rb:rb0))*(o.ease==='lin'?u:u*u);if(t===t1-1)S.rbN=tgt}if(t>=t1&&t1>(S.lt||-1)){S.lt=t1;S.rb=tgt}}
  if(S.rb!=null&&!o.path.some(([t0,t1])=>t>=t0&&t<t1))rb=S.rb;const tipY=rb+(o.spike?rh*.12:0);
  floorShadow(c,X,Wf*.7,.5);PD(c,'pr_frame',X,fb,Hp);
  const contact=o.spike?rb-rh*.6*.42:rb;let smashing=false;if(o.squash!==false&&!S.lifted&&t>=12&&sk===0){const sy=mn(S.msy||1,clamp((GY-contact)/fh,.1,1));S.msy=sy;if(sy<.995)S.sm=1}if(S.sm&&o.squash!==false&&!S.lifted){const sy=S.msy;smashing=true;smashDraw(c,cx,sy,t);if(sk===0){if(rb>A.top&&sy>.13&&t%2===0){for(const s of[-1,1])cx.P.add(X+s*tW(cx)*(1+(1-sy)*1.3),GY-fh*sy*U(.2,.8),s*U(2,6),U(-3,1),U(1.4,2.8));if(t%4===0)FS(t%8?'bone':'squelch',.6)}}}
  if(!S.hide&&!smashing)drawB(cx,c,t,t>(o.path[0]||[99])[0]&&rb>A.top?1:0);
  /* rod stretched from the platen to the block, then the block */
  const blk=PC(ram,rh,0,.4,1,o.spike?1:1),rod=PC(ram,rh,.41,0,.58,.38),bh=blk?blk.height:0,bTop=rb-bh;
  if(rod)img(c,rod,X-rod.width/2,plat+dy*0,rod.width,mx(1,bTop-plat),true);if(blk)img(c,blk,X-blk.width/2,bTop,blk.width,bh,true);
  if(o.on)o.on(t,rb,bTop,bh,dy)}
function smashDraw(c,cx,sy,t){const X=tX(cx),fh=FH(cx),k=1-sy,pw=1-.55*k,lvl=mn(4,fl(k*5));for(const p of BD(cx)){if(!p._sq)p._sq=[];let im=p._sq[lvl];if(!im)im=p._sq[lvl]=lvl?lumMix(p.im,[150,8,18],lvl*.13,.62):p.im;
  const N=30,W0=p.im.width,H0=p.im.height,Y=y=>{const u=clamp((GY-y)/fh,0,1.2);return GY-fh*sy*Math.pow(u,pw)};
  c.fn(g=>{g.save();for(let i=0;i<N;i++){const sy0=H0*i/N,sy1=H0*(i+1)/N,wy0=p.y+sy0,wy1=p.y+sy1,dy0=Y(wy0),dy1=Y(wy1),u=clamp((GY-(wy0+wy1)/2)/fh,0,1),wx=1+k*(1.25*Math.sin(u*PI)+.35),cr=k*Math.sin(u*19+p.x*.01)*9;
    const dx0=X+(p.x-X)*wx+cr;g.drawImage(im,0,sy0,W0,sy1-sy0,dx0,dy0,W0*wx,mx(.6,dy1-dy0)+.6)}g.restore()})}}
function crushFX(cx,t,X,y,k){cx.shake=mx(cx.shake||0,16+k*4);for(const s of[-1,1])for(const nm of['guts','meat1']){const im=gp(nm,.7,s>0);if(im)cx.P.add(X+s*U(40,70),GY-14,s*U(2,5),U(-3,-1),0,null,{img:im,vr:s*U(2,6),gp:1})}FS('crush');FS('bone');FS('splatbig');for(const s of[-1,1])for(let i=0;i<24;i++)cx.P.add(X+s*U(20,60),y+U(-6,6),s*U(6,15),U(-6,1),U(1.6,3.4));for(let i=0;i<4;i++){const im=gp(['bone1','bone2','bone3','meat1','meat2'][i],.6);if(im)cx.P.add(X+U(-50,50),y,U(-9,9),U(-9,-3),0,null,{img:im,vr:U(-20,20),gp:1})}}
function m_press1(cx,t,c,d){const X=tX(cx);press(cx,t,c,d,{path:[[16,28,.6],[28,42,.1],[52,62,'top']],on:(t,rb)=>{if(t>16&&t<36&&t%3===0)FS(t<30?'grind':'bone',.6);if(t===42)crushFX(cx,t,X,GY-20,1);if(t>42)holeDrips(cx,[[X-50,GY-10],[X+50,GY-10]],t,3)}});endPool(cx,d,t,30)}
function m_press4(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);press(cx,t,c,d,{path:[[16,24,.86],[24,30,.86],[30,44,.1],[54,62,'top']],squash:true,on:(t,rb)=>{if(t===24){const{top}=headOf(cx);take(cx,top);for(const nm of['skull','brain','eye1','eye2','jaw']){const im=gp(nm,.8);if(im)cx.P.add(hX(cx),A.hy,U(-10,10),U(-14,-4),0,null,{img:im,vr:U(-20,20),gp:1})}phit(cx,hX(cx),A.hy,80,['explode','crush'],16,1);jet(cx,X,A.ny+6,14)}if(t===44)crushFX(cx,t,X,GY-18,1)}});endPool(cx,d,t,26)}
/* ---------- spike walls (804-808): two spiked walls rise and slide in; spikes pass through him ---------- */
function g0open(o,t){return o.path.some(([t0,t1,to])=>to==='open'&&t>=t0)}
function walls(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Hw=fh*1.25,wR=propH('sw_R',Hw),wL=propH('sw_L',Hw);if(!wR||!wL){drawB(cx,c,t);return}const ww=wR.width,reach=ww*.62,bodyHalf=tW(cx)*1.1;
  if(t===0){moves(cx,o.mv||[[2,12,'special']]);S.g=null}const open=bodyHalf+reach+30,shut=tW(cx)*.55;let gap=open;
  for(const[t0,t1,to]of o.path){const tg=to==='open'?open:to==='shut'?shut:to;if(t>=t0&&t<t1){const u=(t-t0)/(t1-t0);gap=(S.g0!=null?S.g0:open)+(tg-(S.g0!=null?S.g0:open))*(o.ease==='lin'?u:u*u)}if(t>=t1&&t1>(S.lt||-1)){S.lt=t1;S.g0=tg}}
  if(S.g0!=null&&!o.path.some(([t0,t1])=>t>=t0&&t<t1))gap=S.g0;const dy=(riseK(t,0,12)+sinkK(t,o.sink||66,(o.sink||66)+12))*Hw,yb=GY+6+dy;
  arrive(cx,t,0,12,X,open+ww);leave(cx,t,o.sink||66,(o.sink||66)+12,X,open+ww);if(t===8)FS('scream',1);
  const lx=X-gap,rx=X+gap,sx=clamp((gap-reach*.2)/bodyHalf,.3,1);if(S.h&&!o.noStick&&!o.oneSide&&!S.off&&!S.loose&&g0open(o,t)){/* he stays skewered on the right wall: hangs with the spike tips sticking out of his front */const tgt=rx-reach+38+tW(cx)*.95,cur=tX(cx)+(S.carry||0),dv=(tgt-cur)*.35;moveB(cx,dv,0);S.carry=(S.carry||0)+dv}else if(S.h&&!o.oneSide&&!S.off&&!S.loose){if(S.prx!=null&&rx!==S.prx){const dv=rx-S.prx;moveB(cx,dv,0);S.carry=(S.carry||0)+dv}}S.prx=rx;if(!o.noSquash&&!S.off){const cs=S.carry?mx(sx,mn(1,(S.cs||sx)+.04)):sx;S.cs=cs;if(cs<1)scaleB(BD(cx),cs,1,X+(S.carry||0)+(S.carry?tW(cx)*.5:0),GY)}
  floorShadow(c,lx-ww*.3,ww*.6,.45);floorShadow(c,rx+ww*.3,ww*.6,.45);if(!o.oneSide||o.oneSide<0)PD(c,'sw_R',lx-ww*.28+ww/2,yb,Hw);if(!o.oneSide||o.oneSide>0)PD(c,'sw_L',rx+ww*.28-ww/2,yb,Hw);
  /* he hangs on the right wall's spikes only: the left wall's spikes stay behind him */
  const fr=PC('sw_R',Hw,.27,0,1,1),fl_=PC('sw_L',Hw,0,0,.73,1);
  S.rowY=SW_ROWS.map(f=>yb-Hw+f*Hw);const stuck=S.h&&!S.off&&!S.loose;if(stuck&&g0open(o,t))S.slump=mn(14,(S.slump||0)+.5);if(stuck&&S.slump){moveB(cx,0,S.slump-(S.slumped||0));S.slumped=S.slump}
  drawB(cx,c,t,gap<bodyHalf+reach&&gap>shut?1:0);
  if(stuck&&fl_){const wx=rx+ww*.28-ww,wy=yb-Hw,bh=Hw*.02;c.fn(g=>{g.save();for(const y of S.rowY){const ex=edgeX(cx,y);if(ex==null)continue;g.save();g.beginPath();g.rect(-4000,y-bh,ex+10+4000,bh*2);g.clip();g.drawImage(fl_,wx,wy);g.restore();
      /* torn exit wound where the spike comes out, blood smeared along the shaft */
      g.fillStyle='rgba(60,0,6,.8)';g.beginPath();g.ellipse(ex+9,y+1,4.5,6,0,0,7);g.fill();
      }g.restore()});
    if(t%3===0)for(const y of S.rowY){const ex=edgeX(cx,y);if(ex!=null&&U(0,1)<.5){cx.P.add(ex+4,y+3,U(-.6,.1),U(.2,1),U(1.5,2.8));cx.P.add(ex-U(10,40),y+2,0,U(.3,1),U(1.2,2.2))}}if(t%10===0)FS('gurgle',.45)}
  if(false)if(fr)img(c,fr,lx-ww*.28+ww/2-ww/2+ww*.27,yb-Hw,fr.width,fr.height,true);if((!o.oneSide||o.oneSide>0)&&!S.h)if(fl_)img(c,fl_,rx+ww*.28-ww,yb-Hw,fl_.width,fl_.height,true);
  if(o.on)o.on(t,gap,open,shut)}
const SW_ROWS=[.27,.40,.44,.57,.71,.77];
function edgeRows(cx){return memo7(cx,'edgeL',()=>{const p=pix(cx.L),E=new Int32Array(p.h).fill(-1);for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++)if(p.d[(y*p.w+x)*4+3]>150){E[y]=x;break}return E})}
function edgeX(cx,y){const E=edgeRows(cx),S=cx.st,ry=fl(y-sy0(cx)-(S.slump||0));let e=-1;for(let d=0;d<6&&e<0;d++){e=E[clamp(ry+d,0,E.length-1)];if(e<0)e=E[clamp(ry-d,0,E.length-1)]}if(e<0)return null;let x=sx0(cx)+e+(S.carry||0);const cs=S.cs||1,px=tX(cx)+(S.carry||0)+(S.carry?tW(cx)*.5:0);return px+(x-px)*cs}
function wallHit(cx,t,k=1){const S=cx.st,X=tX(cx),A=AN(cx),pts=[];if(S.rowY&&!S.loose){for(const y of S.rowY){const ex=edgeX(cx,y);if(ex!=null&&y>A.top+8)pts.push([ex+9,y])}}else for(const f of[.12,.25,.38,.5,.62,.75,.88])for(const s of[-1,1])pts.push([X+s*tW(cx)*U(.3,.8),A.y(f)+U(-6,6)]);S.h=(S.h||[]).concat(punct(cx,pts,7+k*2,1.35));soak(cx,.35+k*.15);FS('chop');FS('gut');FS('crush');cx.shake=18;cx._flash=1;S.s=mkStreaks(10,X-tW(cx),X+tW(cx),A.y(.1),A.y(.8));S.s0=t;for(const s of[-1,1])for(let i=0;i<14;i++)cx.P.add(X+s*tW(cx)*.6,A.y(U(.1,.9)),-s*U(1,4),U(-3,1),U(1.3,2.6))}
function m_walls1(cx,t,c,d){walls(cx,t,c,d,{path:[[16,22,'shut'],[46,54,'open']],on:(t,g,op)=>{if(t===22)wallHit(cx,t);if(g<op*.75)streaks(c,cx.st.s,t,cx.st.s0||999);if(t>22&&t<60)holeDrips(cx,cx.st.h,t);if(t===56){cx.st.off=1;for(const p of BD(cx))p.fall=[56,-1,.011];FS('ripslow');FS('fall')}}});endPool(cx,d,t,22)}
function m_walls5(cx,t,c,d){const S=cx.st,X=tX(cx);S.loose=1;walls(cx,t,c,d,{path:[[14,18,'shut'],[18,22,'open'],[22,26,'shut'],[26,30,'open'],[30,34,'shut'],[34,38,'open'],[38,41,'shut'],[52,58,'open']],sink:66,on:(t,g,op)=>{if([18,26,34].includes(t)){wallHit(cx,t,.5);FS('chop')}if(g<op*.75)streaks(c,S.s,t,S.s0||999);if(t===41){wallHit(cx,t,1);for(const f of[.25,.45,.65,.85])cutH(cx,f,U(-.05,.05),0,7);cutV(cx,0,.04,7)}if(t===56){fly(cx,BD(cx).slice(),p=>U(-5,5),p=>U(-5,-1),p=>U(-14,14));FS('gut');FS('splatbig')}}});endPool(cx,d,t,20)}

/* ---------- meat grinder (809-812): rises under him, he sinks into the hopper, meat comes out of the front plate ---------- */
function grinder(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Hg=fh*1.15,gi=propH('grinder',Hg);if(!gi){drawB(cx,c,t);return}const Wg=gi.width,gx=X+(o.side||0);
  if(t===0){moves(cx,o.mv||[[2,12,'special']]);S.lift=0;S.sunk=0}const t1=o.rise||14,dy=(riseK(t,0,t1)+sinkK(t,o.sink||64,(o.sink||64)+12))*Hg,gtop=GY+4-Hg+dy,rim=gtop+Hg*.06;
  arrive(cx,t,0,t1,gx,Wg*.6);leave(cx,t,o.sink||64,(o.sink||64)+12,gx,Wg*.6);
  /* lift him with the hopper (unless he gets thrown in) */
  if(!o.toss&&t<=t1){const want=(GY-rim)*(1-riseK(t,0,t1));if(want>S.lift){moveB(cx,0,-(want-S.lift));S.lift=want}}
  const s0=o.s0||18,s1=o.s1||46;if(t>=s0&&t<s1){const want=(o.ease==='slow'?((t-s0)/(s1-s0)):((t-s0)/(s1-s0))**1.2)*(fh+10);if(want>S.sunk){moveB(cx,0,want-S.sunk);S.sunk=want}if(t%3===0)FS(t%6?'grind':'squelch',.7);cx.shake=mx(cx.shake||0,3)}
  if(t===s0+2)FS('scream',1);
  floorShadow(c,gx,Wg*.7,.5);
  /* body only above the rim */
  if(t>=s1&&!S.gone){S.gone=1;take(cx,BD(cx).slice())}if(!S.gone){c.fn(g=>{g.save();g.beginPath();g.rect(-4000,-4000,9000,rim+4000);g.clip()});drawB(cx,c,t,t>=s0&&t<s1?1.5:0);c.fn(g=>g.restore())}
  PD(c,'grinder',gx,gtop+Hg,Hg);
  /* meat out of the plate at the front */
  const ox=gx,oy=gtop+Hg*.58;if(t>=s0+3&&t<s1+10){meatOut(cx,ox+Wg*.1,oy,-U(1,3),2);if(t%2===0)cx.P.add(ox,oy,U(-2,2),U(0,2),U(2,4));if(t%3===0)FS('squelch',.5)}if(o.on)o.on(t,rim,gtop,ox,oy)}
function m_grind1(cx,t,c,d){grinder(cx,t,c,d,{});endPool(cx,d,t,22,tX(cx)+20)}
function m_grind3(cx,t,c,d){grinder(cx,t,c,d,{s0:18,s1:54,sink:70,on:(t,rim,gt,ox,oy)=>{if(t>=30&&t<36){FS('bone');cx.shake=8;for(let i=0;i<4;i++)cx.P.add(ox,oy-40,U(-3,3),U(-6,-2),2,[255,210,120],{life:12,kind:'spark'})}if(t===36){for(let i=0;i<5;i++){const im=gp(['bone1','bone2','bone3','skull','pelvis'][i],.6);if(im)cx.P.add(ox,oy,-U(6,11),U(-9,-3),0,null,{img:im,vr:U(-20,20),gp:1})}FS('splatbig');FS('crush')}}});endPool(cx,d,t,22,tX(cx)+20)}
/* ---------- molten crucible (813-815): lowered on its chain, tipped, pours onto him ---------- */
/* a thick stream of molten metal: white-hot core, orange body, dark cooling crust flecks, glow around it */
function lavaStream(c,x0,y0,x1,y1,t,w=20,k=1){if(k<=0||y1<=y0)return;c.fn(g=>{g.save();const N=26,pts=[];for(let i=0;i<=N;i++){const u=i/N,x=x0+(x1-x0)*u+Math.sin(u*9+t*.7)*2.5*u,y=y0+(y1-y0)*u,ww=w*k*(1-.3*u)*(1+.12*Math.sin(u*17-t*1.3));pts.push([x,y,ww])}
  const shape=s=>{g.beginPath();pts.forEach(([x,y,ww],i)=>i?g.lineTo(x-ww*s/2,y):g.moveTo(x-ww*s/2,y));for(let i=pts.length-1;i>=0;i--){const[x,y,ww]=pts[i];g.lineTo(x+ww*s/2,y)}g.closePath()};
  g.globalCompositeOperation='lighter';g.shadowColor='rgba(255,120,20,.9)';g.shadowBlur=28;shape(1.5);g.fillStyle='rgba(200,50,0,.45)';g.fill();g.shadowBlur=0;
  g.globalCompositeOperation='source-over';shape(1);const gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,'#ffb030');gr.addColorStop(.5,'#ff8a14');gr.addColorStop(1,'#ff6a00');g.fillStyle=gr;g.fill();
  g.globalCompositeOperation='lighter';shape(.45);g.fillStyle='rgba(255,245,190,.95)';g.fill();shape(.18);g.fillStyle='rgba(255,255,240,.9)';g.fill();
  g.globalCompositeOperation='source-over';g.fillStyle='rgba(90,25,5,.55)';for(let i=0;i<9;i++){const u=((i*.137+t*.08)%1),p=pts[fl(u*N)];g.beginPath();g.ellipse(p[0]+Math.sin(i*3.1)*p[2]*.3,p[1],p[2]*.12,p[2]*.28,0,0,7);g.fill()}g.restore()})}
function crucible(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Hc=fh*.6,ci=propH('crucible',Hc);if(!ci){drawB(cx,c,t);return}const Wc=ci.width,tx_=hX(cx),hang=mx(118,A.top-Hc*1.05);
  if(t===0)moves(cx,o.mv||[[2,12,'special']]);const tilt=1.0,ang=t<16?0:t<24?(t-16)/8*tilt:t<(o.back||44)?tilt:t<(o.back||44)+8?tilt*(1-(t-(o.back||44))/8):0;
  /* the bucket hangs right over his head: pivot on the bail just left of him so the spout swings over the top of his head */
  const cdx=Wc*.47,cdy=-Hc*.04,pivx0=tx_-(cdx*Math.cos(tilt)-cdy*Math.sin(tilt)),dn=t<14?(1-(1-t/14)**2):1,up=t>=(o.up||58)?((t-(o.up||58))/12)**2:0,cy_=-Hc-60+(hang+Hc+60)*dn-(hang+Hc+120)*up,pivy=cy_+Hc*.5,pivx=pivx0;
  if(t<14&&t%4===0)FS('rumble',.5);if(t===8)FS('scream',1);
  const lx=cdx,ly=cdy,spx=pivx+lx*Math.cos(ang)-ly*Math.sin(ang),spy=pivy+lx*Math.sin(ang)+ly*Math.cos(ang);
  const k=ang>.8?mn(1,(ang-.8)/.25):0,endY=o.head?A.top+6:(S.flowY=mn(GY,(S.flowY||A.top)+(k>0?9:0)));
  if(k>0){lavaStream(c,spx,spy,tx_+U(-1,1),A.top+4,t,o.head?16:22,k);if(t%3===0){FS('sizzle',.7)}for(let i=0;i<3;i++)cx.P.add(tx_+U(-12,12),A.top+U(0,10),U(-5,5),U(-6,-1),U(1.5,3),[255,U(140,220),40],{life:RI(10,22),kind:'spark'});if(t%2===0)smoke(cx.P,tx_+U(-25,25),A.top-10,1,[150,140,130],50);if(t%3===0)cx.P.add(spx+U(-6,6),spy+U(5,40),U(-1,1),U(1,3),U(2,4),[255,U(120,180),30],{life:RI(16,30),kind:'spark'})
    }
  const top=PC('crucible',Hc,0,0,1,.42),bot=PC('crucible',Hc,0,.42,1,1);chainStrip(c,pivx+Wc*.0,-60,cy_+Hc*.02,Wc*.12);if(top)img(c,top,pivx-Wc/2,cy_,Wc,top.height,false,ang*.25,pivx,pivy);if(bot)img(c,bot,pivx-Wc/2,cy_+Hc*.42,Wc,bot.height,false,ang,pivx,pivy);if(o.on)o.on(t,k>0)}
function moltenPool(c,x,w,k){if(k<=0)return;c.fn(g=>{g.save();g.globalCompositeOperation='lighter';const gr=g.createRadialGradient(x,GY+4,2,x,GY+4,w*k);gr.addColorStop(0,'rgba(255,230,140,.9)');gr.addColorStop(.5,'rgba(255,110,20,.75)');gr.addColorStop(1,'rgba(120,20,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,GY+4,w*k,w*k*.16,0,0,7);g.fill();g.restore()})}
/* molten metal: the body glows where it is hit, sags and melts down, then the remains collapse into a smoking ash heap */
function meltAsh(c,cx,t,t0,t1,t2,o={}){const X=tX(cx),A=AN(cx),fh=FH(cx),gl=memo7(cx,'mglow',()=>lumMix(cx.L,[255,120,20],.85,.75)),ch=memo7(cx,'mchar',()=>lumMix(cx.L,[70,40,25],.9,.45)),ash=ashOf(cx,[128,122,116]);
  /* t0..t1: glow creeps down from the top (or the head only); t1..t2: the glowing body sags and darkens; then it crumbles to ash */
  if(t<t0){drawB(cx,c,t);return}
  if(t<t1){const k=(t-t0)/(t1-t0),line=A.top+(GY-A.top)*k*(o.head?.25:1);put(c,cx.L,sx0(cx),sy0(cx));c.fn(g=>{g.save();g.beginPath();g.rect(-4000,-4000,9000,line+4000);g.clip();g.drawImage(gl,sx0(cx),sy0(cx));g.restore()});if(t%4===0)FS('burn',.6);if(t%2===0)ember(cx,X+U(-40,40),line,1);return}
  if(t<t2){const k=(t-t1)/(t2-t1),sy=1-k*.55,sx=1+k*.35;c.fn(g=>{g.save();g.translate(X,GY);g.scale(sx,sy);g.drawImage(k<.5?gl:ch,sx0(cx)-X,sy0(cx)-GY);g.globalAlpha=k<.5?k*2:1-(k-.5)*2;g.drawImage(k<.5?ch:gl,sx0(cx)-X,sy0(cx)-GY);g.restore()});
    if(t%2===0){cx.P.add(X+U(-50,50),GY-fh*sy*U(.1,.9),U(-.4,.4),U(1,3),U(2,4),[255,U(100,170),30],{life:RI(14,26),kind:'spark'});smoke(cx.P,X+U(-40,40),GY-fh*sy*U(.4,1),1,[110,104,98],50)}if(t%5===0)FS('sizzle',.6);if(t===t1){FS('fireburst');FS('scream',.8)}return}
  const u=t-t2;if(u===0){FS('crush');FS('wsoft');cx._flash=1;ashFlakes(cx,50)}crumble(cx,c,ash,sx0(cx),sy0(cx)+fh*.25,u,30,[128,122,116],'mlt');ashHeap(c,cx,clamp(u/16,0,1));if(u<30&&u%2===0){ashFlakes(cx,4);smoke(cx.P,X+U(-40,40),GY-U(10,60),1,[120,115,110],60)}}
function m_molten1(cx,t,c,d){const X=tX(cx),fh=FH(cx);meltAsh(c,cx,t,20,40,54);moltenPool(c,X,fh*.45,clamp((t-24)/20,0,1)*(t>60?1-(t-60)/30:1));crucible(cx,t,c,d,{})}
function m_molten2(cx,t,c,d){const X=tX(cx),fh=FH(cx);meltAsh(c,cx,t,20,36,50,{head:1});moltenPool(c,X,fh*.3,clamp((t-24)/20,0,1)*(t>60?1-(t-60)/30:1));crucible(cx,t,c,d,{head:1,back:40,up:54})}
/* ---------- meat hook (816-819): lowered on its chain, hooks him, lifts him; whatever stays on the hook leaves upward ---------- */
function hookRun(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Hh=fh*1.05,hk=propH('hook',Hh);if(!hk){drawB(cx,c,t);return}const Wh=hk.width,catchY=o.y(A),hx=X-Wh*.05;
  if(t===0){moves(cx,o.mv||[[2,12,'special']]);S.ly=0}const yb0=catchY+Hh*.05,yb=t<12?-40+(yb0+40)*(1-(1-t/12)**2):yb0-(o.lift?o.lift(t):0)-(t>=(o.out||60)?((t-(o.out||60))**2)*3:0);
  if(t<12&&t%4===0)FS('rumble',.4);if(t===12){FS('chop');FS('squelch');FS('scream',1);cx.shake=12;phit(cx,hX(cx),catchY,40,['gut'],10);S.h=punct(cx,[[hX(cx),catchY]],9,1.4)}
  const lifted=(o.lift?o.lift(t):0);if(!S.drop&&t>12){const dv=lifted-S.ly;if(dv)moveB(cx,0,-dv);S.ly=lifted}
  if(t>12&&!S.drop)holeDrips(cx,S.h,t,2);drawB(cx,c,t,t>12&&!S.drop?1.5:0);chainStrip(c,hx+Wh*.0,-60,yb-Hh+2,Wh*.6);PD(c,'hook',hx,yb,Hh,{clip:false});
  if(S.trophy){held(c,S.trophy,hx+Wh*.1,yb-Hh*.06,Math.sin(t*.3)*.2);drip(cx,hx,yb,2,t)}if(o.on)o.on(t,yb)}
function hookDrop(cx,t){const S=cx.st,X=tX(cx);S.drop=1;S.fallV=0;FS('ripslow');cx.st.fall=null}
function hookFall(cx,t,T){const S=cx.st;if(S.drop&&t>T){const B=BD(cx),bot=B.reduce((m,p)=>mx(m,p.y+p.im.height),0),v=mn((t-T)*2.2,GY-bot);if(v>0)moveB(cx,0,v);else if(!S.landed){S.landed=1;FS('fall');FS('splatbig');cx.shake=12;bloodburst(cx.P,tX(cx),GY-20,60,6,6);cx.st.fall=[t+1,-1,.014]}}}
function m_hook2(cx,t,c,d){const S=cx.st;hookRun(cx,t,c,d,{y:A=>cY(cx),lift:t=>t<16?0:t<28?(t-16)*6:72,on:(t)=>{if(t===36){const im=gp('ribcage',.9);S.trophy=im?{im}:null;holeB(cx,tX(cx),cY(cx)+10,tW(cx)*.8,34,4,1.35);phit(cx,tX(cx),cY(cx),130,['rip','bone','gut'],16,1);hookDrop(cx,t)}hookFall(cx,t,36)}});endPool(cx,d,t,30)}
function m_hook3(cx,t,c,d){const S=cx.st,A=AN(cx);hookRun(cx,t,c,d,{y:A=>A.y(.45),lift:t=>t<16?0:t<28?(t-16)*6:72,on:(t,yb)=>{if(t===30){holeB(cx,tX(cx),A.y(.5)-72,tW(cx)*.7,30,5,1.3);for(const nm of['guts','liver','meat1','meat2','heart']){const im=gp(nm,.9);if(im)cx.P.add(tX(cx)+U(-12,12),A.y(.5)-60,U(-2,2),U(-2,1),0,null,{img:im,vr:U(-8,8),gp:1})}phit(cx,tX(cx),A.y(.5)-60,80,['gut','squelch'],12,1)}if(t===46)hookDrop(cx,t);hookFall(cx,t,46)}});endPool(cx,d,t,30)}
/* ---------- turbine fan (820-822): rises behind him; he is pulled back into the blades ---------- */
function fan(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Df=fh*1.05,fi=propH('fan',Df);if(!fi){drawB(cx,c,t);return}
  if(t===0){moves(cx,o.mv||[[2,12,'special']]);S.rot=0}const dy=(riseK(t,0,12)+sinkK(t,o.sink||66,(o.sink||66)+12))*Df,fcx=X,fcy=GY-Df*.5+Df*.04+dy,sp=t<12?0:t<(o.sink||66)?mn(.9,(t-12)*.06):mx(0,.9-(t-(o.sink||66))*.08);S.rot+=sp;
  arrive(cx,t,0,12,X,Df*.5);leave(cx,t,o.sink||66,(o.sink||66)+12,X,Df*.5);if(t>12&&t%4===0&&sp>.3)FS('whoosh',.5);if(t===10)FS('scream',1);
  floorShadow(c,X,Df*.55,.5);img(c,fi,fcx-fi.width/2,fcy-fi.height/2,fi.width,fi.height,true,S.rot,fcx,fcy);drawB(cx,c,t,t>14&&t<40?1.5:0);if(o.on)o.on(t,fcx,fcy,Df)}
function fanShred(cx,ps,X,y){fly(cx,ps,p=>U(-14,14),p=>U(-12,-2),p=>U(-30,30));for(let i=0;i<40;i++){const a=U(0,PI*2),v=U(4,14);cx.P.add(X+Math.cos(a)*20,y+Math.sin(a)*20,Math.cos(a)*v,Math.sin(a)*v-2,U(1.5,3.5))}FS('sawflesh');FS('gut');cx.shake=14}
function m_fan1(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);fan(cx,t,c,d,{on:(t,fx,fy)=>{if(t>=16&&t<24)scaleB(BD(cx),1-(t-16)*.01,1-(t-16)*.01,X,GY);const fr=[.85,.7,.55,.4,.25,.1];fr.forEach((f,i)=>{if(t===24+i*3){const{top,bot}=cutH(cx,f,U(-.05,.05),0,7);fanShred(cx,bot,X,A.y(f))}});if(t===24+fr.length*3)fanShred(cx,BD(cx).slice(),X,A.top+20)}});endPool(cx,d,t,26)}
function m_fan2(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);fan(cx,t,c,d,{on:(t)=>{if(t>=16&&t<26){const{}={};}if(t===24){const{top}=headOf(cx);take(cx,top);for(let i=0;i<60;i++){const a=U(0,PI*2),v=U(4,15);cx.P.add(hX(cx)+Math.cos(a)*14,A.hy+Math.sin(a)*14,Math.cos(a)*v,Math.sin(a)*v-2,U(1.5,3.5))}for(const nm of['skull','jaw','eye1','brain','meat2']){const im=gp(nm,.7);if(im)cx.P.add(hX(cx),A.hy,U(-12,12),U(-12,-3),0,null,{img:im,vr:U(-25,25),gp:1})}FS('sawflesh');FS('decap');cx.shake=14;cx._flash=1;S.j=1}if(S.j&&t>24&&t<50&&t%6===0)jet(cx,X,A.ny+4,13);if(t===50){cx.st.fall=[50,-1,.012];FS('fall')}}});endPool(cx,d,t,26)}
const fh_=cx=>FH(cx);

/* ---------- spike bed (823-825): a big bed of spikes; he ends up impaled on it, resting on the floor ---------- */
function spikebed(cx,t,c,d,o){const S=cx.st,X=tX(cx)+(o.dx||0),A=AN(cx),fh=FH(cx),Wp=fh*1.55,pi=propW('spikepit',Wp);if(!pi){drawB(cx,c,t);return}const Hp=pi.height,tipY=GY-Hp*.92;
  if(t===0)moves(cx,o.mv||[[2,12,'special']]);const r0=o.rise||[10,20],dy=riseK(t,r0[0],r0[1])*Hp;arrive(cx,t,r0[0],r0[1],X,Wp*.4);floorShadow(c,X,Wp*.5,.5);
  img(c,pi,X-Wp/2,GY-Hp+dy,Wp,Hp,true);drawB(cx,c,t);if(S.pierce){const tips=PC('spikepit',Hp,0,0,1,.16);if(tips)c.fn(g=>{g.save();g.beginPath();g.rect(S.pierce[0],-4000,S.pierce[1]-S.pierce[0],9000);g.clip();g.drawImage(tips,X-Wp/2,S.pierce[2],Wp,tips.height);g.restore()})}if(o.on)o.on(t,tipY,Hp,dy,X)}
function m_bed1(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx);spikebed(cx,t,c,d,{dx:hgt7(cx)*.45,mv:[[2,10,'special'],[14,8,'ultra',100]],rise:[2,12],on:(t,tip,Hp)=>{if(t===16){FS('punch');phit(cx,X,A.y(.3),30,['punch'],12);FS('scream',1)}if(t>=16&&t<30){const u=(t-16)/14;for(const p of BD(cx)){p.a=u*PI/2;p.px=X;p.py=GY;p.oy=-Math.sin(u*PI)*160-((GY-tip)+tW(cx)*.45)*u;p.py=GY+p.oy}}
  if(t===30){S.pierce=[X+30,X+hgt7(cx)*.9,tip-tW(cx)*.75];for(const p of BD(cx)){p.a=PI/2;p.oy=-(GY-tip)-tW(cx)*.45;p.py=GY+p.oy}FS('chop');FS('gut');FS('crush');cx.shake=18;cx._flash=1;S.s=mkStreaks(10,X+20,X+hgt7(cx)*.9,tip,tip+20);S.s0=t;for(let i=0;i<30;i++)cx.P.add(X+U(30,hgt7(cx)*.9),tip,U(-3,3),U(-6,0),U(1.5,3))}streaks(c,S.s,t,S.s0||999);if(t>30&&t%3===0)cx.P.add(X+U(30,hgt7(cx)*.9),tip+10,U(-.4,.4),U(.5,1.5),U(1.6,2.6))}});endPool(cx,d,t,30,X+hgt7(cx)*.45)}
function m_bed2(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx);spikebed(cx,t,c,d,{rise:[14,20],on:(t,tip,Hp,dy)=>{if(t>=14&&t<20){const want=(GY-tip)*.7*(1-riseK(t,14,20));const d_=want-(S.up||0);if(d_>0)moveB(cx,0,-d_);S.up=want}if(t===20){S.pierce=[X-tW(cx)*.9,X+tW(cx)*.9,AN(cx).y(.62)-S.up];FS('chop');FS('gut');FS('scream',1);cx.shake=18;cx._flash=1;S.h=punct(cx,[...Array(8)].map((_,i)=>[X-tW(cx)*.8+i*tW(cx)*.23,A.y(U(.6,.95))-S.up]),9);soak(cx,.5);S.s=mkStreaks(9,X-tW(cx),X+tW(cx),A.y(.6)-S.up,A.y(.9)-S.up);S.s0=t}
  streaks(c,S.s,t,S.s0||999);if(t>20)holeDrips(cx,S.h,t,3);if(t>=34&&t<50){moveB(cx,0,1);if(t%5===0)FS('squelch',.6)}if(t===54){cx.st.fall=[54,-1,.012];FS('fall')}}});endPool(cx,d,t,22)}
function m_bed3(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx);spikebed(cx,t,c,d,{dx:-hgt7(cx)*.15,mv:[[2,8,'special'],[10,20,'ultra',120]],rise:[2,10],on:(t,tip)=>{if(t>=12&&t<26){const u=(t-12)/14;for(const p of BD(cx)){p.a=-u*PI/2;p.px=X;p.py=GY;p.oy=-Math.sin(u*PI)*220-((GY-tip)+tW(cx)*.45)*u;p.py=GY+p.oy}if(t===12){FS('scream',1);phit(cx,X,A.y(.4),30,['punch'],10)}}
  if(t===26){S.pierce=[X-hgt7(cx)*.9,X-30,tip-tW(cx)*.75];FS('slam');FS('chop');FS('gut');FS('bone');cx.shake=20;cx._flash=1;S.s=mkStreaks(10,X-hgt7(cx)*.9,X-20,tip,tip+20);S.s0=t;for(let i=0;i<30;i++)cx.P.add(X-U(30,hgt7(cx)*.9),tip,U(-3,3),U(-7,0),U(1.5,3))}streaks(c,S.s,t,S.s0||999);if(t>26&&t%3===0)cx.P.add(X-U(30,hgt7(cx)*.9),tip+10,U(-.4,.4),U(.5,1.5),U(1.6,2.6))}});endPool(cx,d,t,26,X-hgt7(cx)*.45)}

/* ---------- electric chair (826-829): the chair rises behind him, the cap comes down onto his head ---------- */
function echair(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Hc=fh*1.18,ch=propH('echair',Hc);if(!ch){drawB(cx,c,t);return}const Wc=ch.width,dy=(riseK(t,0,12)+sinkK(t,o.sink||70,(o.sink||70)+12))*Hc;
  if(t===0)moves(cx,o.mv||[[2,12,'special'],[16,24,'special']]);arrive(cx,t,0,12,X,Wc*.5);leave(cx,t,o.sink||70,(o.sink||70)+12,X,Wc*.5);if(t===8)FS('scream',1);
  const seat=PC('echair',Hc,0,.27,1,1),cap=PC('echair',Hc,.25,.08,.75,.27);floorShadow(c,X,Wc*.6,.5);if(seat)img(c,seat,X-Wc/2,GY+4-Hc*.73+dy,Wc,seat.height,true);
  const capY0=A.top-cap.height*1.6,capY1=A.top-cap.height*.55,cy=t<12?capY0-200:t<16?capY0+(capY1-capY0)*((t-12)/4):capY1;if(!S.nohead||true){}
  const zap=t>=16&&t<(o.zapEnd||44);drawB(cx,c,t,zap?2:0);if(zap){xray(c,cx,t,t%4<2);if(t%2===0)zapBody(d,cx,t,1);lightning(d,hX(cx),cy+cap.height*.7,hX(cx)+U(-12,12),A.hy,[190,220,255],2,t,1);if(t%3===0)FS('zap',.7);if(t%5===0)smoke(cx.P,hX(cx)+U(-30,30),A.y(U(.1,.5)),1,[120,120,120],50)}if(t===16){FS('electro');FS('thunder');cx._flash=1}
  if(!S.capoff)c.fn(g=>{g.save();g.strokeStyle='#1a1410';g.lineWidth=3;g.beginPath();g.moveTo(hX(cx)-4,-20);g.lineTo(hX(cx)-4,cy+4);g.stroke();g.strokeStyle='#2a221a';g.lineWidth=2;g.beginPath();g.moveTo(hX(cx)+5,-20);g.lineTo(hX(cx)+5,cy+6);g.stroke();g.restore()});if(cap&&!S.capoff)img(c,cap,hX(cx)-cap.width/2,cy,cap.width,cap.height,false);if(o.on)o.on(t,cy)}
function m_chair2(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);echair(cx,t,c,d,{zapEnd:38,on:(t,cy)=>{if(t>16&&t<38&&t%4===0){const{}={};}if(t===26){const{top}=headOf(cx);S.hd=top;for(const p of top){p.px=hX(cx);p.py=A.ny}}if(S.hd&&t<38)for(const p of S.hd){p.sx=p.sy=1+(t-26)*.03}
  if(t===38){take(cx,S.hd);S.capoff=1;for(const nm of['skull','brain','eye1','eye2','jaw']){const im=gp(nm,.8);if(im)cx.P.add(hX(cx),A.hy,U(-10,10),U(-16,-5),0,null,{img:im,vr:U(-20,20),gp:1})}phit(cx,hX(cx),A.hy,130,['explode','zap','splatbig'],18,1);jet(cx,X,A.ny+4,16);const cp=PC('echair',FH(cx)*1.18,.25,.08,.75,.27);if(cp)cx.P.add(hX(cx),cy,U(2,5),-10,0,null,{img:cp,vr:12})}if(t===56){cx.st.fall=[56,-1,.012];FS('fall')}}});endPool(cx,d,t,40)}
function m_chair3(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx);echair(cx,t,c,d,{zapEnd:34,sink:76,on:(t)=>{if(t===30){FS('fireburst');S.f=1}if(S.f&&t<66)flames(c,X,GY,fh*1.05*mn(1,(t-30)/8)*(t>56?1-(t-56)/10:1),110,t,50,1);if(t===40)mapB(cx,charIm);if(t===52){S.sk=skelArt(cx,'charskel');take(cx,BD(cx).slice())}if(S.sk){if(t<66)put(c,S.sk[0],S.sk[1],S.sk[2]);if(t===66){chunkz(cx.P,S.sk[0],S.sk[1],S.sk[2],36,6,8);FS('bone');FS('crush')}}}})}
/* ---------- giant vise (830-833): two toothed jaws rise either side and crank in ---------- */
function vise(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Hv=fh*1.08,vR=propH('vise_R',Hv);if(!vR){drawB(cx,c,t);return}const vw=vR.width,bodyHalf=tW(cx)*1.15,open=bodyHalf+vw*.6,shut=o.shut||tW(cx)*.18;
  if(t===0){moves(cx,o.mv||[[2,12,'special']]);S.g0=null;S.lt=-1}let gap=open;for(const[t0,t1,to]of o.path){const tg=to==='open'?open:to==='shut'?shut:to==='touch'?bodyHalf:to;if(t>=t0&&t<t1){const u=(t-t0)/(t1-t0);gap=(S.g0!=null?S.g0:open)+(tg-(S.g0!=null?S.g0:open))*(o.ease==='lin'?u:u*u)}if(t>=t1&&t1>S.lt){S.lt=t1;S.g0=tg}}
  if(S.g0!=null&&!o.path.some(([t0,t1])=>t>=t0&&t<t1))gap=S.g0;const dy=(riseK(t,0,12)+sinkK(t,o.sink||68,(o.sink||68)+12))*Hv,yb=GY+6+dy;arrive(cx,t,0,12,X,open+vw);leave(cx,t,o.sink||68,(o.sink||68)+12,X,open+vw);if(t===8)FS('scream',1);
  const sx=clamp(gap/bodyHalf,.12,1);if(sx<1&&!S.burst)scaleB(BD(cx),sx,1+(1-sx)*.12,X,GY);if(o.path.some(([t0,t1])=>t>=t0&&t<t1)&&t%4===0)FS('grind',.6);
  drawB(cx,c,t,sx<1&&sx>.15?1.5:0);floorShadow(c,X-gap-vw*.5,vw*.6,.45);floorShadow(c,X+gap+vw*.5,vw*.6,.45);PD(c,'vise_R',X-gap-vw*.5+vw*.04,yb,Hv);PD(c,'vise_L',X+gap+vw*.5-vw*.04,yb,Hv);if(o.on)o.on(t,gap,sx)}
function viseBurst(cx,t,up=true){const S=cx.st,X=tX(cx),A=AN(cx);S.burst=1;for(const p of BD(cx)){p.sx=1;p.sy=1}for(const f of[.2,.35,.5])cutH(cx,f,U(-.04,.04),0,7);const ps=BD(cx).filter(p=>p.cy<A.y(.5));fly(cx,ps,p=>U(-5,5),p=>U(-18,-10),p=>U(-20,20));goreBurst(cx.P,X,A.y(.3),8,9,18);phit(cx,X,A.y(.3),160,['explode','crush','bone','splatbig'],20,1)}
function m_vise1(cx,t,c,d){vise(cx,t,c,d,{path:[[14,20,'touch'],[20,40,'shut']],ease:'lin',on:(t,g,sx)=>{if(t>20&&t<40&&t%4===0)FS(t%8?'bone':'crush',.7);if(t===40)viseBurst(cx,t)}});endPool(cx,d,t,30)}
function m_vise2(cx,t,c,d){const S=cx.st,A=AN(cx);vise(cx,t,c,d,{path:[[14,20,'touch'],[20,34,tW(cx)*.4]],ease:'lin',sink:66,on:(t,g,sx)=>{if(t===28){for(const nm of['eye1','eye2','tongue']){const im=gp(nm,.55);if(im)cx.P.add(hX(cx),A.hy,U(-6,6),U(-12,-6),0,null,{img:im,vr:U(-20,20),gp:1})}FS('squelch');phit(cx,hX(cx),A.hy,50,['squelch'],10)}if(t===34){const{top}=headOf(cx);fly(cx,top,U(-2,2),-20,20);phit(cx,tX(cx),A.ny,110,['decap','crush'],16,1);jet(cx,tX(cx),A.ny+4,17)}if(t>34&&t<60&&t%7===0)jet(cx,tX(cx),A.ny+4,13);if(t===58){cx.st.fall=[58,-1,.012];FS('fall')}}});endPool(cx,d,t,30)}
/* ---------- floor saw (834-837): a big circular saw, half sunk in the floor ---------- */
function saw(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Ds=fh*(o.size||.8),si=propH('saw',Ds);if(!si){drawB(cx,c,t);return}if(t===0){moves(cx,o.mv||[[2,12,'special']]);S.r=0}
  const [sx,sy]=o.pos(t,Ds);S.r+=o.spin||.9;const sawD=()=>img(c,si,sx-si.width/2,sy-si.height/2,si.width,si.height,true,S.r,sx,sy);if(o.behind)sawD();drawB(cx,c,t,o.cutting&&o.cutting(t)?1.5:0);if(!o.behind)sawD();
  if(o.cutting&&o.cutting(t)){if(t%2===0)FS('sawflesh',.6);const cy=mn(GY-2,sy-Ds*.45);for(let i=0;i<5;i++)cx.P.add(sx+U(-8,8),cy,U(-6,6),U(-10,-3),U(1.5,3.2))}else if(t%4===0)FS('saw',.4);if(o.on)o.on(t,sx,sy,Ds)}
function m_saw1(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx);saw(cx,t,c,d,{size:1,behind:1,pos:(t,D)=>[X,GY+D*.5-(t<10?0:t<28?(t-10)/18*D*.95:t<60?D*.95:D*.95-(t-60)*D*.08)],cutting:t=>t>=14&&t<28,on:(t)=>{if(t===10){FS('saw');arrive(cx,t,10,11,X,40)}if(t===14)FS('scream',1);if(t===28){const{left,right}=cutV(cx,0,0,9);for(const p of left)p.fall=[30,-1,.008];for(const p of right)p.fall=[30,1,.008];phit(cx,X,A.y(.5),120,['sawflesh','gut'],16,1)}if(t>28&&t<60)organs(c,X,A.y(.4),1,['spine','guts'])}});endPool(cx,d,t,22)}
function m_saw2(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);saw(cx,t,c,d,{size:.62,pos:(t,D)=>[X+520-(t<8?0:(t-8)*22),GY+D*.08],cutting:t=>{const x=X+520-(t-8)*22;return Math.abs(x-X)<50},on:(t)=>{const x=X+520-(t-8)*22;if(t===8)FS('saw');if(!S.c&&x<X+20&&t>8){S.c=1;const{top,bot}=cutH(cx,.84,0,0,8);S.up=top;phit(cx,X,A.y(.84),100,['sawflesh','bone'],14,1);FS('scream',1);fly(cx,bot,-3,-4,-10)}if(S.up&&S.c&&!S.dn){moveB(cx,0,6,S.up);const bot=S.up.reduce((m,p)=>mx(m,p.y+p.im.height),0);if(bot>=GY-2){S.dn=1;FS('fall');cx.shake=10;cx.st.fall=[t+2,1,.014]}}}});endPool(cx,d,t,26)}
function m_saw4(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),si=propH('saw',fh*.55);if(!si){drawB(cx,c,t);return}if(t===0){moves(cx,[[2,12,'special']]);S.r=0}S.r+=1;const xo=t<8?560:mx(0,560-(t-8)*26);const cut=xo<40;
  drawB(cx,c,t,cut&&!S.c?1.5:0);for(const s of[-1,1])img(c,si,X+s*(xo+si.width*.05)-si.width/2,GY+si.height*.08-si.height/2,si.width,si.height,true,S.r*s,X+s*(xo+si.width*.05),GY+si.height*.08);if(t%3===0)FS(cut?'sawflesh':'saw',.5);
  if(cut&&!S.c){S.c=1;const{top,bot}=cutH(cx,.86,0,0,8);S.up=top;fly(cx,bot,0,-4,0);phit(cx,X,A.y(.86),120,['sawflesh','bone'],16,1);FS('scream',1)}if(S.up&&!S.dn){moveB(cx,0,7,S.up);const bot=S.up.reduce((m,p)=>mx(m,p.y+p.im.height),0);if(bot>=GY-2){S.dn=1;FS('fall');cx.shake=10;cx.st.fall=[t+2,-1,.014]}}if(cut)for(let i=0;i<4;i++)cx.P.add(X+U(-30,30),GY-10,U(-7,7),U(-9,-3),U(1.5,3));endPool(cx,d,t,24)}

reg(791,'Maiden Mince','ultra',m_maidenmince,{stay:1});
reg(794,'Guillotine','ultra',m_guil1,{stay:1});reg(796,'Guillotine Kick','ultra',m_guil3,{stay:1});
reg(798,'Hydraulic Press','ultra',m_press1,{stay:1});reg(801,'Press Pop','ultra',m_press4,{stay:1});
reg(804,'Spike Walls','ultra',m_walls1,{stay:1});reg(808,'Shredder Walls','ultra',m_walls5,{stay:1});
reg(809,'Meat Grinder','ultra',m_grind1,{stay:1});reg(811,'Grinder Jam','ultra',m_grind3,{stay:1});
reg(813,'Molten Pour','ultra',m_molten1,{stay:1});reg(814,'Molten Head','ultra',m_molten2,{stay:1});
reg(817,'Hook Ribs','ultra',m_hook2,{stay:1});reg(818,'Hook Gut','ultra',m_hook3,{stay:1});
reg(820,'Turbine Fan','ultra',m_fan1,{stay:1});reg(821,'Fan Face','ultra',m_fan2,{stay:1});
reg(823,'Spike Bed','ultra',m_bed1,{stay:1});reg(824,'Spike Rise','ultra',m_bed2,{stay:1});reg(825,'Bed Slam','ultra',m_bed3,{stay:1});
reg(827,'Chair Overload','ultra',m_chair2,{stay:1});reg(828,'Chair Inferno','ultra',m_chair3,{stay:1});
reg(830,'Giant Vise','ultra',m_vise1,{stay:1});reg(831,'Vise Pop','ultra',m_vise2,{stay:1});
reg(834,'Floor Saw','ultra',m_saw1,{stay:1});reg(835,'Saw Sweep','ultra',m_saw2,{stay:1});reg(837,'Twin Saws','ultra',m_saw4,{stay:1});
/* ===== 838 Last Train: a full-size passenger train comes in from the side and wipes him off the screen =====
   Plan: made of photoreal stainless steel (RP sheet: train_loco, train_car, track); real size, the locomotive about 2.35x his height;
   it runs on a track laid along the floor behind both fighters; the winner is redrawn in front so it thunders past behind her;
   enters from off-screen on the winner's side, leaves off the far side; gore at the impact point, on the nose, and on the track. */
function HORN(v=1,dur=1.2,pitch=1){try{if(window.__HORN)return window.__HORN(v,dur,pitch);if(typeof AC==='undefined'||!AC||!sfxBus||G.demo||(typeof NET!=='undefined'&&NET.resim))return;const t0=AC.currentTime+.01,out=AC.createGain(),lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;lp.connect(out);out.connect(sfxBus);
  out.gain.setValueAtTime(0,t0);out.gain.linearRampToValueAtTime(.2*v,t0+.06);out.gain.setValueAtTime(.2*v,t0+mx(.1,dur-.15));out.gain.linearRampToValueAtTime(0,t0+dur);
  for(const f of[277.2,329.6,415.3,493.9,554.4]){const o=AC.createOscillator(),vib=AC.createOscillator(),vg=AC.createGain();o.type='sawtooth';o.frequency.value=f*pitch;vib.frequency.value=5;vg.gain.value=f*pitch*.003;vib.connect(vg);vg.connect(o.frequency);o.connect(lp);o.start(t0);vib.start(t0);o.stop(t0+dur+.05);vib.stop(t0+dur+.05)}}catch(e){}}
function RUMB(v=1,dur=1){try{if(window.__RUMB)return window.__RUMB(v,dur);if(typeof AC==='undefined'||!AC||!sfxBus||G.demo||(typeof NET!=='undefined'&&NET.resim))return;const t0=AC.currentTime+.01,n=fl(AC.sampleRate*dur),b=AC.createBuffer(1,n,AC.sampleRate),D=b.getChannelData(0);let lp=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;lp+=(w-lp)*.02;const tt=i/AC.sampleRate,ph=tt%.21,cl=(ph<.04?Math.exp(-ph*170):0)+(ph>.07&&ph<.11?Math.exp(-(ph-.07)*170):0);D[i]=(lp*9+w*cl*.5)*Math.min(1,tt/.3)*Math.min(1,(dur-tt)/.4)}
  const s=AC.createBufferSource(),g=AC.createGain();g.gain.value=.5*v;s.buffer=b;s.connect(g);g.connect(sfxBus);s.start(t0)}catch(e){}}
function winnerOnTop(c,cx){const P=cx.pose;if(!P)return;const F=frames(cx.win,P.an),f=F[mn(F.length-1,P.k|0)]||F[0];if(!f)return;c.fn(g=>{g.save();g.drawImage(f[0],P.x-f[1],GY-f[2]-(P.lift||0));g.restore()})}
function m_train(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),Hl=fh*2.35,lo=propH('train_loco',Hl),car=propH('train_car',Hl*.93);if(!lo||!car){drawB(cx,c,t);return}
  if(t===0){moves(cx,[[2,10,'block',-40]],'idle',99,-40);S.spl=[];S.pcs=[]}
  const V=150,t0=12,front=-700+(t-t0)*V,trainOn=t>=t0,locoW=lo.width,carW=car.width,gap=Hl*.04,len=locoW+gap+carW,tail=front-len,rail=GY+6;
  /* track: tiled along the floor, behind everyone */
  const tk=propH('track',fh*.2);if(tk){c.fn(g=>{g.save();for(let x=-1400;x<2600;x+=tk.width-2)g.drawImage(tk,x,rail-tk.height*.42);g.restore()})}
  /* warning: horn, rumble, headlight glow from the left, dust starts lifting */
  if(t===1)HORN(1,1.1,1);if(t===2)RUMB(1,4.2);if(t===9)HORN(1,.6,1.01);if(t===4)FS('rumble',.8);if(t<t0){cx.shake=mx(cx.shake||0,t*.5);c.fn(g=>{g.save();g.globalCompositeOperation='lighter';const k=t/t0,gr=g.createRadialGradient(-120,GY-Hl*.55,10,-120,GY-Hl*.55,700*k+80);gr.addColorStop(0,`rgba(255,250,220,${.75*k})`);gr.addColorStop(.3,`rgba(255,230,170,${.25*k})`);gr.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=gr;g.fillRect(-400,0,1600,H);g.restore()});if(t%2===0)cx.P.add(U(-100,X),GY,U(1,4),U(-3,-1),U(2,4),[110,100,90])}
  if(t===5)FS('scream',1);
  /* the loser before impact: he flinches toward the light */
  const hitT=S.hitT;if(trainOn&&front>=X-tW(cx)*.9&&!hitT){S.hitT=t;
    FS('explode');FS('splatbig');FS('crush');FS('bone');FS('gut');cx.shake=26;cx._flash=1;
    /* break him apart and throw everything forward at near train speed, it all leaves the screen */
    cutH(cx,.165,.05,0,8);cutH(cx,.45,-.06,0,8);cutV(cx,0,.08,8);const B=BD(cx).slice();take(cx,B);S.pin=B.map(p=>({p,dx:p.cx-front+U(4,14),dy:p.cy-GY+U(-10,10),a:U(-.4,.4),va:U(-.06,.06),rel:RI(6,22)}));
    for(let i=0;i<260;i++)cx.P.add(X+U(-10,30),A.y(U(.05,.95)),V*U(.3,1.05),U(-12,4),U(2,6),BLOODC,{g:.18});for(let i=0;i<120;i++)cx.P.add(X+U(-20,20),A.y(U(.1,.9)),V*U(.05,.4),U(-9,3),U(1.5,4));
    for(const nm of['skull','ribcage','spine','guts','heart','lungs','liver','meat1','meat2','pelvis','bone1','bone2']){const im=gp(nm,U(.8,1.05));if(im)cx.P.add(X+U(-10,10),A.y(U(.2,.8)),V*U(.6,1.1),U(-9,-2),0,null,{img:im,vr:U(-30,30),gp:1,g:.2})}
    /* a few scraps get dragged under and spat out on the track */for(const nm of['meat2','meat3','bone3','eye1']){const im=gp(nm,.6);if(im)cx.P.add(X+U(0,60),GY-30,U(4,12),U(-4,0),0,null,{img:im,vr:U(-20,20),gp:1})}
    /* blood plastered across the nose, stuck to the train */for(let i=0;i<70;i++){const ry=A.y(U(0,1))-GY,rx=U(-60,0);S.spl.push([rx,ry,U(3,14),U(2,7),U(0,1)<.5?'#5c0008':'#8e0a16'])}}
  if(!S.hitT){if(t>=6){moveB(cx,0,0);drawB(cx,c,t,t>8?1.2:0)}else drawB(cx,c,t)}
  /* the train: locomotive (nose leading, mirrored to face right) then one coach, with a speed blur trail */
  if(trainOn&&tail<1700){const yb=rail+Hl*.01,draw=(x,al)=>c.fn(g=>{g.save();g.globalAlpha=al;g.translate(x,0);g.scale(-1,1);g.drawImage(lo,0,yb-Hl);g.restore();g.save();g.globalAlpha=al;g.translate(x-locoW-gap,0);g.scale(-1,1);g.drawImage(car,0,yb-car.height);g.restore()});
    for(const[dx,al]of[[-110,.16],[-55,.28]])draw(front+dx,al);draw(front,1);
    /* what is left of him rides the nose, then is torn loose and flung ahead off the screen */
    if(S.pin){for(const q of S.pin){const e=t-S.hitT;if(e<q.rel){q.a+=q.va;c.fn(g=>{g.save();g.translate(front+q.dx,GY+q.dy);g.rotate(q.a);g.drawImage(q.p.im,-q.p.im.width/2,-q.p.im.height/2);g.restore()});if(t%2===0)cx.P.add(front+q.dx,GY+q.dy,V*U(.6,1),U(-2,2),U(2,4),BLOODC,{g:.2})}else if(!q.gone){q.gone=1;cx.P.add(front+q.dx,GY+q.dy,V*1.15,U(-8,-2),0,null,{img:q.p.im,vr:U(10,30),g:.15});FS('splat',.6)}}}
    /* the blood on the nose, smeared back by the wind */
    if(S.spl.length)c.fn(g=>{g.save();for(const[rx,ry,w,h,col]of S.spl){const x=front+rx-Hl*.04,y=GY+ry;g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill();g.globalAlpha=.55;g.fillRect(x-w*5,y-h*.35,w*5,h*.7);g.globalAlpha=1}g.restore()});
    /* sparks and grit under the wheels, wind dust */for(let i=0;i<4;i++){const x=U(mx(-200,tail),mn(1500,front));cx.P.add(x,rail-4,U(-6,6),U(-6,-1),U(1.5,2.6),[255,U(170,230),90],{life:RI(6,14),kind:'spark'})}if(t%2===0)smoke(cx.P,U(mx(-200,tail),mn(1400,front)),GY-U(0,40),1,[120,112,104],70);cx.shake=mx(cx.shake||0,10);if(t%4===0)FS('slam',.35);if(t%6===0)FS('whoosh',.5)}
  if(S.hitT&&t===S.hitT+2)HORN(1,.9,1.02);if(S.hitT&&t===S.hitT+26)HORN(.7,.8,.89);
  /* what is left where he stood: a long smear down the track in the direction it went, and the pool */
  if(S.hitT){const e=t-S.hitT;c.fn(g=>{g.save();const L=mn(900,e*60),gr=g.createLinearGradient(X,0,X+L,0);gr.addColorStop(0,'rgba(110,0,10,.95)');gr.addColorStop(.6,'rgba(120,5,15,.6)');gr.addColorStop(1,'rgba(120,5,15,0)');g.fillStyle=gr;g.beginPath();g.moveTo(X-20,GY+2);g.lineTo(X+L,GY+4);g.lineTo(X+L,GY+12);g.lineTo(X-30,GY+16);g.closePath();g.fill();g.restore()});if(e>0)pool(d,X,t,S.hitT,80,4,200)}
  /* the winner stands on the near side of the track, so the train passes behind her */
  winnerOnTop(c,cx)}
reg(838,'Last Train','ultra',m_train,{stay:1});
/* ===== rebuilt with photoreal layered props (replacing the old cartoon versions): 283 Pendulum Blade, 284 Twin Pendulums, 303 Saw Drop, 323 Drill from Below ===== */
/* a giant pendulum hanging from far above the screen; theta 0 = straight down; the blade edge passes at height yEdge */
function pendDraw(c,px,py,H,th,blood){const im=propH('pendulum',H);if(!im)return;c.fn(g=>{g.save();g.translate(px,py);g.rotate(th);g.drawImage(im,-im.width*.44,-im.height*.03);if(blood&&blood.length){g.globalAlpha=.9;for(const[x,y,w,h]of blood){g.fillStyle='#6a0610';g.beginPath();g.ellipse(x*im.width,y*im.height,w,h,0,0,7);g.fill();g.fillStyle='rgba(140,10,20,.8)';g.fillRect(x*im.width-w*.3,y*im.height,w*.6,h*3)}}g.restore()})}
function pendRun(cx,t,c,d,o){const S=cx.st,X=tX(cx),A=AN(cx),py=-260;if(t===0){moves(cx,[[2,12,'block',-30]],'idle',99,-30);S.bl={}}
  for(const[k,P]of o.pends.entries()){const yEdge=P.y(A),H=(yEdge+12-py)/0.985,Amp=1.05;let th;
    /* released from the left, swings through him, swings back and settles, then is hauled up out of view */
    const T0=P.t0,per=P.per||16;if(t<T0)th=-Amp;else{const u=(t-T0)/per;th=-Amp*Math.cos(u*PI)*Math.exp(-u*.18)}const lift=t>=(o.up||70)?((t-(o.up||70))**2)*6:0;
    if(t>=T0-6&&t<T0+2&&t%2===0)FS('creak',.6);{const wk='w'+k+'_'+fl((t-T0)/per);if(t>=T0&&Math.abs(th)<.5&&!S[wk]){S[wk]=1;FS('whoosh',.9)}}
    if(t===T0+fl(per/2)&&!S['d'+k]){S['d'+k]=1;P.cut(cx,t);S.bl[k]=[...Array(6)].map(()=>[U(.25,.75),U(.86,.97),U(3,7),U(2,5)])}
    pendDraw(c,X+(P.dx||0),py-lift,H,th,S.bl[k])}
  if(o.on)o.on(t)}
function pendCut(cx,t,f,tilt,vx){const S=cx.st,X=tX(cx),A=AN(cx);const{top}=cutH(cx,f,tilt,0,9);S.top=top;for(const p of top){p.px=p.cx;p.py=p.cy}FS('chop');FS('gut');FS('scream',.6);cx.shake=16;cx._flash=1;S.vx=vx;S.t1=t;
  for(let i=0;i<40;i++)cx.P.add(X+U(-tW(cx),tW(cx)),A.y(f),vx*U(.3,1),U(-5,1),U(1.5,3.2));jet(cx,X,A.y(f),15)}
function slideOff(cx,t,c){const S=cx.st;if(S.top&&S.t1!=null&&t>S.t1){const e=t-S.t1;if(e<14){for(const p of S.top){p.ox=S.vx*e*.9;p.a=S.vx*.004*e*e}}else if(!S.fl){S.fl=1;fly(cx,S.top,S.vx*.9,-2,S.vx*1.6)}if(e>2&&e<40&&e%6===0)jetY(cx,AN(cx).y(S.f||.5),12)}}
function m_pendulum2(cx,t,c,d){const S=cx.st;S.f=.5;drawB(cx,c,t,t>4&&t<20?1:0);pendRun(cx,t,c,d,{pends:[{t0:14,y:A=>A.y(.5),cut:(cx,t)=>pendCut(cx,t,.5,.04,4)}],on:t=>{slideOff(cx,t,c);if(t===58){cx.st.fall=[58,1,.012];FS('fall')}}});endPool(cx,d,t,24)}
function m_twinpend2(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx);drawB(cx,c,t,t>4&&t<20?1:0);
  pendRun(cx,t,c,d,{up:74,pends:[{t0:12,dx:-30,y:A=>A.y(.165),cut:(cx,t)=>{const{top}=cutH(cx,.165,-.05,0,8);fly(cx,top,4,-14,16);jet(cx,tX(cx),nY(cx)+4,16);FS('decap');FS('scream',.5);cx.shake=12;cx._flash=1}},
    {t0:22,dx:30,per:18,y:A=>A.y(.55),cut:(cx,t)=>pendCut(cx,t,.55,-.05,4)}],on:t=>{S.f=.55;slideOff(cx,t,c);if(t===62){cx.st.fall=[62,1,.012];FS('fall')}}});endPool(cx,d,t,20)}
/* a big circular saw lowered on its chain, spinning, cuts him down the middle into the floor */
function m_sawdrop2(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),D=fh*.72,si=propH('saw',D);if(!si){drawB(cx,c,t);return}if(t===0){moves(cx,[[2,12,'block',-30]],'idle',99,-30);S.r=0}
  const yTop=-D,yHead=A.top-D*.5,yFloor=GY-D*.38;let sy;if(t<10)sy=yTop+(yHead-yTop)*(1-(1-t/10)**2);else if(t<16)sy=yHead;else if(t<34)sy=yHead+(yFloor-yHead)*((t-16)/18);else if(t<56)sy=yFloor;else sy=yFloor-((t-56)**2)*7;
  S.r+=t<56?1.1:.6;const cutting=t>=16&&t<34,grinding=t>=34&&t<52;if(t%3===0)FS(cutting?'sawflesh':grinding?'grind':'saw',.6);if(t===12)FS('scream',1);
  if(cutting){const yc=sy+D*.42;holeB(cx,X,mn(GY-4,yc),7,9,t,1.1);for(let i=0;i<6;i++)cx.P.add(X+U(-6,6),mn(GY-4,yc),U(-7,7),U(-9,-2),U(1.5,3.2))}
  if(grinding)for(let i=0;i<5;i++)cx.P.add(X+U(-20,20),GY-2,U(-9,9),U(-8,-2),U(1.5,2.6),[255,U(170,230),90],{life:RI(6,14),kind:'spark'});
  if(t===34){const{left,right}=cutV(cx,0,0,9);for(const p of left)p.fall=[38,-1,.008];for(const p of right)p.fall=[38,1,.008];FS('gut');cx.shake=14;cx._flash=1}
  drawB(cx,c,t,cutting?1.5:0);if(t>34&&t<70)organs(c,X,A.y(.42),1,['spine','guts']);chainStrip(c,X,-80,sy-D*.3,D*.12);img(c,si,X-si.width/2,sy-si.height/2,si.width,si.height,true,S.r,X,sy);endPool(cx,d,t,20)}
/* a huge auger bores up out of the floor through him; he rides up on it, it bursts out of his head, he slides back down */
function augerDraw(c,X,yTip,H,W,spin){const im=propH('auger',H);if(!im)return;const pitch=im.height*.115,ph=(spin*pitch)%pitch;c.fn(g=>{g.save();g.beginPath();g.rect(X-im.width,yTip-10,im.width*2,GY+4-yTip+10);g.clip();g.drawImage(im,X-im.width/2,yTip+ph);g.drawImage(im,X-im.width/2,yTip+ph-pitch*0);g.restore()})}
function m_drill2(cx,t,c,d){const S=cx.st,X=tX(cx),A=AN(cx),fh=FH(cx),H=fh*1.55;if(t===0){moves(cx,[[2,12,'block',-30]],'idle',99,-30);S.lift=0;S.spin=0}
  const tipY=t<8?GY+20:t<26?GY+20-(t-8)/18*(GY+20-(A.top+40)):t<36?A.top+40-(t-26)/10*120:t<56?A.top-80:A.top-80+((t-56)/14)*(GY+30-(A.top-80));S.spin+=t<58?.45:.25;
  if(t>=2&&t<8){cx.shake=6;if(t%2===0)FS('rumble',.6);for(let i=0;i<4;i++)cx.P.add(X+U(-30,30),GY,U(-4,4),U(-7,-2),U(2,4),[90,80,70])}if(t===8){FS('drill');FS('crush');cx.shake=12}
  if(t>=8&&t<56&&t%3===0)FS(t>=10&&t<34?'drill':'drill',.6);if(t===10)FS('scream',1);
  /* boring up through him: wound grows, meat spun off the flighting */
  if(t>=10&&t<26){const y=tipY;holeB(cx,X,mn(GY-8,y+24),FH(cx)*1.55*.19*.2,16,t,1.1);for(let i=0;i<5;i++){const a=U(-PI,0);cx.P.add(X+U(-14,14),y+U(0,40),Math.cos(a)*U(4,11),Math.sin(a)*U(3,9),U(1.6,3.4))}if(t%3===0)meatOut(cx,X,y+30,U(-6,6),1)}
  if(t>=18&&t<30){const want=(t-18)*5;if(want>S.lift){moveB(cx,0,-(want-S.lift));S.lift=want}}
  if(t===26){const{top}=headOf(cx);take(cx,top);for(const nm of['skull','brain','eye1','eye2','jaw']){const im=gp(nm,.8);if(im)cx.P.add(hX(cx),A.hy-S.lift,U(-9,9),U(-16,-6),0,null,{img:im,vr:U(-20,20),gp:1})}hit(cx,hX(cx),A.hy-S.lift,120,['explode','splatbig'],18,1);soak(cx,.45)}
  if(t>26&&t<56&&t%2===0)cx.P.add(X+U(-4,4),A.ny-S.lift+U(0,20),U(-.5,.5),U(0,2),U(2,3.5));
  if(t>=40&&t<54&&S.lift>0){const v=mn(S.lift,(t-40)*.8);moveB(cx,0,v);S.lift-=v;if(t%4===0)FS('squelch',.6)}if(t===56){cx.st.fall=[57,-1,.012];FS('fall')}
  augerDraw(c,X,tipY,H,0,S.spin);drawB(cx,c,t,t>=10&&t<30?1.5:0);endPool(cx,d,t,14)}
reg(283,'Pendulum Blade','ultra',m_pendulum2,{stay:1});reg(284,'Twin Pendulums','ultra',m_twinpend2,{stay:1});reg(303,'Saw Drop','ultra',m_sawdrop2,{stay:1});reg(323,'Drill from Below','ultra',m_drill2,{stay:1});
/* ===== 839 Acid Tank: an uppercut launches him out of sight, a photoreal glass acid vat (back layer, body, front layer) rises under him, he drops in and dissolves to the bone ===== */
/* inside of the tank art, as fractions of its width / height: glass walls, top of the glass, floor of the glass, acid surface */
const ATF={x0:.163,x1:.836,y0:.082,y1:.767,s:.332};
function m_acidtank(cx,t,c,d){const S=cx.st,A=AN(cx),bH=GY-A.top,Ht=mn(520,bH*1.44),bk=propH('at_back',Ht),fr=propH('at_front',Ht);if(!bk||!fr){drawB(cx,c,t);return}
  if(t===0){moves(cx,[[0,10,'walk',100],[10,12,'ultra',110],[22,10,'walk',10],[50,14,'special',10]],'win',64,10);S.dx=0;S.dy=0;S.X0=tX(cx)}
  const X0=S.X0,Wt=bk.width,TX=X0,top=GY+6-Ht,rise=t<18?Ht:t<32?(1-clamp((t-18)/12,0,1))**2*Ht:0,y0=top+rise,
    surf=top+Ht*ATF.s,flo=top+Ht*ATF.y1,ix0=TX-Wt/2+Wt*ATF.x0,ix1=TX-Wt/2+Wt*ATF.x1,ACID=[120,230,50];
  const clipFloor=()=>c.fn(g=>{g.save();g.beginPath();g.rect(-3000,-3000,8000,GY+3006);g.clip()}),unclip=()=>c.fn(g=>g.restore());
  const to=(nx,ny)=>{moveB(cx,nx-S.dx,ny-S.dy);S.dx=nx;S.dy=ny};
  /* the tank grinds up out of the floor */
  if(t>=18&&t<32){if(t%3===0){FS('rumble',.6);cx.shake=6}for(let i=0;i<3;i++)cx.P.add(TX+U(-Wt*.55,Wt*.55),GY,U(-3,3),U(-6,-2),U(2,5),[90,80,70]);if(t===30){FS('slam');cx.shake=12;smoke(cx.P,TX,GY-6,6,[120,110,100],60)}}
  if(t===4)FS('whoosh',.6);if(t===9)FS('swipe',.6);if(t===24)FS('gurgle',.8);
  /* uppercut: he arcs over the rim and drops in feet first */
  if(t===14){FS('punch');FS('bone');FS('whoosh');cx.shake=14;hit(cx,X0,A.y(.2),30,['splat'],10)}
  if(t>=14&&t<=38){const u=(t-14)/24,e=surf-GY,p=top-bH*.75-GY,h=e/2-p;to(0,e*u-h*4*u*(1-u));const cym=(A.top+GY)/2+S.dy;rotB(cx,Math.sin(u*PI)*-.35,X0,cym)}
  if(t===16)FS('scream',1);if(t===36)FS('whoosh',.7);
  if(t===38){rotB(cx,0,TX,flo);FS('splatbig');FS('sizzle');FS('burn');cx.shake=16;for(let i=0;i<46;i++){const a=U(-PI*.92,-PI*.08);cx.P.add(TX+U(-Wt*.25,Wt*.25),surf-4,Math.cos(a)*U(2,9),Math.sin(a)*U(5,15),U(1.4,3.2),ACID)}smoke(cx.P,TX,surf-10,8,[130,210,90],60)}
  /* sinking through the acid to the floor of the tank, thrashing */
  if(t>38&&t<=50){const u=(t-38)/12;to(TX-X0,(surf-GY)+(flo-surf)*(1-(1-u)**2))}
  if(t>38&&t<62){const cxm=TX,cym=flo-bH*.5;rotB(cx,Math.sin(t*.85)*.07,cxm,cym);if(t%5===0)for(let i=0;i<5;i++){const a=U(-PI*.85,-PI*.15);cx.P.add(TX+U(-bH*.2,bH*.2),surf-3,Math.cos(a)*U(1,4),Math.sin(a)*U(3,8),U(1.2,2.4),ACID)}}
  if(t===46)FS('scream',.9);
  /* the acid eats him: skin goes green, holes open below the surface, an arm comes away */
  if(t===42||t===50||t===58)mapB(cx,im=>lumMix(im,[110,190,40],.22,.8));
  if(t>=41&&t<68&&t%3===0){const y=U(mx(surf+14,flo-bH*.95),flo-14),x=TX+U(-bH*.13,bH*.13);holeB(cx,x,y,U(6,11),U(6,11),t,1.25)}
  if(t===52){SEAMP=SEAM_ACID;S.arm=armOff(cx,-1,7);SEAMP=null;FS('ripslow',.8);FS('sizzle')}
  if(S.arm&&t>52)for(const p of S.arm){const k=clamp((t-52)/16,0,1);p.oy=(p.oy0??(p.oy0=p.oy||0))+mn(flo-(p.y+p.im.height)-6,k*k*140);p.a=-k*1.15;p.px=p.cx;p.py=p.cy}
  /* he slumps and folds into the acid */
  if(t>=56&&t<76){const k=(t-56)/20,rest=BD(cx).filter(p=>!S.arm||!S.arm.includes(p));scaleB(rest,1+k*.12,1-k*.48,TX,flo)}
  /* sounds never stop: sizzling, gurgling, bubbling */
  if(t>38&&t<94&&t%6===0)FS(['sizzle','gurgle','burn'][(t/6)%3],.65);if(t>38&&t<90&&t%4===0)smoke(cx.P,TX+U(-Wt*.22,Wt*.22),surf-8,2,[120,200,80],30);
  /* flesh melts off, the skeleton shows through, then falls apart into bones that sink */
  const sk=skelArt(cx),fadeK=t<64?0:t<78?(t-64)/14:1,sy=t<56?1:t<76?1-(t-56)/20*.48:.52;
  if(t===80){FS('bone');FS('crush',.7);const nm=['skull','ribcage','pelvis','spine','armbone','bone2','bone3','jaw','armbone','bone1'];S.bones=nm.map((n,i)=>{const im=gp(n,n==='ribcage'||n==='pelvis'?.62:.55,U(0,1)<.5);if(!im)return null;const fx=(i/(nm.length-1)-.5);return{im,x:TX+fx*(ix1-ix0)*.6+U(-8,8),y:flo-bH*.52*(1-i/nm.length*.5),vy:U(.4,1.2),a:U(-.6,.6),va:U(-.05,.05),fa:(n==='skull'||n==='jaw')?U(-.3,.3):(U(0,1)<.5?-1:1)*PI/2+U(-.25,.25)}}).filter(Boolean)}
  if(S.bones)for(const b of S.bones){const r=b.im.height/2*mx(Math.abs(Math.cos(b.a)),.3),gy=flo-mn(b.im.height,b.im.width)*.42;if(b.y<gy){b.vy=mn(b.vy+.35,5);b.y=mn(gy,b.y+b.vy);b.a+=(b.fa-b.a)*.08}else{b.y=gy;b.a+=(b.fa-b.a)*.25}if(t===81||t===86)cx.P.add(b.x,surf-2,U(-1,1),U(-4,-1),U(1,2),ACID)}
  if(t===88)FS('bone',.6);
  /* ---- draw: shadow, back of the tank, him (fading), skeleton, bones, front glass and acid ---- */
  floorShadow(c,TX,Wt*.85,.55);clipFloor();put(c,bk,TX-Wt/2,y0);unclip();
  if(fadeK<1){if(fadeK>0)c.fn(g=>{g.save();g.globalAlpha=1-fadeK});drawB(cx,c,t,t>38&&t<64?1.4:0);if(fadeK>0)c.fn(g=>g.restore())}
  if(sk&&fadeK>0&&t<80){const[im]=sk,w=im.width*(1+(1-sy)*.25),h=im.height*sy;c.fn(g=>{g.save();g.globalAlpha=fadeK;g.drawImage(im,TX-w/2,flo-h,w,h);g.restore()})}
  if(S.bones)for(const b of S.bones)heldPiece(c,b.im,b.x,b.y,1,b.a);
  if(t===80)cx.st.B=[];
  clipFloor();put(c,fr,TX-Wt/2,y0);unclip()}
reg(839,'Acid Tank','ultra',m_acidtank,{stay:1});
/* ===== e35: kit for seamless finishers + the photoreal xprops sheet (new gore art and creative props) =====
   No magic: the winner only uses her punch, kick, jump, walk and idle animations (special/ultra frames glow), plus real weapons.
   Kit shared by e34+:
   seam(cx,t)     first call of every move: the loser keeps the hurt frame and sway he had on the strike's last frame, then settles (no pop at t=0)
   chor(cx,list)  winner choreography [t0,dur,anim,dx,hold] that glides from where the strike left her (no snapping, no moonwalking);
                  returns S.ct = contact tick of each beat (the frame where her sprite reaches furthest forward). hold:'r' freezes on that frame
   rxHit/drawR    whole-body reactions (knockback that stays, tilt that springs back) and a fall that keeps every piece's own bend/turn
   fall/lying     goDown(cx,t,T,dir) topples him; lyingEnd(cx,dir,x,y) says where a standing point ends up once he is down
   sink           knees going: lowers the body (or some pieces) smoothly                                                                     */
const SB_X0=cx=>(['punch','kick','ultra','special'].includes(cx.clip.move)&&!cx.clip.stay)?128:0;
function seam(cx,t){const S=cx.st;if(t===0&&!S._seam){S._seam=1;const i=INTRO+STRIKE-1,f=cx.hurt[fl(i/8)%cx.hurt.length];if(f)[cx.L,cx.lax,cx.lay]=f;S._sw=Math.sin(i*.25)*10;if(Math.abs(S._sw)>.5)moveB(cx,S._sw,0)}
  else if(S._sw){const nv=Math.abs(S._sw)<1?0:S._sw*.7;moveB(cx,nv-S._sw,0);S._sw=nv}}
const REACH=new Map();
function reachK(cx,an){const key=cx.win.id+'|'+an;if(REACH.has(key))return REACH.get(key);const F=frames(cx.win,an);let bk=F.length-1,bx=-1e9;
  for(let k=0;k<F.length;k++){const f=F[k];if(!f)continue;const b=bbox(f[0]);if(!b)continue;const x=b[2]-f[1];if(x>bx+2){bx=x;bk=k}}REACH.set(key,bk);return bk}
function chor(cx,list,end='win',endT=70,base){const S=cx.st,x0=SB_X0(cx),segs=[];let px=x0;
  for(const[t0,dur,an0,dx,hold]of list){const to=dx==null?px:dx,an=an0==='walk'&&to<px-4?'idle':an0;segs.push({t0,dur,an,from:px,to,hold});px=to}const bx=base==null?px:base;
  S.ct=segs.map(s=>{if(['walk','idle','win','block'].includes(s.an))return s.t0;const n=nFrames(cx.win,s.an)||1,r=reachK(cx,s.an);return s.t0+(s.hold==='r'?mn(s.dur-1,Math.ceil(r*s.dur*.5/(n*1.15))):Math.ceil(r*s.dur/(n*1.15)))});
  cx.wanim=t=>{let last=null;for(const s of segs){if(t>=s.t0&&t<s.t0+s.dur){const n=nFrames(cx.win,s.an)||1,u=(t-s.t0)/mx(1,s.dur),e=s.an==='walk'||s.an==='idle'?u:1-(1-mn(1,u*2.2))**2;
      let k=mn(n-1,fl(u*n*1.15));if(s.hold==='r')k=mn(reachK(cx,s.an),fl(u*2*n*1.15));else if(typeof s.hold==='number')k=s.hold;return{an:s.an,k,x:WX+s.from+(s.to-s.from)*e}}if(t>=s.t0+s.dur)last=s}
    const lx=last?last.to:x0;if(t>=endT){const g=lx+(bx-lx)*clamp((t-endT)/10,0,1);return{an:end,k:fl(t/7)%(nFrames(cx.win,end)||1),x:WX+g}}
    return{an:'idle',k:fl(t/7)%(nFrames(cx.win,'idle')||1),x:WX+lx}};return S.ct}
function rxHit(cx,ix=0,ia=0){const S=cx.st;S.rvx=(S.rvx||0)+ix;S.rva=(S.rva||0)+ia}
const RX=cx=>cx.st.rx||0;
function rxStep(cx){const S=cx.st;if(S._rxt===FV.i)return;S._rxt=FV.i;S.rx=(S.rx||0)+(S.rvx||0);S.rvx=(S.rvx||0)*.55;const tg=S.rhold||0;S.ra=(S.ra||0)+(S.rva||0);S.rva=((S.rva||0)-(S.ra-tg)*.22)*.68}
function goDown(cx,t,T,dir=-1,sp=.007){const S=cx.st;if(t===T&&!S.fl){const b=bb7(cx);S.fl={t0:T,dir,sp,px:bodyX(cx)+dir*(b[2]-b[0])*.32+RX(cx)}}}
function lyingEnd(cx,dir,x,y){const b=bb7(cx),px=bodyX(cx)+dir*(b[2]-b[0])*.32+RX(cx),a=dir*PI/2*.97,dx=x+RX(cx)-px,dy=y-GY;return[px+dx*Math.cos(a)-dy*Math.sin(a),GY+dx*Math.sin(a)+dy*Math.cos(a)]}
function drawR(cx,c,t,j=0){rxStep(cx);const S=cx.st,a=S.ra||0,x=S.rx||0,px=tX(cx),F=S.fl,fa=F?F.dir*tang(t-F.t0,F.sp):0;
  if(F&&Math.abs(fa)>=PI/2*.96&&!S._fs){S._fs=1;FS('fall');cx.shake=mx(cx.shake||0,6)}
  const ps=BD(cx).map(p=>({im:p.im,x:p.x+(p.ox||0)+(j?U(-j,j):0),y:p.y+(p.oy||0),a:p.a||0,sx:p.sx||1,sy:p.sy||1,px:p.px!=null?p.px:p.cx,py:p.py!=null?p.py:p.cy})),ra=a*(1-mn(1,Math.abs(fa)*1.5));
  /* every op is replayed inside its own save/restore, so the whole body goes in one op */
  c.fn(g=>{if(F){g.beginPath();g.rect(-3000,-3000,8000,GY+6+3000);g.clip()}g.translate(px+x,GY);g.rotate(ra);g.translate(-px,-GY);if(F){g.translate(F.px-x,GY);g.rotate(fa);g.translate(-F.px+x,-GY)}
    for(const p of ps){if(p.a||p.sx!==1||p.sy!==1){g.save();g.translate(p.px,p.py);if(p.a)g.rotate(p.a);g.scale(p.sx,p.sy);g.drawImage(p.im,p.x-p.px,p.y-p.py);g.restore()}else g.drawImage(p.im,Math.round(p.x),Math.round(p.y))}})}
function sink(cx,t,t0,dur,amt,ps,key='sk'){const S=cx.st;if(t<t0||t>t0+dur)return;const u=(t-t0)/dur,nv=u*u*amt,ov=S[key]||0;moveB(cx,0,nv-ov,ps||BD(cx));S[key]=nv}
function armCut(cx,seam=0){const A=AN(cx),x=tX(cx)-tW(cx)*.55,y0=A.ny+A.h*.05,y1=A.y(.64);return cutPoly(cx,[[x,y0],[x-600,y0],[x-600,y1],[x,y1]],seam,null,[0]).inn}
const big=ps=>ps.reduce((a,p)=>!a||p.im.width*p.im.height>a.im.width*a.im.height?p:a,null);
function bend(ps,px,py,a){for(const p of ps){p.px=px;p.py=py;p.a=a}}
const TOOTH=[238,232,214];
function teeth(cx,x,y,n=4,vx=4){for(let i=0;i<n;i++)cx.P.add(x+U(-3,3),y+U(-3,3),vx*U(.5,1.3),U(-7,-2),U(1.1,1.7),TOOTH)}
function spit(cx,x,y,n=14,vx=-3,up=4){for(let i=0;i<n;i++)cx.P.add(x,y,vx*U(.4,1.4)+U(-1,1),U(-up,1),U(1.3,2.6),BLOODC)}
function meatBits(cx,x,y,n=6,vx=0,sc=.42){for(let i=0;i<n;i++){const m=gp(['meat1','meat2','meat3'][i%3],sc,i%2);if(m)cx.P.add(x+U(-10,10),y+U(-6,6),vx+U(-5,5),U(-10,-3),0,null,{img:m,vr:U(-12,12),gp:1})}}
function bits(cx,nm,x,y,vx,vy,vr=10,sc=.7,flip=false){const im=gp(nm,sc,flip);if(im)cx.P.add(x,y,vx,vy,0,null,{img:im,vr,gp:1})}
function drop(cx,nm,x,y,a=0,sc=.7,f=false){const im=WPN(nm,sc,f);if(im)cx.P.add(x,y,U(-2,2),-2,0,null,{img:im,vr:U(-8,8),a})}
/* a swing: weapon angle from a0 (raised) to a1 (follow-through) across the hit tick ct */
const swing=(t,ct,a0,a1,wind=6,thru=4)=>t<ct-wind?a0:t<ct?a0+(a1-a0)*((t-ct+wind)/wind)**2*.85:t<ct+thru?a0+(a1-a0)*(.85+.15*(t-ct)/thru):a1;


/* ---- xprops: second photoreal sheet (g_* realistic gore, m_* magic act, ...) ---- */
const XPA={img:null,ok:false};function preloadXP(){if(XPA.img||typeof XP_FILE==='undefined')return;XPA.img=new Image();XPA.img.decoding='async';XPA.img.onload=()=>{const go=()=>{XPA.ok=true};XPA.img.decode?XPA.img.decode().then(go,go):go()};XPA.img.src=XP_FILE}
{const _pg=preloadGore;preloadGore=function(){_pg();preloadXP()}}
const XPC=new Map();
/* xp(name, height) or xp(name, 0, width): the piece scaled to that size (cached) */
function xp(nm,h,w){const M=typeof XP_META!=='undefined'&&XP_META[nm];if(!M||!XPA.ok)return null;if(!h)h=w*M[3]/M[2];const k=nm+'|'+fl(h);let im=XPC.get(k);if(im)return im;
  const c=cv(mx(1,Math.round(M[2]*h/M[3])),mx(1,Math.round(h)));const g=g2(c);g.imageSmoothingQuality='high';g.drawImage(XPA.img,M[0],M[1],M[2],M[3],0,0,c.width,c.height);XPC.set(k,c);if(XPC.size>90)XPC.delete(XPC.keys().next().value);return c}
/* realistic gore piece as a falling, bleeding particle (h = height in move pixels) */
function rg(cx,nm,x,y,vx,vy,vr=8,h=40){const im=xp('g_'+nm,h);if(im)cx.P.add(x,y,vx,vy,0,null,{img:im,vr,gp:1})}
/* a rectangle of the loser's own sprite (move coords) */
function lcrop(cx,x0,y0,x1,y1){const ox=sx0(cx),oy=sy0(cx),im=cx.L;return crop(im,mx(0,fl(x0-ox)),mx(0,fl(y0-oy)),mn(im.width,Math.ceil(x1-ox)),mn(im.height,Math.ceil(y1-oy)))}
/* draw an image centred at x,y: flipped, rotated, scaled */
function drawFR(c,im,x,y,a=0,s=1,flip=false){if(!im)return;c.fn(g=>{g.translate(x,y);g.rotate(a);g.scale(flip?-s:s,s);g.drawImage(im,-im.width/2,-im.height/2)})}

/* 865 Magic Trick: a puff of stage smoke and he's lying in a magician's box, head out one end, feet out the other.
   She saws it in half the old-fashioned way, pulls the halves apart, and it turns out it wasn't a trick. Ta-da. */
function m_magic(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  /* box geometry: art is 1138x648 (box rows 0-250, table 246-648, saw slot at x=571) */
  const s=A.h*.32/1090*3.4,BW=1138*s,BH=648*s,bx=X+20-BW/2,by=GY+4-BH,slot=bx+571*s,midY=by+125*s,sl=S.slide||0;
  if(t===0){rxHit(cx,5,.12);FS('punch');spit(cx,A.fx,A.ny-8,8,-3);const hx=slot-WX-118;chor(cx,[[4,8,'idle',60],[14,10,'walk',hx],[24,6,'punch',hx],[30,6,'punch',hx-14],[36,6,'punch',hx],[42,6,'punch',hx-14],[48,6,'punch',hx],[54,6,'punch',hx-14],[62,10,'idle',hx-70]],'win',76,hx-70);
    const hw=A.hw*.62;S.head=lcrop(cx,A.hx-hw,A.top-4,A.hx+hw,A.ny+10);S.feet=lcrop(cx,X+A.h*.01,GY-A.h*.1,X+A.h*.24,GY+2)}
  /* the reveal: stage smoke rolls in and hides the swap */
  if(t===8){FS('whoosh');FS('wsoft',.8)}if(t>=8&&t<16)for(let i=0;i<6;i++)cx.P.add(X+U(-90,90),GY-U(10,A.h*.9),U(-2,2),U(-1.4,-.2),U(14,26),[205,200,210],{kind:'smoke',life:U(26,38)});
  const show=t>=13,hide=t>=13;
  /* sawing */
  const sawing=t>=24&&t<60,depth=clamp((t-24)/34,0,1),stroke=sawing?Math.sin((t-24)/6*PI)*BH*.12:0;
  if(sawing&&t%6===0)FS(depth>.45?'sawflesh':'saw',.8);if(t>=26&&t<60&&t%10===6)FS('scream',.8+depth*.2);
  if(sawing&&t%2===0){cx.P.add(slot+U(-3,3),by+BH*.02,U(-2,2),U(-3,-1),U(1,2),[196,160,110]);if(depth>.25)for(let i=0;i<1+fl(depth*3);i++)cx.P.add(slot+U(-4,4),midY+U(-10,10),U(-1.5,1.5),U(0,2),U(1.4,2.6),BLOODC)}
  if(t===40)FS('squelch',.8);if(t===50)FS('gut',.8);
  /* pull the halves apart: the left half (head end) rolls away with her */
  if(t>=62&&t<74){S.slide=-BH*.42*(1-(1-(t-62)/12)**2);if(t===62){FS('ripslow');FS('splatbig')}}
  if(t>=62&&t<96&&t%3===0){for(let i=0;i<4;i++)cx.P.add(slot+sl/2+U(-8,8),midY+U(-6,10),U(-1,1),U(1,3),U(1.6,3.2),BLOODC)}if(t===70||t===82)FS('gurgle',.7);if(t===76)FS('splat',.6);if(t===88)FS('squelch',.5);
  /* draw */
  if(!hide)drawR(cx,c,t,t>2&&t<10?.6:0);
  if(show){const L=xp('m_boxL',0,571*s),R=xp('m_boxR',0,(1138-571)*s),T=xp('m_table',0,BW),wig=k=>t<74?Math.sin(t*k)*.22:t<80?Math.sin(t*1.7)*.1:0;
    floorShadow(c,bx+BW/2,BW*.9,.5);
    if(T){c.fn(g=>{g.beginPath();g.rect(bx-200,0,571*s+200+sl,GY+20);g.clip();g.drawImage(T,bx+sl,by+246*s)});c.fn(g=>{g.beginPath();g.rect(slot,0,BW,GY+20);g.clip();g.drawImage(T,bx,by+246*s)})}
    /* what's left in the gap: spine and guts strung between the halves */
    if(sl<-2){const gw=-sl;const sp=xp('g_spine',BH*.12);if(sp)c.fn(g=>{g.drawImage(sp,slot+sl-4,midY-BH*.08,gw+8,sp.height)});const gu=xp('g_guts',BH*.2);if(gu)c.fn(g=>g.drawImage(gu,slot+sl+gw*.1,midY-BH*.02,gw*.8,gu.height*mn(1.3,.6+gw/80)))}
    if(L)put(c,L,bx+sl,by);if(R)put(c,R,slot,by);
    /* his head out of the left end (on his back, face up), his feet out of the right end */
    const hd=S.head,ft=S.feet,hs=A.h*.0055*3.4/3.4;
    if(hd)drawFR(c,hd,bx+sl-hd.height*.38,midY+(t<74?Math.sin(t*1.3)*1.5:0),-PI/2+(t<60?Math.sin(t*.9)*.06:t<74?.05:.25),1,true);
    if(ft){const fx=bx+BW+ft.height*.18;drawFR(c,ft,fx,midY-ft.width*.12,-PI/2+wig(1.1),.8,true);drawFR(c,ft,fx+3,midY+ft.width*.18,-PI/2+wig(1.3)*.8,.8,true)}
    if(t>=62&&t<100)drip(cx,bx+sl-hd.height*.5,midY+hd.width*.3,3,t)}
  if(show&&t>=20&&t<60){const sw=xp('m_saw',0,BW*.62);if(sw){const[hx,hy]=hand(cx),ty=by+BH*.05+depth*BH*.33,a=Math.atan2(ty-hy,slot-hx),L=sw.width;
      const cxs=hx+Math.cos(a)*(L*.46+stroke),cys=hy+Math.sin(a)*(L*.46+stroke);c.fn(g=>{g.beginPath();g.rect(-3000,-3000,8000,by+BH*.05+3000+(t<24?0:depth*BH*.33));g.clip();g.translate(cxs,cys);g.rotate(a);g.drawImage(sw,-L/2,-sw.height/2)})}}
  if(t===60){const sw=xp('m_saw',0,BW*.62);if(sw)cx.P.add(slot-30,by-10,-2,-3,0,null,{img:sw,vr:0})}
  if(t===2)FS('gurgle',.5);if(t===18)FS('wsoft',.5);if(t===20)FS('scream',.9);
  if(show)endPool(cx,d,t,64,slot+sl/2)}
reg(865,'Magic Trick','punch',m_magic);

/* #866 Knife Thrower: the kick knocks him onto a circus wheel that rises behind him, two knives pin him (close calls),
   she kicks the wheel spinning, then the next two don't miss. The wheel sprays blood in a spiral and stops upside down. */
function m_knife(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){const k=A.h*1.1/642;S.k=k;S.wx=X+24;S.wy=GY+4-464*k;S.dx=S.wx-X;S.dy=S.wy-(A.top+A.h*.5);
    const hb=X-WX-150,rim=S.wx-321*k*.82-WX-118;S.ks=[];S.ds=[];S.wd=[];
    S.ctl=chor(cx,[[1,5,'punch',hb],[7,9,'idle',-70],[18,5,'punch',-70],[25,5,'punch',-70],[31,6,'walk',rim],[37,6,'kick',rim],[44,8,'idle',-90],[53,5,'punch',-90],[61,5,'punch',-90]],'win',72,-90);
    /* knife targets on his body (world coords before he is lifted onto the wheel) */
    S.tg=[[A.hx-A.hw*1.05,A.hy-A.hw*.1,0],[X+A.h*.012,GY-A.h*.17,0],[A.hx+A.hw*.05,A.hy-A.hw*.22,1],[X,A.y(.36),1]];
    S.rel=[S.ctl[2]+1,S.ctl[3]+1,S.ctl[7]+1,S.ctl[8]+1]}
  const k=S.k,R=321*k,WXc=S.wx,WYc=S.wy,FT=5;
  /* the wheel rises out of the floor behind him */
  const up=clamp((t-8)/9,0,1),rise=(1-(1-up)**3)*0+(1-up)**2*(R*2+200),wy=WYc+rise;
  if(t===8)FS('grind',.6);if(t===17){FS('slam');cx.shake=mx(cx.shake||0,5)}if(t>=8&&t<18&&t%2===0)for(let i=0;i<3;i++)cx.P.add(WXc+U(-R,R),GY,U(-2,2),U(-2,-.4),U(10,18),[120,110,100],{kind:'smoke',life:U(18,28)});
  /* spin: kicked at her kick contact, eases out to land upside down after two full turns */
  const T0=S.ctl[5],T1=T0+44,TH=PI*5,u=clamp((t-T0)/(T1-T0),0,1),th=t<T0?0:TH*(1-(1-u)**2.4),om=t<T0||t>=T1?0:TH*2.4*(1-u)**1.4/(T1-T0);S.th=th;
  if(t===T0){FS('bash');FS('whoosh')}if(t>T0&&t<T1&&(t-T0)%Math.max(3,fl(4+u*12))===0)FS(u<.6?'whoosh':'wsoft',.55);
  /* lifted by the knock and pinned by the first knife */
  const L0=S.ctl[0],lu=clamp((t-L0)/9,0,1),ly=t<L0?0:S.dy*(lu<1?Math.sin(lu*PI/2)*1.12-.12*lu*lu:1),lx=t<L0?0:S.dx*clamp((t-L0)/7,0,1);
  if(t===L0){FS('punch');FS('bash',.7);spit(cx,A.fx,A.ny,8,4,5);teeth(cx,A.fx,A.ny,2,3)}if(t===L0+8){FS('slam',.7);cx.shake=mx(cx.shake||0,4)}
  const loc=(x,y)=>{const a=th,ox=x+lx-WXc,oy=y+ly-WYc;return[WXc+ox*Math.cos(a)-oy*Math.sin(a),WYc+ox*Math.sin(a)+oy*Math.cos(a)]};
  /* knives: fly from her hand, stick where the target is on landing */
  for(let i=0;i<4;i++){const r=S.rel[i];if(t===r){const[hx,hy]=hand(cx);S.ks[i]={x0:hx,y0:hy,t:r};FS('whoosh',.8)}
    const K=S.ks[i];if(K&&!K.st&&t>=K.t+FT){const tg=S.tg[i],[wx,wy]=loc(tg[0],tg[1]);K.st=1;K.a=Math.atan2(wy-K.y0,wx-K.x0)-th;K.th=th;
      if(tg[2]){FS('squelch');FS(i===2?'bone':'stab',.9);FS('splat',.8);cx.shake=mx(cx.shake||0,6);for(let j=0;j<14;j++)cx.P.add(wx,wy,U(-6,2),U(-6,2),U(1.4,3),BLOODC);rg(cx,'meat',wx,wy,U(-4,-1),U(-6,-2),9,14);S.jit=t;S.wd.push([tg[0],tg[1],i===2?'s_burst':'s_splat',A.h*(i===2?.15:.17),U(0,6)]);for(let j=0;j<3;j++)S.ds.push([Math.hypot(tg[0]+S.dx-WXc,tg[1]+S.dy-WYc)*U(1.05,1.3),Math.atan2(tg[1]+S.dy-WYc,tg[0]+S.dx-WXc)+U(-.5,.5),U(0,6),['s_drop','s_mist','s_blobs'][j],A.h*U(.12,.2)])}
      else{FS('chop');FS('stomp',.5);S.jit=t;if(i===1)FS('scream',.9)}}}
  if(t===S.rel[0]+FT+6)FS('scream',.6);if(S.ks[2]&&S.ks[2].st&&t===S.rel[2]+FT+8)FS('gurgle',.8);
  /* the spray: open wounds sling blood off the spinning wheel (tangential + a little outward) */
  for(let i=2;i<4;i++){const K=S.ks[i];if(!K||!K.st)continue;const tg=S.tg[i],[wx,wy]=loc(tg[0],tg[1]),rx=wx-WXc,ry=wy-WYc,amt=om>.02?4+fl(om*22):t%2===0?1:0;
    for(let j=0;j<amt;j++){const s=U(.8,1.25);cx.P.add(wx,wy,(-ry*om*s+rx*.012)*1.6+U(-.6,.6),(rx*om*s+ry*.012)*1.6+U(-.6,.6),U(1.8,3.6),BLOODC)}
    if(om>.02&&t%7===i)FS('spray',.45);
    if(om>.03&&t%3===i-2&&S.ds.length<30){const ox=tg[0]+S.dx-WXc,oy=tg[1]+S.dy-WYc,ph=Math.atan2(oy,ox)-U(.1,.9),rr=Math.hypot(ox,oy)*U(1.05,1.6);S.ds.push([mn(rr,R*.93),ph,ph+PI/2,Math.random()<.65?'s_streak':'s_drop',A.h*U(.1,.18)])}}
  if(t>=T1-2){const[hx,hy]=loc(A.hx,A.hy);drip(cx,hx,hy+A.hw*.6,2,t);if(t===T1+2)FS('gurgle',.6);if(t===T1+16)FS('squelch',.45)}
  /* draw: stand, disc, him, knives (all on the wheel turn together) */
  const St=xp('m_stand',187*k),Wh=xp('m_wheel',646*k),Kn=xp('m_knife',0,A.h*.3);
  c.fn(g=>{g.beginPath();g.rect(-3000,-3000,8000,GY+6+3000);g.clip();if(St)g.drawImage(St,WXc-327*k,wy+277*k);
    if(Wh){g.translate(WXc,wy);g.rotate(th);g.drawImage(Wh,-Wh.width/2,-Wh.height/2);for(const[r,ph,a,nm,h]of S.ds){const im=xp(nm,h);if(!im)continue;g.save();g.translate(Math.cos(ph)*r,Math.sin(ph)*r);g.rotate(a);g.globalAlpha=.92;g.drawImage(im,-im.width/2,-im.height/2);g.restore()}}});
  if(t<L0){drawR(cx,c,t)}else{const j=S.jit!=null&&t-S.jit<6?(6-(t-S.jit))*.8:0,ps=BD(cx);
    c.fn(g=>{g.translate(WXc,WYc);g.rotate(th);g.translate(-WXc+lx+(j?U(-j,j):0),-WYc+ly);
      for(const p of ps){const x=p.x+(p.ox||0),y=p.y+(p.oy||0);g.drawImage(p.im,x,y)}
      for(const[x,y,nm,h,a]of S.wd){const im=xp(nm,h);if(!im)continue;g.save();g.translate(x,y);g.rotate(a);g.drawImage(im,-im.width/2,-im.height/2);g.restore()}
      if(Kn)for(let i=0;i<4;i++){const K=S.ks[i];if(!K||!K.st)continue;const tg=S.tg[i],L=Kn.width,cut=L*.7;g.save();g.translate(tg[0],tg[1]);g.rotate(K.a);g.drawImage(Kn,0,0,cut,Kn.height,-cut,-Kn.height/2,cut,Kn.height);g.restore()}})}
  /* knives in flight */
  if(Kn)for(let i=0;i<4;i++){const K=S.ks[i];if(!K||K.st||t<K.t)continue;const tg=S.tg[i],[wx,wy]=loc(tg[0],tg[1]),f=(t-K.t)/FT,x=K.x0+(wx-K.x0)*f,y=K.y0+(wy-K.y0)*f-Math.sin(f*PI)*14,a=Math.atan2(wy-K.y0,wx-K.x0);
    drawFR(c,Kn,x,y,a+(i<2?0:0),1)}
  if(t>=T1)endPool(cx,d,t,T1,loc(A.hx,A.hy)[0])}
reg(866,'Knife Thrower','kick',m_knife);

/* #867 Jenga: she reaches into his throat and slides a vertebra out like a Jenga block, flicks it on top of his head;
   his neck drops a notch. Again. The third pull takes the wrong block: the head topples off and the rest of him comes down in slabs. */
function m_jenga(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){const b=X-WX-150;S.ctl=chor(cx,[[3,6,'walk',b],[9,6,'punch',b,'r'],[15,7,'idle',b-60],[25,5,'walk',b],[30,6,'punch',b,'r'],[36,7,'idle',b-60],[46,5,'walk',b],[51,7,'punch',b,'r'],[58,6,'punch',b-40,'r'],[64,8,'idle',b-110]],'win',78,b-110);
    S.ny=A.ny;S.y1=A.y(.4);S.y2=A.y(.56);S.y3=A.y(.72);const r=cutH(cx,.165,0,0,0);S.up=r.top;S.vs=[];S.wd=[];S.sk=0;S.hd=[A.hx,A.top+4]}
  const V=xp('g_vert',0,A.h*.17),vh=V?V.height:20,pulls=[[S.ctl[1],21,27,'gut'],[S.ctl[4],42,48,'rip']],NX=X-tW(cx)*.18,NY=S.ny+A.h*.015;
  for(let i=0;i<2;i++){const[ct,fl0,land,snd]=pulls[i];
    if(t===ct){S.wd.push([NX+U(-3,3),NY+A.h*.02*i,i?'s_splat':'s_drop',A.h*.11,U(0,6)]);FS('squelch');FS(snd);FS('bone',.6);cx.shake=mx(cx.shake||0,4);for(let j=0;j<10;j++)cx.P.add(NX,NY+S.sk,U(-5,-1),U(-4,1),U(1.3,2.8),BLOODC);rxHit(cx,2,.04)}
    if(t===ct+5){FS('snap');FS('ripslow',.8);FS('scream',.9-i*.1);for(let j=0;j<14;j++)cx.P.add(NX,NY+S.sk,U(-6,-2),U(-3,2),U(1.4,3),BLOODC);meatBits(cx,NX,NY,2,-4,.3)}
    if(t>=ct+5&&t<fl0&&V){const[hx,hy]=hand(cx);drawFR(c,V,hx+4,hy-2,-.3+Math.sin(t*.7)*.08,1);drip(cx,hx+4,hy+8,2,t)}
    if(t>=fl0&&t<land&&V){const f2=(t-fl0)/(land-fl0),[x0,y0]=S['fx'+i]||(S['fx'+i]=hand(cx)),[x1,y1]=stackPt(cx,S,A,i,V);drawFR(c,V,x0+(x1-x0)*f2,y0+(y1-y0)*f2-Math.sin(f2*PI)*90,f2*PI*2*(i?-1:1),1);if(t===fl0)FS('whoosh',.7)}
    if(t===land){S.vs.push(i);FS('bone',.8);FS('stomp',.4);rxHit(cx,0,i?-.05:.04);cx.shake=mx(cx.shake||0,2)}}
  /* his neck drops a notch after each pull */
  sink(cx,t,pulls[0][0]+5,5,vh*.75,S.up,'s1');sink(cx,t,pulls[1][0]+5,5,vh*.75,S.up,'s2');S.sk=(S.s1||0)+(S.s2||0);
  if(t>30&&t<62&&!S.c)S.rhold=Math.sin(t*.35)*.03*(t>48?1.7:1);
  if(t===34||t===54)FS('gurgle',.6);
  const C3=S.ctl[7];
  if(t===C3){S.wd.push([NX,NY+A.h*.03,'s_burst',A.h*.13,U(0,6)]);FS('squelch');FS('gut');for(let j=0;j<10;j++)cx.P.add(NX,NY+S.sk,U(-5,-1),U(-4,1),U(1.3,2.8),BLOODC)}
  /* wrong block: the head and the stack come off the top */
  if(t===C3+7){S.c=1;S.rhold=0;fly(cx,S.up,()=>U(3,5),()=>U(-6,-4),()=>U(8,12));FS('decap');FS('ripslow');FS('splatbig');cx.shake=mx(cx.shake||0,8);
    for(const i of S.vs){const[x,y]=stackPt(cx,S,A,i,V);if(V)cx.P.add(x,y,U(-3,4),U(-8,-5),0,null,{img:V,vr:U(-14,14)})}S.vs=[];rg(cx,'spine',X,S.ny,U(-2,1),U(-7,-5),9,A.h*.08)}
  if(t===C3+8)jet(cx,X,S.ny+4,14,-PI/2);
  /* then the rest of the tower comes down: three slabs drop and slide off, alternating sides */
  if(t===C3+12){cutLine(cx,X-300,S.y1-3,X+300,S.y1+3,9);cutLine(cx,X-300,S.y2+3,X+300,S.y2-3,9);cutLine(cx,X-300,S.y3-3,X+300,S.y3+3,9);
    const B=BD(cx);S.sl=[B.filter(p=>p.cy<S.y1),B.filter(p=>p.cy>=S.y1&&p.cy<S.y2),B.filter(p=>p.cy>=S.y2&&p.cy<S.y3)];FS('crush');FS('squelch',.8);
    for(let j=0;j<20;j++)cx.P.add(X,U(S.y1,S.y3),U(-6,6),U(-5,1),U(1.5,3.2),BLOODC)}
  if(S.sl)for(let k=0;k<3;k++){const T=C3+14+k*4,ps=S.sl[k];if(t===T&&ps.length){const dir=k%2?-1:1;fly(cx,ps,()=>dir*U(3,6),()=>U(-3,-1),()=>dir*U(5,9));FS(k===1?'splat':'bone',.8);
      if(k===1){rg(cx,'guts',X,S.y2,U(-3,3),U(-2,0),6,A.h*.18);meatBits(cx,X,S.y2,4,0,.42)}else rg(cx,k?'liver':'ribcage',X,S.y1+10,U(-3,3),U(-4,-2),8,A.h*.1);for(let j=0;j<10;j++)cx.P.add(X,ps[0]?ps[0].cy:S.y2,U(-5,5),U(-4,0),U(1.4,3),BLOODC)}}
  goDown(cx,t,C3+28,1,.012);if(S.c&&t===C3+32)FS('fall');if(S.c&&t>C3+22&&t<C3+60)drip(cx,X+U(-8,8),S.y3,3,t);
  drawR(cx,c,t);
  if(!S.fl){const sx=S.rx||0,a=S.ra||0,px=tX(cx);for(const[x,y,nm,h,r]of S.wd){const im=xp(nm,h);if(!im)continue;const dx=x-px,dy=y-GY;drawFR(c,im,px+sx+dx*Math.cos(a)-dy*Math.sin(a),GY+dx*Math.sin(a)+dy*Math.cos(a),r+a,1)}}
  if(V)for(const i of S.vs){const[x,y]=stackPt(cx,S,A,i,V);drawFR(c,V,x,y,(i?-.08:.06)+(S.ra||0),1)}
  if(S.c)endPool(cx,d,t,C3+12,X)}
function stackPt(cx,S,A,i,V){const h=V?V.height*.62:20,px=tX(cx),a=S.ra||0,x=S.hd[0]+(i?4:-3),y=S.hd[1]+(S.sk||0)-h*(i+.5)+4,dx=x-px,dy=y-GY;return[px+(S.rx||0)+dx*Math.cos(a)-dy*Math.sin(a),GY+dx*Math.sin(a)+dy*Math.cos(a)]}
reg(867,'Jenga','punch',m_jenga);

/* ---- batch 2 helpers ---- */
/* an xprops tool in her hand: grip = fraction along the art (from the left) that sits in her fist */
function hxp(c,cx,nm,L,a=0,grip=.12){const im=xp(nm,0,L);if(!im)return;const[hx,hy]=hand(cx);c.fn(g=>{g.translate(hx,hy);g.rotate(a);g.drawImage(im,-im.width*grip,-im.height/2)})}
function tipOf(cx,nm,L,a=0,grip=.12){const[hx,hy]=hand(cx),d=L*(1-grip)*.96;return[hx+Math.cos(a)*d,hy+Math.sin(a)*d]}
/* whole body drawn about a pivot with rotation / vertical flip and an optional char overlay (k 0..1) */
function drawBody(cx,c,px,py,tx,ty,a,sy=1,ch=0){const S=cx.st,ps=BD(cx);if(ch>0&&!S._chr){S._chr=new Map()}
  c.fn(g=>{g.translate(tx,ty);g.rotate(a);g.scale(1,sy);g.translate(-px,-py);for(const p of ps){const x=p.x+(p.ox||0),y=p.y+(p.oy||0);g.drawImage(p.im,x,y);
    if(ch>0){let q=S._chr.get(p.im);if(!q){q=charIm(p.im);S._chr.set(p.im,q)}g.globalAlpha=mn(1,ch);g.drawImage(q,x,y);g.globalAlpha=1}}})}

/* #868 Champagne: she sabers him like a bottle. The head pops off like the cork and she catches the spray in a flute, then toasts. */
function m_champ(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){const b=X-WX-150;S.ctl=chor(cx,[[2,8,'idle',b-50],[10,6,'walk',b],[16,6,'punch',b,'r'],[22,6,'idle',b-30],[28,22,'punch',b-30,'r'],[50,8,'idle',b-60]],'idle',58,b-60);S.fill=0}
  const CT=S.ctl[2],SL=A.h*.62,FL=A.h*.3;
  if(t===4){FS('wsoft');FS('swipe',.7)}if(t===12)FS('gurgle',.5);
  /* the saber runs up his neck and pops the head */
  if(t>=4&&t<CT+4){const a=swing(t,CT,.55,-1.05,6,3);hxp(c,cx,'m_saber',SL,a,.07);if(t===CT-3)FS('swipe')}
  if(t===CT){const{top}=cutH(cx,.165,-.08);fly(cx,top,1.5,-17,22);FS('decap');FS('snap');FS('bash',.7);cx.shake=mx(cx.shake||0,7);jet(cx,X,A.ny+4,17,-PI/2+.15);jet(cx,X,A.ny+4,13,-PI/2-.1);for(let i=0;i<20;i++)cx.P.add(X,A.ny,U(-3,3),U(-14,-6),U(1.6,3.4),BLOODC)}
  if(t===CT+4){const sw=xp('m_saber',0,SL);if(sw){const[hx,hy]=hand(cx);cx.P.add(hx+SL*.3,hy,-1.5,2,0,null,{img:sw,vr:-5})}FS('chop',.5)}
  if(t>CT&&t<CT+40&&(t-CT)%11===0){jet(cx,X,A.ny+4,12-(t-CT)*.15,-PI/2+U(-.1,.15));FS('spray',.6)}if(t===CT+18||t===CT+34)FS('gurgle',.7);
  /* catch it in the glass: the flute fills while she holds it out under the spray */
  if(t>=CT+6){const fu=xp('m_flute',FL);if(fu){S.fill=clamp((t-CT-12)/30,0,1);const lv=fl(S.fill*16),key='fl'+lv;let im=S[key];
      if(!im){im=crop(fu,0,0,fu.width,fu.height);const g=g2(im),w=fu.width,h=fu.height,top=h*.05,bot=h*.53,y=bot-(bot-top)*lv/16,sp=xp('s_pool',h*.6);
        if(lv>0&&sp){g.save();g.beginPath();g.moveTo(w*.14,top);g.lineTo(w*.86,top);g.lineTo(w*.62,bot);g.lineTo(w*.38,bot);g.closePath();g.clip();g.beginPath();g.rect(0,y,w,h);g.clip();g.globalAlpha=.95;g.drawImage(sp,-sp.width*.3,y-sp.height*.2);g.restore();g.globalAlpha=.45;g.drawImage(fu,0,0);g.globalAlpha=1}S[key]=im}
      const[hx,hy]=hand(cx),win=t>=60,lift=win?-clamp((t-60)/8,0,1)*26:0;c.fn(g=>{g.translate(hx+2,hy+lift);g.rotate(win?-.12:0);g.drawImage(im,-im.width/2,-im.height*.74)})}
    if(t===CT+12)FS('squelch',.5);if(t===60)FS('wsoft',.6);if(t===66)FS('gurgle',.45)}
  goDown(cx,t,CT+26,1,.01);
  drawR(cx,c,t);
  endPool(cx,d,t,CT+8,X)}
reg(868,'Champagne','punch',m_champ);

/* #869 Dentist: forceps. Three teeth, one at a time, then she clamps the tongue and walks it out until it snaps. */
function m_dentist(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){S.mx=A.fx+A.hw*.12;const b=S.mx-A.h*.3*.8-WX-112;S.ctl=chor(cx,[[2,6,'walk',b],[8,7,'punch',b,'r'],[15,5,'idle',b-26],[20,7,'punch',b,'r'],[27,5,'idle',b-26],[32,7,'punch',b,'r'],[39,5,'idle',b-30],[44,8,'punch',b,'r'],[52,16,'idle',b-110]],'win',72,b-110);
    S.mx=A.fx+A.hw*.12;S.my=A.ny-(A.ny-A.ey)*.42}
  const FL=A.h*.3,ang=0,mx0=S.mx+(S.rx||0),my0=S.my,pulls=[S.ctl[1],S.ctl[3],S.ctl[5]],TG=S.ctl[7],SNAP=66;
  for(let i=0;i<3;i++){const ct=pulls[i];
    if(t===ct){FS('bone',.7);FS('punch',.5);rxHit(cx,-2,-.05)}
    if(t===ct+3){FS('snap');FS('scream',.7+i*.1);spit(cx,mx0,my0,18+i*6,-4,4);meatBits(cx,mx0,my0,1+i,-3,.3);rxHit(cx,-3,-.09);cx.shake=mx(cx.shake||0,3)}
    if(t>=ct+3&&t<ct+8){const[x,y]=tipOf(cx,'m_forceps',FL,ang,.18),tm=xp('g_teeth',A.h*.03);if(tm)drawFR(c,tm,x,y,0,1)}
    if(t===ct+8){const[x,y]=tipOf(cx,'m_forceps',FL,ang,.18);rg(cx,'teeth',x,y,U(-3,-1),U(-4,-2),10,A.h*.03);FS('wsoft',.4)}}
  /* the tongue: clamped, pulled out as she backs away, then it tears */
  if(t===TG){FS('squelch');FS('gurgle');rxHit(cx,-2,-.06)}if(t===TG+4)FS('scream');if(t===TG+12)FS('ripslow',.8);
  if(t>=TG+2&&t<SNAP){const[x,y]=tipOf(cx,'m_forceps',FL,ang,.18),ox=mx0-(t>TG+6?mn(14,(t-TG-6)*1.2):0),dx=x-ox,dy=y-my0,L=Math.hypot(dx,dy),tg=xp('g_tongue',A.h*.065);
    if(t>TG+6&&t%2===0)rxHit(cx,-.8,-.012);
    if(tg)c.fn(g=>{g.translate(ox,my0);g.rotate(Math.atan2(dy,dx));g.drawImage(tg,0,-tg.height/2,mx(tg.width*.5,L+6),tg.height)});drip(cx,(ox+x)/2,(my0+y)/2+4,2,t)}
  if(t===SNAP){const[x,y]=tipOf(cx,'m_forceps',FL,ang,.18);rg(cx,'tongue',x,y,-3,-3,-10,A.h*.07);FS('rip');FS('splatbig');FS('snap',.7);cx.shake=mx(cx.shake||0,6);jet(cx,mx0,my0,9,PI*1.1);for(let i=0;i<22;i++)cx.P.add(mx0,my0,U(-7,-1),U(-4,2),U(1.5,3.2),BLOODC);rg(cx,'jaw',mx0,my0+8,-2,-2,6,A.h*.06)}
  goDown(cx,t,SNAP+4,-1,.012);if(t>pulls[0]+3&&t<SNAP+30)drip(cx,mx0,my0,t>SNAP?2:4,t);if(t===SNAP+14)FS('gurgle',.6);
  drawR(cx,c,t);
  if(t>=2&&t<SNAP)hxp(c,cx,'m_forceps',FL,ang,.18);
  if(t===SNAP+1){const fo=xp('m_forceps',0,FL);if(fo){const[hx,hy]=hand(cx);cx.P.add(hx+FL*.3,hy,-2,-3,0,null,{img:fo,vr:7})}}
  endPool(cx,d,t,SNAP,mx0-30)}
reg(869,'Dentist','punch',m_dentist);

/* #870 Spotter: kicked flat on his back, she "spots" him: a barbell dropped on his neck, then one more rep on his chest. */
function m_spotter(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){goDown(cx,0,0,-1,.03);rxHit(cx,-4,0);const[nx]=lyingEnd(cx,-1,X,A.ny),[cx2]=lyingEnd(cx,-1,X,A.y(.33));S.nx=nx;S.cxh=cx2;
    const dn=nx-WX-112,dc=cx2-WX-112;S.ctl=chor(cx,[[8,9,'walk',dn],[18,12,'jump',dn],[38,8,'walk',dc],[46,12,'jump',dc],[60,8,'idle',dc-50]],'win',68,dc-50);FS('slam',.7)}
  const BL=A.h*.62,bb=xp('m_barbell',0,BL),pr=bb?bb.height/2:30;
  const ny=GY-A.hw*.9,drop=(i,T0)=>{/* T0 = landing of her jump */const x=i?S.cxh:S.nx;return{x,T0}};
  const reps=[drop(0,S.ctl[1]+11),drop(1,S.ctl[3]+11)];
  /* the bar: in her hands overhead, let go at the top of the jump, falls on him, rests there */
  let bx=null,by=null;const[hx,hy]=hand(cx);
  if(t>=14&&t<reps[0].T0-6){bx=hx;by=hy-10}
  for(let i=0;i<2;i++){const r=reps[i],L0=r.T0-6,L1=r.T0-1;
    if(t>=L0&&t<L1){const f=(t-L0)/(L1-L0),x0=S['lx'+i]||(S['lx'+i]=hx),y0=S['ly'+i]||(S['ly'+i]=hy-10);bx=x0+(r.x-x0)*f;by=y0+(GY-pr-A.hw*.35-y0)*f*f}
    if(t===L1){FS('crush');FS('bone');FS('splatbig');FS('slam',.8);cx.shake=mx(cx.shake||0,10);
      if(i===0){const hp=BD(cx).filter(p=>p.cy<A.ny);if(!hp.length){const{top}=headOf(cx);S.hp=top}else S.hp=hp;for(const p of S.hp)p.oy=(p.oy||0)-A.h*.05;
        jet(cx,r.x+8,GY-A.hw*.6,13,-PI/2+.5);jet(cx,r.x-6,GY-A.hw*.6,10,-PI/2-.6);for(let j=0;j<24;j++)cx.P.add(r.x,GY-A.hw,U(-7,7),U(-9,-2),U(1.5,3.4),BLOODC);teeth(cx,r.x+20,GY-30,4,4);FS('scream',.6)}
      else{rg(cx,'ribcage',r.x,GY-A.hw*1.2,U(-3,-1),U(-7,-5),8,A.h*.12);rg(cx,'heart',r.x,GY-A.hw,U(1,3),U(-8,-6),10,A.h*.06);meatBits(cx,r.x,GY-A.hw,6,0,.42);jet(cx,r.x,GY-A.hw,14,-PI/2);for(let j=0;j<26;j++)cx.P.add(r.x,GY-A.hw,U(-8,8),U(-10,-2),U(1.5,3.4),BLOODC)}}
    if(t>=L1&&(i===1||t<reps[1].T0-6-8)){bx=r.x;by=GY-pr-A.hw*.35+(t-L1<3?(3-(t-L1))*-4:0)}}
  /* between reps she picks the bar back up */
  const P0=reps[1].T0-6-8;if(t>=P0&&t<reps[1].T0-6){const f=(t-P0)/8;bx=reps[0].x+(hx-reps[0].x)*f;by=(GY-pr-A.hw*.35)+(hy-10-(GY-pr-A.hw*.35))*f;if(t===P0){FS('squelch',.7);FS('gurgle',.6)}}
  if(t===16||t===44)FS('wsoft',.6);if(t===24||t===52)FS('whoosh',.6);if(t===34)FS('gurgle',.5);
  drawR(cx,c,t);
  if(bb&&bx!=null)drawFR(c,bb,bx,by,0,1);
  if(t>reps[0].T0)endPool(cx,d,t,reps[0].T0,S.nx)}
reg(870,'Spotter','kick',m_spotter);

/* #871 BBQ: uppercut him onto a grill that comes up under him; he sizzles; she flips him with a spatula: well done on that side. */
function m_bbq(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){const k=A.h*1.2/953,b=bb7(cx);S.k=k;S.gx=X+36;S.gy=GY+4-(577-162)*k;S.th=(b[2]-b[0])*.5;S.cyB=sy0(cx)+(b[1]+b[3])/2;S.cxB=sx0(cx)+(b[0]+b[2])/2;
    const hb=X-WX-150,fx=S.gx-A.h*.5-WX-118;S.ctl=chor(cx,[[1,5,'punch',hb],[7,9,'idle',-60],[30,10,'walk',fx],[42,7,'punch',fx,'r'],[52,10,'idle',fx-60]],'win',66,fx-60)}
  const k=S.k,L0=S.ctl[0],LAND=L0+14,FLIP=S.ctl[3],gy=S.gy;
  /* grill comes up out of the floor while he is in the air */
  const up=clamp((t-7)/8,0,1),rise=(1-up)**2*(577*k+60);if(t===7)FS('grind',.6);if(t===15){FS('slam',.8);cx.shake=mx(cx.shake||0,4)}
  /* his path: launched, turns flat, lands on the grate (body center rests half a body-width above it) */
  const restY=gy-S.th*.86,restX=S.gx;let bx=S.cxB,by=S.cyB,ba=0,sy=1;
  if(t>=L0&&t<LAND){const f=(t-L0)/(LAND-L0);bx=S.cxB+(restX-S.cxB)*f;by=S.cyB+(restY-S.cyB)*f-Math.sin(f*PI)*A.h*.45;ba=-PI/2*mn(1,f*1.3)}
  else if(t>=LAND){bx=restX;by=restY+(t-LAND<4?(4-(t-LAND))*-3:0);ba=-PI/2}
  if(t===L0){FS('punch');FS('bash',.7);spit(cx,A.fx,A.ny,8,4,5)}
  if(t===LAND){FS('sizzle');FS('burn');FS('scream');FS('slam',.6);cx.shake=mx(cx.shake||0,5)}
  /* the flip: lifted on the spatula, turned over, dropped back down */
  if(t>=FLIP&&t<FLIP+10){const f=(t-FLIP)/10;by-=Math.sin(f*PI)*A.h*.22;sy=Math.cos(f*PI);if(t===FLIP){FS('sizzle');FS('ripslow',.8);for(let i=0;i<4;i++)S.ds=(S.ds||[]).concat([[restX+U(-A.h*.4,A.h*.4),gy-2,'s_streak',A.h*U(.08,.12)]])}}
  else if(t>=FLIP+10)sy=-1;
  if(t===FLIP+10){FS('sizzle');FS('fireburst',.7);FS('splat',.7);cx.shake=mx(cx.shake||0,4)}
  const on=t>=LAND,ch=!on?0:t<FLIP?clamp((t-LAND)/40,0,.35):t<FLIP+5?.35:clamp(.55+(t-FLIP-10)/80,0,.72);
  if(on&&t%9===0)FS(t%18===0?'sizzle':'burn',.7);if(t===LAND+12||t===FLIP+22)FS('gurgle',.6);if(t===LAND+22)FS('scream',.6);
  if(on&&t%3===0)cx.P.add(restX+U(-A.h*.45,A.h*.45),gy-U(10,30),U(-.6,.6),U(-1.8,-.8),U(8,14),[60,56,52],{kind:'smoke',life:U(16,26)});if(t===FLIP+4){meatBits(cx,restX,gy-6,5,0,.4);for(let i=0;i<16;i++)cx.P.add(restX+U(-60,60),gy,U(-2,2),U(-4,0),U(1.4,3),BLOODC)}
  if(on&&t%5===0)cx.P.add(restX+U(-A.h*.4,A.h*.4),gy+4,U(-.3,.3),U(.5,1.5),U(1.4,2.6),BLOODC);
  /* draw: grill, his body (charring), fire licking up the front, grease streaks left on the grate */
  const Gr=xp('m_grill',577*k);
  c.fn(g=>{g.beginPath();g.rect(-3000,-3000,8000,GY+6+3000);g.clip();if(Gr)g.drawImage(Gr,S.gx-Gr.width/2,gy-162*k+rise)});
  if(t<L0)drawR(cx,c,t);else drawBody(cx,c,S.cxB,S.cyB,bx,by,ba,sy,ch);
  if(on)flames(c,restX,gy+8,A.h*(t>=FLIP+10&&t<FLIP+24?.24:.1),A.h*1.0,t,22,1,null,3);
  if(S.ds)for(const[x,y,nm,h]of S.ds){const im=xp(nm,h);if(im)drawFR(c,im,x,y,U(-.05,.05),1)}
  if(t>=30&&t<FLIP+10)hxp(c,cx,'m_spatula',A.h*.4,t<FLIP?.15:-.35,.1);
  if(t===FLIP+10){const sp=xp('m_spatula',0,A.h*.4);if(sp){const[hx,hy]=hand(cx);cx.P.add(hx+30,hy,-2,-3,0,null,{img:sp,vr:-8})}}}
reg(871,'BBQ','punch',m_bbq);

/* ===== batch 3: body horror. A mesh warp bends his own sprite (swelling, sliding skin, twisting, deflating, rippling) ===== */
function triDraw(g,im,s,d){const[a0,b0,a1,b1,a2,b2]=s,[x0,y0,x1,y1,x2,y2]=d,den=a0*(b1-b2)+a1*(b2-b0)+a2*(b0-b1);if(!den)return;
  const A=(x0*(b1-b2)+x1*(b2-b0)+x2*(b0-b1))/den,B=(y0*(b1-b2)+y1*(b2-b0)+y2*(b0-b1))/den,C=(x0*(a2-a1)+x1*(a0-a2)+x2*(a1-a0))/den,D=(y0*(a2-a1)+y1*(a0-a2)+y2*(a1-a0))/den,
    E=(x0*(a1*b2-a2*b1)+x1*(a2*b0-a0*b2)+x2*(a0*b1-a1*b0))/den,F=(y0*(a1*b2-a2*b1)+y1*(a2*b0-a0*b2)+y2*(a0*b1-a1*b0))/den,mx=(x0+x1+x2)/3,my=(y0+y1+y2)/3,
    e=(x,y)=>{const dx=x-mx,dy=y-my,l=Math.hypot(dx,dy)||1;return[x+dx/l*.9,y+dy/l*.9]};
  g.save();g.beginPath();let p=e(x0,y0);g.moveTo(p[0],p[1]);p=e(x1,y1);g.lineTo(p[0],p[1]);p=e(x2,y2);g.lineTo(p[0],p[1]);g.closePath();g.clip();g.transform(A,B,C,D,E,F);g.drawImage(im,0,0);g.restore()}
const OCC=new WeakMap();
function occ(im,nx,ny){let o=OCC.get(im);if(o&&o.nx===nx)return o.m;const w=im.width,h=im.height,D=g2(im).getImageData(0,0,w,h).data,m=new Uint8Array(nx*ny);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const xa=fl(i*w/nx),xb=fl((i+1)*w/nx),ya=fl(j*h/ny),yb=fl((j+1)*h/ny);let f=0;for(let y=ya;y<yb&&!f;y+=2)for(let x=xa;x<xb;x+=2)if(D[(y*w+x)*4+3]>8){f=1;break}m[j*nx+i]=f}
  OCC.set(im,{nx,m});return m}
/* draw image im (top-left at world ox,oy) through the map f(x,y)->[x,y] (world coords) */
function warp(c,im,ox,oy,f,nx=9,ny=20,alpha=1){if(!im)return;const m=occ(im,nx,ny),w=im.width,h=im.height,P=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)P.push(f(ox+i*w/nx,oy+j*h/ny));
  c.fn(g=>{if(alpha<1)g.globalAlpha=alpha;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!m[j*nx+i])continue;const u0=i*w/nx,u1=(i+1)*w/nx,v0=j*h/ny,v1=(j+1)*h/ny,
      p00=P[j*(nx+1)+i],p10=P[j*(nx+1)+i+1],p01=P[(j+1)*(nx+1)+i],p11=P[(j+1)*(nx+1)+i+1];
      triDraw(g,im,[u0,v0,u1,v0,u0,v1],[p00[0],p00[1],p10[0],p10[1],p01[0],p01[1]]);triDraw(g,im,[u1,v0,u1,v1,u0,v1],[p10[0],p10[1],p11[0],p11[1],p01[0],p01[1]])}})}
/* bake pieces into one image (world box) */
function flatten(ps){if(!ps.length)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of ps){const x=p.x+(p.ox||0),y=p.y+(p.oy||0);x0=mn(x0,x);y0=mn(y0,y);x1=mx(x1,x+p.im.width);y1=mx(y1,y+p.im.height)}
  x0=fl(x0);y0=fl(y0);const cv2=cv(Math.ceil(x1-x0)+1,Math.ceil(y1-y0)+1),g=g2(cv2);for(const p of ps)g.drawImage(p.im,p.x+(p.ox||0)-x0,p.y+(p.oy||0)-y0);return{im:cv2,x:x0,y:y0}}
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};

/* #872 Balloon Head: every jab swells his face a little more. Then it keeps going on its own until it pops. */
function m_balloon(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){const b=X-WX-150;S.ctl=chor(cx,[[2,5,'walk',b],[7,5,'punch',b],[12,5,'punch',b-12],[17,5,'punch',b],[22,5,'punch',b-12],[27,6,'punch',b],[34,12,'idle',b-110]],'win',72,b-110);
    S.F=flatten(BD(cx));S.hc=[A.hx,A.hy];S.r0=A.hw*1.15;const R=lumMix(S.F.im,[205,55,70],.6,.5),g=g2(R),gx=A.hx-S.F.x,gy=A.hy-S.F.y,gr=g.createRadialGradient(gx,gy,0,gx,gy,S.r0*1.5);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.6,'rgba(0,0,0,.8)');gr.addColorStop(1,'rgba(0,0,0,0)');g.globalCompositeOperation='destination-in';g.fillStyle=gr;g.fillRect(0,0,R.width,R.height);S.R=R}
  const POP=62,jabs=S.ctl.slice(1,6);let k=0;for(const j of jabs)k+=.13*smooth((t-j)/4);if(t>34)k+=1.25*((clamp((t-34)/(POP-34),0,1))**2.2);S.k=k;
  for(const j of jabs)if(t===j){FS('punch');FS('bash',.6);FS('squelch',.45);rxHit(cx,1.5,.04);spit(cx,A.fx,A.ny-6,5,-3,3)}
  if(t>30&&t<POP&&t%7===0)FS(t%14===0?'ripslow':'gurgle',.55+k*.2);if(t===48)FS('scream',.6);if(t>40&&t<POP&&t%3===0)rxHit(cx,U(-.6,.6),U(-.02,.02));
  if(t<POP){const[hx,hy]=S.hc,r0=S.r0,up=k*r0*.55,F=S.F,wob=t>40?Math.sin(t*1.3)*k*1.5:0;
    const map=(x,y)=>{const dx=x-hx,dy=y-hy,r=Math.hypot(dx,dy)/r0,w=Math.exp(-r*r*1.25),s=1+k*w*1.1;return[hx+dx*s+wob*w,hy+dy*s-up*w]};
    if(t<2)drawR(cx,c,t);else{rxStep(cx);const ox=F.x+(S.rx||0),m2=(x,y)=>map(x-(S.rx||0),y).map((v,i)=>i?v:v+(S.rx||0));warp(c,F.im,ox,F.y,m2,10,22);if(k>.05)warp(c,S.R,ox,F.y,m2,10,22,mn(.92,k*.75))}}
  if(t===POP){const{top}=cutH(cx,.165,0);take(cx,top);const[hx,hy]=S.hc,R=S.r0*(1+S.k*1.1),cy=hy-S.k*S.r0*.55;FS('explode',.7);FS('splatbig');FS('squelch');FS('bone');cx.shake=mx(cx.shake||0,12);
    for(let i=0;i<60;i++){const a=U(0,PI*2),v=U(3,13);cx.P.add(hx+Math.cos(a)*R*.5,cy+Math.sin(a)*R*.5,Math.cos(a)*v,Math.sin(a)*v-3,U(1.6,4.2),BLOODC)}
    rg(cx,'skullA',hx-10,cy,-5,-9,-12,R*.6);rg(cx,'skullB',hx+10,cy,5,-10,14,R*.55);rg(cx,'brain',hx,cy,U(-2,2),-8,9,R*.5);rg(cx,'eye',hx-8,cy,-7,-6,20,R*.22);rg(cx,'jaw',hx,cy+R*.3,2,-4,-8,R*.45);teeth(cx,hx,cy+R*.2,8,6);meatBits(cx,hx,cy,8,0,.45);
    jet(cx,X,A.ny+4,15,-PI/2);jet(cx,X,A.ny+4,11,-PI/2+.4)}
  if(t>=POP){goDown(cx,t,POP+18,-1,.01);if(t===POP+10)FS('gurgle',.7);if(t===POP+24)FS('spray',.5);drawR(cx,c,t);endPool(cx,d,t,POP,X)}}
reg(872,'Balloon Head','punch',m_balloon);

/* #873 Face Off: one slap and his face slides off his skull like a wet mask. He looks down at it. Then the rest goes too. */
function m_faceoff(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){const b=X-WX-150;S.ctl=chor(cx,[[2,6,'walk',b],[8,6,'punch',b],[14,12,'idle',b-90]],'win',40,b-90);const{top}=headOf(cx);S.H=flatten(top);take(cx,top);
    const hh=A.ny-A.top;S.sk=xp('g_skull',hh*1.12);S.hc=[A.hx,(A.top+A.ny)/2+hh*.06]}
  const SL=S.ctl[1],DROP=SL+22,H=S.H;
  if(t===SL){FS('punch');FS('bash');FS('squelch',.7);cx.shake=mx(cx.shake||0,5);rxHit(cx,2,.05);spit(cx,A.fx,A.ny-10,12,-4,4)}
  if(t===SL+3)FS('ripslow');if(t===SL+10)FS('rip',.8);if(t===SL+14)FS('gurgle',.7);if(t===DROP){FS('splat');FS('squelch',.8)}
  drawR(cx,c,t);
  /* the skull under it, glistening */
  const[hx,hy]=S.hc,look=t>DROP+4&&t<DROP+30?smooth((t-DROP-4)/8)*.35:t>=DROP+30?.35:0,sx=S.rx||0;
  if(t>=SL&&S.sk&&!S.skf){c.fn(g=>{g.translate(hx+sx,hy);g.rotate(-look);g.scale(-1,1);g.drawImage(S.sk,-S.sk.width/2,-S.sk.height/2)});
    if(t>SL+2&&t%2===0)cx.P.add(hx+sx+U(-A.hw*.6,A.hw*.6),hy+A.hw*.5,U(-.4,.4),U(0,1),U(1.4,2.8),BLOODC)}
  /* the face: stretches down from the brow, then lets go */
  if(H&&t<DROP){const sag=t<SL?0:smooth((t-SL)/(DROP-SL))*H.im.height*.42,top=H.y,hh=H.im.height;
    const map=(x,y)=>{const v=clamp((y-top)/hh,0,1),wv=Math.sin((x-H.x)*.09+t*.4)*v*2.5;return[x+sx+wv-(t>SL?v*v*3:0),y+sag*Math.pow(v,.55)+(t>SL?Math.sin(v*PI)*sag*.12:0)]};
    if(t<SL)put(c,H.im,H.x+sx,H.y);else warp(c,H.im,H.x,H.y,map,8,14)}
  if(t===DROP&&H){const sag=H.im.height*.42,cvs=cv(H.im.width+20,fl(H.im.height+sag+20)),g=g2(cvs);
    const sub={fn:f=>f(g)};warp(sub,H.im,10,10,(x,y)=>{const v=clamp((y-10)/H.im.height,0,1);return[x-v*v*3,y+sag*Math.pow(v,.55)]},8,14);
    cx.P.add(H.x+sx+H.im.width/2,H.y+sag*.6+H.im.height/2,-1,1,0,null,{img:cvs,vr:-3});for(let i=0;i<18;i++)cx.P.add(hx+sx,hy,U(-3,3),U(-2,3),U(1.4,3),BLOODC);S.H=null}
  if(t===DROP+30)FS('gurgle',.6);if(t===DROP+38){S.skf=1;if(S.sk)cx.P.add(hx+sx,hy,-2,-3,0,null,{img:S.sk,vr:-9});FS('bone');jet(cx,X,A.ny,12,-PI/2)}
  goDown(cx,t,DROP+40,1,.012);if(t>=SL)endPool(cx,d,t,SL+6,hx-20)}
reg(873,'Face Off','punch',m_faceoff);

/* #874 Unscrew: she takes his head like a jar lid and twists. Click, click, click. It comes off with the spine still hanging from it. */
function m_unscrew(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){const b=X-WX-150;S.ctl=chor(cx,[[2,6,'walk',b],[8,38,'punch',b,'r'],[46,12,'idle',b-160]],'idle',58,b-160);const{top}=headOf(cx);S.H=flatten(top);take(cx,top);S.hc=[A.hx,A.hy]}
  const T0=12,T1=44,POP=46,DROP=80,H=S.H,[hx,hy]=S.hc,u=clamp((t-T0)/(T1-T0),0,1),th=PI*4*(u<1?smooth(u)*.9+u*.1:1),lift=smooth((t-24)/22)*A.h*.1,cs=Math.cos(th),sxv=(cs<0?-1:1)*(.62+.38*Math.abs(cs));
  if(t>T0&&t<=T1+2){const q=fl(th/(PI/2)),pq=S.q||0;if(q>pq){S.q=q;FS(q%2?'snap':'bone',.8);if(q>3)FS('crush',.5);cx.shake=mx(cx.shake||0,2+q*.4);spit(cx,hx-6,A.ny,6+q,U(-3,3),3);if(q>4)cx.P.add(hx,A.ny-lift*.5,U(-4,4),U(-3,0),U(1.5,3),BLOODC)}}
  if(t===T0+2)FS('scream');if(t===30)FS('gurgle',.8);if(t===36)FS('ripslow',.8);
  drawR(cx,c,t);const sx=S.rx||0,sp=xp('g_spine',A.h*.05);
  /* the gap: twisted neck meat and the spine stretching out of it */
  if(lift>2&&t<POP&&sp)c.fn(g=>{g.translate(hx+sx,A.ny-lift*.55);g.rotate(PI/2);g.scale(lift/sp.width*1.4,Math.cos(th*.5)*.6+.7);g.drawImage(sp,-sp.width/2,-sp.height/2)});
  if(H&&t<POP)c.fn(g=>{g.translate(hx+sx,hy-lift);g.rotate(Math.sin(th)*.05);g.scale(sxv,1);g.drawImage(H.im,H.x-hx,H.y-hy)});
  if(t===POP){FS('decap');FS('ripslow');FS('splatbig');cx.shake=mx(cx.shake||0,8);jet(cx,X,A.ny,16,-PI/2+.2);jet(cx,X,A.ny,11,-PI/2-.3);for(let i=0;i<24;i++)cx.P.add(hx,A.ny,U(-6,6),U(-9,-2),U(1.5,3.4),BLOODC);meatBits(cx,hx,A.ny,4,0,.4)}
  /* trophy: head in her fist, spine swinging under it */
  if(t>=POP&&t<DROP&&H&&sp){const[px,py]=hand(cx),sw=Math.sin(t*.45)*.35*Math.exp(-(t-POP)/30),L=A.h*.32;
    c.fn(g=>{g.translate(px+6,py-H.im.height*.6);g.rotate(sw);g.save();g.rotate(PI/2);g.drawImage(sp,0,-sp.height/2,L,sp.height);g.restore();g.rotate(-sw);g.drawImage(H.im,H.x-hx,H.y-hy-H.im.height*.25)});drip(cx,px+6+Math.sin(sw)*-L,py-H.im.height*.6+L,2,t)}
  if(t===DROP&&H){const[px,py]=hand(cx);cx.P.add(px+6,py,1,-2,0,null,{img:H.im,vr:8});rg(cx,'spine',px+6,py+30,2,-1,-6,A.h*.07);S.H=null;FS('wsoft',.6)}
  if(t===POP+20)FS('gurgle',.7);if(t===POP+30)FS('spray',.5);if(t===DROP+6)FS('bone',.6);
  goDown(cx,t,POP+18,1,.012);if(t>=POP)endPool(cx,d,t,POP,X)}
reg(874,'Unscrew','punch',m_unscrew);

/* #875 Deboned: she reaches down his throat and pulls his skull and spine out. With nothing holding him up, he folds into a pile of skin. */
function m_debone(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){const b=X-WX-150;S.ctl=chor(cx,[[2,6,'walk',b],[8,8,'punch',b,'r'],[16,14,'idle',b-140]],'idle',46,b-140);S.F=flatten(BD(cx));S.m=[A.fx+A.hw*.1,A.ny-(A.ny-A.ey)*.4]}
  const CT=S.ctl[1],Y0=CT+4,Y1=CT+20,F=S.F,[mx0,my0]=S.m,q=smooth((t-Y0)/16),SK=xp('g_skull',(A.ny-A.top)*1.1),SP=xp('g_spine',A.h*.06),GU=xp('g_guts',A.h*.16);
  if(t===CT){FS('squelch');FS('gurgle');spit(cx,mx0,my0,10,-4,3)}if(t===Y0){FS('ripslow');FS('snap');FS('scream',.7);jet(cx,mx0,my0,11,PI*1.05)}if(t===Y0+6)FS('gut');if(t===Y0+10)FS('rip');if(t===Y1){FS('splatbig');FS('snap',.8);jet(cx,mx0,my0,9,PI*.9);cx.shake=mx(cx.shake||0,6)}
  if(t>Y1&&t<Y1+40&&t%9===0)FS(t%18===0?'squelch':'gurgle',.55);
  /* the body: pulled toward her at the mouth, then sinking and spreading like an empty suit */
  const[hx,hy]=t>=CT?hand(cx):[mx0,my0],pull=t<Y0?0:t<Y1?Math.sin((t-Y0)/(Y1-Y0)*PI)*.9:0,wob=t>Y1?Math.sin(t*.6)*5*Math.exp(-(t-Y1)/12):0,sx=S.rx||0;
  const map=(x,y)=>{const hgt=(GY-y)/A.h,sq=1-.8*q,w=Math.exp(-(((x-mx0)**2+(y-my0)**2)/(A.hw*A.hw*3.2)));let X2=X+(x-X)*(1+q*1.1*(1-hgt)*(1-hgt)),Y2=GY-(GY-y)*sq+Math.sin(x*.11+y*.07)*q*5;
    X2+=(hx-mx0)*w*pull*.35+wob*(1-hgt);Y2+=(hy-my0)*w*pull*.35;return[X2+sx,Y2]};
  if(t<2)drawR(cx,c,t);else warp(c,F.im,F.x,F.y,map,10,22);
  /* what comes out: guts first, then spine, skull in her fist */
  const mo=map(mx0,my0);
  if(t>=Y0&&t<Y1+2){const dx=hx-mo[0],dy=hy-mo[1],L=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
    if(GU&&t>Y0+4)c.fn(g=>{g.translate(mo[0],mo[1]);g.rotate(a);g.drawImage(GU,0,-GU.height/2,mx(10,L*.45),GU.height)});
    if(SP)c.fn(g=>{g.translate(mo[0],mo[1]);g.rotate(a);g.drawImage(SP,0,-SP.height/2,mx(10,L),SP.height)});if(t%2===0)drip(cx,(mo[0]+hx)/2,(mo[1]+hy)/2,1,0)}
  if(t>=Y0&&t<52&&SK){const sw=t>Y1?Math.sin(t*.5)*.3*Math.exp(-(t-Y1)/20):0;if(t>=Y1&&SP)c.fn(g=>{g.translate(hx,hy+SK.height*.3);g.rotate(PI/2+sw);g.drawImage(SP,0,-SP.height/2,A.h*.42,SP.height)});
    c.fn(g=>{g.translate(hx,hy);g.scale(-1,1);g.drawImage(SK,-SK.width/2,-SK.height/2)});if(t>Y1)drip(cx,hx,hy+A.h*.4,3,t)}
  if(t===Y1+2&&GU)cx.P.add(mo[0]-20,mo[1],-2,-1,0,null,{img:GU,vr:-4});
  if(t===52){if(SK)cx.P.add(hx,hy,2,-5,0,null,{img:SK,vr:12});rg(cx,'spine',hx,hy+40,1,-4,-9,A.h*.12);FS('wsoft',.6);FS('bone',.6)}
  if(t>Y0)endPool(cx,d,t,Y0,X-10)}
reg(875,'Deboned','punch',m_debone);

/* #876 Shockwave: one punch to the sternum and the hit ripples through him like water. The third ripple tears him open. */
function m_shock(cx,t,c,d){seam(cx,t);const S=cx.st,A=AN(cx),X=tX(cx);
  if(t===0){const b=X-WX-150;S.ctl=chor(cx,[[2,6,'walk',b],[8,10,'punch',b,'r'],[18,12,'idle',b-110]],'win',60,b-110);S.F=flatten(BD(cx));S.wd=[]}
  const CT=S.ctl[1],v=A.h/15,F=S.F,P=S.P||[X-A.hw,A.y(.34)],END=CT+34,sx=S.rx||0;
  if(t===CT){const[hx,hy]=hand(cx);S.P=[hx+8,hy];FS('punch');FS('blast',.7);FS('bash');cx.shake=mx(cx.shake||0,9)}
  const fronts=[[CT,14],[CT+8,20],[CT+16,28]],hh=A.ny-A.top;
  if(t>=CT&&t<END){const k=(t-CT)%8;if(k===0){FS('slam',.6);FS('squelch',.7)}if(k===4)FS('gurgle',.5)}
  const map=(x,y)=>{const dx=x-P[0],dy=y-P[1],r=Math.hypot(dx,dy)||1;let dsp=0;for(const[t0,am]of fronts){if(t<t0)continue;const rho=(t-t0)*v,z=(r-rho)/17;dsp+=am*Math.exp(-z*z)*Math.sin((r-rho)*.4)*mx(0,1-rho/(A.h*1.6))}return[x+dx/r*dsp+sx,y+dy/r*dsp]};
  /* wounds open where the second front passes, the third bursts the head and chest */
  if(t>=CT+8&&t<CT+22&&t%2===0){const rho=(t-CT-8)*v;for(let i=0;i<2;i++){const a=U(0,PI*2),x=P[0]+Math.cos(a)*rho,y=P[1]+Math.sin(a)*rho;if(x>F.x+10&&x<F.x+F.im.width-10&&y>A.top+A.hw&&y<GY-10&&Math.abs(x-X)<A.hw*1.1){S.wd.push([x,y,['s_splat','s_drop','s_burst'][i+(t%3?0:1)],A.h*U(.06,.1),U(0,6)]);for(let j=0;j<6;j++)cx.P.add(x,y,U(-4,4),U(-4,1),U(1.3,2.8),BLOODC)}}}
  const HB=CT+16+fl(Math.hypot(A.hx-P[0],A.hy-P[1])/v);
  if(t===HB){const{top}=cutH(cx,.165,0);take(cx,top);S.F=flatten(BD(cx));FS('explode',.6);FS('splatbig');FS('bone');cx.shake=mx(cx.shake||0,10);
    for(let i=0;i<50;i++){const a=U(0,PI*2),vv=U(3,12);cx.P.add(A.hx,A.hy,Math.cos(a)*vv,Math.sin(a)*vv-2,U(1.6,4),BLOODC)}rg(cx,'skullA',A.hx,A.hy,-4,-9,-12,hh*.75);rg(cx,'skullB',A.hx,A.hy,5,-8,13,hh*.7);rg(cx,'brain',A.hx,A.hy,0,-7,8,hh*.6);rg(cx,'eye',A.hx,A.hy,-6,-5,18,hh*.3);rg(cx,'jaw',A.hx,A.hy+hh*.3,3,-4,-9,hh*.5);teeth(cx,A.hx,A.hy+hh*.3,6,5);jet(cx,X,A.ny,14,-PI/2)}
  if(t===HB+3){const[px,py]=P;rg(cx,'ribcage',px,py,-4,-6,-8,A.h*.11);rg(cx,'heart',px,py,-6,-4,10,A.h*.05);rg(cx,'lungs',px,py,-3,-5,6,A.h*.09);meatBits(cx,px,py,8,-3,.45);for(let i=0;i<30;i++)cx.P.add(px,py,U(-9,2),U(-6,3),U(1.6,3.6),BLOODC);FS('gut');FS('splat');S.wd.push([px+A.hw*.4,py,'s_burst',A.h*.22,0])}
  if(t<END){if(t<2)drawR(cx,c,t);else warp(c,S.F.im,S.F.x,S.F.y,t>=CT?map:(x,y)=>[x+sx,y],10,22)}else drawR(cx,c,t);
  for(const[x,y,nm,h,a]of S.wd){const im=xp(nm,h);if(!im)continue;const[wx,wy]=t<END&&t>=CT?map(x,y):[x+sx,y];if(!S.fl||t<END)drawFR(c,im,wx,wy,a,1)}
  if(t===END)S.wd=[];goDown(cx,t,END,1,.012);if(t===END+6)FS('fall');if(t>=CT+8)endPool(cx,d,t,CT+10,X)}
reg(876,'Shockwave','punch',m_shock);
/* ===== e36: review fixes, part 1 =====
   Finishers that used to end with the loser simply gone now leave remains:
   char  = charred skeleton stands in the fire, then collapses into a pile
   pile  = charred skeleton falls apart straight away (the move already showed one)
   acid  = bare skeleton stands in the melt, then sinks into a bone pile
   husk  = the charred body breaks apart where it stood, skull rolls out
   ash   = the body crumbles into a grey heap with a skull on top
   chunks= the body breaks into bloody chunks
   ice   = the frozen body shatters into shaded ice chunks */
const RM_GREY=cx=>memo7(cx,'rmGrey',()=>lumMix(cx.L,[120,116,110],.9,.55)),RM_RUST=cx=>memo7(cx,'rmRust',()=>lumMix(cx.L,[150,70,30],.9,.55));
const RM_ACID=cx=>{const S=skelArt(cx);return S&&[memo7(cx,'rmAcid',()=>lumMix(S[0],[150,255,90],.35,.7)),S[1],S[2]]};
function rmSkull(cx,x,y,vx){const sk=gp('skull',.8);if(sk)cx.P.add(x,y,vx,-4,0,null,{img:sk,vr:U(-.2,.2)})}
function rmPile(cx,kind){const A=AN(cx),x=A.tx,by=A.bot;if((cx.P._sk||0)>=1){for(const nm of['ribcage','bone1','bone2','armbone','pelvis']){const b=gp(nm,.75);if(b)cx.P.add(x+U(-50,50),by-30,U(-4,4),U(-6,-2),0,null,{img:kind==='char'?memo7(cx,'rmB'+nm,()=>lumMix(b,[40,28,22],.85,.3)):b,vr:U(-14,14)})}return}const bp=gp('bonepile',kind==='char'?.9:.8);
  if(bp){const im=kind==='char'?memo7(cx,'rmBp',()=>lumMix(bp,[40,28,22],.85,.3)):bp;cx.P.add(x,by-im.height*.6,U(-.5,.5),-1,0,null,{img:im,vr:0})}}
function remains(cx,c,t,T,kind){if(t<T)return;const A=AN(cx),X=A.tx,dt=t-T;
  if(kind==='char'||kind==='acid'){const S=kind==='char'?skelArt(cx,'charskel'):RM_ACID(cx);if(!S)return;
    if(dt<14){const sink=kind==='acid'?dt*2.2:0;c.fn(g=>{g.save();g.beginPath();g.rect(-4000,-4000,9000,A.bot+4000);g.clip();g.globalAlpha=mn(1,.4+dt/8);g.drawImage(S[0],S[1]+U(-1,1),S[2]+sink);g.restore()});
      if(dt===0){dropSkulls(cx.P);FS(kind==='char'?'sizzle':'gurgle');FS('bone',.6)}if(kind==='char'&&dt%3===0)for(let i=0;i<4;i++)ember(cx,X+U(-40,40),A.y(U(.1,.9)),1);if(kind==='acid'&&dt%4===0)FS('sizzle',.5)}
    if(dt===14){chunkz(cx.P,S[0],S[1],S[2]+(kind==='acid'?30:0),34,3,4);rmPile(cx,kind==='char'?'char':'bone');FS('bone');FS('crush',.8);cx.shake=mx(cx.shake||0,6)}return}
  if(kind==='husk'||kind==='ash'||kind==='rust'){const im=kind==='husk'?charBody(cx):kind==='ash'?RM_GREY(cx):RM_RUST(cx),col=kind==='husk'?[50,40,34]:kind==='ash'?[130,126,120]:[150,80,40];
    if(dt<32)crumble(cx,c,im,sx0(cx),sy0(cx),dt,30,col,'rm'+kind);if(dt===2)FS(kind==='husk'?'crush':'crumble',.7);if(dt===22){rmPile(cx,kind==='husk'?'char':'bone');FS('bone',.8)}return}
  if(dt!==0)return;
  if(kind==='pile'){dropSkulls(cx.P);const S=skelArt(cx,'charskel');if(S)chunkz(cx.P,S[0],S[1],S[2],34,3,4);rmPile(cx,'char');FS('bone');FS('crush',.8);return}
  if(kind==='chunks'){chunkz(cx.P,cx.L,sx0(cx),sy0(cx),34,8,9);bloodburst(cx.P,X,A.y(.4),40,8,9);FS('splatbig');FS('gut');return}
  if(kind==='flat'){const fb=memo7(cx,'rmFlat',()=>{const im=cx.L,b=bbox(im)||[0,0,im.width,im.height],cr=crop(im,b[0],b[1],b[2]-b[0],b[3]-b[1]);return tint(resize(cr,cr.width*1.7,mx(8,cr.height*.16)),[120,0,0],.35)});
    cx.P.add(X,A.bot-fb.height/2,0,0,0,null,{img:fb,vr:0,g:.55});bloodburst(cx.P,X-60,A.bot-10,30,12,4);bloodburst(cx.P,X+60,A.bot-10,30,12,4);for(const nm of['armbone','bone2'])if(gp(nm,.7))cx.P.add(X+U(-30,30),A.bot-20,U(-9,9),U(-9,-4),0,null,{img:gp(nm,.7),vr:U(-20,20)});FS('crush');return}
  if(kind==='ice'){chunkz(cx.P,iceBody(cx),sx0(cx),sy0(cx),30,8,9);bloodburst(cx.P,X,A.y(.4),18,6,6);FS('ice');FS('crush',.7);return}}
const FIX_REMAINS={1:[28,'char'],22:[50,'char'],155:[36,'char'],176:[50,'char'],213:[40,'char'],228:[24,'pile'],233:[52,'char'],249:[36,'char'],298:[36,'char'],466:[78,'pile'],471:[60,'ash'],543:[30,'char'],147:[66,'char'],563:[74,'pile'],646:[70,'pile'],
  2:[40,'husk'],32:[36,'husk'],165:[44,'husk'],247:[70,'husk'],329:[70,'husk'],458:[40,'husk'],461:[44,'husk'],463:[40,'husk'],514:[30,'husk'],449:[24,'char'],
  5:[34,'acid'],34:[40,'acid'],162:[44,'acid'],299:[52,'acid'],
  14:[36,'ash'],198:[48,'husk'],202:[48,'rust'],203:[50,'ash'],211:[20,'husk'],451:[30,'husk'],699:[48,'husk'],503:[46,'ash'],567:[70,'husk'],280:[30,'husk'],205:[30,'char'],
  21:[30,'chunks'],49:[18,'flat'],51:[20,'flat'],55:[20,'flat'],166:[16,'flat'],225:[16,'flat'],229:[16,'flat'],119:[23,'flat'],838:[30,'chunks'],777:[40,'chunks'],435:[40,'char'],268:[46,'husk'],431:[36,'chunks'],432:[44,'chunks'],664:[40,'ice']};
for(const f of LIST){const r=FIX_REMAINS[f.n];if(!r)continue;const o=f.fx;f.fx=(cx,t,c,d)=>{o(cx,t,c,d);remains(cx,c,t,r[0],r[1])}}
/* ===== e37: review fixes, part 2 =====
   1) hands-on kills (rips, tears, pops) used to happen with the winner standing at her mark: she now walks in and
      does it by hand. When the original move hit too early to walk in first, the move is pushed back a few ticks and
      the loser stands until she arrives.
   2) energy kills keep their distance but she now casts (special) at the moment it lands.
   3) blood clouds: on any tick that adds a huge burst, most of the plain blood dots are thinned out so the cut,
      the reveal and the body pieces can be seen. Body pieces, organs and bones are never removed. */
const NC_A={"482": 31, "483": 3, "484": 3, "485": 57, "486": 5, "487": 9, "488": 20, "489": 5, "491": 27, "492": 35, "493": 31, "494": 71, "495": 9, "496": 13, "497": 9, "498": 20, "500": 7, "501": 11, "518": 11, "519": 11, "520": 6, "521": 21, "522": 7, "523": 5, "524": 10, "525": 11, "526": 7, "527": 13, "528": 35, "529": 9, "530": 7, "531": 7, "532": 11, "533": 9, "539": 1, "540": 11, "542": 11, "558": 11, "559": 9, "560": 15, "573": 11, "576": 17, "577": 11, "578": 41, "579": 19, "580": 9, "581": 11, "582": 31, "583": 37, "584": 25, "585": 11},NC_B={"503": 49, "505": 45, "507": 7, "508": 45, "509": 9, "510": 56, "512": 9, "513": 71, "514": 53, "515": 43, "516": 39, "517": 51, "561": 31, "562": 65, "563": 75, "564": 47, "566": 59, "567": 93, "568": 25, "570": 19, "572": 31, "574": 43, "575": 47},NC_THIN=new Set([482, 483, 484, 485, 486, 487, 488, 489, 491, 492, 493, 494, 495, 496, 497, 498, 500, 501, 503, 505, 507, 508, 509, 510, 511, 512, 513, 514, 515, 516, 517, 518, 519, 520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 535, 539, 540, 542, 558, 559, 560, 561, 562, 563, 564, 566, 567, 568, 570, 572, 573, 574, 575, 576, 577, 578, 579, 580, 581, 582, 583, 584, 585, 729, 730, 731, 732, 733, 734, 735, 736, 738, 739, 741]);

function ncThin(cx,n0){const p=cx.P.p;if(p.length-n0<90)return;let blood=0;for(let i=n0;i<p.length;i++)if(!p[i].img)blood++;if(blood<90)return;
  const keep=mx(.22,70/blood),out=p.slice(0,n0);for(let i=n0;i<p.length;i++){const q=p[i];if(q.img||U(0,1)<keep)out.push(q)}cx.P.p=out}
for(const f of LIST){const n=f.n,o=f.fx;
  if(NC_A[n]!=null){const K=NC_A[n],D=mx(0,14-K),K2=K+D;
    f.fx=(cx,t,c,d)=>{if(t===0)moves(cx,[[0,6,'walk',45],[6,mx(1,K2-12),'walk',92],[K2-6,13,'punch',116],[K2+7,8,'block',104]],'win',K2+26,100);
      const n0=cx.P.p.length;if(t<D){stand7(cx,c);if(t===D-1)FS('whoosh',.6)}else o(cx,t-D,c,d);if(NC_THIN.has(n))ncThin(cx,n0)}}
  else if(NC_B[n]!=null){const K=NC_B[n];
    f.fx=(cx,t,c,d)=>{if(t===0)moves(cx,[[mx(0,K-8),16,'special',0]],'win',K+30,0);const n0=cx.P.p.length;o(cx,t,c,d);ncThin(cx,n0)}}
  else if(NC_THIN.has(n)){f.fx=(cx,t,c,d)=>{const n0=cx.P.p.length;o(cx,t,c,d);ncThin(cx,n0)}}}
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
/* ===== e39: review fixes, part 4 — framing, nothing left floating, pits, bombs ===== */
/* 1) remains stay in frame: body parts, organs, bones and weapons bounce off soft walls near the screen edges instead of
      sliding out of shot (plain blood drops are free to fly) */
{const _st=Parts.prototype.step;Parts.prototype.step=function(){_st.call(this);const L=90,R=W-120;
  for(const q of this.p)if(q.img){if(q.x>R){q.x=R;if(q.vx>0)q.vx*=-.3}else if(q.x<L){q.x=L;if(q.vx<0)q.vx*=-.3}}}}
/* 2) nothing left floating: from tick 78 on, any body piece or prop that was given no gravity (hovering trophies,
      telekinesis, hung pieces) starts to fall, so everything is on the floor before the finisher ends */
for(const f of LIST){const o=f.fx;f.fx=(cx,t,c,d)=>{o(cx,t,c,d);if(t>=78&&t<=80)for(const q of cx.P.p)if(q.img&&!q.rest&&q.g<.3&&q.kind!=='fadeimg')q.g=.55}}
/* 3) pits and hell-grabs: once he has been dragged under, the floor spits a skull and an arm bone back up and they land */
const PIT_IDS=new Set([26,37,139,144,146,150,151,234,289,290,291,328,557,251,265]);
/* 4) bombs: the wait before the blast is tense — the fuse spits sparks at him, he shakes, and the camera trembles */
const BOMB_K={152:37,153:37,154:41,156:35,157:41,295:41,300:41};
for(const f of LIST){const n=f.n,o=f.fx;
  if(PIT_IDS.has(n))f.fx=(cx,t,c,d)=>{o(cx,t,c,d);if(t===64){const sk=gp('skull',.85),ab=gp('armbone',.8);if(sk)cx.P.add(LX+U(-20,20),GY-6,U(-3,3),-15,0,null,{img:sk,vr:U(-12,12)});if(ab)cx.P.add(LX+U(-20,20),GY-6,U(-4,4),-13,0,null,{img:ab,vr:U(-18,18)});bloodburst(cx.P,LX,GY-6,40,5,14);FS('splat');FS('bone',.7)}};
  const K=BOMB_K[n];if(K)f.fx=(cx,t,c,d)=>{o(cx,t,c,d);if(t>=6&&t<K-1){const A=AN(cx);if(t%2===0)for(let i=0;i<5;i++)cx.P.add(A.tx+U(-30,30),A.y(.45)+U(-30,30),U(-3,3),U(-4,1),U(1.5,3),[255,200,80],{life:12,kind:'spark',g:.2});cx.shake=mx(cx.shake||0,1+(t/K)*3);if(t%6===0)FS('fire',.35);if(t===10)FS('scream',.7)}}}
/* 5) one person, one skull: every skull-bearing piece (skull, skull+spine, bone pile, the head end of a skeleton that breaks
      apart) is counted, and once one is on screen any further skull is dropped. Random gibs, remains and pit payoffs all obey it. */
const SKULLY=new Set(['skull','skullspine','bonepile']);
{const _gp=gp;gp=function(nm,sc,flip){const im=_gp(nm,sc,flip);if(im&&SKULLY.has(nm))im._sk=1;return im}}
{const _sa=skelArt;skelArt=function(cx,kind){const S=_sa(cx,kind);if(S&&S[0]){S[0]._skel=1;/* a skeleton on screen already has his skull */if(cx&&cx.P&&!cx.P._skRes){cx.P._skRes=1;if((cx.P._sk||0)<1)cx.P._sk=1}}return S}}
{const _ch=chunks;chunks=function(P,im,x0,y0,...a){if(im&&im._skel){if(P._skRes){P._sk=0;P._skRes=0}P._skCut=y0+im.height*.2;try{return _ch(P,im,x0,y0,...a)}finally{P._skCut=null}}return _ch(P,im,x0,y0,...a)}}
{const _add=Parts.prototype.add;Parts.prototype.add=function(x,y,vx,vy,r,col,o={}){const im=o&&o.img;
  if(im){if(this._skCut!=null&&y<this._skCut)im._sk=1;if(im._sk){if((this._sk||0)>=1)return;this._sk=(this._sk||0)+1}}return _add.call(this,x,y,vx,vy,r,col,o)}}
function dropSkulls(P){P.p=P.p.filter(q=>!(q.img&&q.img._sk));P._sk=0;P._skRes=0}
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
/* ---------- hooks the game calls ---------- */
const TICKS=TOTAL*2;   /* the game runs at 60 frames a second, the moves at 30 */
function uOf(){const st=STAGES[G.stage];return((st&&st.fsize)||1)/K}
function sheetReady(c){const SH=c&&c.sheet&&!c.custom&&BUILTIN_SHEETS[c.sheet];return !!(SH&&SH.ok)}
function loadSet(k){try{const a=JSON.parse(localStorage.getItem(k)||'[]');return new Set(Array.isArray(a)?a:[])}catch(e){return new Set()}}
function saveSet(k,set){try{localStorage.setItem(k,JSON.stringify([...set]))}catch(e){}}
const loadSeen=()=>loadSet('tlv-fat-seen');
/* inside update(): picks the move with the fight's own random, so both screens online pick the same one */
function start(att,def){if(!sheetReady(att.c)||!sheetReady(def.c))return null;
  const n=API.force!=null?API.force:null;let idx=n!=null?LIST.findIndex(f=>f.n===n):-1;
  /* a fighter with finishers of his own only ever does those; everyone else never does them */
  const own=[],gen=[];const also=(typeof FIN_ALSO!=='undefined'&&FIN_ALSO[att.c.id])||[];LIST.forEach((f,i)=>{if(f.only){if(f.only===att.c.id)own.push(i)}else{gen.push(i);if(also.includes(f.n))own.push(i)}});const ALL=own.length?own:gen;
  if(idx<0){/* online both screens must pick the same one, so it is a plain draw from the fight's random */
    if(G.type==='online'||G.net4)idx=ALL[fl(Math.random()*ALL.length)];
    else{/* offline: never repeat one until every finisher has been seen, then start a fresh round of them */
      const seen=loadSeen();let pool=ALL.filter(i=>!seen.has(LIST[i].n));
      if(!pool.length){for(const i of ALL)seen.delete(LIST[i].n);pool=ALL.slice()}idx=pool[fl(Math.random()*pool.length)];
      seen.add(LIST[idx].n);saveSet('tlv-fat-seen',seen)}}
  const dir=att.x<=def.x?1:-1,u=uOf(),gap=(LX-WX)*u,room=130*u;
  let dx=def.x;if(dir>0)dx=clamp(dx,WL+gap+10,WR-room);else dx=clamp(dx,WL+room,WR-gap-10);
  const ax=clamp(dx-dir*gap,WL,WR);
  return{att,def,t:0,fat:LIST[idx].n,seed:(Math.random()*1e9)|0,dir,a0:att.x,d0:def.x,a1:ax,d1:dx}}
function update(F){const k=mn(1,F.t/24),e=k*k*(3-2*k);F.att.x=F.a0+(F.a1-F.a0)*e;F.def.x=F.d0+(F.d1-F.d0)*e;F.att.facing=F.dir;F.def.facing=-F.dir;F.att.vx=F.def.vx=0;F.att.y=F.def.y=GROUND;
  /* the fight only moves on once the whole move has been shown (a slow frame never cuts it short); a hidden tab gives up after 4 more seconds */
  return F.t>=TICKS&&(G.type==='online'||drawnOut(F)||F.t>=TICKS+240)}   /* online keeps the fixed clock: rollback replays ticks without drawing */
const SETTLE=60;
function drawnOut(F){return !FV.cx||FV.key!==F.seed||FV.i>=TOTAL}
/* visual side: rebuilds itself whenever a new move starts, and catches up to the fight's clock */
function sides(){const F=G.fin;if(F)return[F.att,F.def];if(!FV.cx)return null;return FV.side?[G.f2,G.f1]:[G.f1,G.f2]}
function ensure(){const F=G.fin;if(F&&F.fat&&F.seed!==FV.key){const att=F.att,def=F.def;let fat=LIST.find(f=>f.n===F.fat);
    if(fat.props&&!PA.ok){const free=LIST.filter(f=>!f.props&&!f.only);fat=free[F.seed%free.length]}
    VR=mkRng(F.seed);FV.key=F.seed;FV.hold=0;FV.fat=fat;FV.i=0;FV.frame=null;FV.done=false;FV.side=att===G.f2?1:0;FV.dir=F.dir;FV.cx=newCx(att,def,fat)}
  if(!FV.cx)return false;
  if(!F&&!(G.roundEnd&&G.roundEnd.fat)){reset();return false}
  /* once the move's timeline is over, keep running it a little longer while the result is on screen, so everything still flying lands */
  let goal;if(F&&F.t<TICKS)goal=mn(TOTAL-1,fl(F.t/2));else{FV.hold=(FV.hold||0)+1;goal=mn(TOTAL-1+SETTLE,TOTAL-1+fl(FV.hold/2))}let n=0;
  while(FV.i<=goal&&n<12){const t0=performance.now();try{step(FV.i)}catch(e){if(FV.i<TOTAL)console.warn('fatality',FV.fat&&FV.fat.n,e);FV.i=FV.i<TOTAL?TOTAL:TOTAL+SETTLE;break}FV.ms=mx(FV.ms||0,performance.now()-t0);FV.i++;n++}
  return !!FV.frame}
function reset(){FV.key=null;FV.cx=null;FV.frame=null;FV.i=0;CUR=null}
function active(){return !!FV.cx&&(!!G.fin||!!(G.roundEnd&&G.roundEnd.fat))}
function pose(){const P=FV.frame&&FV.frame.pose;if(!P)return{an:'idle',k:0};const c=FV.cx.win,n=nFrames(c,P.an);return{an:P.an,k:clamp(P.k|0,0,n-1)}}
function mapX(x,def){return def.x+(x-LX)*uOf()*FV.dir}
/* drawn where the fighters go: the winner by the game itself, then the move's layers */
function drawWorld(){if(!(G.fin&&G.fin.fat)&&!active())return false;if(!ensure())return false;const S2=sides();if(!S2)return false;const[att,def]=S2,fr=FV.frame,u=uOf();NB=!S.blood;
  if(fr.pre&&fr.pre.length){ctx.save();screenT();for(const f of fr.pre){ctx.fillStyle=rgba(f.fill);ctx.fillRect(0,0,960,540)}ctx.restore();useCam(1)}
  const P=fr.pose,sx=att.x,sy=att.y,sf=att.facing;att.x=mapX(P.x,def);att.y=GROUND-(P.lift||0)*u;att.facing=FV.dir;
  try{drawFighterLit(att,'fpose')}finally{att.x=sx;att.y=sy;att.facing=sf}useCam(1);
  ctx.save();ctx.translate(def.x,GROUND);ctx.scale(FV.dir*u,u);ctx.translate(-LX,-GY);
  for(const op of fr.ops){ctx.save();try{op(ctx)}catch(e){}ctx.restore()}
  for(const op of fr.top){ctx.save();try{op(ctx)}catch(e){}ctx.restore()}
  ctx.restore();NB=false;return true}
function sy2(y,def){return w2s(def.x,GROUND+(y-GY)*uOf())[1]}
/* drawn over everything: full-screen flashes and tints, screen tricks, and the words */
function drawScreen(){if(!active()||!FV.frame)return;const fr=FV.frame,S2=sides();if(!S2)return;const def=S2[1],z=cam.z*uOf();NB=!S.blood;screenT();
  for(const f of fr.fills){const y0=f.y0<=0?0:sy2(f.y0,def),y1=f.y1>=H?540:sy2(f.y1,def);ctx.fillStyle=rgba(f.fill);ctx.fillRect(0,y0,960,y1-y0)}
  for(const o of fr.sops)o(ctx);
  const fade=G.roundEnd&&G.roundEnd.fat?mx(0,1-G.roundEnd.t/20):1;
  let gore=false;for(const T of fr.texts){if(T.s==='GORETALITY'){gore=true;if(fade<=0)continue;ctx.save();ctx.globalAlpha=fade;bloodText(ctx,T.s,480,150,FV.gt++,1.25);ctx.restore();continue}const size=Math.round(T.size*mn(.9,z*1.05)),y=sy2(T.y,def);
    const yy=T.top?118+(T.y-60)*.75:mx(140,y+size*.55);ctx.save();ctx.globalAlpha=T.a/255*1;ctx.font=`${size}px ${GOTH}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    const xx=T.top?480:clamp(w2s(def.x,GROUND)[0],size*2.2,960-size*2.2);ctx.lineWidth=mx(3,size*.12);ctx.strokeStyle='#050506';ctx.strokeText(T.s,xx,yy);ctx.fillStyle=rgba(T.col,255);ctx.fillText(T.s,xx,yy);ctx.restore()}
  if(!gore)FV.gt=0;NB=false}
function shake(){const s=FV.shk;FV.shk*=.9;if(FV.shk<.3)FV.shk=0;return s*.75}
function playing(){return !!FV.cx&&FV.i<TOTAL}
/* ===== e42: review follow-up (Dec 12) — fixes found by playing every finisher after b83 =====
   1) sounds that played nothing: 'crumble' (ash and rust remains) and 'stab' are not in the sound bank, so those beats were silent
   2) dragged under and gone: the floor (or portal, lava, trapdoor) spits a skull and an arm bone back up, like the other pit kills
   3) torn apart into mist: organs and bones fall out where he was torn, so something lands
   4) burnt or dissolved to dust: a bone pile is left where he stood; the freeze-dry kill shatters into shaded ice chunks
   5) tentacles: the painted tentacle no longer flips upside down and fills the screen once it has sunk below the floor
   6) SPLAT!: flat red ovals on the lens replaced with the painted blood splats the other lens kills use (patched in m_splat itself)
   7) The Sunken Place: was silent for its first second and a half, and again at the end
   8) quiet endings: if nothing has made a sound for half a second near the end, a soft gory drip plays, so no finisher goes silent before GORETALITY */
{const _FS=FS,FS_ALIAS={crumble:'crush',stab:'squelch'};FS=function(g,v){return _FS(FS_ALIAS[g]||g,v)}}
function e42pit(cx,t,T,char){if(t!==T)return;const tn=im=>char&&im?memo7(cx,'e42c'+im.width,()=>lumMix(im,[40,28,22],.85,.3)):im;
  const sk=tn(gp('skull',.85)),ab=tn(gp('armbone',.8)),rb=tn(gp('ribcage',.7));
  if(sk)cx.P.add(LX+U(-20,20),GY-6,U(-3,3),-15,0,null,{img:sk,vr:U(-12,12)});if(ab)cx.P.add(LX+U(-20,20),GY-6,U(-4,4),-13,0,null,{img:ab,vr:U(-18,18)});
  if(rb)cx.P.add(LX+U(-20,20),GY-6,U(-3,3),-11,0,null,{img:rb,vr:U(-10,10)});
  bloodburst(cx.P,LX,GY-6,50,5,14);FS(char?'sizzle':'splat');FS('bone',.7);if(char)for(let i=0;i<10;i++)ember(cx,LX+U(-40,40),GY-U(5,60),1)}
function e42gibs(cx,t,T,x,y){if(t!==T)return;const A=AN(cx),X=x!=null?x:A.tx,Y=y!=null?y:A.y(.45);
  for(const nm of['guts','heart','lungs','liver','meat1','meat2','ribcage','spine','armbone','bone2','pelvis']){const im=gp(nm,.75);if(im)cx.P.add(X+U(-30,30),Y+U(-30,30),U(-7,7),U(-14,-4),0,null,{img:im,vr:U(-16,16)})}
  rmSkull(cx,X,Y-30,U(-3,3));bloodburst(cx.P,X,Y,140,14,14);cx.shake=mx(cx.shake||0,10);FS('splatbig');FS('gut');FS('bone',.7)}
function e42bones(cx,t,T,kind){if(t!==T)return;const A=AN(cx);rmPile(cx,kind);rmSkull(cx,A.tx+U(-20,20),A.bot-40,U(-2,2));
  bloodburst(cx.P,A.tx,A.bot-20,30,8,6);FS('bone');FS('crush',.7);if(kind==='char')for(let i=0;i<12;i++)ember(cx,A.tx+U(-50,50),A.bot-U(5,90),1)}
const E42_PIT={70:64,137:60,141:60,148:64,190:60,231:[60,1],254:62,379:60,426:56},E42_GIBS={82:31,260:20,263:25},
  E42_BONES={296:[70,'char'],637:[66,'char'],498:[70,'bone']},E42_ICE={437:44};
for(const f of LIST){const n=f.n,o=f.fx;let g=null;
  if(E42_PIT[n]!=null){const v=E42_PIT[n],T=Array.isArray(v)?v[0]:v,ch=Array.isArray(v)&&v[1];g=(cx,t)=>e42pit(cx,t,T,ch)}
  else if(E42_GIBS[n]!=null){const T=E42_GIBS[n];g=(cx,t)=>e42gibs(cx,t,T)}
  else if(E42_BONES[n]){const[T,k]=E42_BONES[n];g=(cx,t)=>e42bones(cx,t,T,k)}
  else if(E42_ICE[n]!=null){const T=E42_ICE[n];g=(cx,t,c)=>remains(cx,c,t,T,'ice')}
  else if(n===557)g=(cx,t)=>{if(t===1)FS('wdark',.8);if(t===14)FS('rumble',.7);if(t===28)FS('wdark',.6);if(t===76)FS('gurgle',.6);if(t===88)FS('splat',.5)};
  if(g)f.fx=(cx,t,c,d)=>{o(cx,t,c,d);g(cx,t,c,d)}}
{const _dt=drawTentacle;drawTentacle=function(g,x0,y0,pts,w0,col,t){const e=pts[pts.length-1];if(e[1]>y0-8)return;return _dt(g,x0,y0,pts,w0,col,t)}}
for(const f of LIST){const o=f.fx;f.fx=(cx,t,c,d)=>{o(cx,t,c,d);if(t>=66&&t<96&&cx._ls!=null&&FV.i-cx._ls>=14)FS(t%2?'gurgle':'splat',.35)}}

/* ===== e43: one body, one of each part (Dec 17) =====
   The loser has one skull, one ribcage, one spine, one pelvis, one heart, one brain, one jaw, one tongue, one pair of lungs,
   one liver and two eyes. Every painted piece (gore sheet and the realistic g_* pieces) is labelled with the parts it shows, and
   the label follows it through recolours, turns, flips and resizes. When a piece joins the scene:
   - a single part that is already there is not added again (a second heart from a random gib burst simply doesn't appear);
   - a bigger piece that holds several parts (a skeleton, a bone pile, a skull on its spine) takes their place: the loose
     copies already lying there are taken away, so the pile doesn't sit next to its own spare skull.
   A skeleton drawn by hand (skelArt) books the skull, ribs, spine and pelvis while it is on screen.
   Random gib bursts now pick each organ at most once and fill up with meat and bones. */
const PARTS1={skull:['skull'],ribcage:['ribcage'],spine:['spine'],pelvis:['pelvis'],heart:['heart'],brain:['brain'],jaw:['jaw'],tongue:['tongue'],lungs:['lungs'],liver:['liver'],
  eye1:['eye'],eye2:['eye'],skullspine:['skull','spine'],bonepile:['skull','ribcage'],skeleton:['skull','ribcage','spine','pelvis','jaw'],charskel:['skull','ribcage','spine','pelvis','jaw'],
  g_skull:['skull'],g_skullA:['skull'],g_skullB:['skull'],g_ribcage:['ribcage'],g_spine:['spine'],g_heart:['heart'],g_brain:['brain'],g_jaw:['jaw'],g_tongue:['tongue'],
  g_lungs:['lungs'],g_liver:['liver'],g_eye:['eye'],
  /* Dec 17 gore art: a split skull (two halves and shards) is still one skull */
  skulltop:['skull'],skullface:['skull'],shard1:['skull'],shard2:['skull'],shard3:['skull'],shard4:['skull'],brain2:['brain'],stomach:['stomach'],
  ribL:['ribcage'],ribR:['ribcage'],pelvis2:['pelvis'],eyenerve:['eye'],heartsplit:['heart'],jaw2:['jaw'],
  /* Dec 17 detailed set: composites count as every part they show */
  skullburst:['skull','brain','eye'],spineskull:['skull','spine'],heart2:['heart'],guts2:['gutpile'],torsotop:['ribcage','spine'],armtorn:['arm'],legtorn:['leg'],arm:['arm'],leg:['leg'],skullgf:['skull'],skullspg:['skull','spine']};
const PART_W={skulltop:.45,skullface:.45,shard1:.1,shard2:.1,shard3:.08,shard4:.05,ribL:.5,ribR:.5};
const PART_MAX={eye:2,arm:2,leg:2};
const G4C=new Set(['skullburst','spineskull','torsotop','skullspg']);
{const _g=gp;gp=function(nm,sc,flip){const im=_g(nm,sc,flip);if(im&&PARTS1[nm]){im._pt=PARTS1[nm];if(PART_W[nm])im._pw=PART_W[nm];if(G4C.has(nm))im._g4=1}return im}}
{const _x=xp;xp=function(nm,h,w){const im=_x(nm,h,w);if(im&&PARTS1[nm])im._pt=PARTS1[nm];return im}}
{const pass=f=>function(im,...a){const o=f(im,...a);if(o&&im&&o!==im){if(im._pt){o._pt=im._pt;if(im._pw)o._pw=im._pw;if(im._sk)o._sk=im._sk;if(im._g4)o._g4=1}if(im._body)o._body=1}return o};
  tint=pass(tint);resize=pass(resize);rot=pass(rot);flipLR=pass(flipLR);flipTB=pass(flipTB);fade=pass(fade);copy=pass(copy);mapPix=pass(mapPix)}
{const _sa=skelArt;skelArt=function(cx,kind){const S=_sa(cx,kind);if(S&&S[0]&&cx&&cx.P){const u=cx.P._u||(cx.P._u={});for(const k of['ribcage','spine','pelvis','jaw'])u[k]=mx(u[k]||0,1)}return S}}
{const _add=Parts.prototype.add;Parts.prototype.add=function(x,y,vx,vy,r,col,o={}){const im=o&&o.img;
  /* a chunk of the loser's own head (the body breaking into pieces) counts as part of his one skull */
  if(im&&this._sb&&!im._pt){const H=this._sb,w=im.width,h=im.height,ox=mn(x+w/2,H[2])-mx(x-w/2,H[0]),oy=mn(y+h/2,H[3])-mx(y-h/2,H[1]);
    if(ox>0&&oy>0&&ox*oy>.35*w*h){im._pt=['skull'];im._sbt=1;im._pw=mn(1,ox*oy/mx(1,(H[2]-H[0])*(H[3]-H[1])))}}
  if(im&&this._hb&&!im._pt){const H=this._hb,w=im.width,h=im.height,ox=mn(x+w/2,H[2])-mx(x-w/2,H[0]),oy=mn(y+h/2,H[3])-mx(y-h/2,H[1]);
    if(ox>0&&oy>0&&ox*oy>.35*w*h){im._pt=['skull'];im._hc=1;im._pw=mn(1,ox*oy/mx(1,(H[2]-H[0])*(H[3]-H[1])))}}
  const pt=im&&im._pt;if(!pt)return _add.call(this,x,y,vx,vy,r,col,o);
  const u=this._u||(this._u={}),wt=im._pw||1,full=k=>(u[k]||0)+(pt.length>1?1:wt)>(PART_MAX[k]||1)+.05;
  /* his head is still on him (or lying with his body) when this move ends: no spare painted skull */
  if(this._hk&&pt.includes('skull')&&!im._hc)return;
  /* a skeleton drawn by hand is on screen: its skull is the skull */
  if(this._skRes&&pt.includes('skull')&&!im._hc&&!im._sbt)return;
  if(this._hk&&!this._hko&&!im._hc&&pt.some(k=>k==='brain'||k==='jaw'||k==='tongue'||k==='eye'||k==='face'))return;
  /* a painted skull or skeleton beats loose chunks of his head: those chunks go */
  if(pt.includes('face')&&!im._hc){const C=CUR;if(C&&C.st._hr&&C.st._dbt!=null&&C.st._dbt>=(C.st._t|0)-1){let h=0;for(const p of BD(C))h+=headShare(C,p)[0];if(h>.5)return}}
  if(pt.includes('skull')&&!im._hc){if(this.p.some(q=>q.img&&q.img._big))return;
    const C=CUR;if((pt.length===1||im._g4)&&C&&C.st._hr&&C.st._dbt!=null&&C.st._dbt>=(C.st._t|0)-1){let h=0;for(const p of BD(C))h+=headShare(C,p)[0];if(h>.5)return}}
  if(pt.includes('skull')&&!im._hc&&(u.skull||0)>0){let hc=0;this.p=this.p.filter(q=>{if(q.img&&q.img._hc){hc+=q.img._pw||1;return false}return true});u.skull=mx(0,(u.skull||0)-hc)}
  if(pt.length>1){const hit=pt.filter(full);if(hit.length){const drop=new Set(hit);
      this.p=this.p.filter(q=>{const qp=q.img&&q.img._pt;if(!qp||qp.length>1||!drop.has(qp[0]))return true;u[qp[0]]-=q.img._pw||1;if(q.img._sk&&this._sk)this._sk--;return false});
      if(pt.some(full))return}}
  else if(full(pt[0]))return;
  const n0=this.p.length;const r_=_add.call(this,x,y,vx,vy,r,col,o);if(this.p.length>n0)for(const k of pt)u[k]=(u[k]||0)+(pt.length>1?1:wt);return r_}}
{const _ch=chunks;chunks=function(P,im,x0,y0,...a){if(im&&im._skel&&P){const b=bbox(im);if(b){const w=b[2]-b[0],h=b[3]-b[1];P._sb=[x0+b[0]+w*.25,y0+b[1],x0+b[0]+w*.75,y0+b[1]+h*.14];try{return _ch(P,im,x0,y0,...a)}finally{P._sb=null}}}if(im&&im._body&&P){const b=bbox(im);if(b){P._hb=[x0+b[0],y0+b[1],x0+b[2],y0+b[1]+(b[3]-b[1])*.15];try{return _ch(P,im,x0,y0,...a)}finally{P._hb=null}}}return _ch(P,im,x0,y0,...a)}}

/* how much of the loser's head a body piece holds (piece at its own spot before any move), 0..1 of the head, and of the piece */
function headShare(cx,p){const H=cx&&cx.st._hr;if(!H||!p||!p.im)return[0,0];const ox=mn(p.x+p.im.width,H[2])-mx(p.x,H[0]),oy=mn(p.y+p.im.height,H[3])-mx(p.y,H[1]);if(ox<=0||oy<=0)return[0,0];const o=ox*oy;return[o/mx(1,(H[2]-H[0])*(H[3]-H[1])),o/mx(1,p.im.width*p.im.height)]}
{const _db=drawB;drawB=function(cx,c,t,j){cx.st._dbt=cx.st._t;return _db(cx,c,t,j)}}
/* body pieces thrown into the air keep count of the head they carry */
{const _fly=fly;fly=function(cx,ps,...a){for(const p of ps||[]){const[sh,own]=headShare(cx,p);if(sh>.3&&p.im&&!p.im._pt){p.im._pt=['skull'];p.im._hc=1;p.im._pw=mn(1,sh);if(own<.5)p.im._big=1}}return _fly(cx,ps,...a)}}
const HEADORG_OK=new Set([576, 580, 584, 585, 599, 622, 701, 705, 725, 730, 731, 733, 782, 831, 869, 873, 878]);/* moves that are about taking out his brain, eyes, jaw or tongue */
const HEADKEEP=new Set([4,42,116,133,154,157,159,169,171,172,178,182,185,215,217,222,243,256,274,283,284,295,300,303,482,483,484,485,492,500,509,511,512,520,522,525,527,530,531,540,559,560,568,572,574,577,578,579,580,581,582,583,584,585,586,587,588,589,590,592,593,594,595,596,597,598,599,602,604,605,606,607,608,609,610,613,614,615,617,618,620,622,625,626,628,629,630,631,633,643,647,648,669,673,677,678,679,680,686,687,696,698,700,701,705,707,708,712,713,716,721,724,725,730,731,733,735,736,738,739,741,742,743,745,748,749,751,752,753,754,755,759,761,762,763,766,769,770,771,772,774,776,778,782,784,785,796,817,818,820,823,825,830,831,834,835,837,865,866,867,868,869,870,873,874,877,878,881,883,884]);
for(const f of LIST){const o=f.fx,hk=HEADKEEP.has(f.n);f.fx=(cx,t,c,d)=>{if(t===0){if(cx.L){cx.L._body=1;const b=bbox(cx.L);if(b){const x=sx0(cx),y=sy0(cx);cx.st._hr=[x+b[0],y+b[1],x+b[2],y+b[1]+(b[3]-b[1])*.15]}}for(const h of cx.hurt||[])if(h&&h[0])h[0]._body=1;if(hk){cx.P._hk=1;cx.st._hk=1;if(HEADORG_OK.has(f.n))cx.P._hko=1}}cx.st._t=t;return o(cx,t,c,d)}}
{const ONE=new Set(['heart','lungs','brain','eye1','eye2','liver','tongue','jaw','stomach']),FILL=['bone1','bone2','bone3','armbone','armmeat','guts','meat1','meat2','meat3','fleshstrip','fleshchunk','splinters','gutcoil','fleshstrip','fleshchunk','rib1','guts2'],ALT={brain:[['brain2',.5]],heart:[['heartsplit',.3],['heart2',.45]],eye1:[['eyenerve',.4]],eye2:[['eyenerve',.4]],jaw:[['jaw2',.5]]};
  goreBurst=function(P,x,y,n=10,speed=14,up=20,skull=true){if(!GA.ok)return;const pick=[];if(CUR){if(CUR.st._skull)skull=false;if(skull)CUR.st._skull=1;CUR.st._gb=(CUR.st._gb|0)+1}
    if(CUR&&CUR.st._hk)skull=false;let extra=0;if(skull){const r=U(0,1);let sp=1;if(r<.4){pick.push('skullface','skulltop','shard'+RI(1,4));extra=2}else if(r<.65)pick.push('skullburst');else if(r<.82){pick.push('spineskull');sp=0}else pick.push('skull');if(U(0,1)<.35){pick.push('ribL','ribR');extra++}else pick.push('ribcage');if(sp)pick.push('spine');pick.push(U(0,1)<.4?'pelvis2':'pelvis')}const used=P._u||{},HEADO=new Set(['brain','eye1','eye2','jaw','tongue']),org=[...ONE].filter(k=>!(used[PARTS1[k][0]]>=(PART_MAX[PARTS1[k][0]]||1))&&!(CUR&&CUR.st._hk&&HEADO.has(k)));
    for(let i=org.length-1;i>0;i--){const j=RI(0,i);[org[i],org[j]]=[org[j],org[i]]}
    while(pick.length<n+extra){const nm=org.length&&U(0,1)<.45?org.pop():FILL[RI(0,FILL.length-1)];pick.push(nm)}
    for(let nm of pick.slice(0,n+extra)){if(ALT[nm]){const q=U(0,1);let c=0;for(const[a,p]of ALT[nm]){c+=p;if(q<c){nm=a;break}}}const im=gp(nm,U(.85,1.1),U(0,1)>.5);if(!im)continue;const a=U(-PI,0);
      P.add(x+U(-20,20),y+U(-30,20),cos(a)*U(speed*.35,speed),-U(up*.35,up),0,null,{img:im,vr:U(-22,22),gp:1})}}}
const API={start,update,ensure,reset,active,playing,pose,drawWorld,drawScreen,shake,preload,force:null,dbg:()=>FV,stats:()=>({ms:FV.ms,i:FV.i,fat:FV.fat&&FV.fat.n}),list:()=>LIST.map(f=>({n:f.n,name:f.name,props:f.props})),TICKS};
return API})();
