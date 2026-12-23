// Crashes and landings, with the numbers of the WILDTER World Physics Lab v2: the truck's real weight,
// how hard it is to turn over, what its body does on the ground, and what a knock did to it.
// Local axes: x left, y up, z forward. Same formulas as godot/scripts/impact.gd.
type V={x:number,y:number,z:number}
export const hull={kg:1800,cg:.83,pitch:2950,yaw:3250,roll:990,axles:264}
/** The part on the springs: the whole truck of the lab without its two axles (hubs .43 m high, 1.25 m fore and aft). */
export const sprung=(()=>{
 const {kg,cg,axles:a}=hull,m=kg-a,up=(kg*cg-a*.43)/m,lift=a*(cg-.43)**2+m*(up-cg)**2,arm=a*1.25**2,wide=116
 return {kg:m,y:up-.76,z:-.07,pitch:hull.pitch-arm-lift,yaw:hull.yaw-arm-wide,roll:hull.roll-wide-lift}
})()
/** Sliding friction of tyres on each ground; bare metal keeps 65 % of it. */
const MU:Record<string,number>={asphalt:.78,rock:.78,gravel:.68,dirt:.66,grass:.6,sand:.55,mud:.38,water:.38,snow:.2}
const HARD=new Set(['asphalt','rock'])
/** Soft ground swallows part of a landing. */
const GIVE:Record<string,number>={asphalt:1,rock:1,gravel:.92,dirt:.9,grass:.86,sand:.72,mud:.7,water:.75,snow:.68}
export const bodyOn=(kind:string,wet:number)=>({grip:.65*(MU[kind]??.6)*(1-.3*wet),bounce:HARD.has(kind)?.08:.03})
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export type Touch={v:V,known:V,turn:V,left:V,up:V,fwd:V,down:boolean[],ground:V|null,kind:string,kg:number}
export class Impact{
 /** Seconds since the last wheel left the ground, and what the flight before the last touchdown was like. */
 air=0
 flight={time:0,metres:0}
 /** Speed into the ground at the last touchdown, m/s, as a stock truck on asphalt would feel it. Lasts one step. */
 landed=0
 /** Counts hard hits, landings and crashes alike; `force` is the last one's speed in m/s. For dust, sound and the hands. */
 hits=0;force=0;crashed=false
 /** Which end and which side came down first: -1..1, front and left positive. */
 nose=0;side=0
 /** This step's speed change that neither springs, tyres nor gravity explain, and the change of turning. */
 knock:V={x:0,y:0,z:0}
 twist:V={x:0,y:0,z:0}
 /** The last crash: closing speed, speed lost in the first 150 ms (m/s), impulse (N·s), fastest yaw (rad/s), and where from. */
 crash={count:0,closing:0,dv:0,impulse:0,yaw:0,from:{x:0,y:0,z:0} as V}
 v:V={x:0,y:0,z:0}
 down=4
 private last?:V
 private spin:V={x:0,y:0,z:0}
 private start:V={x:0,y:0,z:0}
 private since=9
 private gone=0
 private belly=0
 private quiet=0
 /** Set down somewhere: settling on the springs is not a landing. */
 reset(){this.air=this.landed=this.nose=this.side=this.gone=this.belly=0;this.since=9;this.quiet=1.2;this.down=4;this.last=undefined;this.knock={x:0,y:0,z:0};this.twist={x:0,y:0,z:0}}
 private strike(n:number,crashed:boolean){if(this.quiet>0)return;this.hits++;this.force=n;this.crashed=crashed}
 step(dt:number,s:Touch){
  const {v,known:k,left:l,up:u,fwd:f}=s,dot=(a:V,b:V)=>a.x*b.x+a.y*b.y+a.z*b.z,before=this.last
  const down=s.down.reduce((n,d)=>n+ +d,0),turn={x:dot(s.turn,l),y:dot(s.turn,u),z:dot(s.turn,f)}
  this.v={x:v.x,y:v.y,z:v.z};this.last=this.v;this.down=down;this.landed=0;this.quiet=Math.max(0,this.quiet-dt)
  if(!before){this.spin=turn;return}
  const r={x:v.x-before.x-k.x,y:v.y-before.y-k.y,z:v.z-before.z-k.z}
  this.knock={x:dot(r,l),y:dot(r,u),z:dot(r,f)}
  this.twist={x:turn.x-this.spin.x,y:turn.y-this.spin.y,z:turn.z-this.spin.z};this.spin=turn
  // Touchdown: only the speed into the slope counts, so a landing along a descent is a soft one.
  if(!down){
   this.air+=dt;this.gone+=Math.hypot(v.x,v.z)*dt
   // Wheels up but held by something: the truck lies on its side or roof, it does not fly.
   this.belly=Math.hypot(r.x,r.y,r.z)>.08?this.belly+dt:Math.max(0,this.belly-dt)
   if(this.belly>.1)this.air=this.gone=0
  }
  else{
   const n=s.ground??u,into=-dot(before,n)
   if(this.air>.12&&into>.8&&this.quiet<=0){
    this.landed=into*Math.sqrt(s.kg/hull.kg)*(GIVE[s.kind]??.9)
    const [a,b,c,d]=s.down.map(Number);this.nose=(a+b-c-d)/down;this.side=(b+d-a-c)/down
    this.flight={time:this.air,metres:this.gone}
    if(this.landed>1.6)this.strike(this.landed,false)
   }
   this.air=this.gone=this.belly=0
  }
  // Crash: opened by a sharp knock across the ground, then watched for 150 ms as the lab does.
  const flat=Math.hypot(this.knock.x,this.knock.z),hit=Math.hypot(r.x,r.y,r.z)
  if(this.since>.4&&flat>.6){
   const n={x:r.x/hit,y:r.y/hit,z:r.z/hit}
   this.start=before;this.since=0;if(flat>1.2)this.strike(flat,true)
   this.crash={count:this.crash.count+1,closing:Math.max(0,-dot(before,n)),dv:0,impulse:0,yaw:0,from:{x:-this.knock.x/hit,y:-this.knock.y/hit,z:-this.knock.z/hit}}
  }
  if(this.since<.15){
   const c=this.crash,o=this.start
   c.dv=Math.max(c.dv,Math.hypot(v.x-o.x,v.y-o.y,v.z-o.z));c.impulse+=hit*s.kg;c.yaw=Math.max(c.yaw,Math.abs(turn.y))
  }
  this.since=clamp(this.since+dt,0,9)
 }
}
