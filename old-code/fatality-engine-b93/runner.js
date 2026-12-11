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
function srcOf(nm){let c=SRC.get(nm);if(c)return c;const M=PROP_META[nm];c=cv(M[2],M[3]);g2(c).drawImage(PA.img,M[0],M[1],M[2],M[3],0,0,M[2],M[3]);SRC.set(nm,c);return c}
function prop(name,o={}){const[nm,ops]=ALIAS[name]||[name,''];const key=nm+'|'+ops+'|'+(o.h||0)+'|'+(o.w||0)+'|'+(o.flip?1:0)+(o.raw?'r':'')+'|'+(CUR?CUR.sc:1).toFixed(3);let im=PRC.get(key);if(im)return im;
  const M=typeof PROP_META!=='undefined'&&PROP_META[nm];if(!M||!PA.ok)return cv(2,2);
  let src=srcOf(nm);
  if(ops.includes('v'))src=flipTB(src);if(ops.includes('h'))src=flipLR(src);
  const k=o.raw?1:(CUR?CUR.sc:1)*(SHRINK[nm]||1);let s=1;if(o.h)s=o.h*k/src.height;else if(o.w)s=o.w*k/src.width;
  im=resize(src,src.width*s,src.height*s);if(o.flip)im=flipLR(im);PRC.set(key,im);if(PRC.size>80)PRC.delete(PRC.keys().next().value);return im}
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
