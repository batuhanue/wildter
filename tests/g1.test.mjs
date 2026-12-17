import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {config, FixedClock, FIXED_DT} from '../src/simulation/core.ts'
import {height, surfaceAt, surfaces} from '../src/world.ts'
import {distribution,summarize,continuity} from './g1/stats.mjs'

await R.init()
const out='test-results/g1'
fs.mkdirSync(out,{recursive:true})
function write(name,data){
 const json=JSON.stringify(data,(_,v)=>{
  if(typeof v==='number')assert(Number.isFinite(v),name+' nonfinite value')
  return v
 })
 fs.writeFileSync(out+'/'+name+'.json',json)
}
function fixture(lane,fn){
 const g=new Game()
 try{
  if(Array.isArray(lane)){
   const [x,z]=lane
   g.reset({x,z,y:height(x,z)+1.35})
   assert(Math.abs(g.chassis.translation().x-x)<.001,'spawn rejected')
  }else g.select(lane)
  for(let i=0;i<90;i++)g.step({})
  return fn(g)
 }finally{g.dispose()}
}

test('G1 statistics use nearest rank and keep missing timers null',()=>{
 const raw={frame:[1,2,5,55],physics:[1],gpu:[],renderCPU:[3],longTasks:[]}
 const summary=summarize(raw)
 assert.equal(summary.gpu,null)
 assert.equal(summary.over50,1)
 assert.equal(summary.frame.p50,2)
 assert.equal(summary.frame.p99,55)
 assert.equal(distribution(Array.from({length:100},(_,i)=>100-i)).p95,95)
 assert.throws(()=>distribution([NaN]))
})

test('Vehicle A: pinned controller brake cap in impulse units',()=>{
 assert.equal(R.version(),'0.19.3')
 const rows=[]
 for(const dt of [1/30,1/60,1/120]){
  for(const factor of [1,2]){
   fixture(0,g=>{
    // Only this isolated controller probe varies dt. No production tick is changed.
    const v=g.vehicle,b=g.chassis
    b.setLinvel({x:0,y:0,z:8},true)
    const cap=180*dt*factor
    for(let i=0;i<4;i++){
     v.setWheelEngineForce(i,0)
     v.setWheelBrake(i,cap)
    }
    v.updateVehicle(dt,undefined,undefined,c=>c.parent()?.handle!==b.handle)
    const impulses=[0,1,2,3].map(i=>v.wheelForwardImpulse(i))
    assert(g.contacts().every(Boolean))
    assert(impulses.every(j=>Number.isFinite(j)&&Math.abs(Math.abs(j)-cap)<1e-4))
    assert(b.linvel().z<8)
    rows.push({dt,cap,impulses,after:b.linvel().z})
   })
  }
 }
 console.log('BRAKE_CAP',JSON.stringify(rows))
 write('brake-cap',rows)
})

// The route definition is also the replay manifest. One entry per body tick.
const routes=[
 ['asphalt',0,1],['gravel',1,1],['dirt',2,1],['mud',3,1],
 ['split',[48.75,-122],.55],['step',7,.5],['rock',11,.65],
 ['grade',5,.9],['water',[65,55],.5],['crossing',[33,-118],.7],
 ['box',13,.75]
]
function state(g){
 return {snapshot:g.snapshot(),angular:[...g.registry.entries.values()].map(e=>{
  const a=g.world.getRigidBody(e.handle).angvel()
  return [a.x,a.y,a.z]
 }),drive:structuredClone(g.telemetry())}
}
function replay(route,hz){
 const [name,lane,gas]=route
 return fixture(lane,g=>{
  const rows=[],clock=new FixedClock(),start=state(g)
  let switches=0,lag=0,splitTicks=0,air=0
  const seen=new Set()
  for(let frame=0;frame<6*hz;frame++)clock.advance(1/hz,tick=>{
   const cmd={tick,throttle:tick<265?gas:0,brake:tick>=265?1:0,actions:0,
    steer:name==='crossing'&&tick>35&&tick<130?.32:0}
   const applied=g.drive.wheels.map((w,i)=>{
    const p=g.vehicle.wheelContactPoint(i)
    return w.contact&&p?surfaceAt(p.x,p.z):null
   })
   g.step(cmd)
   const t=g.telemetry()
   const kinds=new Set()
   const wheels=t.wheels.map((w,i)=>{
    const now=w.contact?surfaceAt(w.point.x,w.point.z):null
    const actual=g.vehicle.wheelFrictionSlip(i)
    if(now){seen.add(now);kinds.add(now)}else air++
    if(applied[i]&&now&&applied[i]!==now){
     switches++
     if(Math.abs(actual-surfaces[applied[i]].grip)<1e-5)lag++
    }
    return {previous:applied[i],now,controllerGrip:actual,load:w.load,contact:w.contact,
     spring:w.length,estimatedSlip:w.slip,force:w.force}
   })
   if(kinds.size>1)splitTicks++
   const p=t.position,v=g.chassis.linvel()
   rows.push({cmd,position:[p.x,p.y,p.z],speed:Math.hypot(v.x,v.z),yaw:t.yaw,roll:t.roll,wheels})
  })
  assert.equal(clock.tick,360)
  assert.equal(clock.dropped,0)
  assert.equal(g.resets,2)
  const end=state(g)
  const hash=createHash('sha256').update(JSON.stringify([rows,end])).digest('hex')
  const info={name,hz,hash,surfaces:[...seen],switches,lag,air,splitTicks,
   peak:Math.max(...rows.map(r=>r.speed)),last:rows.at(-1).position}
  return {info,start,end,rows}
 })
}
test('T0 and Network §13: seeded full-world reruns, including moving crate',()=>{
 const results=[]
 for(const route of routes){
  const reference=replay(route,60)
  const {info}=reference
  console.log('ROUTE',JSON.stringify(info))
  write('route-'+info.name,reference)
  if(['asphalt','gravel','dirt','mud','water','rock'].includes(info.name))assert(info.surfaces.includes(info.name))
  if(info.name==='split')assert(info.splitTicks>0)
  if(info.name==='crossing')assert(info.switches>0)
  if(info.name==='box'){
   const crate=s=>s.snapshot.bodies.find(b=>b.id==='crate-7').position
   assert(Math.abs(crate(reference.start)[2]-crate(reference.end)[2])>.5)
  }
  const repeats=[30,120].map(hz=>replay(route,hz).info)
  for(const trial of repeats)assert.equal(trial.hash,info.hash,info.name+' replay mismatch')
  results.push({...info,matchedHz:[30,60,120]})
 }
 write('terrain',{sha:process.env.GITHUB_SHA??null,seed:config.seed,version:config.version,
  dt:FIXED_DT,settle:90,routes,results})
})

test('G1 keeps slow frames but flags an interrupted real-time drive',()=>{
 const slow={events:[['reverse',10]],frame:[250,250,250,250]}
 assert.deepEqual(continuity(slow,1000),{continuous:true,issues:[]})
 const stalled={events:[],frame:[791877,3414607.1]}
 const result=continuity(stalled,1200000)
 assert(!result.continuous)
 assert.deepEqual(result.issues,['frame-gap','overrun'])
 assert.equal(stalled.frame[1],3414607.1)
 for(const kind of ['hidden','lost','resize']){
  assert.deepEqual(continuity({...slow,events:[[kind,0]]},1000).issues,[kind])
 }
 assert.deepEqual(continuity(slow,15000).issues,['short'])
 assert(!continuity({events:[],frame:[NaN]},1).continuous)
})
