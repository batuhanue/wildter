import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import {BOAT} from '../simulation/rowing.ts'
import {KINDS} from '../simulation/things.ts'
import {bare,shade} from './craft.ts'
import {oar,rowlock} from './boatModels.ts'
import type {Rings} from './waterRings.ts'

// The boat under way: the valley's own rowing boat with its oars in the locks. Boats that lie at a
// pier near by carry their oars inside. Three draw calls aboard, one near a pier, none elsewhere.
const NEAR=45,MOST=8
type Lie={x:number,z:number,y:number,yaw:number,pitch:number,roll:number,l:[number,number],r:[number,number],turn:number}
export function createBoatView(scene:T.Scene,game:Game,single:(id:string)=>T.InstancedMesh|null,rings:Rings,drops:(s:{x:number,y:number,z:number,h:number})=>void){
 const paint=new T.MeshLambertMaterial({vertexColors:true}),made=(l:T.BufferGeometry[])=>{shade(l);return bare(l)}
 const oars=new T.InstancedMesh(made(oar()),paint,2+MOST*2),locks=new T.InstancedMesh(made(rowlock()),paint,2)
 for(const o of [oars,locks]){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.visible=false;scene.add(o)}
 let hull:T.InstancedMesh|null=null,last:Lie|null=null,turned:number|null=null,swing=0,ease=0,wet=false,way=0,look=0,idle:{x:number,y:number,z:number,yaw:number,tilt?:number}[]=[]
 const m=new T.Matrix4(),n=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),p=new T.Vector3(),one=new T.Vector3(1,1,1),k=new T.Vector3(),tip=new T.Vector3()
 const Y=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0),Z=new T.Vector3(0,0,1),a=new T.Quaternion(),b=new T.Quaternion()
 const read=():Lie|null=>{
  const o=game.boat;if(!o)return null
  const h=o.hull,feather=h.rowing&&h.phase>=BOAT.drive?Math.sin(Math.PI*(h.phase-BOAT.drive)/(1-BOAT.drive)):0
  return {x:h.x,z:h.z,y:o.site.y+(o.aboard?h.bob:0),yaw:h.yaw,pitch:o.aboard?h.pitch:-(o.site.tilt??0),roll:o.aboard?h.roll:0,l:h.oar(1),r:h.oar(-1),turn:feather}
 }
 const mix=(u:number,v:number,w:number)=>u+(v-u)*w,round=(u:number,v:number,w:number)=>u+Math.atan2(Math.sin(v-u),Math.cos(v-u))*w
 /** One oar in its lock, on a boat standing at `m`. */
 const set=(i:number,side:number,[sweep,dip]:[number,number],feather:number)=>{
  q.setFromAxisAngle(Y,Math.atan2(-Math.sin(sweep),side*Math.cos(sweep))).multiply(a.setFromAxisAngle(Z,dip)).multiply(b.setFromAxisAngle(X,feather*1.25*side))
  n.compose(p.set(side*BOAT.lock[1],BOAT.draft+BOAT.lock[2],BOAT.lock[0]),q,one).premultiply(m);oars.setMatrixAt(i,n)
 }
 return {
  /** Before each physics step: where it lay. */
  capture(){last=read()},
  /** Turns the view with the boat and lifts the eye with it; false when the player is not aboard. */
  carry(cam:T.Camera,pov:{yaw:number},blend:number,at:T.Vector3){
   const o=game.boat,now=read();if(!o?.aboard||!now){turned=null;return false}
   const w=last?blend:1,f=last??now,yaw=round(f.yaw,now.yaw,w),arc=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
   // Stepping in, the eye comes round to the bow: pulling on the oars then goes where it looks.
   if(turned===null)swing=arc(yaw-pov.yaw);else pov.yaw+=arc(yaw-turned);turned=yaw;const s=swing*ease;pov.yaw+=s;swing-=s
   e.set(-mix(f.pitch,now.pitch,w),yaw,mix(f.roll,now.roll,w));q.setFromEuler(e);at.set(0,BOAT.draft+BOAT.eye,BOAT.seat).applyQuaternion(q);at.x+=mix(f.x,now.x,w);at.y+=mix(f.y,now.y,w);at.z+=mix(f.z,now.z,w)
   return true
  },
  /** The lean of the boat as the eye feels it. */
  lean(cam:T.Camera){cam.quaternion.premultiply(a.copy(q).multiply(b.setFromAxisAngle(Y,-e.y)).slerp(b.identity(),.35))},
  update(dt:number,blend:number,eye:T.Vector3){
   ease=1-Math.exp(-dt*6)
   const o=game.boat,now=read();let count=0
   if(now&&o){
    const w=last?blend:1,f=last??now
    e.set(-mix(f.pitch,now.pitch,w),round(f.yaw,now.yaw,w),mix(f.roll,now.roll,w));m.compose(p.set(mix(f.x,now.x,w),mix(f.y,now.y,w),mix(f.z,now.z,w)),q.setFromEuler(e),one)
    hull??=single(o.site.id)
    if(hull){hull.castShadow=hull.visible=true;hull.setMatrixAt(0,n.makeRotationY(Math.PI/2).scale(k.set(o.site.w,o.site.h,o.site.d)).premultiply(m));hull.instanceMatrix.needsUpdate=true}
    if(o.aboard){
     const h=o.hull
     set(0,1,[mix(f.l[0],now.l[0],w),mix(f.l[1],now.l[1],w)],mix(f.turn,now.turn,w));set(1,-1,[mix(f.r[0],now.r[0],w),mix(f.r[1],now.r[1],w)],mix(f.turn,now.turn,w));count=2
     for(const [i,s] of [[0,1],[1,-1]]){n.makeTranslation(s*BOAT.lock[1],BOAT.draft+BOAT.lock[2],BOAT.lock[0]).premultiply(m);locks.setMatrixAt(i,n)}
     locks.instanceMatrix.needsUpdate=true
     // Rings where the blades go in and come out, drops as they lift, and the wave at the bow.
     if(h.wet!==wet){wet=h.wet;for(const i of [0,1]){if(Math.abs(i?h.right:h.left)<.15)continue
      oars.getMatrixAt(i,n);tip.set(1.6,0,0).applyMatrix4(n);rings.drop(tip.x,o.level,tip.z,wet?1.3:1.8,wet?.75:.95,1.7,.12);if(!wet)for(let j=0;j<3;j++)drops({x:tip.x+(Math.random()-.5)*.3,y:o.level+.03,z:tip.z+(Math.random()-.5)*.3,h:.12+Math.random()*.16})}}
     way+=h.speed*dt
     if(way>.9){way=0;for(const s of [-.42,.42]){tip.set(s,BOAT.draft,1.25).applyMatrix4(m);rings.drop(tip.x,o.level,tip.z,1.2+h.speed*.5,Math.min(.8,.2+h.speed*.28),1.8,.25)}}
    }
   }else if(hull)hull.visible=false
   // Oars laid along the benches of the boats near by.
   if((look-=dt)<0){look=.7;idle=game.walker||game.boat?game.camp.things.near(eye.x,eye.z,NEAR).filter(s=>KINDS[s.id]==='boat').slice(0,MOST):[]}
   const rest=(s:{x:number,y:number,z:number,yaw:number,tilt?:number})=>{
    e.set(0,s.yaw,s.tilt??0);m.compose(p.set(s.x,s.y,s.z),q.setFromEuler(e),one)
    for(const z of [-.3,.26]){n.compose(p.set(.42,.655,z),q.setFromEuler(e.set(Math.PI/2,Math.PI+z*.16,0)),one).premultiply(m);oars.setMatrixAt(count++,n)}
   }
   for(const s of idle)if(s!==o?.site)rest(s)
   if(o&&!o.aboard&&hull)rest({...o.site,yaw:o.hull.yaw+Math.PI/2})
   oars.visible=count>0;locks.visible=!!o?.aboard;oars.count=count;if(count)oars.instanceMatrix.needsUpdate=true
  },
  dispose(){for(const o of [oars,locks]){scene.remove(o);o.geometry.dispose();o.dispose()}paint.dispose();if(hull){scene.remove(hull);hull.dispose()}}
 }
}
