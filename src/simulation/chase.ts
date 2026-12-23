// Where the chase camera believes the truck is headed, and how far behind it there is room to stand.
// A truck on its side, its roof or its nose has no useful "forward": the heading then keeps to where it
// is sliding, and swings back once the wheels are under it again. Same formulas as godot/scripts/chase.gd.
const turn=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export class Chase{
 course=0
 /** 1 while the truck has gone over, falling to 0 in the second after it is back on its wheels. */
 loose=0
 private slack=0
 private boom=99
 private side=0
 reset(yaw:number){this.course=yaw;this.loose=this.slack=this.side=0;this.boom=99}
 /** In flight it looks where the truck is going, not where it is turning; `way` is that direction, `fly` how much it flies. */
 ahead(dt:number,way:number,fly:number){
  const off=turn(this.course,way)
  this.side+=((Math.abs(off)<1.2?off*fly:0)-this.side)*(1-Math.exp(-dt*9))
  return this.course+this.side
 }
 /** `f` is the truck's forward axis, `up` the height of its up axis, `vx`,`vz` its speed over the ground. */
 head(dt:number,f:{x:number,z:number},up:number,vx:number,vz:number){
  const lost=up<.55||Math.hypot(f.x,f.z)<.5,yaw=Math.atan2(f.x,f.z)
  this.loose=lost?1:Math.max(0,this.loose-dt/.9)
  // Back on its wheels: swing round at a pace the eye can follow, then ride with the nose again.
  if(!lost){
   const by=turn(this.course,yaw)
   if(!this.loose&&(!this.slack||Math.abs(by)<.12)){this.slack=0;return this.course=yaw}
   return this.course+=clamp(by*(1-Math.exp(-dt*5)),-2.6*dt,2.6*dt)
  }
  this.slack=1
  let by=0
  if(Math.hypot(vx,vz)>3){by=turn(this.course,Math.atan2(vx,vz));if(Math.abs(by)>1.2)by=0}
  return this.course+=by*(1-Math.exp(-dt*2))
 }
 /** Distance to stand at: something passing between the two pulls the camera in at once but not in one frame, and lets it out slowly. */
 reach(dt:number,want:number,free:number){
  const to=Math.min(want,free)
  this.boom=this.boom>want?to:this.boom+(to-this.boom)*(1-Math.exp(-dt*(to<this.boom?16:3)))
  return this.boom
 }
 /** With no room behind, it looks over the roof instead of standing inside the truck. */
 static lift(d:number){return Math.max(0,2.8-d)*.95}
}
