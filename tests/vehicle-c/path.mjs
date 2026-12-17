import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {config} from '../../src/simulation/core.ts'
import assert from 'node:assert/strict'
await R.init()

function drive(model,scenario,route){
 const g=new Game()
 try{
  g.drive.tireModel=model;g.drive.scenario=scenario;g.select(0)
  for(let i=0;i<90;i++)g.step({})
  const b=g.chassis,start=b.translation(),resets=g.resets
  const v=25/3.6,radius=45
  b.setLinvel({x:0,y:0,z:v},true)
  for(const w of g.drive.wheels)w.omega=v/config.car.radius
  const rows=[]
  for(let i=0;i<(route==='arc'?110:180);i++){
   const steer=route==='arc'?Math.atan(2.5/radius)*(1+.055*v)/config.car.steer:
    i<35?.65:i<70?-.65:0
   g.step({steer,throttle:.04})
   const t=g.telemetry()
   const x=t.position.x-start.x,z=t.position.z-start.z
   rows.push({i,x,z,steer,yaw:t.yaw,rate:t.dynamics.yawRateRadS,lateral:t.dynamics.lateralG,
    roll:t.roll,slip:t.wheels.map(w=>w.slip),error:route==='arc'?Math.hypot(x-radius,z)-radius:null})
   assert(t.wheels.every(w=>w.contact))
  }
  assert.equal(resets,g.resets)
  const peak=k=>Math.max(...rows.map(r=>Math.abs(r[k])))
  assert(peak('lateral')>0&&peak('yaw')>0)
  return {model,scenario,route,peakG:peak('lateral'),peakRoll:peak('roll'),
   finalYaw:rows.at(-1).yaw,finalX:rows.at(-1).x,finalRate:rows.at(-1).rate,
   maxRadialError:route==='arc'?peak('error'):null,rows}
 }finally{g.dispose()}
}
for(const route of ['arc','lane'])for(const scenario of ['dry','wet'])
 for(const model of ['legacy-raycast','experimental-tire']){
  const result=drive(model,scenario,route)
  assert.deepEqual(drive(model,scenario,route),result)
  const {rows,...summary}=result
  console.log(JSON.stringify(summary))
 }
