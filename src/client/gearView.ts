import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Game} from '../simulation/game.ts'
import {HUBS,PUMP,hose,lie,pumpAt} from '../simulation/gear.ts'
import {height} from '../world.ts'
import {pipe,type P} from './craft.ts'
import {compressor,plugKit,plugTool,recoveryBoard} from './gearModels.ts'

// The recovery kit where it is: boards on the roof rack, under the arm or in the mud, the compressor
// with its four hoses, the plug tool in the tread. Nothing here is drawn while it is packed away.
const bare=(list:T.BufferGeometry[])=>mergeGeometries(list.map(x=>{const q=x.index?x.toNonIndexed():x;for(const k of Object.keys(q.attributes))if(!['position','normal','color'].includes(k))q.deleteAttribute(k);return q}))!
export function createGearView(scene:T.Scene,car:T.Group,game:Game){
 const kit=game.drive.kit,paint=new T.MeshLambertMaterial({vertexColors:true}),all:T.Mesh[]=[]
 const mesh=(make:()=>T.BufferGeometry[])=>{const o=new T.Mesh(bare(make()),paint);o.castShadow=o.receiveShadow=true;o.visible=false;scene.add(o);all.push(o);return o}
 const boards=new T.InstancedMesh(bare(recoveryBoard()),paint,2);boards.castShadow=boards.receiveShadow=true;boards.frustumCulled=false;scene.add(boards);all.push(boards)
 let pump:T.Mesh|null=null,lines:T.Mesh|null=null,tool:T.Mesh|null=null,roll:T.Mesh|null=null,laid=-1,clock=0
 const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),one=new T.Vector3(1,1,1),was=[new T.Matrix4(),new T.Matrix4()]
 // The truck stands still while the kit is out: its own place and heading are enough.
 const frame=()=>{const c=game.chassis.translation(),r=game.chassis.rotation(),yaw=Math.atan2(2*(r.w*r.y+r.x*r.z),1-2*(r.y*r.y+r.x*r.x)),s=Math.sin(yaw),k=Math.cos(yaw)
  return {yaw,at:(x:number,z:number,h:number):P=>{const X=c.x+x*k+z*s,Z=c.z-x*s+z*k;return [X,height(X,Z)+h,Z]}}}
 return {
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
  },
  dispose(){for(const o of all){o.geometry.dispose();o.removeFromParent()};paint.dispose()}
 }
}
