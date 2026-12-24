import * as T from 'three'
import type {Site} from '../valley.ts'

// Smoke from the chimneys of lived-in houses. One Points draw call for the whole valley, moved
// entirely in the vertex shader: nothing is uploaded after start. Thicker in the cold hours.

// Chimney mouth in each model's own frame: share of width, share of depth from the centre.
const MOUTH:Record<string,[number,number]>={
 red_cabin:[-.17,-.12],green_cabin:[-.04,-.18],wooden_cabin:[-.04,-.18],stone_house:[-.04,-.18],market:[.4,.03],two_story_house:[.18,-.17],balcony_townhouse:[-.12,-.24],
 chalet:[0.201,-0.133],chalet_inn:[0.192,-0.140],villa:[0.236,-0.117],gallery_house:[0.204,-0.129],red_farm:[0.207,-0.136],fisher_house:[0.194,-0.190],blue_house:[0.191,-0.133],town_house:[0.199,-0.134],modern_house:[0.174,-0.116],garage_house:[-0.022,-0.151],porch_house:[0.197,-0.206],
 manor:[.151,-.08]
}
const PUFFS=16

export function chimneySmoke(scene:T.Scene,sites:Site[]){
 const at:number[]=[],puff:number[]=[]
 let n=0
 for(const s of sites){
  const mouth=MOUTH[s.id]
  // A house with nobody home here and there.
  if(!mouth||++n%4===0)continue
  const c=Math.cos(s.yaw),k=Math.sin(s.yaw),u=mouth[0]*s.w,v=mouth[1]*s.d
  for(let i=0;i<PUFFS;i++){at.push(s.x+u*c+v*k,s.y+s.h-.1,s.z-u*k+v*c);puff.push(i/PUFFS,(n*.37+i*.618)%1)}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(at,3))
 geo.setAttribute('puff',new T.Float32BufferAttribute(puff,2))
 const uniforms={uTime:{value:0},uPx:{value:600},uTint:{value:new T.Color()},uAmount:{value:.3}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
attribute vec2 puff;
uniform float uTime,uPx;
varying float vFade;
void main(){
 float age=fract(puff.x+uTime*.085);
 vec3 p=position;
 // Rises fast, then leans over with the wind and spreads.
 p.y+=age*(5.2-1.7*age);
 p.x+=age*age*3.6+sin(uTime*.7+puff.y*40.+age*5.)*.28*age;
 p.z+=age*age*1.5+cos(uTime*.6+puff.y*30.+age*4.)*.28*age;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 float away=-mv.z;
 vFade=smoothstep(0.,.08,age)*(1.-age)*(1.-smoothstep(170.,260.,away));
 gl_Position=projectionMatrix*mv;
 gl_PointSize=vFade<.004?0.:min(180.,(.6+age*2.3)*(.8+puff.y*.5)*uPx/max(.5,away));
}`,fragmentShader:`
uniform vec3 uTint;
uniform float uAmount;
varying float vFade;
void main(){
 vec2 d=gl_PointCoord-.5;
 float a=max(0.,1.-dot(d,d)*4.);
 gl_FragColor=vec4(uTint,a*a*vFade*uAmount);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`})
 const points=new T.Points(geo,mat)
 points.frustumCulled=false;points.renderOrder=3
 scene.add(points)
 return {count:at.length/3/PUFFS,update(now:number,daylight:number,px:number,cam:T.PerspectiveCamera){
  uniforms.uTime.value=now
  uniforms.uPx.value=px/(2*Math.tan(cam.fov*Math.PI/360))
  uniforms.uAmount.value=.8-.25*daylight
  uniforms.uTint.value.setRGB(.62,.64,.67).multiplyScalar(.05+.95*daylight)
 }}
}
