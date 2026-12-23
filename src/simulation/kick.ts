// What the chase camera feels: the truck's own knocks, not a canned animation. It hangs on a spring
// behind the truck and keeps its own speed when the truck loses some, so a wall throws it forward, a
// landing drops it and a wheel that lands first tips it. In a long flight the whole rig leans over the
// roof to look down the flight path, and the touchdown snaps it back to the horizon.
// Same formulas as godot/scripts/kick.gd.
import type {Impact} from './impact.ts'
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
 /** Offsets of the camera: right, up, forward (m), turns (rad), view (degrees). */
 x=0;y=0;z=0;pitch=0;yaw=0;roll=0;fov=0
 /** How far the rig leans over the truck (rad), how much it is flying (0..1), and where the flight goes. */
 dive=0;fly=0;way=0
 private known=false
 private lastY=0
 private slow=0
 private lift=0
 private clock=0
 private buzz=0
 private punch=0
 private fall=0
 private diveV=0
 // Spring state: place (left, up, forward) and turn (pitch, roll), each with its speed.
 private s=[0,0,0,0,0]
 private sv=[0,0,0,0,0]
 reset(){
  this.trauma=this.rough=this.air=this.landed=this.slow=this.lift=this.buzz=this.punch=this.fall=this.dive=this.diveV=this.fly=0
  this.x=this.y=this.z=this.pitch=this.yaw=this.roll=this.fov=0;this.s.fill(0);this.sv.fill(0);this.known=false
 }
 /** Once a physics step, with what that step did to the truck. */
 step(dt:number,i:Impact){
  const v=i.v,sv=this.sv,was=this.lastY,first=!this.known
  this.lastY=v.y;this.known=true;this.air=i.air
  if(first)return
  const ay=(v.y-was)/dt,jolt=Math.min(60,Math.abs(ay-this.slow))
  if(i.down)sv[1]-=clamp(ay-this.slow,-30,30)*dt*.45
  this.slow+=(ay-this.slow)*(1-Math.exp(-dt*4))
  this.rough+=((i.down?jolt:0)-this.rough)*(1-Math.exp(-dt*7))
  if(i.down&&jolt>22)this.add((jolt-22)*.006)
  // A knock along the ground: the camera flies on while the truck is stopped.
  const k=i.knock,flat=Math.hypot(k.x,k.z)
  if(flat>.6){
   const g=.95*Math.min(1,13/flat)
   sv[0]-=k.x*g;sv[2]-=k.z*g;this.add((flat-.6)*.11+.12);this.buzz=Math.max(this.buzz,Math.min(1,flat/8));this.punch=Math.min(9,this.punch+flat*.45)
  }
  // A sudden turn of the body tips the picture with it.
  if(Math.abs(i.twist.x)>.25)sv[3]-=clamp(i.twist.x,-1.4,1.4)*.3
  if(Math.abs(i.twist.z)>.25)sv[4]-=clamp(i.twist.z,-1.4,1.4)*.45
  if(i.landed){
   const n=i.landed,part=Math.min(1,n/6)
   this.landed=Math.max(this.landed,n);this.add(Math.min(.85,n*.115));this.buzz=Math.max(this.buzz,Math.min(1,n/8))
   this.punch=Math.min(9,this.punch+n*.9);sv[1]-=Math.min(4.2,n*.6);sv[3]-=i.nose*part*.55;sv[4]+=i.side*part*.8
  }
  // Where the flight will be going a moment from now, so the landing is in the picture before it comes.
  this.fall=Math.atan2(4-v.y,Math.max(4,Math.hypot(v.x,v.z)))*ease(2,8,Math.hypot(v.x,v.z))
  if(i.air>0&&Math.hypot(v.x,v.z)>2)this.way=Math.atan2(v.x,v.z)
  this.trauma=Math.max(0,this.trauma-dt*1.35)
 }
 add(n:number){this.trauma=Math.min(1,this.trauma+n)}
 /** Once a frame: how far the camera is off its place. */
 pose(dt:number,speed:number){
  dt=clamp(dt,0,.05);this.clock+=dt
  const {s,sv}=this,h=dt/3,up=this.air>.15,m=this.amount,fast=Math.abs(speed)
  this.fly=ease(.28,.8,this.air)
  const aim=this.fly*clamp(this.fall*(this.fall>0?1.15:.3),-.12,1.05),stiff=this.air>.28?42:210,damp=this.air>.28?12:15
  for(let n=0;n<3;n++){
   for(let j=0;j<5;j++){sv[j]+=((j<3?-170:-240)*s[j]-(j<3?13:14)*sv[j])*h;s[j]+=sv[j]*h}
   this.diveV+=((aim-this.dive)*stiff-this.diveV*damp)*h;this.dive+=this.diveV*h
  }
  this.lift+=((up?Math.min(1,this.air/.7):0)-this.lift)*(1-Math.exp(-dt*(up?4:8)))
  this.buzz*=Math.exp(-dt*7);this.punch*=Math.exp(-dt*4.5)
  // Two shakes: the slow heave of a body on springs, and the short hard rattle of the hit itself.
  const a=Math.min(1,this.trauma*this.trauma+ease(1.5,9,this.rough)*.6*Math.min(1,fast/5))*m,b=this.buzz*m,t=this.clock*9,q=this.clock*19
  this.yaw=.026*a*noise(t,1)+.007*b*noise(q,6)
  this.pitch=.042*a*noise(t,2)+.014*b*noise(q,7)+(s[1]*.16+s[3])*m
  this.roll=.06*a*noise(t*.8,3)+.012*b*noise(q,8)+s[4]*m
  this.x=.09*a*noise(t,4)+.03*b*noise(q,9)-s[0]*m
  this.y=.11*a*noise(t,5)+.045*b*noise(q,10)+(s[1]-this.lift*.3)*m
  this.z=s[2]*m
  this.fov=(4*this.lift+4*this.fly+4*ease(9,30,fast)+this.punch-s[1]*6)*m
 }
}
