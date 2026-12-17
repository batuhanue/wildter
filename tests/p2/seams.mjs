import R from '@dimforge/rapier3d-compat'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {axis,layout,generate} from '../../src/client/tiles.ts'
import {height,buildWorld} from '../../src/world.ts'
import {config} from '../../src/simulation/core.ts'
import {distribution} from '../g1/stats.mjs'
await R.init()
const {verts,idx}=buildWorld()
const w=new R.World({x:0,y:-9.81,z:0})
w.createCollider(R.ColliderDesc.trimesh(verts,idx))
w.step()
for(const size of [32,64,128]){
 const tiles=layout(size),coverage=new Uint8Array(config.grid**2)
 const keys=new Set(),times=[],edges=[0,0,0,0]
 const hashes=new Map()
 let worst=0,analytic=0,rays=0,totalBytes=0,largest=0
 const digest=({position,color})=>createHash('sha256').update(position).update(color).digest('hex')
 for(const tile of tiles){
  assert(!keys.has(tile.key))
  keys.add(tile.key)
  const start=performance.now()
  const data=generate(tile)
  times.push(performance.now()-start)
  const bytes=data.position.byteLength+data.color.byteLength
  totalBytes+=bytes;largest=Math.max(largest,bytes)
  hashes.set(tile.key,digest(data))
  let k=0
  for(let j=tile.z0;j<tile.z1;j++)for(let i=tile.x0;i<tile.x1;i++){
   const cell=j*config.grid+i
   coverage[cell]++
   for(let a=0;a<6;a++)for(let b=0;b<3;b++)
    assert.equal(data.position[k++],verts[3*idx[cell*6+a]+b])
  }
  // Sample midpoints on both sides of each shared edge. Only the terrain
  // collider is in this world, so a tree or track fixture cannot mask the ray.
  for(const [side,index] of [tile.x0,tile.x1,tile.z0,tile.z1].entries()){
   if(!index||index===config.grid)continue
   const vertical=side<2
   for(let i=vertical?tile.z0:tile.x0;i<(vertical?tile.z1:tile.x1);i++){
    const p=3*(vertical?i*(config.grid+1)+index:index*(config.grid+1)+i)
    const q=p+(vertical?3*(config.grid+1):3)
    const mid=a=>(verts[p+a]+verts[q+a])/2
    const x=mid(0),z=mid(2)
    const hit=w.castRay(new R.Ray({x,y:100,z},{x:0,y:-1,z:0}),200,true)
    assert(hit,'missing terrain ray')
    worst=Math.max(worst,Math.abs(100-hit.timeOfImpact-mid(1)))
    analytic=Math.max(analytic,Math.abs(height(x,z)-mid(1)))
    rays++;edges[side]++
   }
  }
 }
 for(const tile of tiles.reverse())assert.equal(digest(generate(tile)),hashes.get(tile.key))
 assert(coverage.every(n=>n===1)&&edges.every(n=>n>0))
 assert(worst<.001)
 console.log('P2seams',JSON.stringify({size,count:tiles.length,rays,edges,worst,analytic,totalBytes,largest,generateMs:distribution(times)}))
}
w.free()
