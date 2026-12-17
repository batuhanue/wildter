import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {Game as Prior} from '../../.t2-base/src/simulation/game.ts'
import {FIXED_DT,FixedClock} from '../../src/simulation/core.ts'
import {height,roadX} from '../../src/world.ts'
await R.init()
const round=x=>+x.toFixed(6)
function run(C,scenario,kind,lane,range='4H',fps=60){
 const g=new C()
 const hash=createHash('sha256')
 try{
  g.drive.range=range
  g.drive.scenario=scenario
  g.select(lane)
  if(kind==='split')g.reset({x:56.25,y:1.35,z:-128})
  if(kind==='cross'){
   const boundary=lane?16:-23,x=roadX(boundary),z=boundary-4
   g.reset({x,y:height(x,z)+1.35,z})
  }
  for(let i=0;i<90;i++)g.step({})
  const b=g.chassis,start=b.translation(),clock=new FixedClock()
  const braking=kind==='brake'||kind==='split'
  const step=kind==='step'
  const launch=['grade','launch','crawl','climb'].includes(kind)
  if(kind==='grade'||kind==='crawl'||kind==='climb'){
   // Equivalent gravity components on the same flat mud strip.
   const a=5*Math.PI/180
   g.world.gravity={x:0,y:-9.81*Math.cos(a),z:-9.81*Math.sin(a)}
   b.wakeUp()
  }
  if(!launch&&!step)b.setLinvel({x:0,y:0,z:25/3.6},true)
  const resets=g.resets
  let peakRoll=0,minLength=Infinity,maxLength=0,slip=0,peakSlip=0,contacts=0,stop=null
  const lost=[0,0,0,0],consecutive=[0,0,0,0],longest=[0,0,0,0]
  const ticks=step?250:launch?180:kind==='cross'?76:braking?360:120
  const input=braking?{brake:1}:launch?{throttle:kind==='crawl' ? .18 : kind==='climb' ? .32 : 1}:step?{throttle:.33}:kind==='cross'?{throttle:.25}:{throttle:.32,steer:.22}
  const changes=[[],[],[],[]]
  while(clock.tick<ticks)clock.advance(1/fps,()=>{
   g.step(input)
   const t=g.telemetry(),w=t.wheels
   peakRoll=Math.max(peakRoll,Math.abs(t.roll))
   if(braking&&stop===null&&Math.hypot(b.linvel().x,b.linvel().z)<.1)stop=b.translation().z-start.z
   for(const [i,a] of w.entries()){
    if(!a.contact){
     lost[i]++;longest[i]=Math.max(longest[i],++consecutive[i])
     if(C===Game)assert(a.appliedGrip===0&&a.force===0&&a.brake===0&&a.terrain===null)
     continue
    }
    consecutive[i]=0
    if(changes[i].at(-1)!==a.surface)changes[i].push(a.surface)
    if(C===Game){
     assert(Number.isFinite(a.appliedGrip)&&a.appliedGrip>=0)
     assert(Math.abs(a.force)<=a.limitN+1e-7&&a.brake<=a.limitN+1e-7)
     assert(Math.abs(g.vehicle.wheelBrake(i)-a.brake*FIXED_DT)<.0001)
    }
    minLength=Math.min(minLength,a.length);maxLength=Math.max(maxLength,a.length)
    if(range!=='2H'||i>=2){contacts++;slip+=Math.abs(a.slip);peakSlip=Math.max(peakSlip,Math.abs(a.slip))}
   }
   hash.update(JSON.stringify([b.translation(),b.rotation(),b.linvel(),b.angvel(),w.map(x=>[x.contact,x.force,x.brake,x.load,x.length,x.slip])],(_,v)=>{
    if(typeof v==='number')assert(Number.isFinite(v));return v
   }))
  })
  assert.equal(g.resets,resets)
  if(braking)assert(stop!==null)
  if(kind==='cross')assert(changes.every(x=>x.length>=2))
  return {kind,lane,range,scenario,hash:hash.digest('hex'),stop:stop===null?null:round(stop),
   dz:round(b.translation().z-start.z),dx:round(b.translation().x-start.x),yaw:round(g.telemetry().yaw),
   kmh:round(b.linvel().z*3.6),meanSlip:round(slip/contacts),peakSlip:round(peakSlip),
   peakRoll:round(peakRoll),minLength:round(minLength),maxLength:round(maxLength),lost,longest,changes}
 }finally{g.dispose()}
}
const cases=[['brake',0],['brake',2],['brake',3],['turn',0],['turn',2],['split',0],
 ['step',7],['step',8],['cross',0],['cross',1],
 ...['launch','grade','crawl','climb'].flatMap(k=>['2H','4H','4L'].map(range=>[k,3,range]))]
const crawl=[],climb=[]
for(const [kind,lane,range] of cases){
 const base=run(Prior,'dry',kind,lane,range)
 const rows=[]
 for(const scenario of ['dry','damp','wet']){
  const row=run(Game,scenario,kind,lane,range)
  console.log('T2ROW',JSON.stringify(row))
  if(scenario==='dry')assert.equal(row.hash,base.hash)
  for(const fps of [30,120])assert.deepEqual(run(Game,scenario,kind,lane,range,fps),row)
  rows.push(row)
 }
 const [dry,damp,wet]=rows
 if(kind==='brake')assert(dry.stop<damp.stop&&damp.stop<wet.stop)
 if(kind==='turn'||kind==='split')assert.notEqual(dry.yaw,wet.yaw)
 if(kind==='step'){
  for(const r of [damp,wet]){
   assert(r.maxLength>r.minLength&&r.peakRoll>0)
   assert(Math.max(...r.longest)<=Math.max(...dry.longest))
  }
 }
 if(kind==='crawl')crawl.push(wet.dz)
 if(kind==='climb')climb.push(wet.dz)
 if(kind==='launch')assert(wet.dz<dry.dz)
}
// At 18% the engine cannot hold this slope in high range. Driven axle
// count cannot multiply engine torque. At 32% the rear tires saturate first.
assert(crawl[0]<0&&crawl[1]<0&&crawl[2]>0)
assert(climb[2]>climb[1]&&climb[1]>climb[0])
console.log('T2DONE',cases.length)