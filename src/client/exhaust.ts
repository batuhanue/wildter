import * as THREE from 'three'
import type {Game} from '../simulation/game.ts'

// Tailpipe smoke for the 454 V8, driven by the engine state:
// - catch: a dark, see-through cloud of rich start-up mixture, then a few seconds of grey;
// - cold engine: white condensate vapour that thins out as it warms up;
// - idle: a faint haze; load and rpm thicken and darken it; a throttle stab coughs a dark puff;
// - misfire: the unburnt charge leaves as a dark puff when the cylinders fire again.
// Particles live in world space, so the plume trails behind a moving truck, rises while
// hot and drifts with the wind. One Points draw call, no per-frame allocation.
const MAX=420
// Tailpipe tip in the truck frame: under the rear bumper, passenger side, pointing back.
export const PIPE={x:-.58,y:-.2,z:-2.02,dir:[-.12,-.08,-1] as const}
const WIND=new THREE.Vector3(.55,0,.25)

const vertex=`
attribute float aSize;
attribute float aAlpha;
attribute float aShade;
attribute float aSeed;
attribute float aAge;
uniform float uScale;
varying float vAlpha;
varying float vShade;
varying float vSeed;
varying float vAge;
void main(){
 vAge=aAge;
 vec4 mv=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=min(512.,aSize*uScale/max(.1,-mv.z));
 vAlpha=aAlpha;vShade=aShade;vSeed=aSeed;
}`
const fragment=`
uniform vec3 uLight;
uniform vec3 uDark;
varying float vAlpha;
varying float vShade;
varying float vSeed;
varying float vAge;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.1+3.7)*.3+noise(p*4.3+9.1)*.2;}
void main(){
 vec2 p=gl_PointCoord-.5;
 p.y=-p.y;
 float a=vSeed*6.283+vAge*.8;
 vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p*4.+vSeed*23.;
 float n=fbm(q);
 // Lumpy outline: the billow's radius wobbles with the noise.
 float d=length(p)*2.+(n-.5)*.75;
 if(d>1.)discard;
 // As it ages the puff tears into wisps: the noise threshold rises.
 float erode=smoothstep(vAge*.75-.1,vAge*.75+.25,n);
 float cover=smoothstep(1.,.6,d)*erode;
 float alpha=vAlpha*cover;
 if(alpha<.004)discard;
 // Fake volume: a sphere normal bent by the noise, lit from above.
 vec3 N=normalize(vec3(p*2.+(vec2(fbm(q+1.3),fbm(q+7.1))-.5)*1.1,sqrt(max(.05,1.-dot(p,p)*4.))));
 float lit=.48+.62*clamp(dot(N,normalize(vec3(.25,.85,.45))),0.,1.);
 vec3 col=mix(uDark,uLight,vShade)*lit*(.85+.3*n);
 gl_FragColor=vec4(col,alpha);
}`

