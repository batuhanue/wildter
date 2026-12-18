import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mix,pitch} from '../src/client/audioMix.ts'
const base={phase:'RUNNING',rpm:850,gear:1,speed:0,contact:1,gravel:0,load:0,throttle:0,brake:0,cabin:false}
const yes=new Set(['engine_reverse','road_gravel','engine_heavy_load','engine_drive_exterior','engine_drive_interior'])
test('approval and exclusive mix',()=>{
 for(let rpm=850;rpm<=6100;rpm+=25){
  const s={...base,rpm,load:1,throttle:1}
  assert.deepEqual(Object.keys(mix(s,new Set())),['engine_idle'])
  assert(Object.values(mix(s,yes)).reduce((a,b)=>a+b,0)<=1.00001)
  assert(pitch('engine_idle',s)<=1.25)
 }
 assert(mix({...base,rpm:2300,load:1},yes).engine_heavy_load)
 assert(mix({...base,rpm:2300,cabin:true},yes).engine_drive_interior)
 assert(mix({...base,speed:-4,gear:-1,load:1},yes).engine_reverse)
})
test('road contact, stop and bad samples',()=>{
 const s={...base,speed:8,gravel:1}
 assert(mix(s,yes).road_gravel)
 for(const x of [{speed:0},{contact:0},{gravel:0},{rpm:NaN},{speed:Infinity}])assert(!mix({...s,...x},yes).road_gravel)
 assert.deepEqual(mix({...base,phase:'OFF'},yes),{})
})
import {Ignition,BrakeEdge} from '../src/simulation/ignition.ts'
test('ignition toggles independently of audio and failed starts stay off',()=>{
 const i=new Ignition(),run=n=>{while(n--)i.step(1/60)}
 i.pending=true;run(25);assert.equal(i.phase,'OFF')
 i.failNext=i.pending=true;run(54);assert.equal(i.phase,'FAILED')
 run(110);assert.equal(i.phase,'OFF')
 i.pending=true;run(54);assert.equal(i.phase,'CATCHING')
 run(40);assert.equal(i.phase,'RUNNING')
})
test('brake requires a real stop, gravel and cooldown',()=>{
 const b=new BrakeEdge()
 for(const gravel of [0,1,1]){
  b.step(3,0,gravel,.1)
  const ready=b.cooldown===0
  assert.equal(b.step(.05,1,gravel,.01),!!gravel&&ready)
  assert.equal(b.step(.01,1,gravel,.01),false)
 }
})

