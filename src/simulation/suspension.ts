import type R from '@dimforge/rapier3d-compat'
import {Quaternion,Vector3} from 'three'
import {config,FIXED_DT} from './core.ts'
import {probeWheel,type ContactMode} from './contact.ts'

export type SuspensionMode='controller'|ContactMode
const {car}=config
export const suspensionProfile=Object.freeze({
 version:1,spring:38000,bump:3200,rebound:2100,frontBar:2400,rearBar:1680
})
export type Tune={spring:number,bump:number,rebound:number,frontBar:number,rearBar:number}
const vec=(v:R.Vector)=>new Vector3(v.x,v.y,v.z)
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(x,max))

// Transfer only supported load between the wheels of an axle.
// Both forces stay unilateral and their magnitudes sum to the original load.
export function barTransfer(right:number,left:number,rightLength:number,leftLength:number,k:number){
 if(right<=0||left<=0)return 0
 return clamp((leftLength-rightLength)*k,Math.max(-right,left-car.limit),Math.min(left,car.limit-right))
}
export function suspend(world:R.World,b:R.RigidBody,mode:ContactMode,angles:number[],tune:Tune){
 const q=b.rotation(),rotation=new Quaternion(q.x,q.y,q.z,q.w)
 const down=new Vector3(0,-1,0).applyQuaternion(rotation)
 const origin=vec(b.translation())
 const supports=car.axles.map(([x,y,z],i)=>{
  const anchor=new Vector3(x,y,z).applyQuaternion(rotation).add(origin)
  const fwd=new Vector3(Math.sin(angles[i]),0,Math.cos(angles[i])).applyQuaternion(rotation)
  const hit=probeWheel(world,b,anchor,down,fwd,mode)
  if(!hit)return null
  const ground=hit.collider.parent()
  const relative=vec(b.velocityAtPoint(hit.point))
  if(ground)relative.sub(vec(ground.velocityAtPoint(hit.point)))
  const alignment=-hit.normal.dot(down)
  const speed=clamp(-relative.dot(hit.normal)/alignment,-6,6)
  const springN=(car.rest-hit.length)*tune.spring
  const damperN=speed*(speed>0?tune.bump:tune.rebound)
  const load=clamp((springN+damperN)/alignment,0,car.limit)
  return {...hit,ground,load,barN:0,springN,damperN,speed}
 })
 for(const [i,k] of [[0,tune.frontBar],[2,tune.rearBar]]){
  const right=supports[i],left=supports[i+1]
  if(!right||!left)continue
  const delta=barTransfer(right.load,left.load,right.length,left.length,k)
  right.barN=delta;left.barN=-delta
  right.load+=delta;left.load-=delta
 }
 for(const hit of supports){
  if(!hit||hit.load<=0)continue
  const impulse=hit.normal.clone().multiplyScalar(hit.load*FIXED_DT)
  b.applyImpulseAtPoint(impulse,hit.point,true)
  if(hit.ground?.isDynamic())hit.ground.applyImpulseAtPoint(impulse.negate(),hit.point,true)
 }
 return supports
}

// Wheel-space calibration, SI units. Rapier multiplies the rates by chassis mass.
// Sample the previous completed stroke, never differentiate first contact.
export function wheelRates(length:number,speed:number,temp:number,mass:number){
 const x=clamp(car.rest-length,0,car.travel)
 const end=Math.max(0,(x-.205)/.055)
 const motion=.904+.06*Math.max(0,x-.12)/.14
 const ratio=(motion/.904)**2
 const spring=37200*x*ratio+16000*Math.max(0,x-.145)+4200*end**2
 const piston=Math.abs(speed)*motion
 const bleed=.42+.58/(1+(Math.max(0,piston-.24)/.65)**2)
 const fade=1-clamp((temp-85)/150,0,.3)
 const c=ratio*bleed*fade
 return {k:(x>0?spring/x:37200*ratio)/mass,
  bump:6820*c*(1+.65*end**2)/mass,
  rebound:7750*c*(1+.32*Math.max(0,1-x/.055))/mass}
}
export function oilStep(temp:number,watts:number){
 return clamp(temp+FIXED_DT*(watts-16*(temp-20))/2400,20,200)
}

// An equal and opposite couple at the two hard points. A dangling wheel
// cannot support a bar reaction. No second spring impulse is applied.
export function axleCouple(v:R.DynamicRayCastVehicleController,b:R.RigidBody,up:Vector3,i:number){
 const load=(j:number)=>v.wheelIsInContact(j)?clamp(v.wheelSuspensionForce(j)??0,0,car.limit):0
 const a=v.wheelHardPoint(i),c=v.wheelHardPoint(i+1)
 if(!a||!c)return 0
 const delta=barTransfer(load(i),load(i+1),v.wheelSuspensionLength(i)??car.rest,
  v.wheelSuspensionLength(i+1)??car.rest,i===0?3600:2200)
 if(delta){
  const j=up.clone().multiplyScalar(delta*FIXED_DT)
  b.applyImpulseAtPoint(j,a,true)
  b.applyImpulseAtPoint(j.negate(),c,true)
 }
 return delta
}
