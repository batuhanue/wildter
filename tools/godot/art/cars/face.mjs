// Front and back of a car: grilles, lamps, bumpers, plates. s runs round the nose from its middle; past the corner it goes on along the flank.
import {round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add,sub,cross,unit,faint} from '../wildter/kit.mjs'
import {range,RL} from './shape.mjs'
import {toned,RUB} from './shell.mjs'
import {badge,word} from './marks.mjs'
const {sin,cos,PI,abs,min,max,hypot,sign}=Math,Q=PI/2
export const raised=(map,o)=>{const h=1e-3;return (u,v,w=0)=>{const a=sub(map(u+h,v),map(u-h,v)),b=sub(map(u,v+h),map(u,v-h)),n=unit(cross(a,b));return add(map(u,v),n,(typeof o==='function'?o(u,v):o)+w)}}
/** The nose as one sheet: (s, y), looking ahead it faces the viewer. `back`: the tail, its s runs to the car's right as seen from behind. */
export function sheets(s){
 const HX=s.tailHalf(.7),V=(z,y)=>s.V(z,y)
 // What the arc misses the middle by at this height is spread over the half, so that both halves meet there.
 const mid=(p,u0,v,q,H)=>p[0]-s.flank(u0,v)[0]*max(0,1-abs(q)/H)
 const nose=(q,v)=>{const p=s.flank(s.FU+s.FX-abs(q),v),x=mid(p,s.FU+s.FX,v,q,.5);return [q<0?-x:x,p[1],p[2]]}
 const tail=(q,v)=>{const p=s.flank(s.RU-(HX-abs(q)),v),x=mid(p,s.RU-HX,v,q,.5);return [q<0?x:-x,p[1],p[2]]}
 return {nose:(q,y)=>nose(q,V(min(s.NOSE,s.FU+s.FX-abs(q)),y)),noseV:nose,tail:(q,y)=>tail(q,V(max(s.TAIL0,s.RU-HX+abs(q)),y)),HX,sOf:z=>s.FU+s.FX-z,sOfB:z=>z-s.RU+HX}
}
const fine=(a,b,S)=>[...range(a,b,.12),...[S,S+.015,S+.03,S+.045,S+.06,S+.075,S+.09,S+.11,S+.13,S+.155,S+.18].flatMap(v=>[v,-v])]
/** The front skin between the wings, with its holes in (s, y). */
export function front(k,s,holes=s.mouth??[]){
 const f=k.far,M=sheets(s),S=s.FX-(s.faceIn??0),z=s.FU+s.FX-S,y0=s.lowF??s.sill,o={du:f?[0]:fine(-S,S,s.FX),dv:f?[]:[...range(y0,s.ys,.1),...(s.tone??[]).flatMap(t=>[t[0],t[1]]).filter(y=>y>y0&&y<s.ys),lerp(s.ys,s.K,.5),lerp(s.ys,s.K,.75),...[0,.2,.4,.6,.8].map(t=>s.K+RL*t)]}
 k.on(s.stuff??'paint');const foot=z<s.NOSE?s.foot(s.NOSE,z,f?2:6).map(([u,v])=>[s.FU+s.FX-u,v]):[[S,y0]]
 // An opening that reaches round the corner of the nose is cut in the face too.
 if(z<s.NOSE&&foot[0][1]>y0+.005){const q=s.FU+s.FX;foot.unshift([q-s.legZ(0,0,y0),y0],...s.arch(0,f?2:6).filter(p=>p[0]>s.NOSE+.003&&p[1]>y0+.003).map(([a,b])=>[q-a,s.V(s.NOSE,b)]))}
 const g=s.joined?-.001:.002,R=[...foot.slice(0,-1),[foot.at(-1)[0]-g,foot.at(-1)[1]]],top=s.hoodless?s.T0:s.KR-(s.shut?.0002:.003)
 const lip=x=>s.hoodless?top:min(top,s.V(min(s.NOSE,s.FU+s.FX-abs(x)),s.yt+.003)),FX=s.FX-.004,T=s.hoodless?[[S-g,top]]:S>s.FX+.02?[[S-g,top],[s.FX+.004,top],[FX,lip(FX)]]:[[S-g,lip(S-g)]]
 const L=[...R,...T,...[...T].reverse().map(([a,b])=>[-a,b]),...[...R].reverse().map(([a,b])=>[-a,b])];M.S=S
 toned(k,s,()=>k.panel(L,holes.map(h=>round(h.map(([a,b,r])=>[a,s.V(min(s.NOSE,s.FU+s.FX-abs(a)),b),r??.01]),0,f?1:4)),M.noseV,{...o,r:.004,deep:s.faceDeep??.03,raw:s.joined?p=>abs(p[0])>S:null}));return M
}
export function grille(k,s,M,g){
 const f=k.far,{x0,x1,y0,y1}=g,dz=g.d??.035,m=raised((a,b)=>M.nose(a,b),-dz),w=x1-x0,h=y1-y0,st=g.stuff??'grille',line=g.line??rect(x0,y0,x1,y1,g.r??.01,3)
 k.on('black').panel(grow(line,.012),[],raised(M.nose,-dz-.03),{du:f?[0]:range(x0,x1,.15),r:0,deep:0})
 const B=(a,b,c,d,o=.0,t=.012)=>{const e=g.t??.012,r=min(.003,e*.3,t*.3);if(!f&&abs(b-d)<1e-6&&abs(c-a)>.02){const n=max(2,Math.ceil(abs(c-a)/.07));k.loft([[-e/2,-t/2],[-e/2,t/2-r],[-e/2+r,t/2],[e/2-r,t/2],[e/2,t/2-r],[e/2,-t/2]].map(([h,q])=>Array.from({length:n+1},(_,i)=>m(lerp(a,c,i/n),b+h,o+q))),{closed:false,flip:c<a});return}const n=max(1,Math.round(abs(c-a)/.12));for(let i=0;i<n;i++){const p=m(lerp(a,c,i/n),lerp(b,d,i/n),o),q=m(lerp(a,c,(i+1)/n),lerp(b,d,(i+1)/n),o);bar(k,p,q,g.t??.012,t)}}
 const inside=y=>{let a=1e9,b=-1e9;for(let i=0;i<line.length;i++){const p=line[i],q=line[(i+1)%line.length];if((p[1]-y)*(q[1]-y)<=0&&abs(p[1]-q[1])>1e-9){const x=lerp(p[0],q[0],(y-p[1])/(q[1]-p[1]));a=min(a,x);b=max(b,x)}}return [a,b]},insideX=x=>{let a=1e9,b=-1e9;for(let i=0;i<line.length;i++){const p=line[i],q=line[(i+1)%line.length];if((p[0]-x)*(q[0]-x)<=0&&abs(p[0]-q[0])>1e-9){const y=lerp(p[1],q[1],(x-p[0])/(q[0]-p[0]));a=min(a,y);b=max(b,y)}}return [a,b]}
 k.on(st);const n=f?Math.ceil((g.n??6)/2):g.n??6,nv=f?0:g.nv??0,skip=g.skip
 if(g.kind!=='v')for(let i=0;i<n;i++){const y=y0+h*(i+.5)/n,[a,b]=inside(y);if(b>a)B(a,y,b,y,0,g.deep??.022)}
 if(g.kind==='v'||g.kind==='egg')for(let i=0;i<(g.kind==='v'?n*(f?1:1):nv);i++){const N=g.kind==='v'?n:nv,x=x0+w*(i+.5)/N,[a,b]=insideX(x);if(b>a)B(x,a,x,b,g.kind==='v'?0:-.004,g.deep??.022)}
 if(g.kind==='hex'&&!f){const c=g.cell??.03;for(let j=0;j*c*.87<h;j++)for(let i=0;i*c<w;i++){const x=x0+(i+.5+(j%2)*.5)*c,y=y0+(j+.5)*c*.87,[a,b]=inside(y);if(x<a+.01||x>b-.01)continue;k.at(m(x,y,-.004),[Q,0,0],()=>k.lathe([[c*.36,0],[c*.44,.008],[c*.50,.004]],6))}}
 if(g.frame)k.on(g.frame).bead(line,raised(M.nose,0),g.fat?[[-.002-g.fat,-.02],[-g.fat,.008],[-g.fat*.6,.014],[.006,.012],[.012,-.004]]:[[-.012,-.02],[-.010,.004],[-.004,.009],[.006,.007],[.010,-.004]],{du:f?[]:range(x0,x1,.12)})
 if(g.badge)badge(k,s.brand,m(g.bx??0,g.by??(y0+y1)/2,g.bo??.022),g.badge,{metal:g.bm})
 if(g.word){const p=m(g.bx??0,g.by??(y0+y1)/2,.024);word(k,g.word,p,g.wh??.04,g.wm??'chrome',{deep:.005,gap:g.gap??.4})}
}
/** A flat bar from p to q, w broad across the look of it and t deep. */
export function bar(k,p,q,w,t){const L=hypot(...sub(q,p));if(L<1e-6)return;const mid=[0,1,2].map(i=>(p[i]+q[i])/2),vert=abs(q[1]-p[1])>hypot(q[0]-p[0],q[2]-p[2]),yaw=Math.atan2(-(q[2]-p[2]),q[0]-p[0]);vert?k.box(w,L,t,mid,.002):k.box(L,w,t,mid,.002,[0,yaw,0])}
/** Sealed-beam lamps and their kin. kind: round, box; ring: stuff of the rim. */
export function lamp(k,M,l){
 const f=k.far,z=l.o??0;for(const sg of l.one?[l.one]:[1,-1]){const x=l.x*sg,p=M.nose(x,l.y),yaw=l.yaw??0;k.at([p[0],p[1],p[2]+z],[0,yaw*sg,0],()=>{
  if(l.kind==='round'){const r=l.r;k.at([0,0,0],[Q,0,0],()=>{if(!f)k.on('black').lathe([[r*.2,-.03],[r*1.0,-.012],[r*1.06,.004]],24);if(l.ring!==null)k.on(l.ring??'chrome').lathe([[r*1.10,-.012],[r*1.13,.004],[r*1.07,.014],[r*.99,.016],[r*.95,.006]],f?14:34);k.on(l.lens??'lamp').lathe([[r*.96,.004],[r*.86,.014],[r*.68,.023],[r*.45,.029],[r*.2,.032],[0,.033]],f?14:36)});if(!f&&l.flute!==0){const PF=[[0,.033],[.2,.032],[.45,.029],[.68,.023],[.86,.014],[.96,.004]],Y=q=>{const t=q/r;for(let i=0;i<5;i++)if(t<=PF[i+1][0])return lerp(PF[i][1],PF[i+1][1],(t-PF[i][0])/(PF[i+1][0]-PF[i][0]))+.0006;return .004};for(let i=-4;i<=4;i++){const x=i*r*.2,h=Math.sqrt(Math.max(0,(r*.84)**2-x*x));if(h<r*.2)continue;k.tube([-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(t=>[x,t*h,Y(hypot(x,t*h))+.0]),.0013,3)}}if(l.cage&&!f){k.on('black');for(const a of [0,1,2,3])k.at([0,0,.036],[0,0,a*PI/4],()=>k.rod([-r*1.05,0,-.01],[r*1.05,0,-.01],.0032,5))}}
  else{const w=l.w/2,h=l.h/2,r=l.cr??.012,R=rect(-w,-h,w,h,r,f?1:4);if(l.bez&&!f)k.on(l.bezStuff??'black').panel(grow(R,l.bez),[R],(u,v)=>[u,v,-.002],{r:.004,deep:.03});if(!f&&l.ring!==null)k.on(l.ring??'chrome').bead(R,(u,v)=>[u,v,0],[[-.002,-.012],[0,.010],[.005,.012],[.010,.002],[.010,-.012]]);k.on(l.lens??'lamp').panel(R,[],(u,v)=>[u,v,.006+.010*(1-(u/w)**2)*(1-(v/h)**2)],{du:f?[]:[-w*.6,-w*.25,w*.25,w*.6],dv:f?[]:[-h*.5,0,h*.5],r:.003,deep:.02})
   if(!f)k.faint(()=>{for(let i=1;i<(l.ribs??0);i++)k.box(.0025,l.h*.9,.003,[-w+l.w*i/l.ribs,0,.0055+.010*(1-(2*i/l.ribs-1)**2)],.001)})
  }})}
}
/** A lamp under a clear cover that follows the skin: outline in (s, y), what is in it by name. */
export function cover(k,s,M,L,{ring='black',back='iron',things=[],bulge=.015,deep=.05,trim}={}){
 const f=k.far;for(const sg of [1,-1]){const l=round(L.map(([a,b,r])=>[a*sg,b,r??.012]),0,f?1:4),m=raised(M.nose,0),du=f?[]:range(-1.6,1.6,.05)
  k.on(back).panel(grow(l,.002),[],raised(M.nose,.006),{du,dv:f?[]:range(0,2,.04),r:0,deep:0});k.on(ring).bead(l,m,[[-.006,.004],[-.005,.016],[.002,.018],[.007,.010],[.009,-.003]],{du})
  for(const t of things){const p=M.nose(t.x*sg,t.y),yaw=Math.atan2(M.nose(t.x*sg+.01,t.y)[2]-M.nose(t.x*sg-.01,t.y)[2],-.02*1)+0,a=-(M.nose(t.x*sg+.01,t.y)[2]-M.nose(t.x*sg-.01,t.y)[2])/.02
   k.at([p[0],p[1],p[2]+(t.d??.004)],[0,Math.atan(a)*(t.follow??.35),0],()=>{if(t.r){k.at([0,0,0],[Q,0,0],()=>{k.on('chrome').lathe([[t.r*.9,-.002],[t.r*1.0,.004],[t.r*1.14,.008],[t.r*1.22,.0]],f?10:26);k.on(t.lens??'lamp').lathe([[t.r*1.0,.002],[t.r*.8,.007],[t.r*.45,.010],[0,.011]],f?10:26)})}else k.on(t.lens??'amber').box(t.w,t.h,.012,[0,0,0],.004)})
   if(t.strip){k.on(t.lens??'lamp').tube(spline(t.strip.map(([a,b])=>raised(M.nose,.008)(a*sg,b)),4),t.sr??.006,6)}}
  k.on('glass').panel(l,[],raised(M.nose,max(bulge,.0165)),{du,dv:f?[]:range(0,2,.06),r:0,deep:0})}
}
/** The same skin by its true height: above y0 the lip of the bonnet presses the measure together, and whatever is drawn there would fold. */
export const level=(map,y0,h=.25,w=.012)=>{const up=(x,y,...r)=>{let a=y0,b=y0+h;for(let i=0;i<22;i++){const m=(a+b)/2;map(x,m)[1]<y?a=m:b=m}return map(x,(a+b)/2,...r)};return (x,y,...r)=>{if(y<=y0)return map(x,y,...r);if(y>=y0+w)return up(x,y,...r);const p=map(x,y0,...r),q=up(x,y0+w,...r),t=(y-y0)/w;return [lerp(p[0],q[0],t),y,lerp(p[2],q[2],t)]}}
/** A pane laid over the skin: a smooth sheet through a few of its points in the box x0…x1, y0…y1, so the small creases beneath do not show in the glass. */
export function glass(map,x0,x1,y0,y1,nx=6,ny=4){
 const P=Array.from({length:nx+1},(_,i)=>Array.from({length:ny+1},(_,j)=>map(lerp(x0,x1,i/nx),lerp(y0,y1,j/ny)))),at=(i,j)=>{const a=min(nx,max(0,i)),b=min(ny,max(0,j)),p=P[a][b];if(a===i&&b===j)return p;const q=P[min(nx,max(0,2*a-i))][min(ny,max(0,2*b-j))];return p.map((v,n)=>2*v-q[n])}
 const cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
 return (x,y,...r)=>{if(x<0){const p=glassy(-x,y);return [-p[0],p[1],p[2]]}return glassy(x,y)};function glassy(x,y){const u=(x-x0)/(x1-x0)*nx,v=(y-y0)/(y1-y0)*ny,i=min(nx-1,max(0,Math.floor(u))),j=min(ny-1,max(0,Math.floor(v))),R=[-1,0,1,2].map(a=>{const c=[-1,0,1,2].map(b=>at(i+a,j+b));return [0,1,2].map(n=>cr(c[0][n],c[1][n],c[2][n],c[3][n],v-j))});return [0,1,2].map(n=>cr(R[0][n],R[1][n],R[2][n],R[3][n],u-i))}
}
/** A modern lamp: a dark bowl along the smooth pane, in it bands of light, round eyes, an amber end. Heights are true ones. */
export function led(k,s,M,L,{band=[],eyes=[],amber,o=.007,bowl='lampbowl',nx=10,ny=5,frame='black'}={}){
 const f=k.far,xs=L.map(p=>p[0]),ys=L.map(p=>p[1]),m=glass(level(M.nose,s.yt),min(...xs)-.02,max(...xs)+.02,min(...ys)-.02,max(...ys)+.02,nx,ny)
 lens(k,m,L,bowl,{o,frame,deep:.024});for(const b of band)lens(k,m,b,'lamp',{o:o+.003,deep:.006,r:.004});if(amber)lens(k,m,amber,'amber',{o:o+.003,deep:.006,r:.006})
 if(!f)for(const sg of [1,-1])for(const [x,y,r] of eyes){const p=raised(m,o)(x*sg,y),e=.01,a=m(x*sg+e,y),b=m(x*sg-e,y);k.at(p,[0,Math.atan2(-(a[2]-b[2])*(a[0]>b[0]?1:-1),abs(a[0]-b[0])),0],()=>k.at([0,0,0],[Q,0,0],()=>{k.on('chrome').lathe([[r*1.22,-.004],[r*1.20,.004],[r*1.04,.006],[r,.002]],24);k.on('lamp').lathe([[r,.001],[r*.8,.007],[r*.45,.010],[0,.011]],24)}))}
 return m
}
/** A fold pressed into a painted skin: it swells from the line `F` to the sharp line `C` (as many places in each) and drops back beyond it; both ends run out into the skin. */
export function fold(k,map,C,F,{h=.010,stuff='paint',hex,lip=.014,both=true,n=16,ends=[.14,.14]}={}){if(k.far)return;const R=raised(map,0),at=(L,t)=>{const d=[0];for(let i=1;i<L.length;i++)d.push(d[i-1]+hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));const g=t*d.at(-1);let i=1;while(i<L.length-1&&d[i]<g)i++;const q=(g-d[i-1])/(d[i]-d[i-1]);return [lerp(L[i-1][0],L[i][0],q),lerp(L[i-1][1],L[i][1],q)]}
 for(const sg of both?[1,-1]:[1])k.on(stuff,hex).loft([[0,.0007],[.3,.16],[.55,.38],[.78,.66],[.94,.92],[1,1],[1.0001,.62],[1.0002,-.12]].map(([r,o],i)=>Array.from({length:n+1},(_,j)=>{const t=j/n,c=at(C,t),f=at(F,t),e=smooth(0,ends[0],t)*smooth(1,1-ends[1],t),l=hypot(c[0]-f[0],c[1]-f[1])||1,x=i<6?0:i===6?lip*.35:lip,p=i<6?[lerp(f[0],c[0],r),lerp(f[1],c[1],r)]:[c[0]+(c[0]-f[0])/l*x,c[1]+(c[1]-f[1])/l*x];return R(p[0]*sg,p[1],i===0?.0007:i===7?-.0012:h*o*e-.0015*(1-e)**3)})),{closed:false,flip:(sg>0)===(C[0][1]<F[0][1])})}
