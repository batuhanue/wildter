// Reference drive in the web game's own simulation: node tools/godot/drive.mjs out.json [name]
import fs from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../../src/valley.ts'
import {height,surfaceAt} from '../../src/world.ts'
import {Game} from '../../src/simulation/game.ts'
await R.init();useValley(true)
// [tick, throttle, steer, brake]
const scripts={
 straight:[[0,0,0,0],[60,1,0,0],[420,0,0,1]],
 turn:[[0,0,0,0],[60,.7,0,0],[240,.5,.5,0],[420,.5,-.5,0],[560,0,0,.6]],
 slalom:[[0,0,0,0],[60,1,0,0],[240,.6,.8,0],[300,.6,-.8,0],[360,.6,.8,0],[420,.6,-.8,0],[500,0,0,1]],
 circle:[[0,0,0,0],[60,.7,0,0],[180,.35,.6,0]],
 step:[[0,0,0,0],[60,1,0,0],[240,.2,1,0],[300,.2,0,0]],
 reverse:[[0,0,0,0],[60,-.6,0,0],[240,-.4,.6,0],[400,0,0,1]]
}
const name=process.argv[3]??'straight',script=scripts[name],ticks=600,g=new Game(),trace=[],lean=[0,0]
g.reset?.()
// 'open' as the last argument: the most level clear ground of 25 m radius instead of the usual start.
if(process.argv[4]){
 let best=[1e9]
 for(let i=0;i<40000;i++){
  const x=(i*733%2400)-1200,z=(i*1571%2399)-1200,h=height(x,z);let rough=0
  for(let a=0;a<8&&rough<best[0];a++)for(const r of [8,16,25]){const u=x+Math.sin(a*.785)*r,v=z+Math.cos(a*.785)*r
   rough=surfaceAt(u,v)==='grass'?Math.max(rough,Math.abs(height(u,v)-h)):1e9}
  if(rough<best[0]&&!g.terrain.blocks.some(b=>Math.hypot(b.x-x,b.z-z)<28+Math.max(b.w,b.d)))best=[rough,x,z]
 }
 const [rough,x,z]=best;console.log('at',x,z,'rough',rough)
 g.chassis.setTranslation({x,y:height(x,z)+.8,z},true);g.chassis.setRotation({x:0,y:0,z:0,w:1},true)
}
const p=g.chassis.translation(),q=g.chassis.rotation(),start=[p.x,p.y,p.z,q.x,q.y,q.z,q.w]
for(let n=0;n<=ticks;n++){
 const s=script.filter(s=>n>=s[0]).at(-1)
 if(n%30===0){const p=g.chassis.translation(),q=g.chassis.rotation(),d=g.drive
  trace.push([p.x,p.y,p.z,d.speed,d.train.gear,d.rpm,Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.x*q.x+q.y*q.y)),d.wheels[0].length,d.wheels[3].length,lean[0],lean[1]]);lean.fill(0)}
 {const q=g.chassis.rotation(),deg=57.2958;lean[0]=Math.max(lean[0],Math.abs(Math.asin(2*(q.w*q.x-q.y*q.z))*deg));lean[1]=Math.max(lean[1],Math.abs(Math.atan2(2*(q.w*q.z+q.x*q.y),1-2*(q.x*q.x+q.z*q.z))*deg))}
 g.step({throttle:s[1],steer:s[2],brake:s[3]})
}
fs.writeFileSync(process.argv[2],JSON.stringify({start,script,ticks,trace}))
