import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {useValley} from '../src/valley.ts'
import assert from 'node:assert/strict'
await R.init()
// Independent integration check: no kinematic override, only external force.
useValley(true)
const g=new Game()
try{
 const b=g.chassis
 for(let i=0;i<300;i++)g.step({brake:1})
 const start=b.translation().y
 assert.ok(b.isSleeping(),'parked rig should be asleep before the external pull')
 let first=-1,peak=0
 for(let i=0;i<260;i++){
  if(i<45)b.addForce({x:0,y:19500,z:0},true)
  g.step({brake:1})
  const y=b.translation().y-start
  if(g.contacts().every(x=>!x)&&first<0)first=i
  peak=Math.max(peak,y)
  if(i%20===0)console.log('HOIST',i,y.toFixed(3),g.contacts().filter(Boolean).length,g.drive.wheels.map(w=>w.length.toFixed(3)).join(' '))
 }
 console.log('RESULT',first,peak,b.translation().y-start)
 assert.ok(first>=0&&first<45&&peak>.4)
 assert.ok(g.contacts().every(Boolean)&&Math.abs(b.translation().y-start)<.03)
}finally{g.dispose();useValley(false)}
