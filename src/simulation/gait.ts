// How a walking head moves, for the first-person camera. The body vaults over a straight leg, so the
// eye rises once a step and drops fastest at the heel strike; it leans over the standing foot, so it
// sways once every two steps. Step length grows with speed (about 0.75 m at 1.4 m/s). Landing and
// starting are springs, not sines. Small on purpose: a head is held steady. Mirrored in gait.gd.
export class Gait{
 phase=0          // steps taken; the fraction is where in the step
 x=0;y=0;roll=0;pitch=0
 /** Foot that struck the ground this frame: -1 left, 1 right, 0 none. */
 foot=0
 private amount=0;private side=0;private ahead=0
 private dip=0;private fall=0;private air=0;private was=true;private rest=0
 step(dt:number,forward:number,strafe:number,grounded:boolean,vy:number){
  dt=Math.min(dt,.05)
  const v=Math.hypot(forward,strafe),k=(r:number)=>1-Math.exp(-dt*r)
  this.foot=0
  this.amount+=((grounded?Math.min(1,v/1.6):0)-this.amount)*k(v>.3?7:5)
  this.side+=(strafe-this.side)*k(6);this.ahead+=(forward-this.ahead)*k(5)
  if(grounded&&v>.15){
   const before=Math.floor(this.phase)
   this.phase+=dt*v/Math.max(.5,Math.min(1.75,.46+.21*v))
   if(Math.floor(this.phase)!==before)this.foot=Math.floor(this.phase)%2?1:-1
  }
  // Coming down: the knees give and take it back.
  if(!grounded)this.air=Math.min(this.air,vy)
  else if(!this.was){this.fall-=Math.min(2.2,Math.max(0,-this.air-1.2)*.34);this.air=0}
  this.was=grounded
  this.fall+=(-this.dip*190-this.fall*19)*dt;this.dip+=this.fall*dt
  const run=Math.max(0,Math.min(1,(v-3)/2.5)),p=this.phase%1,a=this.amount
  // Walking: an arc over the standing leg. Running: a longer, rounder bounce.
  const arc=Math.sin(Math.PI*p)**.8-.62,bounce=-Math.cos(2*Math.PI*(p-.08))*.5
  this.rest+=dt
  this.y=a*((1-run)*.034*arc+run*.05*bounce)+this.dip+(1-a)*.0035*Math.sin(this.rest*1.5)
  const sway=Math.sin(Math.PI*this.phase)
  this.x=a*sway*(.023+.007*run)
  this.roll=-a*sway*(.0042+.003*run)-this.side*.0035
  this.pitch=a*.0035*Math.sin(2*Math.PI*p)*(1+run)-this.ahead*.0012+this.dip*.12
 }
}
