import R from '@dimforge/rapier3d-compat'
import {Vector3,Quaternion} from 'three'
import {buildWorld,height,roadX,surfaceAt,surfaces,SIZE} from '../world.ts'
import {Action,config,EntityRegistry,FIXED_DT,GRAVITY,sanitize,type InputFrame,type Snapshot} from './core.ts'

const {car,crate}=config
const zero={x:0,y:0,z:0},identity={...zero,w:1}
const invalid=(p:R.Vector)=>![p.x,p.y,p.z].every(Number.isFinite)||Math.max(Math.abs(p.x),Math.abs(p.z))>SIZE/2||p.y< -18||p.y>100
export class Game {
 world=new R.World({x:0,y:-GRAVITY,z:0})
 terrain=buildWorld()
 registry=new EntityRegistry()
 chassis:R.RigidBody
 vehicle:R.DynamicRayCastVehicleController
 crates:R.RigidBody[]=[]
 steer=0
 tick=0
 gear='N'
 resets=0
 constructor(){
  const w=this.world
  w.timestep=FIXED_DT
  w.createCollider(R.ColliderDesc.trimesh(this.terrain.verts,this.terrain.idx).setFriction(.9))
  for(const b of this.terrain.blocks)
   w.createCollider(R.ColliderDesc.cuboid(b.w/2,b.h/2,b.d/2).setTranslation(b.x,b.y,b.z))
  for(let i=0;i<8;i++){
   const z=-22+i*2.1,x=roadX(z)+5.7
   const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,height(x,z)+.7,z))
   w.createCollider(R.ColliderDesc.cuboid(...crate.half).setMass(crate.mass).setFriction(.75),b)
   this.crates.push(b)
   this.registry.add({id:'crate-'+i,kind:'crate',handle:b.handle})
  }
  const b=this.chassis=w.createRigidBody(R.RigidBodyDesc.dynamic().setLinearDamping(.16).setAngularDamping(.6).setCcdEnabled(true))
  w.createCollider(R.ColliderDesc.cuboid(...car.half).setMass(car.mass).setFriction(.5),b)
  this.registry.add({id:'trail-01',kind:'vehicle',handle:b.handle})
  const v=this.vehicle=w.createVehicleController(b)
  v.indexUpAxis=1
  v.setIndexForwardAxis=2
  car.axles.forEach(([x,y,z],i)=>{
   v.addWheel({x,y,z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},car.rest,car.radius)
   v.setWheelSuspensionStiffness(i,car.stiffness)
   v.setWheelSuspensionCompression(i,car.compression)
   v.setWheelSuspensionRelaxation(i,car.relaxation)
   v.setWheelMaxSuspensionTravel(i,car.travel)
   v.setWheelMaxSuspensionForce(i,car.limit)
  })
  this.reset()
 }
 reset(request?:R.Vector){
  const w=this.world,b=this.chassis

  const candidates=[request,...[-65,-72,-79,-86,-93,-100,-107,-114,-121,-128].map(z=>{
   const x=roadX(z)
   return {x,y:height(x,z)+1.35,z}
  })]
  const p=candidates.find(p=>p&&!invalid(p)&&Math.max(Math.abs(p.x),Math.abs(p.z))<147&&
   Math.abs(p.y-height(p.x,p.z)-1.35)<.1&&
   !this.terrain.blocks.some(o=>Math.abs(o.x-p.x)<o.w/2+1.2&&Math.abs(o.z-p.z)<o.d/2+2.2)&&
   !this.crates.some(c=>{const a=c.translation();return Math.abs(a.x-p.x)<2.2&&Math.abs(a.z-p.z)<3.2&&Math.abs(a.y-p.y)<2.3}))
  if(!p)throw Error('Güvenli başlangıç alanı bulunamadı')
  b.setTranslation(p,true)
  b.setRotation(identity,true)
  b.setLinvel(zero,true)
  b.setAngvel(zero,true)
  b.resetForces(true)
  this.gear='N'
  this.steer=0
  this.resets++
 }
 step(raw:Partial<InputFrame>){
  const input=sanitize(raw,this.tick++)
  const b=this.chassis,v=this.vehicle
  if(input.actions&Action.reset||invalid(b.translation()))this.reset()
  const p=b.translation(),vel=b.linvel(),q=b.rotation()
  const rot=new Quaternion(q.x,q.y,q.z,q.w)
  const forward=new Vector3(0,0,1).applyQuaternion(rot)
  const speed=Math.hypot(vel.x,vel.z),signed=forward.x*vel.x+forward.z*vel.z
  const gas=input.throttle,brake=gas*signed<-.8?1:input.brake
  this.steer+=(input.steer*car.steer/(1+speed*.035)-this.steer)*car.blend
  const engine=brake?0:gas*Math.max(0,1-speed/car.maxSpeed)*car.force
  car.axles.forEach(([x,y,z],i)=>{
   const wp=new Vector3(x,y,z).applyQuaternion(rot)
   v.setWheelFrictionSlip(i,surfaces[surfaceAt(p.x+wp.x,p.z+wp.z)].grip)
   v.setWheelEngineForce(i,engine)
   v.setWheelBrake(i,brake?car.brake*brake:gas===0?car.coast:0)
   v.setWheelSteering(i,i<2?this.steer:0)
  })
  const drag=surfaces[surfaceAt(p.x,p.z)].drag*car.mass
  b.addForce({x:-vel.x*drag,y:0,z:-vel.z*drag},true)
  v.updateVehicle(FIXED_DT,undefined,undefined,c=>c.parent()?.handle!==b.handle)
  this.world.step()
  b.resetForces(false)
  const dir=Math.abs(signed)>.3?signed:brake?0:gas
  this.gear=dir<0?'R':dir>0?'D':'N'
  if(invalid(b.translation()))this.reset()
  this.crates.forEach((body,i)=>{
   if(!invalid(body.translation()))return
   const z=-22+i*2.1,x=roadX(z)+5.7
   body.setTranslation({x,y:height(x,z)+2,z},true)
   body.setLinvel(zero,true);body.setAngvel(zero,true)
  })
 }
 contacts(){return car.axles.map((_,i)=>this.vehicle.wheelIsInContact(i))}
 snapshot():Snapshot{
  return {tick:this.tick,seed:config.seed,version:config.version,bodies:[...this.registry.entries.values()].map(({id,handle})=>{
   const b=this.world.getRigidBody(handle),p=b.translation(),q=b.rotation(),v=b.linvel()
   return {id,position:[p.x,p.y,p.z],rotation:[q.x,q.y,q.z,q.w],velocity:[v.x,v.y,v.z]}
  })}
 }
 dispose(){this.world.free()}
}

