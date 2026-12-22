import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley,bridges,waterLevel} from '../src/valley.ts'
await R.init()
useValley(true)
const {Game}=await import('../src/simulation/game.ts')
const {height}=await import('../src/world.ts')

test('the truck drives over every bridge without falling in',()=>{
 assert.equal(bridges.length,4)
 const g=new Game()
 try{
  for(const b of bridges){
   const s=Math.sin(b.yaw),c=Math.cos(b.yaw),from=-b.length/2-5,x=b.x+s*from,z=b.z+c*from
   assert(waterLevel(b.x,b.z)<b.y,b.road+' deck above the water')
   g.reset({x,y:height(x,z)+1.35,z})
   g.chassis.setRotation({x:0,y:Math.sin(b.yaw/2),z:0,w:Math.cos(b.yaw/2)},true)
   g.drive.handbrake=false
   let along=from,low=1e9
   for(let i=0;i<1500&&along<b.length/2+1;i++){
    g.step({throttle:along<0?.45:.3})
    const p=g.chassis.translation()
    along=(p.x-b.x)*s+(p.z-b.z)*c
    if(Math.abs(along)<b.length/2)low=Math.min(low,p.y-b.y)
   }
   assert(along>b.length/2,`${b.road} crossed, got ${along.toFixed(1)}`)
   assert(low>.2,`${b.road} stayed on the deck, lowest ${low.toFixed(2)}`)
  }
 }finally{g.dispose();useValley(false)}
})
