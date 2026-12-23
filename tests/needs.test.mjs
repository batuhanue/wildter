import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'

await R.init()
useValley(true)

test('needs drain on the game clock; fountain, fruit, shop and cooking restore them',()=>{
 const g=new Game()
 try{
  const c=g.camp
  assert.ok(c.fountains.length>0&&c.fruitTrees.length>0&&c.shops.length>0)
  assert.ok(c.pickups.some(p=>p.kind==='pallet'))
  c.needs.step(g.time);g.time.minutes+=8*60;c.needs.step(g.time)
  assert.ok(Math.abs(c.needs.thirst-50)<1,`thirst ${c.needs.thirst}`)
  const f=c.fountains[0]
  c.interact({kind:'fountain',fountain:f,label:''},0)
  assert.ok(c.needs.thirst>99)
  c.clock=0
  assert.match(c.interact({kind:'fruit',tree:c.fruitTrees[0],label:''},0),/elma/)
  assert.equal(c.backpack.count('fruit'),3)
  const before=c.needs.hunger;c.eat();assert.ok(c.needs.hunger>before)
  g.freight.money=500;assert.match(c.buy('rod'),/zaten/);c.trunk.remove('rod',1)
  assert.match(c.buy('rod'),/satın/);assert.equal(g.freight.money,380)
  assert.match(c.buy('rod'),/zaten/)
  c.backpack.add('fish',2)
  const fire={id:'f',x:0,y:0,z:0,yaw:0,lit:true,litAt:0,fuel:100,maxFuel:420}
  c.interact({kind:'fire',fire,canLight:true,label:''},0)
  assert.equal(c.backpack.count('cookedFish'),2)
 }finally{g.world.free()}
})
