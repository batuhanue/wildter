import type {Drive} from '../simulation/drive.ts'
import type {Phase} from '../simulation/ignition.ts'
// Engine Simulator bank: two load layers recorded on a dynamometer at fixed rpm anchors.
// Every voice is pitched by rpm / anchor, so the sound follows each rev between anchors.
export const tune={idle:850,launch:650,launchSpeed:4,rpmLag:.05,attack:.07,release:.18}
const clamp=(n:number,l=0,h=1)=>Math.max(l,Math.min(h,n))
export function telemetry(d:Drive,phase:Phase,cabin:boolean){
 return {phase,cabin,rpm:phase==='RUNNING'?d.rpm:0,throttle:Math.abs(d.throttle),
  load:clamp(Math.abs(d.engineTorqueNm)/265),gear:d.gear==='R'?-1:d.gear==='D'?d.ratio:0,
  speed:d.speed,brake:d.brake,misfire:d.train.misfire>0}
}
export type State=ReturnType<typeof telemetry>
export function valid(s:State){
 return [s.rpm,s.speed,s.gear,s.brake,s.throttle,s.load].every(Number.isFinite)&&
  s.rpm>=0&&s.rpm<=16000&&Math.abs(s.speed)<=150&&Number.isInteger(s.gear)&&s.gear>=-1&&s.gear<=5&&
  [s.brake,s.throttle,s.load].every(x=>x>=0&&x<=1)
}
// Drive has no torque converter. At standstill a floored pedal lifts the heard engine speed
// the way converter slip would, and the lift fades out within the first few metres.
export function engineRpm(s:State,anchors:readonly number[]){
 const launch=s.load>0?s.throttle*tune.launch*clamp(1-Math.abs(s.speed)/tune.launchSpeed):0
 return clamp(Math.max(s.rpm,tune.idle+launch),anchors[0],anchors[anchors.length-1])
}
// On-load share: throttle while the engine delivers torque, zero when braking or coasting.
export const engineLoad=(s:State)=>s.load>0?clamp(s.throttle):0
export const loopId=(layer:'on'|'off',rpm:number)=>layer+'_'+String(rpm).padStart(4,'0')
export type Weights=Record<string,{gain:number,rate:number}>
// Equal-power crossfade between the two nearest anchors and between the two load layers.
export function mix(rpm:number,load:number,anchors:readonly number[]):Weights{
 const out:Weights={}
 if(!Number.isFinite(rpm)||!Number.isFinite(load)||anchors.length<2)return out
 rpm=clamp(rpm,anchors[0],anchors[anchors.length-1])
 let i=0
 while(i<anchors.length-2&&rpm>anchors[i+1])i++
 const a=anchors[i],b=anchors[i+1],x=clamp(Math.log(rpm/a)/Math.log(b/a)),l=clamp(load)
 for(const [anchor,wr] of [[a,Math.cos(x*Math.PI/2)],[b,Math.sin(x*Math.PI/2)]])
  for(const [layer,wl] of [['off',Math.cos(l*Math.PI/2)],['on',Math.sin(l*Math.PI/2)]] as const){
   const gain=wr*wl
   if(gain>.001)out[loopId(layer,anchor)]={gain,rate:rpm/anchor}
  }
 return out
}
// Rpm glides a little so shift steps are not clicks; the pedal opens faster than it closes.
export class Smooth{
 rpm=0
 load=0
 step(rpm:number,load:number,dt:number){
  const k=(t:number)=>1-Math.exp(-Math.max(0,dt)/t)
  this.rpm=this.rpm?this.rpm+(rpm-this.rpm)*k(tune.rpmLag):rpm
  this.load+=(load-this.load)*k(load>this.load?tune.attack:tune.release)
  return this
 }
}
