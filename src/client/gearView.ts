import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import {HUBS,PUMP,hose,lie,pumpAt} from '../simulation/gear.ts'
import {height} from '../world.ts'
import {bare,pipe,type P} from './craft.ts'
import {CHANGE,JACK} from '../simulation/spare.ts'
import {compressor,crossWrench,jackBar,jackHandle,jackRunner,plugKit,plugTool,recoveryBoard} from './gearModels.ts'

// The recovery kit where it is: boards on the roof rack, under the arm or in the mud, the compressor
// with its four hoses, the plug tool in the tread. Nothing here is drawn while it is packed away.
export function createGearView(scene:T.Scene,car:T.Group,game:Game,wheels:T.Group[]){
 const kit=game.drive.kit,paint=new T.MeshLambertMaterial({vertexColors:true}),all:T.Mesh[]=[]
 const mesh=(make:()=>T.BufferGeometry[])=>{const o=new T.Mesh(bare(make()),paint);o.castShadow=o.receiveShadow=true;o.visible=false;scene.add(o);all.push(o);return o}
 const boards=new T.InstancedMesh(bare(recoveryBoard()),paint,2);boards.castShadow=boards.receiveShadow=true;boards.frustumCulled=false;scene.add(boards);all.push(boards)
 let pump:T.Mesh|null=null,lines:T.Mesh|null=null,tool:T.Mesh|null=null,roll:T.Mesh|null=null,laid=-1,clock=0
 const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),one=new T.Vector3(1,1,1),was=[new T.Matrix4(),new T.Matrix4()]
 // The truck stands still while the kit is out: its own place and heading are enough.
 const frame=()=>{const c=game.chassis.translation(),r=game.chassis.rotation(),yaw=Math.atan2(2*(r.w*r.y+r.x*r.z),1-2*(r.y*r.y+r.x*r.x)),s=Math.sin(yaw),k=Math.cos(yaw)
  return {yaw,at:(x:number,z:number,h:number):P=>{const X=c.x+x*k+z*s,Z=c.z-x*s+z*k;return [X,height(X,Z)+h,Z]}}}
 // Changing a wheel: the worn one comes off and lies by the truck, the spare walks round from the tailgate,
 // and in the end the worn one hangs where the spare was. A wheel here has its axle along Z, its face to −Z.
 type Key={t:number,p:T.Vector3,q:T.Quaternion}
 const SPARE=new T.Vector3(.26,.33,-2.115),smooth=(k:number)=>T.MathUtils.smoothstep(k,0,1),UP=new T.Vector3(0,1,0)
 const jack:T.Mesh[]=[],off=new T.Matrix4(),inv=new T.Matrix4()
 const along=(keys:Key[],k:number,o:T.Matrix4)=>{let i=0;while(i+2<keys.length&&k>keys[i+1].t)i++;const a=keys[i],b=keys[i+1],u=smooth((k-a.t)/(b.t-a.t));return o.compose(p.lerpVectors(a.p,b.p,u),q.slerpQuaternions(a.q,b.q,u),one)}
 const change=()=>{
  const s=kit.spare,job=s.job!,i=job.wheel,[hx,hz]=HUBS[i],x=Math.sign(hx),z=Math.sign(hz),f=frame(),k=job.wait?1:job.t/CHANGE[job.stage].s
  car.updateMatrixWorld();inv.copy(car.matrixWorld).invert()
  if(!jack.length)jack.push(mesh(jackBar),mesh(jackRunner),mesh(jackHandle),mesh(crossWrench))
  const [bar,runner,handle,wrench]=jack,yaw=new T.Quaternion().setFromAxisAngle(UP,f.yaw),face=(a:number,b=0)=>new T.Quaternion().setFromEuler(new T.Euler(b,a,0,'YXZ')).premultiply(yaw),V=(a:P)=>new T.Vector3(...a)
  // The jack: the runner's nose is under the bumper, the handle goes down with each stroke and swings back up.
  const nose=new T.Vector3(x*JACK.x,JACK.y,z*JACK.z).applyMatrix4(car.matrixWorld),n=s.stroke,u=n-Math.floor(n),work=job.stage===1&&!job.wait
  bar.position.set(...f.at(x*JACK.x,z*(JACK.z+.105),0));bar.quaternion.copy(face(z>0?Math.PI:0))
  runner.position.set(bar.position.x,nose.y,bar.position.z);runner.quaternion.copy(bar.quaternion)
  handle.position.copy(runner.position);handle.position.y-=.075;handle.quaternion.copy(bar.quaternion).multiply(q.setFromAxisAngle(p.set(1,0,0),work?.95-1.25*(u<.59?smooth(u/.59):1-smooth((u-.59)/.41)):1.42))
  bar.visible=runner.visible=handle.visible=job.stage>0
  // The wrench goes from nut to nut.
  const hub=wheels[i].getWorldPosition(new T.Vector3()),out=new T.Vector3(x,0,0).applyQuaternion(yaw),nuts=job.stage===0&&!job.wait?(job.t-.1)/.55:job.stage===3?(job.t-3.25)/.32:-1
  wrench.visible=nuts>=0&&nuts<5
  if(wrench.visible){
   const a=Math.floor(nuts)*2.513,h=nuts%1,r=.057
   wrench.quaternion.copy(yaw).multiply(q.setFromEuler(e.set(0,x>0?0:Math.PI,0))).multiply(q.setFromAxisAngle(p.set(1,0,0),(job.stage?1:-1)*smooth(h*1.3)*2.4+a))
   wrench.position.copy(hub).addScaledVector(out,.1+.05*(h>.82?(h-.82)/.18:0)).add(p.set(0,Math.sin(a)*r,Math.cos(a)*r).applyQuaternion(yaw))
  }
  // Where the wheels rest on their way. R: a standing wheel's height.
  const R=.43,side=face(-x*Math.PI/2),flat=face(-x*.5,Math.PI/2),tail:Key={t:0,p:SPARE.clone().applyMatrix4(car.matrixWorld),q:car.getWorldQuaternion(new T.Quaternion())}
  const on:Key={t:0,p:hub,q:side},clear:Key={t:0,p:hub.clone().addScaledVector(out,.34),q:side},lying:Key={t:0,p:V(f.at(x*1.55,hz-z*1.02,.15)),q:flat}
  const round:Key={t:0,p:V(f.at(x*1.42,-2.45,R+.12)),q:face(-x*.7)},ready:Key={t:0,p:V(f.at(x*1.5,hz+(z>0?-.1:.1),R+.02)),q:side},at=(k:Key,t:number)=>({...k,t})
  if(job.stage<2||job.stage===2&&job.t===0){view.spare=null;return}
  if(job.stage===2&&!job.wait){
   along([at(on,0),at(clear,.13),at(lying,.3),at(lying,1)],k,off)
   // The road wheel's own mesh has its axle along X.
   off.premultiply(inv).multiply(m.makeRotationY(x*Math.PI/2)).decompose(wheels[i].position,wheels[i].quaternion,p)
   view.spare=along([at(tail,0),at(tail,.3),at(round,.46),at(ready,.72),at(clear,.84),at(on,1)],k,spare).premultiply(inv)
  }else view.spare=along([at(lying,0),at(lying,.12),at(round,.42),at(tail,.7),at(tail,1)],job.stage===3?k:0,spare).premultiply(inv)
 }
 const spare=new T.Matrix4()
 const view={
  /** Where the fifth wheel is in the truck's frame while it is off the tailgate (its middle, axle along Z). */
  spare:null as T.Matrix4|null,
  update(cam:T.PerspectiveCamera,dt:number,walk:{x:number,y:number},shot:boolean){
   clock+=dt
   const held=game.camp.hand?.id==='boards'
   boards.visible=!(held&&shot)
   if(held)cam.updateMatrixWorld();else if(!kit.boards.length)car.updateMatrixWorld()
   for(let i=0;i<2;i++){
    const b=kit.boards[i]
    if(b){const g=lie(b);m.compose(p.set(b.x,g.y,b.z),q.setFromEuler(e.set(g.pitch,b.yaw,g.roll)),one)}
    else if(held)m.compose(p.set(.37+i*.045-walk.x,-.43+walk.y*.8+i*.012,-.62),q.setFromEuler(e.set(.16,.1,-1.25)),one).premultiply(cam.matrixWorld)
    // On edge against the outside of the roof rack, one nested in the other.
    else m.compose(p.set(-.735-i*.045,1.42,-.52),q.setFromEuler(e.set(0,0,Math.PI/2)),one).premultiply(car.matrixWorld)
    if(!was[i].equals(m)){was[i].copy(m);boards.setMatrixAt(i,m);boards.instanceMatrix.needsUpdate=true}
   }
   const w=kit.pump?.wheel??-1
   if(w!==laid){
    laid=w
    if(lines){lines.geometry.dispose();lines.removeFromParent();all.splice(all.indexOf(lines),1);lines=null}
    if(w>=0){
     const f=frame()
     lines=mesh(()=>HUBS.map((_,i)=>pipe(hose(w,i).map(([x,z,h])=>f.at(x,z,h)),.0085,0x8a5a3c,5)));lines.castShadow=false;lines.visible=true
     pump??=mesh(compressor);const [x,z]=pumpAt(w);pump.position.set(...f.at(x,z,0));pump.rotation.y=f.yaw-Math.sign(HUBS[w][1])*Math.PI/2
    }
    if(pump)pump.visible=w>=0
   }
   if(pump&&kit.blowing>0)pump.rotation.z=Math.sin(clock*170)*.004
   const job=kit.mending
   if(job){
    tool??=mesh(plugTool);roll??=mesh(plugKit)
    const f=frame(),[x,z]=HUBS[job.wheel],s=Math.sign(x),n=Math.sign(z),k=job.t/PUMP.mend
    // Worked in with a twist, drawn back a little, and pushed home.
    const deep=Math.min(1,k*1.5)*.075-Math.max(0,Math.sin(job.t*7))*.012*(k<.75?1:0)-(k>.85?(k-.85)*.6:0)
    tool.position.set(...f.at(x+s*(.2-deep),z+n*.1,.71-deep*.35));tool.quaternion.setFromEuler(e.set(0,f.yaw,-s*1.2)).multiply(q.setFromAxisAngle(p.set(0,1,0),Math.sin(job.t*7)*.7))
    roll.position.set(...f.at(s*1.32,z+n*.12,0));roll.rotation.y=f.yaw+s*1.35
   }
   if(tool&&roll)tool.visible=roll.visible=!!job
   if(kit.spare.job)change()
   else if(jack.length){view.spare=null;for(const o of jack)o.visible=false}
  },
  dispose(){for(const o of all){o.geometry.dispose();o.removeFromParent()};paint.dispose()}
 }
 return view
}
