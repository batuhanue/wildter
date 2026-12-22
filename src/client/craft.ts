import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {seedRandom} from '../world.ts'

// The tools the code-built models are made with: boxes with broken, worn edges, turned and swept
// shapes, bodies stretched over cross sections, and soft shading in the corners painted into the
// vertices. Everything ends up as flat facets with one shade each: no texture, no extra draw call.
export type G=T.BufferGeometry
export type P=[number,number,number]
/** While a model with the site's paint is made: the colours that are its paint. Everything else keeps its own. */
export const coat:{of:Set<number>|null}={of:null}
const col=new T.Color(),light=new T.Color(0xfff3dc)
let count=1
export const fresh=()=>{count=1}

/** Loose triangles, each with its own shade. */
export class Mold{
 pos:number[]=[];col:number[]=[];own:number[]=[];rng=seedRandom(count++)
 tri(a:P,b:P,d:P,hex:number,vary=.05,lift=0){
  // Points that fall together leave nothing to draw.
  const same=(p:P,q:P)=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])+Math.abs(p[2]-q[2])<1e-5
  if(same(a,b)||same(b,d)||same(a,d))return
  col.setHex(hex);if(lift)col.lerp(light,lift);col.multiplyScalar(1+(this.rng()-.5)*2*vary)
  this.pos.push(...a,...b,...d);const k=coat.of&&!coat.of.has(hex)?2:0;for(let i=0;i<3;i++){this.col.push(col.r,col.g,col.b);this.own.push(0,k)}
 }
 quad(a:P,b:P,d:P,e:P,hex:number,vary=.05,lift=0){const s=this.rng;const k=s();this.rng=()=>k;this.tri(a,b,d,hex,vary,lift);this.tri(a,d,e,hex,vary,lift);this.rng=s}
 /** A flat piece of a body that bulges away from `o`: turned to face outwards by itself. */
 face(p:P[],o:P,hex:number,vary=.05,lift=0){
  const [a,b,d]=p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]]
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],out=n[0]*(a[0]-o[0])+n[1]*(a[1]-o[1])+n[2]*(a[2]-o[2])
  const q=out<0?[...p].reverse():p
  q.length===3?this.tri(q[0],q[1],q[2],hex,vary,lift):this.quad(q[0],q[1],q[2],q[3],hex,vary,lift)
 }
 done():G{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.own,2));g.computeVertexNormals();return g
 }
}
type Worn={c?:number,wear?:number,vary?:number,rx?:number,ry?:number,rz?:number}
const place=(g:G,x:number,y:number,z:number,o:Worn)=>{if(o.rx)g.rotateX(o.rx);if(o.rz)g.rotateZ(o.rz);if(o.ry)g.rotateY(o.ry);return g.translate(x,y,z)}
/** A box whose edges are broken and rubbed lighter. 44 triangles. */
export function block(w:number,h:number,d:number,x:number,y:number,z:number,hex:number,o:Worn={}):G{
 const m=new Mold(),W=w/2,H=h/2,D=d/2,c=o.c??Math.min(w,h,d)*.16,wear=o.wear??.16,v=o.vary??.05,O:P=[0,0,0],s=[-1,1]
 const X=(a:number,b:number,e:number):P=>[a*W,b*(H-c),e*(D-c)],Y=(a:number,b:number,e:number):P=>[a*(W-c),b*H,e*(D-c)],Z=(a:number,b:number,e:number):P=>[a*(W-c),b*(H-c),e*D]
 for(const a of s){
  m.face([X(a,-1,-1),X(a,1,-1),X(a,1,1),X(a,-1,1)],O,hex,v);m.face([Y(-1,a,-1),Y(1,a,-1),Y(1,a,1),Y(-1,a,1)],O,hex,v);m.face([Z(-1,-1,a),Z(1,-1,a),Z(1,1,a),Z(-1,1,a)],O,hex,v)
  for(const b of s){
   m.face([X(a,b,-1),X(a,b,1),Y(a,b,1),Y(a,b,-1)],O,hex,v,wear);m.face([Y(-1,a,b),Y(1,a,b),Z(1,a,b),Z(-1,a,b)],O,hex,v,wear);m.face([X(a,-1,b),X(a,1,b),Z(a,1,b),Z(a,-1,b)],O,hex,v,wear)
   for(const e of s)m.face([X(a,b,e),Y(a,b,e),Z(a,b,e)],O,hex,v,wear)
  }
 }
 return place(m.done(),x,y,z,o)
}
/** A sawn board along X (or, with ry, wherever): long edges broken, ends pale, a little crooked. 28 triangles. */
export function plank(l:number,h:number,d:number,x:number,y:number,z:number,hex:number,o:Worn&{end?:number,rough?:number}={}):G{
 const m=new Mold(),r=o.rough??.35,c=o.c??Math.min(h,d)*.22,k=()=>(m.rng()-.5)*Math.min(h,d)*r
 const ring=(e:number):P[]=>{const a=k()*.6,b=k()*.6,g=e*(l/2-Math.abs(k())*.5),H=h/2,D=d/2
  return ([[-H,-D+c],[-H,D-c],[-H+c,D],[H-c,D],[H,D-c],[H,-D+c],[H-c,-D],[-H+c,-D]] as const).map(([p,q])=>[g,p+a,q+b] as P)}
 const A=ring(-1),B=ring(1),O:P=[0,0,0],v=o.vary??.07
 for(let i=0;i<8;i++){const j=(i+1)%8;m.face([A[i],A[j],B[j],B[i]],O,hex,v,i%2?(o.wear??.14):0)}
 for(const q of [A,B])for(let i=1;i<7;i++)m.face([q[0],q[i],q[i+1]],O,o.end??hex,.03,o.end?0:.12)
 return place(m.done(),x,y,z,o)
}
type Paint=number|((ring:number,side:number)=>number)
const pick=(p:Paint,k:number,i:number)=>typeof p==='number'?p:p(k,i)
/** Turned about Y. The outline runs upwards on the outside: [radius, height]. */
export function turned(line:[number,number][],n:number,hex:Paint,{vary=.05,wobble=0}={}):G{
 const m=new Mold(),off=Array.from({length:n},()=>1+(m.rng()-.5)*wobble)
 const at=(k:number,i:number):P=>{const a=(i%n+.5)/n*Math.PI*2,r=line[k][0]*off[i%n];return [Math.cos(a)*r,line[k][1],Math.sin(a)*r]}
 for(let k=0;k+1<line.length;k++)for(let i=0;i<n;i++)m.quad(at(k,i+1),at(k,i),at(k+1,i),at(k+1,i+1),pick(hex,k,i),vary)
 return m.done()
}
/** A pipe bent through the points. */
export function pipe(p:P[],r:number,hex:number,n=6,vary=.04):G{
 const m=new Mold(),v=p.map(a=>new T.Vector3(...a)),rings:P[][]=[],up=new T.Vector3(0,1,0),d=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
 v.forEach((q,i)=>{
  d.copy(v[Math.min(i+1,v.length-1)]).sub(v[Math.max(0,i-1)]).normalize()
  a.crossVectors(Math.abs(d.y)>.9?new T.Vector3(1,0,0):up,d).normalize();b.crossVectors(d,a)
  rings.push(Array.from({length:n},(_,k)=>{const t=k/n*Math.PI*2,c=Math.cos(t)*r,s=Math.sin(t)*r;return [q.x+a.x*c+b.x*s,q.y+a.y*c+b.y*s,q.z+a.z*c+b.z*s] as P}))
 })
 for(let k=0;k+1<rings.length;k++)for(let i=0;i<n;i++){const j=(i+1)%n;m.quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],hex,vary)}
 for(const [q,e] of [[rings[0],p[1]],[rings.at(-1)!,p.at(-2)!]] as const)for(let i=1;i<n-1;i++)m.face([q[0],q[i],q[i+1]],e,hex,vary)
 return m.done()
}
/** A body stretched over cross sections along Z: each holds its half outline, from the middle of the floor to the middle of the roof. */
export function hull(cuts:{z:number,p:[number,number][]}[],hex:(cut:number,strip:number)=>number,vary=.025):G{
 const m=new Mold(),at=(k:number,j:number,s:number):P=>[cuts[k].p[j][0]*s,cuts[k].p[j][1],cuts[k].z],n=cuts[0].p.length
 for(let k=0;k+1<cuts.length;k++)for(let j=0;j+1<n;j++){
  const c=hex(k,j)
  m.quad(at(k,j,1),at(k,j+1,1),at(k+1,j+1,1),at(k+1,j,1),c,vary);m.quad(at(k,j+1,-1),at(k,j,-1),at(k+1,j,-1),at(k+1,j+1,-1),c,vary)
 }
 for(const k of [0,cuts.length-1])for(let j=0;j+1<n;j++){
  const c=hex(k?k:-1,j),q=[at(k,j,1),at(k,j+1,1),at(k,j+1,-1),at(k,j,-1)];k?m.quad(q[0],q[1],q[2],q[3],c,vary):m.quad(q[3],q[2],q[1],q[0],c,vary)
 }
 return m.done()
}
/** Moves a finished piece. */
export const put=(g:G,x=0,y=0,z=0,ry=0)=>{if(ry)g.rotateY(ry);return g.translate(x,y,z)}
export const both=(f:(s:number)=>G|G[])=>[-1,1].flatMap(s=>f(s))

