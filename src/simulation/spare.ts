import type R from '@dimforge/rapier3d-compat'
import {HUBS,WHERE} from './gear.ts'

// A sidewall torn on rock cannot be plugged: the wheel is changed for the one on the tailgate, with a farm jack
// under the bumper and a cross wrench. Four pieces of work, each asked for with one press. The jack really
// lifts the truck. Same rules as godot/scripts/spare.gd.
export const CHANGE=[
 {s:3,now:'Bijonlar gevşetiliyor…',next:'Krikoyla kaldır'},
 {s:5.4,now:'Kriko kaldırıyor…',next:'Stepneyi tak'},
 {s:6,now:'Tekerlek değişiyor…',next:'İndir ve sık'},
 {s:5,now:'İniyor, bijonlar sıkılıyor…',next:''}] as const
/** Metres in the truck's frame: the bumper corner the jack takes. A new tyre costs `price`. */
export const JACK={x:.56,y:-.36,z:1.98,lift:.55,strokes:9,k:150000,c:14000,max:16000,slide:.22,tilt:.93,price:140,rip:6} as const
const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
type V={x:number,y:number,z:number}
const turn=(q:{x:number,y:number,z:number,w:number},v:readonly number[]):V=>{
 const [x,y,z]=v,a=2*(q.y*z-q.z*y),b=2*(q.z*x-q.x*z),c=2*(q.x*y-q.y*x)
 return {x:x+q.w*a+q.y*c-q.z*b,y:y+q.w*b+q.z*a-q.x*c,z:z+q.w*c+q.x*b-q.y*a}
}
export class Spare{
 /** Tyres with a torn side, and whether the one on the tailgate is sound. */
 torn=[false,false,false,false]
 good=true
 /** The wheel being changed: which piece of work, how far, and whether the next press is awaited. */
 job:{wheel:number,stage:number,t:number,wait:boolean}|null=null
 /** For the ear: 'clack' of the jack, 'nut', 'thud' of a wheel. */
 heard:string[]=[]
 private foot:V|null=null
 reset(){this.torn.fill(false);this.good=true;this.job=null;this.foot=null;this.heard.length=0}
 /** Strokes of the handle made so far while lifting, 0..strokes. */
 get stroke(){const j=this.job;return j?.stage===1&&!j.wait?j.t/CHANGE[1].s*JACK.strokes:0}
 /** How far up the jack stands, 0..1. It climbs a hole at every stroke. */
 get lift(){
  const j=this.job;if(!j||!j.stage)return 0
  if(j.stage===1&&!j.wait){const n=this.stroke,k=Math.floor(n);return Math.min(1,(k+smooth((n-k)*1.7))/JACK.strokes)}
  return j.stage===3?1-smooth(j.t/3.2):1
 }
 label(i:number):string|null{
  const j=this.job
  if(j)return j.wheel!==i?null:j.wait?`${WHERE[i]} tekerlek · [E] ${CHANGE[j.stage].next}`:CHANGE[j.stage].now
  return this.torn[i]?this.good?`${WHERE[i]} lastiğin yanağı yırtık · [E] Tekerleği değiştir`:`${WHERE[i]} lastiğin yanağı yırtık · stepne de yırtık, [R] kurtarma`:null
 }
 /** One press at wheel i. `up`: how upright the truck stands. */
 press(i:number,up:number,speed:number):string{
  const j=this.job
  if(!j){
   if(!this.torn[i])return ''
   if(!this.good)return 'Stepne de yırtık · kurtarma çağır'
   if(Math.abs(speed)>.3)return 'Önce araç dursun'
   if(up<.978)return 'Zemin eğimli · aracı düz bir yere çek'
   this.job={wheel:i,stage:0,t:0,wait:false};return ''
  }
  if(j.wheel!==i||!j.wait)return ''
  j.stage++;j.t=0;j.wait=false;return ''
 }
 /** Moves the work on. True at the moment the sound wheel sits on the hub. */
 step(dt:number):boolean{
  const j=this.job;if(!j||j.wait)return false
  const was=j.t,s=CHANGE[j.stage].s;j.t+=dt
  const past=(at:number)=>was<at&&j.t>=at
  if(j.stage===0||j.stage===3)for(let k=0;k<5;k++)if(past(j.stage?3.3+k*.32:.25+k*.55))this.heard.push('nut')
  if(j.stage===1&&Math.floor(was/s*JACK.strokes+.42)<Math.floor(j.t/s*JACK.strokes+.42))this.heard.push('clack')
  if(j.stage===2&&(past(s*.3)||past(s*.72)||past(s*.98))||j.stage===3&&past(s*.7))this.heard.push('thud')
  if(j.t<s)return false
  j.wait=true
  if(j.stage===3)this.job=null
  if(j.stage!==2)return false
  this.torn[j.wheel]=false;this.good=false;return true
 }
 /** The jack under the bumper: pushes the corner up and holds it from sliding. Returns false when the truck falls off it. */
 hold(b:R.RigidBody,dt:number):boolean{
  const j=this.job,l=this.lift
  if(!j||!l){this.foot=null;return true}
  const p=b.translation(),q=b.rotation(),h=HUBS[j.wheel],r=turn(q,[Math.sign(h[0])*JACK.x,JACK.y,Math.sign(h[1])*JACK.z]),v=b.velocityAtPoint({x:p.x+r.x,y:p.y+r.y,z:p.z+r.z})
  const at={x:p.x+r.x,y:p.y+r.y,z:p.z+r.z},f=this.foot??=at,dx=at.x-f.x,dz=at.z-f.z
  if(Math.hypot(dx,dz)>JACK.slide||turn(q,[0,1,0]).y<JACK.tilt){this.job=null;this.foot=null;return false}
  const N=Math.max(0,Math.min(JACK.max,JACK.k*(f.y+l*JACK.lift-at.y)-JACK.c*v.y)),side=(d:number,s:number)=>Math.max(-.5*N,Math.min(.5*N,-60000*d-6000*s))
  b.applyImpulseAtPoint({x:side(dx,v.x)*dt,y:N*dt,z:side(dz,v.z)*dt},at,true)
  return true
 }
}
