// The one hand every loose thing of the valley is made with. A thing is put together from a few kinds of pieces:
// boards and blocks with broken edges, turned shapes, bent rods, stretched skins, cloth and hewn stone. Round
// surfaces take the light softly, edges are never sharp, and every colour comes from one box of paints.
// Metres; a thing stands on y = 0 around the middle of its foot. Rules: docs/art/PROPS.md.
import * as T from 'three'
import {fresh,shade} from '../../../src/client/craft.ts'
import {seedRandom} from '../../../src/world.ts'

export type G=T.BufferGeometry
export type V=[number,number,number]
/** A paint: its colour and what lies under it, for the relief the game lays over a surface near the eye. */
export type Paint={c:number,k:number,own?:boolean}
export const NONE=0,WOOD=.5,STONE=.75,IRON=1.25
const of=(k:number)=>(c:number):Paint=>({c,k})
export const wood=of(WOOD),stone=of(STONE),iron=of(IRON),plain=of(NONE)
// The box of paints. Wood as the houses have it, iron and brass, the enamels of the workshop, cloth and stone.
export const W={pale:wood(0xceaa78),fresh:wood(0xc39a66),warm:wood(0xb58a58),tan:wood(0xa97d4e),larch:wood(0x85603f),beam:wood(0x684a35),dark:wood(0x3b2a20),grey:wood(0x8e8474),bark:wood(0x5b4636),bark2:wood(0x4a392c),end:wood(0xdcc092),birch:wood(0xd9d4c4)}
export const M={iron:iron(0x33322f),black:iron(0x232325),steel:iron(0x9a9a94),tin:iron(0xb7b5aa),brass:iron(0xa8874a),copper:iron(0xae6a3e),rust:iron(0x6e4630)}
export const E={green:plain(0x3f5a4a),sage:plain(0x7d9a82),cream:plain(0xe3d5b4),white:plain(0xe9e4d6),red:plain(0x9a3328),brick:plain(0xb5533c),teal:plain(0x3f6067),blue:plain(0x5d7f97),sky:plain(0x9dbfd0),mustard:plain(0xc9a347),black:plain(0x2a2a2b),grey:plain(0x8b8d8a),orange:plain(0xd2673a)}
export const C={canvas:plain(0xcfc19f),sand:plain(0xb9a983),olive:plain(0x6f7a50),madder:plain(0xa8432f),indigo:plain(0x3b4f6b),cream:plain(0xe8dfc6),rope:plain(0xbfa574),leather:plain(0x8a5a35),hide:plain(0x5e3d26),straw:plain(0xd6c07c),hay:plain(0xc2a862),wool:plain(0xe9e3d3)}
export const S={light:stone(0x9a968a),mid:stone(0x858177),dark:stone(0x76736b),deep:stone(0x67645d),warm:stone(0x8a8070),sand:stone(0xb3a48a),chalk:stone(0xbdae95)}
export const N={moss:plain(0x5f7a35),moss2:plain(0x4e692c),leaf:plain(0x4f7a2c),soil:plain(0x4a3a2a),ash:plain(0x8a857c),coal:plain(0x1f1c1a),ember:plain(0xd8552a),flame:plain(0xf0a23a),water:plain(0x5fa3b8),glass:plain(0xcfe0dc),rubber:plain(0x29292a),snow:plain(0xf1f4f6)}

let FINE=true,rng=seedRandom(7)
/** Starts the model's own chance over: the same thing comes out every time. */
export const seed=(n:number)=>{rng=seedRandom(n)}
export const rnd=(a=1,b?:number)=>b===undefined?rng()*a:a+rng()*(b-a)
export const pick=<X,>(l:X[])=>l[Math.floor(rng()*l.length)%l.length]
/** Is the near model being made? The far one leaves small parts out. */
export const near=()=>FINE
/** Parts too small to see from afar. */
export const fine=(f:()=>G|(G|G[]|null|false)[]):G[]=>FINE?([f()] as any[]).flat(9).filter(Boolean):[]
/** A paint a little lighter or darker: no two boards are the same. */
export const tone=(p:Paint,by=.08):Paint=>{const k=1+(rng()-.5)*2*by,h=p.c;return {...p,c:(Math.min(255,(h>>16)*k)|0)<<16|(Math.min(255,(h>>8&255)*k)|0)<<8|Math.min(255,(h&255)*k)|0}}
/** One paint between two. */
export const mix=(a:Paint,b:Paint,t:number):Paint=>{const f=(s:number)=>Math.round((a.c>>s&255)*(1-t)+(b.c>>s&255)*t);return {...a,c:f(16)<<16|f(8)<<8|f(0)}}
/** The paint keeps its own colour where the place tints the rest (uv.y = 2, as the house paint does). */
export const own=(p:Paint):Paint=>({...p,own:true})

