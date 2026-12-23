import {retry} from './retry.ts'
import * as T from 'three'
import {WIND_GLSL} from './air.ts'
import {gust,leafLight} from './fade.ts'
import {tone} from './tone.ts'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {type Site} from '../valley.ts'
import {markRange,reach} from './landscape.ts'
import {procedural} from './procedural.ts'

// Far forest: every tree on the map is also drawn as one camera-facing card whose picture
// is rendered from the real tree model at start-up. The cards switch on (dithered) where the
// mesh trees end and run out to the far plane, so hills keep their forest to the horizon.
//
// Cost: one draw call, four vertices per tree, no CPU work per frame. Cards nearer than the
// switch distance are collapsed in the vertex shader, so nothing is rebuilt as the camera
// moves.

const SPECIES=['spruce','fir','scots_pine','larch','birch','birch_bent','oak'] as const
const COL=192,ROW=256

async function capture(renderer:T.WebGLRenderer){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const target=new T.WebGLRenderTarget(COL*SPECIES.length,ROW,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
 target.texture.colorSpace=T.SRGBColorSpace
 const scene=new T.Scene()
 const cam=new T.OrthographicCamera(-.5,.5,1,0,-10,10)
 const prevTarget=renderer.getRenderTarget(),prevClear=renderer.getClearColor(new T.Color()),prevAlpha=renderer.getClearAlpha()
 const prevViewport=renderer.getViewport(new T.Vector4()),prevScissor=renderer.getScissor(new T.Vector4()),prevTest=renderer.getScissorTest()
 renderer.setRenderTarget(target)
 // Clear to a foliage colour with zero alpha so filtered card edges never darken.
 renderer.setClearColor(0x46522f,0);renderer.clear()
 renderer.setScissorTest(true)
 const disposables:{dispose():void}[]=[]
 for(const [i,id] of SPECIES.entries()){
  const proc=procedural[id]
  if(proc){
   // Procedural trees are already in the unit box: draw every part as it is.
   const parts=proc()
   for(const part of parts){
    const src=part.material as T.MeshStandardMaterial
    part.material=new T.MeshBasicMaterial({map:src.map,vertexColors:true,alphaTest:src.alphaTest||0,side:T.DoubleSide})
    part.position.set(0,0,0);part.scale.set(1,1,1)
    scene.add(part);src.dispose()
   }
   renderer.setViewport(i*COL,0,COL,ROW);renderer.setScissor(i*COL,0,COL,ROW)
   renderer.render(scene,cam)
   for(const part of parts){scene.remove(part);part.geometry.dispose();(part.material as T.Material).dispose()}
   continue
  }
  const gltf=await retry(()=>loader.loadAsync('/valley/'+id+'.glb'))
  let mesh:T.Mesh|undefined
  gltf.scene.traverse(o=>{if(!mesh&&o instanceof T.Mesh)mesh=o})
  if(!mesh)continue
  const g=mesh.geometry
  g.computeBoundingBox()
  const box=g.boundingBox!,size=box.getSize(new T.Vector3())
  const source=mesh.material as T.MeshStandardMaterial
  // Albedo only: the cards are lit at run time like the rest of the scene.
  const basic=new T.MeshBasicMaterial({map:source.map,color:tone(id,source.color),alphaTest:Math.max(.35,source.alphaTest||0),
   transparent:false,side:T.DoubleSide})
  const m=new T.Mesh(g,basic)
  // Fit the model's bounding box into the unit card: x centred, base at 0, top at 1.
  m.position.set(-(box.min.x+size.x/2)/size.x,-box.min.y/size.y,0)
  m.scale.set(1/size.x,1/size.y,1/Math.max(size.x,size.z))
  scene.add(m)
  renderer.setViewport(i*COL,0,COL,ROW);renderer.setScissor(i*COL,0,COL,ROW)
  renderer.render(scene,cam)
  scene.remove(m)
  disposables.push(basic)
  gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const mt of [o.material].flat()){for(const v of Object.values(mt))if(v instanceof T.Texture)v.dispose();mt.dispose()}}})
 }
 renderer.setScissorTest(prevTest);renderer.setScissor(prevScissor);renderer.setViewport(prevViewport)
 renderer.setRenderTarget(prevTarget);renderer.setClearColor(prevClear,prevAlpha)
 for(const d of disposables)d.dispose()
 return target
}

