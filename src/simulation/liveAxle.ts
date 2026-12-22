import R from '@dimforge/rapier3d-compat'
import {Quaternion,Vector3} from 'three'
import {config,FIXED_DT} from './core.ts'
import {wheelRates} from './suspension.ts'
import type {SoftTyres} from './softTyre.ts'

const {car}=config
const vec=(v:R.Vector)=>new Vector3(v.x,v.y,v.z)
const quat=(q:R.Rotation)=>new Quaternion(q.x,q.y,q.z,q.w)
const zero={x:0,y:0,z:0}
const bound=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
export const droop=.46
export const unsprungKg=264
const heldBump=3000,heldRebound=4300
// Suspension Lab: unilateral progressive buffers and dissipative end zones.
// Adapt the extension buffer to the 30 mm preceding the physical limit.
export function stopForce(length:number,speed:number){
 const bump=Math.max(0,.06-length),extension=Math.max(0,length-(droop-.03))
 // The last 20 mm are nearly solid rubber: the joint's rigid limit lies behind it and is a last resort,
 // because a light axle caught between that and the ground is thrown.
 const elastic=185000*bump+1300000*bump*bump+900000*Math.max(0,.02-length)-9000*extension-300000*extension*extension
 const closing=bump>0?Math.max(0,speed):extension>0?Math.min(0,speed):0
 return elastic+4200*closing/(1+Math.abs(closing)/2.4)
}
export type DamperSettings={spring:number,comp:number,reb:number,sway:number,labSpring?:boolean}
const smooth=(t:number)=>{const x=bound(t,0,1);return x*x*(3-2*x)}
export function labSuspension(stroke:number,v:number,temp:number,c:DamperSettings){
 const x=.215-stroke,vel=bound(v,-8,8),rate=c.spring*1000
 const springN=Math.max(0,1286*9.81/4+rate*(x+.9*Math.max(0,x-.09)))
 const zone=1+2.6*smooth((x-.09)/.09)+1.2*smooth((-x-.10)/.09)
 const damperN=(vel>=0?c.comp:c.reb)*vel/(1+Math.abs(vel)/2.4)*zone*bound(1-(temp-65)*.003,.55,1)
 const bump=Math.max(0,x-.145),drop=Math.max(0,-x-.195)
 const stopN=185000*bump+1300000*bump*bump-265000*drop-1600000*drop*drop+
  4200*(bump>0?Math.max(0,vel):drop>0?Math.min(0,vel):0)
 return {springN,damperN,stopN}
}
type Wheel={oilC:number}
type Patch={point:Vector3,normal:Vector3,collider:R.Collider,load:number}

