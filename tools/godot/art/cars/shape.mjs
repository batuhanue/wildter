// The skin of a car from its measures. Metres, the ground at y = 0, +Z ahead, +X the driver's side, z = 0 between the axles.
// The flank is laid out in two measures: u along the car (past the ends it turns the corners), v up it. v is the height up to
// `ys`; from there it is stretched, so that the shoulder, the belt and the roof rail each lie at one v along the whole car.
import {curve,round,lerp,clamp,smooth,grow} from '../wildter/kit.mjs'
const {sin,cos,PI,abs,min,max,hypot,sign,sqrt,ceil}=Math,Q=PI/2
const line=p=>p.length>2?curve(p):p.length===1?()=>p[0][1]:x=>lerp(p[0][1],p[1][1],(x-p[0][0])/(p[1][0]-p[0][0]))
const up=p=>line([...p].sort((a,b)=>a[0]-b[0]))
export const RL=.06,LG=.02
export const range=(a,b,s)=>{const o=[];for(let v=ceil(a/s+1e-6)*s;v<b-1e-6;v+=s)o.push(v);return o}
/** `lipX(x)`: how far the bonnet's front edge is rolled down there (0: it runs straight on, behind a radiator shell). `roll[1]` may be a function of z (negative where the wing falls inwards).
 *  `shut(z)`: half the width of the bonnet where its shut line runs slantwise over the wings (never less than the straight part of the face, so mind `cr`); `peak(z)`: how high the wing stands over that line in its middle. */
