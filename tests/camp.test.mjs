import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {CAMP_COST,BACKPACK_SLOTS,TRUNK_SLOTS} from '../src/simulation/camp.ts'
import {DayCycle} from '../src/simulation/time.ts'
import {height,buildWorld} from '../src/world.ts'

await R.init()
useValley(true)
// Open ground by the start for a fire with a tent beside it, wherever the forest leaves room.
const [fireSpot,tentSpot]=(()=>{
 const {blocks}=buildWorld(),free=(x,z)=>!blocks.some(b=>Math.abs(b.x-x)<b.w/2+3&&Math.abs(b.z-z)<b.d/2+3),at=(x,z)=>({x,y:height(x,z),z})
 for(let r=0;r<40;r+=2)for(let a=0;a<6.28;a+=.4){
  const x=34+Math.cos(a)*r,z=-84+Math.sin(a)*r
  if(free(x,z)&&free(x+4,z-2)&&Math.abs(height(x,z)-height(x+4,z-2))<.8)return [at(x,z),at(x+4,z-2)]
 }
 throw Error('no open ground by the start')
})()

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
  const campSpot=fireSpot
  const fireRes=g.camp.buildFire(campSpot,0,g.chassis)
  assert.equal(fireRes.ok,true,fireRes.message)
  assert.equal(g.camp.inventory.wood,0)
  assert.equal(g.camp.fires.filter(q=>!q.fixed).length,1)
  assert.equal(g.camp.fires.filter(q=>!q.fixed)[0].lit,false)

  // Without matches, interacting with the campfire refuses to light it
  const f0=g.camp.fires.filter(q=>!q.fixed)[0]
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
  const tentRes=g.camp.buildTent(tentSpot,0,g.chassis)
  assert.equal(tentRes.ok,true,tentRes.message)
  assert.equal(g.camp.inventory.metal,0)
  assert.equal(g.camp.tents.filter(q=>!q.fixed).length,1)
  g.step({})
  const t0=g.camp.tents.filter(q=>!q.fixed)[0]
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
  assert.equal(g.camp.tents.filter(q=>!q.fixed).length,0)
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
  const tentRes=g.camp.buildTent(tentSpot,0,g.chassis)
  assert.equal(tentRes.ok,true)
  g.camp.backpack.clear()
  // Fill all 8 backpack slots with full stacks of wood (8 * 6 = 48)
  assert.equal(g.camp.backpack.add('wood',48),48)
  assert.equal(g.camp.backpack.canAdd('metal',3),false)

  const blockedPack=g.camp.packTent(g.camp.tents.filter(q=>!q.fixed)[0].id)
  assert.equal(blockedPack.ok,false)
  assert.equal(g.camp.tents.filter(q=>!q.fixed).length,1)

  // Offload wood to trunk -> now packing tent succeeds and reclaims 3 metal
  const offload=g.camp.storeAllInTrunk()
  assert.equal(offload.ok,true)
  assert.equal(g.camp.backpack.usedSlots(),0)
  const okPack=g.camp.packTent(g.camp.tents.filter(q=>!q.fixed)[0].id)
  assert.equal(okPack.ok,true)
  assert.equal(g.camp.inventory.metal,3)
 }finally{g.dispose()}
})

test('campfire burn duration, automatic extinguish, and stoking with wood',()=>{
 const g=new Game()
 try{
  g.camp.backpack.add('wood',6)
  g.camp.backpack.add('matches',1)
  const fireRes=g.camp.buildFire(fireSpot,0,g.chassis)
  assert.equal(fireRes.ok,true)
  const fire=g.camp.fires.filter(q=>!q.fixed)[0]
  assert.equal(fire.lit,false)
  assert.equal(fire.fuel,180)

  // Light the fire
  const target=g.camp.findTarget({x:fire.x,y:fire.y+1.6,z:fire.z-1.3},0,-.55,g.chassis)
  assert(target&&target.kind==='fire'&&target.canLight)
  g.camp.interact(target,1)
  assert.equal(fire.lit,true)

  // Advance 100s -> fuel decreases to 80s
  g.camp.step(100)
  assert.equal(fire.lit,true)
  assert(Math.abs(fire.fuel-80)<1e-6)

  // Stoke with 1 wood -> +90s = 170s, wood drops from 3 to 2
  const stoke1=g.camp.stokeFire(fire.id)
  assert.equal(stoke1.ok,true,stoke1.message)
  assert(Math.abs(fire.fuel-170)<1e-6)
  assert.equal(g.camp.inventory.wood,2)

  // Burn all the way to 0 -> fire extinguishes automatically
  g.camp.step(200)
  assert.equal(fire.fuel,0)
  assert.equal(fire.lit,false)

  // Cannot relight with 0 fuel until wood is added
  const dryTarget=g.camp.findTarget({x:fire.x,y:fire.y+1.6,z:fire.z-1.3},0,-.55,g.chassis)
  assert(dryTarget&&dryTarget.kind==='fire'&&!dryTarget.canLight)

  // Add wood to extinguished fire, then relight
  const stoke2=g.camp.stokeFire(fire.id)
  assert.equal(stoke2.ok,true)
  assert.equal(fire.fuel,90)
  const relightTarget=g.camp.findTarget({x:fire.x,y:fire.y+1.6,z:fire.z-1.3},0,-.55,g.chassis)
  assert(relightTarget&&relightTarget.kind==='fire'&&relightTarget.canLight)
  g.camp.interact(relightTarget,2)
  assert.equal(fire.lit,true)
 }finally{g.dispose()}
})

