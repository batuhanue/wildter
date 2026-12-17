import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {mkdirSync,writeFileSync} from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {Game as Prior} from '../../.vehicle-base/src/simulation/game.ts'
import {FIXED_DT,FixedClock,config} from '../../src/simulation/core.ts'
import {telemetrySchema} from '../../src/simulation/telemetry.ts'
await R.init()
const output='test-results/vehicle-b'
mkdirSync(output,{recursive:true})
const results={sha:process.env.GITHUB_SHA,base:'2268af7b88770bba45e23e3861b22f886b7b65fa',seed:config.seed,rapier:R.version(),telemetrySchema,cases:[]}
const cases=[
 ['launch',0,0,300],
 ...[0,1,3].flatMap(lane=>[25,50,80].map(speed=>['stop',lane,speed,480])),
 ['turn',0,25,120],['slalom',0,25,240],['step',7,0,250],['step',8,0,250],
 ['split',0,25,210],['reverse',0,25,90],
 ...['2H','4H','4L'].map(range=>['grade',3,0,180,range])
]
function command(kind,n){
 switch(kind){
  case 'stop':case 'split':return {brake:1}
  case 'reverse':return {throttle:-1}
  case 'turn':return {steer:.22,throttle:.32}
  case 'slalom':return {steer:n<180?.42*Math.sin(n*Math.PI/45):0,throttle:.15}
  case 'step':return {throttle:.33}
  case 'grade':return {throttle:.32}
  default:return {throttle:1}
 }
}
function trace(C,spec,scenario,fps,save){
 const [kind,lane,speed,ticks,range='4H']=spec
 const game=new C(),clock=new FixedClock(),hash=createHash('sha256'),rows=[]
 try{
  game.drive.scenario=scenario;game.drive.range=range;game.select(lane)
  if(kind==='split')game.reset({x:56.25,y:1.35,z:-128})
  for(let i=0;i<90;i++)game.step({})
  const b=game.chassis,origin=b.translation(),resets=game.resets
  if(speed)b.setLinvel({x:0,y:0,z:speed/3.6},true)
  if(kind==='grade'){
   const a=5*Math.PI/180
   game.world.gravity={x:0,y:-9.81*Math.cos(a),z:-9.81*Math.sin(a)}
   b.wakeUp()
  }
  let peakYaw=0,peakG=0,maxCompression=0,peakShift=0,lockTicks=0,lossTicks=0,interlock=0
  let stop=null,t30=null,t60=null
  while(clock.tick<ticks)clock.advance(1/fps,n=>{
   const input=command(kind,n),before=b.linvel()
   game.step(input)
   const t=game.telemetry(),w=t.wheels,v=b.linvel()
   const speedNow=Math.hypot(v.x,v.z)
   assert.equal(game.resets,resets)
   if(speedNow>=30/3.6&&t30===null)t30=(n+1)*FIXED_DT
   if(speedNow>=60/3.6&&t60===null)t60=(n+1)*FIXED_DT
   if(input.brake&&speedNow<.1&&stop===null)stop=b.translation().z-origin.z
   const state=[game.snapshot(),b.angvel(),t.rpm,t.gear,w.map(a=>[a.contact,a.length,a.load,a.angle,a.force,a.brake,a.slip,a.lateral,a.omega,a.appliedGrip])]
   hash.update(JSON.stringify(state))
   if(!save)return
   const d=t.dynamics
   assert.equal(d.steeringInput,input.steer??0)
   assert.equal(d.assist.steeringCorrectionRad,0)
   if(d.assist.reverseInterlock)interlock++
   if(w.some(a=>a.lockCandidate))lockTicks++
   if(w.some(a=>!a.contact))lossTicks++
   peakYaw=Math.max(peakYaw,Math.abs(d.yawRateRadS))
   peakG=Math.max(peakG,Math.abs(d.lateralG))
   peakShift=Math.max(peakShift,Math.abs(d.loads.frontShiftN??0))
   assert(Math.abs(d.loads.frontN+d.loads.rearN-d.loads.leftN-d.loads.rightN)<1e-6)
   for(const [i,a] of w.entries()){
    if(a.contact){
     assert.equal(a.normalLoadN,game.vehicle.wheelSuspensionForce(i))
     assert.equal(a.forwardImpulseNs,game.vehicle.wheelForwardImpulse(i))
     assert.equal(a.sideImpulseNs,game.vehicle.wheelSideImpulse(i))
     assert(a.terrain?.normal)
     const prior=rows.at(-1)?.vehicle.wheels[i]
     if(prior?.contact)assert.equal(a.compressionSpeedMps,(prior.length-a.length)/FIXED_DT)
     if(a.compressionSpeedMps!==null)maxCompression=Math.max(maxCompression,Math.abs(a.compressionSpeedMps))
    }else{
     for(const key of ['normalLoadN','controllerOmegaRadS','slipRatioEstimate','compressionSpeedMps','lockCandidate','terrain'])assert.equal(a[key],null)
    }
   }
   const row={n,input,before,after:v,vehicle:{...t,wheels:w.map(a=>({...a}))}}
   rows.push(row)
  })
  assert.equal(clock.tick,ticks)
  if(kind==='stop')assert(stop!==null)
  const digest=hash.digest('hex')
  if(save){
   if(kind==='turn'||kind==='slalom')assert(peakG>0&&peakYaw>0)
   if(kind==='reverse')assert(interlock>0)
   if(kind==='step')assert(maxCompression>0&&lossTicks>0)
   const id=[kind,lane,speed,range,scenario].join('-')
   const item={id,ticks,digest,stop,t30,t60,peakYaw,peakG,peakShift,maxCompression,lockTicks,lossTicks,interlock}
   results.cases.push(item)
   console.log('VBROW',JSON.stringify(item))
   writeFileSync(output+'/'+id+'.json.gz',gzipSync(JSON.stringify({item,rows},(_,x)=>{
    if(typeof x==='number')assert(Number.isFinite(x))
    return x
   })))
   game.reset()
   assert.equal(game.telemetry().dynamics.lateralG,null)
   assert(game.drive.wheels.every(a=>a.controllerAngleRad===null&&a.compressionSpeedMps===null))
  }
  return digest
 }finally{game.dispose()}
}
for(const spec of cases)for(const scenario of ['dry','wet']){
 const old=trace(Prior,spec,scenario,60,false)
 for(const fps of [30,60,120])assert.equal(trace(Game,spec,scenario,fps,fps===60),old)
}
writeFileSync(output+'/summary.json',JSON.stringify(results,null,2))
console.log('VBRESULT',results.cases.length,'paired traces, three clock rates')
