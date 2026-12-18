import R from '@dimforge/rapier3d-compat'
import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Game} from '../src/simulation/game.ts'
import {FixedClock,config,Action} from '../src/simulation/core.ts'
import {profile} from '../src/simulation/drive.ts'
await R.init()
const results={seed:config.seed,version:profile.version,rapier:R.version()}
fs.mkdirSync('test-results',{recursive:true})
after(()=>fs.writeFileSync('test-results/replay.json',JSON.stringify(results,null,2)))
const run=(lane,fn,roof=false)=>{
 const g=new Game()
 try{
  g.select(lane);g.setLoad(roof)
  for(let i=0;i<90;i++)g.step({})
  return fn(g)
 }finally{g.dispose()}
}
const repeat=fn=>Array.from({length:3},fn)
const spread=a=>Math.max(...a)-Math.min(...a)
const speed=g=>g.chassis.linvel().z*3.6
function accelerate(g,target){
 let n=0
 while(speed(g)<target&&n<960){g.step({throttle:1});n++}
 assert(speed(g)>=target)
 return n/60
}
test('V01 acceleration',()=>{
 const s=repeat(()=>run(0,g=>accelerate(g,30)))
 results.V01={seconds:s,spread:spread(s)}
 console.log('V01',s)
 assert(spread(s)<=1/60)
})
test('V02 service brake on two surfaces',()=>{
 function stop(g){
  accelerate(g,25)
  const start=g.chassis.translation().z
  const curve=[]
  do{
   curve.push(speed(g))
   g.step({brake:1})
  }while(speed(g)>.36&&curve.length<600)
  assert(Math.abs(speed(g))<.5&&curve[0]<25.5)
  const distance=g.chassis.translation().z-start
  assert(g.chassis.translation().z< -48)
  return {distance,seconds:curve.length/60,curve}
 }
 const asphalt=repeat(()=>run(0,stop)),mud=repeat(()=>run(3,stop))
 results.V02={asphalt,mud}
 for(const a of [asphalt,mud]){
  console.log('V02',a.map(r=>[r.curve[0],r.distance,r.seconds]))
  assert(spread(a.map(r=>r.distance))<.05)
 }
 assert(mud[0].distance>asphalt[0].distance)
})
test('V03 same tick-indexed inputs',()=>{
 const inputs=Array.from({length:240},(_,tick)=>({tick,throttle:tick<200?.7:0,steer:tick>100&&tick<160?.18:0,brake:tick>=200?1:0,actions:0}))
 function replay(rate){
  return run(0,g=>{
   const c=new FixedClock()
   for(let i=0;i<4*rate;i++)c.advance(1/rate,t=>g.step(inputs[t]))
   assert.equal(c.tick,240)
   return g.snapshot().bodies.at(-1).position
  })
 }
 const a=replay(30),b=replay(60)
 results.V03={inputs,a,b}
 assert(a.every((n,i)=>Math.abs(n-b[i])<.001))
})
test('V04 wheel articulation',()=>{
 for(const lane of [7,8])run(lane,g=>{
  let peak=0,roll=0,delta=0
  for(let i=0;i<250;i++){
   g.step({throttle:.33})
   const t=g.telemetry(),[a,b]=t.wheels
   if(a.contact&&b.contact&&Math.abs(a.length-b.length)>peak){
    peak=Math.abs(a.length-b.length)
    results['V04-'+lane]=structuredClone(t)
   }
   roll=Math.max(roll,Math.abs(t.roll))
   delta=Math.max(delta,Math.abs(a.load-b.load))
  }
  console.log('V04',lane,peak,roll,delta)
  assert(peak>.08&&roll>3&&delta>1000)
 })
})
test('V05 unloaded axle does not drive',()=>run(0,g=>{
 // Remove support under both front wheels by pitching over the crest of a static platform.
 const p=g.chassis.translation()
 g.world.createCollider(R.ColliderDesc.cuboid(2,.6,2).setTranslation(p.x,.6,p.z-2))
 g.chassis.setTranslation({...p,y:2.1,x:p.x,z:p.z},true)
 let samples=0
 for(let i=0;i<20;i++){
  g.step({throttle:1})
  const [a,b,c,d]=g.drive.wheels
  if(!a.contact&&!b.contact&&c.contact&&d.contact){
   samples++
   assert.equal(g.vehicle.wheelEngineForce(0),0)
   assert.equal(g.vehicle.wheelEngineForce(1),0)
   assert.equal(a.force+b.force,0)
  }
 }
 const v=speed(g)
 results.V05={samples,v}
 console.log('V05',samples,v)
 assert(samples>0&&Math.abs(v)<6)
}))
test('V06 natural rollover and explicit recovery',()=>{
 const peaks=[.8,1,.73].map(throttle=>run(14,g=>{
  const start=g.resets
  let peak=0
  for(let i=0;i<570;i++){
   g.step({throttle})
   peak=Math.max(peak,Math.abs(g.telemetry().roll))
  }
  assert.equal(g.resets,start)
  g.step({actions:Action.reset})
  assert(Math.abs(g.telemetry().roll)<2&&g.resets===start+1)
  return peak
 },true))
 console.log('V06',peaks)
 results.V06=peaks
 assert(Math.max(...peaks)>95)
})
test('V07 COM and roll with 120 kg',()=>{
 for(const lane of [0,9]){
  const curves=[]
  const data=[false,true].map(roof=>run(lane,g=>{
   const curve=[];curves.push(curve)
   let roll=0
   for(let i=0;i<245;i++){
    g.step({throttle:.8,steer:lane===0&&i>130?.55:0})
    curve.push(g.telemetry().roll)
    roll=Math.max(roll,Math.abs(g.telemetry().roll))
   }
   return [g.chassis.mass(),g.chassis.localCom().y,roll,g.telemetry().yaw]
  },roof))
  const maxDifference=Math.max(...curves[0].map((v,i)=>Math.abs(v-curves[1][i])))
  console.log('V07 max paired difference',lane,maxDifference)
  results['V07-'+lane]={data,curves,maxDifference}
  console.log('V07',lane,JSON.stringify(data))
  assert(Math.abs(data[1][0]-data[0][0]-120)<.1&&data[1][1]>data[0][1]+.05)
  assert(maxDifference>.05)
  if(!lane)assert(Math.abs(data[0][3])>10)
 }
})
test('V08 reverse interlock and CCD',()=>{
 run(0,g=>{
  accelerate(g,20)
  g.step({throttle:-1})
  assert.equal(g.drive.brake,1)
  assert.equal(g.gear,'D')
  for(let i=0;i<150;i++)g.step({throttle:-1})
  assert(g.gear==='R'&&speed(g)<-5)
  g.step({throttle:1})
  assert.equal(g.drive.brake,1)
 })
 run(12,g=>{
  let contacts=0,penetration=0
  assert(g.chassis.isCcdEnabled())
  for(let i=0;i<340;i++){
   g.step({throttle:.38})
   for(let j=0;j<g.chassis.numColliders();j++)
    g.world.contactPair(g.chassis.collider(j),g.wall,m=>{
     contacts+=m.numSolverContacts()
     for(let k=0;k<m.numContacts();k++)penetration=Math.max(penetration,-m.contactDist(k))
    })
  }
  results.V08={contacts,penetration}
  console.log('V08',contacts,penetration)
  assert(contacts>0&&penetration<.12&&g.chassis.translation().z< -118)
 })
})
test('drive split, ratios, steering and lane alignment',()=>{
 const speeds=['2H','4H','4L'].map(range=>run(0,g=>{
  g.drive.range=range
  let pull=0
  for(let i=0;i<72;i++){g.step({throttle:1});if(i<20)pull=Math.max(pull,g.drive.wheels.reduce((a,w)=>a+w.requestedN,0))}
  // 2H: the transfer case sends no torque forward (the tyres still roll and drag).
  if(range==='2H')assert(g.drive.wheels.slice(0,2).every(w=>w.requestedN===0))
  g.step({steer:1})
  assert(g.drive.wheels[1].angle>g.drive.wheels[0].angle)
  return [speed(g),pull]
 }))
 console.log('ranges',speeds)
 // Launch on flat ground is grip-limited, so speeds converge; the low range must still
 // put more torque on the ground and not be slower.
 assert(speeds[2][1]>speeds[1][1]*1.15&&speeds[2][0]>speeds[1][0]*.95)
 results.ranges=speeds
})
test('parallel lanes, shift point and climb profiles',()=>{
 const courses=Array.from({length:7},(_,i)=>run(i,g=>{
  let peak=0,high=0,gears=1,slip=0
  for(let tick=0;tick<450;tick++){
   g.step({throttle:1})
   const t=g.telemetry()
   if(t.position.z> -57)break
   high=Math.max(high,t.position.y)
   peak=Math.max(peak,t.signedSpeed)
   gears=Math.max(gears,t.ratio)
   slip=Math.max(slip,Math.abs(t.wheels[0].slip))
  }
  return {peak,high,gears,slip}
 }))
 results.courses=courses
 console.log('courses',JSON.stringify(courses))
 assert(courses[0].gears>=2&&courses[0].peak>courses[3].peak&&courses[3].slip>courses[0].slip)
 assert(courses[4].high>3&&courses[5].high>5&&courses[6].high>6)
})
test('split grip and low range on a standing climb',()=>{
 run(0,g=>{
  g.reset({x:48.75,y:1.35,z:-122})
  for(let i=0;i<100;i++)g.step({})
  const [a,b]=g.drive.wheels
  assert(a.contact&&b.contact&&a.grip!==b.grip)
 })
 const hill=['4H','4L'].map(range=>run(6,g=>{
  g.drive.range=range
  const x=75,z=-103
  g.reset({x,y:1.35+7*Math.tan(Math.PI/6),z})
  for(let t=0;t<100;t++)g.step({brake:1})
  const start=g.chassis.translation().y
  for(let t=0;t<120;t++)g.step({throttle:1})
  return g.chassis.translation().y-start
 }))
 results.hill=hill
 console.log('hill',hill)
 assert(hill[1]>hill[0])
})
