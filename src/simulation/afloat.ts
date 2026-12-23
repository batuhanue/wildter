import {Quaternion,Vector3} from 'three'
import type R from '@dimforge/rapier3d-compat'
import {HULL,wade} from './dynamics.mjs'
import {valley,waterLevel,riverZ,RIVER} from '../valley.ts'

// The truck in water (forces: dynamics.mjs wade). Four corners of a leaking box: it pushes a wave ahead of
// it, the river leans on its side, deep water lifts it off its tyres until it has filled up.
const at=new Vector3(),v=new Vector3(),q=new Quaternion(),inv=new Quaternion(),f=new Vector3(),local=new Vector3()
/** Seconds to fill once it floats, and what drowns the engine: the bonnet this far under for so long. */
export const FLOAT={fill:26,drain:9,intake:.86,gasp:1.3} as const
/** Speed of the water, metres a second: the river runs east. */
export function flowAt(x:number,z:number):[number,number]{
 const off=Math.abs(z-riverZ(x));if(off>RIVER.half+1)return [0,0]
 const dz=riverZ(x+.5)-riverZ(x-.5),l=Math.hypot(1,dz),s=1.25*Math.max(0,1-(off/(RIVER.half+1))**2);return [s/l,s*dz/l]
}
export class Afloat{
 /** 0..1: how much of the body is under, and how full it is. */
 under=0
 flood=0
 choke=0
 /** One tick; true when the engine has just swallowed water. */
 step(b:R.RigidBody,dt:number,running:boolean):boolean{
  const p=b.translation(),top=valley?waterLevel(p.x,p.z):-1e9
  if(top<p.y-1.6){this.under=0;this.choke=0;this.flood=Math.max(0,this.flood-dt/FLOAT.drain);return false}
  const r=b.rotation(),lin=b.linvel(),ang=b.angvel(),flow=flowAt(p.x,p.z),mass=b.mass();q.set(r.x,r.y,r.z,r.w);inv.copy(q).conjugate()
  let all=0,nose=0
  for(let i=0;i<4;i++){
   at.set(i%2?.62:-.62,HULL.keel,i<2?1.3:-1.3).applyQuaternion(q)
   const under=Math.max(0,Math.min(1,(top-(p.y+at.y))/HULL.high));all+=under/4;if(i<2)nose+=under/2
   if(under<=0)continue
   v.set(lin.x+ang.y*at.z-ang.z*at.y-flow[0],lin.y+ang.z*at.x-ang.x*at.z,lin.z+ang.x*at.y-ang.y*at.x-flow[1])
   local.copy(v).applyQuaternion(inv)
   const [ahead,side,up]=wade(under,[local.z,local.x,local.y],this.flood,mass,dt)
   // Drag follows the body; the lift is always straight up.
   const drag=up-lift(under,this.flood)
   f.set(side,drag,ahead).applyQuaternion(q);f.y+=up-drag
   b.applyImpulseAtPoint({x:f.x*dt,y:f.y*dt,z:f.z*dt},{x:p.x+at.x,y:p.y+at.y+under*HULL.high*.5,z:p.z+at.z},true)
  }
  this.under=all
  this.flood=Math.max(0,Math.min(1,this.flood+(all>.5?dt/FLOAT.fill:-dt/FLOAT.drain)))
  this.choke=nose>FLOAT.intake?this.choke+dt:0
  return running&&this.choke>FLOAT.gasp
 }
}
const lift=(under:number,flood:number)=>wade(under,[0,0,0],flood,1,1)[2]
