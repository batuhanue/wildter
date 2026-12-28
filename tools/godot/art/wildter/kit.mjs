// The tools the truck is built with: panels cut from a surface with rolled edges, rounded boxes, turned, swept and bent
// pieces. Metres; +Z ahead, +X the driver's side, Y up; the middle of the four springs is the origin (truck.gd).
// Every point carries its colour, how rough and how metallic it is, what it is made of and which moving part it belongs to.
import {paintCurvature} from './curvature.mjs'
import {ShapeUtils,Vector2,Matrix4,Vector3,Euler,Quaternion} from 'three'

export const BONES=['body','doorL','doorR','hood','gate','hatch','steering','gear','transfer','gas','brake','clutch','speed','fuel','heat','compass','wiperL','wiperR','hub0','hub1','hub2','hub3','spare','axleF','axleR','knuckle0','knuckle1','cargo','fan','cap','crank','revs','tie','linkF','linkR','strut','prop','link0','link1','link2','link3','knuckle2','knuckle3','tent','poptop','awning','poles']
const TWIN={doorL:'doorR',hub1:'hub0',hub3:'hub2',knuckle1:'knuckle0',link1:'link0',link3:'link2',knuckle3:'knuckle2'}
/** These hang between the body and another part: how far they go along with it is written in the first of their two measures. */
export const LINK={linkF:'axleF',linkR:'axleR',strut:'hatch',prop:'hood',link0:'hub0',link1:'hub1',link2:'hub2',link3:'hub3'}
export const KIND={plain:0,paint:1,leather:2,rubber:3,red:4,amber:5,head:6,dial:7,dome:8,canvas:9,wood:10,clear:11,needle:12,glass:13}
// name: colour, rough, metal, kind, clean (inside: no mud reaches it)
export const MATS={
 paint:[0x6f8a78,.2,0,'paint'],cream:[0xe9dfc6,.24,0,'paint'],inpaint:[0x5f7867,.34,0,'paint',1],incream:[0xd9cdb2,.5,0,'plain',1],liner:[0xcabda2,.9,0,'canvas',1],
 smoke:[0x4e5358,.12,.1],lampbowl:[0x1b1e22,.22,.1],trim:[0x36383a,.62,0],grille:[0x26282a,.5,0],seal:[0x17181a,.7,0],rubber:[0x1e1f21,.85,0,'rubber'],tyre:[0x26272a,.9,0,'rubber'],mat:[0x1f2022,.82,0,'plain',1],
 steel:[0x8c8f90,.42,.75],bumper:[0x7f8486,.45,.6],chrome:[0xd4d7d8,.1,1],inchrome:[0xd4d7d8,.14,1,'plain',1],iron:[0x35383a,.55,.45],frame:[0x2e3133,.6,.25],cast:[0x6f7372,.55,.55],alloy:[0xa9adac,.36,.85],block:[0x54585a,.55,.5],rust:[0x8d6a50,.6,.6],copper:[0xb08048,.4,.8],
 rim:[0xe6dbbf,.3,0,'paint'],black:[0x141517,.45,0],inblack:[0x1c1d1f,.6,0,'plain',1],pad:[0x232426,.7,0,'leather',1],leather:[0x8c5230,.42,0,'leather',1],leather2:[0x744223,.46,0,'leather',1],seam:[0xc08a56,.7,0,'plain',1],strap:[0x7d3f22,.5,0,'leather'],
 red:[0xb3120e,.14,0,'red'],amber:[0xe07a12,.16,0,'amber'],clear:[0xe4e6e2,.12,0,'clear'],lamp:[0xe9ece8,.08,.0,'head'],dial:[0x15171a,.5,0,'dial',1],mark:[0xf1ead2,.6,0,'dial',1],needle:[0xf0642a,.5,0,'needle',1],dome:[0xfff0cf,.4,0,'dome',1],
 canvas:[0x9c8d66,.95,0,'canvas'],olive:[0x7a7450,.95,0,'canvas'],wood:[0xa9743f,.75,0,'wood'],wood2:[0x8a5a30,.78,0,'wood'],walnut:[0x5a3420,.28,0,'wood',1],rope:[0xc2a878,.95,0,'canvas',1],incanvas:[0x7a6a4c,.95,0,'canvas',1],inwood:[0xa9743f,.75,0,'wood',1],belt:[0x26272a,.7,0,'canvas',1],glass:[0x0e1a1c,.05,0,'glass'],plate:[0xe9e6dc,.4,0],ink:[0x23262a,.6,0],orange:[0xd8641c,.5,0],mirror:[0x9fb0b8,.03,1],inmirror:[0x9fb0b8,.03,1,'plain',1]}

