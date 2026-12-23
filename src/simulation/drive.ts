import {advance,defaults,fresh,steerAim,surfaces as tyres,type Contact} from './dynamics.mjs'
import type {LiveAxle} from './liveAxle.ts'
import {Beam} from './beam.ts'
import {wheelRates,oilStep,axleCouple,suspend,suspensionProfile,type SuspensionMode,type Tune} from './suspension.ts'
import {slipCurve,brakeProfile,brakeAllowance,tireConfig,solveTire,type TireModel} from './tire.ts'
import {sampleTerrain,type Scenario,type TerrainSample} from './terrain.ts'
import {Euler,Quaternion,Vector3} from 'three'
import type R from '@dimforge/rapier3d-compat'
import {config,FIXED_DT,type InputFrame} from './core.ts'
import {surfaceAt,surfaces} from '../world.ts'
import {valley} from '../valley.ts'
import {Ruts,soilAt} from './ruts.ts'
import {Drivetrain,RPM} from './drivetrain.ts'
import {hull} from './impact.ts'
import {Gear} from './gear.ts'
import {SoftTyres,type Soil} from './softTyre.ts'

export const ranges=['2H','4H','4L'] as const
export type Range=typeof ranges[number]
export const profile={
 version:1, ratios:[3.9,2.28,1.51,1.05,.81],reverse:3.65,final:4.1,low:2.35,
 curve:[[850,175],[2000,235],[3500,265],[4700,235],[5700,170],[6100,0]],
 up:4800,down:1750,efficiency:.86,brake:5900,coast:120,reverseLimit:.45,
 steeringFalloff:.055,base:2.5,track:1.62,tractionScale:.45,lateralScale:.62,
 wheelInertia:2.8,spinDrag:1.2,slipFloor:1.5
}
export const tractionProfile={version:2,responseSeconds:.05}
const {car}=config
/** Turning mass of one 36 kg wheel and tyre, kg·m². */
const wheelSpin=2.4
const deg=180/Math.PI
const vec=(v:R.Vector)=>new Vector3(v.x,v.y,v.z)
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
function torque(rpm:number){
 const pts=profile.curve
 for(let i=1;i<pts.length;i++){
  const [x,y]=pts[i-1],[xx,yy]=pts[i]
  if(rpm<=xx)return y+(yy-y)*clamp((rpm-x)/(xx-x),0,1)
 }
 return 0
}
function tire(){
 const none=null as number|null
 return {stopN:0,powerW:0,axleRoll:0,hubOffset:0,axleN:0,oilC:20,pressureReductionN:0,springN:none,damperN:none,barN:0,patch:null as ReturnType<typeof solveTire>|null,terrain:null as TerrainSample|null,contact:false,length:car.rest as number,angle:0,surface:'—',grip:0,load:0,
  requestedN:0,brakeImpulseNs:0,forwardImpulseNs:none,sideImpulseNs:none,
  controllerAngleRad:none,controllerOmegaRadS:none,compressionSpeedMps:none,
  longitudinalMps:none,lateralMps:none,normalLoadN:none,slipRatioEstimate:none,
  slipAngleDeg:none,lockCandidate:null as boolean|null,
  appliedGrip:0,sideStiffness:0,limitN:0,force:0,brake:0,slip:0,lateral:0,omega:0,rotation:0,point:{x:0,y:0,z:0}}
}
export class Drive {
 before=new Vector3()
 valid=false
 handwheelRad=0
 steeringInput=0
 brakeInput=0
 engineTorqueNm=0
 interlock=false
 suspensionMode:SuspensionMode='controller'
 suspensionTune:Tune=suspensionProfile
 // Wheel spin and the contact patch are integrated per wheel, so the driveline sees real slip.
 tireModel:TireModel='experimental-tire'
 brakeTune:{frontShare:number,rearShare:number,slipTarget?:number}=brakeProfile
 tractionEnabled=true
 // Brake-based traction control (ATC): brakes a wheel that spins past the surface's peak
 // slip so an open diff sends torque to its partner, and trims engine torque when every
 // driven wheel spins. Off: the driver manages slip with throttle and diff locks.
 tc=true
 private sleepBrake=0
 private settled=0
 // Parking / handbrake: locks the rear wheels strongly for hill parking and handbrake turns.
 handbrake=false
 // Hill-start assist: for a moment after a stop, brake only against roll-back.
 hillHold=0
 hillActive=false
 steerActive=0
 tcBrake=[0,0,0,0]
 tcCut=1
 tcActive=false
 slipPeak=[.12,.12,.12,.12]
 scenario:Scenario='dry'
 /** Engine, converter/clutch, gearbox, transfer case and differentials. */
 train=new Drivetrain()
 // Valley starts aired down for soft terrain. The reference rig retains 18 psi.
 setup={...defaults(),psi:14}
 lab=fresh(this.setup)
 center='4lock'
 lsdFront=false
 lsdRear=false
 get range():Range{return this.train.range}
 set range(r:Range){this.train.range=r}
 axles:LiveAxle[]=[]
 beams=[new Beam(),new Beam(true)]
 wheels=car.axles.map(tire)
 /** Soft ground the tyres have pressed down (valley only). */
 ruts=new Ruts()
 /** Current sink of each wheel into its rut, metres. */
 sink=car.axles.map(()=>0)
 /** The tyres' squash, air, heat and what the ground does to them, and the frame's twist. */
 soft=new SoftTyres()
 /** Compressor, plugs, recovery boards. */
 kit=new Gear(this.setup)
 private boarded=[false,false,false,false]
 private soils:Soil[]=car.axles.map(()=>'grass')
 ratio=1
 rpm=850
 gear='N'
 steer=0
 speed=0
 brake=0
 throttle=0
 reset(){
  this.valid=this.interlock=false
  this.sleepBrake=0
  this.settled=0
  this.sink.fill(0);this.soft.reset()
  this.handwheelRad=this.steeringInput=this.brakeInput=this.engineTorqueNm=0
  this.ratio=1
  this.rpm=850
  this.gear='N'
  this.train.reset()
  this.lab=fresh(this.setup)
  this.steer=this.speed=this.brake=this.throttle=0
  this.handbrake=false
  this.hillHold=0;this.hillActive=false;this.steerActive=0
  this.beams=[new Beam(),new Beam(true)]
  this.wheels=car.axles.map(tire)
 }
 private traction(driven:Drive["wheels"]){
  const t=this.train,slips=this.wheels.map(w=>w.contact?w.slip:0)
  let active=false
  this.wheels.forEach((w,i)=>{
   // Excess slip over the surface's peak, in the direction the wheel is driven.
   const dir=Math.sign(w.requestedN)||1
   const excess=driven.includes(w)?Math.max(0,slips[i]*dir-this.slipPeak[i]*1.3):0
   const partner=this.wheels[i^1]
   // Only meaningful across an open axle: a locked axle already shares speed.
   const open=i<2?!t.lockFront:!t.lockRear
   const want=this.tc&&open&&w.contact&&excess>0&&w.omega*dir*car.radius>1.2&&partner.slip*dir<slips[i]*dir?
    Math.min(3800,excess*9000)/car.radius:0
   this.tcBrake[i]+=(want-this.tcBrake[i])*(want>this.tcBrake[i]?.35:.2)
   // A wheel that has stopped spinning gets its brake back at once: a lingering ATC brake on a
   // gripping wheel holds the truck against its own engine on a steep climb.
   if(this.tcBrake[i]<5||w.omega*dir*car.radius<.6)this.tcBrake[i]=0
   active||=this.tcBrake[i]>0
  })
  // Every driven wheel spinning: trim engine torque toward the slip target.
  // Only wheel spin in the driven direction counts: a braked tyre sliding back is not spin.
  const spinning=(w:typeof driven[0])=>w.omega*(Math.sign(w.requestedN)||1)*car.radius>1.2
  const worst=Math.min(...driven.map(w=>w.contact&&spinning(w)?w.slip*(Math.sign(w.requestedN)||1)-this.slipPeak[this.wheels.indexOf(w)]*1.3:0))
  const cut=this.tc&&worst>0?Math.max(.35,1-worst*1.6):1
  this.tcCut+=(cut-this.tcCut)*(cut<this.tcCut?.3:.08)
  this.tcActive=active||this.tcCut<.97
 }
 private aloft=false
 /** Where the hands put the front wheels: held at the slip the ground under them pays best for (`steerAim`). */
 private aim(input:number,vel:Vector3,angular:Vector3,rot:Quaternion){
  const side=vel.dot(new Vector3(1,0,0).applyQuaternion(rot)),turn=angular.dot(new Vector3(0,1,0).applyQuaternion(rot))*1.35,den=Math.max(1,Math.abs(this.speed))
  let load=0,most=0,best=0
  for(const i of [0,1]){const w=this.wheels[i];if(!w.contact||w.load<=0)continue;load+=w.load;most+=w.limitN;best+=w.load*(tyres[this.lab.tele[i^1]?.kind??'gravel'].side??.22)}
  return steerAim(input,this.speed,(side+turn)/den,(side-turn)/den,load?most/load:.7,load?best/load:.26)
 }
 update(b:R.RigidBody,v:R.DynamicRayCastVehicleController,input:InputFrame,world:R.World,running=true,tethered=false){
  const q=b.rotation(),rot=new Quaternion(q.x,q.y,q.z,q.w)
  const vel=vec(b.linvel()),angular=vec(b.angvel()),com=vec(b.worldCom())
  this.before.copy(vel)
  this.valid=true
  this.steeringInput=input.steer
  this.brakeInput=input.brake
  const speed=this.speed=vel.dot(new Vector3(0,0,1).applyQuaternion(rot))
  const gas=this.throttle=input.throttle
  const t=this.train,auto=t.mode==='auto'
  // Auto: pressing against the direction of travel brakes first. Manual: S is the brake pedal.
  // Only when the selected gear already drives the way the truck rolls: from N, or rolling
  // back in D, the pedal picks the gear and the engine pulls against the roll.
  const along=Math.sign(t.target)===Math.sign(speed)
  this.interlock=auto&&t.target!==0&&along&&gas*Math.sign(speed)<0&&Math.abs(speed)>profile.reverseLimit
  const pedal=auto?(this.interlock?1:input.brake):Math.max(input.brake,-gas)
  const driven=this.wheels.filter((_,i)=>t.range!=='2H'||i>=2)
  const road=-car.radius*driven.reduce((a,w)=>a+(w.contact?w.force:0),0)
  const physical=this.axles.length===2
  if(!physical)this.traction(driven)
  const torques=t.step(FIXED_DT,(auto?(this.interlock?0:gas):Math.max(0,gas))*this.tcCut,pedal,this.wheels.map(w=>w.omega),speed,running,road,physical)
  const braking=this.brake=pedal
  this.rpm=t.rpm
  this.ratio=Math.max(1,t.gear)
  this.gear=t.gear<0?'R':t.gear===0?'N':auto?'D':String(t.gear)
  this.engineTorqueNm=Math.max(0,t.engineNm)
  const absSpeed=Math.abs(speed)
  const wide=(car.steer+(valley ? .11*Math.max(0,1-absSpeed/7)**2 : 0))/(1+absSpeed*profile.steeringFalloff+absSpeed*absSpeed*.016)
  const steerBlend=car.blend/(1+absSpeed*(physical?.05:.08))
  this.handwheelRad+=(input.steer*2.5*Math.PI-this.handwheelRad)*steerBlend
  this.steer+=((physical?this.aim(input.steer,vel,angular,rot):input.steer*wide)-this.steer)*steerBlend
  if(Math.abs(input.steer)>.05||Math.abs(this.steer)>.015)this.steerActive=1.5
  else this.steerActive=Math.max(0,this.steerActive-FIXED_DT)

  const experimental=physical||this.tireModel==='experimental-tire'
  // Engine braking now comes through the driveline; only rolling losses remain here.
  // Hill-start assist: armed while stopped; for 2 s after the driver asks to move it brakes
  // only when the truck rolls against the chosen direction (a ratchet), so it never fights
  // the launch. It releases on forward speed or when the timer runs out.
  const dir=Math.sign(t.target)||Math.sign(gas)
  if(Math.abs(speed)<.25&&Math.abs(gas)<.05)this.hillHold=2
  else if(speed*dir>1)this.hillHold=0
  else this.hillHold=Math.max(0,this.hillHold-FIXED_DT)
  const back=dir!==0&&Math.abs(gas)>.05?-speed*dir:0
  this.hillActive=this.hillHold>0&&back>.02
  // On yielding ground a tiny rollback can keep all four brakes locked against
  // the drive torque. Release progressively as the driver takes up the load.
  const yielding=valley&&this.wheels.some(w=>w.terrain&&surfaces[w.terrain.kind].soil>=.5)
  const release=yielding&&running&&gas*dir>0?clamp((Math.abs(gas)-.08)*2,0,1)*clamp((2-this.hillHold)/.4,0,1):0
  const assist=this.hillActive?Math.min(1,back*40)*(1-release):0
  const service=Math.max(braking,assist)*profile.brake
  const parkBrake=this.handbrake?profile.brake*1.6:0
  const frontPark=this.handbrake&&Math.abs(gas)<.05?profile.brake*1.25:0
  const tangent=Math.tan(this.steer)
  this.wheels.forEach((w,i)=>{
   // The Rapier ground itself moves. Never subtract the rut from suspension travel twice.
   this.sink[i]=0
   const side=Math.sign(car.axles[i][0])
   w.angle=i<2?Math.atan(tangent/(1-side*tangent*profile.track/(2*profile.base))):0
   v.setWheelSteering(i,w.angle)
   w.pressureReductionN=0
   w.patch=null
   if(experimental){
    // Suspension and contact queries remain with Rapier. Neutralize both tire axes.
    v.setWheelFrictionSlip(i,0)
    v.setWheelSideFrictionStiffness(i,0)
    v.setWheelEngineForce(i,0)
    v.setWheelBrake(i,0)
    w.requestedN=torques[i]/car.radius
    return
   }
   // Rapier solves contact and suspension below. The previous hit sets this tick's limits.
   const hit=v.wheelContactPoint(i)
   const grounded=w.contact&&hit!==null
   const point=grounded?vec(hit):com.clone()
   const ground=grounded?v.wheelGroundObject(i)?.parent():null
   const relative=angular.clone().cross(point.clone().sub(com)).add(vel)
   if(ground)relative.sub(vec(ground.linvel()).add(vec(ground.angvel()).cross(point.clone().sub(vec(ground.worldCom())))))
   const axis=new Vector3(Math.sin(w.angle),0,Math.cos(w.angle)).applyQuaternion(rot)
   const longitudinal=relative.dot(axis)
   const lateral=relative.dot(new Vector3(Math.cos(w.angle),0,-Math.sin(w.angle)).applyQuaternion(rot))
   const surface=surfaces[surfaceAt(point.x,point.z)]
   const load=grounded?clamp(valley?w.load:(v.wheelSuspensionForce(i)??0),0,car.limit):0
   // The previous contact is the only surface associated with this load.
   // Blend wet transitions per wheel. Dry and T1 use the original profile exactly.
   const sample=this.tractionEnabled&&grounded?w.terrain:null
   const target=sample?.predictedGrip??surface.grip
   const blend=FIXED_DT/(FIXED_DT+tractionProfile.responseSeconds)
   const smooth=sample&&this.scenario!=='dry'&&w.appliedGrip>0
   const grip=smooth?Math.min(surface.grip,w.appliedGrip+blend*(target-w.appliedGrip)):target
   const ratio=Math.min(1,grip/surface.grip)
   const sideGrip=Math.min(1,surface.grip*profile.lateralScale)*ratio
   const limit=load*grip*profile.tractionScale
   w.limitN=limit
   w.appliedGrip=grounded?grip:0
   w.sideStiffness=grounded?sideGrip:0
   const requested=torques[i]/car.radius
   w.requestedN=requested
   w.longitudinalMps=grounded?longitudinal:null
   w.lateralMps=grounded?lateral:null
   // Ploughing through a rut adds rolling drag in proportion to its depth.
   const resistance=longitudinal*(surface.drag+this.sink[i]*.35)*b.mass()/4
   const wheelPark=i>=2?parkBrake:frontPark
   w.force=wheelPark>0?0:clamp(requested,-limit,limit)
   w.brake=Math.min(limit,Math.max(service,wheelPark))
   v.setWheelFrictionSlip(i,grip)
   v.setWheelSideFrictionStiffness(i,i>=2&&parkBrake>0?sideGrip*.55:sideGrip)
   v.setWheelEngineForce(i,w.force)
   w.brakeImpulseNs=w.brake*FIXED_DT
   v.setWheelBrake(i,w.brakeImpulseNs)
   if(grounded)b.addForceAtPoint(axis.multiplyScalar(-clamp(resistance,-limit,limit)),point,true)
   // Estimated free spin from untransmitted torque. It does not drive the chassis.
   const excess=(requested-w.force)*car.radius/profile.wheelInertia
   w.omega=(grounded?longitudinal/car.radius+(w.omega-longitudinal/car.radius)*.8:w.omega)+excess*FIXED_DT
   w.omega=clamp(w.omega/(1+profile.spinDrag*FIXED_DT),-165,165)
   if(wheelPark>0)w.omega*=.2
   else if(braking)w.omega*=1-braking*.6
   w.rotation+=w.omega*FIXED_DT
   const scale=Math.max(profile.slipFloor,Math.abs(longitudinal),Math.abs(w.omega*car.radius))
   w.slip=grounded?(w.omega*car.radius-longitudinal)/scale:0
   w.lateral=grounded?Math.atan2(lateral,Math.max(profile.slipFloor,Math.abs(longitudinal)))*deg:0
  })
  // Never stack a custom suspension on Rapier's vehicle impulses.
  const custom=!physical&&experimental&&this.suspensionMode!=='controller'
   ?suspend(world,b,this.suspensionMode,this.wheels.map(w=>w.angle),this.suspensionTune):null
  const live=valley&&!custom&&!physical
  // Static (Coulomb) hold once nearly stopped. With the brake pedal or handbrake down it takes over
  // earlier: the tyre law is velocity-regularized and would otherwise let a braked truck creep
  // down a steep slope at a steady few tenths of a metre per second.
  const holdSpeed=(this.handbrake||braking>.3)&&this.wheels.every(w=>w.contact)&&Math.abs(vel.y)<.35?.6:.18
  const hold=Math.abs(gas)<.02&&!tethered&&Math.hypot(vel.x,vel.z)<holdSpeed?Math.max(.045,this.handbrake ? .95 : braking*.88):0
  if(physical&&(!hold||hold!==this.sleepBrake||!b.isSleeping()||this.axles.some(a=>!a.body.isSleeping()))){
   if(this.sleepBrake){
    b.wakeUp()
    for(const axle of this.axles)axle.body.wakeUp()
    this.sleepBrake=0
    this.settled=0
   }
  }
  const ends=this.axles.flatMap(a=>a.step(world,b,this.wheels,hold,this.setup,this.soft))
  if(physical)this.soft.step(FIXED_DT,this.kit.cold,this.wheels.map((w,i)=>({load:ends[i].press,contact:!!ends[i].patch,kind:this.soils[i],
   speed:w.longitudinalMps??0,slipW:hold?0:Math.abs(w.force*(w.omega*car.radius-(w.longitudinalMps??0)))})))
  if(physical)this.kit.step(FIXED_DT,this.wheels.map((w,i)=>({contact:w.contact,squash:this.soft.squash[i],kind:this.soils[i]})),speed)
  if(!custom&&!physical)this.wheels.forEach((w,i)=>{
   const rate=live?wheelRates(w.contact?w.length:car.rest,w.compressionSpeedMps??0,w.oilC,b.mass()):null
   v.setWheelSuspensionStiffness(i,rate?.k??car.stiffness)
   v.setWheelSuspensionCompression(i,rate?.bump??car.compression)
   v.setWheelSuspensionRelaxation(i,rate?.rebound??car.relaxation)
  })
  if(!custom&&!physical)v.updateVehicle(FIXED_DT,undefined,undefined,c=>c.parent()?.handle!==b.handle)
  const up=new Vector3(0,1,0).applyQuaternion(rot)
  const frontBar=live?axleCouple(v,b,up,0):0,rearBar=live?axleCouple(v,b,up,2):0
  if(live){
   const road=(i:number)=>v.wheelIsInContact(i)?v.wheelContactPoint(i)?.y??null:null
   this.beams[0].step(road(0),road(1))
   this.beams[1].step(road(2),road(3))
  }
  const inputs:Contact[]=[]
  const output:Array<()=>void>=[]
  const solves=experimental?[] as Array<()=>void>:null
  const impulses=experimental?[] as Array<()=>void>:null
  this.wheels.forEach((w,i)=>{
   const previousLength=w.length,previousAngle=w.controllerAngleRad
   const continuous=w.contact&&w.longitudinalMps!==null
   const end=ends[i]
   const support=custom?.[i]
   w.stopN=end?.stopN??0
   w.powerW=end?.powerW??0
   w.springN=end?.springN??support?.springN??null
   w.damperN=end?.damperN??support?.damperN??null
   w.barN=end?.barN??support?.barN??((i<2?frontBar:rearBar)*(i%2?-1:1))
   w.contact=end?!!end.patch:custom?!!support&&support.load>0:v.wheelIsInContact(i)
   w.length=end?end.length:custom?support?.length??car.rest+car.travel:v.wheelSuspensionLength(i)??car.rest
   const beam=this.beams[i>>1],beamSide=i%2?1:-1
   // Retain the bounded legacy axle channel for existing telemetry.
   // damperN above reports the full force from the physical damper.
   w.axleN=end?clamp(end.damperN,-2200,2200):0
   w.hubOffset=live&&w.contact?clamp(beam.offset(beamSide),-.035,.035):0
   w.length=clamp(w.length-w.hubOffset,car.rest-car.travel,car.rest+car.travel)
   const h=end?end.patch?.point:custom?support?.point:v.wheelContactPoint(i)
   if(w.contact&&h){
    const angle=physical||custom?null:v.wheelRotation(i)
    w.controllerOmegaRadS=continuous&&previousAngle!==null&&angle!==null?(angle-previousAngle)/FIXED_DT:null
    w.controllerAngleRad=angle
    w.compressionSpeedMps=continuous?(previousLength-w.length)/FIXED_DT:null
    w.forwardImpulseNs=physical||custom?null:v.wheelForwardImpulse(i)
    w.sideImpulseNs=physical||custom?null:v.wheelSideImpulse(i)
    w.slipRatioEstimate=continuous?w.slip:null
    w.slipAngleDeg=continuous?w.lateral:null
    w.lockCandidate=continuous&&w.longitudinalMps!==null?
     w.brake>0&&Math.abs(w.longitudinalMps)>profile.slipFloor&&Math.abs(w.omega*car.radius)<.1*Math.abs(w.longitudinalMps):null
    w.point={x:h.x,y:h.y,z:h.z}
    const normal=end?end.patch?.normal:custom?support?.normal:v.wheelContactNormal(i)
    w.terrain=normal?sampleTerrain(h.x,h.z,this.scenario,{y:h.y,normal}):null
    const terrain=w.terrain
    const hitGround=valley&&terrain&&!custom&&this.ruts.ground.has(ends[i]?.patch?.collider.handle??v.wheelGroundObject(i)?.handle??-1)
    const s=surfaces[terrain?.kind??surfaceAt(h.x,h.z)]
    w.surface=s.label
    w.grip=s.grip
    w.normalLoadN=end?.load??support?.load??v.wheelSuspensionForce(i)
    if(live){
     w.normalLoadN=clamp(w.normalLoadN??0,0,car.limit)+w.barN
     if(normal){
      w.axleN=clamp(beam.reaction(beamSide),-w.normalLoadN,car.limit-w.normalLoadN)
      const impulse=vec(normal).multiplyScalar(w.axleN*FIXED_DT)
      b.applyImpulseAtPoint(impulse,h,true)
      const other=v.wheelGroundObject(i)?.parent()
      if(other?.isDynamic())other.applyImpulseAtPoint(impulse.negate(),h,true)
      w.normalLoadN+=w.axleN
     }
     const speed=clamp(w.compressionSpeedMps??0,-4,4)
     const c=speed>0?v.wheelSuspensionCompression(i):v.wheelSuspensionRelaxation(i)
     // Stroke-based power estimate, bounded by the shock force rating.
     const watts=Math.abs(speed)*Math.min(car.limit,Math.abs(speed)*(c??0)*b.mass())
     w.oilC=oilStep(w.oilC,watts)
    }
    w.load=w.normalLoadN??0
    if(hitGround&&terrain){
     // On a recovery board the tyre stands on a ribbed plate, not in the mud.
     const board=this.boarded[i]=this.kit.boards.length>0&&this.kit.on(h.x,h.z)
     const soil=this.soils[i]=board?'asphalt':soilAt(h.x,h.z,terrain.kind)
     const depth=this.sink[i]=board?0:Math.max(0,this.ruts.depth(h.x,h.z))
     const wet=terrain.wetness
     const pool=Math.min(.08,depth*.65)*wet
     terrain.waterDepth=Math.max(terrain.waterDepth,pool)
     if(soil==='sand'||soil==='snow'){
      w.surface=soil==='snow'?'Kar':'Kum'
      terrain.predictedGrip=Math.min(terrain.predictedGrip,soil==='snow'?.58:.9)
     }
     terrain.predictedGrip*=1-Math.min(.28,pool*3.5)
     // Stationary load does not dig. Wheelspin can excavate even at zero road speed.
     const spin=Math.min(1,Math.max(0,Math.abs(w.slip)-.15)*1.5)*clamp((Math.abs(w.omega)*car.radius-1.2)/3,0,1)
     if(!board&&continuous&&(absSpeed>.65||Math.abs(gas)>.05&&(absSpeed>.2||spin>.06))){
      const f=new Vector3(Math.sin(w.angle),0,Math.cos(w.angle)).applyQuaternion(rot)
      this.ruts.stamp(h.x,h.z,f.x,f.z,car.width+.02,physical?this.soft.press[i]:w.load/(car.mass*9.81/4),spin,absSpeed,wet,soil)
     }
    }
   }else{
    if(live)w.oilC=oilStep(w.oilC,0)
    w.controllerAngleRad=w.controllerOmegaRadS=w.compressionSpeedMps=null
    w.normalLoadN=w.forwardImpulseNs=w.sideImpulseNs=null
    w.slipAngleDeg=w.slipRatioEstimate=w.longitudinalMps=w.lateralMps=null
    w.lockCandidate=null
    w.load=w.grip=w.force=w.brake=w.slip=w.lateral=0
    w.appliedGrip=w.sideStiffness=w.limitN=0
    w.terrain=null
    w.surface='—'
    v.setWheelEngineForce(i,0)
   }
   if(end)w.compressionSpeedMps=end.speed
   if(!impulses||!solves)return
   const sample=w.contact?w.terrain:null
   const point=sample&&h?vec(h):null
   const ground=end?end.patch?.collider.parent():custom?support?.ground:point?v.wheelGroundObject(i)?.parent():null
   const normal=sample?vec(sample.normal):new Vector3(0,1,0)
   const forward=new Vector3(Math.sin(w.angle),0,Math.cos(w.angle)).applyQuaternion(rot).projectOnPlane(normal)
   const valid=!!point&&!!sample&&forward.lengthSq()>1e-8
   forward.normalize()
   const side=new Vector3().crossVectors(normal,forward)
   const relative=point?vec(b.velocityAtPoint(point)):new Vector3()
   if(ground&&point)relative.sub(vec(ground.velocityAtPoint(point)))
   const vx=relative.dot(forward),vy=relative.dot(side)
   const surface=sample?surfaces[sample.kind]:null
   this.slipPeak[i]=slipCurve.hardPeak+(slipCurve.softPeak-slipCurve.hardPeak)*(surface?.soil??0)
   const target=sample&&this.tractionEnabled?sample.predictedGrip:w.grip
   const blend=FIXED_DT/(FIXED_DT+tractionProfile.responseSeconds)
   w.appliedGrip=!valid?0:!this.tractionEnabled||this.scenario==='dry'||!w.appliedGrip?
    target:Math.min(w.grip,w.appliedGrip+blend*(target-w.appliedGrip))
   if(physical){
    const material=sample?.kind
    // The curve of wet rock carries the loss itself.
    const kind=!valid?'air':this.boarded[i]?'rock':w.surface==='Kum'?'sand':w.surface==='Kar'?'ice':material==='mud'||material==='water'?'mud':material==='rock'&&this.scenario==='wet'?'wet':
     material==='asphalt'||material==='rock'?material:'gravel'
    const [x,,z]=car.axles[i]
    const o:Contact={kind,rut:this.sink[i]*this.soft.plough[i],normal:valid?w.load:0,scale:kind==='wet'?this.soft.grip[i]:w.grip>0?w.appliedGrip/w.grip*this.soft.grip[i]:0,psi:this.soft.psi[i],roll:this.soft.roll[i],
     power:w.powerW,steer:w.angle,du:vx,dv:vy,ct:{w:[z,x,0],p:[z,x,0],n:[0,0,1]},
     ix:0,iy:0,limit:0,drive:0,brake:0,slip:0,Fx:0,Fy:0,RR:0}
    const k=i^1
    inputs[k]=o
    this.lab.w[k]=w.omega
    w.longitudinalMps=valid?vx:null
    w.lateralMps=valid?vy:null
    output.push(()=>{
     w.omega=this.lab.w[k]
     w.rotation=this.lab.angle[k]
     w.requestedN=o.drive/car.radius
     w.force=o.Fx
     w.limitN=o.limit
     w.brake=Math.abs(o.brake)/car.radius
     w.slip=valid?o.slip:0
     w.slipRatioEstimate=valid?o.slip:null
     w.lateral=valid?Math.atan2(vy,Math.max(.55,Math.abs(vx)))*deg:0
     w.slipAngleDeg=valid?w.lateral:null
     w.lockCandidate=valid?Math.abs(vx)>.55&&Math.abs(w.omega)<.2:null
     w.forwardImpulseNs=valid&&!hold?o.ix:0
     w.sideImpulseNs=valid&&!hold?o.iy:0
     this.tcBrake[i]=this.tc&&this.tcActive?Math.abs(o.brake):0
     if(valid&&point&&!hold){
      const j=forward.multiplyScalar(o.ix).addScaledVector(side,o.iy)
      b.applyImpulseAtPoint(j,point,true)
      if(ground?.isDynamic())ground.applyImpulseAtPoint(j.negate(),point,true)
     }
    })
    return
   }
   const mass=1/(4/b.mass()+(ground?.isDynamic()?ground.invMass():0))
   // Prepare both sides before applying a brake budget to either tire.
   solves.push(()=>{
    const other=this.wheels[i^1]
    const share=i<2?this.brakeTune.frontShare:this.brakeTune.rearShare
    const capacity=w.appliedGrip*clamp(w.load,0,car.limit)*tireConfig.muX
    const partner=other.appliedGrip*clamp(other.load,0,car.limit)*tireConfig.muX
    const wheelPark=i>=2?parkBrake:frontPark
    const allowance=braking>0&&w.appliedGrip>other.appliedGrip?
     brakeAllowance(service,capacity,partner,share):service
    const totalBrake=Math.max(allowance,wheelPark)
    w.pressureReductionN=service-allowance
    const patch=w.patch=solveTire({omega:w.omega,vx,vy,load:valid?clamp(w.load,0,car.limit):0,
     grip:w.appliedGrip,radius:car.radius,driveNm:wheelPark>0?0:w.requestedN*car.radius,brakeNm:(totalBrake+this.tcBrake[i])*car.radius,soil:surface?.soil??0,modulate:(braking>0&&wheelPark===0)||(frontPark>0&&i<2),slipTarget:this.brakeTune.slipTarget,
     drag:(surface?.drag??0)+this.sink[i]*.65,mass,dt:FIXED_DT})
    w.omega=patch.omega
    w.rotation+=patch.angle
    w.force=patch.fx
    w.limitN=patch.capX
    w.brake=valid?patch.brakeNm/car.radius:0
    w.brakeImpulseNs=0
    w.sideStiffness=0
    w.longitudinalMps=valid?vx:null
    w.lateralMps=valid?vy:null
    w.slip=patch.slip??0
    w.lateral=(patch.slipAngle??0)*deg
    w.slipRatioEstimate=patch.slip
    w.slipAngleDeg=valid?w.lateral:null
    w.lockCandidate=valid?patch.locked:null
    if(valid&&point&&(!physical||!hold)){
     const j=forward.multiplyScalar(patch.ix).addScaledVector(side,patch.iy)
     impulses.push(()=>{
      b.applyImpulseAtPoint(j,point,true)
      if(ground?.isDynamic())ground.applyImpulseAtPoint(j.negate(),point,true)
     })
    }
   })
  })
  if(physical){
   const c=this.setup,s=this.lab
   c.drive=t.range==='2H'?'rwd':this.center
   c.front=t.lockFront?'lock':this.lsdFront?'lsd':'open'
   c.rear=t.lockRear?'lock':this.lsdRear?'lsd':'open'
   c.range=t.range==='4L'?'low':'high'
   c.gear=running&&t.shiftClock<=0?t.gear:0
   c.autoBox=auto
   c.off=!running
   c.gas=running&&!this.interlock?100*Math.max(0,auto&&t.target<0?-gas:gas)*(t.misfire>0?.65:1):0
   c.brake=100*Math.max(braking,assist)
   c.park=this.handbrake
   c.tcs=this.tc
   s.e=t.omegaE
   const parked=[...s.angle],spun=[...s.w]
   advance(s,c,inputs)
   // In the air nothing slows the turning but the air itself, and the wheels are the only thing to push
   // against: throttle spins them up and lifts the nose, the brake stops them and drops it.
   const aloft=this.wheels.every(w=>!w.contact)
   if(aloft!==this.aloft){this.aloft=aloft;b.setAngularDamping(aloft?.04:car.angular)}
   if(aloft){
    const j=-wheelSpin*s.w.reduce((n,w,i)=>n+w-spun[i],0)
    b.applyTorqueImpulse(new Vector3(j,0,0).applyQuaternion(rot),true)
   }
   t.omegaE=running?s.e:Math.max(0,s.e-FIXED_DT*40)
   t.engineNm=s.et;t.turbineNm=s.ct;t.clutch=c.gear?s.engagement:0;t.converterSlip=s.cs
   t.limiter=t.rpm>=5700
   t.stalled=running&&c.clutch==='manual'&&c.gear!==0&&t.rpm<420
   this.rpm=t.rpm;this.engineTorqueNm=Math.max(0,t.engineNm)
   this.tcActive=s.cut<c.gas/100-.001
   this.tcCut=c.gas>0?s.cut*100/c.gas:1
   // Held at rest: idle creep torque must not inch the wheels round under a standing truck.
   if(hold&&this.wheels.every(w=>w.contact)&&Math.hypot(vel.x,vel.z)<.04)parked.forEach((v,i)=>{s.angle[i]=v;s.w[i]=0})
   output.forEach(apply=>apply())
  }
  // All four wheels read the same pre-traction body velocities.
  solves?.forEach(solve=>solve())
  impulses?.forEach(apply=>apply())
  for(const i of [0,2]){
   const a=this.wheels[i],c=this.wheels[i+1]
   a.axleRoll=c.axleRoll=physical||live?Math.atan2(a.length-c.length,profile.track):0
  }
  // Grounded contact summary for anti-roll stabilization and static handbrake hold.
  let groundedCount=0,totalCap=0
  const groundNormal=new Vector3()
  for(const w of this.wheels){
   if(!w.contact)continue
   groundedCount++
   totalCap+=w.limitN
   if(w.terrain)groundNormal.add(vec(w.terrain.normal))
  }
  if(groundNormal.lengthSq()>1e-6)groundNormal.normalize()
  else groundNormal.set(0,1,0)
  // Anti-roll stabilization during high-speed steering in controller mode (no native sway bar).
  // The live-axle lab path rolls on its own springs: no scripted torque on top of it.
  if(!custom&&!physical&&groundedCount>=2&&absSpeed>4&&this.steerActive>0){
   const fwdAxis=new Vector3(0,0,1).applyQuaternion(rot)
   const rightAxis=new Vector3(1,0,0).applyQuaternion(rot)
   const relRoll=Math.asin(clamp(rightAxis.dot(groundNormal),-1,1))
   const rollRate=vec(b.angvel()).dot(fwdAxis)
   const speedFactor=clamp((absSpeed-4)/8,0,1)
   const stabilizeNm=clamp(-(relRoll*18000+rollRate*6500)*speedFactor,-16000,16000)
   b.applyTorqueImpulse(fwdAxis.multiplyScalar(stabilizeNm*FIXED_DT),true)
  }
  // Resting contact uses static friction on the actual tyres; don't stack
  // the legacy chassis hold on top of the joint/contact solver.
  // Let the entire constrained island sleep together only after braking to
  // rest on four fixed supports within the static friction cone.
  if(physical){
   const supported=hold>.1&&b.isDynamic()&&groundedCount===4&&
    ends.every(e=>e.patch&&this.ruts.ground.has(e.patch.collider.handle))&&
    Math.hypot(groundNormal.x,groundNormal.z)<Math.min(.9,hold)*groundNormal.y
   if(!supported&&this.sleepBrake){
    b.wakeUp()
    this.sleepBrake=0
   }
   this.settled=supported&&vel.length()<.13&&angular.length()<.12&&
    this.axles.every(a=>vec(a.body.linvel()).length()<.18)?this.settled+1:0
   if(this.settled>=120&&!this.sleepBrake){
    this.sleepBrake=hold
    b.sleep()
    for(const axle of this.axles)axle.body.sleep()
   }
  }
  if(physical&&hold){
   if(groundedCount===4&&Math.hypot(vel.x,vel.z)<.04)
    for(const w of this.wheels){w.omega=0;w.slip=0}
   return
  }
  // At rest the velocity-based tyre law cannot balance a sustained slope force.
  // Constrain only planar motion and yaw, after suspension and tyre impulses.
  if(valley&&!custom&&!physical){
   const slope=Math.hypot(groundNormal.x,groundNormal.z)
   const brakeShare=this.handbrake?1:braking
   const weight=b.mass()*9.81
   const cap=Math.min(totalCap,weight*(.055+brakeShare))
   const supported=groundedCount===4&&groundNormal.y>.75&&
    this.wheels.every((w,i)=>w.load>0&&this.ruts.ground.has(ends[i]?.patch?.collider.handle??v.wheelGroundObject(i)?.handle??-1))
   const quiet=supported&&!tethered&&Math.abs(gas)<.02&&slope*weight<cap&&
    Math.hypot(vel.x,vel.z)<(brakeShare>.1?.24:.105)&&Math.abs(vel.y)<.12&&angular.length()<.13
   this.settled=quiet?Math.min(8,this.settled+1):0
   if(this.settled>=8){
    const u=b.linvel(),a=b.angvel()
    const inertia=b.effectiveWorldInvInertia().m22
    const jx=-u.x*b.mass(),jz=-u.z*b.mass(),yaw=inertia>0?-a.y/inertia:0
    // The yaw correction consumes some of the same contact budget (1 m lever).
    if(Math.hypot(jx,jz,yaw)<=totalCap*FIXED_DT){
     b.applyImpulse({x:jx,y:0,z:jz},true)
     b.applyTorqueImpulse({x:0,y:yaw,z:0},true)
     for(const w of this.wheels){w.omega=0;w.slip=0}
     return
    }
   }
  }
  // True static Coulomb hold for handbrake: prevents low-speed viscous creep on slopes.
  if(!physical&&this.handbrake&&Math.abs(gas)<.05&&groundedCount>=2&&totalCap>0){
   const postVel=vec(b.linvel())
   const planarVel=postVel.clone().projectOnPlane(groundNormal)
   const planarSpeed=planarVel.length()
   if(planarSpeed<1.2){
    const gPlanar=new Vector3(0,-9.81,0).projectOnPlane(groundNormal)
    const predicted=planarVel.clone().addScaledVector(gPlanar,FIXED_DT)
    const predSpeed=predicted.length()
    const maxImp=totalCap*FIXED_DT
    if(predSpeed>1e-5){
     const mag=Math.min(predSpeed*b.mass(),maxImp)
     b.applyImpulse(predicted.multiplyScalar(-mag/predSpeed),true)
    }
    if(planarSpeed<.25){
     const postAng=b.angvel()
     b.setAngvel({x:postAng.x*.65,y:postAng.y*.65,z:postAng.z*.65},true)
    }
   }
  }
 }
}
export function angles(body:R.RigidBody){
 const q=body.rotation(),e=new Euler().setFromQuaternion(new Quaternion(q.x,q.y,q.z,q.w),'YXZ')
 return {pitch:-e.x*deg,yaw:e.y*deg,roll:e.z*deg}
}
