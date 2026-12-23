import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import {waterLevel} from '../valley.ts'

// Rings on the water from whatever touches it: feet, wheels, the float, a fish that comes up. One draw
// call of flat broken rings that grow and fade, none when nothing stirs; light is added, so they fit
// every hour of the day.
const MAX=40
type Ring={x:number,y:number,z:number,t:number,life:number,from:number,grow:number,strong:number,turn:number}
export type Rings=ReturnType<typeof createRings>
function shape(){
 const pos:number[]=[]
 // Two rings of brush strokes: each swells in the middle and runs out thin at both ends.
 for(const [r,w,from] of [[1,.05,[0,.95,1.7,2.9,3.6,4.9,5.5]],[.74,.032,[.4,1.5,2.5,3.3,4.4,5.7]]] as [number,number,number[]][])from.forEach((a0,i)=>{
  const long=((from[(i+1)%from.length]+Math.PI*2-a0)%(Math.PI*2))*(.62+.2*((i*7%5)/5)),n=Math.max(5,Math.round(long*11))
  const p=(k:number,s:number)=>{const u=k/n,a=a0+long*u,q=r+s*w*Math.sin(Math.PI*u)**.7*(.6+.4*((i*3%4)/3))+.012*Math.sin(a*3+i);return [Math.cos(a)*q,0,Math.sin(a)*q]}
  for(let k=0;k<n;k++){const A=p(k,-1),B=p(k,1),C=p(k+1,1),D=p(k+1,-1);pos.push(...A,...C,...B,...A,...D,...C)}
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));return g
}
export function createRings(scene:T.Scene,game:Game){
 const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide})
 const mesh=new T.InstancedMesh(shape(),mat,MAX);mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=4
 mesh.setColorAt(0,new T.Color(0));mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
 const list:Ring[]=[],m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),k=new T.Vector3(),up=new T.Vector3(0,1,0),c=new T.Color(),tint=new T.Color(1,1,1)
 let steps=0,rest=0,rise=5;const roll=[0,0,0,0],foot={x:0,z:0}
 const drop=(x:number,y:number,z:number,grow:number,strong=1,life=1.6,from=.06)=>{if(list.length>=MAX)list.shift();list.push({x,y:y+.015,z,t:0,life,from,grow,strong,turn:Math.random()*6})}
 return {
  drop,tint,
  /** Where the last fish came up by itself, for its sound. */
  rose:null as {x:number,z:number}|null,
  update(dt:number,eye:{x:number,y:number,z:number}){
   const w=game.walker;this.rose=null
   if(w&&w.depth>.04){
    const f=w.feet(),y=f.y+w.depth,moved=Math.hypot(f.x-foot.x,f.z-foot.z);foot.x=f.x;foot.z=f.z
    steps+=Math.min(1,moved);rest+=dt
    if(steps>(w.swim?.8:.5)){steps=0;rest=0;drop(f.x,y,f.z,.9+w.speed*.3,.55+Math.min(.6,w.speed*.15),1.5,.2)}
    else if(rest>2.4){rest=0;drop(f.x,y,f.z,.8,.3,2,.2)}
   }
   if(!w||game.afloat.under>0){
    const v=game.chassis.linvel(),s=Math.hypot(v.x,v.z)
    game.drive.wheels.forEach((o,i)=>{
     const wet=o.contact?o.terrain?.kind==='water':game.afloat.under>.15;if(!wet)return
     roll[i]+=s*dt+dt*.12;if(roll[i]<.85)return
     roll[i]=Math.random()*.2;const at=o.contact&&o.point?o.point:game.chassis.translation(),y=waterLevel(at.x,at.z);if(y>-1e8)drop(at.x,y,at.z,.9+Math.min(2.2,s*.35),.4+Math.min(.8,s*.12),1.3,.3)
    })
   }
   // A fish comes up now and then, near enough to be seen.
   if((rise-=dt)<=0){
    rise=2.5+Math.random()*6
    const a=Math.random()*Math.PI*2,d=7+Math.random()*26,x=eye.x+Math.cos(a)*d,z=eye.z+Math.sin(a)*d,y=waterLevel(x,z)
    if(y>-1e8&&Math.abs(y-eye.y)<14){for(let i=0;i<3;i++)drop(x,y,z,.7+i*.55,.8-i*.2,1.6+i*.5,.05);this.rose={x,z}}
   }
   for(let i=list.length-1;i>=0;i--){const r=list[i];r.t+=dt;if(r.t>=r.life)list.splice(i,1)}
   list.forEach((r,i)=>{
    const u=r.t/r.life,s=r.from+r.grow*(1-(1-u)**1.8),f=Math.min(1,u*8)*(1-u)**1.4*r.strong*.62
    mesh.setMatrixAt(i,m.compose(p.set(r.x,r.y,r.z),q.setFromAxisAngle(up,r.turn),k.set(s,1,s)));mesh.setColorAt(i,c.copy(tint).multiplyScalar(f))
   })
   mesh.count=list.length;mesh.visible=list.length>0
   if(list.length){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true}
  },
  dispose(){mesh.geometry.dispose();mat.dispose();mesh.removeFromParent();mesh.dispose()}
 }
}