export const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
/** A soft curve through [x, y] points, without overshoot. */
export function curve(p){
 const n=p.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]))
 for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]))
 return x=>{if(x<=p[0][0])return p[0][1]+m[0]*(x-p[0][0]);if(x>=p[n-1][0])return p[n-1][1]+m[n-1]*(x-p[n-1][0]);let i=0;while(x>p[i+1][0])i++;const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h,a=t*t,b=a*t
  return (2*b-3*a+1)*p[i][1]+(b-2*a+t)*h*m[i]+(-2*b+3*a)*p[i+1][1]+(b-a)*h*m[i+1]}
}
/** Corners rounded: [x, y, radius?] each. */
export function round(p,r=0,seg=4){
 const o=[],n=p.length
 for(let i=0;i<n;i++){
  const c=p[i],a=p[(i+n-1)%n],b=p[(i+1)%n],R=c[2]??r;if(R<=0){o.push([c[0],c[1]]);continue}
  const u=[a[0]-c[0],a[1]-c[1]],v=[b[0]-c[0],b[1]-c[1]],lu=Math.hypot(...u),lv=Math.hypot(...v);u[0]/=lu;u[1]/=lu;v[0]/=lv;v[1]/=lv
  const h=Math.acos(clamp(u[0]*v[0]+u[1]*v[1],-1,1))/2;if(h>1.56){o.push([c[0],c[1]]);continue}
  const t=Math.min(R/Math.tan(h),lu*.49,lv*.49),q=t*Math.tan(h),m=[u[0]+v[0],u[1]+v[1]],lm=Math.hypot(...m),D=q/Math.sin(h),O=[c[0]+m[0]/lm*D,c[1]+m[1]/lm*D]
  const s=Math.atan2(c[1]+u[1]*t-O[1],c[0]+u[0]*t-O[0]);let e=Math.atan2(c[1]+v[1]*t-O[1],c[0]+v[0]*t-O[0])-s;while(e>Math.PI)e-=2*Math.PI;while(e<-Math.PI)e+=2*Math.PI
  for(let k=0;k<=seg;k++){const w=s+e*k/seg;o.push([O[0]+Math.cos(w)*q,O[1]+Math.sin(w)*q])}
 }
 return o
}
export const rect=(x0,y0,x1,y1,r=0,seg=3)=>round([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],r,seg)
export const disc=(x,y,r,n=20)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*2*Math.PI)*r,y+Math.sin(i/n*2*Math.PI)*r])
const area=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2}
const ccw=p=>area(p)<0?[...p].reverse():p
/** Every point moved out of the loop by d (in, when below nought). */
export function grow(p,d,open=false){
 const n=p.length,s=open||area(p)>0?1:-1
 return p.map((c,i)=>{
  const a=p[open?Math.max(0,i-1):(i+n-1)%n],b=p[open?Math.min(n-1,i+1):(i+1)%n],e=(q,w)=>{const x=w[0]-q[0],y=w[1]-q[1],l=Math.hypot(x,y);return l<1e-9?null:[y/l*s,-x/l*s]}
  const u=e(a,c)??e(c,b)??[0,0],v=e(c,b)??u,x=u[0]+v[0],y=u[1]+v[1],l=x*x+y*y,k=l<.2?1:2/l*1;return [c[0]+x*k*d,c[1]+y*k*d]
 })
}
/** A bent line made round at its corners; 3D. */
export function bend(p,r,seg=4){
 const V=p.map(q=>new Vector3(...q)),o=[p[0]]
 for(let i=1;i<V.length-1;i++){
  const c=V[i],u=V[i-1].clone().sub(c),v=V[i+1].clone().sub(c),a=Math.min(p[i][3]??r,u.length()*.48,v.length()*.48),A=c.clone().add(u.setLength(a)),B=c.clone().add(v.setLength(a))
  for(let k=0;k<=seg;k++){const t=k/seg;o.push([0,1,2].map(q=>{const [x,y,z]=[A,c,B].map(w=>w.getComponent(q));return (1-t)*(1-t)*x+2*t*(1-t)*y+t*t*z}))}
 }
 o.push(p.at(-1));return o
}
/** A soft line through 3D points. */
export function spline(p,seg=6){const o=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)];for(let k=0;k<seg;k++){const t=k/seg;o.push(b.map((_,q)=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t)))}}o.push(p.at(-1));return o}

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]},add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export {sub,cross,dot,unit,add}

