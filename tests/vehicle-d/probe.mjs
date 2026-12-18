import R from '@dimforge/rapier3d-compat'
import {Vector3} from 'three'
import assert from 'node:assert/strict'
import {probeWheel} from '../../src/simulation/contact.ts'
await R.init()
const world=new R.World({x:0,y:-9.81,z:0})
const body=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0,.8,0))
world.createCollider(R.ColliderDesc.cuboid(.5,.2,.5),body)
const box=(x,y,z,w,h,d)=>world.createCollider(R.ColliderDesc.cuboid(w,h,d).setTranslation(x,y,z))
box(0,-.1,-1.15,2,.1,1)
box(0,-.1,1.15,2,.1,1)
box(0,.08,.85,.45,.08,.1)
box(0,.2,-1,.1,.1,.5).setSensor(true)
world.step()
const down=new Vector3(0,-1,0),fwd=new Vector3(0,0,1)
for(const mode of ['single','multi','sphere']){
 const sample=(z,x=0)=>probeWheel(world,body,new Vector3(x,.65,z),down,fwd,mode)
 assert(Math.abs(sample(-1).length-.22)<.002)
 assert.equal(sample(0,5),null)
 assert.equal(!!sample(0),mode!=='single')
 const cost=[]
 let misses=0,first=null,peak=0
 for(let rep=0;rep<12;rep++){
  const start=performance.now()
  for(let i=0;i<=400;i++){
   const z=-1.5+i*.0075,s=sample(z)
   if(rep===0){
    if(!s)misses++
    else{
     peak=Math.max(peak,.22-s.length)
     if(first===null&&s.length<.20)first=z
    }
   }
  }
  if(rep>1)cost.push((performance.now()-start)*1000/401)
 }
 assert(peak>.15&&peak<.17)
 console.log('VDPROBE',JSON.stringify({mode,misses,first,peak,medianUs:cost.sort((a,b)=>a-b)[5]}))
}
world.free()
