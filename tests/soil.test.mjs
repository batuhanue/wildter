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
  const ray=(u,v)=>g.world.castRay(new R.Ray({x:u,y:height(u,v)+3,z:v},{x:0,y:-1,z:0}),6,true,undefined,undefined,undefined,g.chassis)?.timeOfImpact
  for(let i=0;i<120;i++)g.step({brake:1})
  const initial=g.chassis.translation(),contact=g.drive.wheels[0].point
  const before=ray(contact.x,contact.z)
  const initialDepth=r.depth(contact.x,contact.z)
  console.log('SOIL static',JSON.stringify({before,contact,tiles:r.tiles.size,depth:r.depth(contact.x,contact.z)}))
  const t=performance.now()
  for(let i=0;i<240;i++){
   g.step({throttle:.7})
   if(i%60===59)console.log('SOIL run',i,g.drive.speed,g.drive.sink[0],g.drive.wheels[0].slip,g.drive.wheels[0].load)
  }
  const elapsed=performance.now()-t
  const end=g.chassis.translation()
  const delta=ray(contact.x,contact.z)-before
  const depth=r.depth(contact.x,contact.z)
  console.log('SOIL measured',JSON.stringify({delta,depth,initial,end,tiles:r.tiles.size,rebuilds:g.soil.rebuilds,ms240:elapsed}))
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
 }finally{g.dispose();useValley(false)}
})