const tmp=new T.Color(),LIGHT=new T.Color(0xfff3dc)
const rgb=(p:Paint,lift=0)=>{tmp.setHex(p.c);if(lift>0)tmp.lerp(LIGHT,lift);else if(lift<0)tmp.multiplyScalar(1+lift);return [tmp.r,tmp.g,tmp.b]}
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a:V,k:number):V=>[a[0]*k,a[1]*k,a[2]*k]
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=(a:V):V=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
export const lerp=(a:V,b:V,t:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]

/** Corners with their own normals: what every piece is written into. */
class Clay{
 pos:number[]=[];nor:number[]=[];col:number[]=[];uv:number[]=[];uv2:number[]=[]
 put(p:V,n:V,c:number[],k:Paint,g:[number,number]){this.pos.push(p[0],p[1],p[2]);this.nor.push(n[0],n[1],n[2]);this.col.push(c[0],c[1],c[2]);this.uv.push(k.k,k.own?2:0);this.uv2.push(g[0],g[1])}
 /** A triangle turned so that it looks the way its normals do. */
 tri(p:V[],n:V[],k:Paint|Paint[],g:[number,number][],lift:number|number[]=0){
  const f=cross(sub(p[1],p[0]),sub(p[2],p[0]));if(!(Math.hypot(f[0],f[1],f[2])>2e-8))return // slivers carry no light and break the shading
  const o=dot(f,add(add(n[0],n[1]),n[2]))<0?[0,2,1]:[0,1,2]
  for(const i of o){const q=Array.isArray(k)?k[i]:k;this.put(p[i],n[i],rgb(q,typeof lift==='number'?lift:lift[i]),q,g[i])}
 }
 quad(p:V[],n:V[],k:Paint|Paint[],g:[number,number][],lift:number|number[]=0){
  const l=typeof lift==='number'?[lift,lift,lift,lift]:lift,a=Array.isArray(k)
  this.tri([p[0],p[1],p[2]],[n[0],n[1],n[2]],a?[k[0],k[1],k[2]]:k,[g[0],g[1],g[2]],[l[0],l[1],l[2]]);this.tri([p[0],p[2],p[3]],[n[0],n[2],n[3]],a?[k[0],k[2],k[3]]:k,[g[0],g[2],g[3]],[l[0],l[2],l[3]])
 }
 done():G{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3));g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('uv2',new T.Float32BufferAttribute(this.uv2,2));return g
 }
}

type BoxO={r?:number,wear?:number,grain?:0|1|2,top?:Paint,lift?:number,taper?:number}
/** A block around `c`, `s` wide, high and deep. Its edges are broken by `r` and rubbed lighter; the light rolls round them.
 *  `taper` draws the top in (below 1) or out. Near: 44 triangles; far: 12. */
