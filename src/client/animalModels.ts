import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {beam,V} from './procedural.ts'
import {Facets} from './campModels.ts'
import type {Kind} from '../simulation/herds.ts'

// Cow, sheep, reindeer and crow in flat facets. The uv channel says what moves: 1 body, 2 head and neck,
// 3 and 3.5 the two pairs of legs (herdView.ts, godot/shaders/beast.gdshaderinc), 4 a wing.
type G=T.BufferGeometry
type P=[number,number,number]
type Ring=[number,number,number,number]
/** Where legs and neck turn: hip height, front and back leg z, neck y and z, how far the head goes down. */
export const JOINT:Record<Kind,[number,number,number,number,number,number]>={
 cow:[.78,.55,-.62,1.18,.72,1.15],sheep:[.4,.27,-.3,.72,.36,1.2],reindeer:[.86,.4,-.58,1.08,.46,1.75]
}
const part=(g:G,k:number)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,uv=new Float32Array(n*2);for(let i=0;i<n;i++)uv[i*2]=k;g.setAttribute('uv',new T.BufferAttribute(uv,2));if(!g.attributes.normal)g.computeVertexNormals();return g}
function tube(f:Facets,r:Ring[],shade:(ring:number,side:number)=>number,sides=8){
 const at=(k:number,i:number):P=>{const a=(i%sides)/sides*Math.PI*2+Math.PI/sides,[y,z,w,h]=r[k];return [Math.cos(a)*w,y+Math.sin(a)*h,z]}
 for(let k=0;k+1<r.length;k++)for(let i=0;i<sides;i++)f.quad(at(k,i),at(k,i+1),at(k+1,i+1),at(k+1,i),shade(k,i),.07)
 for(const [k,o] of [[0,1],[r.length-1,0]] as const)for(let i=1;i<sides-1;i++)o?f.tri(at(k,0),at(k,i+1),at(k,i),shade(k,1),.05):f.tri(at(k,0),at(k,i),at(k,i+1),shade(k,1),.05)
}
function legs(kind:Kind,x:number,t:number,top:number,low:number){
 const [hip,zf,zb]=JOINT[kind],out:G[]=[]
 for(const [s,z,k] of [[-1,zf,3],[1,zf,3.5],[-1,zb,3.5],[1,zb,3]])out.push(part(beam(V(s*x,hip+.08,z),V(s*x*1.03,hip*.48,z-(z<0?.05:0)),t,top),k),part(beam(V(s*x*1.03,hip*.5,z-(z<0?.05:0)),V(s*x*1.03,0,z),t*.62,low),k))
 return out
}
const ears=(x:number,y:number,z:number,l:number,hex:number)=>[-1,1].map(s=>part(beam(V(s*x,y,z),V(s*(x+l),y-.02,z-.04),l*.45,hex),2))
function cow(){
 const b=new Facets(41),h=new Facets(42),DARK=0x4b382b,WHITE=0xd9cfbd,PINK=0xb58d7b,patch=[1,1,0,1,1,1,0,0,1,0,1,1,1,1,0,1,1,0,1,1,1,0,1,1,0,1,1,1,1,1,0,1]
 tube(b,[[1.12,-.98,.16,.22],[1.1,-.86,.29,.33],[1.06,-.35,.35,.4],[1.04,.15,.36,.41],[1.08,.6,.28,.36],[1.13,.86,.17,.24]],(k,i)=>i===5||i===6?WHITE:patch[(k*8+i)%32]?DARK:WHITE)
 tube(h,[[1.16,.72,.15,.22],[1.3,1.02,.12,.17]],()=>DARK,6)
 tube(h,[[1.4,.94,.115,.13],[1.36,1.12,.125,.14],[1.24,1.36,.085,.1],[1.19,1.47,.075,.075]],k=>k===3?PINK:k===2?WHITE:DARK,6)
 const g=[part(b.done(),1),part(h.done(),2),...legs('cow',.21,.15,DARK,WHITE),...ears(.1,1.43,.98,.17,DARK)]
 for(const s of [-1,1])g.push(part(beam(V(s*.07,1.5,.98),V(s*.2,1.58,1),.035,0xcfc3a8),2),part(beam(V(s*.2,1.58,1),V(s*.21,1.68,1.04),.026,0x8c7f68),2))
 const u=new Facets(43);tube(u,[[.72,-.55,.12,.1],[.7,-.3,.13,.12]],()=>PINK,6);g.push(part(u.done(),1),part(beam(V(0,1.25,-1),V(0,.6,-1.08),.045,DARK),1),part(beam(V(0,.62,-1.08),V(0,.44,-1.08),.08,WHITE),1))
 // A bell on a strap: heard before it is seen.
 g.push(part(beam(V(0,1.02,1),V(0,.92,1.01),.09,0xa8894a),2))
 return g
}
function sheep(){
 const b=new Facets(51),h=new Facets(52),WOOL=[0xcfc6b2,0xc2b8a3,0xd8d0be],FACE=0x3f3a35
 tube(b,[[.66,-.47,.14,.16],[.65,-.38,.26,.26],[.65,-.1,.31,.31],[.65,.18,.3,.3],[.68,.4,.2,.22],[.72,.47,.12,.14]],(k,i)=>WOOL[(k*3+i)%3])
 tube(h,[[.7,.36,.12,.14],[.82,.54,.09,.11]],()=>WOOL[1],6);tube(h,[[.88,.5,.075,.09],[.86,.6,.08,.09],[.77,.76,.045,.05]],()=>FACE,6)
 return [part(b.done(),1),part(h.done(),2),...legs('sheep',.13,.1,FACE,FACE),...ears(.06,.9,.53,.12,FACE)]
}
function reindeer(){
 const b=new Facets(78),h=new Facets(79),COAT=0x8d7c68,PALE=0xcdc3b0,DARK=0x54473b,HORN=0xa08a6c
 tube(b,[[1.02,-.78,.1,.13],[1,-.66,.21,.25],[.98,-.25,.25,.29],[.98,.2,.24,.3],[1.05,.52,.17,.24]],(_,i)=>i===5||i===6?PALE:COAT)
 tube(h,[[1.08,.4,.14,.2],[1.3,.68,.11,.16],[1.48,.84,.09,.12]],()=>PALE,6);tube(h,[[1.53,.78,.085,.1],[1.5,.98,.075,.08],[1.4,1.2,.045,.05]],()=>DARK,6)
 const g=[part(b.done(),1),part(h.done(),2),...legs('reindeer',.13,.1,COAT,DARK),part(beam(V(0,1.12,-.76),V(0,.98,-.86),.09,PALE),1),...ears(.06,1.58,.8,.12,COAT)]
 for(const s of [-1,1]){
  const at=(x:number,y:number,z:number)=>V(s*(.05+x),1.6+y,.8+z-y*.5),a=at(.16,.22,-.16),q=at(.27,.5,-.12)
  for(const [u,v,t] of [[at(0,0,0),a,.035],[a,q,.03],[q,at(.2,.76,.05),.026],[a,at(.1,.3,.12),.024],[q,at(.32,.66,-.26),.022],[q,at(.34,.6,.06),.02],[at(.02,.04,-.02),at(.03,.12,.22),.026]] as [T.Vector3,T.Vector3,number][])g.push(part(beam(u,v,t,HORN),2))
 }
 return g
}
const strip=(l:G[])=>mergeGeometries(l.map(g=>{for(const k of Object.keys(g.attributes))if(!['position','normal','color','uv'].includes(k))g.deleteAttribute(k);return g}))!
export const beasts:Record<Kind,()=>G>={cow:()=>strip(cow()),sheep:()=>strip(sheep()),reindeer:()=>strip(reindeer())}
/** A crow, wings spread; v of the uv is how far out along the wing. */
export function crow(){
 const f=new Facets(61),K=0x23252a,w=new Facets(62),D=0x1b1d21
 tube(f,[[.02,-.3,.075,.01],[.05,-.14,.05,.045],[.07,.02,.065,.07],[.12,.14,.05,.05],[.12,.2,.035,.035],[.105,.29,.008,.012]],k=>k>3?0x34343a:K,6)
 for(const s of [-1,1]){const a:P=[s*.04,.1,.09],b:P=[s*.04,.09,-.12],c:P=[s*.3,.1,.1],d:P=[s*.3,.09,-.11],e:P=[s*.55,.09,-.04];w.cloth(a,b,d,K,D);w.cloth(a,d,c,K,D);w.cloth(c,d,e,K,D)}
 const wing=part(w.done(),4),p=wing.attributes.position,uv=wing.attributes.uv;for(let i=0;i<p.count;i++)uv.setY(i,Math.max(0,Math.abs(p.getX(i))-.04))
 return strip([part(f.done(),1),wing])
}
