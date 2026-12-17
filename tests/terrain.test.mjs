import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {materials,scenarios,sampleTerrain} from '../src/simulation/terrain.ts'
import {roadX,surfaceAt,surfaces,buildWorld} from '../src/world.ts'
await R.init()

test('T1 seven profiles, deterministic wetness, independent water depth',()=>{
 assert.deepEqual(Object.keys(materials).sort(),Object.keys(surfaces).sort())
 const seen=new Set()
 for(let x=-150;x<=150;x+=5)for(let z=-150;z<=150;z+=5){
  const kind=surfaceAt(x,z),m=materials[kind]
  seen.add(kind)
  const dry=sampleTerrain(x,z)
  assert.equal(dry.kind,kind)
  assert.equal(dry.predictedGrip,surfaces[kind].grip)
  assert.equal(m.rollingResistance,surfaces[kind].drag)
  for(const scenario of Object.keys(scenarios)){
   const s=sampleTerrain(x,z,scenario)
   assert.equal(s.waterDepth,dry.waterDepth)
   assert.equal(s.wetness,s.waterDepth>0?1:scenarios[scenario])
   assert(Math.abs(Math.hypot(...Object.values(s.normal))-1)<1e-10&&s.normal.y>0)
   assert(s.predictedGrip>=m.wetGrip&&s.predictedGrip<=m.dryGrip)
  }
 }
 assert.equal(seen.size,7)
 assert(sampleTerrain(65,55).waterDepth>0)
 assert.equal(sampleTerrain(30,-128,'wet').waterDepth,0)
 for(const bad of [NaN,Infinity,151])assert.throws(()=>sampleTerrain(bad,0),RangeError)
 for(const bad of ['storm','__proto__'])assert.throws(()=>sampleTerrain(0,0,bad),RangeError)
 const path=[-30,0,25].map(z=>sampleTerrain(roadX(z),z).kind)
 assert.deepEqual(path,['asphalt','gravel','dirt'])
 console.log('T1grid',JSON.stringify({points:3721,kinds:seen.size,path,lake:sampleTerrain(65,55).waterDepth}))
})

test('T1 mesh sampling follows both triangle halves and signed P2 boundaries',()=>{
 const {verts,idx}=buildWorld()
 const world=new R.World({x:0,y:-9.81,z:0})
 try{
  world.createCollider(R.ColliderDesc.trimesh(verts,idx))
  world.step()
  let max=0,n=0
  for(const k of [-128,-64,0,64,128])for(const side of [-.03,.03])
   for(let a=-149.7;a<150;a+=3.2)for(const [x,z] of [[k+side,a],[a,k+side]]){
    const hit=world.castRay(new R.Ray({x,y:75,z},{x:0,y:-1,z:0}),150,true)
    assert(hit)
    max=Math.max(max,Math.abs(sampleTerrain(x,z).height-(75-hit.timeOfImpact)))
    n++
   }
  console.log('T1rays',JSON.stringify({n,max}))
  assert(max<.001)
 }finally{world.free()}
})

test('T1 split asphalt / mud, no stale wheel sample on loss or reset',()=>{
 const g=new Game()
 try{
  g.select(0)
  g.reset({x:56.25,y:1.35,z:-128})
  const samples=[]
  for(const scenario of Object.keys(scenarios)){
   g.drive.scenario=scenario
   for(let i=0;i<90;i++){
    g.step({})
    if(i<60)continue
    const wheels=g.telemetry().wheels
    assert.deepEqual(wheels.map(w=>w.terrain?.kind),['mud','asphalt','mud','asphalt'])
    for(const w of wheels){
     assert.equal(w.terrain.height,w.point.y)
     assert.equal(w.terrain.wetness,scenarios[scenario])
     assert.equal(w.grip,surfaces[w.terrain.kind].grip)
     assert.equal(w.terrain.predictedGrip,sampleTerrain(w.point.x,w.point.z,scenario).predictedGrip)
    }
   }
   samples.push(g.drive.wheels.map(w=>w.terrain.predictedGrip))
  }
  assert(samples[0].every((v,i)=>v>samples[1][i]&&samples[1][i]>samples[2][i]))
  console.log('T1split',JSON.stringify({samples}))
  g.chassis.setTranslation({x:56.25,y:8,z:-128},true)
  g.step({})
  assert(g.drive.wheels.every(w=>!w.contact&&w.terrain===null))
  g.reset()
  assert(g.drive.wheels.every(w=>w.terrain===null))
  assert.equal(g.drive.scenario,'wet')
 }finally{g.dispose()}
})
