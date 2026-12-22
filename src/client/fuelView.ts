import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import {FILLER,FUEL,SHELF,hoseLine} from '../simulation/fuel.ts'
import {height} from '../world.ts'
import {bare} from './craft.ts'
import {HOSE,TAIL,holster,jerrycan,nozzle,truckSide} from './fuelModels.ts'

// Diesel as it is seen: the shelf, filler and can on the truck's flank, the holster on the nearest pump,
// the nozzle in the hand or the neck with the hose behind it. Four models at most, one draw each.
const SIDES=6
export function createFuelView(scene:T.Scene,car:T.Group,game:Game){
 const fuel=game.fuel,paint=new T.MeshLambertMaterial({vertexColors:true}),all:T.Mesh[]=[]
 const mesh=(g:T.BufferGeometry,on:T.Object3D=scene)=>{const o=new T.Mesh(g,paint);o.name='fuel';o.castShadow=o.receiveShadow=true;on.add(o);all.push(o);return o}
 const shut=bare(truckSide(false)),open=bare(truckSide(true)),full=bare(holster(false)),bareHook=bare(holster(true))
 const side=mesh(shut,car),can=mesh(bare(jerrycan())),hook=mesh(full),gun=mesh(bare(nozzle()));hook.visible=gun.visible=false;hook.castShadow=false
 let line:T.Mesh|null=null,drawn=0,look=0,at=-1
 const m=new T.Matrix4(),n=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),one=new T.Vector3(1,1,1),end=new T.Vector3()
 const put=(o:T.Object3D,k:T.Matrix4)=>{k.decompose(o.position,o.quaternion,o.scale)}
 const local=(x:number,y:number,z:number,rx:number,ry:number,rz:number)=>m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),one)
 // A tube along the points, redrawn only while the hose moves.
 const hose=(pts:[number,number,number][])=>{
  const N=pts.length
  if(!line||drawn!==N){
   if(line){line.geometry.dispose();line.removeFromParent();all.splice(all.indexOf(line),1)}
   const g=new T.BufferGeometry(),idx:number[]=[],col=new Float32Array(N*SIDES*3)
   for(let i=0;i<N*SIDES;i++){const v=.022+.006*(i%SIDES%2);col.set([v,v,v*1.02],i*3)}
   for(let i=0;i+1<N;i++)for(let k=0;k<SIDES;k++){const a=i*SIDES+k,b=i*SIDES+(k+1)%SIDES;idx.push(a,b,b+SIDES,a,b+SIDES,a+SIDES)}
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*SIDES*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N*SIDES*3),3).setUsage(T.DynamicDrawUsage))
   g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(idx);line=mesh(g);line.frustumCulled=false;drawn=N
  }
  const P=line.geometry.attributes.position as T.BufferAttribute,L=line.geometry.attributes.normal as T.BufferAttribute
  for(let i=0;i<N;i++){
   const a=pts[Math.max(0,i-1)],b=pts[Math.min(N-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const l=Math.hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l
   // A frame that never turns over: sideways first, or north where the hose hangs straight down.
   let ux=dz,uz=-dx;const h=Math.hypot(ux,uz);if(h<.15){ux=1;uz=0}else{ux/=h;uz/=h}
   const vx=dy*uz,vy=dz*ux-dx*uz,vz=-dy*ux
   for(let k=0;k<SIDES;k++){const t=k/SIDES*Math.PI*2,c=Math.cos(t),s=Math.sin(t),X=ux*c+vx*s,Y=vy*s,Z=uz*c+vz*s,j=i*SIDES+k;P.setXYZ(j,pts[i][0]+X*HOSE,pts[i][1]+Y*HOSE,pts[i][2]+Z*HOSE);L.setXYZ(j,X,Y,Z)}
  }
  P.needsUpdate=L.needsUpdate=true;line.visible=true
 }
 let was=''
 return {
  update(cam:T.PerspectiveCamera,dt:number,walk:{x:number,y:number},shot:boolean){
   const k=fuel.nozzle,b=game.chassis.translation(),fed=fuel.pouring||k?.to==='tank'
   side.geometry=fed?open:shut
   if(fuel.at==='hand'||k)car.updateMatrixWorld()
   if(fuel.at==='hand'||k?.to==='hand')cam.updateMatrixWorld()
   // The can.
   if(fuel.at==='truck'){if(can.parent!==car)car.add(can);can.position.set(...SHELF);can.rotation.set(0,Math.PI/2,0);can.visible=true}
   else{
    if(can.parent!==scene)scene.add(can)
    can.visible=!(fuel.at==='hand'&&shot&&!fuel.pouring)
    if(fuel.at!=='hand'){const a=fuel.at;can.position.set(a.x,height(a.x,a.z),a.z);can.rotation.set(0,a.yaw,0)}
    else if(fuel.pouring){
     // Its spout in the neck; the emptier it gets the higher the bottom comes.
     const a=-.42+(1-fuel.can/FUEL.can)*.8,t=Math.PI/2+a,c=Math.cos(t),s=Math.sin(t),X=-.15,Y=.44
     put(can,local(FILLER[0]+.05-(X*c-Y*s),FILLER[1]+.045-(X*s+Y*c),FILLER[2],0,0,0).multiply(n.makeRotationZ(t)).multiply(n.makeRotationY(Math.PI)).premultiply(car.matrixWorld))
    }
    else put(can,local(.4-walk.x,-.74+walk.y*.8,-.62,.12,1.25,.05).premultiply(cam.matrixWorld))
   }
   // The holster hangs on the pump that is close enough to be seen.
   if((look-=dt)<=0){look=.5;const c=cam.position;at=fuel.pumps.findIndex(u=>Math.hypot(u.x-c.x,u.z-c.z)<45);hook.visible=at>=0;if(at>=0){const u=fuel.pumps[at];hook.position.set(u.x,u.y,u.z);hook.rotation.set(0,u.yaw,0)}}
   hook.geometry=k&&k.pump===at?bareHook:full
   gun.visible=!!k&&!(k.to==='hand'&&shot);if(line)line.visible=!!k
   if(k){
    const u=fuel.pumps[k.pump]
    if(k.to==='hand')put(gun,local(.2-walk.x*.8,-.22+walk.y*.7,-.42,-.12,Math.PI+.12,0).premultiply(cam.matrixWorld))
    else if(k.to==='tank')put(gun,local(FILLER[0]+.215,FILLER[1]+.075,FILLER[2],.32,-Math.PI/2,0).premultiply(car.matrixWorld))
    else put(gun,local(SHELF[0]+.02,SHELF[1]+.67,SHELF[2]-.17,1.15,Math.PI,0).premultiply(car.matrixWorld))
    gun.updateMatrix();end.set(...TAIL).applyMatrix4(gun.matrix)
    const key=`${k.to}${end.x.toFixed(3)},${end.y.toFixed(3)},${end.z.toFixed(3)}`
    if(key!==was){
     was=key;const r=game.chassis.rotation(),yaw=Math.atan2(2*(r.w*r.y+r.x*r.z),1-2*(r.y*r.y+r.x*r.x))
     hose(hoseLine(u,[end.x,end.y,end.z],k.to==='hand'?null:{x:b.x,z:b.z,yaw}))
    }
   }else was=''
  },
  dispose(){for(const o of all){o.geometry.dispose();o.removeFromParent()};for(const g of [shut,open,full,bareHook])g.dispose();paint.dispose()}
 }
}
