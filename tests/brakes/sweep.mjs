import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {Game as Prior} from '../../.brake-base/src/simulation/game.ts'
import {config} from '../../src/simulation/core.ts'
import assert from 'node:assert/strict'
await R.init()
function run(C,mode,scenario,tune){
 const g=new C()
 try{
  const d=g.drive
  d.tireModel='experimental-tire';d.suspensionMode=mode;d.scenario=scenario
  if(tune)d.brakeTune={frontShare:tune[0],rearShare:tune[1],slipTarget:tune[2]}
  g.reset({x:56.25,y:1.35,z:-128})
  for(let i=0;i<90;i++)g.step({})
  const b=g.chassis,p=b.translation(),resets=g.resets
  b.setLinvel({x:0,y:0,z:25/3.6},true)
  for(const w of d.wheels)w.omega=25/3.6/config.car.radius
  let yaw=0,locks=0,stop=null,offset=0,travel=0,peakDiff=0,prev=p
  const axle=[0,0,0,0]
  for(let i=0;i<300;i++){
   g.step({brake:1})
   const t=g.telemetry(),w=t.wheels,v=b.linvel(),s=Math.hypot(v.x,v.z)
   yaw=Math.max(yaw,Math.abs(t.yaw))
   offset=Math.max(offset,Math.abs(t.position.x-p.x))
   if(stop===null){
    travel+=Math.hypot(t.position.x-prev.x,t.position.z-prev.z)
    if(s<.1)stop=travel
   }
   prev=t.position
   if(w.some(a=>a.lockCandidate))locks++
   const diff=w[0].force+w[2].force-w[1].force-w[3].force
   peakDiff=Math.max(peakDiff,Math.abs(diff))
   if(i===10)w.forEach((a,j)=>axle[j]=Math.round(a.force))
   assert(g.resets===resets&&w.every(a=>a.patch.peak<=1+1e-9))
  }
  return {mode,scenario,tune,yaw,locks,stop,offset,peakDiff,axle}
 }finally{g.dispose()}
}
for(const mode of ['controller','single','multi','sphere'])for(const wet of ['dry','wet']){
 const settings=mode==='controller'?[.105,.18,.23,.3].flatMap(s=>[[1,1],[.7,.18],[.32,.18],[.18,.32],[.26,.06],[.12,.08],[0,0]].map(p=>[...p,s])):[]
 for(const tune of [null,...settings,'selected']){
  console.log('BALANCE',JSON.stringify({...run(tune?Game:Prior,mode,wet,Array.isArray(tune)?tune:null),tune}))
 }
}
