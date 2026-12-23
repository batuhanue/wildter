// Rain you can see: streaks in a box of air that wraps round the eye, small crowns where drops land
// round you, rings on open water, and the roofs' water running out of the downpipes of nearby houses.
// Three draw calls while it rains, none in dry weather. The GLSL is also the phone build's
// (tools/godot/airshaders.mjs).
import * as T from 'three'
import {BOX,spot as onBarn,type Barns} from '../simulation/barn.ts'
import {height} from '../world.ts'
import {waterLevel,type Site} from '../valley.ts'
import type {Rings} from './waterRings.ts'

/** No drop falls through the roof of a barn one can walk into. d: middle on the plan, sine and cosine of its turn; h: half width, half depth, ridge. */
const DRY=`
float dryAt(vec3 p,vec4 d,vec3 h){vec2 q=p.xz-d.xy;q=abs(vec2(q.x*d.w-q.y*d.z,q.x*d.z+q.y*d.w));return q.x<h.x&&q.y<h.y&&p.y<h.z-.7*q.x?0.:1.;}`
export const RAIN_VERTEX=DRY+`
float r1(float n){return fract(sin(n*78.23)*4375.5453);}
// p: corner of the quad (-1..1 across, 0..1 along), id: which drop, px: width of a pixel one metre away.
void rainDrop(vec2 p,float id,vec3 eye,float t,float px,float hard,vec4 dry,vec3 roof,out vec3 at,out float a){
 vec3 box=vec3(19.,14.,19.),r=vec3(r1(id+.1),r1(id+.2),r1(id+.3));float s=r1(id+.4);
 vec3 fall=vec3(1.9,-10.5-3.5*s,1.05)*(.85+.25*hard);
 vec3 c=mod(r*box+fall*t-eye+box*.5,box)-box*.5;float away=length(c);
 vec3 way=normalize(fall),side=normalize(cross(way,c)+vec3(1e-4,0.,0.));
 // Never thinner than a pixel: a far drop keeps its width on the screen and gives up its strength.
 float w=.0038+.003*s,k=max(w,away*px);
 at=eye+c+side*p.x*k+way*(p.y-.5)*(.34+.3*s)*(.7+.4*hard);
 a=(w/k)*smoothstep(1.7,4.,away)*(1.-smoothstep(6.5,9.4,max(abs(c.x),abs(c.z))))*step(r1(id+.6),hard)*dryAt(eye+c,dry,roof);
}`
export const SPLASH=`
// A drop bursting: a flat ring that opens, and three beads thrown up. p: -1..1 across, 0..1 up; k: its age.
float splashAt(vec2 p,float k,float s){
 float ring=length(vec2(p.x,(p.y-.09)*3.6)),r=.18+.72*sqrt(k);
 float a=(1.-smoothstep(.0,.13,abs(ring-r)))*(1.-k)*.8;
 for(int i=0;i<3;i++){
  float f=float(i)-1.+(s-.5)*.5;vec2 b=vec2(f*(.2+.55*k),.09+(.55+.35*fract(s*7.+f*.37))*4.*k*(1.-k)*.8);
  a=max(a,1.-smoothstep(.03,.085,length((p-b)*vec2(1.,.8))));
 }
 return a*(1.-smoothstep(.75,1.,k));
}`
export const POUR=`
// Water leaving a pipe: strands that slide down a narrow falling sheet. u across, v 0 at the mouth.
float pourAt(vec2 uv,float t){
 float x=uv.x*2.-1.,a=sin(x*7.+sin(uv.y*9.-t*17.)*1.4)*.5+.5,b=sin(uv.y*23.-t*31.+x*3.)*.5+.5;
 return (1.-smoothstep(.55,1.,abs(x)))*(.45+.35*a+.3*a*b)*smoothstep(0.,.06,uv.y);
}`
// Where the downpipes of the code-built houses end, as shares of the placed box, and the way the water
// leaves them. Written out by hand from houses.ts `mouth`, so this file needs no models. Also in rain.gd.
const SPOUTS:Record<string,number[][]>={
 two_story_house:[[.4302,.0362,.2836,0],[-.4302,.0362,-.471,3.1416]],
 balcony_townhouse:[[-.4647,.0344,.3397,-1.5708],[.4647,.0344,-.4307,1.5708]],
 barn:[[-.2678,.0432,.4477,-1.5708],[.4727,.0432,-.4477,1.5708]],
 church:[[-.4697,.0237,.2321,-1.5708],[.4697,.0237,-.4533,1.5708]]}