/** Draws f into the kit as things too fine to darken what stands behind them, and hands back what f gives. */
export const faint=(k,f)=>{let r;k.faint(()=>{r=f()});return r}
export class Kit{
 constructor(far=false){this.far=far;this.t=[];this.X=new Matrix4();this.N=new Matrix4();this.b=0;this.g=0;this.on('paint');this.seed=7;this.fit=0}
 rnd(){this.seed=(this.seed*16807)%2147483647;return this.seed/2147483647}
 on(name,hex){const m=MATS[name];if(!m)throw Error('no stuff called '+name);this.m={hex:hex??m[0],rough:m[1],metal:m[2],kind:KIND[m[3]??'plain']+(m[4]?16:0),name};return this}
 bone(name,f){const was=this.b;this.b=BONES.indexOf(name);if(this.b<0)throw Error(name);f();this.b=was;return this}
 at(p,r,f){const was=this.X;this.X=was.clone().multiply(new Matrix4().compose(new Vector3(...p),new Quaternion().setFromEuler(new Euler(...(r??[0,0,0]),'YXZ')),new Vector3(1,1,1)));f();this.X=was;return this}
 /** Along a direction: Y of the piece points from a to b. */
 along(a,b,f){const d=new Vector3(...sub(b,a)),was=this.X;this.X=was.clone().multiply(new Matrix4().compose(new Vector3(...a),new Quaternion().setFromUnitVectors(new Vector3(0,1,0),d.clone().normalize()),new Vector3(1,1,1)));f(d.length());this.X=was;return this}
 /** What f makes on the driver's side, and its mirror image on the other. */
 both(f){const n=this.t.length;f();for(const q of this.t.slice(n)){const w=TWIN[BONES[q.b]],M=v=>[-v[0],v[1],v[2]];this.t.push({...q,g:q.g+.5,w:q.w&&[q.w[0],q.w[2],q.w[1]],p:[M(q.p[0]),M(q.p[2]),M(q.p[1])],n:q.n&&[M(q.n[0]),M(q.n[2]),M(q.n[1])],b:w?BONES.indexOf(w):q.b})}return this}
 /** Only the mirror image, for what reads the other way round there. */
 other(f){const n=this.t.length;this.both(f);this.t.splice(n,(this.t.length-n)/2);return this}
 tri(a,b,c,n,shade=1){
  const f=v=>{const w=new Vector3(...v).applyMatrix4(this.X);return [w.x,w.y,w.z]},p=[f(a),f(b),f(c)],x=cross(sub(p[1],p[0]),sub(p[2],p[0]));if(Math.hypot(...x)<1e-10)return
  const q={p,n:n?n.map(v=>{const w=new Vector3(...v).transformDirection(this.X);return [w.x,w.y,w.z]}):null,m:this.m,b:this.b,g:this.g,s:shade}
  // Where a rolled edge lost its way (no direction, or away from its own face) the face itself says where it looks.
  if(q.n){const f=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));if(q.n.every(v=>dot(v,f)<0))q.n=[f,f,f];else q.n=q.n.map(v=>dot(v,v)<.25?f:v)}
  this.t.push(q)
 }
 /** A sheet of points, soft where it bends little: fn(i/nu, j/nv) => [x, y, z]. */
 grid(nu,nv,fn,{flip=false}={}){this.g++;const P=Array.from({length:nu+1},(_,i)=>Array.from({length:nv+1},(_,j)=>fn(i/nu,j/nv)));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=[P[i][j],P[i+1][j],P[i+1][j+1],P[i][j+1]];flip?this.quad(...q.reverse()):this.quad(...q)}return this}
 /** From here on what is made hangs between two parts: at a it stays with the body, at b it goes with the part. */
 /** Too fine to keep the sky from what is behind it. */
 faint(f){const n=this.t.length;f();for(const q of this.t.slice(n))q.fine=1;return this}
 link(name,a,b,f){const n=this.t.length,d=sub(b,a),l=dot(d,d);this.bone(name,f);for(const q of this.t.slice(n))q.w=q.p.map(p=>clamp(dot(sub(p,a),d)/l,0,1));return this}
 quad(a,b,c,d,n,shade){this.tri(a,b,c,n&&[n[0],n[1],n[2]],shade);this.tri(a,c,d,n&&[n[0],n[2],n[3]],shade)}
 /** A box with broken edges that catch the light. */
 box(w,h,d,p=[0,0,0],r=.004,rot){
  this.g++;const S=[w/2,h/2,d/2],R=r<.0016?0:Math.min(r,w*.49,h*.49,d*.49),go=()=>{
   const v=(s,ax)=>[0,1,2].map(i=>s[i]*(i===ax?S[i]:S[i]-R)),n=(s,ax)=>[0,1,2].map(i=>i===ax?s[i]:0)
   const face=(l,o)=>{const [a,b,c]=l,x=cross(sub(b[0],a[0]),sub(c[0],a[0]));if(dot(x,o)<0)l=[...l].reverse();if(l.length===4)this.quad(...l.map(q=>q[0]),l.map(q=>q[1]));else this.tri(...l.map(q=>q[0]),l.map(q=>q[1]))}
   for(let ax=0;ax<3;ax++){const u=(ax+1)%3,w_=(ax+2)%3;for(const s of [-1,1]){
    const c=(a,b)=>{const q=[0,0,0];q[ax]=s;q[u]=a;q[w_]=b;return q},o=[0,0,0];o[ax]=s;face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[v(c(a,b),ax),n(c(a,b),ax)]),o)
    if(R>1e-5)for(const e of [-1,1]){const k=t=>{const q=[0,0,0];q[ax]=s;q[u]=e;q[w_]=t;return q},o2=[0,0,0];o2[ax]=s;o2[u]=e;face([[k(-1),ax],[k(1),ax],[k(1),u],[k(-1),u]].map(([q,a])=>[v(q,a),n(q,a)]),o2)}
   }}
   if(R>1e-5&&!this.far)for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){const q=[a,b,c];face([0,1,2].map(i=>[v(q,i),n(q,i)]),q)}
  };this.at(p,rot,go);return this
 }
 /** Turned about Y: [radius, height] going up on the outside. */
 lathe(line,n=20,p=[0,0,0],rot,{arc=1,start=0}={}){
  this.g++;const N=this.far?Math.max(6,Math.round(n/2.4)):n,at=(k,i)=>{const a=start+i/N*2*Math.PI*arc,r=line[k][0];return [Math.sin(a)*r,line[k][1],Math.cos(a)*r]}
  this.at(p,rot,()=>{for(let k=0;k+1<line.length;k++)for(let i=0;i<N;i++){const j=arc===1?(i+1)%N:i+1;this.quad(at(k,i),at(k,j),at(k+1,j),at(k+1,i))}});return this
 }
 /** A round bar between two points. */
 rod(a,b,r,n=10,r2=r,cap=true){const N=n;return this.along(a,b,l=>{const c=Math.min(r,r2)*.18;this.lathe(cap?[[0,0],[r-c,0],[r,c],[r2,l-c],[r2-c,l],[0,l]]:[[r,0],[r2,l]],N)})}
 /** A pipe along points. */
 tube(p,r,n=8,{cap=true,closed=false}={}){
  this.g++;const N=this.far?Math.max(4,n>>1):n,V=p.map(q=>new Vector3(...q)),L=V.length,R=typeof r==='function'?r:()=>r,rings=[];let up=null
  for(let i=0;i<L;i++){
   const d=(closed?V[(i+1)%L].clone().sub(V[(i+L-1)%L]):V[Math.min(i+1,L-1)].clone().sub(V[Math.max(0,i-1)])).normalize();if(!up)up=Math.abs(d.y)>.9?new Vector3(1,0,0):new Vector3(0,1,0)
   const a=new Vector3().crossVectors(up,d).normalize();up=new Vector3().crossVectors(d,a);const q=R(i/(L-1));rings.push(Array.from({length:N},(_,k)=>{const t=k/N*2*Math.PI,m=a.clone().multiplyScalar(Math.cos(t)).addScaledVector(up,Math.sin(t));return [V[i].clone().addScaledVector(m,q).toArray(),m.toArray()]}))
  }
  for(let i=0;i<(closed?L:L-1);i++)for(let k=0;k<N;k++){const j=(k+1)%N,A=rings[i],B=rings[(i+1)%L],q=[A[k],A[j],B[j],B[k]];this.quad(...q.map(v=>v[0]),q.map(v=>v[1]))}
  if(cap&&!closed)for(const [q,s] of [[rings[0],-1],[rings.at(-1),1]]){const e=unit(cross(sub(q[1][0],q[0][0]),sub(q[2][0],q[0][0])));for(let k=1;k<N-1;k++)s>0?this.tri(q[0][0],q[k][0],q[k+1][0],[e,e,e]):this.tri(q[0][0],q[k+1][0],q[k][0],[0,1,2].map(()=>e.map(v=>-v)))}
  return this
 }
 /** Skins a row of cross sections of equal length. */
 loft(rings,{closed=true,caps=false,flip=false}={}){
  this.g++;const n=rings[0].length
  for(let i=0;i+1<rings.length;i++)for(let k=0;k<(closed?n:n-1);k++){const j=(k+1)%n,q=[rings[i][k],rings[i][j],rings[i+1][j],rings[i+1][k]];flip?this.quad(q[3],q[2],q[1],q[0]):this.quad(...q)}
  if(caps)for(const [r,s] of [[rings[0],!flip],[rings.at(-1),flip]])for(let k=1;k<n-1;k++)s?this.tri(r[0],r[k+1],r[k]):this.tri(r[0],r[k],r[k+1])
  return this
 }
 /** A panel cut out of a surface: outline and holes in its own two measures, laid on it by `map`. Its edges roll in by r
  * and stand `deep` thick. du, dv: where it is cut so that it can follow the curve. `raw(p)`: an edge that just ends there. */
 panel(line,holes,map,{du=[],dv=[],r=.004,deep=.02,flip=false,back=false,raw=null,seg=2,fit=this.far?0:this.fit,least=.012}={}){
  this.g++;const h=1e-4,S=flip?-1:1
  // Where the map stands still (past the end of a rolled lip) the next place that moves tells the way.
  const nor=(u,v)=>{for(const e of [h,.004,.015]){const c=cross(sub(map(u+e,v),map(u-e,v)),sub(map(u,v+e),map(u,v-e))),l=Math.hypot(...c);if(l>e*e*1e-3)return c.map(q=>q*S/l)}return [0,S,0]}
  const cutLoop=l=>{const o=[];l.forEach((a,i)=>{const b=l[(i+1)%l.length],t=[];for(const [k,c] of [...du.map(c=>[0,c]),...dv.map(c=>[1,c])])if((a[k]-c)*(b[k]-c)<-1e-12)t.push((c-a[k])/(b[k]-a[k]));o.push(a);for(const s of t.sort((x,y)=>x-y))if(s>1e-4&&s<1-1e-4)o.push([lerp(a[0],b[0],s),lerp(a[1],b[1],s)])});return o}
  const memo=new Map(),P=(u,v)=>{const k=Math.round(u*1e6)+','+Math.round(v*1e6);let q=memo.get(k);if(!q)memo.set(k,q=[map(u,v),nor(u,v)]);return q}
  // Between two points light is drawn as a straight run. Where the surface does otherwise by more than `fit`, the edge is cut in two;
  // both triangles beside it ask the same question, so no gap opens.
  const asked=new Map(),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],bent=(a,b)=>{
   const A=P(...a),B=P(...b);if(Math.hypot(...sub(A[0],B[0]))<least*2)return false;const i=a.map(v=>Math.round(v*1e6)).join(),j=b.map(v=>Math.round(v*1e6)).join(),k=i<j?i+'|'+j:j+'|'+i;let y=asked.get(k)
   if(y===undefined){y=false;for(const t of [.5,.25,.75]){const n=nor(lerp(a[0],b[0],t),lerp(a[1],b[1],t)),m=unit([0,1,2].map(q=>lerp(A[1][q],B[1][q],t)));if(dot(n,m)<Math.cos(fit)){y=true;break}}asked.set(k,y)}return y}
  const finer=l=>!fit?l:l.flatMap((a,i)=>{const go=(p,q,d)=>{if(d>5||!bent(p,q))return [];const m=mid(p,q);return [...go(p,m,d+1),m,...go(m,q,d+1)]};return [a,...go(a,l[(i+1)%l.length],0)]})
  const split=(q,d,out)=>{const e=fit&&d<6?[0,1,2].map(i=>bent(q[i],q[(i+1)%3])):[],n=e.filter(Boolean).length;if(!n){out.push(q);return}
   if(n===3){const [a,b,c]=[0,1,2].map(i=>mid(q[i],q[(i+1)%3]));for(const t of [[q[0],a,c],[a,q[1],b],[c,b,q[2]],[a,b,c]])split(t,d+1,out)}
   else if(n===1){const i=e.indexOf(true),a=q[i],b=q[(i+1)%3],c=q[(i+2)%3],m=mid(a,b);split([a,m,c],d+1,out);split([m,b,c],d+1,out)}
   else{const i=e.indexOf(false),a=q[i],b=q[(i+1)%3],c=q[(i+2)%3],m=mid(b,c),w=mid(c,a);split([w,m,c],d+1,out);const D=(x,y)=>Math.hypot(...sub(P(...x)[0],P(...y)[0]));if(D(a,m)<D(b,w)){split([a,b,m],d+1,out);split([a,m,w],d+1,out)}else{split([a,b,w],d+1,out);split([b,m,w],d+1,out)}}}
  const O=ccw(line),H=holes.map(ccw),loops=[[O,1],...H.map(q=>[q,-1])],R=r>0?r:0
  const kept=(l,q)=>l.map((c,i)=>raw&&raw(c)?c:q[i]),inner=loops.map(([l,s])=>finer(cutLoop(R?kept(l,grow(l,-R*s)):l)))
  const V=inner.map(l=>l.map(q=>new Vector2(...q))),flat=V.flat(),tris=ShapeUtils.triangulateShape(V[0],V.slice(1))
  for(const t of tris){
   let polys=[t.map(i=>[flat[i].x,flat[i].y])]
   for(const [k,list] of [[0,du],[1,dv]])for(const c of list){const next=[];for(const p of polys){const A=[],B=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],x=a[k]-c,y=b[k]-c;if(x<=1e-9)A.push(a);if(x>=-1e-9)B.push(a);if(x*y<0&&Math.abs(x)>1e-9&&Math.abs(y)>1e-9){const s=x/(x-y),q=[lerp(a[0],b[0],s),lerp(a[1],b[1],s)];A.push(q);B.push(q)}});if(A.length>2)next.push(A);if(B.length>2)next.push(B)}polys=next.filter(p=>Math.abs(area(p))>1e-10)}
   for(const p of polys)for(let i=1;i<p.length-1;i++){const L=[];split([p[0],p[i],p[i+1]],0,L);for(const q of L){if(area(q)*S<0)q.reverse();const w=q.map(c=>P(c[0],c[1]));this.tri(...w.map(c=>c[0]),w.map(c=>c[1]));if(back)this.tri(...[w[0],w[2],w[1]].map(c=>add(c[0],c[1],-deep)),[w[0],w[2],w[1]].map(c=>c[1].map(z=>-z)))}}
  }
  // The rolled edge: from the face over a quarter turn to the wall behind it.
  const steps=this.far?1:seg
  loops.forEach(([,s],q)=>{
   const l=inner[q],n=l.length,out=grow(l,s*1),rings=[]
   const dir=l.map((c,i)=>{const [p,m]=P(c[0],c[1]),o=[c[0]+(out[i][0]-c[0])*1e-3,c[1]+(out[i][1]-c[1])*1e-3],d=[o[0]-c[0],o[1]-c[1]];let w=sub(map(...o),p);for(const t of [1,8,24])if(Math.hypot(...w)<2e-4*Math.hypot(...d)*1e0+1e-7)w=sub(p,map(c[0]-d[0]*t,c[1]-d[1]*t)).map(v=>v/t);let e=add(w,m,-dot(w,m));const len=Math.hypot(...e)*1e3||1;return [p,m,unit(e),Math.min(1.6,len)]})
   if(R)for(let k=0;k<=steps;k++){const a=k/steps*Math.PI/2;rings.push(dir.map(([p,m,e,z])=>[add(add(p,e,Math.sin(a)*R*z),m,(Math.cos(a)-1)*R),unit(add(m.map(v=>v*Math.cos(a)),e,Math.sin(a)))]))}
   else rings.push(dir.map(([p,,e])=>[p,e]));if(deep>R)rings.push(dir.map(([p,m,e,z])=>[add(add(p,e,R*z),m,-deep),e]))
   for(let k=0;k+1<rings.length;k++)for(let i=0;i<n;i++){const j=(i+1)%n;if(raw&&raw(l[i])&&raw(l[j]))continue;let w=[rings[k][i],rings[k+1][i],rings[k+1][j],rings[k][j]];if(s*S<0)w.reverse();this.quad(...w.map(c=>c[0]),w.map(c=>c[1]))}
  });return this
 }
 /** A flat plate in the X-Y plane of the piece, its face at z = 0 looking along +Z. */
 plate(line,holes=[],{deep=.01,r=.002,back=false,at=[0,0,0],rot,seg=1}={}){return this.at(at,rot,()=>this.panel(line,holes,(u,v)=>[u,v,0],{deep,r,back,seg}))}
 /** A profile run round a loop that lies on a surface: [out of the loop, off the surface] each. */
 bead(line,map,prof,{closed=true,flip=false,du=[],dv=[]}={}){
  const h=1e-4,S=flip?-1:1,nor=(u,v)=>unit(cross(sub(map(u+h,v),map(u-h,v)),sub(map(u,v+h),map(u,v-h)))).map(q=>q*S)
  let l=closed?ccw(line):line;if(du.length||dv.length){const o=[];l.forEach((a,i)=>{o.push(a);if(!closed&&i===l.length-1)return;const b=l[(i+1)%l.length],t=[];for(const [k,c] of [...du.map(c=>[0,c]),...dv.map(c=>[1,c])])if((a[k]-c)*(b[k]-c)<-1e-12)t.push((c-a[k])/(b[k]-a[k]));for(const s of t.sort((x,y)=>x-y))if(s>1e-3&&s<1-1e-3)o.push([lerp(a[0],b[0],s),lerp(a[1],b[1],s)])});l=o}
  const rings=prof.map(([d,z])=>grow(l,d,!closed).map(([u,v],i)=>add(map(u,v),nor(...l[i]),z)));return this.loft(rings,{closed,flip:!flip})
 }
}

