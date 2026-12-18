import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {mkdirSync,writeFileSync} from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {Game as Previous} from '../../.vehicle-c-base/src/simulation/game.ts'
import {config,FixedClock} from '../../src/simulation/core.ts'
import {tireConfig} from '../../src/simulation/tire.ts'
await R.init()
const folder='test-results/vehicle-c'
mkdirSync(folder,{recursive:true})
const report={sha:process.env.GITHUB_SHA,base:'992b0eb3f479d75cd1f1b34a1cac06454024392e',seed:config.seed,rapier:R.version(),tireConfig,rows:[]}
const cases=[
 ['launch',0,0,300],
 ...[0,1,3].flatMap(lane=>[25,50,80].map(speed=>['stop',lane,speed,speed===80&&lane===3?1200:480])),
 ['turn',0,25,120],['slalom',0,25,240],['step',7,0,250],['step',8,0,250],
 ['split',0,25,240],['splitStart',0,0,150],
 ...['2H','4H','4L'].map(range=>['grade',3,0,180,range])
]
function command(kind,n){
 switch(kind){
  case 'stop':case 'split':return {brake:1}
  case 'turn':return {steer:.22,throttle:.32}
  case 'slalom':return {steer:n<180?.42*Math.sin(n*Math.PI/45):0,throttle:.15}
  case 'step':return {throttle:.33}
  case 'grade':return {throttle:.32}
  default:return {throttle:1}
 }
}
function trace(C,model,spec,scenario,fps,save){
 const [kind,lane,speed,ticks,range='4H']=spec
 const g=new C(),clock=new FixedClock(),hash=createHash('sha256'),curve=[]
 const custom=model==='experimental-tire'
 try{
  if(C===Game){assert.equal(g.drive.tireModel,'legacy-raycast');g.drive.tireModel=model}
  g.drive.scenario=scenario;g.drive.range=range;g.select(lane)
  if(kind.startsWith('split'))g.reset({x:56.25,y:1.35,z:-128})
  for(let i=0;i<90;i++)g.step({})
  const b=g.chassis,start=b.translation(),resets=g.resets
  if(speed){
   b.setLinvel({x:0,y:0,z:speed/3.6},true)
   // Match the initial tire surface speed to the imposed chassis velocity.
   for(const w of g.drive.wheels)w.omega=speed/3.6/config.car.radius
  }
  if(kind==='grade'){
   const a=5*Math.PI/180
   g.world.gravity={x:0,y:-9.81*Math.cos(a),z:-9.81*Math.sin(a)}
   b.wakeUp()
  }
  let wrapped=0,passes=0
  let stop=null,t30=null,t60=null,peak=0,loss=0,locks=0,slip=0,peakG=0,peakRoll=0,maxYaw=0
  while(clock.tick<ticks)clock.advance(1/fps,n=>{
   // Continue the flat strip before any wheel can leave the material.
   // Only Z is translated. No vehicle reset or change of wheel momentum.
   if(kind==='stop'&&b.translation().z>-60){
    const p=b.translation()
    b.setTranslation({x:p.x,y:p.y,z:p.z-68},true)
    wrapped+=68;passes++
   }
   const input=command(kind,n)
   g.step(input)
   const t=g.telemetry(),w=t.wheels,v=b.linvel(),s=Math.hypot(v.x,v.z)
   assert.equal(g.resets,resets)
   if(input.brake&&s<.1&&stop===null)stop=wrapped+b.translation().z-start.z
   if(kind==='launch'&&s>=30/3.6&&t30===null)t30=(n+1)/60
   if(kind==='launch'&&s>=60/3.6&&t60===null)t60=(n+1)/60
   const state=[g.snapshot(),b.angvel(),t.rpm,t.gear,w.map(a=>[a.contact,a.length,a.load,a.angle,a.force,a.brake,a.slip,a.lateral,a.omega,a.appliedGrip])]
   hash.update(JSON.stringify(state,(_,x)=>{if(typeof x==='number')assert(Number.isFinite(x));return x}))
   if(!save)return
   if(w.some(a=>!a.contact))loss++
   if(w.some(a=>a.lockCandidate))locks++
   peakG=Math.max(peakG,Math.abs(t.dynamics.lateralG))
   peakRoll=Math.max(peakRoll,Math.abs(t.roll))
   maxYaw=Math.max(maxYaw,Math.abs(t.yaw))
   for(const [i,a] of w.entries()){
    if(a.contact)slip=Math.max(slip,Math.abs(a.slip))
    if(kind==='stop'&&a.contact)assert.equal(a.terrain.kind,['asphalt','gravel','dirt','mud'][lane])
    if(!custom){assert.equal(a.patch,null);continue}
    assert.equal(g.vehicle.wheelEngineForce(i),0)
    assert.equal(g.vehicle.wheelBrake(i),0)
    assert(g.vehicle.wheelForwardImpulse(i)===0)
    assert(g.vehicle.wheelSideImpulse(i)===0)
    const p=a.patch
    assert(p.peak<=1+1e-9)
    peak=Math.max(peak,p.peak)
    if(!a.contact)assert(p.ix===0&&p.iy===0&&p.slip===null)
   }
   curve.push({n,input,velocity:v,...t,wheels:w.map(a=>({...a}))})
  })
  const digest=hash.digest('hex')
  if(save){
   const id=[kind,lane,speed,range,scenario,model].join('-')
   const item={id,ticks,model,digest,stop,t30,t60,peak,loss,locks,slip,peakG,peakRoll,maxYaw,
    passes,dz:wrapped+b.translation().z-start.z,dx:b.translation().x-start.x,finalSpeed:Math.hypot(b.linvel().x,b.linvel().z)}
   console.log('VCROW',JSON.stringify(item))
   report.rows.push(item)
   writeFileSync(folder+'/'+id+'.json.gz',gzipSync(JSON.stringify({item,curve})))
   if(kind==='stop')assert(stop!==null)
   if(kind==='launch')assert(t30!==null)
   g.reset()
   assert(g.drive.wheels.every(w=>w.omega===0&&w.patch===null))
  }
  return digest
 }finally{g.dispose()}
}
for(const spec of cases)for(const scenario of ['dry','wet']){
 const old=trace(Previous,'legacy-raycast',spec,scenario,60,false)
 for(const model of ['legacy-raycast','experimental-tire']){
  const now=trace(Game,model,spec,scenario,60,true)
  if(model==='legacy-raycast')assert.equal(now,old)
  for(const fps of [30,120])assert.equal(trace(Game,model,spec,scenario,fps,false),now)
 }
}
writeFileSync(folder+'/summary.json',JSON.stringify(report,null,2))
console.log('VCRESULT',report.rows.length)