const CROWNS=90,POURS=10,REACH=60
const DROPS={low:600,medium:900,high:1300,ultra:1800}

export function rainfall(scene:T.Scene,sites:readonly Site[],rings:Rings|null,quality:keyof typeof DROPS,barns?:Barns){
 const light={value:new T.Color(1,1,1)},time={value:0}
 const quad=(pos:number[])=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex([0,1,2,0,2,3]);return g}
 const plain={transparent:true,depthWrite:false,side:T.DoubleSide} as const
 const u={uEye:{value:new T.Vector3()},uTime:time,uPx:{value:.001},uHard:{value:0},uLight:light,uDry:{value:new T.Vector4(0,0,0,1)},uRoof:{value:new T.Vector3()}}
 const streaks=quad([-1,0,0,1,0,0,1,1,0,-1,1,0]),most=DROPS[quality]
 streaks.setAttribute('aId',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:most},(_,i)=>i)),1));streaks.instanceCount=most
 const rain=new T.Mesh(streaks,new T.ShaderMaterial({...plain,uniforms:u,
  vertexShader:`attribute float aId;uniform vec3 uEye;uniform float uTime,uPx,uHard;uniform vec4 uDry;uniform vec3 uRoof;varying vec3 vP;${RAIN_VERTEX}
void main(){vec3 at;float a;rainDrop(position.xy,aId,uEye,uTime,uPx,uHard,uDry,uRoof,at,a);vP=vec3(position.xy,a);gl_Position=a<.004?vec4(3.,3.,.5,1.):projectionMatrix*viewMatrix*vec4(at,1.);}`,
  fragmentShader:`uniform vec3 uLight;varying vec3 vP;void main(){gl_FragColor=vec4(uLight,vP.z*.8*(1.-vP.x*vP.x)*smoothstep(0.,.5,vP.y)*(1.-smoothstep(.8,1.,vP.y)));}`}))
 rain.name='rain'
 const crowns=quad([-1,0,0,1,0,0,1,1,0,-1,1,0]),spot=new T.InstancedBufferAttribute(new Float32Array(CROWNS*4),4),born=new T.InstancedBufferAttribute(new Float32Array(CROWNS*2).fill(-9),2)
 spot.setUsage(T.DynamicDrawUsage);born.setUsage(T.DynamicDrawUsage);crowns.setAttribute('aSpot',spot);crowns.setAttribute('aBorn',born);crowns.instanceCount=CROWNS
 const crown=new T.Mesh(crowns,new T.ShaderMaterial({...plain,uniforms:u,
  vertexShader:`attribute vec4 aSpot;attribute vec2 aBorn;uniform vec3 uEye;uniform float uTime;varying vec4 vP;
void main(){float k=(uTime-aBorn.x)/.26;vec3 to=uEye-aSpot.xyz;to.y=0.;to=normalize(to+vec3(1e-4,0.,0.));vP=vec4(position.xy,k,aBorn.y);
vec3 at=aSpot.xyz+vec3(to.z,0.,-to.x)*position.x*aSpot.w+vec3(0.,(position.y-.09)*aSpot.w*1.25,0.)+to*.03;gl_Position=k<0.||k>=1.?vec4(3.,3.,.5,1.):projectionMatrix*viewMatrix*vec4(at,1.);}`,
  fragmentShader:`uniform vec3 uLight;varying vec4 vP;${SPLASH}
void main(){float a=splashAt(vP.xy,vP.z,vP.w);if(a<.01)discard;gl_FragColor=vec4(uLight,a*.55);}`}))
 crown.name='rain-crowns'
 // A narrow sheet that leaves the pipe and falls: x across, uv.y along the fall.
 const sheet=new T.PlaneGeometry(1,1,2,7),q=sheet.attributes.position
 for(let i=0;i<q.count;i++){const v=.5-q.getY(i),x=q.getX(i);q.setXYZ(i,x*(.07+.05*v),-.3*v*v-.04*v,.24*v+.012*Math.cos(x*3));sheet.attributes.uv.setXY(i,x+.5,v)}
 const pour=new T.InstancedMesh(sheet,new T.ShaderMaterial({...plain,uniforms:u,
  vertexShader:`varying vec2 vUv2;void main(){vUv2=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 uLight;uniform float uTime,uHard;varying vec2 vUv2;${POUR}
void main(){gl_FragColor=vec4(uLight,min(1.,pourAt(vUv2,uTime)*(.35+uHard)));}`}),POURS)
 pour.name='downpipes';pour.count=0;pour.frustumCulled=false
 for(const m of [rain,crown,pour]){m.frustumCulled=false;m.visible=false;m.renderOrder=5;scene.add(m)}
 const homes=sites.filter(s=>SPOUTS[s.id])
 const near:{x:number,y:number,z:number}[]=[],m4=new T.Matrix4(),turn=new T.Quaternion(),up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1),at=new T.Vector3()
 let look=0,due=0,next=0,ringDue=0
 function pipes(eye:T.Vector3){
  near.length=0;let n=0
  const l=homes.map(s=>({s,d:Math.hypot(s.x-eye.x,s.z-eye.z)})).filter(o=>o.d<REACH).sort((a,b)=>a.d-b.d)
  for(const {s} of l)for(const [x,y,z,yaw] of SPOUTS[s.id]){
   if(n>=POURS)break
   const c=Math.cos(s.yaw),k=Math.sin(s.yaw),a=s.yaw+yaw,u=x*s.w,v=z*s.d
   at.set(s.x+u*c+v*k,s.y+y*s.h,s.z-u*k+v*c);pour.setMatrixAt(n++,m4.compose(at,turn.setFromAxisAngle(up,a),one))
   near.push({x:at.x+Math.sin(a)*.24,y:Math.max(height(at.x,at.z),at.y-.4),z:at.z+Math.cos(a)*.24})
  }
  pour.count=n;pour.instanceMatrix.needsUpdate=true
 }
 function land(now:number,x:number,y:number,z:number,size:number){const i=next;next=(next+1)%CROWNS;spot.setXYZW(i,x,y,z,size);born.setXY(i,now,Math.random())}
 return {
  /** hard: how it rains now; shine: colour of the light it catches; cab: seen through the windscreen. */
  update(cam:T.PerspectiveCamera,now:number,dt:number,hard:number,shine:T.Color,cab:boolean,screen:number){
   const on=hard>.01;rain.visible=on;crown.visible=on;pour.visible=on&&pour.count>0
   if(!on){look=0;return}
   const eye=cam.position,t=now%3600;time.value=t;u.uEye.value.copy(eye);u.uHard.value=hard;light.value.copy(shine)
   u.uPx.value=2*Math.tan(cam.fov*Math.PI/360)/Math.max(1,screen)
   if((look-=dt)<=0){
    look=.7;pipes(eye);const b=barns?.near(eye.x,eye.z,22)
    if(b){const s=b.site,p=onBarn(s,0,0);u.uDry.value.set(p.x,p.z,Math.sin(s.yaw),Math.cos(s.yaw));u.uRoof.value.set(4.45*s.w/BOX.w,6.5*s.d/BOX.d,s.y+7.8*s.h/BOX.h)}else u.uRoof.value.set(0,0,0)
   }
   due+=Math.min(.05,dt)*hard*330;let fresh=false
   cam.getWorldDirection(at);const way=Math.atan2(at.x,at.z)
   while(due>=1){
    due--;fresh=true
    if(near.length&&Math.random()<.22){const p=near[Math.floor(Math.random()*near.length)];land(t,p.x+(Math.random()-.5)*.16,p.y,p.z+(Math.random()-.5)*.16,.07+.05*Math.random());continue}
    // Most of them where the eye looks: a drop behind the back is work for nothing.
    const a=way+(Math.random()-.5)*2.1,d=(cab?4.5:1.6)+11*Math.random()**.8,x=eye.x+Math.sin(a)*d,z=eye.z+Math.cos(a)*d,g=height(x,z),w=waterLevel(x,z)
    if(barns?.roofed(x,z))continue
    if(w>g){if(rings&&(ringDue+=.12)>=1){ringDue=0;rings.drop(x,w,z,.32+.2*Math.random(),.32,.8,.03)}land(t,x,w,z,.035+.03*Math.random())}
    else land(t,x,g,z,.035+.035*Math.random())
   }
   if(fresh){spot.needsUpdate=true;born.needsUpdate=true}
  },
  dispose(){for(const m of [rain,crown,pour]){m.removeFromParent();m.geometry.dispose();(m.material as T.Material).dispose()}}
 }
}
