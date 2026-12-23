import R from '@dimforge/rapier3d-compat'
import {height} from '../world.ts'
import {valley,waterLevel} from '../valley.ts'
import {flowAt} from './afloat.ts'
import {GRAVITY} from './core.ts'

// On-foot player: a kinematic capsule driven by Rapier's character controller.
// Purely local for now; a future server validates the same inputs (see network doc).
export const body={radius:.3,half:.55,eye:1.62,walk:2.6,run:5.8,jump:4.6,gravity:GRAVITY*1.7,float:1.28}
export type WalkInput={forward:number,strafe:number,run:boolean,jump:boolean,yaw:number,pitch?:number,hold?:boolean}
const centre=body.half+body.radius

export class Walker {
 world:R.World
 rigid:R.RigidBody
 collider:R.Collider
 controller:R.KinematicCharacterController
 vy=0
 grounded=false
 speed=0
 /** Velocity over the ground: a body takes a moment to start and to stop. */
 vx=0;vz=0
 /** Metres of water above the soles; past `body.float` it carries the swimmer. */
 depth=0
 swim=false
 /** Sitting: the eye rests here and the feet stay where they were. */
 seat?:{x:number,y:number,z:number}
 constructor(world:R.World,feet:{x:number,y:number,z:number}){
  this.world=world
  this.rigid=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(feet.x,feet.y+centre+.1,feet.z))
  this.collider=world.createCollider(R.ColliderDesc.capsule(body.half,body.radius).setFriction(0),this.rigid)
  const c=this.controller=world.createCharacterController(.02)
  c.setUp({x:0,y:1,z:0})
  c.setMaxSlopeClimbAngle(48*Math.PI/180)
  c.setMinSlopeSlideAngle(55*Math.PI/180)
  c.enableAutostep(.4,.2,false)
  c.enableSnapToGround(.35)
  // Walking into the truck or a crate must not shove it: carrying comes later.
  c.setApplyImpulsesToDynamicBodies(false)
 }
 // Free spot for a capsule standing with its feet at p, or null.
 static clear(world:R.World,p:{x:number,y:number,z:number}){
  const shape=new R.Capsule(body.half,body.radius)
  return !world.intersectionWithShape({x:p.x,y:p.y+centre+.12,z:p.z},{x:0,y:0,z:0,w:1},shape)
 }
 feet(){const p=this.rigid.translation();return {x:p.x,y:p.y-centre,z:p.z}}
 eye(){if(this.seat)return {...this.seat};const p=this.rigid.translation();return {x:p.x,y:p.y-centre+body.eye,z:p.z}}
 /** `slow`: 0..1, how much a load in the arms holds back. */
 step(input:WalkInput,dt:number,slow=0){
  if(this.seat){
   this.speed=this.vx=this.vz=0
   if(Math.abs(input.forward)>.35||Math.abs(input.strafe)>.35||input.jump)this.seat=undefined
   return
  }
  const here=this.rigid.translation(),f={x:Math.sin(input.yaw),z:Math.cos(input.yaw)},r={x:-f.z,z:f.x}
  let x=f.x*input.forward+r.x*input.strafe,z=f.z*input.forward+r.z*input.strafe
  const length=Math.hypot(x,z)
  if(length>1){x/=length;z/=length}
  const top=valley?waterLevel(here.x,here.z):-1e9;this.depth=Math.max(0,top-(here.y-centre));this.swim=this.depth>body.float-.06
  // Water holds the legs back; a swimmer has one pace and a slightly faster one.
  const wet=1-.62*Math.min(1,Math.max(0,this.depth-.15)/1),speed=(this.swim?input.run?1.9:1.25:(input.run?body.run*Math.min(1,wet+.08):body.walk)*wet)*(1-slow),k=1-Math.exp(-dt*(this.swim?2.6:this.grounded?length>.05?11:20:2.5)),still=this.grounded&&length<=.05
  this.vx+=(x*speed-this.vx)*k;this.vz+=(z*speed-this.vz)*k
  // Feet planted: the last of the speed is held by the soles, on a slope too.
  if(still&&Math.hypot(this.vx,this.vz)<.35)this.vx=this.vz=0
  if(this.grounded&&input.jump)this.vy=body.jump
  if(this.swim){
   // Held up by the water: eyes just above it, a little bob, and one strong kick to climb out on a pier.
   if(input.jump&&this.vy<1&&this.depth<body.float+.25)this.vy=3.9
   else this.vy+=((this.depth-body.float-.02)*26-this.vy*7)*dt
   const [fx,fz]=flowAt(here.x,here.z);this.vx+=fx*dt*2.6;this.vz+=fz*dt*2.6
  }else this.vy-=body.gravity*(1-.35*Math.min(1,this.depth))*dt
  const desired={x:this.vx*dt,y:this.vy*dt,z:this.vz*dt}
  this.controller.computeColliderMovement(this.collider,desired)
  const move=this.controller.computedMovement()
  this.grounded=this.controller.computedGrounded()
  if(this.grounded&&this.vy<0)this.vy=0
  // Hitting a ceiling cancels the jump instead of sticking to it.
  if(this.vy>0&&move.y<desired.y*.5)this.vy=0
  const p=this.rigid.translation()
  const next={x:p.x+move.x,y:p.y+move.y,z:p.z+move.z}
  // Never tunnel below the sampled terrain, whatever the collider query reports.
  const floor=height(next.x,next.z)+centre-.05
  if(next.y<floor){next.y=floor;this.vy=Math.max(0,this.vy);this.grounded=true}
  this.speed=Math.hypot(move.x,move.z)/dt
  // A wall takes the speed out of the body.
  if(this.speed<Math.hypot(this.vx,this.vz)*.6){this.vx=move.x/dt;this.vz=move.z/dt}
  this.rigid.setNextKinematicTranslation(next)
 }
 dispose(){
  this.world.removeCharacterController(this.controller)
  this.world.removeRigidBody(this.rigid)
 }
}
