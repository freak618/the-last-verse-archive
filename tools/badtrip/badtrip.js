/* Bad-trip rooms (b148): one engine that makes the ten trip paintings move. Every op works on the painting itself
   so nothing drawn here is a flat coded shape:
   pulse  - a feathered piece of the painting grows and shrinks (beating hearts, chomping mouths, a breathing couch)
   zoom   - an endless zoom into a spiral or a tunnel (two copies cross-fading, clipped to the screen/window/ellipse)
   rot    - a round feathered piece slowly turns (the kaleidoscope's centre, a washer drum)
   eye    - painted eyes whose irises roll around and stare at the fighters, with a blink now and then
   hang   - something hanging from a pivot swings (bulbs, a chandelier, the eyeball mobile)
   rock   - something standing on the floor rocks (rocking horse, rocking chair)
   jitter - TV static that crawls
   trip   - the whole room: double vision in two colours, a slow colour cycle, a breathing dark vignette and,
            every few seconds, a "freak-out" where it all gets worse for a moment. Lower graphics settings skip the heavy parts. */
ALIVE_FX.badtrip=function(g,rc,t,o){const im=rc.im,k=rc.k;if(!im||!k||!dmReady(im))return;const X=x=>rc.x+x*k,Y=y=>rc.y+y*k,lo=S.gfx==='medium'||S.gfx==='lowend';
  const F=[G.f1,G.f2].filter(f=>f).map(f=>[(f.x-rc.x)/k,(f.y-rc.y)/k]);
  const beat=(per,ph)=>{const u=(((t+(ph||0))%per)+per)%per/per;return Math.max(0,Math.exp(-Math.pow((u-.08)/.05,2))+.7*Math.exp(-Math.pow((u-.3)/.06,2)))};
  const breath=(per,ph)=>.5+.5*Math.sin((t+(ph||0))/per*6.283);
  const freak=o.freak?(()=>{const u=t%o.freak;return u<70?Math.sin(u/70*Math.PI):0})():0;
  const feather=(sx,sy,w,h,ell,src)=>{const c=dmCv(w,h),q=c.getContext('2d');q.drawImage(src||im,sx,sy,w,h,0,0,w,h);q.globalCompositeOperation='destination-in';
    const m=dmCv(w,h),mq=m.getContext('2d');mq.translate(w/2,h/2);mq.scale(1,h/w);const gr=mq.createRadialGradient(0,0,w*.5*(ell||.7),0,0,w*.5);gr.addColorStop(0,'#000');gr.addColorStop(1,'rgba(0,0,0,0)');mq.fillStyle=gr;mq.fillRect(-w/2,-w/2,w,w);q.drawImage(m,0,0);return c};
  if(!o._c)o._c=[];
  o.ops.forEach((p,i)=>{if(lo&&p.heavy)return;let C=o._c[i];
    if(p.t==='pulse'){if(!C)C=o._c[i]=feather(p.x-p.w/2,p.y-p.h/2,p.w,p.h,p.ell);
      const lv=p.beat?beat(p.per||60,p.ph):breath(p.per||200,p.ph),a=(p.a||.05)*(1+freak*.8),sx=1+a*lv*(p.sx==null?1:p.sx),sy=1+a*lv*(p.sy==null?1:p.sy),ax=p.ax==null?p.x:p.ax,ay=p.ay==null?p.y:p.ay;
      g.save();g.translate(X(ax),Y(ay));g.scale(sx,sy);g.drawImage(C,(p.x-p.w/2-ax)*k,(p.y-p.h/2-ay)*k,p.w*k,p.h*k);g.restore();
      if(p.glow)STLK.gl(g,X(p.x),Y(p.y),p.glow[0]*k,p.glow[1],(p.glow[2]||.3)*lv)}
    else if(p.t==='zoom'){const src=im,[x0,y0,x1,y1]=p.box,w=x1-x0,h=y1-y0,sx0=x0,sy0=y0,cx=p.c?p.c[0]-x0:w/2,cy=p.c?p.c[1]-y0:h/2;
      const qq=Math.min(1,Math.round(k*20)/20);if(C&&C.q!==qq)C=null;if(!C){const W=Math.ceil(w*qq),H=Math.ceil(h*qq);C=o._c[i]={cv:dmCv(W,H),q:qq};if(p.fe){const m=dmCv(W,H),mq=m.getContext('2d'),e=Math.min(W,H)*p.fe,w=W,h=H;mq.fillStyle='#000';mq.fillRect(0,0,w,h);mq.globalCompositeOperation='destination-out';for(const[gx0,gy0,gx1,gy1,rx,ry,rw,rh]of[[0,0,e,0,0,0,e,h],[w,0,w-e,0,w-e,0,e,h],[0,h,0,h-e,0,h-e,w,e],[0,0,0,e,0,0,w,e]]){const gr=mq.createLinearGradient(gx0,gy0,gx1,gy1);gr.addColorStop(0,'#000');gr.addColorStop(1,'rgba(0,0,0,0)');mq.fillStyle=gr;mq.fillRect(rx,ry,rw,rh)}C.m=m}if(p.ell){const m=dmCv(W,H),mq=m.getContext('2d');mq.translate(W/2,H/2);mq.scale(1,H/W);const gr=mq.createRadialGradient(0,0,W*.5*(p.ell),0,0,W*.5);gr.addColorStop(0,'#000');gr.addColorStop(1,'rgba(0,0,0,0)');mq.fillStyle=gr;mq.fillRect(-W/2,-W/2,W,W);C.m=m}}
      const q=C.cv.getContext('2d');q.setTransform(C.q,0,0,C.q,0,0);q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,w,h);if(p.under){q.drawImage(src,sx0,sy0,w,h,0,0,w,h)}
      const per=(p.per||240)/(1+freak),Z=p.z||1.8;for(const ph of[0,.5]){const u=((t/per+ph)%1),s=Math.pow(Z,u),al=Math.sin(u*Math.PI);q.globalAlpha=al;q.save();q.translate(cx,cy);q.scale(s,s);q.rotate((p.spin||0)*u);q.drawImage(src,sx0,sy0,w,h,-cx,-cy,w,h);q.restore()}
      q.globalAlpha=1;if(C.m){q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='destination-in';q.drawImage(C.m,0,0)}
      g.save();if(p.rects){g.beginPath();for(const[a,b,c,d]of p.rects)g.rect(X(a),Y(b),(c-a)*k,(d-b)*k);g.clip()}g.globalAlpha=p.a||1;g.drawImage(C.cv,X(x0),Y(y0),w*k,h*k);g.restore()}
    else if(p.t==='rot'){const r=p.r,S2=r*2;if(!C)C=o._c[i]=feather(p.x-r,p.y-r,S2,S2,p.ell||.78);
      const a=p.osc?Math.sin(t*(p.sp||.01))*p.osc:t*(p.sp||.003)*(1+freak*2);g.save();g.translate(X(p.x),Y(p.y));g.rotate(a);g.drawImage(C,-r*k,-r*k,S2*k,S2*k);g.restore()}
    else if(p.t==='eye'){if(!C)C=o._c[i]=p.at.map(([ix,iy,ir])=>{const P=Math.ceil(ir+3),S3=P*2,c=dmCv(S3,S3),q=c.getContext('2d');q.drawImage(im,ix-P,iy-P,S3,S3,0,0,S3,S3);q.globalCompositeOperation='destination-in';
        const gr=q.createRadialGradient(P,P,ir-1,P,P,ir+2);gr.addColorStop(0,'#000');gr.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=gr;q.fillRect(0,0,S3,S3);
        let plate=null,col='235,215,205';try{const M=Math.ceil(ir+12),W2=M*2,pc=dmCv(W2,W2),pq=pc.getContext('2d');pq.drawImage(im,ix-M,iy-M,W2,W2,0,0,W2,W2);const D=pq.getImageData(0,0,W2,W2),d=D.data,src=new Uint8ClampedArray(d);
          let r=0,gg=0,b=0,n=0;for(let y=0;y<W2;y++)for(let x=0;x<W2;x++){const dd=Math.hypot(x-M,y-M);if(dd>ir+3&&dd<ir+10){const q2=(y*W2+x)*4;if(src[q2]+src[q2+1]+src[q2+2]>420){r+=src[q2];gg+=src[q2+1];b+=src[q2+2];n++}}}
          if(n>6)col=`${r/n|0},${gg/n|0},${b/n|0}`;const cc=col.split(',').map(Number);
          for(let y=0;y<W2;y++)for(let x=0;x<W2;x++){const dx=x-M,dy=y-M,dd=Math.hypot(dx,dy);if(dd>ir+2.5)continue;const a=Math.atan2(dy,dx);let best=-1;
            for(let rr=Math.ceil(ir+4);rr<=ir+10;rr++){const sx=Math.round(M+Math.cos(a+dd*.05)*rr),sy=Math.round(M+Math.sin(a+dd*.05)*rr);if(sx<0||sy<0||sx>=W2||sy>=W2)continue;const q2=(sy*W2+sx)*4;if(src[q2]+src[q2+1]+src[q2+2]>390){best=q2;break}}
            const q3=(y*W2+x)*4;if(best>=0){d[q3]=src[best];d[q3+1]=src[best+1];d[q3+2]=src[best+2]}else{d[q3]=cc[0];d[q3+1]=cc[1];d[q3+2]=cc[2]}d[q3+3]=255}
          pq.putImageData(D,0,0);pq.globalCompositeOperation='destination-in';const g2=pq.createRadialGradient(M,M,ir+1,M,M,ir+4);g2.addColorStop(0,'#000');g2.addColorStop(1,'rgba(0,0,0,0)');pq.fillStyle=g2;pq.fillRect(0,0,W2,W2);plate={c:pc,M}}catch(e){}
        return{c,P,col,plate}});
      p.at.forEach(([ix,iy,ir,ex,ey,rx,ry],j)=>{const E=C[j];let tx,ty;
        const dart=aH(Math.floor((t+j*37)/90)+j*7.3);if(F.length&&dart>.25){let best=F[0],bd=1e9;for(const f of F){const d=Math.abs(f[0]-ix);if(d<bd){bd=d;best=f}}tx=best[0]-ix;ty=best[1]-(p.tall||260)-iy}
        else{const ph=t*.02+j*1.9;tx=Math.cos(ph*1.3)*400;ty=Math.sin(ph)*300}
        const L=Math.hypot(tx,ty)||1,lx=Math.max(1,(rx-ir)*.62),ly=Math.max(.6,(ry-ir)*.62),m=Math.min(1,L/220)*(1+freak*.4),dx=tx/L*lx*m,dy=ty/L*ly*m;
        if(!E.cur)E.cur=[0,0];E.cur[0]+=(dx-E.cur[0])*.18;E.cur[1]+=(dy-E.cur[1])*.18;
        g.save();g.beginPath();g.ellipse(X(ex),Y(ey),Math.max(1,rx-1.5)*k,Math.max(1,ry-1)*k,0,0,6.283);g.clip();
        if(E.plate)g.drawImage(E.plate.c,X(ix-E.plate.M),Y(iy-E.plate.M),E.plate.M*2*k,E.plate.M*2*k);else{g.fillStyle=`rgb(${E.col})`;g.beginPath();g.arc(X(ix),Y(iy),(ir+1.5)*k,0,6.283);g.fill()}
        g.drawImage(E.c,X(ix-E.P+E.cur[0]),Y(iy-E.P+E.cur[1]),E.P*2*k,E.P*2*k);
        const per=300+aH(j*3.1)*260,f=(t+aH(j)*per)%per,bl=f<12?Math.sin(f/12*Math.PI):0;
        if(bl>0&&p.lid){g.fillStyle=p.lid;g.fillRect(X(ex-rx),Y(ey-ry),rx*2*k,ry*2*bl*k)}
        g.restore()})}
    else if(p.t==='hang'||p.t==='rock'){const[x0,y0,x1,y1]=p.box,w=x1-x0,h=y1-y0,st=p.st||4,a=Math.sin(t*(p.sp||.03)+(p.ph||0))*(p.amp||.05)*(1+freak);
      const qq=Math.min(1,Math.round(k*20)/20);if(C&&C.q!==qq)C=null;if(!C){const W=Math.ceil(w*qq),H=Math.ceil(h*qq);C=o._c[i]={cv:dmCv(W,H),m:dmCv(W,H),q:qq};const mq=C.m.getContext('2d'),e=Math.min(W,H)*(p.fe||.14),w=W,h=H;mq.fillStyle='#000';mq.fillRect(0,0,w,h);mq.globalCompositeOperation='destination-out';
        for(const[gx0,gy0,gx1,gy1,rx,ry,rw,rh]of[[0,0,e,0,0,0,e,h],[w,0,w-e,0,w-e,0,e,h],[0,h,0,h-e,0,h-e,w,e],[0,0,0,e,0,0,w,e]]){const gr=mq.createLinearGradient(gx0,gy0,gx1,gy1);gr.addColorStop(0,'#000');gr.addColorStop(1,'rgba(0,0,0,0)');mq.fillStyle=gr;mq.fillRect(rx,ry,rw,rh)}}
      const q=C.cv.getContext('2d');q.setTransform(C.q,0,0,C.q,0,0);q.globalCompositeOperation='source-over';q.clearRect(0,0,w,h);
      for(let y=0;y<h;y+=st){const yy=y0+y+st/2,dx=p.t==='hang'?(yy-p.py)*Math.sin(a):(p.py-yy)*Math.sin(a);q.drawImage(im,x0,y0+y,w,st,dx,y,w,st+.7)}
      q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='destination-in';q.drawImage(C.m,0,0);g.drawImage(C.cv,X(x0),Y(y0),w*k,h*k)}
    else if(p.t==='jitter'){if(Math.floor(t)%2&&!freak)return;g.save();for(const[a,b,c,d]of p.rects){const w=c-a,h=d-b,ox=(aH(t*.37+a)-.5)*w*.5,oy=(aH(t*.53+b)-.5)*h*.6;
        g.save();g.beginPath();g.rect(X(a),Y(b),w*k,h*k);g.clip();g.globalAlpha=.85;g.drawImage(im,a,b,w,h,X(a+ox),Y(b+oy),w*k,h*k);g.drawImage(im,a,b,w,h,X(a+ox-(ox>0?w:-w)),Y(b+oy),w*k,h*k);
        g.globalCompositeOperation='lighter';g.globalAlpha=.12+.25*aH(t*.71+a);g.drawImage(im,a,b,w,h,X(a),Y(b+oy*.3),w*k,h*k);g.restore()}g.restore()}
    else if(p.t==='trip'){const W0=im.width,H0=im.height;
      if(!lo){if(!C){C=o._c[i]={};const w=W0>>2,h=H0>>2;for(const[nm,col]of[['a',p.c1||'255,40,200'],['b',p.c2||'40,255,200']]){const c=dmCv(w,h),q=c.getContext('2d');q.drawImage(im,0,0,w,h);q.globalCompositeOperation='multiply';q.fillStyle=`rgb(${col})`;q.fillRect(0,0,w,h);C[nm]=c}}
        const gA=(p.ghost||.16)*(.55+.45*Math.sin(t*.013))*(1+freak*1.6),off=(p.off||10)*(1+.6*Math.sin(t*.021))*(1+freak*2),sc=1+.012*Math.sin(t*.009)+freak*.02;
        g.save();g.globalCompositeOperation='screen';g.globalAlpha=Math.min(.6,gA);
        for(const[nm,sg]of[['a',1],['b',-1]]){const w=W0*sc,h=H0*sc;g.drawImage(C[nm],X((W0-w)/2+sg*off),Y((H0-h)/2+sg*off*.35),w*k,h*k)}g.restore()}
      const hue=(t*(p.hsp||.35)+(p.h0||0))%360;g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=(p.tint||.22)*(1+freak);g.fillStyle=`hsl(${hue},90%,50%)`;g.fillRect(rc.x,rc.y,W0*k,H0*k);g.restore();
      const v=(p.vig||.45)*(.75+.25*Math.sin(t*.017))+freak*.2,gr=g.createRadialGradient(X(W0/2),Y(H0*.45),W0*.22*k,X(W0/2),Y(H0*.45),W0*.62*k);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,`rgba(${p.vc||'8,0,10'},${Math.min(.9,v)})`);g.fillStyle=gr;g.fillRect(rc.x,rc.y,W0*k,H0*k);
      if(freak>0){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=freak*(p.fl||.22);g.fillStyle=`rgb(${p.fc||'255,20,40'})`;g.fillRect(rc.x,rc.y,W0*k,H0*k);g.restore()}}
  })};
