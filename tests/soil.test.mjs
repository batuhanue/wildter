import {World} from '../server/src/world.mjs'
import {checkState} from '../src/net/protocol.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {useValley} from '../src/valley.ts'
import {height,surfaceAt} from '../src/world.ts'
import {Ruts,footprint} from '../src/simulation/ruts.ts'
import {performance} from 'node:perf_hooks'

test('soil response, pressure and hard surfaces',()=>{
 for(const kind of ['asphalt','rock'])assert.equal(footprint(kind,1,.3,1,2,1),0)
 const depth=(width,spin,speed,wet)=>footprint('dirt',1,width,spin,speed,wet)
 assert.ok(depth(.3,0,4,0)<depth(.3,0,4,1))
 assert.ok(depth(.3,0,4,0)>depth(.5,0,4,0))
 assert.ok(depth(.3,1,4,0)>depth(.3,0,4,0))
 assert.ok(depth(.3,0,12,0)<depth(.3,0,4,0))
 assert.ok(footprint('snow',1,.32,0,4,0)>footprint('gravel',1,.32,0,4,0))
})

test('valley: real wheel pass, collision floor and cold restore',async()=>{
 await R.init()
 useValley(true)
 const g=new Game(),r=g.drive.ruts
 try{
  const x=-700,z=-650
  assert.equal(surfaceAt(x,z),'mud')
  const start={x,y:height(x,z)+1.35,z}
  g.reset(start)
  assert.equal(g.chassis.translation().x,x)
  const ray=(u,v)=>g.world.castRay(new R.Ray({x:u,y:height(u,v)+3,z:v},{x:0,y:-1,z:0}),6,true,undefined,undefined,undefined,g.chassis,c=>!g.drive.axles.some(a=>a.body.handle===c.parent()?.handle))?.timeOfImpact
  for(let i=0;i<120;i++)g.step({brake:1})
  const initial=g.chassis.translation(),contact=g.drive.wheels[0].point
  const before=ray(contact.x,contact.z)
  const initialDepth=r.depth(contact.x,contact.z)
  console.log('SOIL static',JSON.stringify({before,contact,tiles:r.tiles.size,depth:r.depth(contact.x,contact.z)}))
  const t=performance.now()
  for(let i=0;i<240;i++)g.step({throttle:.7})
  const elapsed=performance.now()-t
  const end=g.chassis.translation()
  const delta=ray(contact.x,contact.z)-before
  const depth=r.depth(contact.x,contact.z)
  console.log('SOIL measured',JSON.stringify({delta,depth,initial,end,tiles:r.tiles.size,rebuilds:g.soil.rebuilds,ms240:elapsed}))
  assert.equal(initialDepth,0)
  assert.ok(end.z>initial.z+2)
  assert.ok(delta>.008)
  assert.ok(Math.abs(depth-initialDepth-delta)<.003)
  const saved=Array.from(r.tiles.keys(),k=>[k,r.pack(k)])
  r.clear()
  g.soil.sync(end.x,end.z,end);g.world.step()
  assert.ok(Math.abs(ray(contact.x,contact.z)-before+initialDepth)<.003)
  for(const [k,packed] of saved)assert.ok(r.restore(k,packed))
  assert.equal(r.depth(contact.x,contact.z),depth)
  assert.equal(r.restore('0,0',new Int16Array([1,32767])),false)
  g.reset(start)
  for(let i=0;i<120;i++)g.step({brake:1})
  const drop=initial.y-g.chassis.translation().y
  console.log('SOIL re-entry',JSON.stringify({drop,sink:g.drive.sink,contacts:g.contacts()}))
  assert.ok(drop>.005)
  assert.ok(g.drive.sink.some(d=>d>.008))
  assert.ok(g.contacts().every(Boolean))
  const dry=g.drive.wheels[0].appliedGrip
  g.drive.scenario='wet'
  for(let i=0;i<60;i++)g.step({brake:1})
  const wet=g.drive.wheels[0]
  assert.ok(wet.terrain.waterDepth>.01)
  assert.ok(wet.appliedGrip<dry)
  console.log('SOIL wet',JSON.stringify({dry,wet:wet.appliedGrip,pool:wet.terrain.waterDepth}))
  const pos=g.chassis.translation()
  const floor=ray(contact.x,contact.z)
  g.soil.sync(10,10,{x:10,z:10});g.world.step()
  assert.ok(Math.abs(ray(contact.x,contact.z)-before)<.003)
  g.soil.sync(pos.x,pos.z,pos);g.world.step()
  assert.ok(Math.abs(ray(contact.x,contact.z)-floor)<.003)
 }finally{g.dispose();useValley(false)}
})

test('two drivers, distant observer, late join and replay of an accepted rut',()=>{
 useValley(true)
 try{
  const w=new World(()=>1000)
  const join=id=>{
   const messages=[]
   const p=w.join({id,name:id,color:1},m=>messages.push(m))
   return {p,messages}
  }
  const a=join('first'),b=join('second'),c=join('far')
  const x=-700,z=-650
  const state={seq:1,p:[x,10,z],q:[0,0,0,1],v:[0,0,0],rpm:800,gear:1,steer:0,lights:false,resets:0,walk:null,soil:[]}
  const field=new Ruts(),other=new Ruts()
  field.stamp(x,z,0,1,.32,1,0)
  const soil=field.drain(x,z)
  assert.ok(soil.length>0&&soil.length<=64)
  assert.equal(checkState({...state,soil,p:[0,0,0]}),null)
  assert.equal(checkState({...state,soil:Array(65).fill(soil[0])}),null)
  w.message(b.p,{type:'state',state})
  w.message(c.p,{type:'state',state:{...state,p:[x+180,10,z]}})
  w.message(a.p,{type:'state',state:{...state,soil}})
  w.broadcast()
  const batch=b.messages.find(m=>m.type==='soil').nodes
  assert.equal(c.messages.some(m=>m.type==='soil'),false)
  other.apply(batch);other.apply(batch)
  assert.equal(field.depth(x,z),other.depth(x,z))
  assert.ok(other.depth(x,z)>0)
  assert.ok(other.depth(x+.25,z)<0)
  assert.equal(other.outgoing.size,0)
  const late=join('late')
  w.message(late.p,{type:'state',state})
  w.broadcast()
  assert.deepEqual(late.messages.find(m=>m.type==='soil').nodes,batch)
 }finally{useValley(false)}
})
