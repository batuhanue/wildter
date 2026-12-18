import R from '@dimforge/rapier3d-compat'
import {Vector3} from 'three'
import {config} from './core.ts'

export type ContactMode='single'|'multi'|'sphere'
const {radius:r,width,rest,travel}=config.car
const ball=new R.Ball(r)
const identity={x:0,y:0,z:0,w:1}
const vec=(v:R.Vector)=>new Vector3(v.x,v.y,v.z)
const offsets=[[0,0],[.65*r,0],[-.65*r,0],[0,.4*width],[0,-.4*width]]
const lift=r+travel
const flags=R.QueryFilterFlags.EXCLUDE_SENSORS
export type Support={point:Vector3,normal:Vector3,length:number,collider:R.Collider}

export function probeWheel(world:R.World,body:R.RigidBody,anchor:Vector3,down:Vector3,forward:Vector3,mode:ContactMode){
 const start=anchor.clone().addScaledVector(down,-lift)
 const far=lift+rest+travel
 let closest:Support|null=null
 function accept(point:Vector3,normal:Vector3,length:number,collider:R.Collider){
  if(!Number.isFinite(length)||!Number.isFinite(point.lengthSq())||length>rest+travel+1e-5)return
  normal.normalize()
  if(!(-normal.dot(down)>.35))return
  if(!closest||length<closest.length)closest={point,normal,length:Math.max(rest-travel,length),collider}
 }
 if(mode==='sphere'){
  const h=world.castShape(start,identity,down,ball,0,far,true,flags,undefined,undefined,body)
  if(h)accept(vec(h.witness1),vec(h.normal1),h.time_of_impact-lift,h.collider)
 }else{
  const side=forward.clone().cross(down)
  for(let i=0;i<(mode==='multi'?offsets.length:1);i++){
   const [u,v]=offsets[i]
   const origin=start.clone().addScaledVector(forward,u).addScaledVector(side,v)
   // The longitudinal footprint follows the tire arc, not a flat skid.
   const reach=Math.sqrt(r*r-u*u)
   const ray=new R.Ray(origin,down)
   const h=world.castRayAndGetNormal(ray,far+reach,true,flags,undefined,undefined,body)
   if(h)accept(vec(ray.pointAt(h.timeOfImpact)),vec(h.normal),h.timeOfImpact-lift-reach,h.collider)
  }
 }
 return closest as Support|null
}
