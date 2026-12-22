import * as T from 'three'
import {KINDS,BEAST,type Herds} from '../simulation/herds.ts'
import {beasts,crow,JOINT} from './animalModels.ts'
import {cableAt,SWAY} from './infrastructure.ts'
import {gust} from './fade.ts'
import type {Pole} from '../valleyProps.ts'

// One draw call per kind of animal, one for all crows. Legs, necks and wings turn in the vertex shader.
const POSE=`
attribute vec4 aPose;uniform vec3 uHip;uniform vec3 uNeck;
void turnAt(inout vec3 p,inout vec3 n,vec2 o,float a){float c=cos(a),s=sin(a);vec2 q=p.yz-o;p.yz=o+vec2(c*q.x-s*q.y,s*q.x+c*q.y);n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z);}
void pose(inout vec3 p,inout vec3 n){
 if(uv.x>2.9)turnAt(p,n,vec2(uHip.x,p.z>0.?uHip.y:uHip.z),sin((aPose.x+(uv.x>3.2?.5:0.)+(p.z<0.?.12:0.))*6.2832)*aPose.y);
 else if(uv.x>1.5)turnAt(p,n,uNeck.xy,aPose.z*uNeck.z+aPose.w);
}`
export function herdView(scene:T.Scene,herds:Herds,height:(x:number,z:number)=>number){
 const mat4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),at=new T.Vector3(),size=new T.Vector3(),tint=new T.Color()
 const sets=KINDS.map(kind=>{
  const list=herds.beasts.filter(b=>b.home.kind===kind),g=beasts[kind](),pose=new T.InstancedBufferAttribute(new Float32Array(Math.max(1,list.length)*4),4).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute
  g.setAttribute('aPose',pose)
  const j=JOINT[kind],uniforms={uHip:{value:new T.Vector3(j[0],j[1],j[2])},uNeck:{value:new T.Vector3(j[3],j[4],j[5])}}
  const hook=(m:T.Material)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms)
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>'+POSE)
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 posed=position;pose(posed,objectNormal);')
    .replace('#include <begin_vertex>',m instanceof T.MeshDepthMaterial?'vec3 posed=position,bent=vec3(0.,1.,0.);pose(posed,bent);vec3 transformed=posed;':'vec3 transformed=posed;')
   };m.customProgramCacheKey=()=>'beast';return m}
  const mesh=new T.InstancedMesh(g,hook(new T.MeshLambertMaterial({vertexColors:true})),Math.max(1,list.length))
  mesh.name='herd-'+kind;mesh.customDepthMaterial=hook(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}));mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.count=0;mesh.visible=false
  mesh.setColorAt(0,tint.setHex(0xffffff));mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh);return {kind,list,mesh,pose}
 })
 return {update(seconds:number){
  for(const {kind,list,mesh,pose} of sets){
   let n=0
   for(const b of list){
    if(!b.near)continue
    const y=height(b.x,b.z),l=BEAST[kind].long,s=b.home.size,fx=Math.sin(b.yaw)*l*.6,fz=Math.cos(b.yaw)*l*.6
    e.set(-Math.atan2(height(b.x+fx,b.z+fz)-height(b.x-fx,b.z-fz),l*1.2),b.yaw,0,'YXZ')
    const run=b.speed>BEAST[kind].walk*1.6
    at.set(b.x,y+(run?Math.abs(Math.sin(b.phase*6.283))*.09*s:0)-.02,b.z)
    mesh.setMatrixAt(n,mat4.compose(at,q.setFromEuler(e),size.setScalar(s)));mesh.setColorAt(n,tint.setHex(b.home.tint))
    pose.setXYZW(n,b.phase,Math.min(run?.75:.42,b.speed*.55),b.graze,Math.sin(seconds*(.5+b.home.seed*.3)+b.home.seed*40)*.07+b.graze*Math.sin(seconds*2.3+b.home.seed*30)*.045);n++
   }
   mesh.count=n;mesh.visible=n>0
   if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true;pose.needsUpdate=true}
  }
 },dispose(){for(const {mesh} of sets){mesh.removeFromParent();mesh.geometry.dispose();(mesh.material as T.Material).dispose();mesh.customDepthMaterial!.dispose()}}}
}

