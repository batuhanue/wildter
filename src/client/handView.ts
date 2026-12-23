import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Game} from '../simulation/game.ts'
import {KINDS,LIFT,stoneKg,type Placed} from '../simulation/things.ts'
import {ROOF} from '../simulation/camp.ts'
import {SWING,type Stroke} from '../simulation/chop.ts'
import {height} from '../world.ts'
import type {Site} from '../valley.ts'
import {axeModel,firewood} from './campModels.ts'
import {Saw} from '../simulation/saw.ts'
import {bare} from './craft.ts'
import {mallet as malletModel,pot as potModel} from './storyModels.ts'

// What the player holds and works with: a stone, the chair or the lantern in front of the camera, the
// axe in its stroke, the firewood on the roof rack, the chair in the trunk and trees on their way down.
type Loose=(id:string,count?:number)=>T.InstancedMesh|null
/** Haft angle: held ready, a short draw back, down into the wood; a stroke that slides off springs back. */
export function stroke(s:Stroke|null,time:number){
 const ease=(k:number)=>k*k*(3-2*k),at=(t:number,a:number,b:number)=>Math.max(0,Math.min(1,(t-a)/(b-a))),ready=.1+Math.sin(time*2.2)*.02
 if(!s)return ready
 const t=s.t
 if(t<.08)return ready-.42*ease(at(t,0,.08))
 if(t<SWING.hit)return ready-.42+(1.87-ready)*at(t,.08,SWING.hit)**1.7
 if(s.clean)return t<SWING.held?1.45:1.45+(ready-1.45)*ease(at(t,SWING.held,SWING.time))
 return t<.36?1.45-1*ease(at(t,SWING.hit,.36)):.45+(ready-.45)*ease(at(t,.36,SWING.time+.3))
}
/** How far a tree leans, 0..1 of flat, t seconds after the last stroke. */
export const lean=(t:number)=>Math.min(1,(t/(SWING.fall*.86))**2.7)

