import type {Site} from '../valley.ts'
import {ARC,Chop,type Stroke} from './chop.ts'

// The motor saw: the axe's work done with a throttle hand. Held down, the bar is pressed into the wood and the engine
// loses speed; let up, it recovers. The chain cuts best in between, on the painted part of the same arc. Pressed until it
// chokes, it is stuck for a moment. One unit cut is one clean stroke to the rest of the game. Mirrored in saw.gd.
export const SAW={
 /** Seconds of pulling the cord before it runs, and stuck once it has choked. */
 start:.9,stuck:1.1,
 /** Per second: how fast the hand presses and lets up, how fast the engine picks up. */
 press:2.6,lift:4,pick:1.9,
 /** Engine speed, 0..1: choked below, best between, and what it falls to under full pressure. */
 choke:.17,good:[.42,.8],drag:{fell:.96,split:.93,limb:.62},
 /** Units a second with full pressure at the best speed. */
 cut:{fell:2.3,split:1.05,limb:2.4},
 /** How far from the cut the woodsman stands. */
 reach:{fell:1.25,split:1.05,limb:1.1},
 /** Share of a tank per second: ticking over, and more at full throttle. */
 idle:.0012,work:.0125
} as const
export class Saw extends Chop{
 /** The button is down. */
 down=false
 rev=0
 bite=0
 /** 0..1 through the unit at hand; seconds the bar is still stuck; what the tank has given since last asked. */
 deep=0
 stuck=0
 burnt=0
 /** Seconds since the button was let go of: the hand keeps the throttle open for a moment. */
 private rest=9
 heard:string[]=['cord']
 constructor(site:Site,seed=1){super(site,seed);this.streak=0;this.band()}
 private band(){const [a,b]=SAW.good;this.zone={at:((a+b)-1)*ARC.reach,wide:(b-a)*2*ARC.reach}}
 next(site:Site){super.next(site);this.time=SAW.start;this.deep=0;this.band()}
 /** The engine speed on the same arc: idle at one end, screaming at the other. */
 get needle(){return (this.rev*2-1)*ARC.reach}
 get running(){return this.time>=SAW.start}
 get cutting(){return this.running&&this.stuck<=0&&this.bite>.15}
 /** There is no stroke to strike: the button is held. */
 hit(){return false}
 step(dt:number):Stroke|null{
  const was=this.time;this.time+=dt;this.stroke=null
  if(!this.running)return null
  if(was<SAW.start){this.rev=.3;this.heard.push('catch')}
  const job=this.job==='nail'?'split':this.job
  if(this.stuck>0){
   this.stuck-=dt;this.bite=0;this.rev+=(.08-this.rev)*(1-Math.exp(-dt*9));this.burnt+=SAW.idle*dt
   return null
  }
  this.bite=Math.max(0,Math.min(1,this.bite+(this.down?SAW.press:-SAW.lift)*dt*(this.tired?.8:1)))
  this.rest=this.down?0:this.rest+dt
  const aim=this.rest<1.4?1-this.bite*SAW.drag[job]:.26
  this.rev+=(aim-this.rev)*(1-Math.exp(-dt*(aim<this.rev?SAW.pick*.9:SAW.pick*1.6)))
  this.burnt+=(SAW.idle+SAW.work*(this.rest<1.4?1:0))*dt
  if(this.bite>.6&&this.rev<SAW.choke){this.stuck=SAW.stuck;this.streak=0;this.heard.push('choke');return null}
  if(this.bite<=.15||this.done>=this.need)return null
  const [a,b]=SAW.good,good=this.rev>=a&&this.rev<=b
  this.deep+=SAW.cut[job]*this.bite*(good?1:this.rev<a?.35+.65*Math.max(0,this.rev/a-.3):.6)*dt
  if(this.deep<1)return null
  this.deep=0;this.done++;this.streak++
  return {t:0,clean:true,best:good,landed:true}
 }
}
