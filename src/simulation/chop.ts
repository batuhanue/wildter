import type {Site} from '../valley.ts'
import {KINDS} from './things.ts'

// The axe work as a game of timing. A needle swings along an arc; the stroke falls when the player
// says so and bites only if the needle is over the painted part. The same arc does all three jobs:
// felling a tree, clearing a trunk of its boughs, cutting logs into firewood. Mirrored in chop.gd.
export type Job='fell'|'limb'|'split'|'nail'
export const SWING={time:.72,hit:.2,held:.38,fall:2.1} as const
/** Degrees: how far the needle goes to either side, how wide the painted part is; seconds there and back. */
export const ARC={reach:74,fell:32,limb:36,split:28,nail:30,core:.34,spread:46,period:3.1} as const
export type Stroke={t:number,clean:boolean,best:boolean,landed:boolean}
export type Struck={x:number,y:number,z:number,job:Job,clean:boolean,best:boolean}

/** Pieces of the player's camp are nailed with the mallet on the same arc. */
const NAILED=/^(wood_rack|camp_|lantern_post|smoke_rack|water_barrel)/
export const jobOf=(s:Site):Job=>NAILED.test(s.id)?'nail':KINDS[s.id]==='tree'?'fell':KINDS[s.id]==='bough'?'limb':'split'
/** Clean strokes a tree takes: a thick one more. */
export const strokes=(s:Site)=>Math.max(4,Math.min(8,Math.round(s.h*.5)))

export class Chop{
 site:Site
 job:Job
 need:number
 done=0
 /** Clean strokes in a row: the needle goes a little faster with each. */
 streak=0
 stroke:Stroke|null=null
 phase:number
 zone={at:0,wide:30}
 tired=false
 /** Seconds since this piece of work began, for the eye to come round to it. */
 time=0
 /** Whether the player has stood still since: only then does walking put the axe away. */
 still=false
 private seed:number
 constructor(site:Site,seed=1){
  this.site=site;this.job=jobOf(site);this.need=this.job==='fell'?strokes(site):1
  this.seed=(Math.abs(Math.round(seed))+1)>>>0
  this.phase=this.random()<.5?0:Math.PI
  this.move()
 }
 private random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 /** The next piece of the same kind of work: the next bough, what is left of the log. */
 next(site:Site){this.site=site;this.job=jobOf(site);this.done=0;this.need=this.job==='fell'?strokes(site):1;this.time=0}
 /** Where the needle points, degrees from straight down. */
 get needle(){return Math.sin(this.phase)*ARC.reach}
 private move(){
  const was=this.zone.at,wide=ARC[this.job]*(this.tired?.8:1)
  let at=(this.random()*2-1)*ARC.spread
  // Never twice in the same place.
  if(Math.abs(at-was)<18)at+=at>0?-36:36
  this.zone={at,wide}
 }
 /** The player says now. False while the last stroke is still in the air. */
 hit(){
  if(this.stroke||this.time<.25||this.done>=this.need)return false
  const off=Math.abs(this.needle-this.zone.at),clean=off<=this.zone.wide/2
  this.stroke={t:0,clean,best:clean&&off<=this.zone.wide*ARC.core/2,landed:false};return true
 }
 /** One tick. Returns the stroke in the tick its bit lands. */
 step(dt:number):Stroke|null{
  this.time+=dt
  const s=this.stroke
  if(!s){this.phase=(this.phase+dt*Math.PI*2/ARC.period*(1+Math.min(4,this.streak)*.05)*(this.tired?1.12:1))%(Math.PI*2);return null}
  s.t+=dt
  if(!s.landed&&s.t>=SWING.hit){
   s.landed=true
   if(s.clean){this.streak++;this.done=Math.min(this.need,this.done+(s.best&&this.job==='fell'?2:1))}else this.streak=0
   return s
  }
  // A stroke that slid off takes longer to gather.
  if(s.t>=SWING.time+(s.clean?0:.3)){this.stroke=null;this.move()}
  return null
 }
}
/** Where the bit lands, and the direction the wood runs there. */
export function cutAt(s:Site,from:{x:number,z:number}){
 const c=Math.cos(s.yaw),n=-Math.sin(s.yaw),job=jobOf(s),tilt=Math.tan(s.tilt??0)
 if(job==='fell')return {x:s.x,y:s.y+1.22,z:s.z,dx:0,dy:1,dz:0}
 // A bough comes off where it meets the trunk.
 if(job==='limb')return {x:s.x-c*s.w*.42,y:s.y+s.h*.24,z:s.z-n*s.w*.42,dx:c*.9,dy:.42,dz:n*.9}
 if(job==='nail'){
  // The side of the piece the carpenter stands at.
  const u=(from.x-s.x)*c+(from.z-s.z)*n,v=(from.x-s.x)*-n+(from.z-s.z)*c,q=Math.max(-s.w*.42,Math.min(s.w*.42,u)),r=Math.max(-s.d*.42,Math.min(s.d*.42,v))
  return {x:s.x+c*q-n*r,y:s.y+Math.min(s.h*.75,1.15),z:s.z+n*q+c*r,dx:0,dy:1,dz:0}
 }
 const u=(from.x-s.x)*c+(from.z-s.z)*n,at=s.id==='fallen_log'?(s.w<.975?0:(u>0?1:-1)*(s.w/2-.65)):Math.max(-s.w*.35,Math.min(s.w*.35,u))
 return {x:s.x+c*at,y:s.y+s.h*(s.id==='fallen_log'?.5:.8)+at*tilt,z:s.z+n*at,dx:c,dy:tilt,dz:n}
}
