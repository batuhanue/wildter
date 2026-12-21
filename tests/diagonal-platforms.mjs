import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {LiveAxle} from '../src/simulation/liveAxle.ts'
await R.init()
const world=new R.World({x:0,y:-9.81,z:0})
const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,1,0))
world.createCollider(R.ColliderDesc.cuboid(.9,.4,1.8).setMass(1286),b)
const pads=[[-.81,1.25],[.81,1.25],[-.81,-1.25],[.81,-1.25]].map(([x,z])=>{
 const pad=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x,-.1,z))
 world.createCollider(R.ColliderDesc.cuboid(.6,.1,.67),pad)
 return pad
})
const axles=[new LiveAxle(world,b,false),new LiveAxle(world,b,true)]
const wheels=Array.from({length:4},()=>({oilC:20}))

for(let i=0;i<750;i++){
 const level=Math.min(1,Math.max(0,(i-200)/60),Math.max(0,(600-i)/60))
 for(let j of [0,3]){const p=pads[j].translation();p.y=-.1+.2*level;pads[j].setNextKinematicTranslation(p)}
 const ends=axles.flatMap(a=>a.step(world,b,wheels,0))
 world.step()
 b.resetForces(false);b.resetTorques(false)
 if(i===525){
  const [front,rear]=axles.map(a=>2*Math.asin(a.body.rotation().z))
  assert.ok(front<-.10&&rear>.10&&Math.abs(front+rear)<.01)
  assert.ok(ends[0].load>ends[1].load&&ends[3].load>ends[2].load)
 }
 if(i===749)assert.ok(axles.every(a=>Math.abs(a.body.rotation().z)<.002))
 if([199,400,525,749].includes(i))console.log('CROSS',i,ends.map(s=>[s.length.toFixed(4),s.load.toFixed(0)]).join(' '),axles.map(a=>(Math.asin(a.body.rotation().z)*360/Math.PI).toFixed(2)))
}
world.free()