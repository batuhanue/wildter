import R from '@dimforge/rapier3d-compat'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/simulation/game.ts'
import {slipScale,solveTire} from '../src/simulation/tire.ts'
await R.init()

test('slip curve: hard ground peaks early and slides; soft soil builds and peaks late',()=>{
 const hard=s=>slipScale(s,0),soft=s=>slipScale(s,1)
 assert.equal(hard(.1),1)
 assert(hard(1)<.75&&hard(.35)<hard(.12))
 assert(soft(.05)<soft(.2)&&soft(.2)<soft(.35))
 assert.equal(soft(.35),1)
 assert(soft(1)>hard(1))
 for(const soil of [0,.3,.7,1])for(let s=0;s<=1;s+=.05){const v=slipScale(s,soil);assert(v>.6&&v<=1)}
})
test('a spinning tyre on asphalt delivers less force than one at peak slip',()=>{
 const base={vx:5,vy:0,load:1000,grip:1,radius:.4,driveNm:0,brakeNm:0,drag:0,mass:600,dt:1/60,soil:0}
 const at=s=>solveTire({...base,omega:5*(1+s)/.4}).fx
 // Light load so the patch saturates within one tick: force falls as the tyre spins up.
 assert(at(1.2)<at(.3)*.85)
 const mud=s=>solveTire({...base,soil:1,omega:5*(1+s)/.4}).fx
 assert(mud(.6)>at(.6))
})
const launch=tc=>{
 const g=new Game()
 try{
  g.select(3);for(let i=0;i<90;i++)g.step({})
  g.drive.range='2H';g.drive.tc=tc
  let slip=0,active=0
  for(let i=0;i<120;i++){
   g.step({throttle:1})
   slip+=Math.max(...g.drive.wheels.slice(2).map(w=>Math.abs(w.slip)))/120
   active+=+g.drive.tcActive
  }
  return {slip,speed:g.chassis.linvel().z*3.6,active}
 }finally{g.dispose()}
}
test('traction control holds wheel slip down without losing the launch',()=>{
 const on=launch(true),off=launch(false)
 console.log('tc',on,off)
 assert(on.slip<off.slip*.9&&on.active>0)
 assert(Math.abs(on.speed)>=Math.abs(off.speed)*.9)
})
test('winch reels the truck toward its anchor and stalls at its rated pull',()=>{
 const g=new Game()
 try{
  g.select(0);for(let i=0;i<90;i++)g.step({})
  const h=g.winch.hook(g.chassis)
  // Anchor 12 m ahead of the hook along the truck's nose, at hook height.
  const p0=g.chassis.translation(),dx=h.x-p0.x,dz=h.z-p0.z,n=Math.hypot(dx,dz)
  g.winch.anchor={x:h.x+dx/n*12,y:h.y,z:h.z+dz/n*12};g.winch.length=12
  const before=Math.hypot(g.winch.anchor.x-h.x,g.winch.anchor.z-h.z)
  g.winchWind=1
  let peak=0
  for(let i=0;i<600;i++){g.step({brake:0});peak=Math.max(peak,g.winch.tension)}
  const h2=g.winch.hook(g.chassis)
  const after=Math.hypot(g.winch.anchor.x-h2.x,g.winch.anchor.z-h2.z)
  console.log('winch',before,after,peak)
  assert(after<before-2)
  assert(peak<=42000*1.6+1)
  // Released cable carries no load.
  g.winchWind=0
  g.winch.release()
  assert.equal(g.winch.tension,0)
 }finally{g.dispose()}
})
test('keyboard pedal ramps for part throttle; Shift gives full pedal',async()=>{
 const {InputState}=await import('../src/simulation/core.ts')
 const s=new InputState()
 s.keys.add('KeyW')
 let t=0
 for(let i=0;i<20;i++)t=s.read(i).throttle
 assert(t>.3&&t<.5)
 for(let i=0;i<60;i++)t=s.read(i).throttle
 assert.equal(t,1)
 s.keys.delete('KeyW')
 for(let i=0;i<12;i++)t=s.read(i).throttle
 assert.equal(t,0)
 s.keys.add('KeyW');s.keys.add('ShiftLeft')
 assert.equal(s.read(0).throttle,1)
})
