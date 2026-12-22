// What the chase camera feels: the truck's own jolts, not a canned animation. Knocks add up to a
// "trauma" that fades fast and shows squared, so small bumps barely stir the picture and a hard
// landing really hits. Same formulas as godot/scripts/kick.gd.
type V={x:number,y:number,z:number}
const G=9.81
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
const ease=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
const hash=(n:number)=>{const s=Math.sin(n*127.1)*43758.5453;return (s-Math.floor(s))*2-1}
/** Smooth noise in -1..1; `lane` keeps the axes apart. */
const noise=(t:number,lane:number)=>{const i=Math.floor(t),f=t-i,u=f*f*(3-2*f);return hash(i+lane*57)*(1-u)+hash(i+1+lane*57)*u}

export class Kick{
 /** The player's setting: 0 off, 1 full. */
 amount=1
 trauma=0
 rough=0
 air=0
 /** Speed of the last touchdown, m/s; whoever uses it sets it back to 0. */
 landed=0
 x=0;y=0;pitch=0;yaw=0;roll=0;fov=0
 private last?:V
 private slow=0
 private fall=0
 private dip=0
 private dipV=0
 private lift=0
 private clock=0
 reset(){this.trauma=this.rough=this.air=this.landed=this.slow=this.fall=this.dip=this.dipV=this.lift=0;this.x=this.y=this.pitch=this.yaw=this.roll=this.fov=0;this.last=undefined}
 /** Once a physics step: velocity of the body and how many wheels touch. */
 step(dt:number,v:V,down:number){
  const l=this.last;this.last={x:v.x,y:v.y,z:v.z}
  if(!l)return
  const ay=(v.y-l.y)/dt,jolt=Math.min(60,Math.abs(ay-this.slow))
  if(down)this.dipV-=clamp(ay-this.slow,-30,30)*dt*.45 // the camera hangs on a spring behind the truck
  this.slow+=(ay-this.slow)*(1-Math.exp(-dt*4))
  this.rough+=((down?jolt:0)-this.rough)*(1-Math.exp(-dt*7))
  const hit=Math.hypot(v.x-l.x,v.z-l.z)
  if(hit>.9)this.add((hit-.9)*.16+.12)
  if(down&&jolt>22)this.add((jolt-22)*.006)
  if(!down){this.air+=dt;this.fall=Math.min(this.fall,l.y)}
  else{
   if(this.air>.12&&this.fall<-.8){
    const impact=-this.fall
    this.landed=impact;this.add(Math.min(.8,impact*.115));this.dipV-=Math.min(3.4,impact*.55)
   }
   this.air=0;this.fall=0
  }
  this.trauma=Math.max(0,this.trauma-dt*1.35)
 }
 add(n:number){this.trauma=Math.min(1,this.trauma+n)}
 /** Once a frame: how far the camera is off its place (m, rad, degrees of view). */
 pose(dt:number,speed:number){
  dt=clamp(dt,0,.05);this.clock+=dt
  const h=dt/2
  for(let i=0;i<2;i++){this.dipV+=(-170*this.dip-13*this.dipV)*h;this.dip+=this.dipV*h}
  const up=this.air>.15
  this.lift+=((up?Math.min(1,this.air/.7):0)-this.lift)*(1-Math.exp(-dt*(up?4:8)))
  const m=this.amount,fast=Math.abs(speed),a=Math.min(1,this.trauma*this.trauma+ease(1.5,9,this.rough)*.6*Math.min(1,fast/5))*m,t=this.clock*9
  this.yaw=.026*a*noise(t,1);this.pitch=.042*a*noise(t,2)+this.dip*.16*m;this.roll=.06*a*noise(t*.8,3)
  this.x=.09*a*noise(t,4);this.y=.11*a*noise(t,5)+(this.dip-this.lift*.3)*m
  this.fov=(4*this.lift+4*ease(9,30,fast)-this.dip*12)*m
 }
}