const TYRE=0x27272a,WALL=0x323234
/** A wheel standing at x, z; its face looks away from the middle. */
export function wheel(r:number,w:number,x:number,z:number,o:{rim?:number,hub?:number,n?:number,lugs?:number,y?:number,deep?:number}={}):G[]{
 const n=o.n??14,s=Math.sign(x)||1,rim=o.rim??0x9d9c97,hub=o.hub??0x5c5b57,k=o.deep??.12,R=r*.58
 const tones=[0x141416,0x1b1b1d,WALL,TYRE,TYRE,TYRE,WALL,rim,rim,hub,hub]
 const g=[turned([[0,-w*.3],[R,-w*.42],[r*.88,-w*.5],[r,-w*.34],[r*1.005,0],[r,w*.34],[r*.88,w*.5],[R,w*.44],[R*.9,w*.44-w*k*.4],[R*.42,w*(.4-k)],[R*.36,w*(.52-k)],[0,w*(.54-k)]],n,(q,i)=>q===4||q===3?i%2?TYRE:0x2e2e30:tones[q],{vary:.06})]
 for(let i=0;i<5;i++){const a=i/5*6.283;g.push(turned([[.03*r/.33,0],[.024*r/.33,.018],[0,.02]],5,0x3b3a38).translate(Math.cos(a)*R*.62,w*(.41-k*.75),Math.sin(a)*R*.62))}
 // Bars of a field tyre, meeting in a V.
 if(o.lugs)for(let i=0;i<o.lugs;i++)for(const e of [-1,1]){
  const m=new Mold(),h=.055*r/.78,t=.05*r/.78,l=w*.24,O:P=[r*.9,0,0],q=(u:number,v:number,y:number):P=>{const a=(v+u*l*.62)/r,W=Math.abs(e*w*.24+u*l*(e<0?-1:1)),R=(W<w*.34?r:r*(1-.12*(W-w*.34)/(w*.16)))-.012+y;return [Math.cos(a)*R,u*l,Math.sin(a)*R]}
  const A=[q(-1,-t,0),q(1,-t,0),q(1,t,0),q(-1,t,0)],B=[q(-1,-t*.7,h),q(1,-t*.7,h*.8),q(1,t*.7,h*.8),q(-1,t*.7,h)]
  m.face(B,O,0x37373a,.08);for(let j=0;j<4;j++){const j2=(j+1)%4;m.face([A[j],A[j2],B[j2],B[j]],O,TYRE,.06)}
  const p=m.done();if(e<0)p.rotateX(Math.PI);p.translate(0,e*w*.24,0).rotateY((i+(e>0?.5:0))/o.lugs*Math.PI*2);g.push(p)
 }
 return g.map(p=>p.rotateZ(-s*Math.PI/2).translate(x,o.y??r,z))
}

