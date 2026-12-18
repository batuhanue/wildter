import {test} from 'node:test'
import assert from 'node:assert/strict'
import {useValley} from '../src/valley.ts'
import {buildWorld} from '../src/world.ts'
import {roadSamples,gridHeight,chunkGeometry,roadMesh} from '../src/client/roadMesh.ts'

useValley(true)
const world=buildWorld()
const ground=gridHeight(world.verts)

test('road relief mesh sits on the physics grid and covers every road',()=>{
 const n=Math.round(Math.sqrt(world.verts.length/3))
 for(const k of [0,77,n*40+13,n*n-1])assert.ok(Math.abs(ground(world.verts[3*k],world.verts[3*k+2])-world.verts[3*k+1])<1e-4)
 const picks=[]
 for(const [x,z] of [[0,-40],[0,-108],[-106,0],[40,-3-5*Math.sin(40/21)],[-50,-44-3*Math.sin(-50/16)],[106,0],[0,108]])
  assert.ok(roadSamples(x,z,picks)>.95,`road at ${x},${z}`)
 assert.equal(roadSamples(-30,20,picks),0)
 for(const set of picks)for(const p of set)assert.ok(p.u>0&&p.u<1)
})

test('road chunks fade their relief into the ground at the shoulders',()=>{
 const flat=()=>.04
 let chunks=0,tris=0,edge=0
 const t=performance.now()
 for(let j=-10;j<10;j++)for(let i=-10;i<10;i++){
  const g=chunkGeometry(i,j,ground,flat)
  if(!g)continue
  chunks++;tris+=g.index.count/3
  const p=g.getAttribute('position')
  for(let k=0;k<p.count;k++){
   const x=p.getX(k),z=p.getZ(k),w=roadSamples(x,z,[])
   if(w===0){edge++;assert.ok(Math.abs(p.getY(k)-ground(x,z))<1e-4)}
  }
 }
 console.log('road chunks',chunks,'triangles',tris,'ms',Math.round(performance.now()-t))
 assert.ok(chunks>60&&edge>0&&tris<2.5e6)
 assert.equal(roadMesh.step,.3)
})
