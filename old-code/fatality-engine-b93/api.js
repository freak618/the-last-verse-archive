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
const API={start,update,ensure,reset,active,playing,pose,drawWorld,drawScreen,shake,preload,force:null,dbg:()=>FV,stats:()=>({ms:FV.ms,i:FV.i,fat:FV.fat&&FV.fat.n}),list:()=>LIST.map(f=>({n:f.n,name:f.name,props:f.props})),TICKS};
return API})();
