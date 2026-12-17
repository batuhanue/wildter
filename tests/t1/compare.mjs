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