/** Darkens what is tucked away, as a painter would: a coarse grid of the model, a few short feelers from every corner. */
export function shade(list:G[]){
 const bb=new T.Box3(),t=new T.Vector3();for(const g of list){g.computeBoundingBox();bb.union(g.boundingBox!)}
 bb.getSize(t);const big=Math.max(t.x,t.y,t.z),e=Math.max(.022,big/64);if(e>.34)return
 const o=[bb.min.x-e*2,bb.min.y-e*2,bb.min.z-e*2],nx=Math.ceil(t.x/e)+5,ny=Math.ceil(t.y/e)+5,nz=Math.ceil(t.z/e)+5,full=new Uint8Array(nx*ny*nz)
 const floor=bb.min.y+e*.3
 for(const g of list){
  const p=g.attributes.position.array as Float32Array
  for(let i=0;i<p.length;i+=9){
   const ux=p[i+3]-p[i],uy=p[i+4]-p[i+1],uz=p[i+5]-p[i+2],vx=p[i+6]-p[i],vy=p[i+7]-p[i+1],vz=p[i+8]-p[i+2]
   const a=Math.max(1,Math.ceil(Math.hypot(ux,uy,uz)/e*1.3)),b=Math.max(1,Math.ceil(Math.hypot(vx,vy,vz)/e*1.3))
   for(let j=0;j<=a;j++)for(let k=0;k/b<=1-j/a+1e-6;k++){const s=j/a,q=k/b;full[Math.floor((p[i]+ux*s+vx*q-o[0])/e)+nx*(Math.floor((p[i+1]+uy*s+vy*q-o[1])/e)+ny*Math.floor((p[i+2]+uz*s+vz*q-o[2])/e))]=1}
  }
 }
 const D:P[]=[];for(let i=0;i<22;i++){const y=1-(i+.5)/11,r=Math.sqrt(1-y*y),a=i*2.39996;D.push([Math.cos(a)*r,y,Math.sin(a)*r])}
 const memo=new Map<string,number>()
 for(const g of list){
  const p=g.attributes.position.array as Float32Array,c=g.attributes.color?.array as Float32Array|undefined;if(!c)continue
  for(let i=0;i<p.length;i+=9){
   const ux=p[i+3]-p[i],uy=p[i+4]-p[i+1],uz=p[i+5]-p[i+2],vx=p[i+6]-p[i],vy=p[i+7]-p[i+1],vz=p[i+8]-p[i+2]
   let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l
   const mx=(p[i]+p[i+3]+p[i+6])/3,my=(p[i+1]+p[i+4]+p[i+7])/3,mz=(p[i+2]+p[i+5]+p[i+8])/3
   for(let k=0;k<9;k+=3){
    // A step in from the corner, so a neighbour that only touches the edge does not blacken the face.
    const X=p[i+k]*.82+mx*.18+x*e*1.6,Y=p[i+k+1]*.82+my*.18+y*e*1.6,Z=p[i+k+2]*.82+mz*.18+z*e*1.6,id=`${X/e*2|0},${Y/e*2|0},${Z/e*2|0},${x*4|0},${y*4|0},${z*4|0}`
    let f=memo.get(id)
    if(f===undefined){
     let hit=0,sum=0
     for(const d of D){const w=d[0]*x+d[1]*y+d[2]*z;if(w<.15)continue;sum+=w
      for(let q=1;q<9;q++){const s=q*e*1.15,b=Y+d[1]*s;if(b<floor){hit+=w*(1-q/11);break}
       const ix=Math.floor((X+d[0]*s-o[0])/e),iy=Math.floor((b-o[1])/e),iz=Math.floor((Z+d[2]*s-o[2])/e);if(ix<0||iy<0||iz<0||ix>=nx||iy>=ny||iz>=nz)break
       if(full[ix+nx*(iy+ny*iz)]){hit+=w*(1-q/11);break}}}
     f=1-.62*Math.max(0,hit/sum-.12);memo.set(id,f)
    }
    c[i+k]*=f;c[i+k+1]*=f*.99+.01;c[i+k+2]*=f*.96+.04
   }
  }
 }
}

/** The model and a lighter twin for a distance: without the parts too fine to see from there. */
export function twin(list:G[],fine=.15):G[][]{
 const t=new T.Vector3()
 return [list,list.filter(g=>{g.computeBoundingBox();g.boundingBox!.getSize(t);const d=[t.x,t.y,t.z].sort((a,b)=>a-b);return d[1]>fine||d[2]>1.2&&d[1]>.055}).map(g=>g.clone())]
}
/** One geometry of a finished model: places, facets and colours, nothing else. */
export const bare=(list:T.BufferGeometry[])=>mergeGeometries(list.map(x=>{const q=x.index?x.toNonIndexed():x;for(const k of Object.keys(q.attributes))if(!['position','normal','color'].includes(k))q.deleteAttribute(k);return q}))!
