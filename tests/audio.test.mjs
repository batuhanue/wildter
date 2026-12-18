import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mix,engineRpm,engineLoad,loopId,Smooth,valid} from '../src/client/audioMix.ts'
import {Ignition} from '../src/simulation/ignition.ts'
const bank=JSON.parse(readFileSync('src/client/engine.json'))
const {anchors}=bank
const base={phase:'RUNNING',rpm:850,gear:1,speed:0,load:0,throttle:0,brake:0,cabin:false}
const ids=new Set(bank.clips.map(c=>c.id))
test('every rev between anchors uses the two nearest recordings at equal power',()=>{
 for(let rpm=anchors[0];rpm<=anchors.at(-1);rpm+=7)for(const load of [0,.3,1]){
  const w=mix(rpm,load,anchors),keys=Object.keys(w)
  assert(keys.length>=1&&keys.length<=4)
  const power=Object.values(w).reduce((a,v)=>a+v.gain**2,0)
  assert(Math.abs(power-1)<.01,rpm+' '+load+' '+power)
  for(const [id,{rate}] of Object.entries(w)){
   assert(ids.has(id),id)
   assert(rate>.84&&rate<1.19,id+' '+rate)
   const clip=bank.clips.find(c=>c.id===id)
   assert(Math.abs(clip.rpm*rate-rpm)<1e-6)
  }
 }
 assert.deepEqual(Object.keys(mix(850,0,anchors)),['off_0850'])
 assert.deepEqual(Object.keys(mix(6000,1,anchors)),['on_6000'])
 assert.deepEqual(Object.keys(mix(9000,1,anchors)),['on_6000'])
 assert.equal(loopId('on',850),'on_0850')
})
test('load follows delivered torque, launch lifts heard rpm only at standstill',()=>{
 const floor={...base,throttle:1,load:.66}
 assert.equal(engineLoad(floor),1)
 assert.equal(engineLoad({...floor,load:0}),0)
 assert.equal(engineRpm(floor,anchors),1500)
 assert.equal(engineRpm({...floor,speed:4},anchors),850)
 assert.equal(engineRpm({...base,rpm:3000},anchors),3000)
 assert.equal(engineRpm({...base,rpm:7000},anchors),6000)
 const s=new Smooth()
 s.step(1000,0,1/60);assert.equal(s.rpm,1000)
 for(let i=0;i<60;i++)s.step(4000,1,1/60)
 assert(Math.abs(s.rpm-4000)<1&&s.load>.99)
 for(const x of [{rpm:NaN},{speed:Infinity},{throttle:2},{gear:1.5}])assert(!valid({...base,...x}))
 assert(valid(base))
})
test('loops are whole engine cycles, events cover every ignition phase',()=>{
 for(const c of bank.clips.filter(c=>c.kind==='loop')){
  assert.equal(c.samples,Math.round(c.cycles*120/c.rpm*bank.sampleRate))
  assert(Math.abs(c.duration_sec-2)<.1)
 }
 for(const id of ['starter','start','failed','shutdown'])assert(ids.has(id))
 const on=bank.clips.filter(c=>c.layer==='on'),off=bank.clips.filter(c=>c.layer==='off')
 for(let i=0;i<on.length;i++)assert(on[i].loudness_db>off[i].loudness_db+5,on[i].id)
})
test('ignition toggles independently of audio and failed starts stay off',()=>{
 const i=new Ignition(),run=n=>{while(n--)i.step(1/60)}
 i.pending=true;run(25);assert.equal(i.phase,'OFF')
 i.failNext=i.pending=true;run(54);assert.equal(i.phase,'FAILED')
 run(110);assert.equal(i.phase,'OFF')
 i.pending=true;run(54);assert.equal(i.phase,'CATCHING')
 run(40);assert.equal(i.phase,'RUNNING')
})
