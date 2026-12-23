// A rowing boat on still or running water: plain maths in the plane, no engine calls, so it can be
// tested alone. Two oars push it on in strokes, the hull glides ahead easily and sideways hardly at
// all, the river carries it, and it stops where the bed comes up. Mirrored in rowing.gd.
export const BOAT={
 /** Metres: length, how deep it sits, the water its bottom needs, height of its floor over the keel. */
 long:4.2,draft:.28,need:.12,floor:.37,
 /** Mass with the rower aboard, and how hard it is to turn. */
 kg:260,spin:330,
 /** A stroke: seconds from one to the next, the share of it with the blades in the water, newtons an oar. */
 period:1.5,drive:.45,force:300,arm:1.05,
 /** The rower sits this far behind the middle; the eye over the water. */
 seat:-.72,eye:1.13,
 /** The oarlocks, ahead of the middle, to the side and over the water; the oar outside and inside of it. */
 lock:[.28,.81,.55] as const,out:1.8,in:.62
} as const
/** Points of the hull that must keep water under them: ahead and to the left, metres. */
export const HULL_AT=[[1.75,0],[-1.65,0],[.5,.5],[.5,-.5],[-.9,.5],[-.9,-.5]] as const
export type Water={
 /** Height of the water, below -1e8 where there is none. */
 level(x:number,z:number):number
 bed(x:number,z:number):number
 flow(x:number,z:number):readonly [number,number]
 /** Nothing solid in the way of the hull. */
 free(x:number,z:number,yaw:number):boolean
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
/** Water under the shallowest point of the hull, over what it needs; below 0 it sits on the ground. */
export function room(w:Water,x:number,z:number,yaw:number){
 const s=Math.sin(yaw),c=Math.cos(yaw);let least=9
 for(const [a,l] of HULL_AT){const X=x+s*a+c*l,Z=z+c*a-s*l,top=w.level(X,Z);least=Math.min(least,top<-1e8?-9:top-w.bed(X,Z)-BOAT.draft-BOAT.need)}
 return least
}
/** The nearest place where a boat on the shore floats, or null when the water is too far to push it. */
export function launch(w:Water,x:number,z:number,yaw:number,far=20){
 for(let d=.5;d<=far;d+=.5)for(let i=0;i<24;i++){
  const a=i*Math.PI/12,X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d
  if(room(w,X,Z,yaw)>.05&&w.free(X,Z,yaw))return {x:X,z:Z}
 }
 return null
}
export class Boat{
 x:number
 z:number
 /** Where the bow points, as the walker's yaw. */
 yaw:number
 /** Speed ahead and to the left, and the turn to the left. */
 v=0
 s=0
 w=0
 /** 0..1 through the stroke, and how hard each oar works (-1..1, left and right). */
 phase=0
 left=0
 right=0
 /** How it lies on the water: bow up, left side up, height. For the eye only. */
 pitch=0
 roll=0
 bob=0
 heard:string[]=[]
 private t=0
 private vp=0
 private vr=0
 private shore=false
 constructor(x:number,z:number,yaw:number){this.x=x;this.z=z;this.yaw=yaw}
 get speed(){return Math.hypot(this.v,this.s)}
 get rowing(){return Math.max(Math.abs(this.left),Math.abs(this.right))>.12}
 /** Blades in the water now. */
 get wet(){return this.rowing&&this.phase<BOAT.drive}
 /** One tick. `forward` and `turn` (to the right) are -1..1, `hard` pulls with the back too. */
 step(w:Water,forward:number,turn:number,hard:boolean,dt:number){
  const ease=1-Math.exp(-dt*7),was=this.phase,on=this.rowing
  this.left+=(clamp(forward+turn,-1,1)-this.left)*ease;this.right+=(clamp(forward-turn,-1,1)-this.right)*ease
  // A stroke once begun is finished; then the oars rest over the water.
  if(this.rowing||this.phase>0){
   if(!on&&this.rowing&&this.phase===0)this.heard.push('dip')
   this.phase+=dt/(BOAT.period*(hard?.82:1))
   if(was<BOAT.drive&&this.phase>=BOAT.drive&&this.rowing)this.heard.push('lift')
   if(this.phase>=1){this.phase=this.rowing?this.phase-1:0;if(this.rowing)this.heard.push('dip')}
  }
  const push=this.phase<BOAT.drive?Math.sin(Math.PI*this.phase/BOAT.drive)*BOAT.force*(hard?1.45:1):0
  const L=push*this.left,R=push*this.right,[fx,fz]=w.flow(this.x,this.z),s0=Math.sin(this.yaw),c0=Math.cos(this.yaw)
  // Through the water, not over the ground: the river takes it along.
  const ahead=this.v-(fx*s0+fz*c0),side=this.s-(fx*c0-fz*s0)
  this.v+=((L+R)-ahead*(10+38*Math.abs(ahead)))/BOAT.kg*dt
  this.s-=side*(90+400*Math.abs(side))/BOAT.kg*dt
  this.w+=((R-L)*BOAT.arm-this.w*(150+210*Math.abs(this.w))-side*30)/BOAT.spin*dt
  // The speed keeps its way over the ground while the bow comes round.
  const vx=this.v*s0+this.s*c0,vz=this.v*c0-this.s*s0,yaw=this.yaw+this.w*dt
  const before=Math.min(0,room(w,this.x,this.z,this.yaw)),stuck=!w.free(this.x,this.z,this.yaw)
  const can=(x:number,z:number,a:number)=>room(w,x,z,a)>=before&&(stuck||w.free(x,z,a))
  const hit=()=>{const v=this.speed;if(v>.25&&!this.shore)this.heard.push(before<0||room(w,this.x+vx*dt*4,this.z+vz*dt*4,this.yaw)<0?'scrape':'bump');this.shore=true;this.vp+=v*.12;this.v*=-.12;this.s*=-.12}
  if(can(this.x+vx*dt,this.z+vz*dt,this.yaw)){this.x+=vx*dt;this.z+=vz*dt;this.shore=this.shore&&this.speed<.3}else hit()
  if(can(this.x,this.z,yaw)){
   this.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw))
   const s1=Math.sin(this.yaw),c1=Math.cos(this.yaw),X=this.v*s0+this.s*c0,Z=this.v*c0-this.s*s0
   this.v=X*s1+Z*c1;this.s=X*c1-Z*s1
  }else this.w*=-.2
  this.sway(push/BOAT.force,dt)
 }
 /** Lying alone: only the water moves it. */
 private sway(push:number,dt:number){
  this.t+=dt
  const p=.008*Math.sin(this.t*1.13)+.014*push*(this.left+this.right)*.5+.006*this.v,r=.012*Math.sin(this.t*.87+1)-this.w*this.v*.05+.02*push*(this.right-this.left)
  this.vp+=((p-this.pitch)*30-this.vp*5)*dt;this.pitch+=this.vp*dt
  this.vr+=((r-this.roll)*24-this.vr*4)*dt;this.roll+=this.vr*dt
  this.bob=.012*Math.sin(this.t*1.7)
 }
 /** An oar (left 1, right -1): how far its blade points ahead of square, and how far up. */
 oar(side:number):[number,number]{
  const pull=side>0?this.left:this.right,k=Math.min(1,Math.abs(pull)*1.4),back=pull<0?-1:1
  if(this.phase<BOAT.drive){const u=this.phase/BOAT.drive;return [.06+back*k*.56*Math.cos(Math.PI*u),-.17-.2*k*Math.sqrt(Math.sin(Math.PI*u))]}
  const u=(this.phase-BOAT.drive)/(1-BOAT.drive);return [.06-back*k*.56*Math.cos(Math.PI*u),-.17+.05*k*Math.sin(Math.PI*u)]
 }
}
