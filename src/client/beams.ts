// Sunbeams between the trees: soft slanted cards along the light, only where trees stand close and
// only towards the sun. One instanced draw; a beam that would not show costs its four corners.
import * as T from 'three'
import type {Site} from '../valley.ts'
import {AIR_GLSL,AIR_TURN} from './air.ts'

export const BEAM_GLSL=`
// p: corner (x -1..1, y 0..1), root: foot on the ground, k: strength. Gives the place and how bright it is.
void beam(vec2 p,vec3 root,float s,vec3 eye,vec3 sun,float t,float k,out vec3 at,out float a){
 // A low sun would lay the beams flat behind the undergrowth: they are drawn a little steeper.
 sun=normalize(vec3(sun.x,max(sun.y,.46),sun.z));
 float len=(10.+7.*s)/sun.y;vec3 mid=root+sun*len*.35,f=mid-eye;float away=length(f);
 vec3 side=normalize(cross(sun,f)+vec3(1e-4,0.,0.));
 at=root+sun*(p.y*len-.4)+side*p.x*(.5+1.1*fract(s*7.3))*(.75+.5*p.y);
 float mu=max(0.,dot(f.xz,sun.xz)/max(length(f.xz)*length(sun.xz),.01));
 // The gap in the crowns opens and closes as the boughs move.
 a=k*(.1+.9*mu*mu*mu)*(.55+.45*sin(t*(.35+.3*fract(s*3.7))+s*40.))*smoothstep(5.,17.,away)*(1.-smoothstep(42.,60.,away));
}
float beamShape(vec2 p){float x=1.-p.x*p.x;return x*x*smoothstep(0.,.22,p.y)*(1.-smoothstep(.4,1.,p.y));}`
/** Brightness through the day: a low sun and thick air make them, noon leaves a hint. */
export const beamPower=(sunY:number,daylight:number,mist:number)=>daylight*Math.max(0,Math.min(1,(sunY-.02)/.12))*(.09+.4*Math.min(1,mist*70))*(1-.5*Math.max(0,sunY-.6))
/** Every tree of a close stand may have one beside it, always the same. */
export function beamSpots(trees:{x:number,y:number,z:number}[]){
 const cells=new Map<string,typeof trees>(),out:number[]=[]
 for(const t of trees){const k=Math.floor(t.x/32)+','+Math.floor(t.z/32),l=cells.get(k);if(l)l.push(t);else cells.set(k,[t])}
 for(const l of cells.values())if(l.length>=6)for(const t of l){
  const h=Math.abs(Math.sin(Math.round(t.x*10)*.129898+Math.round(t.z*10)*.78233)*4375.85453)%1;if(h>.6)continue
  const a=h*40;out.push(t.x+Math.cos(a)*3.2,t.y,t.z+Math.sin(a)*3.2,h/.6)
 }
 return out
}
const MAX=160
export function beams(scene:T.Scene,sites:Site[],ids:Set<string>){
 const spots=beamSpots(sites.filter(s=>ids.has(s.id)&&s.h>5)),geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3])
 const at=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);at.setUsage(T.DynamicDrawUsage);geo.setAttribute('aAt',at);geo.instanceCount=0
 const u={uTime:{value:0},uPower:{value:0},uShade:{value:0},uSun:{value:new T.Vector3(0,1,0)},uTint:{value:new T.Color()}}
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:`attribute vec4 aAt;uniform vec3 uSun;uniform float uTime,uPower,uShade;varying vec3 vP;${AIR_GLSL}${BEAM_GLSL}
void main(){vec3 at;float a;beam(position.xy,aAt.xyz,aAt.w,cameraPosition,uSun,uTime,uPower,at,a);a*=cloudShade(aAt.xz,uTime,min(1.,uShade*2.5));vP=vec3(position.xy,a);gl_Position=a<.006?vec4(3.,3.,.5,1.):projectionMatrix*viewMatrix*vec4(at,1.);}`,
 fragmentShader:`uniform vec3 uTint;varying vec3 vP;${BEAM_GLSL}void main(){gl_FragColor=vec4(uTint,vP.z*beamShape(vP.xy));}`})
 const mesh=new T.Mesh(geo,mat);mesh.name='beams';mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh)
 const last=new T.Vector3(1e9,0,0)
 return {
  /** Screen colour of the light. */
  tint:u.uTint.value,
  update(eye:T.Vector3,now:number,sun:T.Vector3,power:number,shade:number){
   u.uTime.value=now%AIR_TURN;u.uPower.value=power;u.uSun.value.copy(sun);u.uShade.value=shade;mesh.visible=power>.01&&geo.instanceCount>0
   if(last.distanceToSquared(eye)<36)return
   last.copy(eye);let n=0
   for(let i=0;i<spots.length&&n<MAX;i+=4)if(Math.abs(spots[i]-eye.x)<66&&Math.abs(spots[i+2]-eye.z)<66)at.setXYZW(n++,spots[i],spots[i+1],spots[i+2],spots[i+3])
   geo.instanceCount=n;at.needsUpdate=true
  },
  dispose(){mesh.removeFromParent();geo.dispose();mat.dispose()}
 }
}
