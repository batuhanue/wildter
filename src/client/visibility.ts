import * as T from 'three'
import type {Block} from '../world.ts'

export type Profile='baseline'|'spatial'|'fog-test'|'fog-baseline'
export function cells(trees:Block[],size=32){
 const groups=new Map<string,{bounds:T.Box3,indices:number[]}>()
 for(const [i,{x,y,z,w,h,d}] of trees.entries()){
  const key=Math.floor(x/size)+','+Math.floor(z/size)
  let cell=groups.get(key)
  if(!cell){cell={bounds:new T.Box3(),indices:[]};groups.set(key,cell)}
  // The trunk covers the full height. The crown extends five trunk widths.
  cell.bounds.expandByPoint(new T.Vector3(x-w*2.5,y-h/2,z-d*2.5))
  cell.bounds.expandByPoint(new T.Vector3(x+w*2.5,y+h/2,z+d*2.5))
  cell.indices.push(i)
 }
 return Array.from(groups.values())
}

// FogExp2 uses view depth. The nearest box corner must have <=0.5% transmission.
export function fogDepth(density:number){
 return density>0?Math.sqrt(-Math.log(.005))/density:Infinity
}
export function foliage(trees:Block[],meshes:T.InstancedMesh[]){
 const regions=cells(trees)
 const source=meshes.map(m=>m.instanceMatrix.array.slice())
 const projection=new T.Matrix4(),eye=new T.Frustum()
 const near=new T.Plane(),corner=new T.Vector3()
 const active=new Uint8Array(trees.length)
 const bits=new Uint8Array(regions.length)
 const stats={regions:regions.length,front:0,shadowOnly:0,fogged:0,submitted:trees.length,uploads:0}
 for(const m of meshes){
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // Each instance stays in its original world bounds even after compaction.
  m.computeBoundingSphere()
 }
 function update(camera:T.PerspectiveCamera,sun:T.DirectionalLight,density:number){
  camera.updateMatrixWorld()
  eye.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  sun.updateMatrixWorld()
  sun.target.updateMatrixWorld()
  sun.shadow.updateMatrices(sun)
  const light=sun.shadow.getFrustum()
  near.setComponents(0,0,-1,0).applyMatrix4(camera.matrixWorld)
  const n=near.normal,limit=fogDepth(density)
  let dirty=stats.uploads===0
  stats.front=stats.shadowOnly=stats.fogged=0
  for(let i=0;i<regions.length;i++){
   const {bounds:b,indices}=regions[i]
   const inView=eye.intersectsBox(b)
   corner.set(n.x>=0?b.min.x:b.max.x,n.y>=0?b.min.y:b.max.y,n.z>=0?b.min.z:b.max.z)
   const hidden=inView&&near.distanceToPoint(corner)>limit
   const visible=inView&&!hidden
   const cast=!visible&&light.intersectsBox(b)
   if(hidden)stats.fogged+=indices.length
   if(visible)stats.front+=indices.length
   if(cast)stats.shadowOnly+=indices.length
   const bit=visible||cast?1:0
   if(bits[i]!==bit){bits[i]=bit;dirty=true}
  }
  if(!dirty)return
  // Preserve original instance order at touching or overlapping silhouettes.
  for(let i=0;i<regions.length;i++)for(const j of regions[i].indices)active[j]=bits[i]
  let count=0
  for(let index=0;index<active.length;index++){
   if(active[index]){
    for(let j=0;j<meshes.length;j++){
     const dest=meshes[j].instanceMatrix.array,src=source[j]
     for(let k=0;k<16;k++)dest[count*16+k]=src[index*16+k]
    }
    count++
   }
  }
  for(const m of meshes){
   m.count=count
   m.instanceMatrix.needsUpdate=true
  }
  stats.submitted=count
  stats.uploads++
 }
 return {stats,update}
}
