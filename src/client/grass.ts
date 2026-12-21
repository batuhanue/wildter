import {RUT_GLSL} from './terrainMaterial.ts'
import * as T from 'three'
import {distances,snowAt,valleyHeight,valleySurface,waterDist,type Site} from '../valley.ts'
import {seedRandom,SIZE} from '../world.ts'

// Meadow grass: tufts of tapered blades baked per 16 m chunk around the camera.
// Purely visual: no colliders, no effect on the simulation or the sampled terrain.
export const meadow={chunk:20,spacing:.62,radius:66,fadeFrom:42,blades:5,perFrame:1,budgetMs:1.5}
const flowers=[0xe3c84f,0xe8e4d6,0x9277c2,0xd98a4c].map(c=>new T.Color(c))

export function grassAt(x:number,z:number){
 const w=waterDist(x,z)
 if(valleySurface(x,z)!=='grass'||w<1.18)return 0
 const road=distances(x,z).min
 if(road<4.2)return 0
 const edge=Math.max(Math.abs(x),Math.abs(z)),rim=SIZE/2-24
 if(edge>rim)return 0
 // Lush meadow cover: thick grass with subtle natural variation, feathered along roads, water & snow.
 const n=Math.sin(x*.093+Math.cos(z*.061)*2.1)+Math.sin(z*.117-x*.043)+.5*Math.sin((x+z)*.29)
 const shoreFade=Math.min(1,(w-1.03)/.14),rimFade=Math.min(1,(rim-edge)/16),snowFade=Math.max(0,1-snowAt(x,z)*1.6)
 return Math.min(1,Math.max(0,.84+.22*n))*Math.min(1,(road-4.2)/2.4)*shoreFade*rimFade*snowFade
}