export function box(c:V,s:V,p:Paint,o:BoxO={}):G{
 const m=new Clay(),W=s[0]/2,H=s[1]/2,D=s[2]/2,lo=Math.min(W,H,D),r=FINE?Math.min(o.r??lo*.18,lo*.98):0,wear=o.wear??.1,lift=o.lift??0
 const ga=o.grain??(s[0]>=s[1]&&s[0]>=s[2]?0:s[1]>=s[2]?1:2),off:[number,number]=[rng()*5,rng()*3],tp=o.taper??1
 const P=(v:V):V=>{const k=1+(tp-1)*(v[1]+H)/(2*H||1);return [v[0]*k+c[0],v[1]+c[1],v[2]*k+c[2]]}
 // where a point lies along and across the grain, seen on the face that looks along `a`
 const gr=(v:V,a:number):[number,number]=>{const u=a===ga?(a+1)%3:ga,w=3-a-u;return [v[u]+off[0],v[w]+off[1]]}
 const X=(a:number,b:number,e:number):V=>[a*W,b*(H-r),e*(D-r)],Y=(a:number,b:number,e:number):V=>[a*(W-r),b*H,e*(D-r)],Z=(a:number,b:number,e:number):V=>[a*(W-r),b*(H-r),e*D]
 const nx=(a:number):V=>[a,0,0],ny=(b:number):V=>[0,b,0],nz=(e:number):V=>[0,0,e],s2=[-1,1]
 const face=(q:V[],n:V,a:number,k=p)=>m.quad(q.map(P),[n,n,n,n],k,q.map(v=>gr(v,a)),lift)
 for(const a of s2){
  face([X(a,-1,-1),X(a,1,-1),X(a,1,1),X(a,-1,1)],nx(a),0);face([Y(-1,a,-1),Y(1,a,-1),Y(1,a,1),Y(-1,a,1)],ny(a),1,a>0&&o.top?o.top:p);face([Z(-1,-1,a),Z(1,-1,a),Z(1,1,a),Z(-1,1,a)],nz(a),2)
  if(r<=0)continue
  for(const b of s2){
   // the three kinds of edge: each corner keeps the normal of the face it belongs to, so the light turns over the edge
   m.quad([X(a,b,-1),X(a,b,1),Y(a,b,1),Y(a,b,-1)].map(P),[nx(a),nx(a),ny(b),ny(b)],p,[X(a,b,-1),X(a,b,1),Y(a,b,1),Y(a,b,-1)].map(v=>gr(v,2)),lift+wear)
   m.quad([Y(-1,a,b),Y(1,a,b),Z(1,a,b),Z(-1,a,b)].map(P),[ny(a),ny(a),nz(b),nz(b)],p,[Y(-1,a,b),Y(1,a,b),Z(1,a,b),Z(-1,a,b)].map(v=>gr(v,0)),lift+wear)
   m.quad([X(a,-1,b),X(a,1,b),Z(a,1,b),Z(a,-1,b)].map(P),[nx(a),nx(a),nz(b),nz(b)],p,[X(a,-1,b),X(a,1,b),Z(a,1,b),Z(a,-1,b)].map(v=>gr(v,1)),lift+wear)
   for(const e of s2)m.tri([X(a,b,e),Y(a,b,e),Z(a,b,e)].map(P),[nx(a),ny(b),nz(e)],p,[[0,0],[0,0],[0,0]],lift+wear)
  }
 }
 return m.done()
}
/** A board around `c`: only the edges along its grain are broken, its ends are sawn square. Near: 28 triangles; far: 12. */
export function plank(c:V,s:V,p:Paint,o:BoxO&{end?:Paint}={}):G{
 if(!FINE)return box(c,s,p,o)
 const m=new Clay(),a=o.grain??(s[0]>=s[1]&&s[0]>=s[2]?0:s[1]>=s[2]?1:2),u=(a+1)%3,w=(a+2)%3,hu=s[u]/2,hw=s[w]/2,ha=s[a]/2,r=Math.min(o.r??Math.min(hu,hw)*.22,Math.min(hu,hw)*.98),off:[number,number]=[rng()*5,rng()*3],wear=o.wear??.1
 const pr:[number,number][]=[[hu,-(hw-r)],[hu,hw-r],[hu-r,hw],[-(hu-r),hw],[-hu,hw-r],[-hu,-(hw-r)],[-(hu-r),-hw],[hu-r,-hw]],fn:[number,number][]=[[1,0],[0,1],[-1,0],[0,-1]]
 const at=(q:[number,number],e:number):V=>{const v:V=[0,0,0];v[a]=e*ha+c[a];v[u]=q[0]+c[u];v[w]=q[1]+c[w];return v},nr=(q:[number,number]):V=>{const v:V=[0,0,0];v[u]=q[0];v[w]=q[1];return v}
 for(let i=0;i<8;i++){const j=(i+1)%8,n0=nr(fn[i>>1]),n1=nr(fn[(j>>1)%4]),flat=i%2===0,g0=flat?(i>>1)%2?pr[i][0]:pr[i][1]:0,g1=flat?(i>>1)%2?pr[j][0]:pr[j][1]:r
  m.quad([at(pr[i],-1),at(pr[j],-1),at(pr[j],1),at(pr[i],1)],[n0,n1,n1,n0],p,[[-ha+off[0],g0+off[1]],[-ha+off[0],g1+off[1]],[ha+off[0],g1+off[1]],[ha+off[0],g0+off[1]]],(o.lift??0)+(flat?0:wear))}
 for(const e of [-1,1]){const n:V=[0,0,0];n[a]=e;for(let i=1;i<7;i++)m.tri([at(pr[0],e),at(pr[i],e),at(pr[i+1],e)],[n,n,n],o.end??p,[[pr[0][0],pr[0][1]],[pr[i][0],pr[i][1]],[pr[i+1][0],pr[i+1][1]]],(o.lift??0)+(o.end?0:.08))}
 return m.done()
}
/** A board from `a` to `b`, `h` high and `w` wide. */
export const board=(a:V,b:V,h:number,w:number,p:Paint,o:BoxO&{up?:V,end?:Paint}={})=>aim(plank([0,0,0],[Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h,w],p,{grain:0,...o}),a,b,o.up)
/** A block between bounds. */
export const slab=(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,p:Paint,o:BoxO={})=>box([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0)],p,o)
/** Turns a piece made along X so that it runs from `a` to `b`; `up` is where its top looks. */
export function aim(g:G,a:V,b:V,up:V=[0,1,0]):G{
 const x=unit(sub(b,a));let u=sub(up,mul(x,dot(up,x)));if(Math.hypot(u[0],u[1],u[2])<1e-4)u=Math.abs(x[1])>.9?[0,0,1]:[0,1,0];u=unit(sub(u,mul(x,dot(u,x))));const z=cross(x,u)
 return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(...x),new T.Vector3(...u),new T.Vector3(...z)).setPosition((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2))
}
/** A board or beam from `a` to `b`, `h` high and `w` wide, its grain along it. */
export const beam=(a:V,b:V,h:number,w:number,p:Paint,o:BoxO&{up?:V}={})=>aim(box([0,0,0],[Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h,w],p,{grain:0,...o}),a,b,o.up)

