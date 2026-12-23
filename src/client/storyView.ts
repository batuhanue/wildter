import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import {CLOTH,COLS,ROWS,POSTS} from '../simulation/shelter.ts'
import {height} from '../world.ts'
import {bare} from './craft.ts'
import {bedroll,mallet,pole} from './storyModels.ts'

// The shelter while it is being built and after, and the mark that shows where the mission goes on.
// Poles, plan, ropes and canvas are one draw call each; nothing is drawn while there is none of it.
export function createStoryView(scene:T.Scene,game:Game){
 const camp=game.camp,s=camp.shelter,paint=new T.MeshLambertMaterial({vertexColors:true}),bin:{dispose():void}[]=[paint]
 const keep=<X extends {dispose():void}>(x:X)=>{bin.push(x);return x}
 const many=(g:T.BufferGeometry,m:T.Material,n:number,shadow=true)=>{const o=new T.InstancedMesh(keep(g),keep(m),n);o.count=0;o.frustumCulled=false;o.castShadow=o.receiveShadow=shadow;scene.add(o);return o}
 const post=bare(pole()),poles=many(post,paint,4)
 const glass=new T.MeshBasicMaterial({transparent:true,opacity:.5,depthWrite:false,fog:false}),plan=many(post,glass,4,false)
 const rings=many(new T.RingGeometry(.15,.19,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),4,false)
 const rope=many(new T.CylinderGeometry(.007,.007,1,5,1,true),new T.MeshLambertMaterial({color:0xcdbb8d}),20)
 // The canvas: loose triangles, so every facet keeps its own shade.
 const index:number[]=[];for(let r=0;r+1<ROWS;r++)for(let c=0;c+1<COLS;c++){const a=r*COLS+c,b=a+1,d=a+COLS,e=d+1;(r+c)%2?index.push(a,d,b,b,d,e):index.push(a,d,e,a,e,b)}
 const cloth=keep(new T.BufferGeometry()),pos=new T.BufferAttribute(new Float32Array(index.length*3),3).setUsage(T.DynamicDrawUsage)
 const tint=new Float32Array(index.length*3),col=new T.Color()
 for(let f=0;f<index.length;f+=3){
  const at=[0,1,2].map(k=>index[f+k]),rim=at.some(i=>i%COLS===0||i%COLS===COLS-1||i<COLS||i>=COLS*(ROWS-1)),seam=at.every(i=>i%COLS===3||i%COLS===4)
  col.setHex(rim?0x8a7d57:seam?0x968a62:0x9f9269).multiplyScalar(.95+.1*((f*37%23)/23));for(let k=0;k<3;k++)col.toArray(tint,(f+k)*3)
 }
 cloth.setAttribute('position',pos);cloth.setAttribute('color',new T.BufferAttribute(tint,3));cloth.setAttribute('normal',new T.BufferAttribute(new Float32Array(index.length*3).fill(.577),3))
 const canvas=new T.Mesh(cloth,keep(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,emissive:0x2b2614,emissiveIntensity:.5})))
 canvas.castShadow=canvas.receiveShadow=true;canvas.frustumCulled=false;canvas.visible=false;scene.add(canvas)
 const bed=new T.Mesh(keep(bare(bedroll())),paint);bed.castShadow=bed.receiveShadow=true;bed.visible=false;scene.add(bed)
 const hammer=new T.Mesh(keep(bare(mallet())),paint);hammer.visible=false;hammer.frustumCulled=false;hammer.matrixAutoUpdate=false;scene.add(hammer)
 // The mark of the mission: a small lozenge, drawn over the world.
 const pic=document.createElement('canvas');pic.width=pic.height=64
 {const c=pic.getContext('2d')!;c.translate(32,32);c.rotate(Math.PI/4);c.shadowColor='#000b';c.shadowBlur=7;c.fillStyle='#f2a24a';c.fillRect(-13,-13,26,26);c.shadowBlur=0;c.fillStyle='#2a2115';c.fillRect(-5,-5,10,10)}
 const tex=keep(new T.CanvasTexture(pic));tex.colorSpace=T.SRGBColorSpace
 const mark=new T.Sprite(keep(new T.SpriteMaterial({map:tex,depthTest:false,depthWrite:false,transparent:true,toneMapped:false,fog:false})));mark.renderOrder=998;mark.visible=false;scene.add(mark)
 const m=new T.Matrix4(),n=new T.Matrix4(),p=new T.Vector3(),a=new T.Vector3(),q=new T.Quaternion(),k=new T.Vector3(),e=new T.Euler(),UP=new T.Vector3(0,1,0),cream=new T.Color(0xf4ecd2),red=new T.Color(0xc65a48)
 let ropes=0,shown=0
 const line=(x:{x:number,y:number,z:number},y:{x:number,y:number,z:number})=>{
  a.set(y.x-x.x,y.y-x.y,y.z-x.z);const l=a.length()||1e-3
  rope.setMatrixAt(ropes++,m.compose(p.set((x.x+y.x)/2,(x.y+y.y)/2,(x.z+y.z)/2),q.setFromUnitVectors(UP,a.divideScalar(l)),k.set(1,l,1)))
 }
 const stand=(i:number,at:{x:number,z:number,yaw:number},up=0)=>{
  const f=s.foot(i,at),t=s.top(i,at);a.set(t.x-f.x,t.y-f.y,t.z-f.z).normalize()
  return m.compose(p.set(f.x,f.y+up,f.z),q.setFromUnitVectors(UP,a),k.set(1,POSTS[i][2],1))
 }
 return {
  update(cam:T.PerspectiveCamera,time:number,shot:boolean){
   // Poles: those that stand, the one being driven in, and the plan of the others.
   let up=0,open=0;const w=s.work
   if(s.at)for(let i=0;i<4;i++){
    if(s.planted[i])poles.setMatrixAt(up++,stand(i,s.at))
    else if(w?.what==='plant'&&w.i===i){const b=w.t*4+.35,blow=Math.floor(b)+Math.min(1,(b%1)*7);poles.setMatrixAt(up++,stand(i,s.at,CLOTH.sunk*Math.max(0,1-blow/4.4)))}
   }
   const site=s.at??s.ghost,hue=s.at||s.ghost?.ok?cream:red
   if(site&&!shot)for(let i=0;i<4;i++)if(!s.at||!s.planted[i]){
    plan.setMatrixAt(open,stand(i,site));plan.setColorAt(open,hue)
    const f=s.foot(i,site);rings.setMatrixAt(open,m.compose(p.set(f.x,f.y+.045,f.z),q.identity(),k.setScalar(1+.08*Math.sin(time*4+i))));rings.setColorAt(open++,hue)
   }
   poles.count=up;plan.count=rings.count=open
   if(up)poles.instanceMatrix.needsUpdate=true
   if(open)for(const o of [plan,rings]){o.instanceMatrix.needsUpdate=true;o.instanceColor!.needsUpdate=true}
   // The canvas and what holds it.
   canvas.visible=s.out;ropes=0
   if(s.out&&s.at){
    const x0=s.at.x,z0=s.at.z,y0=height(x0,z0),v=s.pos,o=pos.array as Float32Array
    for(let i=0;i<index.length;i++){const j=index[i]*3;o[i*3]=v[j]-x0;o[i*3+1]=v[j+1]-y0;o[i*3+2]=v[j+2]-z0}
    pos.needsUpdate=true;canvas.position.set(x0,y0,z0)
    for(let i=0;i<4;i++){
     if(!s.tied[i])continue
     const t=s.top(i),f=s.foot(i),out=(i<2?.95:.6),dx=f.x-x0,dz=f.z-z0,l=Math.hypot(dx,dz),x=f.x+dx/l*out,z=f.z+dz/l*out
     line({...t,y:t.y-.03},{x,y:height(x,z)-.05,z});line(t,s.corner(i))
     // Three turns round the pole.
     for(let r=0;r<3;r++)rope.setMatrixAt(ropes++,m.compose(p.set(t.x,t.y-.05-r*.02,t.z),q.identity(),k.set(4.6,.016,4.6)))
    }
    if(s.held>=0&&game.walker&&!shot){p.set(.2,-.42,-.55).applyMatrix4(cam.matrixWorld);line(s.corner(s.held),{x:p.x,y:p.y,z:p.z})}
   }
   rope.count=ropes;if(ropes)rope.instanceMatrix.needsUpdate=true
   bed.visible=s.done
   if(s.done&&s.at){const c=Math.cos(s.at.yaw),d=Math.sin(s.at.yaw),x=s.at.x-.45*c+.1*d,z=s.at.z+.45*d+.1*c;bed.position.set(x,height(x,z),z);bed.rotation.y=s.at.yaw+Math.PI}
   const c=camp.campsite.work
   hammer.visible=(!!w&&w.what==='plant'||!!c)&&!!game.walker&&!shot
   if(hammer.visible){
    // Up slowly, down fast: the blow lands as the count goes over.
    const f=((w?w.t*4:c!.t*6)+.35)%1,up=f<.18?0:f<.8?Math.sin((f-.18)/.62*Math.PI/2):1-((f-.8)/.2)**2,show=Math.min(1,(w??c!).t*9)
    n.compose(p.set(.25,-.4+.12*up-.4*(1-show),-.72),q.setFromEuler(e.set(-.95+1.35*up,.12,-.1)),k.setScalar(.72)).premultiply(cam.matrixWorld);hammer.matrix.copy(n);hammer.matrixWorldNeedsUpdate=true
   }
   // The mark steps back when the player is there.
   const g=game.guide,d=g?Math.hypot(g.x-cam.position.x,g.y-cam.position.y,g.z-cam.position.z):0
   shown+=((g&&d>2.4&&!shot?1:0)-shown)*.12;mark.visible=!!g&&shown>.02
   if(g&&mark.visible){mark.position.set(g.x,g.y+.35+Math.sin(time*2)*.04,g.z);mark.scale.setScalar(Math.max(.14,d*.03));mark.material.opacity=shown*.92}
  },
  dispose(){for(const o of [poles,plan,rings,rope,canvas,bed,hammer,mark])o.removeFromParent();for(const b of bin)b.dispose()}
 }
}
