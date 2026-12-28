// The cabins: lining, dash, wheel, levers, seats, cards. The driver sits at +X and looks along +Z. Each car says what it has.
import {round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add,sub,unit,cross} from '../wildter/kit.mjs'
import {pillow,stroke,words} from '../wildter/inside.mjs'
import {range,LG} from './shape.mjs'
import {doorLine,doorFront,postF,cuts} from './shell.mjs'
import {raised} from './face.mjs'
import {gape,within} from './tail.mjs'
import {badge,word} from './marks.mjs'
const {sin,cos,PI,abs,min,max,hypot,sign}=Math,Q=PI/2
/** What a cabin measures, unless the car says otherwise. */
export function room(s){
 const c=s.in??{},cowl=s.A[0],o={dx:min(.37,s.hw*.44),fl:s.sill+.04,dz:cowl[0]-.36,dy:s.edge(cowl[0])-.015,tilt:.10,lean:.42,wr:.185,...c};o.st??=o.fl+.29;o.sz??=o.dz-.60;o.wheel={r:.185,...(c.wheel??{})}
 o.wc??=[o.dx,o.dy-.10,o.dz-.20];o.eye??=[o.dx,min(o.st+.64,s.rail(o.sz)-.13),o.sz-.02];o.hx=s.X0(o.dz)-.075;o.fw??=cowl[0]-.02;o.F=s.F;o.hb=(s.archB??s.archF)[0];o.tx=(s.tub??max(.42,s.hw-s.tw-.16))-.02;o.deckZ??=-s.F+(s.archB??s.archF)[0]+.03;o.deckY??=max(o.fl,s.R+(c.lift??.19));o.back??=s.C?s.C[0][0]+.06:s.rz(.7)+.08
 return o
}
/** Lining: what is seen of the metal from within. */
function lining(k,s,r){
 const f=k.far,{du,dv}=cuts(s,true),A=k.far?{du:[],dv:[]}:{du:cuts(s,false).du.filter((v,i)=>i%2),dv},{skin,cabin,at,T0,T1,edge,rail,C}=s,IN=(m,d)=>raised(m,(u,v)=>d),card=r.card??'hard',up=r.pillar??'liner'
 // Roof.
 if(!s.noroof){const {RF,RR}=s,z1=r.roofBack??RR+.03;k.on(r.liner??'liner').grid(f?4:12,f?4:16,(a,b)=>{const v=lerp(z1,RF-.02,b),h=s.roofH(clamp(v,RR,RF))-.03,x=lerp(-h,h,a),p=s.roof(x,clamp(v,RR+.03,RF-.03));return [x,p[1]-.035-.02*abs(a*2-1)**6,v]},{flip:false})
  if(!f)for(const z of r.bows??[])k.on(up).loft([[-.02,0],[-.016,-.012],[.016,-.012],[.02,0]].map(([d,h])=>Array.from({length:11},(_,i)=>{const w=s.roofH(z)-.04,x=lerp(-w,w,i/10);return [x,s.roof(x,z)[1]-.037-.02*abs(i/5-1)**6+h,z+d]})),{closed:false})}
 k.both(()=>{
  s.doors.forEach((d,i)=>{const {line,win}=doorLine(s,i,.012),go=()=>{const has=win.length;k.on(card,r.cardHex);
    // The card up to the belt, the frame above it.
    const lo=line.filter(p=>p[1]<=T0+1e-6),L=[...lo];if(L.length>3)k.panel(L,[],(u,v)=>{const p=skin(u,min(v,s.K));return [min(p[0]-.055,s.X0(u)-.055),p[1],p[2]]},{du:A.du,dv:A.dv,r:.004,deep:.04});
    if(has)k.on(r.frameIn??up).panel(line.filter(p=>p[1]>=T0-1e-6),win.map(w=>round(w,0,f?1:3)).filter(w=>w.every(p=>p[1]>T0)),(u,v)=>{let p=skin(u,v);const zm=postF(s,min(p[1],s.A[1][1]));if(i===0&&p[2]>zm)p=skin(...at(zm,p[1]));return [p[0]-.036,p[1],p[2]]},{du:A.du,dv:A.dv,r:.003,deep:.02});
    if(!f)doorcard(k,s,r,d,i)};i===0?k.bone('doorL',go):go()})
  // Quarter: trim below, pillars above, round the windows there.
  const Dn=s.doors.at(-1),zr=(Dn.b1??Dn.b)-.004,zt=(Dn.b2??Dn.b1??Dn.b)-.004,zb=C?null:s.TAIL0+(s.rz(s.T1)-s.TAIL0>.3?.10:.02)
  if(!s.noupper){const L=C?[[zr,T0],[zt,T1],...(f?[1,0]:[1,.8,.6,.4,.2,0]).map(t=>{const z=lerp(C[0][0]+(s.deck==='boot'?.004:.024),C[1][0]+(s.deck==='boot'?.004:.016),t),p=at(z,lerp(C[0][1],C[1][1],t));return [p[0],t===1?T1:t?clamp(p[1],T0+.004,T1-.004):T0]})]:[[zr,T0],[zt,T1],[zb,T1],[zb,T0]];k.on(r.quarter??up).panel(L,(s.side??[]).map(w=>round(w.map(([z,y,q])=>at(z,y,q??.04)),0,f?1:4)),raised(cabin,()=>.038),{du:cuts(s,false).du,dv:A.dv,r:.004,deep:.005})
   // Below: down to the floor, over the wheel tub.
   const ze=s.deck==='bed'?s.cab[0]+.01:C?C[0][0]+.02:zb,y0=r.fl;k.on(r.quarterLow??card,r.cardHex);const X=(z,y)=>s.flank(max(z,s.TAIL0),s.V(max(z,s.TAIL0),min(y,s.edge(z)-.01)))[0]-.06;const n=f?3:14,over=z=>max(y0,s.foot(z+.001,z-.001)[0][1]+(z<-s.F+r.hb+.05&&z>-s.F-r.hb-.05?.008:0));k.grid(n,f?1:3,(a,b)=>{const z=lerp(zr+.03,ze,a),y=lerp(over(z),edge(z)+.004,b);return [X(z,y),y,z]},{flip:true});const zq=-s.F+r.hb+.03;if(!f&&s.deck!=='bed'&&zq>zr+.05)k.grid(5,3,(a,b)=>{const z=lerp(zq,zr-.03,a),y=lerp(over(z),edge(z)-.05,b);return [X(z,y)+.018,y,z]},{flip:true})
   // A cab over the front axle: the wheel house stands in the foot-well beside the seat.
   {const e=f?[]:s.arch(0,3).map(([z,y])=>[z,max(y+.03,y0)]).filter(p=>p[0]>s.doors[0].b+.04&&p[0]<r.fw-.02),hi=e.filter(p=>p[1]>y0+.02);if(hi.length>2&&s.doors[0].a>s.F-(s.archF?.[0]??.4)*.6){const xi=r.house??max(r.dx+.23,s.hw-s.tw-.13);k.on(card,r.cardHex).loft([0,xi+.03,xi].map((x,i)=>e.map(([z,y])=>[i?x:s.flank(...s.at(z,min(y,s.edge(z)-.02)))[0]-.030,y-(i===2?.03:0),z])),{closed:false,flip:false});k.panel([...e,[e.at(-1)[0],y0-.02],[e[0][0],y0-.02]].filter((p,i,l)=>!i||hypot(p[0]-l[i-1][0],p[1]-l[i-1][1])>.003),[],(u,v)=>[xi,min(v,99)-.03,u],{r:0,deep:0})}}
   if(!f&&s.deck!=='bed'){const e=s.arch(1,3).map(([z,y])=>[z,max(y+.03,y0)]).filter(p=>p[1]>y0+.001||1),xi=(s.tub??max(.42,s.hw-s.tw-.16))-.02;const el=e.filter(p=>p[0]>ze-.05);if(el.length>1){k.on(r.tubStuff??'carpet',r.carpetHex).loft([0,xi+.03,xi].map((x,i)=>el.map(([z,y])=>[i?x:s.flank(...s.at(z,min(y,s.edge(z)-.02)))[0]-(z>zr?.044:.040),y-(i===2?.03:0),z])),{closed:false,flip:false});k.panel([...el,[el.at(-1)[0],y0-.02],[el[0][0],y0-.02]].filter((p,i,l)=>!i||hypot(p[0]-l[i-1][0],p[1]-l[i-1][1])>.003),[],(u,v)=>[xi,min(v,99)-.03,u],{r:0,deep:0})}}
   for(const flip of f?[false]:[false,true])k.on(r.quarterLow??card,r.cardHex).grid(f?1:4,1,(a,b)=>{const z=lerp(zr+.03,ze,a);return [lerp(X(z,edge(z)),cabin(max(z,C?-99:s.TAIL0),T0)[0]-.03,b),edge(z)+.004,z]},{flip})
  }
  // The wall that stays when a door is cut away at its foot.
  if(!f)for(const d of s.doors)if(d.heel){const [hy,hz]=d.heel;k.on(card,r.cardHex).grid(4,4,(a,b)=>{const z=lerp(d.b-.03,hz+.02,a),y=lerp(r.fl-.01,hy+.03,b);return [s.flank(z,min(y,s.K))[0]-.052,y,z]},{flip:false})}
  // Under a high roof the wall goes on over the door, up to the lining.
  if((s.top??0)>.1){const N=f?2:8,M=4,ze=s.A[1][0],Y=(z,b)=>lerp(rail(z)-s.top-.012,rail(min(z,ze))-.004,b),F=Array.from({length:M+1},(_,j)=>{let z=ze;for(let i=0;i<24;i++)z=lerp(z,postF(s,Y(z,j/M)),.4);return z});k.on(up).grid(N,M,(a,b)=>{const z=lerp(zt-.02,F[Math.round(b*M)]-.012,a),y=Y(z,b),p=skin(...at(z,y));return [p[0]-.040,p[1],p[2]]},{flip:false})}
  // Front pillar and foot-well side.
  k.on(up);const ya=edge(s.A[0][0]),yb=rail(s.A[1][0]),n=f?2:6;k.loft([0,1].map(q=>Array.from({length:n+1},(_,i)=>{const y=lerp(ya,yb-.02,i/n),z=q?postF(s,y)-.028:s.lineA(y)+.010,p=skin(...at(z,y));return [p[0]-(q?.036:.050),y,z-(q?0:.02)]})),{closed:false,flip:false})
  const za=(s.doors[0].a1??s.doors[0].a)+.01;if(r.fw>za)k.on(card,r.cardHex).grid(3,3,(a,b)=>{const z=lerp(za-.02,r.fw,a),y=lerp(r.fl,edge(z)-.02,b);return [s.flank(z,min(y,s.K))[0]-.06,y,z]},{flip:false})
  // What shows at the door's edges.
  const D={...s.doors[0]};D.a=min(D.a,s.F-(s.archF?.[0]??.4)-.02);const jd=D.a<s.doors[0].a-.001?.045:.10;const sl=D.sill??s.sill,xo=(z,y=sl)=>s.flank(...at(z,min(y,edge(z)-.004)))[0]-.014;if(!f){const fy=r.fl,fx=min(s.X0(0)-.055,s.flank(...at(0,max(r.fl,s.sill+.01)))[0]-.012);k.on(r.floor??'carpet',r.carpetHex);for(const [A0,B0] of s.doors.map((d,i)=>[i?d.a:D.a,max(d.b,-s.F+r.hb)]))if(A0>B0)for(let i=0;i<4;i++){const p=lerp(A0,B0,i/4),q=lerp(A0,B0,(i+1)/4),l=[[fx-.004,fy-.001,p],[xo(p)-.056,sl-.005,p],[xo(q)-.056,sl-.005,q],[fx-.004,fy-.001,q]];k.quad(...l);k.quad(...l.reverse())}}
  k.on('inpaint').quad([xo(D.a)-.06,sl-.006,D.a],[xo(D.a)+.006,sl-.006,D.a],[xo(D.b)+.006,sl-.006,D.b],[xo(D.b)-.06,sl-.006,D.b]);for(const [z,w] of [[D.b-.004,0],[D.a+.004,1]]){{const e=edge(z),ys=w&&!f?[sl,lerp(sl,e-.15,.5),e-.15,e-.10,e]:f?[sl,e]:[0,1,2,3,4].map(i=>lerp(sl,e,i/4)),J=y=>w?lerp(jd,.014,smooth(e-.15,e-.10,y)):.052;for(let i=0;i+1<ys.length;i++){const a=ys[i],t=ys[i+1],q=[[xo(z,a)-J(a),a,z],[xo(z,a),a,z],[xo(z,t),t,z],[xo(z,t)-J(t),t,z]];w?k.quad(q[3],q[2],q[1],q[0]):k.quad(...q)}}}
 })
 // The metal round the gate, seen from within.
 if(s.lids&&!C&&s.deck!=='bed'){const a=min(...s.lids.map(l=>l[0])),b=max(...s.lids.map(l=>l[1])),t=s.roof(0,s.RR+.03)[1]-.012,hb=y=>s.tailHalf(min(y,t-.03)),n=f?2:8,TOP=s.roofH(s.RR+.03)-.03,cap=x=>min(t,s.roof(x,s.RR+.06)[1]-.018),ring=(X,y0,y1,w=0)=>{const m=f?2:6,R=Array.from({length:n+1},(_,i)=>{const y=lerp(y0,min(y1,cap(X(y1))-w),i/n);return [X(y),y]}),x=R.at(-1)[0];return [...R,...Array.from({length:m-1},(_,i)=>{const q=x*(1-2*(i+1)/m);return [q,min(y1,cap(q)-w)]}),...R.map(([x,y])=>[-x,y]).reverse()]};if(t>b+.004)k.on(up).panel(ring(y=>hb(y)+.030,a-.03,t),[ring(y=>gape(s,y)-.012,a-.01,b-.008,.006)],(x,y)=>within(s,x,y,.040),{du:f?[]:range(-.96,.96,.12),dv:f?[]:range(a,t-.02,.08),r:0,deep:0});const sk=raised(skin,.04),us=f?[s.RU,s.TAIL0+.12]:[s.RU-.05,s.RU,...[.8,.6,.4,.2,0].map(q=>s.TAIL0-(s.TAIL0-s.RU)*q),s.TAIL0+.06,s.TAIL0+.12],ys=n+4;// Up to the very edge of the roof lining, so that the two never cut through each other.
  const zr=r.roofBack??s.RR+.03,H=z=>s.roofH(clamp(z,s.RR,s.RF))-.03,on=(x,z)=>[x,s.roof(x,clamp(z,s.RR+.03,s.RF-.03))[1]-.0345-.02*abs(x/H(z))**6,z];
  if(!f)for(let i=0;i<12;i++){const [u,v]=[i/6-1,(i+1)/6-1].map(q=>{const x=q*(H(zr)-.004),l=q*min(H(zr)-.004,hb(t)+.02);return [on(x,zr),within(s,l,min(t,cap(l))-.012,.0385)]}),q=[u[0],v[0],v[1],u[1]];k.quad(...q);k.quad(...q.reverse())}
  if(!f)k.both(()=>{const L=us.map(u=>{const p=sk(u,T1-.016),z=max(p[2],zr);return [p,on(p[2]>zr?H(z)-.002:min(p[0]-.012,H(zr)-.002),z)]});for(let i=0;i+1<L.length;i++){const q=[L[i][0],L[i+1][0],L[i+1][1],L[i][1]];k.quad(...q);k.quad(...q.reverse())}});k.both(()=>k.grid(us.length-1,ys,(p,q)=>sk(us[Math.round(p*(us.length-1))],min(T1-.012,s.V(s.TAIL0,lerp(a-.03,t,q)))),{flip:false}))}
 // Head of the screen, foot-well, firewall, floor with its tunnel.
 const S=s.screen,xu=f?[0]:[-.45,-.2,0,.2,.45],OF=behind(S,.029),sm0=Array.isArray(s.sm)?.012:min(.012,(s.sm??.035)-.022),vb=min(.004,(s.smb??.03)-.026)-.022,vt=S.len-(s.smt??.035)+.026,rim=[0,.2,.4,.6,.8,1].map(t=>lerp(vb,vt,t)).map(v=>[S.half(clamp(v,0,S.len))-sm0,v]);k.on(up).panel(f?grow(s.glassF,.026):[...rim,...rim.map(([x,v])=>[-x,v]).reverse()],[grow(s.glassF,.004)],(u,v)=>add(S(u,v),OF),{du:xu,deep:.028,r:.003,flip:true})
 if(C&&s.glassB){const P=s.rearpane;// In a pickup's cab this lining runs out to the pillars, or daylight would stand beside the window.
  const wide=s.deck?(h=>{const o=s.deck==='boot'?.010:.024;return [[h(0)-o,-.03],[h(P.len*.25)-o,P.len*.25],[h(P.len*.5)-o,P.len*.5],[h(P.len*.75)-o,P.len*.75],[h(P.len)-o,P.len-.004],[-h(P.len)+o,P.len-.004],[-h(P.len*.75)+o,P.len*.75],[-h(P.len*.5)+o,P.len*.5],[-h(P.len*.25)+o,P.len*.25],[-h(0)+o,-.03]]})(P.half):grow(s.glassB,.028);k.on(up).panel(wide,s.noback?[]:s.backs?s.backs.map(b=>grow(round(b,0,f?1:3),.004)):[grow(s.glassB,.004)],(u,v)=>add(P(u,v),behind(P,.030)),{du:xu,deep:.028,r:.003})}
 const X=min(s.X0(0)-.055,s.flank(...s.at(0,max(r.fl,s.sill+.01)))[0]-.012),t=r.tunnel??[.14,.12],b=r.back,F=r.fw,y=r.fl,fs=r.floor??'carpet';k.on(fs,r.carpetHex);const zk=F-.18
 k.both(()=>{const bd=s.deck==='bed'||s.deck==='boot'&&r.boot!==1||r.deckZ<b+.02,b0=bd?max(b,-s.F+r.hb+.03):r.deckZ,Xb=(s.tub??max(.42,s.hw-s.tw-.16))-.02;k.quad([t[0]+.03,y,b0],[t[0]+.03,y,zk],[X,y,zk],[X,y,b0]);if(b<b0-.01&&bd)k.quad([t[0]+.03,y,b],[t[0]+.03,y,b0],[Xb,y,b0],[Xb,y,b]);if(!bd){k.quad([0,r.deckY,b],[0,r.deckY,b0],[X,r.deckY,b0],[X,r.deckY,b]);k.quad([0,r.deckY,b0],[0,y,b0],[X,y,b0],[X,r.deckY,b0])};k.quad([t[0]+.03,y,zk],[t[0]+.03,y+.22,F],[X,y+.22,F],[X,y,zk]);if(!f&&r.mats!==0)for(const sg of [1])k.on('mat').at([r.dx,y+.006,r.dz-.23],[0,0,0],()=>{k.box(.42,.010,.44,[0,0,0],.004);for(let i=0;i<9;i++)k.box(.35,.005,.012,[0,.006,-.17+i*.042],.0015)})})
 // Behind the wheel houses the floor of the boot reaches the lining on both sides, and the sill of the gate.
 if(!C&&s.deck!=='bed'&&!f&&r.deckZ>=b+.02)k.both(()=>{const Y=r.deckY,ze=s.TAIL0+.02,za=max(ze+.02,-s.F-r.hb-.03),x=z=>s.flank(max(z,s.TAIL0),s.V(max(z,s.TAIL0),min(Y+.01,edge(z)-.01)))[0]-.055,N=5;for(let i=0;i<N;i++){const p=lerp(ze,za,i/N),q=lerp(ze,za,(i+1)/N);if(x(p)>X||x(q)>X)k.quad([min(X,x(p))-.02,Y,p],[min(X,x(q))-.02,Y,q],[x(q),Y,q],[x(p),Y,p])}
  // Where the flank ends higher than the floor, the lining goes on down to it.
  const low=z=>s.foot(z+.001,z-.001)[0][1]+.03,M=12,zf=-s.F-r.hb*.55;for(let i=0;i<M;i++){const p=lerp(ze,zf,i/M),q=lerp(ze,zf,(i+1)/M),a=max(low(p),Y),c=max(low(q),Y);if(a>Y+.031||c>Y+.031){const l=[[x(p)-.004,Y-.016,p],[x(p)-.004,a,p],[x(q)-.004,c,q],[x(q)-.004,Y-.016,q]];k.quad(...l);k.quad(...l.reverse())}}
  const half=s.tailHalf(Y),B=4;for(let i=0;i<B;i++){const u=half*i/B,v=half*(i+1)/B,d=w=>s.dish(w,Y)+.034;if(d(u)<b-.002)k.quad([u,Y,d(u)],[u,Y,b],[v,Y,b],[v,Y,d(v)])}
  if(x(ze)>half&&ze<b)k.quad([half,Y,s.dish(half,Y)+.034],[half,Y,b],[x(ze),Y,max(ze,min(b,ze+.03))],[x(ze)-.01,Y,ze]);
 });
 // Where the hump is lower than the toe board, the board goes on over it.
 if(t[1]+(r.hump??.09)<.13){const w=t[0]+.032;k.quad([-w,y+t[1]*.5,zk],[-w,y+.22,F],[w,y+.22,F],[w,y+t[1]*.5,zk])}
 const bt=s.deck==='bed'||r.deckZ<b+.02?b:max(b,r.deckZ);k.on(fs,r.carpetHex).loft((f?[bt,F]:[bt,bt+.09,lerp(bt,F,.4),lerp(bt,F,.75),F]).map((z,i,l)=>{const h=!i&&!f&&r.deckY-y<t[1]?.004:t[1]+(i===l.length-1?r.hump??.09:i===l.length-2&&r.hump?r.hump*.8:0);return [[t[0]+.03,y],[t[0]+.005,y+h*.7],[t[0]-.03,y+h],[-t[0]+.03,y+h],[-t[0]-.005,y+h*.7],[-t[0]-.03,y]].map(([a,q])=>[a,q,z])}),{closed:false})
 k.on('inblack').quad([-X,y+.12,F],[-X,edge(F)-.02,F],[X,edge(F)-.02,F],[X,y+.12,F]);
 // From there up to the foot of the glass, so that no outer metal shows over the dash.
 if(!f){const wd=max(X,S.half(0)-.014)/X,us=Array.from({length:9},(_,i)=>lerp(-X,X,i/8)),lo=u=>[u,edge(F)-.05,F-.003],hi=u=>add(S(u*wd,-.006),[0,-.008,-.042]);for(let i=0;i<8;i++){const a=us[i],b=us[i+1];k.quad(lo(a),hi(a),hi(b),lo(b))}}
 if(s.C&&s.deck){const z=b-.0,yy=edge(z),low=s.deck==='boot'&&!f?r.deckY+s.tw+.05:y;k.on(r.backwall??fs,r.carpetHex);{const H=f?[low,yy+.02]:[low,lerp(low,yy,.4),yy-.10,yy-.05,yy-.015,yy+.02],w=y=>min(X,s.flank(z,min(s.V(z,min(y,yy-.001)),s.KR))[0]-.028);for(let i=0;i+1<H.length;i++){const q=[[-w(H[i]),H[i],z],[-w(H[i+1]),H[i+1],z],[w(H[i+1]),H[i+1],z],[w(H[i]),H[i],z]];if(s.deck==='boot')k.quad(...q);k.quad(...q.map(([x,y,v])=>[x,y,v+.002]).reverse())}};if(s.deck==='boot'&&!f)trunk(k,s,r)}
}
/** The boot of a saloon, lined with felt: its floor, the sides over the wheel houses, the tail behind the lamps, and the recess under the seat into which the fifth wheel reaches. */
function trunk(k,s,r){
 const y=r.deckY,b=r.back,z0=s.TAIL0+.045,front=max(b,s.TAIL0+s.R*2+.09),top=y+s.tw+.05,h=(s.archB??s.archF),Xw=(s.tub??max(.42,s.hw-s.tw-.16))-.02,za=-s.F-h[0]-.015,Yw=h[2]+.05,turn=z=>{const e=(s.tr??.08)+.02-max(0,z-s.TAIL0);return e>0?((s.tr??.08)+.02)-Math.sqrt(max(0,((s.tr??.08)+.02)**2-e*e)):0},out=(z,q)=>s.flank(...s.at(max(z,s.TAIL0+(s.tr??.08)),min(q,s.edge(z)-.004)))[0]-.032-turn(z),up=z=>s.edge(z)-.034,Z=[z0,lerp(z0,b,.33),lerp(z0,b,.66),b-.004]
 k.on('carpet',r.bootHex??0x37342f)
 const zl=s.dish(0,y)+.035;k.quad([-Xw,y+.002,front],[Xw,y+.002,front],[Xw,y+.002,zl],[-Xw,y+.002,zl]);k.quad([-Xw,y,front],[-Xw,top,front],[Xw,top,front],[Xw,y,front])
 k.both(()=>{
  if(za>z0){const a=za+.135;k.quad([Xw,y+.002,a],[out(a,y+.05),y+.002,a],[out(za,y+.05),y+.002,za],[Xw,y+.002,za]);k.quad([Xw,y+.002,za],[out(za,y+.05),y+.002,za],[out(z0,y+.05),y+.002,z0],[Xw,y+.002,z0]);k.quad([Xw,y+.002,z0],[out(z0,y+.05),y+.002,z0],[out(z0,y+.05)-.04,y+.002,zl+.02],[Xw,y+.002,zl])}
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){const p=(z,q)=>{const v=lerp(y,up(z),q/3);return [out(z,v),v,z]};k.quad(p(Z[i],j),p(Z[i+1],j),p(Z[i+1],j+1),p(Z[i],j+1))}
  // The house of the wheel, round towards the tail.
  const n=5,W=Array.from({length:n+1},(_,i)=>{const a=Q*i/n;return [za+.13*(1-sin(a)),0,lerp(out(za,y+.1),Xw,smooth(0,1,i/n))]});for(let i=0;i<n;i++){const [a,,xa]=W[i],[c,,xc]=W[i+1];k.quad([xa,y,a],[xc,y,c],[xc,Yw,c],[xa,Yw,a]);k.quad([xa,Yw,a],[xc,Yw,c],[out(c,Yw),Yw,c],[out(a,Yw),Yw,a])}
  const zc=W[n][0];k.quad([Xw,y,zc],[Xw,y,front],[Xw,Yw,front],[Xw,Yw,zc]);k.quad([Xw,Yw,zc],[Xw,Yw,b],[out(b,Yw),Yw,b],[out(zc,Yw),Yw,zc])
  // Behind the lamps, and the lip the seal sits on.
  const T=(x,q)=>[x,q,s.dish(x,q)+.050],e=up(z0),x0=.56,x1=out(z0,.7)-.045,lip=(r.lip??.585)-.004,E=(x,q)=>[x,q,s.dish(x,q)+.018],two=(a,c,l,u)=>{k.quad(T(a,l),T(c,l),T(c,u),T(a,u));k.quad(E(a,l),E(a,u),E(c,u),E(c,l));k.quad(E(a,u),T(a,u),T(c,u),E(c,u))};for(let i=0;i<3;i++){const a=lerp(x0,x1,i/3),c=lerp(x0,x1,(i+1)/3);two(a,c,y-.10,e)}for(let i=0;i<4;i++){const a=x0*i/4,c=x0*(i+1)/4;two(a,c,y-.10,lip)}
 })
 // The bolt that holds the wheel down, and the tools in their roll.
 const w=[0,y+s.tw*.45,s.TAIL0+s.R+.10];if(!s.fifth){k.on('steel').lathe([[.007,-.05],[.007,.040],[.030,.040],[.030,.046],[.010,.052],[.010,.066],[0,.068]],14,w);k.box(.085,.014,.010,[w[0],w[1]+.060,w[2]],.004)}
 const x=min(out(z0+.2,y+.06)-.07,Xw+.13),l=min(.34,(za>z0+.3?za:b)-z0-.06);if(l>.16)k.at([x,y+.050,z0+.03],[0,0,0],()=>{k.on('cloth',0x7a6a48).at([0,0,0],[Q,0,0],()=>k.lathe([[0,0],[.030,.003],[.043,.014],[.045,.05],[.045,l-.05],[.043,l-.014],[.030,l-.003],[0,l]],16));k.on('leather',0x4a2f1e);for(const q of [.25,.75])k.at([0,0,l*q],[Q,0,0],()=>k.lathe([[.0465,-.010],[.0485,-.008],[.0485,.008],[.0465,.010]],16))})
}
/** The inner metal behind every shut line: posts between the doors, the rail over them, the belt, the front pillar. No daylight comes in but through glass. */
const behind=(P,d)=>[0,-d*sin(abs(P.tilt)),-d*cos(P.tilt)*(P.tilt<0?-1:1)]
function posts(k,s,r){
 const f=k.far;if(f||s.noupper)return;const up=r.pillar??'liner',{skin,cabin,at,T0,T1,edge,rail,C}=s,mid=[0,(T0+T1)/2,lerp(s.A[0][0],C?C[0][0]:s.TAIL0,.4)]
 // Rows of points; every piece looks into the cabin.
 const sheet=R=>{for(let i=0;i+1<R.length;i++)for(let j=0;j+1<R[i].length;j++){const q=[R[i][j],R[i+1][j],R[i+1][j+1],R[i][j+1]],a=q[2].map((v,e)=>v-q[0][e]),b=q[3].map((v,e)=>v-q[1][e]),n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];n[0]*(mid[0]-q[0][0])+n[1]*(mid[1]-q[0][1])+n[2]*(mid[2]-q[0][2])>0?k.quad(...q):k.quad(...q.reverse())}}
 const zb=s.deck==='bed'?s.cab[0]+.02:C?C[1][0]+.02:s.TAIL0+.03,side=(z,y,d)=>{const q=at(clamp(z,C?-99:s.TAIL0,s.NOSE),min(y,s.railU(z)-.001));if(!C&&q[0]<s.TAIL0)return raised(skin,d)(q[0],min(q[1],T1-.004));const p=skin(...q);return [p[0]-d,p[1],p[2]]}
 // Over the screen, and over the pane behind, up to the roof lining.
 if(!s.noroof){const {RF,RR}=s,head=(P,mt,o,zl)=>{const v=P.len-mt+.018;k.on(up);sheet([0,1].map(q=>Array.from({length:13},(_,i)=>{const a=i/6-1;if(!q)return add(P(a*(P.half(v)-.004),v),o);const h=s.roofH(clamp(zl,RR,RF))-.03,p=s.roof(a*h,clamp(zl,RR+.03,RF-.03));return [a*h,p[1]-.033-.02*abs(a)**6,zl]})))};head(s.screen,s.smt??.035,behind(s.screen,.029),RF-.02);if(C&&!s.noback)head(s.rearpane,s.cmt??.04,behind(s.rearpane,.030),r.roofBack??RR+.03)}
 k.both(()=>{
  s.doors.forEach((d,i)=>{const open=d.top==='none',go=()=>{k.on(r.frameIn??up);const a=min((d.a1??d.a)-.004,i===0?s.lineA(T0)-(s.apil??.012):99),b=(d.b1??d.b)+.004;sheet([0,1,2].map(q=>Array.from({length:7},(_,j)=>{const z=lerp(b,a,j/6),l=skin(z,s.K),u=skin(z,T0);return q?[u[0]-(q===1?.030:.036),u[1]+(q===1?.004:.020),u[2]]:[min(l[0]-.055,s.X0(z)-.055),l[1]-.006,l[2]]})))}
   // The leg of the first door's frame ahead of its window: it swings with the door.
   const leg=()=>{const w=doorLine(s,0).win[0];if(!w)return;const at_=y=>{let z=null;w.forEach((p,j)=>{const q=w[(j+1)%w.length];if((p[1]-y)*(q[1]-y)<=0&&p[1]!==q[1]){const v=lerp(p[0],q[0],(y-p[1])/(q[1]-p[1]));z=z===null?v:max(z,v)}});return z};const F=t=>at(...doorFront(s,t)),[cz,cy]=F(1),top=w.reduce((m,p)=>hypot(p[0]-cz,p[1]-cy)<hypot(m[0]-cz,m[1]-cy)?p:m)[1],low=min(...w.map(p=>p[1]))
    k.on(r.frameIn??up);const R=Array.from({length:9},(_,j)=>{const [z1,v]=F(j/8),z=min(z1,postF(s,max(v,T0))),e=at_(clamp(v,low+.002,top-.002));return e===null?null:[[z+.004,.020],[min(e,z)-.003,.020],[min(e,z)-.003,.004]].map(([q,d])=>{const p=skin(q,max(v,T0));return [p[0]-d,p[1],p[2]]})}).filter(Boolean);if(R.length>1)sheet(R[0].map((_,c)=>R.map(l=>l[c])))}
   if(!open)i===0?k.bone('doorL',()=>{go();leg()}):go()
   // The post behind this door, sill to rail.
   if(open)return;k.on(up);const b1=d.b1??d.b,b2=d.b2??b1,top=rail(b2)-.01,low=max(d.heel?.[0]??0,d.sill??s.sill,r.fl-.02,s.foot(b1+.03,b1-.03).reduce((m,p)=>max(m,p[1]),0)+.012),Y=[low,d.turn?d.turn-.002:lerp(low,s.K,.5),s.K-.002,T0+.002,lerp(T0,top,.33),lerp(T0,top,.66),top]
   sheet([-.034,.034].map(o=>Y.map(y=>{const z=y<T0?lerp(d.b,b1,d.turn?clamp((y-d.turn)/(s.K-d.turn),0,1):clamp((y-low)/(T0-low),0,1)):lerp(b1,b2,clamp((y-T0)/(top-T0),0,1)),p=side(z+o,y,.028);return p})))
  })
  // Over the doors and the side windows, up to the roof lining.
  if(!s.noroof){k.on(up);const n=16,za=s.A[1][0]-.02,zE=C?Math.max(zb,C[1][0]+.02):Math.max(zb,s.RR+.012,s.lids&&s.deck!=='bed'?raised(skin,.04)(s.TAIL0+.12,T1-.016)[2]-.010:-99);sheet(Array.from({length:n+1},(_,i)=>{const z=lerp(za,zE,i/n),y=rail(z),h=s.roofH(clamp(z,s.RR,s.RF)),q=clamp(z,s.RR+.03,s.RF-.03),zi=C?z:max(z,s.RR+.03),c=s.roof(h-.03,q),e=s.roof(h-.075,q);return [side(z,y-.022,.031),side(z,y-.012,.031),side(z,y-.002,.034),[c[0],c[1]-.030,zi],[e[0],e[1]-.030,zi]]}))}
  // The corner between the foot of the front pillar, the belt and the dash.
  if(s.doors[0].top!=='none'){const [zd]=doorFront(s,0),A0=s.A[0][0],e=edge(A0);k.on(up);sheet([-.030,.004,.030,.060].map(o=>[0,.34,.67,1].map(t=>{const y=e+o,z=lerp(min(zd-.045,s.lineA(T0)-.05),o>0?min(A0+.02,s.lineA(y)-.006):A0+.02,t),p=skin(...at(z,y));return [p[0]-.043,p[1],p[2]]})))}
  // The front pillar behind the door's own front edge.
  if(s.doors[0].top!=='none'){k.on(up);sheet([-.030,.004,.5,1].map((o,i)=>[0,.125,.25,.375,.5,.625,.75,.875,1].map(t=>{const [z,y]=doorFront(s,t),e=s.lineA(y)-.003,p=skin(...at(i<2?min(e,z+o):lerp(min(e,z+.004),e,o),t?y:y+.002));return [p[0]-[.030,.032,.034,.012][i],p[1],p[2]-(i===3?.020:0)]})));const [z0,y0]=doorFront(s,0);sheet([[z0-.03,.030],[z0+.03,.040],[max(z0+.05,s.A[0][0]+.01),.055]].map(([z,d],i)=>[r.fl,lerp(r.fl,y0,.5),s.K-.02,s.K,T0+.006].map(y=>{const p=y<=s.K?s.flank(z,y):s.flank(z,s.K),e=s.edge(z)-(i===2?.055:0);const Y=y>s.K?e+(y-s.K)*.8:min(p[1],e);if(y<=s.K)return [p[0]-d,Y,z];const zi=min(z,s.lineA(Y)-.012);return [min(p[0]-d,skin(...at(zi,Y))[0]-.030),Y,zi]})))}
 })
}
function doorcard(k,s,r,d,i){
 const zf=(d.a1??d.a)-.07,zb=(d.b1??d.b)+.06,y0=(d.sill??s.sill)+.07,yb=z=>s.edge(z)-.05,X=(z,y)=>min(s.flank(z,min(s.V(z,y),s.K))[0],s.X0(z),(([u,v])=>s.skin(u,min(v,s.K))[0])(s.at(z,y)))-.058,C=r.door??{},m=o=>(u,v)=>[X(u,v)-o,v,u],zz=zf-zb
 if(zz<.35)return;const arch=z=>{let y=y0;for(const p of [...s.arch(1,3),...s.arch(0,3)])if(abs(p[0]-z)<.12)y=max(y,p[1]+.07);return y},ya=max(arch(zb),arch(zf),y0)
 const pad=[[zf-.02,yb(zf)-.02,.03],[zb+.02,yb(zb)-.02,.03],[zb+.02,max(y0+.02,arch(zb)),.03],[zf-.02,max(y0+.02,arch(zf)),.03]]
 k.on(C.stuff??r.cloth??'cloth',C.hex);if(yb(zf)-max(arch(zf),y0)>.12)k.panel(round([[zf-.03,yb(zf)-.03,.03],[zb+.03,yb(zb)-.03,.03],[zb+.03,lerp(ya,yb(zb),.45),.03],[zf-.03,lerp(ya,yb(zf),.45),.03]],0,3),[],m(.020),{du:range(zb,zf,.12),dv:range(ya,yb(zb),.06),r:.006,deep:.024});if(C.seam)k.on('seam',C.seam).bead(round([[zf-.05,yb(zf)-.05,.02],[zb+.05,yb(zb)-.05,.02],[zb+.05,lerp(ya,yb(zb),.45)+.02,.02],[zf-.05,lerp(ya,yb(zf),.45)+.02,.02]],0,2),m(.0085),[[-.001,0],[0,.0016],[.001,0]])
 // Armrest with its pull, the crank or switches, the latch, the pocket.
 const ay=lerp(ya,yb(zb),.42),az=lerp(zb,zf,.40);if(C.plain)return
 k.on(C.arm??'soft',C.armHex).at([X(az,ay)-.034,ay-.03,az],[0,0,0],()=>pillow(k,.062,.055,zz*.52,1,{r:.02}));if(C.mod){k.on(C.trim??'insilver');const l=spline([[X(zb+.12,ay)-.02,ay+.03,zb+.12],[X(az,ay)-.026,ay+.06,az],[X(zf-.1,ay)-.018,ay+.11,zf-.10]],5);k.tube(l,.011,7);for(let q=0;q<(i?1:4);q++)k.on('inblack').box(.018,.010,.026,[X(az,ay)-.034-.012+(q%2)*.024,ay+.029,az+.10+Math.floor(q/2)*.036],.003)}
 else{k.on(C.pull??'inblack').tube(bend([[X(az,ay+.09)-.004,ay+.10,az+.10],[X(az,ay+.09)-.036,ay+.10,az+.09],[X(az,ay+.09)-.036,ay+.10,az-.07],[X(az,ay+.09)-.004,ay+.10,az-.08]],.02),.0075,7)
  k.at([X(zf-.2,ay)-.010,ay+.02,zf-.20],[0,0,Q],()=>{k.on(C.pull??'inblack').lathe([[.022,0],[.020,.010],[.010,.016],[0,.017]],14);k.tube(bend([[0,.012,0],[.03,.020,.045],[.055,.024,.078]],.02),.0065,7);k.lathe([[.006,0],[.013,.006],[.013,.030],[.008,.036],[0,.037]],12,[.055,.022,.078])})}
 k.at([X(zf-.13,yb(zf)-.12)-.008,yb(zf)-.12,zf-.13],[0,-Q,0],()=>{k.on('inblack').box(.105,.040,.006,[0,0,0],.003);k.on(C.latch??'inchrome').box(.070,.018,.012,[.008,0,.006],.004)})
 const py=max(arch(lerp(zb,zf,.7)),y0)+.02;k.on(r.card??'hard',r.cardHex);if(ay-py>.14){k.panel(round([[zf-.02,py,.02],[zb+zz*.35,py,.02],[zb+zz*.35,py+.11,.02],[zf-.02,py+.11,.02]],0,2),[],(u,v)=>[X(u,v)-.012-.030*smooth(py,py+.1,v),v,u],{dv:[py+.04,py+.08],r:.005,deep:.03});if(C.speaker!==0){k.at([X(zf-.15,ay)-.006,py+.20,zf-.15],[0,0,Q],()=>{k.on('inblack').lathe([[.062,0],[.060,.007],[.050,.009],[0,.012]],22)})}}
}
/** A seat: its middle at x, z; the top of its cushion at y. */
export function seat(k,r,x,z,o={}){
 const f=k.far,S={...(r.seat??{}),...o},w=S.w??.50,A=S.stuff??'cloth',B=S.side??'soft',ha=S.hex,hb=S.sideHex,y=r.st,n=(S.pipes??3)||1,bw=S.bolster??.085,bh=S.back??.60,tilt=S.tilt??.24,d=S.d??.50
 k.on('iron').box(w*.80,.05,.40,[x,y-.17,z],.008);if(!f)for(const q of [-1,1])k.box(.030,.030,.50,[x+q*w*.36,r.fl+.03,z-.02],.004);if(!f)for(const q of [-1,1])for(const e of [-.17,.17])k.rod([x+q*w*.36,r.fl+.04,z+e],[x+q*w*.34,y-.18,z+e],.012,7)
 k.on(A,ha).at([x,y-.135,z],[-.07,0,0],()=>pillow(k,w-bw*1.5,.140,d,n));k.on(B,hb);for(const q of [-1,1])k.at([x+q*(w/2-bw/2),y-.140,z],[-.07,0,0],()=>pillow(k,bw,.165,d+.01,1,{r:.035}));if(!f)k.at([x,y-.150,z],[-.07,0,0],()=>pillow(k,w-.01,.08,d+.012,1))
 k.at([x,y-.05,z-d/2+.01],[Q-tilt,0,0],()=>{ // the back: along -Z of its own is up
  k.on(A,ha).at([0,-.02,-bh/2+.02],[0,0,0],()=>pillow(k,w-bw*1.5,.10,bh,n));k.on(B,hb);for(const q of [-1,1])k.at([q*(w/2-bw/2),-.02,-bh/2+.02],[0,0,0],()=>pillow(k,bw,.135,bh*.94,1,{r:.035}));if(!f)k.at([0,-.045,-bh/2+.02],[0,0,0],()=>pillow(k,w-.01,.09,bh+.01,1))
  if(S.head!==0){const hy=-bh-.10;k.on(S.headStuff??B,S.headStuff?undefined:hb).at([0,-.005,hy],[0,0,0],()=>pillow(k,.26,.085,.15,1));if(!f){k.on('inchrome');for(const q of [-.06,.06])k.rod([q,.03,-bh+.02],[q,.03,hy+.05],.006,7)}}
  if(S.fold&&!f){k.on('seam',S.fold);for(const e of [.25,.55])k.box(w-bw*2.2,.002,.004,[0,.083,-bh*e],.0008)}
 })
 if(f)return;if(S.seam){k.on('seam',S.seam);for(const q of [-1,1])k.tube([[x+q*(w/2-bw*1.0),y-.008,z-d*.36],[x+q*(w/2-bw*1.0),y+.010,z+d*.40]],.002,4)}
 const e=sign(x)||1;if(S.buckle!==0){k.on('inblack').box(.03,.10,.022,[x-e*(w/2+.02),y-.04,z-.20],.005,[0,0,e*.18]);k.on('red').box(.015,.004,.013,[x-e*(w/2+.029),y+.011,z-.20],.001)}
}
/** A bench from x0 to x1. */
export function bench(k,r,z,o={}){const f=k.far,H=o.w?o.w/2:min(r.hx-.04,z-.34<-r.F+r.hb&&z+.24>-r.F-r.hb?r.tx-.02:9),x0=o.x0??-H,x1=o.x1??H,w=x1-x0,x=(x0+x1)/2,S={...(r.seat??{}),...o},y=o.y??r.st,n=o.pipes||Math.round(w/.13),bh=o.back??.52,d=o.d??.48,B=S.side??'soft'
 k.on('iron').box(w*.9,.06,d*.8,[x,y-.18,z],.01);k.on(S.stuff??'cloth',S.hex).at([x,y-.14,z],[-.05,0,0],()=>pillow(k,w,.145,d,n));if(!f)k.on(B,S.sideHex).at([x,y-.15,z],[-.05,0,0],()=>pillow(k,w+.012,.07,d+.012,1))
 k.at([x,y-.04,z-d/2],[Q-(o.tilt??.20),0,0],()=>{k.on(S.stuff??'cloth',S.hex).at([0,-.015,-bh/2],[0,0,0],()=>pillow(k,w,.10,bh,n));if(!f)k.on(B,S.sideHex).at([0,-.035,-bh/2],[0,0,0],()=>pillow(k,w+.012,.085,bh+.012,1));for(const q of o.heads||[])k.on(B,S.sideHex).at([q-x,-.005,-bh-.08],[0,0,0],()=>pillow(k,.24,.075,.13,1))})
 if(!f&&o.belts!==0)for(const q of [-.3,.3]){k.on('belt').box(.040,.003,.20,[x+q*w,y+.008,z-.08],.001);k.on('inblack').box(.045,.016,.06,[x+q*w+.01,y+.012,z+.03],.004)}}