export function shape(c){
 const s={...c},F=c.wb/2,edge=up(c.edge),rail=up(c.rail),rz=up(c.rear),rake=up(c.rake??[[0,0]]),inset0=up(c.sec),yT=Math.max(...c.sec.map(p=>p[0])),lines=c.lines??[],ridge=y=>{let o=0;for(const [a,h,w,step] of lines){const t=(y-a)/w;o+=step?h*smooth(-1,1,t):h*max(0,1-(sqrt(t*t+.012)-.1095)/.8965)**1.4}return o},inset1=y=>inset0(min(y,yT))-ridge(y),
  // `fold`: a crease along the flank that need not run level: {y: [[z, height]…], step: how far the sheet over it stands back, w: over what height, top: [[z, inset at the belt]…]}.
  fy=c.fold&&up(c.fold.y),fi=c.fold&&up(c.fold.top),fw=c.fold?.w??.016,fs=c.fold?.step??.012,inset=c.fold?(y,z)=>{const a=fy(z);if(y<=a)return inset1(y);const t=edge(z)-rh(z),b=inset1(a);return y<a+fw?b+fs*(y-a)/fw:lerp(b+fs,fi(z),clamp((y-a-fw)/(t-a-fw),0,1)**(c.fold.p??1))}:inset1,cr=c.cr??.10,tr=c.tr??.05,bow=c.bow??.02,bowT=c.bowT??0,A=[c.A[0],[c.A[1][0],rail(c.A[1][0])-.002]],C=c.C&&[c.C[0],[c.C[1][0],rail(c.C[1][0])-.002]]
 const [rwH,rhH,rwB,rhB]=c.roll??[.05,.05,.015,.02],zc=A[0][0],mix=z=>smooth(zc-.02,zc+(c.mix??.18),z)
 const back=z=>C&&c.deck==='boot'?1-smooth(C[0][0]-.10,C[0][0]+.02,z):0,q=z=>max(mix(z),back(z))
 const rw=z=>lerp(rwB,c.shut&&z>zc-.02?W(z)-inset(edge(z)-rh(z),z)-c.shut(z):rwH,q(z)),rh=z=>lerp(rhB,typeof rhH==='function'?rhH(z):rhH,q(z))
 const NOSE=c.nose-bow-cr,N=c.N??c.nose-bow-(c.lip??.08),yt=c.yt??edge(NOSE)-(c.lipY??.10)
 const zf=c.zf??F-.35,zb=c.zb??-F+.15,TAIL0=rz(.6)+tr
 const W0=z=>c.hw-(c.tf??.02)*clamp((z-zf)/(NOSE-zf),0,1)**2-(c.tb??.015)*clamp((zb-z)/(zb-TAIL0),0,1)**2
 // slim: [z where the bonnet's own flanks begin, half their width there, and at the nose, over what length the body draws in] for cars whose wings stand apart.
 const sl=c.slim,sr=sl?.[3]??.012,W=sl?z=>z<=sl[0]?W0(z):z>=sl[0]+sr?lerp(sl[1],sl[2],(z-sl[0]-sr)/(NOSE-sl[0]-sr)):lerp(W0(sl[0]),sl[1],(t=>sl[3]?(1-cos(PI*t))/2:t)((z-sl[0])/sr)):W0
 let lo=1e9,sum=0,n=0,hs=0;for(let z=TAIL0;z<=NOSE;z+=.05){const w=edge(z)-rh(z);lo=min(lo,w);sum+=w;n++}const ys=c.ys??lo-.02,K=ys+max(.03,sum/n-ys)
 // Between `ys` and the shoulder the crease lies at one v too.
 const vc=c.fold?ys+c.fold.y.reduce((a,p)=>a+p[1],0)/c.fold.y.length-ys:0,vd=vc+fw,yOf=(v,z)=>{const t=edge(z)-rh(z);if(!c.fold)return lerp(ys,t,(v-ys)/(K-ys));const a=fy(z);return v<=vc?lerp(ys,a,(v-ys)/(vc-ys)):v<=vd?lerp(a,a+fw,(v-vc)/fw):lerp(a+fw,t,(v-vd)/(K-vd))},vOf=(y,z)=>{const t=edge(z)-rh(z);if(!c.fold)return lerp(ys,K,(y-ys)/(t-ys));const a=fy(z);return y<=a?lerp(ys,vc,(y-ys)/(a-ys)):y<=a+fw?vc+y-a:lerp(vd,K,(y-a-fw)/(t-a-fw))}
 {let m=0;for(let z=C?C[1][0]:TAIL0;z<=A[1][0];z+=.05){hs+=rail(z)-edge(z);m++}hs/=max(1,m)}
 const T0=K+RL+LG,T1=T0+hs,KR=K+RL,FX=W(NOSE)-inset(ys,NOSE)-cr
 const bulge=c.bulge&&[c.bulge[0]??c.bulge,c.bulge[1]??c.bulge[0]??c.bulge],outline=[]
 /** The wings swell round the wheels: h out at the lip, falling away over w; flat for the first `f` of it. */
 const swelled=(z,y)=>{const i=z>0?0:1,b=bulge[i];if(!b||!b.h)return 0;const L=outline[i]??=arch(i,8),r=b.w;let d=1e9;for(let n=0;n+1<L.length;n++){const p=L[n],q=L[n+1],ex=q[0]-p[0],ey=q[1]-p[1],t=clamp(((z-p[0])*ex+(y-p[1])*ey)/(ex*ex+ey*ey||1e-9),0,1);d=min(d,hypot(z-p[0]-ex*t,y-p[1]-ey*t))}
  if(d>=r)return 0;const t=d/r,e=b.flat??.25,k=t<e?1:1-(t-e)/(1-e);return b.h*(b.hard?k**.8:k*k*(3-2*k))*(1-smooth(edge(z)-.10,edge(z)-.01,y)*(b.top??1))}
 /** A box pressed out over a wheel, its upper edge a sharp line from `a` (where it grows out of the side) to `b`, both [z, y]. */
 const pressed=(z,y)=>{let m=0;for(const b of c.blister){const t=(z-b.a[0])/(b.b[0]-b.a[0]);if(t<=0)continue;const r=lerp(b.a[1],b.b[1],min(1.2,t)),k=smooth(0,b.run??.35,t)*(b.end?1-smooth(b.end,1,t):1),d=r-y;m=max(m,b.h*k*(d<0?smooth(0,1,1+d/(b.up??.035)):1-(b.fall??.25)*smooth(0,.35,d)))}return m}
 const X0=z=>W(z)-inset(min(ys,edge(z)-rh(z)),z)
 const face=(x,y)=>{x=abs(x);if(x<=FX)return c.nose-bow*(x/FX)**2.2+rake(y);for(let i=1;i<25;i++)if(x>=rim[i][0])return NOSE+lerp(rim[i][1],rim[i-1][1],(x-rim[i][0])/(rim[i-1][0]-rim[i][0]||1))+rake(y);return NOSE+rake(y)}
 // How far the lip is rolled down at that x: wholly across the nose, less and less round the corner, until it is the top of the wing.
 const lipped=x=>x<=FX?(c.lipX?.(x)??1):smooth(0,1,(face(x,yt)-N)/max(1e-6,face(FX,yt)-N))
 const squash=(x,y,z)=>{if(z<=N||y<=yt)return y;const f=face(x,yt),g=clamp((z-N)/(f-N),0,1);return yt+(y-yt)*(1-(1-sqrt(max(0,1-g*g)))*lipped(abs(x)))}
 // Near the tail u is laid out anew, so that one u is one place on the corner whatever the slope of the tail.
 const yT0=(()=>{let y=rail(TAIL0);for(let i=0;i<4;i++)y=rail(rz(y)+tr*.5);return y})(),RM=c.rm??(C?TAIL0+.45:max(TAIL0+.45,rz(yT0)+tr+.10)),toZ=(u,y)=>u>=RM?u:RM-(RM-u)/(RM-TAIL0)*(RM-rz(y)-tr),toU=(z,y)=>z>=RM?z:RM-(RM-z)/(RM-rz(y)-tr)*(RM-TAIL0)
 // How high the rail stands over that u: the rail is known by its true place, and the tail leans.
 const yTop=yT0,railU=u=>C||u>=RM?rail(u):rail(toZ(max(u,TAIL0),yTop))
 const tailHalf=y=>{const e=edge(TAIL0);return y<=e||C?W(TAIL0)-inset(min(y,e-rh(TAIL0)),TAIL0)-tr:cabX(TAIL0,(y-e)/(yTop-e))-tr},dish=(x,y)=>rz(y)-bowT*(1-min(1,abs(x)/tailHalf(y))**2)
 // A corner is one curve that leaves the side in the side's own direction (`p`: how far that has turned in already) and meets the
 // end in the end's (`f`), from (x0, 0) to (x1, d) with d counted along the car.
 const corner=(x0,x1,d,p,f,t)=>{const w=x0-x1,l=hypot(w,d),P=min(p,.8*Math.atan2(max(0,w),abs(d))),F=min(f,.85*Math.atan2(abs(d),max(1e-6,w))),k=max(.2,Q-P-F),L=l*(2/3)*Math.tan(k/4)/sin(k/2),q=1-t,a=3*q*q*t,b=3*q*t*t,c=t*t*t,D=sign(d)||1;return [x0*(q*q*q+a)+x1*(b+c)-a*L*sin(P)+b*L*cos(F),D*(a*L*cos(P)+b*(abs(d)-L*sin(F))+c*abs(d))]}
 const lean=clamp(Math.atan((W(TAIL0+.01)-W(TAIL0))/.01*(RM-TAIL0)/((RM-rz(yT0)-tr)||1)),0,.6),pN=clamp(Math.atan((W(NOSE-.01)-W(NOSE))/.01),0,.6),fN=Math.atan(bow*2.2/FX)
 const tailTurn=(x,y,w)=>{const e=rz(y),h=x-tr,t=w/(tr*Q);if(t<1){const p=corner(x,h,-tr,lean,Math.atan(2*bowT/h),t);return [p[0],y,e+tr+p[1]]}const q=h-(w-tr*Q);return [q,y,dish(q,y)]}
 const noseTurn=(x,y,t)=>{const p=corner(x,FX,cr+rake(y),pN,fN,t);return [p[0],NOSE+p[1]]},rim=Array.from({length:25},(_,i)=>corner(FX+cr,FX,cr,pN,fN,i/24))
 function flank(u,v){
  const z0=min(u,NOSE),z=max(z0,TAIL0);let x,y,shelf=0
  if(v<=ys){y=v;x=W(z)-inset(y,z)}
  else if(v<=K){y=yOf(v,z);x=W(z)-inset(y,z)}
  else{const a=min(1,(v-K)/RL)*Q,sw=edge(z)-rh(z);x=W(z)-inset(sw,z)-rw(z)*(1-cos(a));if(c.fold){const q=sin(a),m=(fi(z)-inset(fy(z)+fw,z))/max(.02,sw-fy(z)-fw);x-=m*rh(z)*q*(1-q)**2}y=sw+rh(z)*sin(a)+(c.peak&&v<KR?c.peak(z)*(a/Q*(1-a/Q)*4)**(c.peakP??1.5):0);if(v>KR){shelf=min(1,(v-KR)/LG)*(c.ledge??.012);x-=shelf}}
  if(bulge&&v<KR)x+=swelled(toZ(z0,y),y);if(c.blister&&v<KR)x+=pressed(toZ(z0,y),y)
  if(u>NOSE){const over=u-NOSE-cr*Q;if(over>0){x=max(0,FX-over);y=squash(x,y,face(x,min(y,yt)));return [x,y,face(x,y)]}const p=noseTurn(max(x,FX+.0005),min(y,yt),max(0,over/(cr*Q)+1));x=min(x,p[0]);if(y<=yt)return [x,y,p[1]]
   // Over the lip the pressing-down is the one of the seam above, reached little by little: the wing rolls over in one sweep, without a dent.
   const xe=W(NOSE)-inset(edge(NOSE)-rh(NOSE),NOSE)-rw(NOSE),e=noseTurn(max(xe,FX+.0005),yt,max(0,over/(cr*Q)+1)),r=(q,w)=>(squash(q,yt+1,w)-yt),m=clamp((v-(yt<ys?yt:ys))/(KR-min(yt,ys)),0,1),w=m*m*(3-2*m);
   // The wing's top goes on falling round the corner as the bonnet beside it does.
   return [x,yt+(y-yt)*(1-w*min(.96,(edge(NOSE)-edge(e[1]))/max(1e-3,edge(NOSE)-yt)))*lerp(r(x,p[1]),r(min(xe,e[0]),e[1]),w),p[1]]}
  if(z0<TAIL0)return tailTurn(x,y,TAIL0-z0)
  return [x,y,toZ(z0,y)]
 }
 const cabX=(z,t)=>W(z)-inset(edge(z)-rh(z),z)-rw(z)-(c.ledge??.012)-(typeof c.tum==='function'?c.tum(z):c.tum??.12)*(.72*t+.28*t*t)
 function cabin(u,v){
  const t=(v-T0)/(T1-T0),z=C?u:max(u,TAIL0),y=lerp(edge(z),railU(z),t);let x=cabX(max(z,TAIL0),t)
  if(C)return [x,y,u];if(u>=TAIL0)return [x,y,toZ(u,y)]
  return tailTurn(x,y,TAIL0-u)
 }
 const skin=(u,v)=>v<=T0?flank(u,v):cabin(u,v)
 /** The second measure of a height y at z. */
 const V=(z,y)=>{const e=edge(z);if(y<=ys)return y;const w=e-rh(z);if(y<=w)return vOf(y,z);if(y<e)return K+Math.asin((y-w)/rh(z))/Q*RL;return T0+(y-e)/(railU(z)-e)*(T1-T0)}
 const at=(z,y,...r)=>{const u=toU(z,y);return [u,V(max(u,TAIL0),y),...r]}
 // The two big panes stand between their foot and their head.
 const pane=(L,bw,way)=>{const hx=t=>{const z=lerp(L[0][0],L[1][0],t),y=lerp(L[0][1],L[1][1],t);return cabX(z,clamp((y-edge(z))/(rail(z)-edge(z)),0,1))},len=hypot(L[1][0]-L[0][0],L[1][1]-L[0][1]);const m=(u,v)=>{const t=v/len,h=hx(clamp(t,0,1));return [u,lerp(L[0][1],L[1][1],t),lerp(L[0][0],L[1][0],t)+way*bw*(1-min(1.2,abs(u)/h)**2.4)]};m.half=v=>hx(clamp(v/len,0,1));m.len=len;m.tilt=Math.atan2(L[0][0]-L[1][0],L[1][1]-L[0][1]);return m}
 const screen=pane(A,c.sb??.05,1),rearpane=C?pane(C,c.cb??.03,-1):null
 const hoodX=c.shut?z=>c.shut(min(z,NOSE)):z=>X0(min(z,NOSE))-rw(min(z,NOSE)),hl=(c.hl??[]).map(([t,h,w,o={}])=>[t,h,w,o])
 /** Creases of the bonnet run at one share t of its half width, so they close in as it narrows: [t, height, width, {ridge, z0, z1}]. */
 const creased=(t,z)=>{let y=0;for(const [a,h,w,o] of hl){const q=(abs(t)-(o.t1!==undefined?lerp(a,o.t1,clamp((z-A0)/(N-A0),0,1)):a))/w,k=(o.z0===undefined?1:smooth(o.z0-(o.s??.12),o.z0,z))*(o.z1===undefined?1:1-smooth(o.z1,o.z1+(o.s??.12),z));y+=h*k*(o.ridge?max(0,1-abs(q))**1.3:1-smooth(-1,1,q))}return y}
 const A0=A[0][0],hoodY=(x,z)=>{const h=hoodX(z),t=x/h;return edge(z)+(c.crown??.03)*(1-min(1,abs(t))**2)+(hl.length?creased(t,z):0)+(c.swell?c.swell(x,z,h):0)}
 function hood(x,v){if(v<=N)return [x,hoodY(x,v),v];const f=face(x,yt),a=min(Q,(v-N)/(f-N)),z=N+(f-N)*sin(a);return [x,yt+max(0,hoodY(x,z)-yt)*(1-(1-cos(a))*lipped(abs(x))),z]}
 const hoodEnd=x=>N+(face(x,yt)-N)*Q
 const RF=A[1][0],RR=C?C[1][0]:rz(rail(TAIL0))+.02
 const roofX=z=>cabX(max(C?z:toU(z,yTop),TAIL0),1)
 // Over a tail without a rear screen the roof turns the corner with the posts under it, so that its edge lies on them.
 const turned=C?null:Array.from({length:33},(_,i)=>{const p=cabin(TAIL0-tr*Q*i/32-1e-7,T1);return [p[2],p[0]]}),roofH=z=>{if(C||z>=turned[0][0])return roofX(z);for(let i=1;i<33;i++)if(z>=turned[i][0])return lerp(turned[i][1],turned[i-1][1],(z-turned[i][0])/(turned[i-1][0]-turned[i][0]||1));return turned[32][1]}
 function roof(x,v){
  const zz=clamp(v,RR,RF),h=roofH(zz),n_=min(1,abs(x)/h),m=clamp((v-(RF+RR)/2)/((RF-RR)/2),-1,1),a=(1-n_**8)**.45,b=(1-abs(m)**(c.rp??30))**.45,dz=(m>.5?(c.sb??.05)*smooth(.5,1,m)*(1-n_**2.4):0)-(m<-.5?(C?(c.cb??.03):bowT)*smooth(.5,1,-m)*(1-n_**2.4):0)
  return [x,rail(zz)+(c.edgeH??.03)*a*b+(c.dome??.03)*(1-n_*n_)*(.12+.88*b)+(c.rib?c.rib(x,v)*a*b:0),v+dz]
 }
 const arch=(i,seg=6,o=0)=>{
  const a=(i?c.archB:c.archF)??c.archF,z=(i?-F:F)+(a[6]??0),[hb,ht,y,r]=a,sill=c.sill??.25,yb=[a[4]??(i?sill:c.lowF??sill),a[5]??(i?c.lowB??sill:sill)]
  // `archP`: the opening point by point, [z, y, corner], from its foot ahead to its foot behind.
  if(c.archP?.[i])return grow(round(c.archP[i].map(([z,y,q=.02])=>[z,y,q]),0,seg),o,true)
  if(c.trap===1||c.trap?.[i])return grow(round([[z+hb,yb[0]],[z+ht,y,r],[z-ht,y,r],[z-hb,yb[1]]],0,seg),o,true)
  // Round the wheel: half a (squared) ellipse over the hub, straight legs under it.
  const n=c.archN??2.2,foot=max(...yb);let w=hb,yc=0;for(let k=0;k<12;k++){yc=max((c.R??.35)*.85,y-w);w=foot>yc?hb/max(.6,(1-((foot-yc)/(y-yc))**n)**(1/n)):hb}
  const H=y-yc,A=q=>q<=yc?0:Math.asin(min(1,((q-yc)/H)**(n/2))),a0=A(yb[0]),a1=A(yb[1]),N=seg*2+2,P=[];if(yb[0]<yc-.01)P.push([z+w,yb[0]])
  for(let k=0;k<=N;k++){const q=lerp(a0,PI-a1,k/N),c_=cos(q);P.push([z+w*sign(c_)*abs(c_)**(2/n),yc+H*max(0,sin(q))**(2/n)])}
  if(yb[1]<yc-.01)P.push([z-w,yb[1]]);return grow(P,o,true)
 }
 /** Where the opening's front (0) or rear (1) leg stands at height y. */
 const legZ=(i,end,y)=>{let L=arch(i,8);if(end)L=[...L].reverse();if(y<=L[0][1])return L[0][0];for(let n=0;n+1<L.length;n++)if(L[n+1][1]>=y)return lerp(L[n][0],L[n+1][0],(y-L[n][1])/(L[n+1][1]-L[n][1]||1));return L.at(-1)[0]}
 const low=z=>z>F?c.lowF??c.sill:z<-F?c.lowB??c.sill:c.sill
 /** Along the foot of the flank from z0 back to z1, over whatever wheel openings lie between. */
 function foot(z0,z1,seg=6,o=0,least=0){
  const lo=z=>max(low(z),least),R=[0,1].map(i=>arch(i,seg,o).map(p=>({z:p[0],y:p[1],i}))),L=[]
  for(const r of R){const e=r[0],g=r.at(-1);L.push({...e,y:min(e.y,lo(e.z+.001))});r.forEach((p,n)=>{const w=r[n-1];if(w){const a=w.y-lo(w.z),b=p.y-lo(p.z);if(a*b<0){const t=a/(a-b),z=lerp(w.z,p.z,t);L.push({z,y:lerp(w.y,p.y,t)+1e-6,i:p.i})}}L.push(p)});L.push({...g,y:min(g.y,lo(g.z-.001))})}
  const h=z=>{let b=lo(z);for(let n=0;n+1<L.length;n++){const p=L[n],q=L[n+1];if(p.i===q.i&&z<=p.z&&z>=q.z&&p.z>q.z)b=max(b,lerp(p.y,q.y,(p.z-z)/(p.z-q.z)))}return b}
  const out=[[...at(z0,h(z0)),z0,h(z0)]];for(const p of L)if(p.z<z0-.004&&p.z>z1+.004&&p.y>=lo(p.z)-.001&&hypot(p.z-out.at(-1)[2],p.y-out.at(-1)[3])>.0015)out.push([...at(p.z,p.y),p.z,p.y]);out.push([...at(z1,h(z1)),z1,h(z1)]);return out.map(p=>[p[0],p[1]])
 }
 if(c.mouth){const x=max(...c.mouth.flatMap(h=>h.map(p=>abs(p[0]))));if(x+.012>FX-(c.faceIn??0)){s.faceIn=FX-x-.012;/* Such a joint lies on the turn of the corner: the two sheets are one there, without a seam. */s.joined=true}}
 // A side window keeps clear of the last door's seam, the belt, the gutter and the post behind it.
 if(c.side&&c.doors?.length){const d=c.doors.at(-1),b1=d.b1??d.b,b2=d.b2??b1,seam=y=>lerp(b1,b2,clamp((y-edge(b1))/(rail(b2)-edge(b1)),0,1)),back=y=>C?lerp(C[0][0],C[1][0],(y-C[0][1])/(C[1][1]-C[0][1]))+.030:toZ(TAIL0+.012,y)
  s.side=c.side.map((w,n)=>w.map(([z,y,...r])=>{const Y=clamp(y,edge(z)+.012,rail(max(z,C?z:rz(yTop)))-.028);return [max(n?z:min(z,seam(Y)-.022),back(Y)),Y,...r]}))}
 // `leafX`: how far from the middle the doors behind hang; the corner of the body runs up to them at every height.
 const postAt=v=>{let a=0,b=1.2;for(let i=0;i<30;i++){const m=(a+b)/2;skin(TAIL0-tr*Q-m,v)[0]>c.leafX+.003?a=m:b=m}return max(.012,a)}
 return Object.assign(s,{creaseAt:([a,,,o],z)=>o.t1!==undefined?lerp(a,o.t1,clamp((z-A[0][0])/(N-A[0][0]),0,1)):a,foldV:c.fold&&[vc-.004,vc,vd,vd+.006],postAt,A,C,RM,railU,yTop,F,edge,rail,rz,rake,W,NOSE,N,yt,FX,ys,K,KR,T0,T1,TAIL0,tr,cr,bowT,face,tailHalf,dish,RU:TAIL0-tr*Q,FU:NOSE+cr*Q,flank,cabin,skin,V,at,cabX,screen,rearpane,hood,hoodX,hl,lines,bulge,legZ,hoodY,hoodEnd,roof,roofX,roofH,RF,RR,arch,foot,low,toU,toZ,X0,rw,rh,inset,lineA:y=>lerp(A[0][0],A[1][0],(y-A[0][1])/(A[1][1]-A[0][1])),lineC:y=>C?lerp(C[0][0],C[1][0],(y-C[0][1])/(C[1][1]-C[0][1])):0})
}
