import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {saveGame,loadGame,parseSave,progress} from '../src/simulation/save.ts'
import {height} from '../src/world.ts'

await R.init()
useValley(true)

test('a saved game resumes where it was left: truck, money, time, warmth, inventory, camp',()=>{
 const a=new Game(),b=new Game()
 try{
  for(let i=0;i<30;i++)a.step({})
  const x=40,z=-20
  a.reset({x,y:height(x,z)+1.35,z})
  const yaw=1.1
  a.chassis.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true)
  for(let i=0;i<20;i++)a.step({})
  a.freight.money=1234;a.freight.deliveries=5
  a.time.day=3;a.time.minutes=20*60+15
  a.thermal.warmth=61
  a.camp.backpack.add('wood',4);a.camp.trunk.add('metal',2)
  a.camp.pickups[0].collected=true
  a.drive.range='4L'
  const saved=JSON.parse(JSON.stringify(saveGame(a)))
  assert.ok(parseSave(saved))
  assert.ok(progress(saved)>0)
  assert.equal(loadGame(b,saved),true)
  const p=b.chassis.translation()
  assert.ok(Math.hypot(p.x-a.chassis.translation().x,p.z-a.chassis.translation().z)<1,'truck at its saved spot')
  const q=b.chassis.rotation(),by=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x))
  assert.ok(Math.abs(by-saved.truck.yaw)<.01,'heading restored')
  assert.equal(b.freight.money,1234);assert.equal(b.freight.deliveries,5)
  assert.equal(b.time.day,3);assert.equal(Math.round(b.time.minutes),20*60+15)
  assert.equal(b.thermal.warmth,61)
  assert.equal(b.camp.backpack.count('wood'),4);assert.equal(b.camp.trunk.count('metal'),2)
  assert.equal(b.camp.trunk.count('matches'),1)
  assert.equal(b.camp.pickups[0].collected,true)
  assert.equal(b.drive.range,'4L')
  for(let i=0;i<60;i++)b.step({})
  assert.ok(Number.isFinite(b.chassis.translation().y))
 }finally{a.dispose();b.dispose()}
})
test('a damaged or foreign save changes nothing',()=>{
 const g=new Game()
 try{
  g.freight.money=50
  for(const bad of [null,{},{v:99},{v:1,at:1,truck:{x:'a'}},'text'])assert.equal(loadGame(g,bad),false)
  assert.equal(g.freight.money,50)
 }finally{g.dispose()}
})
