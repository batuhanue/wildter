import {test} from 'node:test'
import assert from 'node:assert/strict'
import {useValley,distances,waterLevel} from '../src/valley.ts'
import {buildWorld} from '../src/world.ts'
import {Herds,BEAST} from '../src/simulation/herds.ts'
useValley(true)
const w=buildWorld()
test('animals stand on free ground, away from roads and water',()=>{
 const kinds=new Set(w.herds.map(h=>h.kind));assert.deepEqual([...kinds].sort(),['cow','reindeer','sheep']);assert(w.herds.length>80)
 for(const h of w.herds)for(const [x,z] of h.spots){
  assert(distances(x,z).edge>=3,'road');assert(waterLevel(x,z)<-1e8,'water')
  assert(!w.blocks.some(b=>Math.abs(b.x-x)<b.w/2&&Math.abs(b.z-z)<b.d/2),'inside something solid '+x+' '+z)
 }
})
test('left alone a herd keeps to its own ground and never runs',()=>{
 const h=new Herds(w.herds),home=w.herds[0],eye={x:home.spots[0][0],z:home.spots[0][1]};let moved=0
 for(let i=0;i<60*180;i++){h.step(.05,eye,[]);for(const b of h.beasts)if(b.near){assert(b.speed<=BEAST[b.home.kind].walk+1e-6);assert(b.home.spots.some(s=>Math.hypot(s[0]-b.x,s[1]-b.z)<45));if(b.speed>.1)moved++}}
 assert(moved>1000);for(const b of h.beasts)assert(Number.isFinite(b.x+b.z+b.yaw+b.phase))
})
test('animals get out of the way of a truck driven at them',()=>{
 for(const v of [6,14,22])for(let i=0;i<w.herds.length;i+=9){
  const home=w.herds[i],h=new Herds([home]),b=h.beasts[0],t={x:b.x,z:b.z-60,vx:0,vz:v,truck:true};let near=9
  for(let k=0;k<120/v/.05;k++){t.z+=v*.05;h.step(.05,b,[t]);if(Math.abs(b.z-t.z)<2.3)near=Math.min(near,Math.abs(b.x-t.x))}
  assert(near>1.25,home.kind+' at '+v+' m/s: '+near.toFixed(2))
 }
})