export function createExhaust(scene:THREE.Scene,car:THREE.Object3D){
 const pos=new Float32Array(MAX*3),size=new Float32Array(MAX),alpha=new Float32Array(MAX),shade=new Float32Array(MAX),seed=new Float32Array(MAX)
 const ageAttr=new Float32Array(MAX)
 const vel=new Float32Array(MAX*3),age=new Float32Array(MAX),life=new Float32Array(MAX),grow=new Float32Array(MAX),peak=new Float32Array(MAX),start=new Float32Array(MAX)
 const geo=new THREE.BufferGeometry()
 const attr=(name:string,a:Float32Array,n:number)=>{const b=new THREE.BufferAttribute(a,n);b.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(name,b);return b}
 const aPos=attr('position',pos,3),aSize=attr('aSize',size,1),aAlpha=attr('aAlpha',alpha,1),aShade=attr('aShade',shade,1)
 attr('aSeed',seed,1)
 const aAge=attr('aAge',ageAttr,1)
 const mat=new THREE.ShaderMaterial({
  vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,
  uniforms:{uScale:{value:600},uLight:{value:new THREE.Color(.86,.86,.84)},uDark:{value:new THREE.Color(.16,.155,.15)}}
 })
 const points=new THREE.Points(geo,mat)
 points.frustumCulled=false
 points.renderOrder=4
 scene.add(points)
 // Tailpipe tip: a short steel pipe, so the smoke has a visible source.
 const pipeMat=new THREE.MeshStandardMaterial({color:0x3a3633,metalness:.7,roughness:.45})
 const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,.34,12,1,true),pipeMat)
 pipe.rotation.x=Math.PI/2
 pipe.position.set(PIPE.x,PIPE.y,PIPE.z+.14)
 car.add(pipe)

 let cursor=0,rng=7,acc=0,lastPhase='',sinceCatch=99,warmth=0,lastMisfires=-1,lastThrottle=0,lastStamp=-1
 const rand=()=>(rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296
 const tip=new THREE.Vector3(),dir=new THREE.Vector3(),q=new THREE.Quaternion()
 let frame=0
 function emit(n:number,o:{speed:number,shade:number,alpha:number,size:number,grow:number,life:number,spread:number},carVel:{x:number,y:number,z:number}){
  for(let k=0;k<n;k++){
   const i=cursor;cursor=(cursor+1)%MAX
   const j=rand()
   const sp=o.speed*(.75+.5*rand())
   vel[i*3]=dir.x*sp+carVel.x+(rand()-.5)*o.spread
   vel[i*3+1]=dir.y*sp+carVel.y+(rand()-.5)*o.spread
   vel[i*3+2]=dir.z*sp+carVel.z+(rand()-.5)*o.spread
   // Spread over the frame: at a low frame rate the puffs still leave the pipe in a stream.
   const early=rand()*frame
   pos[i*3]=tip.x+vel[i*3]*early;pos[i*3+1]=tip.y+vel[i*3+1]*early;pos[i*3+2]=tip.z+vel[i*3+2]*early
   age[i]=early;life[i]=o.life*(.75+.5*rand())
   start[i]=o.size*(.8+.4*rand());grow[i]=o.grow*(.75+.5*rand())
   peak[i]=o.alpha*(.8+.4*rand());shade[i]=Math.min(1,Math.max(0,o.shade+(rand()-.5)*.08))
   seed[i]=j;fresh=true
  }
 }
 let fresh=true // a puff keeps its shade and its shape from the pipe to the end
 function update(game:Game,dt:number,daylight:number,heightPx:number,fovY:number){
  dt=Math.min(dt,.1);frame=dt
  const t=game.drive.train,phase=game.ignition.phase
  const rpm=phase==='RUNNING'||phase==='CATCHING'?t.rpm:0
  const throttle=Math.abs(game.drive.throttle),load=Math.min(1,Math.max(0,game.drive.engineTorqueNm/265))
  if(phase!==lastPhase){if(phase==='CATCHING')sinceCatch=0;lastPhase=phase}
  sinceCatch+=dt
  const running=phase==='RUNNING'||phase==='CATCHING'
  // Coolant warms over ~2 minutes of running and cools slowly when off.
  warmth=running?Math.min(1,warmth+dt/120):Math.max(0,warmth-dt/600)
  car.updateMatrixWorld()
  tip.set(PIPE.x,PIPE.y,PIPE.z).applyMatrix4(car.matrixWorld)
  car.getWorldQuaternion(q)
  dir.set(...PIPE.dir).normalize().applyQuaternion(q)
  const lv=game.chassis.linvel()
  if(running){
   const gas=rpm/1000
   const cold=1-warmth
   // Base plume: idle haze, thicker with rpm and with load.
   const rate=7+gas*4+throttle*load*26
   const dark=throttle*load
   let o={speed:2.2+gas*1.3,shade:.72-.5*dark+.18*cold,alpha:.07+.22*dark+.07*cold,size:.1,grow:.5+.2*gas,life:2.2+cold,spread:.35}
   // Start-up: a dark cloud of rich mixture while it catches, thinning through grey over ~3 s.
   if(sinceCatch<3.2){
    const k=Math.pow(1-sinceCatch/3.2,.7)
    o={...o,shade:o.shade*(1-k)+.24*k,alpha:o.alpha*(1-k)+.24*k,grow:o.grow+.35*k,life:o.life+1.1*k,speed:o.speed+1.4*k,spread:.7}
    acc+=dt*(rate+50*k)
   }else acc+=dt*rate
   const n=Math.floor(acc);acc-=n
   emit(n,o,lv)
   // A stab of throttle coughs a dark puff before the mixture settles.
   const stab=(throttle-lastThrottle)/Math.max(dt,1e-3)
   if(stab>2.5&&phase==='RUNNING')emit(Math.min(10,Math.round(stab*1.2)),{speed:3.4,shade:.1,alpha:.42,size:.16,grow:1.25,life:2.4,spread:.5},lv)
   // Misfire: the unburnt charge leaves as a dark puff.
   if(lastMisfires>=0&&t.misfires!==lastMisfires)lastStamp=t.misfires
   if(lastStamp>=0&&t.misfire<=0){emit(18,{speed:3.2,shade:.2,alpha:.34,size:.14,grow:.8,life:2.4,spread:.6},lv);lastStamp=-1}
  }else acc=0
  lastThrottle=throttle;lastMisfires=t.misfires
  // Integrate: drag toward the wind, hot gas rises, curls apart.
  const drag=1-Math.exp(-dt*2.4)
  let alive=0
  for(let i=0;i<MAX;i++){
   if(age[i]>=life[i]){alpha[i]=0;size[i]=0;continue}
   alive++
   age[i]+=dt
   const a=age[i],x=a/life[i]
   const swirl=Math.sin(a*2.1+seed[i]*40)*.35
   vel[i*3]+=(WIND.x+swirl-vel[i*3])*drag
   vel[i*3+1]+=(WIND.y-vel[i*3+1])*drag+(.9*(1-x))*dt
   vel[i*3+2]+=(WIND.z+Math.cos(a*1.7+seed[i]*31)*.35-vel[i*3+2])*drag
   pos[i*3]+=vel[i*3]*dt;pos[i*3+1]+=vel[i*3+1]*dt;pos[i*3+2]+=vel[i*3+2]*dt
   size[i]=start[i]+grow[i]*Math.pow(a,.7)
   // Quick fade-in at the pipe, long fade-out as it spreads.
   alpha[i]=peak[i]*Math.min(1,a/.06)*Math.pow(1-x,1.2)
   ageAttr[i]=x
  }
  points.visible=alive>0
  if(!alive)return
  aPos.needsUpdate=aSize.needsUpdate=aAlpha.needsUpdate=aAge.needsUpdate=true
  if(fresh){fresh=false;aShade.needsUpdate=true;geo.attributes.aSeed.needsUpdate=true}
  mat.uniforms.uScale.value=heightPx/(2*Math.tan(fovY*Math.PI/360))
  // Lit by the sky: grey at night, never pure black against a dark scene.
  const l=.25+.75*daylight
  ;(mat.uniforms.uLight.value as THREE.Color).setRGB(.86*l,.86*l,.84*l)
  ;(mat.uniforms.uDark.value as THREE.Color).setRGB(.16*l+.05*(1-l),.155*l+.05*(1-l),.15*l+.05*(1-l))
 }
 function dispose(){
  scene.remove(points);geo.dispose();mat.dispose()
  car.remove(pipe);pipe.geometry.dispose();pipeMat.dispose()
 }
 return {update,dispose}
}
