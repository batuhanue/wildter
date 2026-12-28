// Ties the textured truck into the valley's light and ground:
//  · an environment map baked from a sky/horizon/ground gradient, so paint, glass and metal
//    reflect the same sky the terrain is lit by (without it PBR metal reads black and plastic);
//  · dirt that builds up from the sills down while driving on soft ground (mud fastest, dust
//    slowly) and washes off in water. Shader-side, one uniform set shared by every part.
import * as T from 'three'
import type {Game} from '../simulation/game.ts'

const DIRT_COLOR:Record<string,number>={mud:0x3a2c1f,dirt:0x6a5840,grass:0x4b4630,gravel:0x77705f,water:0x4a4636,rock:0x6d675c,asphalt:0x5c574c}
// Per second at walking pace; faster driving throws more.
const DIRT_RATE:Record<string,number>={mud:.07,dirt:.018,grass:.006,gravel:.01,rock:.002,asphalt:-.0015,water:-.12}

function environment(renderer:T.WebGLRenderer){
 const pm=new T.PMREMGenerator(renderer)
 const scene=new T.Scene()
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  uniforms:{top:{value:new T.Color(0xa7c0d8)},horizon:{value:new T.Color(0xe3dcc4)},ground:{value:new T.Color(0x4f4a36)}},
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,horizon,ground;varying vec3 d;
   void main(){float y=d.y;vec3 c=y>0.?mix(horizon,top,pow(y,.55)):mix(horizon*.8,ground,pow(-y,.35));
   // A soft sun patch so paint gets a highlight from the right direction.
   c+=vec3(1.,.93,.78)*pow(max(0.,dot(d,normalize(vec3(.5,.55,.35)))),48.)*3.;
   gl_FragColor=vec4(c,1.);}`})
 scene.add(new T.Mesh(new T.SphereGeometry(10,32,16),material))
 const target=pm.fromScene(scene,0)
 pm.dispose();material.dispose();(scene.children[0] as T.Mesh).geometry.dispose()
 return target
}

// The tyre is soft: what would reach below the ground is laid flat on it, and the wall above swells sideways
// and runs out ahead and behind. The frame twists the body a little. Vertex work only: no draw call, no triangle.
// Same as godot/shaders/truck.gdshaderinc.
const BEND=`
uniform vec4 uHub[4],uFoot[4],uAxle[4];uniform vec3 uCarFwd;uniform float uTwist;
#ifdef TYRE
vec3 bend(vec3 p){
 int k=0;float best=1e9;
 for(int i=0;i<4;i++){vec3 d=p-uHub[i].xyz;float q=dot(d,d);if(q<best){best=q;k=i;}}
 vec3 r=p-uHub[k].xyz,n=uFoot[k].xyz,a=uAxle[k].xyz,f=cross(a,n);float sq=uHub[k].w,s=dot(r,a),h=-dot(r,n),wall=clamp((length(r-a*s)-.2)/.2,0.,1.),low=smoothstep(.05,.43-sq,h);
 return p+n*max(0.,h-.43+sq)+a*s*low*(2.6*wall*(1.-wall)+.35*wall)*sq*6.+f*dot(r,f)*low*wall*sq*.9;
}
#else
vec3 bend(vec3 p){vec3 r=p-uCarPos;return p+cross(uCarFwd,r+uCarUp*.2)*uTwist*.6*clamp(dot(r,uCarFwd)/2.5,-.75,.75);}
#endif`
const PROJECT=`vec4 bent=vec4(bend((modelMatrix*vec4(transformed,1.)).xyz),1.);
vec4 mvPosition=viewMatrix*bent;gl_Position=projectionMatrix*mvPosition;`

export function vehicleLook(renderer:T.WebGLRenderer,root:T.Object3D){
 const env=environment(renderer)
 const uniforms={uDirt:{value:.36},uDirtColor:{value:new T.Color(DIRT_COLOR.dirt)},
  uCarPos:{value:new T.Vector3()},uCarUp:{value:new T.Vector3(0,1,0)},uCarFwd:{value:new T.Vector3(0,0,1)},uTwist:{value:0},
  uHub:{value:[0,1,2,3].map(()=>new T.Vector4())},uFoot:{value:[0,1,2,3].map(()=>new T.Vector4(0,1,0,0))},uAxle:{value:[0,1,2,3].map(()=>new T.Vector4(1,0,0,0))}}
 // The road wheels share the spare's material; only they are pressed.
 let tyre:T.MeshStandardMaterial|undefined
 root.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return
  let up:T.Object3D|null=o;while(up&&!/^hub\d/.test(up.name))up=up.parent
  if(!up)return
  if(!tyre){tyre=o.material.clone() as T.MeshStandardMaterial;Object.assign(tyre,{defines:{...(tyre as {defines?:object}).defines,TYRE:''}})}
  o.material=tyre
 })
 const materials=new Set<T.MeshStandardMaterial>()
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!(m instanceof T.MeshStandardMaterial)||materials.has(m))continue
   materials.add(m)
   m.envMap=env.texture
   if(m.name==='tinted_glass'){
    m.envMapIntensity=1
    m.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,uniforms)
     shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uCarPos,uCarUp;'+BEND).replace('#include <project_vertex>',PROJECT)
    }
    m.customProgramCacheKey=()=>'wildter-glass';m.needsUpdate=true
    continue
   }
   m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader=shader.vertexShader
     .replace('#include <common>','#include <common>\nvarying vec3 vDirtWorld;uniform vec3 uCarPos,uCarUp;'+BEND)
     .replace('#include <project_vertex>',PROJECT+'\nvDirtWorld=bent.xyz;')
    shader.fragmentShader=shader.fragmentShader
     .replace('#include <common>',`#include <common>
varying vec3 vDirtWorld;uniform float uDirt;uniform vec3 uDirtColor,uCarPos,uCarUp;`)
     .replace('#include <map_fragment>',`#include <map_fragment>
// Height above the chassis centre: dirt climbs from the tyres toward the windows as it builds.
float hDirt=dot(vDirtWorld-uCarPos,uCarUp);
vec3 pd=vDirtWorld*vec3(7.3,9.1,6.7);
float nDirt=.5+.25*sin(pd.x+sin(pd.z*1.7))*sin(pd.z+pd.y*1.3)+.25*sin(pd.y*2.1+pd.x*.7);
float line=mix(-.75,.55,uDirt);
float dirtMix=clamp((1.-smoothstep(line-.5,line,hDirt+(nDirt-.5)*.35))*(.45+.55*nDirt)*min(1.,uDirt*2.2),0.,.92);
// Lamp lenses are painted a washed pink: give them the deep red of a real one.
float lens=smoothstep(3.,4.2,diffuseColor.r/max(.02,max(diffuseColor.g,diffuseColor.b)));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.03,.015)*(.55+.9*diffuseColor.r),lens);
diffuseColor.rgb=mix(diffuseColor.rgb,uDirtColor*(.8+.4*nDirt),dirtMix);`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.96,dirtMix);')
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-dirtMix;')
   }
   // The web GLB has authored split normals. Measure the ridges before applying
   // the normal map, limiting the worn enamel to the outer shell.
   const panel=/^(body|front|rear|tailgate)$/.test(m.name)
   if(panel){
    const coat=m.onBeforeCompile
    m.onBeforeCompile=(shader,renderer)=>{
     coat.call(m,shader,renderer)
     shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
vec3 dpX=dFdx(-vViewPosition),dpY=dFdy(-vViewPosition);
float turn=(dot(dFdx(normal),dpX)+dot(dFdy(normal),dpY))/max(1e-8,dot(dpX,dpX)+dot(dpY,dpY));
float nearPaint=1.-smoothstep(4.,12.,length(vViewPosition));
float edgeWear=nearPaint*(1.-dirtMix)*(1.-lens)*smoothstep(4.,26.,turn);
float seam=nearPaint*smoothstep(5.,32.,-turn);
diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.14*seam),vec3(.36,.302,.21),.105*edgeWear);
roughnessFactor=clamp(roughnessFactor+.12*seam-.055*edgeWear,.07,1.);
#include <normal_fragment_maps>`)
    }
   }
   m.customProgramCacheKey=()=>panel?'wildter-enamel':'wildter-dirt'
   m.needsUpdate=true
  }
 })
 const target=new T.Color(DIRT_COLOR.dirt),v=new T.Vector3(),v2=new T.Vector3()
 return {
  update(game:Game,car:T.Object3D,dt:number,daylight:number,wheels:T.Object3D[]=[]){
   const step=Math.min(.1,Math.max(0,dt)),soft=game.drive.soft,k=1-Math.exp(-step*45)
   wheels.forEach((w,i)=>{
    const h=uniforms.uHub.value[i],n=uniforms.uFoot.value[i],t=game.drive.wheels[i].terrain
    v.copy(w.position).applyQuaternion(car.quaternion).add(car.position);h.set(v.x,v.y,v.z,w.userData.squash??soft.squash[i])
    if(t){v.set(n.x,n.y,n.z).lerp(v2.set(t.normal.x,t.normal.y,t.normal.z),k).normalize();n.set(v.x,v.y,v.z,0)}
    v.set(1,0,0).applyQuaternion(w.quaternion).applyQuaternion(car.quaternion);uniforms.uAxle.value[i].set(v.x,v.y,v.z,0)
   })
   uniforms.uTwist.value+=(soft.twist-uniforms.uTwist.value)*k
   uniforms.uCarFwd.value.set(0,0,1).applyQuaternion(car.quaternion)
   const d=game.drive,speed=Math.abs(d.speed)
   let rate=0,n=0
   for(const w of d.wheels){
    if(!w.contact||!w.terrain)continue
    const kind=w.terrain.kind
    const r=DIRT_RATE[kind]??0
    // Spinning tyres throw far more than rolling ones.
    rate+=r>0?r*(Math.min(speed,18)/1.5+Math.min(3,Math.abs(w.slip)*12)):r*(1+speed*.4)
    if(r>0&&DIRT_COLOR[kind]!==undefined)target.setHex(DIRT_COLOR[kind])
    n++
   }
   // The rain washes the truck.
   if(game.sky.rain){rate-=.16*game.sky.rain;n++}
   if(n){
    const u=uniforms.uDirt
    u.value=Math.min(1,Math.max(0,u.value+rate/4*step*.12))
    uniforms.uDirtColor.value.lerp(target,step*.4)
   }
   uniforms.uCarPos.value.copy(car.position)
   uniforms.uCarUp.value.set(0,1,0).applyQuaternion(car.quaternion)
   const intensity=.12+.4*daylight
   for(const m of materials)m.envMapIntensity=m.name==='tinted_glass'?intensity*.5:intensity
  },
  get dirt(){return uniforms.uDirt.value},
  set dirt(v:number){uniforms.uDirt.value=Math.min(1,Math.max(0,v))},
  dispose(){env.dispose()}
 }
}
