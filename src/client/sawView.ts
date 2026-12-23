import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import {cutAt} from '../simulation/chop.ts'
import {SAW,Saw} from '../simulation/saw.ts'
import {bare} from './craft.ts'
import {BAR,LINKS,chainLink,chainPath,motorSaw} from './sawModel.ts'

// The motor saw at work: it stands in the wood itself, so the bar really goes through the cut. Across a standing trunk
// from the side, down through a log, along the root of a bough. Two draw calls while it is in use, none otherwise.
type Trunk={x:number,z:number,y:number,r:number}
export function createSawView(scene:T.Scene,game:Game,chips:(s:{x:number,y:number,z:number,h:number},colors:number[],v:{x:number,y:number,z:number},dust:boolean)=>void){
 const paint=new T.MeshLambertMaterial({vertexColors:true}),body=new T.Mesh(bare(motorSaw()),paint),chain=new T.InstancedMesh(bare(chainLink()),paint,LINKS)
 for(const o of [body,chain]){o.frustumCulled=false;o.matrixAutoUpdate=false;o.visible=false;o.castShadow=o.receiveShadow=true;scene.add(o)}
 const m=new T.Matrix4(),l=new T.Matrix4(),at=new T.Vector3(),ox=new T.Vector3(),oy=new T.Vector3(),oz=new T.Vector3(),to=new T.Vector3(),up=new T.Vector3(0,1,0),wood=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),one=new T.Vector3(1,1,1),was=new T.Vector3(),wasQ=new T.Quaternion()
 let run=0,dust=0,sawing:Saw|null=null,shake=0
 return {
  update(dt:number,trunk:Trunk|null,shot:boolean){
   const w=game.camp.work instanceof Saw?game.camp.work:null,f=game.walker?.feet()
   body.visible=chain.visible=!!w&&!!f&&!shot
   if(!w||!f){sawing=null;return}
   const s=w.site,c=cutAt(s,f),deep=w.job==='fell'?(w.done+w.deep)/w.need:w.deep
   to.set((trunk?.x??c.x)-f.x,0,(trunk?.z??c.z)-f.z).normalize()
   // The bar along ox, the top handle along oy.
   if(w.job==='fell'&&trunk){
    // Lying on its side, across the trunk from the right, and through it away from the woodsman.
    ox.set(to.z,0,-to.x).multiplyScalar(.93).addScaledVector(to,.37).normalize();oz.set(0,1,0);oy.crossVectors(oz,ox)
    at.set(trunk.x,trunk.y,trunk.z).addScaledVector(ox,-trunk.r-.15).addScaledVector(to,-trunk.r*1.02-.03+deep*trunk.r*1.75-.06*(1-w.bite))
    // The body is held on the player's side of the bar.
    if(oy.dot(to)>0){oy.negate();oz.negate()}
   }else{
    // Upright, square to the grain, down through it.
    wood.set(c.dx,w.job==='limb'?c.dy:0,c.dz).normalize();ox.copy(to).addScaledVector(wood,-to.dot(wood));ox.y=0;if(ox.lengthSq()<.02)ox.copy(to);ox.normalize()
    const r=w.job==='limb'?.09:Math.max(.12,Math.min(s.h,s.d)/2),top=w.job==='limb'?c.y+.1:s.y+s.h+.055
    ox.y=-.16-.1*deep;ox.normalize();oz.crossVectors(ox,up).normalize();oy.crossVectors(oz,ox)
    at.set(c.x,top+.03*(1-w.bite)-deep*(w.job==='limb'?.17:s.h*.94),c.z).addScaledVector(ox,-r-.13)
   }
   // The bar sits at the side of the body: it is the bar that lies in the cut.
   at.addScaledVector(oz,-BAR.z);m.makeBasis(ox,oy,oz);q.setFromRotationMatrix(m)
   // Moving on to the next cut it swings over instead of jumping.
   if(sawing!==w){sawing=w;was.copy(at);wasQ.copy(q)}
   const k=1-Math.exp(-dt*11);was.lerp(at,k);wasQ.slerp(q,k)
   // Up from below while the cord is pulled, with a jerk at each pull; then it trembles with the engine.
   const t=Math.min(1,w.time/SAW.start),lift=Math.min(1,w.time/.3),pull=t<1?Math.exp(-(((w.time-.14)/.06)**2))+Math.exp(-(((w.time-.64)/.06)**2)):0,back=(1-t)*(1-t*t*(3-2*t)*.35)
   shake+=dt*(60+130*w.rev);const j=w.running?.0011+.0016*w.rev+(w.stuck>0?.0035:0):0
   at.copy(was).addScaledVector(to,-.16*back).addScaledVector(up,-.45*(1-lift)*(1-lift)+.02*pull+.05*back);at.x+=Math.sin(shake)*j;at.y+=Math.sin(shake*1.31+1)*j;at.z+=Math.sin(shake*.83+2)*j
   e.set(Math.sin(shake*.9)*j*3-.12*pull,0,Math.sin(shake*1.17)*j*3+.05*pull);q.copy(wasQ).multiply(new T.Quaternion().setFromEuler(e))
   body.matrix.compose(at,q,one);body.matrixWorldNeedsUpdate=true;chain.matrix.copy(body.matrix);chain.matrixWorldNeedsUpdate=true
   run=(run+dt*(w.running&&w.stuck<=0?Math.max(0,w.rev-.24)*7.3:0))%1
   for(let i=0;i<LINKS;i++){const [x,y,a]=chainPath(i/LINKS+run);l.makeRotationZ(a).setPosition(x,y,BAR.z);chain.setMatrixAt(i,l)}
   chain.instanceMatrix.needsUpdate=true
   // Sawdust comes off in a stream where the chain leaves the wood, back towards the body.
   if(w.cutting&&(dust-=dt*(1+5*w.bite*w.rev))<=0){dust=.1;at.set(.05,-.05,BAR.z).applyMatrix4(body.matrix);chips({x:at.x,y:at.y,z:at.z,h:.1+.16*w.rev},[0xe0c48e,0xd2ad72,0xc79c62],{x:-ox.x*3.4-to.x*.8,y:0,z:-ox.z*3.4-to.z*.8},true)}
  },
  dispose(){for(const o of [body,chain]){o.removeFromParent();o.geometry.dispose()}chain.dispose();paint.dispose()}
 }
}
