import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {seedRandom} from '../world.ts'
import {townModels} from './townModels.ts'
import {houses} from './houses.ts'
import {alpine} from './alpine.ts'
import {village} from './village.ts'
import {flora} from './flora.ts'
import {campModels} from './campModels.ts'
import {campsiteModels} from './campsiteModels.ts'
import {machines} from './machines.ts'
import {yard} from './yard.ts'
import {fresh,shade} from './craft.ts'

// Procedural models for the valley props, built in code so they cost no download and match
// their placement boxes exactly. Each model returns its parts already normalised to the unit
// box (x, z centred in [-.5, .5], y in [0, 1]); landscape.ts scales them per instance.
// Parts share one vertex-coloured PBR material unless they need a texture (leaf cards).

type Part=T.BufferGeometry
const col=new T.Color()
export function paint(g:Part,hex:number,vary=.06,seed=1,endGrain?:number){
 g=g.index?g:g
 const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),rng=seedRandom(seed)
 for(let i=0;i<p.count;i++){
  col.setHex(endGrain!==undefined&&Math.abs(n.getX(i))>.9?endGrain:hex)
  const k=1+(rng()-.5)*2*vary
  c[i*3]=col.r*k;c[i*3+1]=col.g*k;c[i*3+2]=col.b*k
 }
 g.setAttribute('color',new T.BufferAttribute(c,3))
 if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2))
 return g
}
let seed=1
export const box=(w:number,h:number,d:number,x:number,y:number,z:number,hex:number,vary=.06)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),hex,vary,seed++)
// Cylinder along +Y unless rotated by the caller.
export const cyl=(rt:number,rb:number,h:number,seg:number,hex:number,vary=.05,endGrain?:number)=>paint(new T.CylinderGeometry(rt,rb,h,seg),hex,vary,seed++,endGrain)
// A box stretched between two points (beams, braces).
export function beam(a:T.Vector3,b:T.Vector3,t:number,hex:number){
 const d=new T.Vector3().subVectors(b,a),l=d.length()
 const g=new T.BoxGeometry(t,l,t)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
 g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
 return paint(g,hex,.05,seed++)
}
/** Cloth that the wind moves (fade.ts): seen from both sides, `k` says how far a point swings. */
export function loose(g:Part,hex:number,k:(x:number,y:number,z:number)=>number,dye:(g:Part)=>Part=g=>paint(g,hex,.05,4)){
 g=g.index?g.toNonIndexed():g
 const p=g.attributes.position,uv=new Float32Array(p.count*4),q=g.clone(),n=p.count
 for(const a of ['position','normal','uv'])for(let i=0;i<n;i+=3){const t=q.attributes[a] as T.BufferAttribute,s=t.itemSize;for(let j=0;j<s;j++){const x=t.array[(i+1)*s+j];t.array[(i+1)*s+j]=t.array[(i+2)*s+j];t.array[(i+2)*s+j]=x}}
 const m=q.attributes.normal;for(let i=0;i<n;i++)m.setXYZ(i,-m.getX(i),-m.getY(i),-m.getZ(i))
 const out=mergeGeometries([g,q])!,o=out.attributes.position;for(let i=0;i<n*2;i++)uv[i*2]=4+Math.max(0,k(o.getX(i),o.getY(i),o.getZ(i)))
 const d=dye(out);d.setAttribute('uv',new T.BufferAttribute(uv,2));return d
}
export const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)

// Shared materials: wood/steel/paint all come from vertex colours.
let shared:T.MeshStandardMaterial|undefined
export const surface=()=>shared??=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0})

/** Real size of what was built last, to hold against PROP_SIZE (tools). */
export const built=new Map<string,number[]>()
function normalise(parts:Part[][],id:string,soft:boolean){
 // All parts of a model share one frame: fit the union box onto the unit box.
 const all=parts.flat(),bb=new T.Box3()
 for(const g of all){g.computeBoundingBox();bb.union(g.boundingBox!)}
 const c=bb.getCenter(new T.Vector3()),s=bb.getSize(new T.Vector3())
 built.set(id,s.toArray())
 const whole=parts.map(list=>{const g=mergeGeometries(list.map(x=>x.index?x.toNonIndexed():x))!;list.forEach(x=>x.dispose());return g})
 if(soft)shade(whole)
 return whole.map(g=>{
  g.translate(-c.x,-bb.min.y,-c.z);g.scale(1/s.x,1/s.y,1/s.z)
  g.computeBoundingBox();g.computeBoundingSphere()
  return g
 })
}

const WOOD=0x80654a,OLD_WOOD=0x7a6d5e,STEEL=0x9aa0a4
const models:Record<string,()=>Part[][]>={
 radio_mast(){
  const p:Part[]=[],h=41.2,r=.62,legs=[0,1,2].map(i=>[Math.cos(i*2.094)*r,Math.sin(i*2.094)*r])
  const band=(y:number)=>Math.floor(y/6.9)%2?0xf2f1ec:0xd2362c
  for(const [x,z] of legs)for(let y=0;y<h;y+=6.9)p.push(beam(V(x,y,z),V(x,Math.min(h,y+6.9),z),.09,band(y)))
  for(let y=0;y<h-1;y+=1.6){
   for(let i=0;i<3;i++){
    const [ax,az]=legs[i],[bx,bz]=legs[(i+1)%3]
    p.push(beam(V(ax,y,az),V(bx,y+1.6,bz),.035,band(y)),beam(V(ax,y+1.6,az),V(bx,y+1.6,bz),.04,band(y)))
   }
  }
  p.push(box(4.2,.3,4.2,0,.15,0,0x9b9c98,.05))
  p.push(box(.5,.5,.5,0,h+.25,0,0x3a3a3a,.02))
  for(const [y,dir] of [[30,0],[30,2.09],[30,4.19]] as const)p.push(box(.8,.5,.12,Math.cos(dir)*.9,y,Math.sin(dir)*.9,0xe8e8e8,.02))
  return [p]
 }
}

export const procedural:Record<string,()=>T.Mesh[]>={}
for(const [id,build] of Object.entries({...models,...townModels,...houses,...alpine,...village,...flora,...campModels,...campsiteModels,...machines,...yard})){
 procedural[id]=()=>{
  seed=1;fresh()
  const geos=normalise(build(),id,!(id in flora)&&!id.startsWith('crop_'))
  return geos.map(g=>new T.Mesh(g,surface().clone()))
 }
}