type Of=Paint|((k:number,i:number)=>Paint)
const at=(p:Of,k:number,i:number)=>typeof p==='function'?p(k,i):p
type LatheO={crease?:number,arc?:[number,number],grain?:'up'|'round',lift?:(k:number)=>number,turn?:number}
/** Turned about Y. The outline runs upwards on the outside: [radius, height]; a bend sharper than `crease` degrees stays an edge,
 *  a gentler one is rolled over. Close it with points at radius 0. */
export function lathe(line:[number,number][],n:number,p:Of,o:LatheO={}):G{
 const m=new Clay(),N=FINE?n:Math.max(5,Math.round(n*.55)),cr=Math.cos((o.crease??38)*Math.PI/180),[a0,a1]=o.arc??[0,Math.PI*2],t0=o.turn??0
 const seg=line.slice(0,-1).map((q,k)=>{const dr=line[k+1][0]-q[0],dy=line[k+1][1]-q[1],l=Math.hypot(dr,dy)||1;return [dy/l,-dr/l] as [number,number]})
 // the normal of segment k at its lower (e = 0) or upper end: shared with the neighbour if the bend is gentle
 const nr=(k:number,e:number):[number,number]=>{const j=k+(e?1:-1),a=seg[k];if(j<0||j>=seg.length)return a;const b=seg[j];if(a[0]*b[0]+a[1]*b[1]<cr)return a;const x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y)||1;return [x/l,y/l]}
 let run=0
 for(let k=0;k<seg.length;k++){
  const A=line[k],B=line[k+1],len=Math.hypot(B[0]-A[0],B[1]-A[1]),na=nr(k,0),nb=nr(k,1),l=o.lift?.(k)??0
  for(let i=0;i<N;i++){
   const u0=a0+(a1-a0)*i/N+t0,u1=a0+(a1-a0)*(i+1)/N+t0,c0=Math.cos(u0),s0=Math.sin(u0),c1=Math.cos(u1),s1=Math.sin(u1),R=Math.max(A[0],B[0])
   const P:V[]=[[c0*A[0],A[1],s0*A[0]],[c1*A[0],A[1],s1*A[0]],[c1*B[0],B[1],s1*B[0]],[c0*B[0],B[1],s0*B[0]]]
   const Nn:V[]=[[c0*na[0],na[1],s0*na[0]],[c1*na[0],na[1],s1*na[0]],[c1*nb[0],nb[1],s1*nb[0]],[c0*nb[0],nb[1],s0*nb[0]]]
   const g:[number,number][]=o.grain==='round'?[[u0*R,run],[u1*R,run],[u1*R,run+len],[u0*R,run+len]]:[[run,u0*R],[run,u1*R],[run+len,u1*R],[run+len,u0*R]]
   m.quad(P,Nn,at(p,k,i),g,l)
  }
  run+=len
 }
 return m.done()
}
type TubeO={n?:number,cap?:boolean,closed?:boolean,flat?:number,lift?:number}
/** A rod bent through the points, as thick as `r` says at each of them. */
export function tube(path:V[],r:number|((i:number,t:number)=>number),p:Of,o:TubeO={}):G{
 const m=new Clay(),n=FINE?o.n??8:Math.max(3,Math.round((o.n??8)*.5)),L=path.length,flat=o.flat??1,rings:V[][]=[],nors:V[][]=[],lens=[0]
 let nv:V=[0,0,0]
 for(let i=0;i<L;i++){
  const a=path[o.closed?(i+L-1)%L:Math.max(0,i-1)],b=path[o.closed?(i+1)%L:Math.min(L-1,i+1)],t=unit(sub(b,a))
  if(!i){nv=unit(cross(Math.abs(t[1])>.9?[1,0,0]:[0,1,0],t))}else nv=unit(sub(nv,mul(t,dot(nv,t))))
  const bv=cross(t,nv),R=typeof r==='number'?r:r(i,L>1?i/(L-1):0),ring:V[]=[],nn:V[]=[]
  for(let j=0;j<n;j++){const u=j/n*Math.PI*2,c=Math.cos(u),s=Math.sin(u)*flat,d:V=[nv[0]*c+bv[0]*s,nv[1]*c+bv[1]*s,nv[2]*c+bv[2]*s];ring.push(add(path[i],mul(d,R)));nn.push(unit(d))}
  rings.push(ring);nors.push(nn);if(i)lens.push(lens[i-1]+Math.hypot(...sub(path[i],path[i-1])))
 }
 const K=o.closed?L:L-1
 for(let i=0;i<K;i++){const i2=(i+1)%L,R=typeof r==='number'?r:r(i,i/(L-1));for(let j=0;j<n;j++){const j2=(j+1)%n,u0=j/n*6.2832*R,u1=(j+1)/n*6.2832*R,l0=lens[i],l1=i2?lens[i2]:lens[i]+Math.hypot(...sub(path[0],path[i]))
  m.quad([rings[i][j],rings[i][j2],rings[i2][j2],rings[i2][j]],[nors[i][j],nors[i][j2],nors[i2][j2],nors[i2][j]],at(p,i,j),[[l0,u0],[l0,u1],[l1,u1],[l1,u0]],o.lift??0)}}
 if(o.cap!==false&&!o.closed)for(const [i,s] of [[0,-1],[L-1,1]] as const){
  const t=unit(sub(path[Math.min(L-1,i+1)],path[Math.max(0,i-1)])),nn=mul(t,s),q=rings[i];for(let j=1;j<n-1;j++)m.tri([q[0],q[j],q[j+1]],[nn,nn,nn],at(p,i?K-1:0,0),[[0,0],[0,0],[0,0]],o.lift??0)
 }
 return m.done()
}
/** A straight round bar from `a` to `b`; `r2` makes it a cone. */
export const rod=(a:V,b:V,r:number,p:Paint,o:TubeO&{r2?:number}={})=>tube([a,b],o.r2===undefined?r:i=>i?o.r2!:r,p,o)

