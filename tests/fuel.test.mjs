import test from 'node:test'
import assert from 'node:assert/strict'
import {useValley,lots} from '../src/valley.ts'
import {FUEL,Fuel,hoseLine} from '../src/simulation/fuel.ts'
useValley(true)
const DT=1/60,at={x:0,z:0},run=(f,s,feet=at,filler=at,speed=0)=>{for(let i=0;i<s*60;i++)f.step(DT,feet,filler,speed)}
const make=(money=1000)=>{const f=new Fuel();let m=money;f.wallet={get:()=>m,spend:n=>m>=n&&(m-=n,true)};f.pumps=[{x:1.5,y:0,z:0,yaw:0}];return f}

test('the engine burns by the work it does, warns once and runs dry',()=>{
 const idle=make(),work=make();for(let i=0;i<3600;i++){idle.burn(DT,0);work.burn(DT,60)}
 const a=FUEL.start-idle.tank,b=FUEL.start-work.tank
 assert.ok(a>.15&&a<.3,`idle ${a} L/min`);assert.ok(b>3&&b<5,`60 kW ${b} L/min`)
 work.messages.length=0;for(let i=0;i<60*60*20;i++)work.burn(DT,60)
 assert.equal(work.tank,0);assert.equal(work.messages.length,2);work.rescue();assert.equal(work.tank,FUEL.tow)
})
test('the nozzle goes from the pump to the tank, stops by itself when full and is paid by the litre',()=>{
 const f=make();f.tank=30
 let [held]=f.use('pump',0,null);assert.equal(held,'nozzle');[held]=f.use('filler',0,held);assert.equal(held,null);assert.ok(f.nozzle.flow)
 run(f,25);assert.ok(Math.abs(f.tank-FUEL.size)<1e-6);assert.equal(f.nozzle.flow,false);assert.equal(f.nozzle.paid,200);assert.equal(f.wallet.get(),800);assert.equal(f.clicks,1)
 ;[held]=f.use('filler',0,null);assert.equal(held,'nozzle');[held]=f.use('pump',0,held);assert.equal(held,null);assert.equal(f.nozzle,null)
})
test('it stops with the money, and drops back on its hook when the truck or the player leaves',()=>{
 const f=make(20);f.tank=30;f.use('pump',0,null);f.use('filler',0,'nozzle');run(f,10)
 assert.ok(Math.abs(f.tank-35)<.3,`${f.tank}`);assert.equal(f.wallet.get(),0);assert.equal(f.nozzle.flow,false)
 run(f,.1,at,{x:12,z:0});assert.equal(f.nozzle,null)
 const g=make();g.use('pump',0,null);run(g,.1,{x:20,z:0});assert.equal(g.nozzle,null)
 assert.match(make(0).use('pump',0,null)[1],/Tabancayı/);const h=make(0);h.use('pump',0,null);assert.equal(h.use('filler',0,'nozzle')[0],'nozzle')
})
test('the can is carried, poured, filled at the pump and saved where it stands',()=>{
 const f=make();f.tank=2;let [held]=f.use('can',0,null);assert.equal(held,'jerrycan');f.use('filler',0,held);run(f,20)
 assert.equal(f.can,0);assert.ok(Math.abs(f.tank-22)<1e-6);assert.equal(f.pouring,false)
 ;[held]=f.use('can',0,held);assert.equal(held,null);assert.equal(f.at,'truck')
 f.use('pump',0,null);[held]=f.use('can',0,'nozzle');run(f,12);assert.ok(Math.abs(f.can-FUEL.can)<1e-6)
 f.at={x:5,z:6,yaw:1};const g=make();g.restore(JSON.parse(JSON.stringify(f.snapshot())),1000);assert.deepEqual(g.at,f.at);assert.equal(g.can,FUEL.can);assert.ok(Math.abs(g.tank-f.tank)<.01)
 f.at='hand';g.restore(f.snapshot(),1000);assert.equal(g.at,'truck');g.restore({tank:NaN,can:'x',at:[1]},1000);assert.equal(g.tank,FUEL.start);assert.equal(g.at,'truck')
})
test('three stations sell diesel, and the hose never dives under the ground',async()=>{
 const {buildWorld,height}=await import('../src/world.ts'),pumps=buildWorld().services.filter(s=>s.kind==='fuel')
 assert.equal(pumps.length,lots.filter(l=>l.id==='fuel_station').length);assert.equal(pumps.length,3)
 for(const q of pumps){
  const p={x:q.x,y:height(q.x,q.z)+.34,z:q.z,yaw:q.yaw},s=Math.sin(p.yaw),c=Math.cos(p.yaw)
  for(const [u,v,turn] of [[-1,2.6,0],[-1,2.6,Math.PI]]){
   const x=p.x+u*c+v*s,z=p.z-u*s+v*c,yaw=p.yaw+Math.PI/2+turn,end=[x+.9*Math.cos(yaw),height(x,z)+1,z-.9*Math.sin(yaw)],l=hoseLine(p,end,{x,z,yaw})
   for(const [a,b,d] of l)assert.ok(b>height(a,d)-.01,`${b} ${height(a,d)}`)
   assert.ok(l.every((q,i)=>!i||Math.hypot(q[0]-l[i-1][0],q[1]-l[i-1][1],q[2]-l[i-1][2])<1.2))
  }
 }
})
