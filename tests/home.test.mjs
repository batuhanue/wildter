import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {settle} from '../src/simulation/save.ts'
import {HOME} from '../src/home.ts'

await R.init()
useValley(true)

test('a new game starts on foot at the camp with the truck parked in reach',()=>{
 const g=new Game()
 try{
  g.goHome()
  assert(g.walker,'room to stand by the fire')
  settle(g)
  const p=g.chassis.translation(),f=g.walker.feet()
  assert(Math.hypot(p.x-HOME.truck.x,p.z-HOME.truck.z)<.3,`truck stays parked: ${p.x} ${p.z}`)
  assert(Math.hypot(f.x-HOME.x,f.z-HOME.z)<.3)
  assert(g.near(),'the truck can be boarded at once')
 }finally{g.dispose()}
})
test('the Android game starts at the same place',()=>{
 const s=readFileSync(new URL('../godot/scripts/game.gd',import.meta.url),'utf8')
 const n=s.match(/const HOME := (.*)/)[1].match(/-?\d+(\.\d+)?/g).map(Number)
 assert.deepEqual(n,[HOME.x,HOME.z,HOME.yaw,HOME.truck.x,HOME.truck.z,HOME.truck.yaw])
})