export function farForest(scene:T.Scene,renderer:T.WebGLRenderer,sites:Site[]){
 const CELLS=128,order=(s:Site)=>Math.floor(s.x/CELLS)*4096+Math.floor(s.z/CELLS)
 const trees=sites.filter(s=>(SPECIES as readonly string[]).includes(s.id)&&s.h>5).sort((a,b)=>order(a)-order(b))
 // Drawn last (renderOrder below) but keeping who wins where two stand at the very same depth: the
 // list runs backwards and only something nearer may cover what is there, so the picture is the same.
 trees.reverse()
 const box=new T.Box3(),p=new T.Vector3()
 let lastKey=NaN
 const geo=new T.PlaneGeometry(1,1).translate(0,.5,0)
 const n=trees.length
 const species=new Float32Array(n)
 const inst=new T.InstancedMesh<T.PlaneGeometry,T.Material>(geo,new T.MeshBasicMaterial(),n)
 const m=new T.Matrix4(),c=new T.Color()
 trees.forEach((s,i)=>{
  // Cards are a touch narrower than the bounding box: crowns are round, boxes are not.
  m.makeScale(s.w*.92,s.h,1).setPosition(s.x,s.y,s.z)
  inst.setMatrixAt(i,m)
  inst.setColorAt(i,c.setHex(s.tint??0xffffff))
  species[i]=SPECIES.indexOf(s.id as typeof SPECIES[number])
 })
 geo.setAttribute('aSpecies',new T.InstancedBufferAttribute(species,1))
 // The full forest, sorted into cells. Each update packs the visible cells to the front of the
 // instance buffers, so trees behind the camera or lost in the fog cost no vertices at all.
 const cells:{start:number,count:number,sphere:T.Sphere}[]=[]
 trees.forEach((s,i)=>{
  const k=order(s)
  if(k!==lastKey){lastKey=k;cells.push({start:i,count:0,sphere:new T.Sphere()});box.makeEmpty()}
  const cell=cells[cells.length-1];cell.count++
  box.expandByPoint(p.set(s.x-s.w,s.y,s.z-s.w)).expandByPoint(p.set(s.x+s.w,s.y+s.h,s.z+s.w)).getBoundingSphere(cell.sphere)
 })
 const allMatrix=inst.instanceMatrix.array.slice(),allColor=inst.instanceColor?.array.slice(),allSpecies=species.slice()
 const speciesAttr=geo.getAttribute('aSpecies') as T.InstancedBufferAttribute
 inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.instanceColor?.setUsage(T.DynamicDrawUsage);speciesAttr.setUsage(T.DynamicDrawUsage)
 const frustum=new T.Frustum(),projection=new T.Matrix4(),lastPos=new T.Vector3(1e9,0,0),lastDir=new T.Vector3(),dir=new T.Vector3()
 let lastDensity=-1
 // The cells in the buffers now, in order.
 const packed:typeof cells=[]
 const reachSphere=new T.Sphere()
 inst.frustumCulled=false;inst.castShadow=false;inst.receiveShadow=false
 inst.name='far-forest';inst.visible=false
 // After the ground (900) and before the sky: hills and near trees hide most of these cards, and a
 // hidden pixel costs nothing once the depth in front of it is there.
 inst.renderOrder=950
 const uNear={value:0},uBlend={value:12}
 let closed=false,target:T.WebGLRenderTarget|undefined
 const ready=capture(renderer).then(rt=>{
  if(closed){rt.dispose();return}
  target=rt
  const mat=new T.MeshLambertMaterial({map:rt.texture,alphaTest:.38,side:T.DoubleSide,depthFunc:T.LessDepth})
  mat.onBeforeCompile=sh=>{
   sh.uniforms.uGust=gust;sh.uniforms.uNear=uNear;sh.uniforms.uBlend=uBlend
   sh.vertexShader=sh.vertexShader
    .replace('#include <common>',`#include <common>
attribute float aSpecies;
uniform float uNear,uBlend,uGust;
${WIND_GLSL}
varying float vFarFade;
varying vec2 vScreenSeed;`)
    // Lit like a soft crown: the normal leans to the camera and up.
    .replace('#include <defaultnormal_vertex>',`vec3 wtCenter=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
vec3 wtToCam=cameraPosition-wtCenter;wtToCam.y=0.;
float wtDist=length(wtToCam);wtToCam/=max(wtDist,.001);
vec3 transformedNormal=normalMatrix*normalize(wtToCam+vec3(0.,1.4,0.));`)
    .replace('#include <uv_vertex>',`#include <uv_vertex>
vMapUv.x=(vMapUv.x+aSpecies)*${(1/SPECIES.length).toFixed(4)};`)
    .replace('#include <project_vertex>',`vec3 wtRight=vec3(wtToCam.z,0.,-wtToCam.x);
float wtW=length(instanceMatrix[0].xyz),wtH=length(instanceMatrix[1].xyz);
vec3 wtPos=wtCenter+wtRight*position.x*wtW+vec3(0.,position.y*wtH,0.);
// Whole hillsides bow as a gust passes: a little more than the near trees, or it would not show.
wtPos.xz+=vec2(.872,.49)*position.y*position.y*wtH*.03*(.1+windGust(wtCenter.xz,uGust));
vFarFade=smoothstep(uNear-uBlend,uNear+uBlend,wtDist);
vec4 mvPosition=viewMatrix*vec4(wtPos,1.);
gl_Position=projectionMatrix*mvPosition;
// Mesh trees cover the near range: collapse those cards entirely.
if(wtDist<uNear-uBlend)gl_Position=vec4(2.,2.,2.,1.);`)
   sh.fragmentShader=sh.fragmentShader.replace('#include <lights_lambert_pars_fragment>',leafLight)
    .replace('#include <common>',`#include <common>
varying float vFarFade;`)
    .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
// Dithered hand-over from the mesh trees; base of the crown a little darker.
float wtDither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
if(vFarFade<wtDither)discard;
diffuseColor.rgb*=mix(.62,.95,smoothstep(0.,.55,vMapUv.y));`)
  }
  mat.customProgramCacheKey=()=>'wildter-far-forest'
  ;(inst.material as T.Material).dispose()
  inst.material=mat
  inst.visible=n>0
 }).catch(e=>console.warn('Far forest unavailable',e))
 return {
  ready,
  update(cam:T.PerspectiveCamera,density:number){
   // Hand over where the tall mesh trees start their own fade-out.
   uNear.value=reach.tall*(1-reach.fade*.5)
   uBlend.value=reach.tall*reach.fade*.5
   cam.getWorldDirection(dir)
   if(density===lastDensity&&cam.position.distanceToSquared(lastPos)<25&&dir.dot(lastDir)>.998)return
   lastDensity=density;lastPos.copy(cam.position);lastDir.copy(dir)
   cam.updateMatrixWorld()
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   // Past this distance the fog lets less than half a percent through.
   const cut=Math.min(cam.far,2.302/density),near=uNear.value-uBlend.value
   let at=0,list=0,first=-1
   for(const c of cells){
    const d=c.sphere.center.distanceTo(cam.position)
    if(d-c.sphere.radius>cut||d+c.sphere.radius<near)continue
    // Slack for the small turns and moves that do not trigger a repack.
    reachSphere.center.copy(c.sphere.center);reachSphere.radius=c.sphere.radius+8+d*.065
    if(!frustum.intersectsSphere(reachSphere))continue
    // Same cells at the head of the list: they are on the graphics card already.
    if(first>=0||packed[list]!==c){
     const end=c.start+c.count;if(first<0)first=at
     inst.instanceMatrix.array.set(allMatrix.subarray(c.start*16,end*16),at*16)
     if(allColor)inst.instanceColor!.array.set(allColor.subarray(c.start*3,end*3),at*3)
     species.set(allSpecies.subarray(c.start,end),at)
     packed[list]=c
    }
    list++;at+=c.count
   }
   packed.length=list;inst.count=at
   if(first>=0)for(const a of [inst.instanceMatrix,inst.instanceColor,speciesAttr])if(a)markRange(a,first,at)
  },
  dispose(){
   closed=true
   inst.removeFromParent();inst.dispose();geo.dispose()
   ;(inst.material as T.Material).dispose();target?.dispose()
  },
  mesh:inst,
  add(){scene.add(inst)}
 }
}