/** A steering wheel. kind: y3, t4, two, air, slim. */
function helm(k,s,r){
 const f=k.far,W=r.wheel,R=W.r,st=W.stuff??'soft',C=r.wc,L=r.lean
 k.bone('steering',()=>k.at(C,[-L,PI,0],()=>{
  const n=f?16:44,rt=W.t??.0145;k.on(W.rim??st,W.rimHex).tube(Array.from({length:n},(_,i)=>[cos(i/n*2*PI)*R,sin(i/n*2*PI)*R,0]),rt,f?5:10,{closed:true})
  if(!f&&W.grips)for(const a of [.35,PI-.35])k.tube(Array.from({length:7},(_,i)=>{const q=a+(i-3)*.09;return [cos(q)*R,sin(q)*R,.001]}),rt*1.16,10)
  const spoke=(a,w0,w1,hex,stuff=st,dz=-.022)=>k.at([0,0,0],[0,0,a],()=>k.on(stuff,hex).panel(round([[.03,-w0],[R*.55,-lerp(w0,w1,.6)],[R-.006,-w1],[R-.006,w1],[R*.55,lerp(w0,w1,.6)],[.03,w0]],.004,2),[],(u,v)=>[u,v,dz+(-dz-.002)*smooth(R*.25,R*.95,u)+.004*(1-(v/w0)**2)],{du:[R*.3,R*.5,R*.7,R*.85],deep:.013,r:.004,back:true}))
  const kind=W.kind??'t4';if(kind==='two'||kind==='pad'){for(const a of [-.12,PI+.12])spoke(a,.045,.030)}else if(kind==='t4')for(const a of [-.42,PI+.42,.10,PI-.10].slice(0,W.spokes??2))spoke(a,.040,.028);else if(kind==='y3')for(const a of [-.05,PI+.05,-Q])spoke(a,.036,.026);else if(kind==='air')for(const a of [.05,PI-.05,-Q])spoke(a,.048,a===-Q?.034:.030);else if(kind==='slim')for(const a of W.at??[-.28,PI+.28,-Q])spoke(a,.017,.015,undefined,W.metal??'inchrome');else if(kind==='drill')for(const a of W.at??[-.0,PI+.0,-Q])k.at([0,0,0],[0,0,a],()=>k.on(W.metal??'insilver',W.metalHex).panel(round([[.03,-.030],[R*.55,-.024],[R-.004,-.022],[R-.004,.022],[R*.55,.024],[.03,.030]],.004,2),[.42,.58,.73].map((t,i)=>disc(t*R+.004,0,.0105-i*.0015,f?6:14)),(u,v)=>[u,v,-.022+.020*smooth(R*.25,R*.95,u)],{du:[R*.3,R*.5,R*.65,R*.85],deep:.004,r:.001,back:true}));else if(kind==='x4')for(const a of [-.45,PI+.45,.22,PI-.22])spoke(a,.028,.022);else if(kind==='safe')for(const a of [.10,PI-.10,-.62,PI+.62])spoke(a,.034,.024)
  const hub=W.hub??'pad',hs=W.hubStuff??st;
  // The horn's bright half ring below a broad cushion.
  if(W.horn&&!f)k.on('inchrome').tube(Array.from({length:23},(_,i)=>{const a=lerp(.16,-PI-.16,i/22);return [cos(a)*R*.66,sin(a)*R*.66,-.006]}),.0032,7);
  if(hub==='broad')k.on(hs,W.hubHex).panel(round([[-R*.40,-R*.36],[0,-R*.42],[R*.40,-R*.36],[R*.60,-R*.02],[R*.55,R*.24],[0,R*.30],[-R*.55,R*.24],[-R*.60,-R*.02]],.016,f?1:4),[],(u,v)=>[u,v,.010-.55*u*u-1.1*v*v],{du:[-.09,-.06,-.03,0,.03,.06,.09],dv:[-.04,0,.03],deep:.040,r:.009});else if(hub==='pad')k.on(hs,W.hubHex).panel(round([[-.085,-.050],[.085,-.050],[.070,.055],[-.070,.055]],.018,f?1:4),[],(u,v)=>[u,v,.012-1.2*(u*u+v*v)],{du:[-.04,0,.04],dv:[0],deep:.05,r:.008});else if(hub==='bar')k.on(hs,W.hubHex).panel(rect(-R*.80,-.036,R*.80,.036,.018,f?1:4),[],(u,v)=>[u,v,.004-.3*u*u],{du:[-.1,-.05,0,.05,.1],deep:.030,r:.007});else k.on(hs,W.hubHex).at([0,0,-.030],[Q,0,0],()=>k.lathe([[.030,-.05],[.036,-.02],[(W.hr??.055)*.98,-.004],[W.hr??.055,.016],[(W.hr??.055)*.86,.030],[(W.hr??.055)*.5,.038],[0,.040]],f?12:30));if(f)return
  const z=hub==='broad'?.0105:hub==='pad'?.0125:hub==='bar'?.0045:.0105;badge(k,s.brand,[0,W.by??0,z],W.badge??.018,{metal:'inchrome'})
  if(kind==='air'){for(const q of [-1,1]){k.on('inblack').box(.050,.038,.010,[q*(R*.50),.002,-.004],.006);for(const e of [-1,1])k.on('hard2').box(.018,.012,.004,[q*R*.50+.011*e,.002,.002],.002)}if(W.trim)k.on(W.trim).panel(round([[-.022,-R+.02],[.022,-R+.02],[.034,-.070],[-.034,-.070]],.006,2),[],(u,v)=>[u,v,.0015+(-.016)*smooth(-R*.95,-R*.3,v)+.006],{deep:.006,r:.002,dv:[-.12,-.1]})}
 }))
 // Column, stalks, key.
 const a=[0,-sin(L),cos(L)],P=d=>add(C,a,d);k.on(W.col??st,W.colHex);k.along(P(.05),P(.26),l=>k.lathe([[0,0],[.040,0],[.044,.02],[.046,l],[0,l]],f?6:14));if(f)return
 k.on('inblack');for(const [q,y,l] of r.stalks??[[1,.0,.135],[-1,.004,.125]]){k.tube(bend([P(.085),add(P(.080),[q*.07,.006+y,0]),add(P(.060),[q*l,.016+y,0])],.03),.0055,7);k.tube([add(P(.063),[q*(l-.035),.013+y,0]),add(P(.058),[q*(l+.012),.018+y,0])],.0085,8)}
 if(r.key!==0){k.on('inchrome').at(add(P(.12),[-.050,-.012,0]),[0,0,Q],()=>k.lathe([[.012,0],[.012,.010],[0,.011]],12));k.box(.018,.003,.012,add(P(.12),[-.070,-.012,0]),.001);k.on('strap').box(.012,.030,.004,add(P(.115),[-.074,-.034,-.004]),.002)}
 // Pedals.
 const ped=r.auto?['brake','gas']:['clutch','brake','gas'],px=r.auto?{brake:.045,gas:-.075}:{clutch:.105,brake:.005,gas:-.095};r.pedals={};for(const b of ped){const x=r.dx+px[b],w=b==='gas'?.046:r.auto&&b==='brake'?.105:.062,h=b==='gas'?.13:.052,y=r.fl+(b==='gas'?.10:.15),z=r.fw-.20;r.pedals[b]=[x,y+.22,z+.10];k.bone(b,()=>{k.on('iron').tube(bend([[x,y+.24,z+.10],[x,y+.09,z+.055],[x,y,z+.012]],.05),.008,6);k.at([x,y,z],[-.6,PI,0],()=>{k.on('inblack').box(w,h,.012,[0,0,0],.005);const n=b==='gas'?7:3;for(let i=0;i<n;i++)k.box(w-.012,.004,.004,[0,-h/2+.012+i*(h-.024)/max(1,n-1),.007],.001)})})}
}
/** A round dial with its marks and its needle. */
export function gauge(k,bone,[x,y,R],marks,numbers,sweep,rest,o={}){
 const f=k.far,S=(a,q,z=0)=>[x+sin(a)*q,y+cos(a)*q,z];k.on('dial',o.face).at([x,y,.001],[Q,0,0],()=>k.lathe([[R,0],[0,0]],f?12:30));if(f)return
 if(o.ring!==null)k.on(o.ring??'inblack').at([x,y,0],[Q,0,0],()=>k.lathe([[R*1.10,-.004],[R*1.12,.005],[R*1.05,.010],[R*.98,.008],[R*.97,.001]],32))
 k.at([0,0,.0018],[0,0,0],()=>{k.on('mark',o.ink);for(let i=0;i<=marks[0]*marks[1];i++){const big=i%marks[1]===0,a=lerp(sweep[0],sweep[1],i/marks[0]/marks[1]),red=o.red&&i/marks[0]/marks[1]>=o.red;k.on(red?'needle':'mark',red?0xe04020:o.ink);stroke(k,[S(a,R*(big?.74:.82)),S(a,R*.92)],R*(big?.042:.02))}k.on('mark',o.ink);numbers.forEach(([t,c])=>{const p=S(lerp(sweep[0],sweep[1],t),R*.57);words(k,c,p[0],p[1],R*(R>.04?.13:.28),.15)})})
 k.bone(bone,()=>k.on('needle').at([x,y,.0055],[0,0,-rest],()=>k.panel([[-R*.04,-R*.18],[R*.04,-R*.18],[R*.014,R*.82],[-R*.014,R*.82]],[],(u,v)=>[u,v,0],{deep:.0014,r:0})));k.on('inblack').at([x,y,.004],[Q,0,0],()=>k.lathe([[R*.14,0],[R*.12,.005],[0,.006]],14))
}
const knob=(k,x,y,r=.011,st='inblack',z=0)=>{k.on(st).at([x,y,z],[Q,0,0],()=>k.lathe([[r*1.3,0],[r*1.25,.003],[r,.004],[r*.94,.016],[r*.7,.018],[0,.018]],14));k.on('mark').box(r*.14,r*.7,.001,[x,y+r*.5,z+.0185],.0002)}
export {knob}
/** Things set in the middle of the dash: each knows how high it is, w is the breadth of the stack. */
const THING={
 vents(k,w,h,o){const n=o.n??2;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w/n,ww=w/n-.010;k.on('inblack').box(ww,h-.006,.004,[x,0,-.012],.001);k.on(o.stuff??'inblack',o.hex);const m=Math.max(3,Math.round((h-.01)/.010));for(let j=0;j<m;j++)k.box(ww-.004,.0032,.012,[x,-(h-.012)/2+(j+.5)*(h-.012)/m,-.002],.001,[.55,0,0]);k.box(.006,h-.012,.006,[x,0,.004],.002);k.on(o.rim??'hard').bead(rect(x-ww/2,-h/2+.003,x+ww/2,h/2-.003,.006,2),(u,v)=>[u,v,0],[[-.001,-.004],[0,.004],[.004,.004],[.006,-.002]])}if(o.hazard)k.on('red').box(.018,.026,.008,[0,0,.004],.003)},
 // A round jet: bright ring, a black bowl, a cross of vanes about a knob.
 jet(k,w,h,o){const R=h/2;k.at([0,0,0],[Q,0,0],()=>{k.on(o.stuff??'inblack',o.hex).lathe([[R*1.16,-.002],[R*1.12,.007],[R*.99,.010]],28);k.on(o.rim??'inchrome').lathe([[R*1.0,.008],[R*.97,.0115],[R*.93,.010]],28);k.on('inblack').lathe([[R*.93,.010],[R*.88,-.004],[R*.60,-.016],[0,-.018]],28);k.on(o.hub??'hard2').lathe([[R*.24,-.010],[R*.24,.006],[R*.16,.009],[0,.0095]],16)});k.on('hard2');for(const a of [0,PI/2,PI/4,-PI/4])k.box(R*1.80,.0028,.011,[0,0,-.002],.001,[0,0,a])},
 radio(k,w,h){k.on('inblack').box(w-.004,h-.004,.016,[0,0,-.002],.003);k.on('screenlit',0x3d4a34).box(w*.42,h*.36,.002,[w*.04,h*.18,.0065],.0005);k.on('hard2');for(let i=0;i<6;i++)k.box(w*.09,h*.14,.006,[-w*.24+i*w*.105,-h*.14,.007],.0015);k.on('black').box(w*.55,h*.10,.004,[0,-h*.34,.0055],.001);for(const q of [-1,1])knob(k,q*w*.42,h*.02,.0105,'hard2',.006)},
 deck(k,w,h){k.on('inblack').box(w-.004,h-.004,.014,[0,0,-.002],.003);k.on('hard2').box(w*.60,h*.26,.004,[0,h*.05,.006],.001);for(const q of [-1,1])knob(k,q*w*.41,0,.012,'inblack',.005);k.on('mark');words(k,'8 10 12',0,h*.32,.006)},
 heater(k,w,h,o){k.on(o.stuff??'inblack',o.hex).box(w-.004,h-.004,.012,[0,0,-.003],.003);if(o.dials){for(let i=0;i<3;i++){const x=(i-1)*w*.31;k.on(o.ring??'insilver').at([x,0,.003],[Q,0,0],()=>k.lathe([[h*.44,0],[h*.44,.006],[h*.36,.009]],26));knob(k,x,0,h*.32,'inblack',.004)}}else{for(const y of [.18,-.18]){k.on('black').box(w*.70,h*.10,.003,[-w*.06,y*h,.0035],.001);k.on('hard2').box(.012,h*.22,.012,[-w*.28+w*.4*(y+.2),y*h,.008],.002)}knob(k,w*.39,0,.0115,'inblack',.003);k.on('mark');words(k,'0 1 2 3',w*.02,h*.38,.0045)}},
 screen(k,w,h,o){k.on('inblack').box(w,h,.014,[0,0,-.002],.005);k.on('screenlit',o.lit).box(w*(o.sw??.80),h*.84,.002,[0,0,.0055],.001);if(o.map!==0){const W=w*(o.sw??.80)*.5,H=h*.42;k.at([0,0,.0067],[0,0,0],()=>{k.on('screenlit',0x3e6a4a);k.quad([-W,-H,0],[-W*.2,-H,0],[-W*.45,H*.1,0],[-W,H*.3,0]);k.quad([W*.3,-H*.2,0],[W,-H*.4,0],[W,H,0],[W*.5,H,0]);k.on('mark');stroke(k,[[-W*.9,-H*.7],[-W*.3,-H*.2],[W*.1,H*.1],[W*.3,H*.8]],.004);stroke(k,[[-W*.6,H*.9],[W*.1,H*.1],[W*.9,-H*.2]],.0026);k.on('needle',0xe8622a);stroke(k,[[-W*.05,-H*.05],[W*.1,H*.1]],.006)})}k.on('hard2');for(const q of [-1,1])if((o.sw??.80)<.9)for(let i=0;i<4;i++)k.box(w*.065,h*.12,.005,[q*w*.455,-h*.30+i*h*.2,.006],.0015)},
 switches(k,w,h,o){const n=o.n??6;k.on('inblack').box(w,h,.006,[0,0,-.003],.002);for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w/n;k.on(o.lit?.includes(i)?'red':'hard2').box(w/n-.006,h-.008,.010,[x,0,.001],.002);k.on('mark').box(w/n*.3,.0014,.0008,[x,h*.12,.0065],.0002)}},
 knobs(k,w,h,o){const n=o.n??4;for(let i=0;i<n;i++)knob(k,(i-(n-1)/2)*w/n,0,o.r??.011,o.red===i?'red':'inblack',0)},
 cubby(k,w,h){k.on('black').box(w-.012,h-.012,.004,[0,0,-.012],.001);k.on('hard').bead(rect(-w/2+.004,-h/2+.004,w/2-.004,h/2-.004,.008,2),(u,v)=>[u,v,0],[[0,-.012],[0,.002],[.004,.003],[.006,-.002]])},
 ash(k,w,h){k.on('hard2').box(w*.7,h-.006,.010,[0,0,0],.003);k.on('inblack').box(w*.2,.005,.006,[0,h*.18,.007],.001)},
 plate(k,w,h,o){k.on(o.stuff??'inwood',o.hex).box(w,h-.003,.006,[0,0,-.001],.002)},
 clock(k,w,h){gauge(k,'body',[0,0,h*.42],[12,1],[],[0,2*PI],.8,{ring:'inchrome'})},
 cb(k,w,h){k.on('inblack').box(w-.01,h-.006,.040,[0,0,.012],.004);k.on('red').box(w*.22,h*.30,.002,[-w*.25,h*.12,.033],.0005);for(const q of [.0,.22,.4])knob(k,q*w,-h*.05,.009,'hard2',.032);k.on('black').tube(bend([[w*.36,-h*.3,.03],[w*.50,-h*1.2,.05],[w*.2,-h*1.6,.05],[0,-h*1.0,.035]],.03),.0035,5)}}
