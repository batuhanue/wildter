import type R from '@dimforge/rapier3d-compat'
import {Quaternion,Vector3} from 'three'
import {FIXED_DT,GRAVITY,config} from './core.ts'
import type {Drive} from './drive.ts'

export const telemetrySchema={
 version:2,source:'legacy-raycast',hz:1/FIXED_DT,wheelOrder:['FR','FL','RR','RL'],
 axes:'vehicle +X left, +Y up, +Z forward. Normal and contact point in world axes.',
 interval:'Input tick n advances vehicle to tick n+1. Forces use previous contact. Impulses and loads use current controller step.',
 estimates:['rpm','engineTorqueNm','wheels.omega','wheels.slip','wheels.lateral','wheels.lockCandidate'],
 units:{force:'N',impulse:'N s',torque:'N m',length:'m',speed:'m/s',angularSpeed:'rad/s',slipAngle:'deg',acceleration:'g'},
 nulls:'No valid sample or no continuous contact. Compression velocity positive on compression.'
}
export function dynamics(b:R.RigidBody,d:Drive){
 const q=b.rotation(),inverse=new Quaternion(q.x,q.y,q.z,q.w).invert()
 const v=b.linvel(),a=b.angvel()
 const localAccel=new Vector3(v.x,v.y,v.z).sub(d.before).applyQuaternion(inverse)
  .multiplyScalar(1/(FIXED_DT*GRAVITY))
 const yawRateRadS=new Vector3(a.x,a.y,a.z).applyQuaternion(inverse).y
 const [fr,fl,rr,rl]=d.wheels.map(w=>w.load)
 const frontN=fr+fl,rearN=rr+rl,leftN=fl+rl,rightN=fr+rr,total=frontN+rearN
 const com=b.localCom()
 // Compare measured load distribution with the static lever-arm split.
 const axle=config.car.axles
 const frontShare=(com.z-axle[2][2])/(axle[0][2]-axle[2][2])
 const leftShare=(com.x-axle[0][0])/(axle[1][0]-axle[0][0])
 return {
  yawRateRadS,lateralG:d.valid?localAccel.x:null,longitudinalG:d.valid?localAccel.z:null,
  steeringInput:d.steeringInput,filteredSteeringRad:d.steer,engineTorqueNm:d.engineTorqueNm,
  brakeInput:d.brakeInput,assist:{reverseInterlock:d.interlock,steeringCorrectionRad:0,tractionCorrectionN:0},
  loads:{frontN,rearN,leftN,rightN,frontShiftN:total?frontN-total*frontShare:null,
   leftShiftN:total?leftN-total*leftShare:null}
 }
}