export function createHandView(scene:T.Scene,car:T.Group,game:Game,loose:Loose,chips:(s:{x:number,y:number,z:number,h:number},colors:number[],v:{x:number,y:number,z:number})=>void){
 const camp=game.camp
 const painted=new T.MeshLambertMaterial({vertexColors:true})
 const join=(g:T.BufferGeometry[])=>{
  const list=g.map(x=>{const q=x.index?x.toNonIndexed():x;for(const k of Object.keys(q.attributes))if(!['position','normal','color'].includes(k))q.deleteAttribute(k);return q})
  return mergeGeometries(list)!
 }
 const axe=new T.Mesh(join(axeModel()).rotateY(Math.PI).translate(.62,0,0),painted);axe.frustumCulled=false;axe.visible=false;scene.add(axe)
 // The model lies with its head at the origin: grip to the origin, haft up, bit ahead.
 const basis=new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0))
 const pot=new T.Mesh(bare(potModel()),painted);pot.frustumCulled=false;pot.matrixAutoUpdate=false;pot.visible=false;scene.add(pot)
 const mallet=new T.Mesh(bare(malletModel()),painted);mallet.frustumCulled=false;mallet.matrixAutoUpdate=false;mallet.visible=false;scene.add(mallet)
 const roof=new T.InstancedMesh(join([firewood()]),painted,ROOF.max);roof.count=0;roof.castShadow=roof.receiveShadow=true;roof.frustumCulled=false;car.add(roof)
 const m=new T.Matrix4(),q=new T.Quaternion(),r=new T.Quaternion(),p=new T.Vector3(),k=new T.Vector3(),e=new T.Euler(),ahead=new T.Vector3()
 for(let i=0;i<ROOF.max;i++){
  const row=Math.floor(i/4),c=i%4
  roof.setMatrixAt(i,m.compose(p.set((i*7%5-2)*.012,1.335+row*.118,.115+c*.128+(row%2)*.012),q.setFromEuler(e.set(i*1.3,(i*3%5-2)*.018,0)),k.set(1,1,1)))
 }
 const held=new Map<string,T.InstancedMesh>(),trees=new Map<Site,T.InstancedMesh>()
 const one=(id:string)=>{let h=held.get(id);if(!h){const n=loose(id);if(!n)return null;h=n;h.count=1;h.castShadow=false;held.set(id,h)}return h}
 let sway=0,lastYaw=0,lift=0,was:Placed|null=null,kick=0
 const lamp=new T.Vector3()
 return {
  /** Where the lit lantern in the hand is, or null. */
  lamp:null as T.Vector3|null,
  /** Camera pitch from the blow, radians. */
  kick:0,
  update(cam:T.PerspectiveCamera,dt:number,yaw:number,walk:{x:number,y:number},trunkAngle:number,shot:boolean){
   const walker=game.walker
   for(const h of held.values())h.visible=false
   this.lamp=null
   const dy=Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw));lastYaw=yaw
   sway+=(Math.max(-.12,Math.min(.12,dy*2.2))-sway)*(1-Math.exp(-dt*9))
   const hand=walker?camp.hand:null
   if(hand!==was){was=hand;lift=0}
   lift=Math.min(1,lift+dt*3.4)
   const up=1-(1-lift)**3
   cam.updateMatrixWorld()
   pot.visible=hand?.id==='pot'&&!shot
   if(pot.visible){
    // Carried level with both hands: it swings a little against the step.
    m.compose(p.set(-sway*.3+walk.x,-.47+walk.y*.7-(1-up)*.5,-.52),q.setFromEuler(e.set(.05+walk.y*.8,0,sway*.5+walk.x*1.5)),k.set(1,1,1)).premultiply(cam.matrixWorld);pot.matrix.copy(m);pot.matrixWorldNeedsUpdate=true
   }
   if(hand&&hand.id!=='pot'&&!shot){
    const mesh=one(hand.id)
    if(mesh){
     const stone=KINDS[hand.id]==='stone',heavy=stone&&stoneKg(hand)>=LIFT.hand
     if(heavy){
      // Too heavy to carry: it rolls along in front of the feet.
      const f=walker!.feet(),d=.75+Math.max(hand.w,hand.d)/2,x=f.x+Math.sin(yaw)*d,z=f.z+Math.cos(yaw)*d
      m.compose(p.set(x,height(x,z)-hand.h*.08,z),q.setFromEuler(e.set(Math.sin(walk.x*40)*.05,hand.yaw,Math.sin(walk.y*30)*.05)),k.set(hand.w,hand.h,hand.d))
     }else{
      const lantern=hand.id==='oil_lantern'
      if(lantern)p.set(.25,-.5,-.62);else if(stone)p.set(0,-.36-hand.h*.62,-.5-hand.d*.45);else p.set(.02,-.98,-1)
      p.x-=sway*.35+walk.x*1.2;p.y+=walk.y*.9-(1-up)*.5
      e.set(lantern?walk.y*1.6:stone?.25:.15,lantern?.35:stone?hand.yaw:Math.PI+.12,lantern?sway*1.5+walk.x*3:sway*.4)
      m.compose(p,q.setFromEuler(e),k.set(hand.w,hand.h,hand.d)).premultiply(cam.matrixWorld)
      if(lantern&&hand.lit)this.lamp=lamp.set(p.x,p.y+.2,p.z-.05).applyMatrix4(cam.matrixWorld)
     }
     mesh.setMatrixAt(0,m);mesh.instanceMatrix.needsUpdate=true;mesh.visible=true
     if(mesh.instanceColor){mesh.instanceColor.setXYZ(0,...new T.Color(hand.tint??0xffffff).toArray() as [number,number,number]);mesh.instanceColor.needsUpdate=true}
    }
   }
   // The chair rides behind the tailgate, folded against the tray.
   if(trunkAngle>.03&&camp.trunk.count('chair')&&!hand){
    const mesh=one('camp_chair')
    if(mesh){car.updateMatrixWorld();mesh.setMatrixAt(0,m.compose(p.set(.5,.12,-1.42),q.setFromEuler(e.set(0,-1.2,0)),k.set(.5,.62,.34)).premultiply(car.matrixWorld));mesh.instanceMatrix.needsUpdate=true;mesh.visible=true}
   }
   roof.count=camp.roofWood;roof.visible=camp.roofWood>0
   // The axe.
   kick*=Math.exp(-dt*11)
   mallet.visible=!!walker&&camp.work?.job==='nail'&&!shot
   if(mallet.visible){
    // The same stroke with the short tool: up beside the head, down on the nail.
    const w=camp.work!,a=stroke(w.stroke,w.time),rise=1-Math.min(1,Math.max(0,(a+.35)/1.8)),up=Math.min(1,w.time/.25),slip=w.stroke&&!w.stroke.clean&&w.stroke.landed?.35:0
    m.compose(p.set(.23,-.42+.17*rise-(1-up)*.5,-.7),q.setFromEuler(e.set(-1.05+1.5*rise,.12,-.1-slip)),k.setScalar(.72)).premultiply(cam.matrixWorld);mallet.matrix.copy(m);mallet.matrixWorldNeedsUpdate=true
   }
   axe.visible=!!walker&&!!camp.work&&camp.work.job!=='nail'&&!(camp.work instanceof Saw)&&!shot
   if(axe.visible){
    const w=camp.work!,job=w.job,a=stroke(w.stroke,w.time),slip=w.stroke&&!w.stroke.clean&&w.stroke.landed?Math.sin(Math.min(1,(w.stroke.t-SWING.hit)/.4)*Math.PI)*.5:0
    q.setFromEuler(e.set(-a,0,0));r.setFromAxisAngle(ahead.set(0,0,1),(job==='fell'?-.95:job==='limb'?-.4:-.12)-slip)
    // The grip goes from beside the shoulder to in front of the belt; when the work begins it comes up into view.
    const down=Math.max(0,(a+.25)/1.8),up=Math.min(1,w.time/.25)
    m.compose(p.set((job==='fell'?.34:.27)-down*.17,-.27-down*.1-(1-up)*.6,-.72),r.multiply(q),k.set(1,1,1)).multiply(basis).premultiply(cam.matrixWorld)
    axe.matrixAutoUpdate=false;axe.matrix.copy(m);axe.matrixWorldNeedsUpdate=true
   }
   for(const s of camp.struck.splice(0)){
    if(s.job==='nail'){
     // A nail gives no chips, only dust from the board.
     kick=s.clean?.012:.006;if(s.clean)chips({x:s.x,y:s.y+.05,z:s.z,h:.12},[0xc9a676,0xa98556],{x:0,y:0,z:0})
     continue
    }
    if(!(camp.work instanceof Saw))kick=s.best?.03:s.clean?.021:.009
    const f=walker?.feet()??s,x=f.x-s.x,z=f.z-s.z,l=Math.hypot(x,z)||1,near=s.job==='fell'?.3:.05
    chips({x:s.x+x/l*near,y:s.y,z:s.z+z/l*near,h:s.clean?s.best?.62:.44:.14},[0xd7b27c,0xb98a56,0x8a6340],{x:x/l*7,y:0,z:z/l*7})
    if(s.job==='fell'&&s.clean)chips({x:s.x,y:s.y+3,z:s.z,h:1.6},[0x5d6f3c,0x7b8a4a],{x:0,y:0,z:0})
    if(s.job==='limb'&&s.clean)chips({x:s.x,y:s.y+.3,z:s.z,h:.7},[0x4f5e3b,0x5f6d41],{x:0,y:0,z:0})
   }
   // The ground shakes: needles, bark and earth along the whole trunk.
   for(const s of camp.landed.splice(0)){
    const f=walker?.feet()??s;kick=.05*Math.max(.2,1-Math.hypot(f.x-s.x,f.z-s.z)/30)
    for(let i=0;i<7;i++){const u=1+i*Math.min(1.7,s.h*.12),x=s.x+s.dx*u,z=s.z+s.dz*u;chips({x,y:height(x,z)+.5,z,h:i>3?1.7:1.1},s.leaf?[0x6a773f,0x828a4d,0x6b5540]:[0x4f5e3b,0x5f6d41,0x6b5540],{x:s.dx*3,y:0,z:s.dz*3})}
   }
   this.kick=kick
   for(const [s,mesh] of trees)if(!camp.falls.some(f=>f.site===s)){mesh.removeFromParent();mesh.dispose();trees.delete(s)}
   for(const f of camp.falls){
    let mesh=trees.get(f.site)
    if(!mesh){const n=loose(f.site.id);if(!n)continue;mesh=n;mesh.count=1;mesh.castShadow=true;trees.set(f.site,mesh)}
    const s=f.site
    q.setFromAxisAngle(ahead.set(f.dz,0,-f.dx),lean(f.t)*1.5).multiply(r.setFromAxisAngle(k.set(0,1,0),s.yaw))
    mesh.setMatrixAt(0,m.compose(p.set(s.x,s.y+.25*lean(f.t),s.z),q,k.set(s.w,s.h,s.d)));mesh.instanceMatrix.needsUpdate=true
   }
  },
  dispose(){
   for(const h of [...held.values(),...trees.values()])h.removeFromParent()
   axe.geometry.dispose();mallet.geometry.dispose();mallet.removeFromParent();pot.geometry.dispose();pot.removeFromParent();roof.geometry.dispose();painted.dispose();axe.removeFromParent();roof.removeFromParent()
  }
 }
}
