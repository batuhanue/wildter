import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {height} from '../src/world.ts'

await R.init()
useValley(true)

test('exit vehicle when stopped, walk on terrain, park brake holds, board near door',()=>{
 const g=new Game()
 try{
  for(let i=0;i<60;i++)g.step({})
  assert.equal(g.walker,undefined)

  // Cannot exit while moving above threshold.
  for(let i=0;i<90;i++)g.step({throttle:1})
  const moving=g.chassis.linvel()
  assert(Math.hypot(moving.x,moving.y,moving.z)>Game.seat.exitSpeed)
  assert.equal(g.leave(),false)
  assert.equal(g.walker,undefined)

  // Brake to a stop, then exit via seatPending.
  for(let i=0;i<150;i++)g.step({brake:1})
  g.seatPending=true
  g.step({})
  assert(g.walker,'walker spawned next to vehicle')
  assert(g.near(),'walker starts within door reach')
  const parked=g.chassis.translation()

  // Walk away from the vehicle; throttle inputs must not move the parked truck.
  g.walk={forward:1,strafe:0,run:true,jump:false,yaw:0}
  for(let i=0;i<90;i++)g.step({throttle:1})
  const afterWalk=g.walker.feet()
  const truckNow=g.chassis.translation()
  assert(Math.hypot(truckNow.x-parked.x,truckNow.z-parked.z)<.15,'parked truck stays put')
  assert(afterWalk.z>parked.z+4,'walker moved forward across terrain')
  assert(Math.abs(afterWalk.y-height(afterWalk.x,afterWalk.z))<.45,'walker follows terrain elevation')
  assert.equal(g.near(),false,'too far to board')

  // Pressing seat while far away keeps player on foot.
  g.seatPending=true
  g.step({})
  assert(g.walker,'still on foot when out of reach')

  // Walk back within reach and board.
  const toCar=Math.atan2(truckNow.x-afterWalk.x,truckNow.z-afterWalk.z)
  g.walk={forward:1,strafe:0,run:true,jump:false,yaw:toCar}
  for(let i=0;i<120&&!g.near();i++)g.step({})
  assert(g.near(),'walked back to door')
  g.seatPending=true
  g.step({})
  assert.equal(g.walker,undefined,'boarded vehicle')
 }finally{g.dispose()}
})