// The beam can translate on the chassis Y axis and rotate around Z.
// Two end straps constrain heave AND articulation, not just the axle midpoint.
export class LiveAxle {
 body:R.RigidBody
 tyres:R.Collider[]=[]
 private pushed=[0,0]
 index:number
 z:number
 constructor(world:R.World,chassis:R.RigidBody,rear:boolean){
  this.index=rear?2:0
  this.z=car.axles[this.index][2]
  const a=this.body=world.createRigidBody(R.RigidBodyDesc.dynamic().setCcdEnabled(true).setAdditionalSolverIterations(6))
  world.createCollider(R.ColliderDesc.cuboid(.72,.065,.065).setMass(rear?66:54),a)
  const mask=R.JointAxesMask
  // Rapier 0.19 constructs the transverse basis Z,Y for an X primary axis.
  const guide=R.JointData.generic({x:0,y:-.13,z:this.z},zero,{x:1,y:0,z:0},
   mask.LinX|mask.LinY|mask.AngX|mask.AngZ)
  world.createImpulseJoint(guide,chassis,a,true).setContactsEnabled(false)
  for(const x of [-.81,.81]){
   const hub={x,y:0,z:0}
   const tyre=R.ColliderDesc.ball(car.radius).setTranslation(x,0,0).setMass(36)
    .setFriction(0).setFrictionCombineRule(R.CoefficientCombineRule.Min)
   this.tyres.push(world.createCollider(tyre,a))
   const bump=R.JointData.rope(.68,{x,y:-.73,z:this.z},hub)
   world.createImpulseJoint(bump,chassis,a,true).setContactsEnabled(false)
   const strap=R.JointData.rope(droop,{x,y:-.13,z:this.z},hub)
   world.createImpulseJoint(strap,chassis,a,true).setContactsEnabled(false)
  }
  this.reset(chassis)
 }
 reset(b:R.RigidBody){
  const p=new Vector3(0,-.13-car.rest,this.z).applyQuaternion(quat(b.rotation())).add(vec(b.translation()))
  const a=this.body
  a.setTranslation(p,true);a.setRotation(b.rotation(),true)
  a.setLinvel(b.velocityAtPoint(p),true);a.setAngvel(b.angvel(),true)
  a.resetForces(true);a.resetTorques(true)
 }
 private patch(world:R.World,tyre:R.Collider,up:Vector3){
  let best:Patch|null=null,total=0
  world.contactPairsWith(tyre,c=>{
   world.contactPair(tyre,c,(m,flipped)=>{
    const normal=vec(m.normal()).multiplyScalar(flipped?1:-1)
    if(normal.dot(up)<.18)return
    let load=0
    for(let j=0;j<m.numContacts();j++)load+=m.contactImpulse(j)/FIXED_DT
    if(m.numSolverContacts()&&load>0&&(!best||load>best.load)){
     best={normal,point:vec(m.solverContactPoint(0)).addScaledVector(normal,-.5*m.solverContactDist(0)),collider:c,load}
    }
    total+=load
   })
  })
  // A tyre in a rut touches several triangles, each with its own share of the load.
  if(best)(best as Patch).load=total
  return best as Patch|null
 }
 step(world:R.World,b:R.RigidBody,wheels:Wheel[],hold:number,tune?:DamperSettings,soft?:SoftTyres){
  const a=this.body,rot=quat(b.rotation()),up=new Vector3(0,1,0).applyQuaternion(rot)
  const centre=new Vector3(0,-.13,this.z).applyQuaternion(rot).add(vec(b.translation()))
  if(centre.distanceTo(vec(a.translation()))>1)this.reset(b)
  a.resetForces(false);a.resetTorques(false)
  const ends=this.tyres.map((tyre,j)=>{
   if(tyre.friction()!==hold)tyre.setFriction(hold)
   const hub=new Vector3(j ? .81 : -.81,0,0).applyQuaternion(quat(a.rotation())).add(vec(a.translation())),anchor=new Vector3(j ? .81 : -.81,0,0).applyQuaternion(rot).add(centre)
   const gap=anchor.clone().sub(hub)
   const length=gap.dot(up)
   // The twisted frame stands that much higher over the loaded corner.
   const flex=soft?.flex(this.index+j)??0
   const speed=vec(a.velocityAtPoint(hub)).sub(vec(b.velocityAtPoint(hub))).dot(up)
   return {hub,anchor,length,flex,speed,patch:this.patch(world,tyre,up)}
  })
  const struts=ends.map((e,j)=>e.length+(soft?.squash[this.index+j]??0))
  return ends.map(({hub,anchor,length,flex,speed,patch},j)=>{
   const wheel=wheels[this.index+j]
   // The ball under the wheel stays round. The tyre's squash is a second spring in line with the
   // suspension's: the hub really sits that much lower, so the strut is that much longer.
   const at=(squash:number)=>{
    const l=length+flex+squash,lab=tune?.labSpring?labSuspension(l,speed,wheel.oilC,tune):null
    const rates=wheelRates(l,speed,wheel.oilC,1)
    // A loose main spring cannot pull. An elastomer cushions the last 30 mm.
    return {l,lab,rates,springN:lab?.springN??rates.k*Math.max(0,car.rest-l),stopN:lab?.stopN??stopForce(l,speed)}
   }
   const i=this.index+j,before=soft?.squash[i]??0,barN=(struts[1-j]-struts[j])*(tune?.labSpring?tune.sway*240:this.index?2200:3600)
   let {l,lab,rates,springN,stopN}=at(before)
   const x=car.rest-l
   const c=speed>0?rates.bump:rates.rebound
   // Limit explicit damping to the reduced mass per fixed tick.
   const free=lab?.damperN??speed*(x<0?Math.min(c,670):c/(1+c*FIXED_DT/55))
   // A tyre pressed to the ground is held by it: there the shock works against the body, not the
   // light axle, and can give the lab's full 3000 / 4300 N·s/m. It can never pull the tyre off.
   let damperN=free
   if(patch&&!lab){
    // Coming off the bump stop the shock swallows what the rubber gives back.
    const k=(speed>0?heldBump:heldRebound*(1+1.4*smooth((.15-l)/.09)))*bound(1-(wheel.oilC-85)/150*.3,.7,1),held=speed*Math.max(c/(1+c*FIXED_DT/55),k/(1+k*FIXED_DT/380)),rest=springN+stopN+barN
    damperN=speed>0?held:Math.max(held,Math.min(free,-rest))
   }
   if(soft){
    // Settled together with the springs, so neither can pump the other. The axle's own weight and
    // the blow it takes when it meets the ground press the tyre too.
    const more=damperN+barN+.5*(this.index?138:126)*9.81,blow=Math.max(0,(patch?.load??0)-this.pushed[j]-1300)
    const squash=soft.squeeze(i,FIXED_DT,!!patch,d=>{const a=at(d);return a.springN+a.stopN+more+blow})
    ;({springN,stopN,l}=at(squash))
   }
   const force=bound(springN+stopN+damperN+barN,-6500,car.limit*2.8)
   this.pushed[j]=force
   const f=up.clone().multiplyScalar(force)
   if(!a.isSleeping()||!b.isSleeping()){
    b.addForceAtPoint(f,anchor,true)
    a.addForceAtPoint(f.negate(),hub,true)
   }
   const powerW=Math.max(0,damperN*speed)
   wheel.oilC=bound(wheel.oilC+FIXED_DT*(powerW/2100-(wheel.oilC-24)/220),20,200)
   return {length:l,speed,springN,stopN,powerW,damperN,barN,patch,load:Math.min(car.limit,patch?.load??0),press:Math.min(24000,patch?.load??0)}
  })
 }
}
