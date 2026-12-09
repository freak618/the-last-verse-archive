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
