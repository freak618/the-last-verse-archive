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