/** Lens straight on the skin: turn lamps, side lights, tail lamps. */
export function lens(k,...a){return faint(k,()=>lens_(k,...a))}
function lens_(k,map,L,stuff,{r=.008,o=.004,rib=0,frame,both=true,deep=.012,du}={}){
 const f=k.far;for(const sg of both?[1,-1]:[1]){const l=round(L.map(([a,b,q])=>[a*sg,b,q??r]),0,f?1:3),d=f?[]:du??range(-1.9,1.9,.03);if(frame&&!f)k.on(frame).bead(l,raised(map,0),[[-.001,-.006],[0,o+.003],[.005,o+.002],[.008,-.006]],{du:d});k.on(stuff).panel(l,[],raised(map,o),{du:d,r:.0025,deep})
  if(rib&&!f){const xs=l.map(p=>p[0]),ys=l.map(p=>p[1]),a=min(...xs),b=max(...xs),c=min(...ys),e=max(...ys),n=Math.round((e-c)/rib);k.faint(()=>{for(let i=1;i<n;i++){const y=lerp(c,e,i/n),q=raised(map,o+.001);let a1=1e9,b1=-1e9;l.forEach((p,j)=>{const t=l[(j+1)%l.length];if((p[1]-y)*(t[1]-y)<=0&&p[1]!==t[1]){const x=lerp(p[0],t[0],(y-p[1])/(t[1]-p[1]));a1=min(a1,x);b1=max(b1,x)}});if(b1-a1<.03)continue;const N=max(1,Math.ceil((b1-a1)/.05)),X=Array.from({length:N+1},(_,j)=>lerp(a1+.008,b1-.008,j/N));k.loft([[.0015,-.0002],[0,.0028],[-.0015,-.0002]].map(([h,w])=>X.map(x=>q(x,y+h,w))),{closed:false,flip:true})}})}}
}
/** A bumper swept round an end. prof: [out of the skin, height] from the top round to the bottom. */
export function sweep(k,map,s1,prof,stuff,{y,cuts=[],caps=true,off=0,s0,slim=1,hex}={}){
 const f=k.far,pts=[];const base=[...(f?[-1,-.8,-.4,0,.4,.8,1]:[-1,-.96,-.9,-.84,-.78,-.7,-.6,-.45,-.3,-.15,0,.15,.3,.45,.6,.7,.78,.84,.9,.96,1])].map(t=>t*s1);for(const q of s0!==undefined?base.map(t=>lerp(s0,s1,(t/s1+1)/2)):base)pts.push(q)
 const nrm=q=>{const a=map(q+.004,y),b=map(q-.004,y),t=unit([a[0]-b[0],0,a[2]-b[2]]);return [t[2]*-1,0,t[0]*1]},sg=map(.01,y)[0]>map(-.01,y)[0]?1:-1
 const rings=pts.map(q=>{const p=map(q,y);let n=nrm(q);n=unit(n.map(v=>v*1));const c=map(0,y),flip=(n[2]*(c[2]>0?1:-1)<0&&abs(n[2])>.2)||(abs(n[2])<=.2&&n[0]*p[0]<0)?-1:1;const t=slim===1?1:lerp(1,slim,smooth(.62,.90,abs(q)/1.0));return prof.map(([o,h])=>{const O=(o>0?o*t:o)+off;return [p[0]+n[0]*flip*O,h,p[2]+n[2]*flip*O]})})
 k.on(stuff,hex).loft(rings,{closed:true,caps,flip:(map(0,y)[2]>0&&sg<0)!==pts.at(-1)<pts[0]});return rings
}
/** A beam drawn along its own line on the ground, half of it given from the middle outward: corners stay where they are drawn. prof is [out of that line, height]. */
export function wrap(k,plan,prof,stuff,{hex,caps=true}={}){
 const L=k.far?plan.filter((_,i)=>!i||i===plan.length-1||i%2):plan,g=plan[0][1]>0?1:-1,all=[...L.slice(1).reverse().map(([x,z])=>[-x,z]),...L],n=all.map((p,i)=>{const e=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l*g,(b[0]-a[0])/l*g]},a=i?e(all[i-1],p):null,b=i<all.length-1?e(p,all[i+1]):null,u=a??b,v=b??a,m=[u[0]+v[0],u[1]+v[1]],l=hypot(...m)||1,c=Math.max(.6,(u[0]*m[0]+u[1]*m[1])/l);return [m[0]/l/c,m[1]/l/c]})
 k.on(stuff,hex).loft(all.map(([x,z],i)=>(typeof prof==='function'?prof(abs(x),z):prof).map(([o,y])=>[x+n[i][0]*o,y,z+n[i][1]*o])),{closed:true,caps,flip:g<0})
}
/** A plate with the maker's letters: small, off-white, with the years on it. */
export function plate(k,...a){return faint(k,()=>plate_(k,...a))}
function plate_(k,s,p,yaw=0,tilt=0,w=.40,h=.088){k.at(p,[tilt,yaw,0],()=>{k.on('plate',0xc9c5b6).box(w,h,.006,[0,0,0],.003);if(k.far)return;k.on('ink',0x5a5c5a).panel(rect(-w/2+.005,-h/2+.004,w/2-.005,h/2-.004,.006,2),[rect(-w/2+.0075,-h/2+.0065,w/2-.0075,h/2-.0065,.005,2)],(u,v)=>[u,v,.0036],{deep:.0005,r:0});const two=w<h*2.6;for(const [t,y,q] of two?[['WLD',h*.21,h*.33],[s.id,-h*.21,h*.33]]:[['WLD '+s.id,0,Math.min(h*.60,(w-.05)/5.3)]])word(k,t,[0,y,.0028],q,'ink',{deep:.0010,t:.105,gap:.34});k.on('steel');for(const x of [-1,1])k.at([x*w*.44,h*.30,.003],[Q,0,0],()=>k.lathe([[.005,0],[.004,.002],[0,.0025]],6))})}
/** A moulding laid on the nose along any closed line: w half its breadth, h how proud it stands. */
export function bezel(k,...a){return faint(k,()=>bezel_(k,...a))}
function bezel_(k,map,L,stuff,{w=.010,h=.010,deep=.02,closed=true,r}={}){const f=k.far,l=r===null?L:round(L.map(([a,b,q])=>[a,b,q??r??.01]),0,f?1:4);k.on(stuff).bead(l,raised(map,0),[[-w,-deep],[-w,h*.55],[-w*.45,h],[w*.45,h],[w,h*.55],[w,-deep*.3]],{du:f?[]:range(-1.6,1.6,.10)})}
/** The end as it stands at one height, upright: what sits on a bumper lies on this, not on the leaning skin behind it. */
export const wall=(map,y0,o=0)=>raised((q,y)=>{const p=map(q,y0);return [p[0],y,p[2]]},o)
/** The bright guard under a bumper: a sheet that tapers to its ends, slots pressed in it. y: the height it is hung at; half widths a below, b above. */
export function guard(k,...a){return faint(k,()=>guard_(k,...a))}
function guard_(k,map,y,a,b,y0,y1,{o=.034,n=4,w=.070,stuff='silver'}={}){const p=wall(map,y),h=y1-y0;sheet(k,p,[[-a,y0,.012],[a,y0,.012],[b,y1,.03],[-b,y1,.03]],stuff,{o,deep:.05,edge:.010});if(!k.far)for(let i=0;i<n;i++){const x=n>1?lerp(-b*.75,b*.75,i/(n-1)):0;sheet(k,p,[[x-w,y0+h*.10,.006],[x+w,y0+h*.10,.006],[x+w*.74,y0+h*.44,.006],[x-w*.74,y0+h*.44,.006]],'black',{o:o+.001,deep:.001,r:.004})}}
/** A sheet of anything cut to a line on the nose or tail, o out of it; `edge`: how round its rim is. */
/** The same on both sides: the line given for the car's left. */
export const twin=(k,map,L,stuff,o)=>{for(const q of [1,-1])sheet(k,map,L.map(([a,b,r])=>[a*q,b,r]),stuff,o)}
export function sheet(k,...a){return faint(k,()=>sheet_(k,...a))}
function sheet_(k,map,L,stuff,{o=.003,r,hex,deep=.01,holes=[],edge=.003,step=.08,dv=[]}={}){const f=k.far;k.on(stuff,hex).panel(round(L.map(([a,b,q])=>[a,b,holes.length?Math.max(q??r??.01,edge+.002):q??r??.01]),0,f?1:4),f?[]:holes.map(h=>round(h.map(([a,b,q])=>[a,b,q??.006]),0,3)),raised(map,o),{du:f?[]:range(-1.6,1.6,step),dv:f?[]:dv,r:edge,deep})}

/** Rows of slots cut in the bonnet before the screen: on both sides, from x0 out to x1. */
export function hoodslots(k,s,z,x0,x1,n=9,{len=.05,w=.008,one}={}){if(k.far)return;k.bone('hood',()=>{for(const q of one?[one]:[1,-1])for(let i=0;i<n;i++){const x=q*lerp(x0,x1,i/(n-1)),p=s.hood(x,z),r=s.hood(x,z+len);k.on('ink',0x100e0c).panel(rect(-w/2,0,w/2,1,w*.3,2),[],(a,b)=>[lerp(p[0],r[0],b)+a,lerp(p[1],r[1],b)+.0014,lerp(p[2],r[2],b)],{flip:true,r:0,deep:0})}})}
