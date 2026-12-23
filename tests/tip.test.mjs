import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {Chase} from '../src/simulation/chase.ts'
import {Action} from '../src/simulation/core.ts'
import {Quaternion,Vector3} from 'three'
import {height} from '../src/world.ts'
await R.init();useValley(true)
const up=g=>{const q=g.chassis.rotation();return 1-2*(q.x*q.x+q.z*q.z)}
test('R sets a truck lying on its side back on its wheels where it lies',()=>{
 const g=new Game();try{
  g.reset({x:221,y:height(221,163)+1.35,z:163});g.turn(2);for(let i=0;i<60;i++)g.step({})
  // Lift it, turn it 100 degrees about its long axis and let it drop on its side.
  const o=g.chassis.translation(),q0=new Quaternion().copy(g.chassis.rotation()),r=q0.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),1.75))
  for(const b of [g.chassis,...g.drive.axles.map(a=>a.body)]){
   const p=new Vector3().copy(b.translation()).sub(o).applyQuaternion(q0.clone().invert()).applyQuaternion(r)
   b.setTranslation({x:o.x+p.x,y:o.y+p.y+.7,z:o.z+p.z},true);b.setRotation(r.clone().multiply(q0.clone().invert()).multiply(new Quaternion().copy(b.rotation())),true)
  }
  for(let i=0;i<400;i++)g.step({})
  assert.ok(up(g)<.45,`up ${up(g)}`);assert.ok(g.fallen>.5);assert.ok(g.impact.air<.2,`lying down is not flying: ${g.impact.air}`)
  const p=g.chassis.translation();g.step({actions:Action.reset});for(let i=0;i<120;i++)g.step({})
  const n=g.chassis.translation();assert.ok(up(g)>.8);assert.ok(Math.hypot(n.x-p.x,n.z-p.z)<17,'went back to the start');assert.equal(g.fallen,0)
 }finally{g.world.free()}
})
test('the chase camera does not turn round with a rolling truck and never jumps',()=>{
 const c=new Chase();c.reset(0);let last=0
 // Nose over: the forward axis flips from +z to -z while it slides on along +z.
 for(let i=0;i<120;i++){const a=i/60*Math.PI,f={x:0,z:Math.cos(a)},y=c.head(1/60,f,Math.cos(a),0,8);assert.ok(Math.abs(y-last)<.12,`${i} ${y-last}`);last=y}
 c.reset(0);assert.equal(c.reach(1/60,6,6),6);const near=c.reach(1/60,6,1);assert.ok(near>4&&near<6)
 for(let i=0;i<60;i++)c.reach(1/60,6,1);assert.ok(c.reach(1/60,6,1)<1.05);assert.ok(c.reach(1/60,6,6)<1.4)
})