function chunkGeometry(cx:number,cz:number,blocked:(x:number,z:number)=>boolean){
 const rng=seedRandom((cx*73856093^cz*19349663)>>>0)
 const pos:number[]=[],col:number[]=[],nor:number[]=[],lift:number[]=[]
 const base=new T.Color(),tip=new T.Color()
 const n=Math.round(meadow.chunk/meadow.spacing)
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const x=cx*meadow.chunk+(i+rng())*meadow.spacing,z=cz*meadow.chunk+(j+rng())*meadow.spacing
  const cover=grassAt(x,z)
  if(rng()>cover||blocked(x,z))continue
  const y=valleyHeight(x,z)-.03,h=(.28+.48*rng())*(.78+.44*cover)
  // sRGB values matched to Meshy Grass_Meadow_Tile (#719d40); drier tufts lean towards warm straw.
  const dry=rng()**2,shade=.86+.28*rng()
  base.setRGB((.32+.11*dry)*shade,(.47+.04*dry)*shade,(.17+.04*dry)*shade,T.SRGBColorSpace)
  tip.setRGB((.49+.19*dry)*shade,(.66+.04*dry)*shade,(.26+.07*dry)*shade,T.SRGBColorSpace)
  const flower=rng()<.11?flowers[Math.floor(rng()*flowers.length)]:null
  for(let b=0;b<meadow.blades;b++){
   const a=rng()*Math.PI*2,r=.14*Math.sqrt(rng()),w=.022+.022*rng()
   const bx=x+Math.cos(a)*r,bz=z+Math.sin(a)*r,face=rng()*Math.PI
   const lean=(.12+.28*rng())*h,la=a+(rng()-.5)
   const height=h*(.65+.45*rng()),dx=Math.cos(face)*w,dz=Math.sin(face)*w
   pos.push(bx-dx,y,bz-dz, bx+dx,y,bz+dz, bx+Math.cos(la)*lean,y+height,bz+Math.sin(la)*lean)
   const top=flower&&b<3?flower:tip
   col.push(base.r,base.g,base.b, base.r,base.g,base.b, top.r,top.g,top.b)
   // Up-facing normals light the blades like the ground they grow from.
   for(let k=0;k<3;k++)nor.push(0,1,0)
   lift.push(0,0,height)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setAttribute('lift',new T.Float32BufferAttribute(lift,1))
 g.computeBoundingSphere()
 return g
}

export function grass(scene:T.Scene,sites:Site[],canvas?:HTMLCanvasElement,soil?:{uRut:{value:T.DataTexture},uRutWin:{value:T.Vector4},uPatch:{value:T.Vector4}}){
 const solid=sites.flatMap(s=>s.solid&&s.solid.kind!=='tree'?[s.solid]:[])
 // Coarse 32 m buckets keep the per-tuft overlap test local on the 2 km map.
 const buckets=new Map<string,typeof solid>(),B=32
 for(const b of solid){
  const r=Math.max(b.w,b.d)/2+3
  for(let i=Math.floor((b.x-r)/B);i<=Math.floor((b.x+r)/B);i++)for(let j=Math.floor((b.z-r)/B);j<=Math.floor((b.z+r)/B);j++){
   const k=i+','+j;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k)!.push(b)
  }
 }
 const blocked=(x:number,z:number)=>(buckets.get(Math.floor(x/B)+','+Math.floor(z/B))??[]).some(b=>{
  const pad=b.kind==='station'?2.8:.45
  return Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad
 })
 const uniforms={uTime:{value:0},uCar:{value:new T.Vector3(1e4,0,1e4)},uFade:{value:new T.Vector2(meadow.fadeFrom,meadow.radius-4)}}
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms,soil)
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
${soil?RUT_GLSL:'float rutDepth(vec2 p){return 0.;}'}
attribute float lift;
uniform float uTime;
uniform vec3 uCar;
uniform vec2 uFade;`).replace('#include <begin_vertex>',`#include <begin_vertex>
{
 vec2 p=transformed.xz;
 // Blades shrink into the ground before the chunk edge, so chunks never pop.
 float fade=1.0-smoothstep(uFade.x,uFade.y,distance(p,cameraPosition.xz));
 vec2 fromCar=p-uCar.xz;
 float press=smoothstep(1.4,2.7,length(fromCar));
 float rut=rutDepth(p);
 float k=fade*mix(.2,1.0,press)*(1.-.87*smoothstep(.004,.031,rut));
 transformed.y-=rut;
 float gust=sin(uTime*1.7+p.x*.27+p.y*.16)+.45*sin(uTime*3.1+p.x*.71-p.y*.43);
 transformed.y-=lift*(1.0-k);
 transformed.xz+=lift*k*vec2(.16,.09)*gust;
 transformed.xz+=normalize(fromCar+1e-4)*lift*.55*(1.0-press)*fade;
}`)
  // Both faces keep the up normal, so a blade seen from behind is lit like its front.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
 }
 const chunks=new Map<string,T.Mesh>()
 let tufts=0
 const key=(x:number,z:number)=>x+','+z
 return {
  update(cam:T.Camera,car:T.Vector3,time:number){
   uniforms.uTime.value=time
   uniforms.uCar.value.copy(car)
   const c=meadow.chunk,r=meadow.radius+c,cx=Math.floor(cam.position.x/c),cz=Math.floor(cam.position.z/c),span=Math.ceil(r/c)
   const wanted:[number,number,number][]=[]
   for(let i=cx-span;i<=cx+span;i++)for(let j=cz-span;j<=cz+span;j++){
    const d=Math.hypot((i+.5)*c-cam.position.x,(j+.5)*c-cam.position.z)
    if(d<r&&!chunks.has(key(i,j))&&Math.abs((i+.5)*c)<SIZE/2&&Math.abs((j+.5)*c)<SIZE/2)wanted.push([d,i,j])
   }
   wanted.sort((a,b)=>a[0]-b[0])
   const initial=chunks.size===0
   const limit=initial?Math.min(wanted.length,18):meadow.perFrame
   const t0=performance.now()
   for(let idx=0;idx<limit&&idx<wanted.length;idx++){
    if(!initial&&idx>0&&performance.now()-t0>meadow.budgetMs)break
    const [,i,j]=wanted[idx]
    const g=chunkGeometry(i,j,blocked),m=new T.Mesh(g,material)
    m.name='grass';m.receiveShadow=false;m.matrixAutoUpdate=false
    tufts+=g.getAttribute('position').count/(3*meadow.blades)
    chunks.set(key(i,j),m);scene.add(m)
   }
   const drop2=(r+2*c)**2
   for(const [k,m] of chunks){
    const [i,j]=k.split(',').map(Number)
    const dx=(i+.5)*c-cam.position.x,dz=(j+.5)*c-cam.position.z
    if(dx*dx+dz*dz>drop2){
     tufts-=m.geometry.getAttribute('position').count/(3*meadow.blades)
     m.removeFromParent();m.geometry.dispose();chunks.delete(k)
    }
   }
   if(canvas)canvas.dataset.grass=String(tufts)
  },
  dispose(){
   for(const m of chunks.values()){m.removeFromParent();m.geometry.dispose()}
   chunks.clear();material.dispose()
  }
 }
}
