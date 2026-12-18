/// <reference types="vite/client" />
import * as T from 'three'
import TerrainWorker from './generate.worker.ts?worker&inline'
import {terrainUV} from './landscape.ts'
import {valley} from '../valley.ts'
import {layout,type Job,type Reply} from './tiles.ts'

const cap=36
const record=(a:number[],n:number)=>{if(a.length>=256)a.shift();a.push(n)}
export function streamTerrain(scene:T.Scene,backup:T.Mesh,grid:Float32Array){
 const material=valley?(backup.material as T.MeshStandardMaterial):new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})
 const slots=layout().map(tile=>{
  const bounds=new T.Box3()
  const p=new T.Vector3()
  const stride=Math.sqrt(grid.length/3)
  for(let z=tile.z0;z<=tile.z1;z++)for(let x=tile.x0;x<=tile.x1;x++)
   bounds.expandByPoint(p.fromArray(grid,3*(z*stride+x)))
  return {tile,bounds:bounds.expandByScalar(.001),mesh:null as T.Mesh|null,epoch:0,requested:0,
   want:false,visible:false,last:0,rank:0}
 })
 const stats={resident:0,peak:0,bytes:0,queued:0,ready:0,created:0,disposed:0,stale:0,
  fallback:0,failures:0,frames:0,peakCpu:0,visible:0,lookahead:0,buildMs:[] as number[],
  prepareMs:[] as number[],readyMs:[] as number[]}
 const frustum=new T.Frustum(),matrix=new T.Matrix4(),ahead=new T.Vector3()
 const ready:Reply[]=[]
 let worker:Worker|undefined,busy:Job|undefined,closed=false,latency=.3
 const release=(s:typeof slots[number])=>{
  if(!s.mesh)return
  const g=s.mesh.geometry
  stats.bytes-=g.attributes.position.array.byteLength+g.attributes.color.array.byteLength+g.attributes.normal.array.byteLength
  scene.remove(s.mesh);g.dispose();s.mesh=null
  stats.disposed++;stats.resident--
 }
 function stop(){
  worker?.terminate();worker=undefined;busy=undefined;ready.length=0
  for(const s of slots)release(s)
  backup.visible=true
  stats.ready=stats.queued=0
 }
 function failure(){if(!closed){stats.failures++;stop()}}
 try{
  worker=new TerrainWorker()
  worker.onerror=failure
  worker.onmessageerror=failure
  worker.onmessage=({data}:MessageEvent<Reply>)=>{
   if(closed||!worker)return
   busy=undefined
   const s=slots.find(s=>s.tile.key===data.tile.key)
   if(!s?.want||s.epoch!==data.epoch){stats.stale++;return}
   ready.push(data);record(stats.buildMs,data.ms)
   stats.peakCpu=Math.max(stats.peakCpu,ready.length)
  }
 }catch{failure()}
 function update(camera:T.PerspectiveCamera,center:T.Vector3,velocity:{x:number,z:number}){
  if(!worker||closed)return
  stats.frames++
  const now=performance.now()
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const speed=Math.hypot(velocity.x,velocity.z)
  const distance=speed*(latency+.5)+speed*speed/10
  stats.lookahead=distance
  ahead.set(velocity.x,0,velocity.z).normalize().multiplyScalar(distance).add(center)
  for(const s of slots){
   const d=s.bounds.distanceToPoint(center),forward=s.bounds.distanceToPoint(ahead)
   s.visible=frustum.intersectsBox(s.bounds)
   const wanted=s.visible||d<110||forward<95
   if(s.want!==wanted){
    s.epoch++
    if(wanted)s.requested=now
    s.want=wanted
   }
   s.rank=(s.visible?0:500)+Math.min(d,forward)
   if(wanted)s.last=now
   else if(d>150&&now-s.last>2000)release(s)
  }
  // A reply can become obsolete between the worker event and this frame.
  const start=performance.now()
  let made=0
  while(ready.length&&made<4&&performance.now()-start<3.5){
   const r=ready.shift()!,s=slots.find(x=>x.tile.key===r.tile.key)!
   if(!s.want||s.epoch!==r.epoch||s.mesh){stats.stale++;continue}
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(r.position,3))
   if(valley)terrainUV(g)
   g.setAttribute('color',new T.BufferAttribute(r.color,3))
   // Shadow normalBias reads vertex normals even with flat shaded lighting.
   g.computeVertexNormals()
   g.boundingBox=s.bounds
   g.boundingSphere=s.bounds.getBoundingSphere(new T.Sphere())
   s.mesh=new T.Mesh(g,material);s.mesh.receiveShadow=true
   s.mesh.name=s.tile.key;scene.add(s.mesh)
   stats.bytes+=r.position.byteLength+r.color.byteLength+g.attributes.normal.array.byteLength
   stats.created++;stats.resident++;made++
   record(stats.readyMs,performance.now()-s.requested)
   if(stats.created%8===0){
    const a=stats.readyMs.slice().sort((x,y)=>x-y)
    latency=a[Math.ceil(a.length*.95)-1]/1000
   }
  }
  if(made)record(stats.prepareMs,performance.now()-start)
  const queue=slots.filter(s=>s.want&&!s.mesh&&!ready.some(r=>r.tile.key===s.tile.key))
  queue.sort((a,b)=>a.rank-b.rank)
  if(!busy&&queue.length&&ready.length<3&&stats.resident+ready.length<cap){
   const s=queue[0]
   busy={tile:s.tile,epoch:s.epoch}
   worker.postMessage({...busy,valley})
  }
  stats.queued=queue.length;stats.ready=ready.length
  stats.peak=Math.max(stats.peak,stats.resident)
  backup.visible=slots.some(s=>s.visible&&!s.mesh)
  if(!valley)material.visible=!backup.visible
  if(backup.visible)stats.fallback++
  stats.visible=0
  for(const s of slots)if(s.mesh){
   s.mesh.visible=!backup.visible&&s.visible
   if(s.visible)stats.visible++
  }
 }
 function dispose(){closed=true;stop();if(!valley)material.dispose()}
 return {stats,update,dispose}
}
