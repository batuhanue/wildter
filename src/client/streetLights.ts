import * as T from 'three'
import {lots,distances} from '../valley.ts'
import {height} from '../world.ts'
import type {Site} from '../valley.ts'
import {turned,pipe,block} from './craft.ts'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Street lamps in front of the village houses: an iron post with a hooded head on the road
// side of each lot. The heads glow after dusk; a soft pool of light marks the ground under
// each lamp, and the few lamps nearest the camera get real lights so the truck and the
// player are lit as they pass. All lights stay in the scene (intensity 0 by day): adding or
// removing lights recompiles every shader.
const REAL=2

export function streetLights(scene:T.Scene,sites:Site[]=[]){
 const spots:{x:number,y:number,z:number,yaw:number}[]=[]
 for(const {x:lx,z:lz} of lots){
  const near=distances(lx,lz).road
  if(!near||near.road.kind==='rock'||near.road.kind==='mud')continue
  // Right of the road direction: (tz,-tx). u is the lot's signed offset along it.
  const rx=near.tz,rz=-near.tx,side=Math.sign(near.u)||1
  const cx=lx-near.u*rx,cz=lz-near.u*rz
  const off=near.road.width/2+1.1
  const x=cx+rx*side*off,z=cz+rz*side*off
  if(distances(x,z).edge<.5)continue
  if(spots.some(s=>(s.x-x)**2+(s.z-z)**2<22*22))continue
  // The arm reaches over the road.
  spots.push({x,y:height(x,z),z,yaw:Math.atan2(-rx*side,-rz*side)})
 }
 const n=spots.length
 const iron=new T.MeshStandardMaterial({color:0x2a2d2b,roughness:.55,metalness:.6})
 const glass=new T.MeshStandardMaterial({color:0x332e26,emissive:0xffc278,emissiveIntensity:0,roughness:.3})
 // Cast foot, tapering post with collars, a bent bracket with its stay, an enamelled hood: one mesh.
 const post=new T.InstancedMesh(mergeGeometries([
  turned([[.19,0],[.19,.1],[.13,.16],[.11,.62],[.14,.66],[.14,.72],[.075,.78],[.065,2.6],[.09,2.63],[.09,2.7],[.058,2.74],[.045,5.1],[.07,5.14],[.07,5.2],[0,5.32]],9,0xffffff),
  pipe([[0,4.72,0],[0,5.02,.16],[0,5.2,.5],[0,5.24,.9],[0,5.16,1.25]],.028,0xffffff,6),pipe([[0,4.35,.04],[0,4.62,.2],[0,5.1,.36]],.014,0xffffff,4),pipe([[0,5.02,.16],[0,4.88,.3],[0,4.98,.42],[0,5.1,.36]],.012,0xffffff,4),
  turned([[.33,4.9],[.34,4.93],[.2,5.02],[.09,5.08],[.07,5.18],[0,5.22]],11,0xffffff).translate(0,0,1.25),turned([[0,5.03],[.2,5.01],[.32,4.9]].reverse() as [number,number][],11,0xffffff).translate(0,0,1.25),block(.16,.24,.1,0,1.25,.1,0xffffff)
 ])!,iron,n)
 const bulb=new T.InstancedMesh(new T.SphereGeometry(.13,10,6).translate(0,4.88,1.25),glass,n)
 // Ground pool: a radial gradient on a flat disc, added on top of the ground.
 const c=document.createElement('canvas');c.width=c.height=64
 {const g=c.getContext('2d')!,r=g.createRadialGradient(32,32,0,32,32,32)
  r.addColorStop(0,'#ffffffff');r.addColorStop(.45,'#ffffff55');r.addColorStop(1,'#ffffff00')
  g.fillStyle=r;g.fillRect(0,0,64,64)}
 const poolMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0xffb866,transparent:true,opacity:0,
  blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4})
 const pool=new T.InstancedMesh(new T.CircleGeometry(5.5,24).rotateX(-Math.PI/2).translate(0,.06,1.25),poolMat,n)
 const m=new T.Matrix4(),q=new T.Quaternion(),one=new T.Vector3(1,1,1),Y=new T.Vector3(0,1,0)
 spots.forEach((s,i)=>{
  m.compose(new T.Vector3(s.x,s.y,s.z),q.setFromAxisAngle(Y,s.yaw),one)
  for(const mesh of [post,bulb,pool])mesh.setMatrixAt(i,m)
 })
 post.castShadow=true
 pool.renderOrder=2
 for(const mesh of [post,bulb,pool]){mesh.computeBoundingSphere();scene.add(mesh)}
 // Bulb world positions for the real lights.
 const heads=spots.map(s=>new T.Vector3(s.x+Math.sin(s.yaw)*1.25,s.y+4.75,s.z+Math.cos(s.yaw)*1.25))
 // The lantern in the door of a camp's open tent lights up with the street.
 const tents=sites.filter(s=>s.id==='tent_gear').map(s=>new T.Vector3(s.x+Math.sin(s.yaw)*1.22,s.y+1.665,s.z+Math.cos(s.yaw)*1.22))
 if(tents.length){
  const flame=new T.InstancedMesh(new T.CylinderGeometry(.07,.07,.165,8),glass,tents.length)
  tents.forEach((h,i)=>flame.setMatrixAt(i,m.makeTranslation(h)));flame.computeBoundingSphere();scene.add(flame)
  heads.push(...tents.map(h=>h.clone().setY(h.y-.1)))
 }
 // Local bloom from the light sources alone. One depth-tested batch after dusk.
 const veil=new T.ShaderMaterial({
  uniforms:{power:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   varying vec2 p; varying float weight;
   void main(){
    vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    p=uv*2.-1.;
    weight=smoothstep(1.,3.,-center.z)*(1.-smoothstep(48.,105.,-center.z));
    center.xy+=p*weight*1.06;
    center.z+=.15;
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   uniform float power;varying vec2 p;varying float weight;
   void main(){
    float d=dot(p,p),v=max(0.,1.-d);
    gl_FragColor=vec4(1.,.69,.32,weight*power*v*v/(1.+14.*d));
   }`
 })
 const halo=new T.InstancedMesh(new T.PlaneGeometry(2,2),veil,heads.length)
 heads.forEach((h,i)=>halo.setMatrixAt(i,m.makeTranslation(h)))
 halo.visible=false;halo.renderOrder=3;scene.add(halo)
 const lights=Array.from({length:REAL},()=>{const l=new T.PointLight(0xffc68a,0,26,1.6);scene.add(l);return l})
 const order=heads.map((_,i)=>i)
 let clock=0
 return {
  count:n,
  /** Lent to the camp while a fire or a lantern burns near the player (campView sets busy). */
  spare:lights[REAL-1],
  update(cam:T.Camera,night:number,dt:number){
   const on=Math.max(0,Math.min(1,(night-.25)/.35))
   glass.emissiveIntensity=on*3.2
   poolMat.opacity=on*.32
   halo.visible=on>.001;veil.uniforms.power.value=.34*on
   // Re-pick the nearest lamps a few times a second.
   if((clock-=dt)<=0&&on>0){
    clock=.3
    const p=cam.position
    order.sort((a,b)=>heads[a].distanceToSquared(p)-heads[b].distanceToSquared(p))
    lights.forEach((l,k)=>{const h=heads[order[k]];if(h&&!l.userData.busy)l.position.copy(h)})
   }
   for(const l of lights)if(!l.userData.busy){if(l.distance!==26){l.distance=26;l.decay=1.6;l.color.setHex(0xffc68a);clock=0}l.intensity=on*30}
  },
 }
}
