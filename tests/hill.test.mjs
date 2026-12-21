import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {height} from '../src/world.ts'

await R.init()
useValley(true)

// A truck on a tilted grass ramp (plate high above the valley floor, grass below it), nose uphill.
function ramp(g,deg){
 const X=-200,Z=-300,base=height(X,Z)+30,a=deg*Math.PI/180
 const plate=g.world.createCollider(R.ColliderDesc.cuboid(12,.2,80).setTranslation(X,base,Z).setRotation({x:-Math.sin(a/2),y:0,z:0,w:Math.cos(a/2)}).setFriction(1))
 g.reset()
 g.chassis.setTranslation({x:X,y:base-20*Math.sin(a)+1.4,z:Z-20*Math.cos(a)},true)
 g.chassis.setRotation({x:Math.sin(-a/2),y:0,z:0,w:Math.cos(a/2)},true)
 return plate
}
const planar=g=>{const v=g.chassis.linvel();return Math.hypot(v.x,v.z)}

test('the foot brake holds a stopped truck on a 25° slope and stops one rolling back',()=>{
 const g=new Game()
 try{
  ramp(g,25)
  for(let i=0;i<60;i++)g.step({brake:1})
  const p0=g.chassis.translation()
  for(let i=0;i<360;i++)g.step({brake:1})
  const p1=g.chassis.translation()
  assert.ok(Math.hypot(p1.x-p0.x,p1.z-p0.z)<.25,'creeps under the brake')
  // Roll back freely to 2 m/s, then brake: it must come to rest.
  let n=0
  while(planar(g)<2&&n++<600)g.step({})
  for(let i=0;i<300;i++)g.step({brake:1})
  assert.ok(planar(g)<.05,`still rolling at ${planar(g).toFixed(2)} m/s`)
 }finally{g.world.free()}
})

function climb(deg,range,throttle){
 const g=new Game()
 try{
  ramp(g,deg)
  g.drive.range=range
  for(let i=0;i<60;i++)g.step({brake:1})
  const z0=g.chassis.translation().z
  for(let i=0;i<600;i++)g.step({throttle})
  return g.chassis.translation().z-z0
 }finally{g.world.free()}
}

// The torque converter lets the engine flare into its torque band under load instead of bogging
// near idle, so 4H pulls a 28° grass slope from standstill, and 4L with a feathered throttle
// takes 30°, close to the grip limit of μ≈.68.
test('torque converter: 4H climbs 28° from standstill, 4L at half throttle climbs 30°',()=>{
 const h=climb(28,'4H',1),l=climb(30,'4L',.5)
 assert.ok(h>10,`4H climbed only ${h.toFixed(1)} m`)
 assert.ok(l>6,`4L climbed only ${l.toFixed(1)} m`)
})

test('4L climbs a 25° grass ramp: traction control releases wheels that stopped spinning',()=>{
 const g=new Game()
 try{
  ramp(g,25)
  g.drive.range='4L'
  for(let i=0;i<60;i++)g.step({brake:1})
  const z0=g.chassis.translation().z
  for(let i=0;i<600;i++)g.step({throttle:1})
  assert.ok(g.chassis.translation().z-z0>8,`climbed only ${(g.chassis.translation().z-z0).toFixed(1)} m`)
 }finally{g.world.free()}
})