test('getting cold at night and warming up closer to a lit campfire',()=>{
 const g=new Game()
 try{
  g.time.setTime(23) // Nighttime cold
  const dayState=g.time.state()
  assert.equal(dayState.isNight,true)

  // Start at 60% warmth far from any fire on foot -> warmth drops
  g.thermal.warmth=60
  for(let i=0;i<60;i++)g.thermal.step(1,fireSpot,false,false,g.camp.fires,dayState)
  assert(g.thermal.warmth<50,'player cools down outdoors at night: '+g.thermal.warmth)
  assert.equal(g.thermal.chilling,true)

  // Build and light a campfire
  g.camp.backpack.add('wood',3)
  g.camp.backpack.add('matches',1)
  g.camp.buildFire(fireSpot,0,g.chassis)
  const fire=g.camp.fires.filter(q=>!q.fixed)[0]
  fire.lit=true

  // Closer to the fire delivers stronger heat than further away
  const heatNear=g.thermal.fireHeatAt(fire.x+1.5,fire.z,g.camp.fires)
  const heatMid=g.thermal.fireHeatAt(fire.x+5.5,fire.z,g.camp.fires)
  const heatFar=g.thermal.fireHeatAt(fire.x+10,fire.z,g.camp.fires)
  assert(heatNear>heatMid&&heatMid>0&&heatFar===0)

  // Standing next to the lit fire warms the player back up
  const before=g.thermal.warmth
  for(let i=0;i<20;i++)g.thermal.step(1,{x:fire.x+1.5,y:fire.y,z:fire.z},false,false,g.camp.fires,dayState)
  assert(g.thermal.warmth>before+30,'standing near lit campfire warms player up')
  assert.equal(g.thermal.warming,true)

  // Sitting inside the running vehicle shelters and warms up
  g.thermal.warmth=40
  for(let i=0;i<30;i++)g.thermal.step(1,{x:fire.x+20,y:fire.y,z:fire.z},true,true,g.camp.fires,dayState)
  assert(g.thermal.warmth>60,'running vehicle warms player')
  assert.equal(g.thermal.sheltered,true)
 }finally{g.dispose()}
})

test('custom sleep duration, waking up at night or morning, and vehicle handbrake',()=>{
 const g=new Game()
 try{
  // Build a tent and test waking up at night (23:00) from 09:00 morning
  g.camp.backpack.add('metal',3)
  const tentRes=g.camp.buildTent(tentSpot,0,g.chassis)
  assert.equal(tentRes.ok,true)
  const tentId=g.camp.tents.filter(q=>!q.fixed)[0].id

  g.time.setTime(9)
  const nightWake=g.camp.sleepInTent(tentId,g.time,{mode:'until',targetHour:23})
  assert.equal(nightWake.ok,true)
  assert.equal(g.time.format(),'23:00')
  assert.equal(g.time.state().isNight,true)

  // Sleep 4 custom hours from 23:00 -> Day 2, 03:00 (still night)
  const fourHours=g.camp.sleepInTent(tentId,g.time,{mode:'hours',hours:4})
  assert.equal(fourHours.ok,true)
  assert.equal(g.time.day,2)
  assert.equal(g.time.format(),'03:00')
  assert.equal(g.time.state().isNight,true)

  // Handbrake holds rear wheels strongly and prevents acceleration
  for(let i=0;i<40;i++)g.step({})
  g.drive.handbrake=true
  const startZ=g.chassis.translation().z
  for(let i=0;i<90;i++)g.step({throttle:.6})
  const movedLocked=Math.abs(g.chassis.translation().z-startZ)
  assert(movedLocked<2,'handbrake holds vehicle in place: '+movedLocked)
  assert(g.drive.wheels[2].brake>0&&g.drive.wheels[3].brake>0,'rear wheels braked by handbrake')

  // Release handbrake -> vehicle accelerates normally
  g.drive.handbrake=false
  const zFree=g.chassis.translation().z
  for(let i=0;i<90;i++)g.step({throttle:.7})
  assert(Math.abs(g.chassis.translation().z-zFree)>3,'vehicle drives normally after releasing handbrake')
 }finally{g.dispose()}
})
