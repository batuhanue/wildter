import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {useValley} from '../src/valley.ts'
import {height} from '../src/world.ts'
import {droop,stopForce} from '../src/simulation/liveAxle.ts'

test('Lab end zones resist only the approach to each stop',()=>{
 assert.equal(stopForce(.22,2),0)
 assert.ok(stopForce(.045,1)>stopForce(.045,-1)&&stopForce(.045,-1)>0)
 assert.ok(stopForce(.45,-1)<stopForce(.45,1)&&stopForce(.45,1)<0)
 assert.ok(stopForce(.46,0)<2*stopForce(.445,0))
})

test('chassis hoist: unload, droop, strap, asymmetric hit, lower, reset',async()=>{
 await R.init()
 useValley(true)
 const g=new Game()
 try{
  const b=g.chassis,axles=g.drive.axles,w=g.drive.wheels
  assert.equal(axles.length,2)
  assert.ok(Math.abs(g.telemetry().mass-1800)<.1)
  const floor=height(0,-93)+4
  g.world.createCollider(R.ColliderDesc.cuboid(5,.1,5).setTranslation(0,floor-.1,-93))
  b.setTranslation({x:0,y:floor+1.2,z:-93},true)
  for(let i=0;i<240;i++)g.step({brake:1})
  const p=b.translation()
  const avg=()=>w.reduce((s,t)=>s+t.length/4,0)
  const initial=avg()
  assert.ok(w.every(t=>t.contact&&t.load>2000))
  // Only the chassis is moved by the hoist. Both axles stay dynamic.
  b.setBodyType(R.RigidBodyType.KinematicPositionBased,true)
  function hoist(mm){
   b.setNextKinematicTranslation({x:p.x,y:p.y+mm/1000,z:p.z})
   g.step({brake:1})
  }
  let firstAir=0
  for(let mm=3;mm<=480;mm+=3){
   hoist(mm)
   assert.ok(w.every(t=>t.powerW>=0&&Number.isFinite(t.oilC)&&Number.isFinite(t.stopN)))
   if(mm===150){
    assert.ok(w.every(t=>t.contact&&t.load<1400&&t.length>.33))
    console.log('LIFT partial',avg(),w.map(t=>Math.round(t.load)))
   }
   if(!firstAir&&w.every(t=>!t.contact))firstAir=mm
  }
  for(let i=0;i<90;i++)hoist(480)
  console.log('LIFT travel',initial,firstAir,avg())
  assert.ok(firstAir>200&&firstAir<300)
  assert.ok(w.every(t=>!t.contact&&t.load===0&&Math.abs(t.length-droop)<.004))
  const a=axles[0]
  a.body.applyImpulseAtPoint({x:0,y:70,z:0},a.tyres[0].translation(),true)
  let peak=0
  for(let i=0;i<150;i++){
   hoist(480)
   peak=Math.max(peak,Math.abs(w[0].length-w[1].length))
   assert.ok(w.every(t=>t.length<=droop+.008&&!t.contact))
  }
  console.log('LIFT recovery',peak,avg())
  assert.ok(peak>.01&&Math.abs(w[0].length-w[1].length)<.003)
  for(let mm=480;mm>=0;mm-=3)hoist(mm)
  b.setBodyType(R.RigidBodyType.Dynamic,true)
  for(let i=0;i<240;i++)g.step({brake:1})
  console.log('LIFT landed',avg())
  assert.ok(w.every(t=>t.contact)&&Math.abs(initial-avg())<.003)
  g.reset()
  assert.ok(axles.every(ax=>Math.abs(b.translation().y-ax.body.translation().y-.43)<.001))
 }finally{g.dispose();useValley(false)}
})
