import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {createHash} from 'node:crypto'
import {Game as Base} from '../../.t1-base/src/simulation/game.ts'
import {Game} from '../../src/simulation/game.ts'
import {FixedClock} from '../../src/simulation/core.ts'
await R.init()
function trace(C,lane,scenario,fps,turn){
 const g=new C(),clock=new FixedClock(),hash=createHash('sha256')
 try{
  if(C===Game)g.drive.tractionEnabled=false
  g.select(lane)
  if(C===Game)g.drive.scenario=scenario
  for(let i=0;i<90;i++)g.step({})
  g.chassis.setLinvel({x:0,y:0,z:25/3.6},true)
  const start=g.chassis.translation()
  let grip
  for(let frame=0;frame<fps*2;frame++)clock.advance(1/fps,()=>{
   g.step(turn?{steer:.22,throttle:.32}:{brake:1})
   const t=g.telemetry()
   if(clock.tick===1)grip=t.wheels[0].terrain?.predictedGrip
   const state=[t.position,g.chassis.rotation(),g.chassis.linvel(),g.chassis.angvel(),
    t.gear,t.rpm,t.wheels.map(({force,brake,load,grip,slip,contact})=>[force,brake,load,grip,slip,contact])]
   hash.update(JSON.stringify(state,(_,v)=>{
    if(typeof v==='number')assert(Number.isFinite(v))
    return v
   }))
  })
  assert.equal(clock.tick,120)
  return {hash:hash.digest('hex'),dz:g.chassis.translation().z-start.z,yaw:g.telemetry().yaw,grip}
 }finally{g.dispose()}
}
for(const lane of [0,2])for(const turn of [false,true]){
 const base=trace(Base,lane,'dry',60,turn)
 const row={lane,turn,...base,grips:[]}
 for(const scenario of ['dry','damp','wet']){
  for(const fps of [30,60,120]){
   const t=trace(Game,lane,scenario,fps,turn)
   assert.equal(t.hash,base.hash)
   if(fps===60)row.grips.push(t.grip)
  }
 }
 assert(row.grips[0]>row.grips[1]&&row.grips[1]>row.grips[2])
 console.log('T1replay',JSON.stringify(row))
}
import {height,roadX} from '../../src/world.ts'

function crossing(C,boundary,scenario){
 const g=new C()
 try{
  if(C===Game)g.drive.tractionEnabled=false
  const x=roadX(boundary),z=boundary-4
  g.reset({x,y:height(x,z)+1.35,z})
  assert(Math.abs(g.chassis.translation().x-x)<.01)
  g.drive.scenario=scenario
  for(let i=0;i<90;i++)g.step({})
  const start=g.resets
  g.chassis.setLinvel({x:0,y:0,z:25/3.6},true)
  const hash=createHash('sha256')
  const times=[-1,-1,-1,-1]
  const [from,to]=boundary===-23?['asphalt','gravel']:['gravel','dirt']
  let peakStep=0,prior=g.drive.wheels.map(w=>w.force)
  for(let tick=0;tick<75;tick++){
   g.step({throttle:.25})
   const w=g.drive.wheels
   for(const [i,wheel] of w.entries()){
    assert(wheel.contact&&Number.isFinite(wheel.force))
    if(tick>0)peakStep=Math.max(peakStep,Math.abs(wheel.force-prior[i]))
    prior[i]=wheel.force
    if(C===Game){
     const kind=wheel.terrain.kind
     if(!tick)assert.equal(kind,from)
     if(kind===to&&times[i]===-1)times[i]=tick
     assert.equal(kind,times[i]===-1?from:to)
    }
   }
   hash.update(JSON.stringify([g.chassis.translation(),g.chassis.rotation(),w.map(w=>w.force)]))
  }
  assert.equal(g.resets,start)
  if(C===Game)assert(times.every(i=>i>0)&&Math.max(...times.slice(0,2))<Math.min(...times.slice(2)))
  return {hash:hash.digest('hex'),times,peakStep}
 }finally{g.dispose()}
}
for(const boundary of [-23,16]){
 const base=crossing(Base,boundary,'dry')
 for(const scenario of ['dry','wet']){
  const result=crossing(Game,boundary,scenario)
  assert.equal(result.hash,base.hash)
  console.log('T1cross',JSON.stringify({boundary,scenario,...result}))
 }
}
function splitStop(C,scenario){
 const g=new C()
 try{
  if(C===Game)g.drive.tractionEnabled=false
  g.reset({x:56.25,y:1.35,z:-128})
  g.drive.scenario=scenario
  for(let i=0;i<90;i++)g.step({})
  const start=g.chassis.translation()
  g.chassis.setLinvel({x:0,y:0,z:25/3.6},true)
  const hash=createHash('sha256')
  for(let i=0;i<120;i++){
   g.step({brake:1})
   hash.update(JSON.stringify([g.chassis.translation(),g.chassis.rotation(),g.drive.wheels.map(w=>w.brake)]))
  }
  return {dz:g.chassis.translation().z-start.z,dx:g.chassis.translation().x-start.x,yaw:g.telemetry().yaw,hash:hash.digest('hex')}
 }finally{g.dispose()}
}
const reference=splitStop(Base,'dry')
for(const scenario of ['dry','damp','wet'])for(let i=0;i<3;i++)assert.deepEqual(splitStop(Game,scenario),reference)
console.log('T1brake',JSON.stringify(reference))
