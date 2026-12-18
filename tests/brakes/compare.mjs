import R from '@dimforge/rapier3d-compat'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {Game} from '../../src/simulation/game.ts'
import {Game as Prior} from '../../.brake-base/src/simulation/game.ts'
import {FixedClock,config} from '../../src/simulation/core.ts'
import {brakeProfile,brakeAllowance,solveTire} from '../../src/simulation/tire.ts'
await R.init()
const output='test-results/brakes'
mkdirSync(output,{recursive:true})
const results={sha:process.env.GITHUB_SHA,seed:config.seed,rapier:R.version(),brakeProfile,rows:[]}
assert.equal(brakeAllowance(3000,3600,0,.1),3000)
assert.equal(brakeAllowance(3000,2000,2000,.1),3000)
for(const vx of [-20,-6,-.2,0,.2,6,20])for(const vy of [-4,0,4])for(const load of [0,1000,4000,12000]){
 const input={vx,vy,load,omega:vx/.43,radius:.43,mass:390,grip:1.6,dt:1/60,drag:.06,driveNm:0,brakeNm:2500,modulate:true}
 const t=solveTire(input)
 assert(t.peak<=1+1e-9&&t.brakeNm<=input.brakeNm+1e-9)
 if(!load)assert(t.ix===0&&t.iy===0)
 if(load&&Math.abs(vx)>2)assert(!t.locked)
 if(vx!==0)assert(t.fx*vx<=1e-6)
 assert(t.fy*vy<=1e-6)
}
function drive(C,mode,scenario,spec,fps,save){
 const {lane,speed,reverse,loaded,kind}=spec
 const g=new C(),clock=new FixedClock(),hash=createHash('sha256'),rows=[]
 const d=g.drive
 try{
  if(mode!=='legacy')d.tireModel='experimental-tire'
  d.suspensionMode=mode==='legacy'?'controller':mode
  d.scenario=scenario
  g.setLoad(loaded)
  g.select(lane)
  if(kind==='split')g.reset({x:56.25,y:1.35,z:reverse?-119:-128})
  const b=g.chassis
  if(reverse)b.setRotation({x:0,y:1,z:0,w:0},true)
  for(let n=0;n<90;n++)g.step({})
  const sign=reverse?-1:1,start=b.translation(),resets=g.resets
  b.setLinvel({x:0,y:0,z:sign*speed/3.6},true)
  for(const w of d.wheels)w.omega=speed/3.6/config.car.radius
  let prev=start,yaw=0,offset=0,locks=0,releases=0,path=0,stop=null,wraps=0
  const ticks=speed===80?1200:speed===50?640:360
  while(clock.tick<ticks)clock.advance(1/fps,tick=>{
   if(kind==='straight'&&prev.z>-60){
    prev={x:prev.x,y:prev.y,z:prev.z-68}
    b.setTranslation(prev,true);wraps++
   }
   g.step({brake:1,steer:kind==='bend'?.25:0})
   assert.equal(g.resets,resets)
   const t=g.telemetry(),w=t.wheels,p=t.position,v=b.linvel()
   const angle=Math.abs(Math.atan2(Math.sin(t.yaw*Math.PI/180)*sign,Math.cos(t.yaw*Math.PI/180)*sign)*180/Math.PI)
   yaw=Math.max(yaw,angle)
   offset=Math.max(offset,Math.abs(p.x-start.x))
   if(stop===null){
    path+=Math.hypot(p.x-prev.x,p.z-prev.z)
    if(Math.hypot(v.x,v.z)<.1)stop=path
   }
   prev=p
   if(w.some(a=>a.lockCandidate))locks++
   if(w.some(a=>a.patch?.releases>0))releases++
   for(const [i,a] of w.entries()){
    if(mode==='legacy')continue
    assert(a.patch.peak<=1+1e-9)
    if(!a.contact)assert(a.patch.fx===0&&a.patch.fy===0)
    assert(g.vehicle.wheelEngineForce(i)===0&&g.vehicle.wheelBrake(i)===0)
    if(mode==='controller')assert(g.vehicle.wheelForwardImpulse(i)===0&&g.vehicle.wheelSideImpulse(i)===0)
    if(kind==='straight'&&a.contact)assert.equal(a.terrain.kind,['asphalt','gravel','dirt','mud'][lane])
   }
   const row=[tick,p,b.rotation(),v,b.angvel(),w.map(a=>[a.load,a.force,a.brake,a.omega,a.slip,a.lateral,a.patch?.fy,a.pressureReductionN??0,a.patch?.releases??0])]
   hash.update(JSON.stringify(row,(_,x)=>{if(typeof x==='number')assert(Number.isFinite(x));return x}))
   if(save)rows.push(row)
  })
  const digest=hash.digest('hex')
  const item={...spec,scenario,mode,version:C===Game?'current':'baseline',stop,offset,yaw,locks,releases,wraps,digest}
  if(save){
   results.rows.push(item)
   writeFileSync(output+'/'+results.rows.length+'.json.gz',gzipSync(JSON.stringify({item,rows})))
  }
  return item
 }finally{g.dispose()}
}

const errors=[]
function compare(mode,scenario,kind,lane=0,speed=25,loaded=false,reverse=false){
 const spec={lane,speed,reverse,loaded,kind}
 const old=drive(Prior,mode,scenario,spec,60,true)
 const now=drive(Game,mode,scenario,spec,60,true)
 console.log('PAIR',JSON.stringify([old,now]))
 if(mode==='legacy')assert.equal(now.digest,old.digest)
 if(kind==='split'&&mode!=='legacy'){
  for(const fps of [30,120])assert.equal(drive(Game,mode,scenario,spec,fps,false).digest,now.digest)
  if(now.yaw>=old.yaw*.25||now.locks||now.offset>.6||now.stop===null||now.stop>12)errors.push(now)
 }
 if(kind==='straight'&&(!now.stop||now.locks||now.yaw>1))errors.push(now)
 if(kind==='bend'&&(!now.stop||now.yaw<=0||now.locks))errors.push(now)
}
for(const scenario of ['dry','wet']){
 for(const mode of ['legacy','controller','single','multi','sphere']){
  compare(mode,scenario,'split')
  compare(mode,scenario,'split',0,25,true)
  compare(mode,scenario,'split',0,25,false,true)
  if(mode!=='legacy')compare(mode,scenario,'bend')
 }
 for(const lane of [0,1,2,3])for(const speed of [25,50,80])compare('controller',scenario,'straight',lane,speed)
}
writeFileSync(output+'/summary.json',JSON.stringify(results,null,2))
console.log('BRAKES',results.rows.length,errors.length)
assert.deepEqual(errors,[])