const srgb=v=>v<=.0031308?v*12.92:1.055*Math.max(v,0)**(1/2.4)-.055,lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
/** Normals where none were given: soft over bends, sharp over edges. */
function normals(t,crease=.76){
 const key=(p,g)=>g+':'+p.map(v=>Math.round(v*2e4)).join(),at=new Map()
 for(const q of t){if(q.n)continue;const x=cross(sub(q.p[1],q.p[0]),sub(q.p[2],q.p[0]));q.f=unit(x);q.z=Math.hypot(...x);for(const p of q.p){const k=key(p,q.g);let l=at.get(k);if(!l)at.set(k,l=[]);l.push(q)}}
 for(const q of t)if(!q.n)q.n=q.p.map(p=>{let s=[0,0,0];for(const o of at.get(key(p,q.g)))if(dot(o.f,q.f)>crease)s=add(s,o.f,o.z);return unit(s)})
}
/** How much of the sky each point sees, by rays through a grid of boxes; wheels and the like only shade themselves. */
function shade(t,all,rays=40,reach=.9){
 const boxes=[],build=l=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const q of l)for(const p of q.p)for(let i=0;i<3;i++){if(p[i]<lo[i])lo[i]=p[i];if(p[i]>hi[i])hi[i]=p[i]}
  const n={lo,hi};if(l.length<=6){n.l=l.map(q=>{const a=q.p[0],e=sub(q.p[1],a),f=sub(q.p[2],a);return [...a,...e,...f]});return n}
  const s=sub(hi,lo),ax=s[0]>s[1]&&s[0]>s[2]?0:s[1]>s[2]?1:2;l.sort((a,b)=>a.p[0][ax]+a.p[1][ax]+a.p[2][ax]-b.p[0][ax]-b.p[1][ax]-b.p[2][ax]);const m=l.length>>1;n.a=build(l.slice(0,m));n.b=build(l.slice(m));return n}
 const root=all.length?build([...all]):null,stack=new Array(128)
 const cast=(ox,oy,oz,dx,dy,dz)=>{
  let best=reach,n=0;stack[n++]=root;const ix=1/dx,iy=1/dy,iz=1/dz
  while(n){const b=stack[--n],{lo,hi}=b;let a=(lo[0]-ox)*ix,c=(hi[0]-ox)*ix,t0=Math.min(a,c),t1=Math.max(a,c);a=(lo[1]-oy)*iy;c=(hi[1]-oy)*iy;t0=Math.max(t0,Math.min(a,c));t1=Math.min(t1,Math.max(a,c));a=(lo[2]-oz)*iz;c=(hi[2]-oz)*iz;t0=Math.max(t0,Math.min(a,c));t1=Math.min(t1,Math.max(a,c));if(t1<Math.max(t0,0)||t0>best)continue
   if(!b.l){stack[n++]=b.a;stack[n++]=b.b;continue}
   for(const q of b.l){const px=dy*q[8]-dz*q[7],py=dz*q[6]-dx*q[8],pz=dx*q[7]-dy*q[6],det=q[3]*px+q[4]*py+q[5]*pz;if(Math.abs(det)<1e-12)continue;const k=1/det,tx=ox-q[0],ty=oy-q[1],tz=oz-q[2],u=(tx*px+ty*py+tz*pz)*k;if(u<0||u>1)continue;const vx=ty*q[5]-tz*q[4],vy=tz*q[3]-tx*q[5],vz=tx*q[4]-ty*q[3],v=(dx*vx+dy*vy+dz*vz)*k;if(v<0||u+v>1)continue;const d=(q[6]*vx+q[7]*vy+q[8]*vz)*k;if(d>.0006&&d<best)best=d}
  }
  return best
 }
 const dirs=Array.from({length:rays},(_,i)=>{const u=(i+.5)/rays,a=i*2.399963,r=Math.sqrt(u);return [Math.cos(a)*r,Math.sin(a)*r,Math.sqrt(1-u)]}),memo=new Map()
 const name=(p,n)=>p.map(v=>Math.round(v*3e3)).join()+n.map(v=>Math.round(v*5)).join()
 const look=(p,n)=>{
  const a=unit(Math.abs(n[1])>.9?cross([1,0,0],n):cross([0,1,0],n)),b=cross(n,a),o=add(p,n,.002);let s=0
  if(root)for(const d of dirs){const x=a[0]*d[0]+b[0]*d[1]+n[0]*d[2],y=a[1]*d[0]+b[1]*d[1]+n[1]*d[2],z=a[2]*d[0]+b[2]*d[1]+n[2]*d[2],w=cast(o[0],o[1],o[2],x||1e-9,y||1e-9,z||1e-9)/reach;s+=Math.min(1,w**.6)}else s=rays
  return clamp(s/rays,0,1)
 }
 for(const q of t)q.a=q.p.map((p,i)=>{const k=name(p,q.n[i]);let s=memo.get(k);if(s===undefined)memo.set(k,s=look(p,q.n[i]));return s})
 // A point beside some small part must not smear its shade over the whole of a big triangle: there it takes what the triangles round it see nearly half way in, each as much as it is big.
 const sum=new Map()
 for(const q of t){
  const c=[0,1,2].map(i=>(q.p[0][i]+q.p[1][i]+q.p[2][i])/3),z=Math.hypot(...cross(sub(q.p[1],q.p[0]),sub(q.p[2],q.p[0])))
  q.p.forEach((p,i)=>{if(q.a[i]>.86)return;const r=sub(c,p),l=Math.hypot(...r);let s=q.a[i];if(l>.016){const m=unit([0,1,2].map(a=>q.n[i][a]*.667+(q.n[0][a]+q.n[1][a]+q.n[2][a])*.111));s=look(add(p,r,.45),m)}const k=name(p,q.n[i]),o=sum.get(k);if(o){o[0]+=s*z;o[1]+=z}else sum.set(k,[s*z,z])})
 }
 for(const q of t)q.a=q.p.map((p,i)=>{const o=sum.get(name(p,q.n[i]));return o&&o[1]>0?Math.max(q.a[i],o[0]/o[1]):q.a[i]})
}
/** Everything as one mesh: points shared where all they carry is the same. */
export function finish(kit,{solid,rays=40,kept}={}){
 normals(kit.t);if(kept)kit.t.forEach((q,i)=>{q.a=[0,1,2].map(j=>kept[i*3+j]/255)});else{const own=q=>/^hub|^spare|^steering|^fan|^link|^axle|^knuckle/.test(BONES[q.b]),open=q=>q.m.name!=='glass'&&!q.fine
 for(const part of new Set(kit.t.filter(own).map(q=>q.b))){const l=kit.t.filter(q=>q.b===part);shade(l,l,rays,.35)}
 const rest=kit.t.filter(q=>!own(q));shade(rest,(solid??kit.t).filter(q=>open(q)&&!/^hub|^link|^axle|^knuckle|^cargo/.test(BONES[q.b])),rays)}
 // Only outside paint uses UV.y for signed curvature. UV.x still drives articulated links.
 const curves=kit.far?new Map():paintCurvature(kit.t)
 const pos=[],nor=[],uv=[],col=[],dat=[],idx=[],seen=new Map()
 for(const q of kit.t){
  const f=cross(sub(q.p[1],q.p[0]),sub(q.p[2],q.p[0])).map(Math.abs),ax=f[0]>f[1]&&f[0]>f[2]?0:f[1]>f[2]?1:2,c=[q.m.hex>>16&255,q.m.hex>>8&255,q.m.hex&255].map(v=>Math.round(clamp(srgb(lin(v/255)*q.s),0,1)*255))
  for(const i of [0,2,1]){ // Godot fronts are clockwise
   const p=q.p[i],n=q.n[i],w=q.w?[q.w[i],0]:ax===0?[p[2],p[1]]:ax===1?[p[0],p[2]]:[p[0],p[1]],d=[Math.round(q.m.rough*255),Math.round(q.m.metal*255),q.m.kind,q.b],a=Math.round(q.a[i]*255)
   if(q.m.kind===1)w[1]=Math.round((curves.get(q)?.[i]??0)*127)/127
   const k=(q.m.kind===1?w[1]+'|':'')+p.map(v=>Math.round(v*2e4))+'|'+n.map(v=>Math.round(v*200))+'|'+c+'|'+d+'|'+a+'|'+(q.w?q.w[i]:q.m.kind%16===2||q.m.kind%16>=9?ax:0);let id=seen.get(k)
   if(id===undefined){seen.set(k,id=pos.length/3);pos.push(...p);nor.push(...n);uv.push(...w);col.push(...c,a);dat.push(...d)}idx.push(id)
  }
 }
 return {pos,nor,uv,col,dat,idx}
}