type SkinO={crease?:number,out?:V|null,grain?:0|1|2,lift?:(f:number)=>number,two?:boolean|Paint,per?:(i:number)=>Paint}
/** Corners joined into faces (three or four each). The light rolls over every bend gentler than `crease` degrees.
 *  With `out`, every face is turned to look away from that point. */
export function skin(v:V[],faces:number[][],p:Paint|((f:number)=>Paint),o:SkinO={}):G{
 const m=new Clay(),cr=Math.cos((o.crease??40)*Math.PI/180),fn:V[]=[],fa:number[]=[],use:number[][]=v.map(()=>[]),ax=o.grain??1
 const F=faces.map(f=>{
  if(!o.out)return f
  const c=f.reduce((s,i)=>add(s,v[i]),[0,0,0] as V).map(x=>x/f.length) as V,n=cross(sub(v[f[1]],v[f[0]]),sub(v[f[2]],v[f[0]]));return dot(n,sub(c,o.out))<0?[...f].reverse():f
 })
 F.forEach((f,k)=>{let n:V=[0,0,0];for(let i=1;i+1<f.length;i++)n=add(n,cross(sub(v[f[i]],v[f[0]]),sub(v[f[i+1]],v[f[0]])));fa.push(Math.hypot(n[0],n[1],n[2])/2);fn.push(unit(n));for(const i of f)use[i].push(k)})
 const A:V=ax===0?[1,0,0]:ax===1?[0,1,0]:[0,0,1]
 F.forEach((f,k)=>{
  if(fa[k]<1e-10)return
  const nn=f.map(i=>{let s:V=[0,0,0];for(const g of use[i])if(dot(fn[g],fn[k])>=cr)s=add(s,mul(fn[g],fa[g]));return unit(s)})
  let t=cross(A,fn[k]);if(Math.hypot(t[0],t[1],t[2])<.2)t=cross(ax===0?[0,1,0]:[1,0,0],fn[k]);t=unit(t);const al=unit(cross(fn[k],t))
  const P=f.map(i=>v[i]),g=P.map(q=>[dot(q,al),dot(q,t)] as [number,number]),k1=typeof p==='function'?p(k):p,k2=o.per?f.map(i=>o.per!(i)):k1,l=o.lift?.(k)??0
  if(f.length===3)m.tri(P,nn,k2,g,l);else m.quad(P,nn,k2,g,l)
  if(o.two){const b=typeof o.two==='object'?o.two:Array.isArray(k2)?[...k2].reverse():k2,R=[...P].reverse(),nr=[...nn].reverse().map(q=>mul(q,-1)),gr=[...g].reverse();if(f.length===3)m.tri(R,nr,b,gr,l-.1);else m.quad(R,nr,b,gr,l-.1)}
 })
 return m.done()
}
/** A skin over rings of equally many points (each ring runs round once), with lids where asked. */
export function loft(rings:V[][],p:Paint|((k:number,i:number)=>Paint),o:SkinO&{caps?:boolean|[boolean,boolean],cap?:Paint}={}):G[]{
 const n=rings[0].length,v=rings.flat(),f:number[][]=[],mid=v.reduce((s,q)=>add(s,q),[0,0,0] as V).map(x=>x/v.length) as V
 for(let k=0;k+1<rings.length;k++)for(let i=0;i<n;i++){const j=(i+1)%n;f.push([k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i])}
 const out=[skin(v,f,typeof p==='function'?q=>p(Math.floor(q/n),q%n):p,{out:mid,...o})],c=o.caps===true?[true,true]:o.caps||[false,false]
 for(const e of [0,1])if(c[e]){const r=rings[e?rings.length-1:0],m=r.reduce((s,q)=>add(s,q),[0,0,0] as V).map(x=>x/n) as V,far=rings[e?0:rings.length-1].reduce((s,q)=>add(s,q),[0,0,0] as V).map(x=>x/n) as V
  out.push(skin([...r,m],r.map((_,i)=>[i,(i+1)%n,n]),o.cap??(typeof p==='function'?p(e?rings.length-2:0,0):p),{out:far,crease:0}))}
 return out
}
/** Cloth or sheet: `f` says where the point (u, v) of the unit square lies. Both sides are seen if `two` is given. */
export function sheet(nu:number,nv:number,f:(u:number,v:number)=>V,p:Paint|((u:number,v:number)=>Paint),o:SkinO&{keep?:boolean,sway?:(u:number,v:number)=>number}={}):G{
 const a=FINE||o.keep?nu:Math.max(1,Math.ceil(nu/2)),b=FINE||o.keep?nv:Math.max(1,Math.ceil(nv/2)),v:V[]=[],q:number[][]=[]
 if(o.sway&&typeof p!=='function'){const s=o.sway,base=p;o={...o,per:i=>({...base,k:4+s((i%(a+1))/a,Math.floor(i/(a+1))/b)})}}
 for(let j=0;j<=b;j++)for(let i=0;i<=a;i++)v.push(f(i/a,j/b))
 for(let j=0;j<b;j++)for(let i=0;i<a;i++)q.push([j*(a+1)+i,j*(a+1)+i+1,(j+1)*(a+1)+i+1,(j+1)*(a+1)+i])
 return skin(v,q,typeof p==='function'?k=>p((k%a+.5)/a,(Math.floor(k/a)+.5)/b):p,{crease:70,...o})
}
const hash=(x:number,y:number,z:number)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)}
/** Soft chance that changes slowly from place to place, between -1 and 1. */
export function noise(x:number,y:number,z:number){
 const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=(t:number)=>t*t*(3-2*t),u=f(x-X),w=f(y-Y),q=f(z-Z),h=(a:number,b:number,c:number)=>hash(X+a,Y+b,Z+c)
 const l=(a:number,b:number,t:number)=>a+(b-a)*t
 return l(l(l(h(0,0,0),h(1,0,0),u),l(h(0,1,0),h(1,1,0),u),w),l(l(h(0,0,1),h(1,0,1),u),l(h(0,1,1),h(1,1,1),u),w),q)*2-1
}
type RockO={detail?:number,rough?:number,cuts?:number,flat?:number,moss?:number,crease?:number,tones?:Paint[],seed?:number,mossy?:Paint}
/** A stone that fills the box `s` around `c` (standing on its foot): a ball, pushed about, with faces struck off it. */
export function rock(c:V,s:V,o:RockO={}):G{
 const sd=o.seed??Math.floor(rng()*997),ico=new T.IcosahedronGeometry(1,FINE?o.detail??2:Math.max(0,(o.detail??2)-1)),P=ico.attributes.position,key=new Map<string,number>(),v:V[]=[],f:number[][]=[]
 for(let i=0;i<P.count;i+=3){const t=[0,1,2].map(j=>{const q:V=[P.getX(i+j),P.getY(i+j),P.getZ(i+j)],k=q.map(x=>Math.round(x*1e4)).join();let n=key.get(k);if(n===undefined){n=v.length;key.set(k,n);v.push(unit(q))}return n});f.push(t)}
 const rough=o.rough??.16,cuts=Array.from({length:o.cuts??11},(_,k)=>{const n=unit([hash(sd,k,1)-.5,hash(sd,k,2)*.95-.3,hash(sd,k,3)-.5]);return {n,d:.52+hash(sd,k,4)*.3}})
 const lo:V=[9,9,9],hi:V=[-9,-9,-9]
 const w=v.map(q=>{let r=1+rough*noise(q[0]*1.4+sd,q[1]*1.4,q[2]*1.4)+rough*.35*noise(q[0]*3.1,q[1]*3.1+sd,q[2]*3.1);let p=mul(q,r)
  for(const k of cuts){const e=dot(p,k.n)-k.d;if(e>0)p=sub(p,mul(k.n,e))}
  if(p[1]<-(o.flat??.55))p[1]=-(o.flat??.55)
  for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}return p})
 const fit=w.map(p=>[c[0]+((p[0]-lo[0])/(hi[0]-lo[0])-.5)*s[0],c[1]+(p[1]-lo[1])/(hi[1]-lo[1])*s[1],c[2]+((p[2]-lo[2])/(hi[2]-lo[2])-.5)*s[2]] as V)
 const tones=o.tones??[S.dark,S.mid,S.light,S.warm],moss=o.moss??0,mid:V=[c[0],c[1]+s[1]*.4,c[2]],green=o.mossy??N.moss
 const per=fit.map((p,i)=>{const n=unit(w[i]),u=(noise(p[0]*.9+sd,p[1]*1.7,p[2]*.9)*.5+.5)*(tones.length-1)*.999,a=Math.floor(u),base=mix(tones[a],tones[a+1],u-a)
  const g=moss>0?Math.max(0,Math.min(1,(n[1]-.42+noise(p[0]*2.3+sd,p[1]*2.3,p[2]*2.3)*.45+(moss-.5)*.9)*3.2)):0
  return g>0?{...mix(base,noise(p[0]*5,p[1]*5,p[2]*5)>0?green:mix(green,N.moss2,.7),g),k:g>.6?NONE:base.k}:base})
 return skin(fit,f,tones[0],{out:mid,crease:o.crease??24,grain:1,per:i=>per[i]})
}
/** A soft body that fills the box: between a ball (`round` 1) and a pillow with corners (towards 0). */
export function pod(c:V,s:V,p:Paint|((f:number)=>Paint),o:SkinO&{round?:number,nu?:number,nv?:number}={}):G{
 const nu=FINE?o.nu??12:Math.min(o.nu??12,Math.max(5,Math.round((o.nu??12)/2))),nv=FINE?o.nv??8:Math.min(o.nv??8,Math.max(3,Math.round((o.nv??8)/2))),e=o.round??.6,v:V[]=[],f:number[][]=[],pw=(x:number)=>Math.sign(x)*Math.abs(x)**e
 for(let j=0;j<=nv;j++){const a=-Math.PI/2+Math.PI*j/nv;for(let i=0;i<nu;i++){const b=i/nu*Math.PI*2;v.push([c[0]+pw(Math.cos(a))*pw(Math.cos(b))*s[0]/2,c[1]+pw(Math.sin(a))*s[1]/2,c[2]+pw(Math.cos(a))*pw(Math.sin(b))*s[2]/2])}}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const i2=(i+1)%nu;f.push([j*nu+i,j*nu+i2,(j+1)*nu+i2,(j+1)*nu+i])}
 return skin(v,f,p,{out:c,crease:(o.round??.6)>.7?75:50,...o})
}
/** A ring round Y at height `y`: as wide as `R`, as thick as `r`. */
export const torus=(R:number,r:number,y:number,p:Of,n=14,m=6,o:LatheO={})=>lathe(Array.from({length:m+1},(_,i)=>{const a=-Math.PI/2+i/m*Math.PI*2;return [R+Math.cos(a)*r,y+Math.sin(a)*r] as [number,number]}),n,p,{crease:80,...o})
/** A round block standing on `y`, its rims broken by `b`. */
export const drum=(r:number,y:number,h:number,p:Of,n=12,b=Math.min(r,h)*.12,o:LatheO={})=>lathe([[0,y],[r-b,y],[r,y+b],[r,y+h-b],[r-b,y+h],[0,y+h]],n,p,o)
/** A round head of a nail or rivet at `c`, looking along `d`. */
export function stud(c:V,d:V,r:number,p:Paint=M.iron):G{
 const g=lathe([[r,0],[r*.8,r*.45],[0,r*.6]],6,p,{crease:80}),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...unit(d)));return g.applyQuaternion(q).translate(c[0],c[1],c[2])
}
/** The same piece on the other side of the plane x = 0 (or y, z). */
export function mirror(g:G,axis=0):G{
 const c=g.clone(),s=[1,1,1];s[axis]=-1;c.applyMatrix4(new T.Matrix4().makeScale(s[0],s[1],s[2]))
 for(const k of Object.keys(c.attributes)){const a=c.attributes[k],n=a.itemSize,d=a.array as Float32Array;for(let i=0;i<a.count;i+=3)for(let q=0;q<n;q++){const t=d[(i+1)*n+q];d[(i+1)*n+q]=d[(i+2)*n+q];d[(i+2)*n+q]=t}}
 return c
}
/** A piece turned about the point `o`: first about X, then Z, then Y. */
export const turn=(g:G,rx=0,ry=0,rz=0,o:V=[0,0,0])=>{g.translate(-o[0],-o[1],-o[2]);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry);return g.translate(o[0],o[1],o[2])}
/** A flat band bent through the points: a strap, a hoop of iron, a hem. `w` wide across `side`, `t` thick. */
export function band(path:V[],w:number,t:number,p:Of,side:V=[0,0,1],o:{closed?:boolean,lift?:number}={}):G{
 const m=new Clay(),L=path.length,s=unit(side),R:V[][]=[],Nn:V[][]=[];let run=0;const at2:number[]=[]
 for(let i=0;i<L;i++){
  const a=path[o.closed?(i+L-1)%L:Math.max(0,i-1)],b=path[o.closed?(i+1)%L:Math.min(L-1,i+1)],d=unit(sub(b,a)),u=unit(cross(s,d)),h=mul(s,w/2),q=mul(u,t/2)
  R.push([add(add(path[i],h),q),add(sub(path[i],h),q),sub(sub(path[i],h),q),sub(add(path[i],h),q)]);Nn.push([u,mul(u,-1)]);if(i)run+=Math.hypot(...sub(path[i],path[i-1]));at2.push(run)
 }
 const K=o.closed?L:L-1
 for(let i=0;i<K;i++){const j=(i+1)%L,g:[number,number][]=[[at2[i],0],[at2[i],w],[at2[j]||run,w],[at2[j]||run,0]],k=at(p,i,0)
  m.quad([R[i][0],R[i][1],R[j][1],R[j][0]],[Nn[i][0],Nn[i][0],Nn[j][0],Nn[j][0]],k,g,o.lift??0);m.quad([R[i][3],R[i][2],R[j][2],R[j][3]],[Nn[i][1],Nn[i][1],Nn[j][1],Nn[j][1]],k,g,(o.lift??0)-.08)
  m.quad([R[i][0],R[j][0],R[j][3],R[i][3]],[s,s,s,s],k,g,(o.lift??0)+.06);m.quad([R[i][1],R[j][1],R[j][2],R[i][2]],[mul(s,-1),mul(s,-1),mul(s,-1),mul(s,-1)],k,g,(o.lift??0)+.06)}
 return m.done()
}
/** A piece moved, and turned about Y first. */
export const put=(g:G,x=0,y=0,z=0,ry=0)=>{if(ry)g.rotateY(ry);return g.translate(x,y,z)}
export const all=(l:G[],f:(g:G)=>G)=>l.map(f)

