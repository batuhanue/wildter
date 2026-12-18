import R from '@dimforge/rapier3d-compat'
// Front winch: a steel cable from the bumper hook to a fixed anchor (tree, rock, post).
// The cable is one-sided (pulls, never pushes): a stiff spring-damper acts only while the
// cable is taut. The drum winds at a line speed that falls with load and stalls at the
// rated pull; letting out pays cable off freely. Electric, so it needs the engine running.
export const winchConfig=Object.freeze({
 reach:28,          // m of cable on the drum
 hook:[0,.05,2.05] as const, // chassis-local bumper hook
 ratedN:42000,      // stall pull (≈ 9.5k lb class winch, rated on the first wrap)
 lineSpeed:.55,     // m/s with no load
 payout:1.2,        // m/s letting out
 stiffness:260000,  // N/m cable + mounts
 damping:24000,     // N·s/m
 breakN:90000,
})
export class Winch {
 anchor:{x:number,y:number,z:number}|null=null
 length=0
 tension=0
 broke=false
 get attached(){return !!this.anchor}
 hook(body:R.RigidBody){
  const t=body.translation(),q=body.rotation(),[x,y,z]=winchConfig.hook
  return rotate(q,{x,y,z},t)
 }
 // Cast forward (and a little to each side) for a fixed collider within reach.
 attach(world:R.World,body:R.RigidBody){
  const from=this.hook(body),q=body.rotation()
  let best:{p:{x:number,y:number,z:number},d:number}|null=null
  for(const yaw of [0,-.25,.25,-.5,.5,-.8,.8])for(const pitch of [.05,.2,-.05]){
   const dir=rotate(q,{x:Math.sin(yaw),y:pitch,z:Math.cos(yaw)})
   const n=Math.hypot(dir.x,dir.y,dir.z)
   const ray=new R.Ray(from,{x:dir.x/n,y:dir.y/n,z:dir.z/n})
   const hit=world.castRay(ray,winchConfig.reach,true,undefined,undefined,undefined,body,c=>c.parent()==null||!c.parent()!.isDynamic())
   if(hit&&hit.timeOfImpact>1.5&&(!best||hit.timeOfImpact<best.d)){
    const p=ray.pointAt(hit.timeOfImpact)
    // Skip the ground itself: an anchor must stand above the terrain under it.
    if(hit.collider.shape.type!==R.ShapeType.TriMesh)best={p:{x:p.x,y:p.y,z:p.z},d:hit.timeOfImpact}
   }
  }
  if(!best)return false
  this.anchor=best.p
  this.length=best.d+.3
  this.broke=false
  return true
 }
 release(){this.anchor=null;this.tension=0}
 // wind: +1 reels in, −1 pays out, 0 holds the drum.
 step(body:R.RigidBody,wind:number,powered:boolean,dt:number){
  if(!this.anchor){this.tension=0;return}
  const c=winchConfig,h=this.hook(body)
  const dx=this.anchor.x-h.x,dy=this.anchor.y-h.y,dz=this.anchor.z-h.z
  const d=Math.hypot(dx,dy,dz)||1e-6
  const ux=dx/d,uy=dy/d,uz=dz/d
  const v=body.velocityAtPoint(h)
  const closing=v.x*ux+v.y*uy+v.z*uz
  if(wind<0)this.length=Math.min(c.reach,this.length+c.payout*dt)
  else if(wind>0&&powered){
   // Line speed falls linearly with load: a DC series motor curve.
   const speed=c.lineSpeed*Math.max(0,1-this.tension/c.ratedN)
   this.length=Math.max(1.5,this.length-speed*dt)
  }
  // A slack cable cannot be shorter than it is long: take up slack at once while winding.
  if(wind>0&&d<this.length)this.length=Math.max(1.5,d)
  const stretch=d-this.length
  const pull=stretch>0?Math.min(c.ratedN*(powered||wind===0?1.6:1),Math.max(0,c.stiffness*stretch-c.damping*closing)):0
  this.tension=pull
  if(pull>=c.breakN){this.broke=true;this.release();return}
  // The drum brake holds at most 1.6× rated; past that the cable slips out.
  if(stretch>0&&c.stiffness*stretch>c.ratedN*1.6)this.length+=stretch-c.ratedN*1.6/c.stiffness
  if(pull>0)body.applyImpulseAtPoint({x:ux*pull*dt,y:uy*pull*dt,z:uz*pull*dt},h,true)
 }
}
function rotate(q:R.Rotation,v:{x:number,y:number,z:number},t={x:0,y:0,z:0}){
 const {x,y,z,w}=q
 const ix=w*v.x+y*v.z-z*v.y,iy=w*v.y+z*v.x-x*v.z,iz=w*v.z+x*v.y-y*v.x,iw=-x*v.x-y*v.y-z*v.z
 return {x:ix*w+iw*-x+iy*-z-iz*-y+t.x,y:iy*w+iw*-y+iz*-x-ix*-z+t.y,z:iz*w+iw*-z+ix*-y-iy*-x+t.z}
}
