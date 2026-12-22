// Reference drive in the web game's own simulation: node tools/godot/drive.mjs out.json [name]
import fs from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../../src/valley.ts'
import {Game} from '../../src/simulation/game.ts'
await R.init();useValley(true)
// [tick, throttle, steer, brake]
const scripts={
 straight:[[0,0,0,0],[60,1,0,0],[420,0,0,1]],
 turn:[[0,0,0,0],[60,.7,0,0],[240,.5,.5,0],[420,.5,-.5,0],[560,0,0,.6]],
 reverse:[[0,0,0,0],[60,-.6,0,0],[240,-.4,.6,0],[400,0,0,1]]
}
const name=process.argv[3]??'straight',script=scripts[name],ticks=600,g=new Game(),trace=[]
g.reset?.()
const p=g.chassis.translation(),q=g.chassis.rotation(),start=[p.x,p.y,p.z,q.x,q.y,q.z,q.w]
for(let n=0;n<=ticks;n++){
 const s=script.filter(s=>n>=s[0]).at(-1)
 if(n%30===0){const p=g.chassis.translation(),q=g.chassis.rotation(),d=g.drive
  trace.push([p.x,p.y,p.z,d.speed,d.train.gear,d.rpm,Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.x*q.x+q.y*q.y)),d.wheels[0].length,d.wheels[3].length])}
 g.step({throttle:s[1],steer:s[2],brake:s[3]})
}
fs.writeFileSync(process.argv[2],JSON.stringify({start,script,ticks,trace}))