/** The sky's share: what looks up is a little lighter and warmer, what looks down darker and cooler. */
function sky(list:G[]){
 for(const g of list){const n=g.attributes.normal.array as Float32Array,c=g.attributes.color.array as Float32Array;for(let i=0;i<n.length;i+=3){const u=n[i+1],k=1+.07*u;c[i]*=k*(1+.015*u);c[i+1]*=k;c[i+2]*=k*(1-.025*u)}}
}
type Part=G|null|false|undefined|Part[]
/** A finished thing, near and far: the corners shaded where parts stand close, the sky laid over it. */
/** Shade in the corners (craft.ts), then evened out over every rounded surface: corners that share a place and a normal share their shade. */
function dusk(list:G[]){
 const was=list.map(g=>Float32Array.from(g.attributes.color.array as Float32Array));shade(list)
 const sum=new Map<string,[number,number]>(),key=(g:G,i:number)=>{const p=g.attributes.position.array as Float32Array,n=g.attributes.normal.array as Float32Array;return `${Math.round(p[i]*2e3)},${Math.round(p[i+1]*2e3)},${Math.round(p[i+2]*2e3)},${Math.round(n[i]*8)},${Math.round(n[i+1]*8)},${Math.round(n[i+2]*8)}`}
 const fac=(k:number,c:Float32Array,i:number)=>{const b=was[k],f=b[i+1]>1e-5?c[i+1]/b[i+1]:1;return f===f?f:1}
 list.forEach((g,k)=>{const c=g.attributes.color.array as Float32Array;for(let i=0;i<c.length;i+=3){const id=key(g,i),s=sum.get(id)??[0,0];s[0]+=fac(k,c,i);s[1]++;sum.set(id,s)}})
 list.forEach((g,k)=>{const c=g.attributes.color.array as Float32Array,b=was[k];for(let i=0;i<c.length;i+=3){const s=sum.get(key(g,i))!,f=Math.max(.5,s[0]/s[1]);c[i]=b[i]*f;c[i+1]=b[i+1]*(f*.99+.01);c[i+2]=b[i+2]*(f*.96+.04)}})
}
/** `dims`: the width, height and depth the thing is drawn in, when the game stretches its unit box to just that. Without it the
 *  thing is fitted to the box of the model it replaces. */
export const made=(n:number,f:()=>Part[],dims?:V)=>Object.assign(()=>[true,false].map(q=>{FINE=q;fresh();seed(n);const g=(f() as any[]).flat(9).filter(Boolean) as G[];dusk(g);sky(g);FINE=true;return g}),{dims})
