import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {suspensionProfile} from '../../src/simulation/suspension.ts'
import assert from 'node:assert/strict'
await R.init()
const tunes=[[3600,4600,9200],[4000,3000,6500],[4400,2200,6500],[5000,1600,4500],[4400,2200,0],[2600,1800,2000],[3200,2100,2400],[3400,2400,3000],[3600,2200,4000],[3200,2100,0],[3200,2100,6500]]
for(const [bump,rebound,k] of tunes){
 const g=new Game()
 try{
  const d=g.drive
  d.tireModel='experimental-tire';d.scenario='wet'
  d.suspensionTune={...suspensionProfile,bump,rebound,frontBar:k,rearBar:k*.7}
  for(const mode of ['single','multi','sphere']){
   d.suspensionMode=mode
   const rows=[]
   for(const lane of [7,8,11,0]){
    g.select(lane)
    for(let i=0;i<90;i++)g.step({})
    if(!lane){g.chassis.setLinvel({x:0,y:0,z:25/3.6},true);for(const w of d.wheels)w.omega=25/3.6/.43}
    let loss=0,miss=0,roll=0,peak=0
    const resets=g.resets
    for(let i=0;i<250;i++){
     g.step(lane?{throttle:lane===11?.55:.33}:{steer:i<160?.4*Math.sin(i*Math.PI/45):0,throttle:.12})
     const t=g.telemetry()
     if(t.wheels.some(w=>w.springN===null))miss++
     if(!g.contacts().every(Boolean))loss++
     roll=Math.max(roll,Math.abs(t.roll))
     peak=Math.max(peak,...t.wheels.map(w=>w.load))
     assert(g.resets===resets&&Number.isFinite(peak))
    }
    rows.push({lane,loss,miss,roll,peak})
   }
   console.log('VDSWEEP',JSON.stringify({mode,bump,rebound,k,rows}))
  }
 }finally{g.dispose()}
}