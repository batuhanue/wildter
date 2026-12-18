import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {CAMP_COST} from '../src/simulation/camp.ts'
import {height} from '../src/world.ts'

await R.init()
useValley(true)

test('trunk opening, matchbox pickup, wood/metal foraging, campfire lighting and tent pitching',()=>{
 const g=new Game()
 try{
  for(let i=0;i<30;i++)g.step({})
  assert(g.leave(),'exited vehicle')
  assert.equal(g.camp.trunkOpen,false)
  assert.equal(g.camp.matchesInTrunk,true)
  assert.equal(g.camp.inventory.matches,false)

  // Stand directly behind the truck looking forward (+Z) toward the tailgate
  const tp=g.camp.trunkPoint(g.chassis)
  const eye={x:tp.x,y:tp.y+.8,z:tp.z-1.2}

  // Cannot build fire or tent before collecting materials
  assert.equal(g.camp.buildFire({x:10,y:height(10,-85),z:-85},0,g.chassis).ok,false)
  assert.equal(g.camp.buildTent({x:10,y:height(10,-80),z:-80},0,g.chassis).ok,false)

  // Collect 3 wood and 3 metal pickups via findTarget + interact
  const woods=g.camp.pickups.filter(p=>p.kind==='wood').slice(0,CAMP_COST.wood)
  const metals=g.camp.pickups.filter(p=>p.kind==='metal').slice(0,CAMP_COST.metal)
  assert.equal(woods.length,3)
  assert.equal(metals.length,3)
  for(const item of [...woods,...metals]){
   const t=g.camp.findTarget({x:item.x,y:item.y+1.6,z:item.z-1.1},0,-.65,g.chassis)
   assert(t&&t.kind==='pickup'&&t.item.id===item.id,'targeted pickup '+item.id)
   g.camp.interact(t,1)
   assert.equal(item.collected,true)
  }
  assert.equal(g.camp.inventory.wood,3)
  assert.equal(g.camp.inventory.metal,3)

  // Place campfire on clear meadow ground away from truck/buildings (before taking matches)
  const campSpot={x:22,y:height(22,-84),z:-84}
  const fireRes=g.camp.buildFire(campSpot,0,g.chassis)
  assert.equal(fireRes.ok,true,fireRes.message)
  assert.equal(g.camp.inventory.wood,0)
  assert.equal(g.camp.fires.length,1)
  assert.equal(g.camp.fires[0].lit,false)

  // Without matches, interacting with the campfire refuses to light it
  const f0=g.camp.fires[0]
  const fireTargetNoMatch=g.camp.findTarget({x:f0.x,y:f0.y+1.6,z:f0.z-1.3},0,-.55,g.chassis)
  assert(fireTargetNoMatch&&fireTargetNoMatch.kind==='fire'&&!fireTargetNoMatch.canLight)
  g.camp.interact(fireTargetNoMatch,2)
  assert.equal(f0.lit,false)

  // Open trunk -> take matchbox -> close trunk
  const tOpen=g.camp.findTarget(eye,0,-.45,g.chassis)
  assert(tOpen&&tOpen.kind==='trunk'&&tOpen.action==='open')
  g.camp.interact(tOpen,3)
  assert.equal(g.camp.trunkOpen,true)

  const tMatch=g.camp.findTarget(eye,0,-.45,g.chassis)
  assert(tMatch&&tMatch.kind==='trunk'&&tMatch.action==='matches')
  g.camp.interact(tMatch,4)
  assert.equal(g.camp.inventory.matches,true)
  assert.equal(g.camp.matchesInTrunk,false)

  const tClose=g.camp.findTarget(eye,0,-.45,g.chassis)
  assert(tClose&&tClose.kind==='trunk'&&tClose.action==='close')
  g.camp.interact(tClose,5)
  assert.equal(g.camp.trunkOpen,false)

  // Now light the campfire with matches!
  const fireTargetMatch=g.camp.findTarget({x:f0.x,y:f0.y+1.6,z:f0.z-1.3},0,-.55,g.chassis)
  assert(fireTargetMatch&&fireTargetMatch.kind==='fire'&&fireTargetMatch.canLight)
  g.camp.interact(fireTargetMatch,6)
  assert.equal(f0.lit,true)

  // Pitch the tent nearby (consumes 3 metal parts & registers physics collider)
  const tentRes=g.camp.buildTent({x:26,y:height(26,-86),z:-86},0,g.chassis)
  assert.equal(tentRes.ok,true,tentRes.message)
  assert.equal(g.camp.inventory.metal,0)
  assert.equal(g.camp.tents.length,1)
  g.step({})
  const t0=g.camp.tents[0]
  const hit=g.world.castRay(new R.Ray({x:t0.x,y:t0.y+3,z:t0.z},{x:0,y:-1,z:0}),4,true)
  assert(hit&&hit.timeOfImpact<2.2,'tent collider blocks raycast')
 }finally{g.dispose()}
})