/** The dash. Its frame: x to the passenger, y up from the middle of the face, z to the driver. */
function dash(k,s,r){
 const f=k.far,D=r.dash??{},H=D.h??.30,top=D.top??'soft',fs=D.stuff??'hard',fx=D.hex,W=r.hx-.012,y0=r.dy-H/2-.02,Z=r.dz,mod=D.mod??0
 r.D=[0,y0,Z];const cl=D.cluster??{},cw=cl.w??.36,ch=cl.h??.135,cx=-r.dx,cy=cl.y??H/2-ch/2-.022,hood=cl.hood??.030,deepT=(r.fw+.02)-Z
 // Top pad: over from the screen, rolling down to the face; it rises over the dials.
 const X=[-W,-W*.985,...(f?[cx-cw/2,cx+cw/2]:[...[-.62,-.55,-.50,-.42,-.25,0,.25,.42,.50,.55,.62].map(t=>cx+t*cw),...[.15,.35,.6,.85].map(t=>lerp(cx+.62*cw,W,t))]),W*.985,W].filter(x=>abs(x)<=W+1e-6).sort((a,b)=>a-b),rise=x=>hood*(1-smooth(.46,.62,abs(x-cx)/cw)),out=x=>(cl.out??.045)*(1-smooth(.46,.62,abs(x-cx)/cw))+(D.bow??0)*(1-(x/W)**2)
 const prof=x=>{const u=rise(x),o=out(x);return [[deepT,H/2-.012],[deepT*.62,H/2+u*.5],[deepT*.30,H/2+u*.95],[.045,H/2+u],[.012-o*.6,H/2-.003+u],[-.006-o,H/2-.014+u],[-.011-o,H/2-.026+u],[-.004-o,H/2-.036+u],[.012,H/2-.038+u]].map(([d,y])=>[-x,y0+y,Z+d])}
 k.on(top,D.topHex).loft(X.map(prof),{closed:false,flip:false});k.both(()=>k.tri([W,y0+H/2,Z+.03],[W,y0+H/2-.05,Z],[W,y0-H/2,Z+.05]))
 if(!f&&D.seam)k.on('seam',D.seam).tube(X.map(x=>{const p=prof(x)[4];return add(p,[0,.002,.012])}),.0016,4)
 if(!f){k.on('inblack');for(const x of [-.55,.55,-.05])for(let i=0;i<(D.defrost??9);i++)k.box(.026,.003,.012,[W*x+(i-4)*.034,y0+H/2-.0+rise(-W*x)*.6,Z+deepT*.72],.001)}
 k.at([0,y0,Z],[-r.tilt,PI,0],()=>{
  const cxr=[cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2],CL=rect(...cxr,cl.r??.022,f?1:4)
  // Face.
  k.on(fs,fx).panel(rect(-W,-H/2,W,H/2-.012,.008,2),f?[]:[CL],(u,v)=>[u,v,(D.lean??0)*(H/2-v)+(D.bow??0)*(1-(u/W)**2)],{du:f?[]:range(-W,W,.15),deep:.05,r:.004});k.on(D.under??'inblack').panel([[-W,-H/2-.10],[W,-H/2-.10],[W,-H/2],[-W,-H/2]],[],(u,v)=>[u,v,(D.lean??0)*H+1.1*(v+H/2)-.004],{r:0,deep:0})
  // The dials in their recess.
  k.at([0,0,-.030],[.06,0,0],()=>{k.on(cl.stuff??'inblack',cl.hex).panel(grow(CL,.004),[],(u,v)=>[u,v,0],{r:0,deep:0});const sw=[-2.25,2.25],R=cl.R??ch*.42,gap=cl.gap??cw*.27,g=cl.kind??'twin',ring=cl.ring,mk=cl.max??180,nn=mk/20,num=Array.from({length:nn+1},(_,i)=>[i/nn,i%2&&nn>8?'':''+i*20]).filter(q=>q[1]),rm=cl.rev??7,rn=Array.from({length:rm+1},(_,i)=>[i/rm,''+i]),O={ring,face:cl.face,ink:cl.ink}
   r.dials={max:mk,rev:rm*1000};const at=(n,x,y)=>{r.dials[n]=[x,y]}
   const spd=(x,y,R)=>{gauge(k,'speed',[x,y,R],[nn,nn>8?2:4],num,sw,sw[0],O);at('speed',x,y);if(!f){k.on('mark',cl.ink);k.at([0,0,.002],[0,0,0],()=>words(k,'km/h',x,y-R*.42,R*.11))}},rev=(x,y,R)=>{gauge(k,'revs',[x,y,R],[rm,2],rn,sw,sw[0],{...O,red:cl.red??.82});at('revs',x,y)},small=(b,x,y,R,a,z)=>{gauge(k,b,[x,y,R],[4,1],[[0,a],[1,z]],[-1.0,1.0],b==='body'?.2:-1.0,O);if(b!=='body')at(b,x,y)}
   if(g==='twin'){rev(cx-gap,cy,R);spd(cx+gap,cy,R);small('fuel',cx,cy+ch*.20,ch*.18,'E','F');small('heat',cx,cy-ch*.20,ch*.18,'C','H')}
   else if(g==='wide'){spd(cx,cy-.0,R*1.05);small('fuel',cx-gap,cy+ch*.18,ch*.20,'E','F');small('heat',cx-gap,cy-ch*.22,ch*.20,'C','H');small('body',cx+gap,cy-ch*.22,ch*.20,'0','8');rev(cx+gap,cy+ch*.18,ch*.20)}
   else if(g==='three'){small('fuel',cx-gap,cy+R*.36,R*.44,'E','F');small('heat',cx-gap,cy-R*.36,R*.44,'C','H');if(!f)k.on('hard2').bead(disc(cx-gap,cy,R*.93,30),(u,v)=>[u,v,0],[[-.001,0],[0,.004],[.004,.005],[.006,0]]);spd(cx,cy,R*1.12);rev(cx+gap,cy,R*.93)}
   else if(g==='mod'){rev(cx-gap,cy,R);spd(cx+gap,cy,R);if(!f){k.on('screenlit',0x16242c).box(gap*.62,ch*.72,.002,[cx,cy,.002],.0008);k.on('mark');k.at([0,0,.0035],[0,0,0],()=>{words(k,s.under?.transfer?'4x4':s.under?.awd?'AWD':'km',cx,cy+ch*.18,.014)})}small('fuel',cx-gap*.0-.0,cy-ch*.10,ch*.12,'E','F');small('heat',cx,cy-ch*.33,ch*.10,'C','H')}
   else if(g==='one'){spd(cx,cy,R);small('fuel',cx-R*0,cy-R*.40,R*.30,'E','F');r.dials.heat=[cx+gap,cy];small('heat',cx+gap,cy,ch*.2,'C','H');small('revs',cx-gap,cy,ch*.2,'0','6')}
   else {spd(cx-gap*.0-cw*.22,cy,R);rev(cx+cw*.10,cy,R*.82);small('fuel',cx+cw*.36,cy+ch*.20,ch*.19,'E','F');small('heat',cx+cw*.36,cy-ch*.20,ch*.19,'C','H')}
  });if(f)return
  k.on(cl.rim??fs,cl.rimHex).bead(CL,(u,v)=>[u,v,0],[[-.001,-.03],[0,.006],[.006,.008],[.010,.001]])
  // Everything else set in it.
  const put=(it,x,y,w)=>k.at([x,y,(D.lean??0)*(H/2-y)+(D.bow??0)*(1-(x/W)**2)+(it.z??.002)],[0,0,0],()=>THING[it.t](k,it.w??w,it.h,it))
  for(const v of D.vents??[[cx-cw/2-.055,cy+.01,.075,.055],[W-.075,cy+.01,.10,.055]])put(D.jets?{t:'jet',h:v[3],...D.jets}:{t:'vents',n:1,h:v[3]},v[0],v[1],v[2])
  const st=D.stack;if(st){const w=st.w??.21,x=st.x??-.02;let y=st.y??H/2-.030;if(st.panel)k.on(st.panel,st.hex).panel(rect(x-w/2-.012,-H/2+.004,x+w/2+.012,st.top??H/2-.018,.012,3),[],(u,v)=>[u,v,.003+(D.lean??0)*(H/2-v)+(D.bow??0)*(1-(u/W)**2)],{du:range(-W,W,.15),deep:.004,r:.003});for(const it of st.list){put({z:.006,...it},x,y-it.h/2,w);y-=it.h+(st.gap??.006)}}
  for(const it of D.list??[])put(it,it.x,it.y,it.w)
  // Glovebox.
  if(D.glove!==null&&D.glove!==0){const [a,b,c,d]=D.glove??[lerp(cx,W,.68),-H/2+.02,W-.03,-.012];k.on(D.gloveStuff??fs,D.gloveHex??fx).panel(rect(a,b,c,d,.012,3),[],(u,v)=>[u,v,.007+(D.lean??0)*(H/2-v)+(D.bow??0)*(1-(u/W)**2)],{du:range(-W,W,.15),deep:.008,r:.004});k.on('inblack').box(.055,.016,.008,[(a+c)/2,d-.022,.010+(D.lean??0)*(H/2-d)],.003);k.on('hard').bead(rect(a,b,c,d,.012,2),(u,v)=>[u,v,(D.lean??0)*(H/2-v)+.001],[[0,0],[.001,.001],[.004,.001],[.005,0]])}
  if(D.grab){k.on('inblack').tube(bend([[W-.30,H/2-.055,0],[W-.29,H/2-.055,.035],[W-.09,H/2-.055,.035],[W-.08,H/2-.055,0]],.02),.010,8)}
  if(D.trim)k.on(D.trim,D.trimHex).box(W*2*.96,D.trimH??.018,.006,[0,D.trimY??-.005,.002],.002)
 })
}
/** Between the seats: the tunnel's cover, levers, brake. */
function middle(k,s,r){
 const f=k.far,M=r.mid??{},w=M.w??.11,top=r.fl+(M.h??.20),z0=r.dz-.01,z1=M.end??r.sz-.30,st=M.stuff??'hard'
 // How high the box stands at z: it falls a little from the dash to its middle.
 const H=z=>z>z0-.17?top+.015:z>z1+.16?lerp(top,top+.015,(z-z1-.16)/Math.max(.01,z0-.17-z1-.16)):top
 if(M.box!==0){k.on(st,M.hex);const P=[[z0,r.dy-(r.dash?.h??.30)+.0],[z0-.08,lerp(top,r.dy-(r.dash?.h??.30),.35)],[z0-.17,top+.015],[z1+.16,top],[z1,top]],y0=r.fl;k.loft(P.map(([z,y])=>[[w,y0],[w,y-.018],[w-.018,y],[-w+.018,y],[-w,y-.018],[-w,y0]].map(([x,q])=>[x,q,z])),{closed:false,flip:true});k.quad([-w,y0,z1],[-w,top-.01,z1],[w,top-.01,z1],[w,y0,z1])
  if(!f&&M.cups!==0)for(const q of [0,1]){const z=(M.cz??r.sz+.09)-q*.095;k.on('black').lathe([[.036,.0015],[0,.0017]],20,[M.cx??-.035,H(z),z]);k.on(M.cupStuff??'hard2').lathe([[.036,0],[.037,.005],[.041,.004],[.042,-.002]],20,[M.cx??-.035,H(z),z])}}
 const T=M.box===0?(z=>r.fl+(r.tunnel??[0,.12])[1]+.002):z=>H(z)+.001
 if(M.arm)k.on(M.arm,M.armHex).at([0,top+.0,z1+.12],[0,0,0],()=>pillow(k,w*2-.01,M.armH??.10,.32,1,{r:.03}))
 r.sticks={}
 const G=M.gear??{},gx=G.x??.0,gz=G.z??r.dz-.21,gy=G.y??T(gz),gh=G.h??.26,lean=G.lean??-.03
 r.sticks.gear=[gx,gy-.02,gz]
 if(G.kind==='column'){r.sticks.gear=add(r.wc,[0,-.03,.10]);k.bone('gear',()=>{const a=add(r.wc,[0,-.03,.11]),b=add(r.wc,[-.17,.055,.055]);k.on('inchrome').tube(bend([a,lerp3(a,b,.5),b],.02),.006,7);k.on('inblack').tube([lerp3(a,b,.86),lerp3(a,b,1.08)],.010,8)})}
 else if(G.kind==='auto'){k.on('inblack').box(.10,.010,.20,[gx,gy,gz],.006);if(!f){k.on(G.rim??'inchrome').bead(rect(-.046,-.095,.046,.095,.012,3),(u,v)=>[gx+u,gy+.005,gz-v],[[-.001,0],[0,.003],[.003,.003],[.004,0]]);k.on('mark');['P','R','N','D'].forEach((c,i)=>word(k,c,[gx+.034,gy+.0055,gz+.06-i*.035],.010,'mark',{rot:[-Q,PI,0],deep:.0005}))}
  k.bone('gear',()=>{k.on('inchrome').rod([gx,gy,gz],[gx,gy+gh*.62,gz-.012],.0085,8);k.on('leather',0x26272a).at([gx,gy+.004,gz],[0,0,0],()=>k.lathe([[.036,0],[.026,.03],[.013,.052]],f?6:14));k.on(G.knob??'inblack').at([gx,gy+gh*.58,gz-.012],[-.12,0,0],()=>k.loft([[0,.012,.016],[.02,.015,.021],[.06,.017,.028],[.085,.018,.030],[.098,.012,.022]].map(([y,a,b])=>Array.from({length:f?6:14},(_,i)=>{const q=i/(f?6:14)*2*PI;return [cos(q)*a,y,sin(q)*b+.006*y/.1]})),{caps:true,flip:true}))})}
 else{const boot=G.boot??'leather2',s0=G.s??1;k.on(G.bootStuff??'inblack',G.bootHex).at([gx,gy-.004,gz],[0,0,0],()=>{k.box(.14*s0,.012,.15*s0,[0,0,0],.004);const n=f?2:G.ribs===0?1:5,l=[];if(G.ribs===0)l.push([.058*s0,.005],[.045*s0,.04*s0],[.024*s0,.075*s0],[.012,.10*s0]);else{for(let i=0;i<n;i++){const t=i/n,q=lerp(.060,.018,t**.7)*s0;l.push([q,.004+t*.095*s0],[q*.86,.004+(t+.45/n)*.095*s0])}l.push([.012,.10*s0])}k.lathe(l,f?8:G.ribs===0?10:18)})
  k.bone('gear',()=>{k.on('inchrome').tube(bend([[gx,gy+.02,gz],[gx,gy+gh*.55,gz+lean*.25],[gx,gy+gh,gz+lean]],.08),.0065,8);k.on(G.knob??'inblack',G.knobHex).at([gx,gy+gh,gz+lean],[lean,0,0],()=>k.lathe([[.009,-.02],[.013,-.008],[.021,.006],[.0235,.018],[.020,.029],[.011,.035],[0,.0362]],f?8:18));if(!f)k.at([gx,gy+gh+.0370,gz+lean],[-Q,PI,0],()=>{k.on('mark');for(const q of [-.006,0,.006])stroke(k,[[q,-.006],[q,.006]],.001);stroke(k,[[-.006,0],[.006,0]],.001)})})}
 const R=M.transfer;if(R){const x=R.x??gx-.075,z=R.z??gz-.02,y=R.y??T(z),h=R.h??.19;r.sticks.transfer=[x,y-.02,z];k.on(R.stuff??'inblack',R.hex).at([x,y-.004,z],[0,0,0],()=>{k.box(.10,.010,.12,[0,0,0],.004);k.lathe([[.044,.004],[.036,.03],[.018,.06],[.010,.075]],f?6:12)});k.bone('transfer',()=>{k.on('inchrome').tube(bend([[x,y+.02,z],[x,y+h*.55,z-.006],[x,y+h,z-.02]],.06),.006,7);k.on(R.knob??'inblack',R.knobHex).at([x,y+h,z-.02],null,()=>k.lathe([[.009,-.014],[.019,.002],[.021,.014],[.016,.025],[0,.030]],f?7:16));if(!f)word(k,'4x4',[x,y+h+.0305,z-.02],.008,'mark',{rot:[-Q,PI,0],deep:.0004})})}else if(R!==null)r.sticks.transfer=r.sticks.gear
 if(M.brake!==0){const B=M.brake??{},x=B.x??.075,z=B.z??r.sz+.02,y=B.y??T(z)+.012;if(B.kind==='dash'){k.on('iron').tube([[x+.2,r.dy-.22,r.dz+.03],[x+.2,r.dy-.25,r.dz-.07]],.007,7);k.on('inblack').box(.09,.022,.026,[x+.2,r.dy-.253,r.dz-.075],.006)}else{k.on('hard').box(.05,.022,.12,[x,y-.004,z+.14],.006);k.on('iron').tube([[x,y+.005,z+.16],[x,y+.040,z+.02]],.008,7);k.on('inblack').tube([[x,y+.034,z+.045],[x,y+.060,z-.075]],.0145,f?6:11);if(!f)k.on('inchrome').rod([x,y+.060,z-.075],[x,y+.063,z-.088],.0065,8)}}
}
const lerp3=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
function above(k,s,r){
 if(k.far)return;const z=s.A[1][0]-.05,V=r.visor??'liner',hw=s.screen.half(s.screen.len)-.05,y=s.noroof?s.rail(z)-.045:Math.min(max(s.rail(z)-.045,s.roof(hw*.95,z+.095)[1]-.048),s.roof(hw*.95,Math.min(z+.095,s.RF-.004))[1]-.075)
 k.both(()=>{k.on(V,r.visorHex).at([hw*.55,y+.005,z+.015],[-.30,0,0],()=>pillow(k,hw*.78,.020,.145,1,{r:.009}));k.on('inchrome').rod([hw*.10,y+.024,z+.085],[hw*.94,y+.020,z+.08],.004,6)
  if(s.doors[0].b1===undefined||1){const zz=lerp(s.doors[0].a,s.doors[0].b,.62),p=s.cabin(...s.at(zz,s.rail(zz)-.03));k.on(r.grab??'hard').tube(bend([[p[0]-.050,p[1]+.005,zz+.11],[p[0]-.085,p[1]-.022,zz+.10],[p[0]-.085,p[1]-.022,zz-.10],[p[0]-.050,p[1]+.005,zz-.11]],.025),.009,8)}
  // Belts on the pillar.
  const D={...s.doors[0]};D.a=min(D.a,s.F-(s.archF?.[0]??.4)+.02);const zb=(D.b2??D.b1??D.b)-.05,A=s.cabin(...s.at(zb,s.rail(zb)-.16)),B=[s.X0(zb)-.075,r.fl+.12,(D.b1??D.b)-.05];k.on('belt',r.belt);const n=5;for(let i=0;i<n;i++){const a=lerp3([A[0]-.052,A[1],A[2]],B,i/n),b=lerp3([A[0]-.052,A[1],A[2]],B,(i+1)/n);k.quad([a[0]-.002,a[1],a[2]-.022],[b[0]-.002,b[1],b[2]-.022],[b[0]-.002,b[1],b[2]+.022],[a[0]-.002,a[1],a[2]+.022])}k.on('inblack').box(.026,.05,.06,[A[0]-.052,A[1]+.01,A[2]],.006);k.box(.034,.10,.075,[B[0],B[1],B[2]],.008)})
 // Mirror, lamp.
 const S=s.screen,m=S(0,S.len-.10);k.on('inblack').tube(bend([[0,m[1]+.05,m[2]-.05],[0,m[1]+.01,m[2]-.085],[0,m[1]-.02,m[2]-.10]],.02),.0065,6);k.at([0,m[1]-.035,m[2]-.115],[.10,PI,0],()=>{const w=r.mirrorW??.11;k.on('inblack').panel(rect(-w,-.030,w,.030,.018,4),[],(u,v)=>[u,v,0],{deep:.024,r:.006});k.on('inmirror').plate(rect(-w+.007,-.024,w-.007,.024,.014,4),[],{deep:.001,r:0,at:[0,0,.0012]});k.on('inblack').panel(rect(-w,-.030,w,.030,.018,4),[],(u,v)=>[u,v,-.024],{deep:.001,r:0,flip:true})})
 for(const zz of r.dome??[r.sz-.10]){const p=s.roof(0,zz);if(r.pod){p[1]=min(p[1],s.roof(0,z-.10)[1],s.roof(0,z+.02)[1]+.020);k.on(r.liner??'liner').box(.18,.035,.24,[0,p[1]-.055,z-.10],.014);k.on('inblack');for(let i=0;i<4;i++)k.box(.022,.006,.016,[-.05+i*.033,p[1]-.074,z-.05],.002);k.on('red').box(.05,.004,.012,[0,p[1]-.074,z-.15],.001);for(const q of [-.05,.05])k.on('dome').box(.05,.006,.04,[q,p[1]-.074,z-.10],.003)}k.at([0,s.roof(0,zz)[1]-.036,zz],[PI,0,0],()=>{k.on('hard2').box(.13,.014,.085,[0,.004,0],.006);k.on('dome').box(.10,.012,.055,[0,.012,0],.005)})}
}
export function inside(k,s){
 const r=room(s);s.r=r;lining(k,s,r);posts(k,s,r);dash(k,s,r);helm(k,s,r);middle(k,s,r)
 if(r.front==='bench')bench(k,r,r.sz,{d:.50,back:.56,...(r.benchF??{})});else for(const q of [1,-1])if(q>0||r.pass!==0)seat(k,r,q*r.dx,r.sz)
 for(const z of [].concat(r.rear??[]))typeof z==='number'?bench(k,r,z,{y:r.st+.02,tilt:.18,...(r.benchR??{})}):bench(k,r,z.z,{y:r.st+.02,...(r.benchR??{}),...z})
 above(k,s,r);s.own_in?.(k,s,r);return r
}