/** Where crows sit: small parties on the cables round the towns, and a few always wheeling above. */
export type Party={x:number,y:number,z:number,birds:{x:number,y:number,z:number,yaw:number,weight:number,phase:number}[]}
export function parties(lines:Pole[][],towns:{x:number,z:number}[]):Party[]{
 const out:Party[]=[]
 lines.forEach((line,l)=>{for(let i=2;i<line.length-1;i+=4){
  const a=line[i],b=line[i+1];if(!towns.some(t=>Math.hypot(t.x-a.x,t.z-a.z)<190))continue
  const n=3+(i*7+l*3)%4,k=(i+l)%3,from=.2+((i*13+l*5)%10)/25,birds=Array.from({length:n},(_,j)=>{
   const c=cableAt(a,b,k,from+j*(.018+.012*((j*5+i)%3))),yaw=Math.atan2(b.x-a.x,b.z-a.z)+Math.PI/2*((i+j*3)%4===0?-1:1);return {...c,yaw}})
  out.push({x:birds[1].x,y:birds[1].y,z:birds[1].z,birds})
 }})
 return out
}
export const CROW=`
// aBird: when it took off (below 0: still sitting), its number, sway of the wire, the wire's phase.
vec3 crowAt(vec3 p,vec3 origin,float yaw,vec4 bird,float now){
 float id=bird.y,c,s;vec3 path=vec3(0.),q=p;float flap=0.,head=yaw,fold=1.;
 if(bird.z<0.){ // wheeling over the town
  float r=14.+id*22.,w=(id>.5?1.:-1.)*(.22+.1*id),a=now*w+id*40.;head=-a+(w>0.?0.:3.1416);path=vec3(cos(a)*r,sin(now*.3+id*9.)*3.,sin(a)*r);
  float beat=smoothstep(.1,.5,sin(now*.7+id*20.));flap=sin(now*11.+id*50.)*.7*beat+.12;fold=0.;
 }else if(bird.x>=0.){
  float t=now-bird.x-id*.7;if(t>0.){fold=0.;float turn=(id-.5)*1.6+yaw;head=turn+sin(t*.5+id*9.)*.5;path=vec3(sin(turn),0.,cos(turn))*(t*3.+min(t,3.)*min(t,3.)*.9)+vec3(0.,t*2.1+sin(t*2.)*.3,0.);flap=sin(t*15.+id*30.)*.9;q*=1.-smoothstep(11.,14.,t);}
 }
 if(fold>.5){q.y+=.05;head+=sin(floor(now*.4+id*17.)*5.)*.35;if(uv.x>3.5){q.x=sign(q.x)*(.055+uv.y*.05);q.y=.13-uv.y*.12;q.z-=uv.y*.28;}}
 else if(uv.x>3.5)q.y+=uv.y*flap;
 c=cos(head);s=sin(head);q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z);
 vec3 sat=bird.z>0.&&fold>.5?wireSway(bird.w,now)*bird.z:vec3(0.);
 return origin+path+q+sat;
}`
export function crows(scene:T.Scene,groups:Party[],towns:{x:number,z:number,y:number}[]){
 const total=groups.reduce((n,g)=>n+g.birds.length,0)+towns.length*5,g=crow(),pos=new Float32Array(total*4),bird=new Float32Array(total*4)
 let i=0
 for(const p of groups)for(const b of p.birds){pos.set([b.x,b.y,b.z,b.yaw],i*4);bird.set([-1,(i*.618)%1,b.weight,b.phase],i*4);i++}
 for(const t of towns)for(let k=0;k<5;k++){pos.set([t.x+k*3,t.y+30+k*4,t.z,0],i*4);bird.set([0,(i*.618)%1,-1,0],i*4);i++}
 const geo=new T.InstancedBufferGeometry();geo.index=g.index;for(const k in g.attributes)geo.setAttribute(k,g.attributes[k]);geo.instanceCount=total
 geo.setAttribute('aAt',new T.InstancedBufferAttribute(pos,4));const live=new T.InstancedBufferAttribute(bird,4);geo.setAttribute('aBird',live)
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.onBeforeCompile=s=>{s.uniforms.uGust=gust;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aAt,aBird;uniform float uGust;'+SWAY+CROW).replace('#include <begin_vertex>','vec3 transformed=crowAt(position*1.05,aAt.xyz,aAt.w,aBird,uGust);if(distance(transformed,cameraPosition)>170.)transformed=vec3(0.,-9999.,0.);')}
 const mesh=new T.Mesh(geo,mat);mesh.name='crows';mesh.frustumCulled=false;scene.add(mesh)
 const start:number[]=[];{let k=0;for(const p of groups){start.push(k);k+=p.birds.length}}
 const gone=groups.map(()=>-1)
 return {
  count:total,
  /** Returns the party that has just taken off, for its sound. */
  update(cam:T.Camera,truck:T.Vector3,speed:number,seconds:number):Party|null{
   let left:Party|null=null
   groups.forEach((p,k)=>{
    const d=Math.hypot(p.x-cam.position.x,p.z-cam.position.z),t=Math.hypot(p.x-truck.x,p.z-truck.z)
    if(gone[k]<0?t<16&&speed>2.5||d<7:d>150&&seconds-gone[k]>30){
     const now=gone[k]<0?gust.value:-1;gone[k]=now<0?-1:seconds;if(now>=0)left=p
     for(let j=0;j<p.birds.length;j++)live.setX(start[k]+j,now);live.needsUpdate=true
    }
   })
   return left
  },
  dispose(){mesh.removeFromParent();geo.dispose();mat.dispose()}
 }
}
