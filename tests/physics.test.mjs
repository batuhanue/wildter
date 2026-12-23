import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {FixedClock,InputState,sanitize,config} from '../src/simulation/core.ts'
import {height} from '../src/world.ts'
await R.init()
function simulation(name,run){
 test(name,()=>{const g=new Game();try{run(g)}finally{g.dispose()}})
}
function ticks(g,n,throttle=0,brake=0){for(let i=0;i<n;i++)g.step({throttle,brake})}
simulation('F01 free fall on static ground',g=>{
 const b=g.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,6,-65))
 g.world.createCollider(R.ColliderDesc.ball(.5).setFriction(1),b)
 ticks(g,30)
 const mid=b.translation().y
 ticks(g,90)
 const p=b.translation()
 console.log({mid,end:p.y,vy:b.linvel().y})
 assert(mid<5&&mid>3&&Math.abs(p.y-height(p.x,p.z)-.5)<.06&&Math.abs(b.linvel().y)<.1)
})
test('F02 30 and 60 fps replay',()=>{
 const record=Array.from({length:300},(_,tick)=>sanitize({throttle:tick>=60&&tick<230?1:0,steer:tick>130&&tick<160?.25:0,brake:tick>=230?1:0},tick))
 function replay(hz){
  const g=new Game(),clock=new FixedClock()
  try{
   for(let i=0;i<hz*5;i++)clock.advance(1/hz,t=>g.step(record[t]))
   assert.equal(clock.dropped,0)
   assert.equal(g.tick,300)
   return g.snapshot().bodies.at(-1).position
  }finally{g.dispose()}
 }
 const a=replay(30),b=replay(60)
 console.log({a,b})
 assert(a[2]>-55&&a.every((v,i)=>Math.abs(v-b[i])<.001))
})
simulation('F03 drive brake reverse contacts',g=>{
 ticks(g,120);ticks(g,120,1)
 const forward=g.chassis.linvel().z
 assert.equal(g.gear,'D')
 assert.deepEqual(g.contacts(),Array(4).fill(true))
 ticks(g,60,0,1)
 const stopped=g.chassis.linvel().z
 ticks(g,120,-1)
 const reverse=g.chassis.linvel().z
 console.log({forward,stopped,reverse,contacts:g.contacts()})
 assert.equal(g.gear,'R')
 assert(forward>4&&Math.abs(stopped)<.4&&reverse< -4)
})
simulation('F04 contact manifold and dynamic crate displacement',g=>{
 const box=g.world.getRigidBody(g.registry.entries.get('crate-0').handle)
 const {x,z}=g.chassis.translation()
 box.setTranslation({x,y:height(x,z+8)+.7,z:z+8},true)
 ticks(g,100)
 const before=box.translation().z
 let contacts=0
 for(let i=0;i<145;i++){
  g.step({throttle:1})
  for(let j=0;j<g.chassis.numColliders();j++)g.world.contactPair(g.chassis.collider(j),box.collider(0),m=>{contacts+=m.numSolverContacts()})
 }
 console.log({contacts,pushed:box.translation().z-before})
 assert(contacts>0&&box.translation().z>before+.5)
})
simulation('F07 clock, malformed controls, blocked and invalid spawns',g=>{
 const clock=new FixedClock()
 clock.advance(2,()=>{})
 // Six steps now, four more wait for the next frames; only what is past maxFrame is lost.
 assert.equal(clock.tick,6);assert(Math.abs(clock.dropped-(2-.15-1/60))<1e-6);assert(Math.abs(clock.remainder-4/60)<1e-6)
 const state=new InputState()
 state.keys.add('ArrowUp');state.pointers.set(7,'KeyD')
 assert.equal(state.read(2).steer,-1);state.clear()
 assert.deepEqual(sanitize({throttle:NaN,steer:Infinity,brake:-2,actions:-1},3),state.read(3))
 g.reset({x:NaN,y:1,z:300})
 assert.equal(g.chassis.translation().z,-65)
 g.crates[0].setTranslation(g.chassis.translation(),true)
 g.reset()
 assert.equal(g.chassis.translation().z,-72)
 g.chassis.setTranslation({x:160,y:0,z:0},true)
 g.step({})
 assert(Math.abs(g.chassis.translation().z+72)<.1)
 assert.equal(g.terrain.blocks.filter(b=>b.kind==='tree').length,540)
 assert.equal(g.world.timestep.toFixed(6),(1/60).toFixed(6))
 assert.equal(config.seed,84)
})
