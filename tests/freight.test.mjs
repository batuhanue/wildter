import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley,distances} from '../src/valley.ts'
import {buildWorld,height} from '../src/world.ts'
import {Game} from '../src/simulation/game.ts'
import {Freight,FREIGHT} from '../src/simulation/freight.ts'
await R.init()
useValley(true)

const park=(g,x,z,rot={x:0,y:0,z:0,w:1})=>{
 const b=g.chassis
 b.setTranslation({x,y:height(x,z)+1.35,z},true);b.setRotation(rot,true)
 b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true)
}
const brake={brake:1}

test('logging yards and sawmill depots sit on the road network',()=>{
 const w=buildWorld()
 assert.equal(w.yards.length,3)
 assert.equal(w.depots.length,7)
 for(const s of [...w.yards,...w.depots])assert(distances(s.x,s.z).edge<1,'stop on road '+s.id)
 for(const d of w.depots)assert(w.sites.some(s=>s.id==='lumber_mill'&&Math.hypot(s.x-d.x,s.z-d.z)<25),'sawmill by '+d.id)
 assert.equal(new Set(w.depots.map(d=>d.id)).size,7)
})

test('job board offers deterministic, priced hauls',()=>{
 const w=buildWorld(),a=new Freight(w.yards,w.depots,3),b=new Freight(w.yards,w.depots,3)
 assert.equal(a.offers.length,FREIGHT.offers)
 assert.deepEqual(a.offers,b.offers)
 for(const j of a.offers){
  assert(j.logs>=FREIGHT.minLogs&&j.logs<=FREIGHT.maxLogs)
  assert(j.pay>=100&&j.par>60)
 }
 assert.equal(a.accept('nope').ok,false)
 assert.equal(a.accept(a.offers[0].id).ok,true)
 assert.equal(a.accept(a.offers[1].id).ok,false)
 assert.equal(a.phase,'toYard')
})

test('load at the yard, haul with real weight, deliver for pay',()=>{
 const g=new Game()
 try{
  const job=g.freight.offers[0],empty=g.chassis.mass()
  g.freight.accept(job.id)
  g.reset({x:job.from.x,y:height(job.from.x,job.from.z)+1.35,z:job.from.z})
  for(let i=0;i<60*(FREIGHT.loadSeconds+3)&&!g.freight.cargo;i++)g.step(brake)
  assert(g.freight.cargo,'loaded')
  assert.equal(g.freight.phase,'toDepot')
  assert(Math.abs(g.chassis.mass()-empty-job.logs*FREIGHT.logMass)<1,'cargo mass')
  park(g,job.to.x,job.to.z)
  for(let i=0;i<60*(FREIGHT.unloadSeconds+3)&&g.freight.active;i++)g.step(brake)
  assert.equal(g.freight.active,undefined)
  assert(g.freight.money>0&&g.freight.deliveries===1)
  assert(Math.abs(g.chassis.mass()-empty)<1,'cargo removed')
  assert(g.freight.events.some(e=>e.tone==='good'&&e.text.startsWith('Teslim')))
 }finally{g.dispose()}
})

test('a rollover or a recovery spills the load',()=>{
 const g=new Game()
 try{
  for(const how of ['roll','reset']){
   const job=g.freight.offers[0]
   g.freight.accept(job.id)
   g.reset({x:job.from.x,y:height(job.from.x,job.from.z)+1.35,z:job.from.z})
   for(let i=0;i<60*(FREIGHT.loadSeconds+3)&&!g.freight.cargo;i++)g.step(brake)
   assert(g.freight.cargo)
   if(how==='roll'){park(g,job.from.x+40,job.from.z,{x:Math.SQRT1_2,y:0,z:0,w:Math.SQRT1_2});g.step({})}
   else g.reset()
   assert.equal(g.freight.active,undefined,how)
   assert(g.freight.events.at(-1).tone==='bad')
   g.step({})
   assert.equal(g.cargo,undefined)
  }
  assert.equal(g.freight.money,0)
 }finally{g.dispose()}
})
