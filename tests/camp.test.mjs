import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {CAMP_COST,BACKPACK_SLOTS,TRUNK_SLOTS} from '../src/simulation/camp.ts'
import {DayCycle} from '../src/simulation/time.ts'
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

  // Target the tent, sleep until morning, then pack up the tent to reclaim 3 metal parts
  g.time.setTime(22.5)
  assert.equal(g.time.state().isNight,true)
  const tentTarget=g.camp.findTarget({x:t0.x,y:t0.y+1.6,z:t0.z-1.8},0,-.45,g.chassis)
  assert(tentTarget&&tentTarget.kind==='tent'&&tentTarget.tent.id===t0.id,'targeted placed tent')
  const sleepRes=g.camp.sleepInTent(t0.id,g.time)
  assert.equal(sleepRes.ok,true)
  assert.equal(g.time.day,2)
  assert.equal(g.time.format(),'07:00')
  assert.equal(g.time.state().isNight,false)

  const packRes=g.camp.packTent(t0.id)
  assert.equal(packRes.ok,true,packRes.message)
  assert.equal(packRes.returned,CAMP_COST.metal)
  assert.equal(g.camp.tents.length,0)
  assert.equal(g.camp.inventory.metal,3)
  g.step({})
  const hitAfter=g.world.castRay(new R.Ray({x:t0.x,y:t0.y+3,z:t0.z},{x:0,y:-1,z:0}),4,true)
  assert(!hitAfter||hitAfter.timeOfImpact>2.4,'tent collider removed after packing')
 }finally{g.dispose()}
})

test('day-night cycle progression and sleep rollover',()=>{
 const cycle=new DayCycle()
 assert.equal(cycle.day,1)
 assert.equal(cycle.format(),'09:00')
 assert.equal(cycle.state().isNight,false)

 // Advance 14 hours -> 23:00 night
 cycle.step((14*60)/cycle.minutesPerSec)
 assert.equal(cycle.day,1)
 assert.equal(cycle.format(),'23:00')
 assert.equal(cycle.state().isNight,true)

 // Sleep from 23:00 -> Day 2, 07:00 (8 hours slept)
 const slept=cycle.sleepUntilMorning(7)
 assert.equal(slept.day,2)
 assert.equal(slept.timeText,'07:00')
 assert.equal(slept.hoursSlept,8)

 // After midnight (02:00) sleeping until morning stays on the same day (5 hours slept)
 cycle.setTime(2)
 const nap=cycle.sleepUntilMorning(7)
 assert.equal(nap.day,2)
 assert.equal(nap.hoursSlept,5)
})

test('backpack and trunk inventory storage, stacking, capacity and tent pack guard',()=>{
 const g=new Game()
 try{
  assert.equal(g.camp.backpack.capacity,BACKPACK_SLOTS)
  assert.equal(g.camp.trunk.capacity,TRUNK_SLOTS)

  // Cannot transfer while trunk is closed
  g.camp.backpack.add('wood',4)
  assert.equal(g.camp.storeInTrunk('wood',2).ok,false)

  // Open trunk and store wood, take matches, then transfer all
  g.camp.trunkOpen=true
  const storeRes=g.camp.storeInTrunk('wood',3)
  assert.equal(storeRes.ok,true)
  assert.equal(g.camp.backpack.count('wood'),1)
  assert.equal(g.camp.trunk.count('wood'),3)

  const takeMatch=g.camp.takeFromTrunk('matches',1)
  assert.equal(takeMatch.ok,true)
  assert.equal(g.camp.inventory.matches,true)
  assert.equal(g.camp.matchesInTrunk,false)

  // Pitch a tent, fill backpack completely, verify packTent refuses cleanly without losing metal
  g.camp.backpack.add('metal',3)
  const tentRes=g.camp.buildTent({x:26,y:height(26,-86),z:-86},0,g.chassis)
  assert.equal(tentRes.ok,true)
  g.camp.backpack.clear()
  // Fill all 6 backpack slots with full stacks of wood (6 * 6 = 36)
  assert.equal(g.camp.backpack.add('wood',36),36)
  assert.equal(g.camp.backpack.canAdd('metal',3),false)

  const blockedPack=g.camp.packTent(g.camp.tents[0].id)
  assert.equal(blockedPack.ok,false)
  assert.equal(g.camp.tents.length,1)

  // Offload wood to trunk -> now packing tent succeeds and reclaims 3 metal
  const offload=g.camp.storeAllInTrunk()
  assert.equal(offload.ok,true)
  assert.equal(g.camp.backpack.usedSlots(),0)
  const okPack=g.camp.packTent(g.camp.tents[0].id)
  assert.equal(okPack.ok,true)
  assert.equal(g.camp.inventory.metal,3)
 }finally{g.dispose()}
})
