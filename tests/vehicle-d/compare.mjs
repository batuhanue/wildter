import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {mkdirSync,writeFileSync} from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {Game as Prior} from '../../.vehicle-d-base/src/simulation/game.ts'
import {config,FixedClock} from '../../src/simulation/core.ts'
import {suspensionProfile,barTransfer} from '../../src/simulation/suspension.ts'
await R.init()
const folder='test-results/vehicle-d'
mkdirSync(folder,{recursive:true})
const results={sha:process.env.GITHUB_SHA,seed:config.seed,rapier:R.version(),suspensionProfile,rows:[]}
for(const n of [0,1,2000,11000,config.car.limit])for(const m of [0,200,8000,config.car.limit]){
 const d=barTransfer(n,m,.06,.49,9200)
 assert(d>=0&&d<=m&&d+n<=config.car.limit)
 assert.equal(d+barTransfer(m,n,.49,.06,9200),0)
 if(!n||!m)assert.equal(d,0)
}
const cases=[['right',7],['left',8],['rocks',11],['slalom',0],['split',0],['stop',0],['loaded',0]]
function run(C,kind,lane,mode,wet,bar,fps,save=false){
 const game=new C(),clock=new FixedClock(),hash=createHash('sha256')
 const d=game.drive,custom=mode!=='controller'&&mode!=='legacy'
 const rows=[]
 try{
  d.tireModel=mode==='legacy'?'legacy-raycast':'experimental-tire'
  d.scenario=wet?'wet':'dry'
  if(C===Game){
   d.suspensionMode=custom?mode:'controller'
   if(!bar)d.suspensionTune={...suspensionProfile,frontBar:0,rearBar:0}
  }
  game.setLoad(kind==='loaded')
  game.select(lane)
  if(kind==='split')game.reset({x:56.25,y:1.35,z:-128})
  if(custom)game.vehicle.updateVehicle=()=>{throw Error('duplicate suspension')}
  for(let i=0;i<90;i++)game.step({})
  const b=game.chassis,origin=b.translation(),resets=game.resets
  if(!lane){
   b.setLinvel({x:0,y:0,z:25/3.6},true)
   for(const w of d.wheels)w.omega=25/3.6/config.car.radius
  }
  let miss=0,loss=0,streak=0,longest=0,roll=0,yaw=0,peakBar=0,peakLoad=0,stop=null,shift=0
  const braking=['stop','split'].includes(kind)
  const id=[kind,mode,d.scenario,bar?'bar':'off'].join('-')
  while(clock.tick<250)clock.advance(1/fps,n=>{
   const input=braking?{brake:1}:lane?{throttle:lane===11?.55:.33}:
    {steer:n<160?.4*Math.sin(n*Math.PI/45):0,throttle:.12}
   game.step(input)
   const t=game.telemetry(),w=t.wheels
   assert.equal(game.resets,resets)
   const state=[game.snapshot(),b.angvel(),w.map(a=>[a.angle,a.length,a.load,a.omega,a.slip,a.force,a.contact])]
   hash.update(JSON.stringify(state,(_,x)=>{if(typeof x==='number')assert(Number.isFinite(x));return x}))
   if(!save)return
   if(braking&&stop===null&&Math.hypot(b.linvel().x,b.linvel().z)<.1)stop=b.translation().z-origin.z
   if(w.some(a=>custom?a.springN===null:!a.contact))miss++
   if(w.some(a=>!a.contact||a.load<=0)){loss++;longest=Math.max(longest,++streak)}else streak=0
   roll=Math.max(roll,Math.abs(t.roll));yaw=Math.max(yaw,Math.abs(t.yaw))
   shift=Math.max(shift,Math.abs(t.dynamics.loads.leftShiftN??0))
   for(const i of [0,2])assert.equal(w[i].barN+w[i+1].barN,0)
   for(const a of w){
    peakLoad=Math.max(peakLoad,a.load)
    peakBar=Math.max(peakBar,Math.abs(a.barN))
    if(!bar||!custom)assert(a.barN===0)
    if(custom){
     assert(a.load>=0&&a.load<=config.car.limit+1e-6)
     assert(a.patch.peak<=1+1e-9)
     assert(a.forwardImpulseNs===null&&a.sideImpulseNs===null)
     if(!a.contact)assert(a.patch.ix===0&&a.patch.iy===0&&a.load===0)
    }
   }
   rows.push({n,input,roll:t.roll,yaw:t.yaw,loads:t.dynamics.loads,
    wheels:w.map(a=>[a.contact,a.length,a.springN,a.damperN,a.barN,a.load,a.force])})
  })
  const digest=hash.digest('hex')
  if(save){
   const item={id,digest,miss,loss,longest,roll,yaw,shift,peakBar,peakLoad,stop,dz:b.translation().z-origin.z}
   console.log('VDROW',JSON.stringify(item))
   if(braking)assert(stop!==null)
   else assert(item.dz>5)
   if(custom&&bar&&!braking)assert(peakBar>0)
   results.rows.push(item)
   writeFileSync(folder+'/'+id+'.json.gz',gzipSync(JSON.stringify({item,rows})))
   game.reset()
   assert(game.drive.wheels.every(w=>!w.contact&&w.barN===0&&w.patch===null))
  }
  return digest
 }finally{game.dispose()}
}
for(const [kind,lane] of cases)for(const wet of [false,true]){
 for(const mode of ['legacy','controller','single','multi','sphere']){
  const previous=['legacy','controller'].includes(mode)
  for(const bar of previous?[false]:[false,true]){
   const digest=run(Game,kind,lane,mode,wet,bar,60,true)
   if(previous&&!(mode==='controller'&&['stop','split'].includes(kind)))assert.equal(run(Prior,kind,lane,mode,wet,false,60),digest)
   for(const fps of [30,120])assert.equal(run(Game,kind,lane,mode,wet,bar,fps),digest)
  }
 }
}
writeFileSync(folder+'/summary.json',JSON.stringify(results,null,2))
console.log('VDDONE',results.rows.length)
