import {WIND_GLSL} from './air.ts'
import {leafLight} from './fade.ts'
import {RUT_GLSL} from './terrainMaterial.ts'
import * as T from 'three'
import {noiseAt} from './noiseTexture.ts'
import {areaAt} from '../townMaps.ts'
import {aprons,distances,lots,snowAt,valleyHeight,valleySurface,waterDist,type Site} from '../valley.ts'
import {seedRandom,SIZE} from '../world.ts'

// Meadow grass: tufts of tapered blades baked per 16 m chunk around the camera.
// Purely visual: no colliders, no effect on the simulation or the sampled terrain.
export const meadow={chunk:20,spacing:.3,radius:56,fadeFrom:34,blades:5,budgetMs:1.5}
const flowers=[0xdcc774,0xe6e0cc,0xa98bb0].map(c=>new T.Color(c))

export function grassAt(x:number,z:number){
 const w=waterDist(x,z)
 if(valleySurface(x,z)!=='grass'||w<1.045||areaAt(x,z)?.kind==='hay')return 0
 const road=distances(x,z).edge
 if(road<.2)return 0
 const edge=Math.max(Math.abs(x),Math.abs(z)),rim=SIZE/2-24
 if(edge>rim)return 0
 // Lush meadow cover: thick grass with subtle natural variation, feathered along roads, water & snow.
 const n=Math.sin(x*.093+Math.cos(z*.061)*2.1)+Math.sin(z*.117-x*.043)+.5*Math.sin((x+z)*.29)
 const shoreFade=Math.min(1,(w-1.03)/.05),rimFade=Math.min(1,(rim-edge)/16),snowFade=Math.max(0,1-snowAt(x,z)*1.6)
 return Math.min(1,Math.max(0,.84+.22*n))*Math.min(1,(road-.2)/.9)*shoreFade*rimFade*snowFade
}

// Share of tufts drawn at a distance. Tufts carry a stable random rank, so a field thins out
// blade by blade; the ones that stay grow wider and keep the ground covered.
export const thin=(d:number)=>1-.8*Math.min(1,Math.max(0,(d-9)/34))

/** Builds one chunk row by row, so the caller can spread the work over several frames. */
function* buildChunk(cx:number,cz:number,blocked:(x:number,z:number)=>boolean):Generator<void,T.BufferGeometry>{
 const rng=seedRandom((cx*73856093^cz*19349663)>>>0)
 const base=new T.Color(),tip=new T.Color()
 const n=Math.round(meadow.chunk/meadow.spacing),V=meadow.blades*3
 const spots:[number,number,number][]=[]
 for(let i=0;i<n;i++){
  for(let j=0;j<n;j++){
   const x=cx*meadow.chunk+(i+rng())*meadow.spacing,z=cz*meadow.chunk+(j+rng())*meadow.spacing
   const cover=grassAt(x,z)
   // Worn earth, as painted by the ground shader, keeps only a few tufts.
   const bare=Math.min(1,Math.max(0,(noiseAt(x*.16+21,z*.16+4)-.68)/.05))
   if(rng()>cover*(1-.88*bare)||blocked(x,z))continue
   spots.push([x,z,cover])
  }
  yield
 }
 for(let i=spots.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]]}
 const total=spots.length*V
 const pos=new Float32Array(total*3),col=new Float32Array(total*3),side=new Float32Array(total*2),lift=new Float32Array(total),rank=new Float32Array(total)
 let v=0
 for(const [i,[x,z,cover]] of spots.entries()){
  if(i%40===39)yield
  // Short turf with taller drifts through it.
  const drift=noiseAt(x*.09+3,z*.09+40),tall=Math.min(1,Math.max(0,(drift-.44)/.2))
  const y=valleyHeight(x,z)-.03,h=(.08+.08*rng()+.36*tall*(.55+.45*rng()))*(.7+.3*cover)
  // The colours of the painted meadow (#87914C), a shade deeper at the root and lighter at the tip.
  const wash=Math.min(1,Math.max(0,(noiseAt(x*.021+7,z*.021+3)-.5)/.22)),dry=.55*wash+.35*rng()**2,shade=(.86+.22*noiseAt(x*.055,z*.055))*(.76+.36*rng())
  base.setRGB((.37+.07*dry)*shade,(.42+.01*dry)*shade,(.155+.01*dry)*shade,T.SRGBColorSpace)
  tip.setRGB((.53+.12*dry)*shade,(.575+.01*dry)*shade,(.225+.03*dry)*shade,T.SRGBColorSpace)
  // Flowers keep company: one kind to a patch, few in between.
  const patch=noiseAt(x*.05+11,z*.05+29),flower=rng()<.012+.16*Math.min(1,Math.max(0,(patch-.52)/.12))?flowers[Math.floor(Math.min(.999,Math.max(0,(noiseAt(x*.013+5,z*.013+17)-.35)/.3+.25*(rng()-.5)))*flowers.length)]:null
  for(let b=0;b<meadow.blades;b++){
   const a=rng()*Math.PI*2,r=.24*Math.sqrt(rng()),w=.011+.012*rng()
   const bx=x+Math.cos(a)*r,bz=z+Math.sin(a)*r,face=rng()*Math.PI
   const lean=(.15+.45*rng())*h,la=a+(rng()-.5)
   const height=h*(.65+.45*rng()),dx=Math.cos(face)*w,dz=Math.sin(face)*w
   pos.set([bx,y,bz, bx,y,bz, bx+Math.cos(la)*lean,y+height,bz+Math.sin(la)*lean],v*3)
   side.set([-dx,-dz,dx,dz,0,0],v*2)
   const top=flower&&b<2?flower:tip
   col.set([base.r,base.g,base.b, base.r,base.g,base.b, top.r,top.g,top.b],v*3)
   lift[v+2]=height
   rank.fill(i/spots.length,v,v+3)
   v+=3
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('color',new T.BufferAttribute(col,3))
 g.setAttribute('side',new T.BufferAttribute(side,2))
 g.setAttribute('lift',new T.BufferAttribute(lift,1))
 g.setAttribute('rank',new T.BufferAttribute(rank,1))
 g.computeBoundingSphere()
 return g
}

export function grass(scene:T.Scene,sites:Site[],canvas?:HTMLCanvasElement,soil?:{uRut:{value:T.DataTexture},uRutWin:{value:T.Vector4},uPatch:{value:T.Vector4}},built?:(x:number,z:number)=>boolean){
 const solid=sites.flatMap(s=>s.solid&&s.solid.kind!=='tree'?[s.solid]:[])
 // Coarse 32 m buckets keep the per-tuft overlap test local on the 2 km map.
 const buckets=new Map<string,typeof solid>(),B=32
 for(const b of solid){
  const r=Math.max(b.w,b.d)/2+3
  for(let i=Math.floor((b.x-r)/B);i<=Math.floor((b.x+r)/B);i++)for(let j=Math.floor((b.z-r)/B);j<=Math.floor((b.z+r)/B);j++){
   const k=i+','+j;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k)!.push(b)
  }
 }
 // Floors and forecourts: turned rectangles, in the same kind of buckets.
 const bare=new Map<string,{x:number,z:number,c:number,s:number,w:number,d:number}[]>()
 for(const a of [...lots.map(l=>({...l,w:l.w+.6,d:l.d+.6})),...aprons]){
  const o={x:a.x,z:a.z,c:Math.cos(a.yaw),s:Math.sin(a.yaw),w:a.w/2,d:a.d/2},r=Math.hypot(o.w,o.d)
  for(let i=Math.floor((a.x-r)/B);i<=Math.floor((a.x+r)/B);i++)for(let j=Math.floor((a.z-r)/B);j<=Math.floor((a.z+r)/B);j++){
   const k=i+','+j;if(!bare.has(k))bare.set(k,[]);bare.get(k)!.push(o)
  }
 }
 const worn=(x:number,z:number)=>(bare.get(Math.floor(x/B)+','+Math.floor(z/B))??[]).some(o=>{
  const dx=x-o.x,dz=z-o.z,u=Math.abs(dx*o.c-dz*o.s)-o.w,v=Math.abs(dx*o.s+dz*o.c)-o.d
  // A ragged edge: a few tufts reach into the gravel.
  return Math.max(u,v)<Math.sin(x*3.1+z*1.7)*.35
 })
 const blocked=(x:number,z:number)=>worn(x,z)||!!built?.(x,z)||(buckets.get(Math.floor(x/B)+','+Math.floor(z/B))??[]).some(b=>{
  const pad=b.kind==='station'?2.8:.45
  return Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad
 })
 const uniforms={uTime:{value:0},uCar:{value:new T.Vector3(1e4,0,1e4)},uFade:{value:new T.Vector2(meadow.fadeFrom,meadow.radius-4)}}
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms,soil)
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
${soil?RUT_GLSL:'float rutDepth(vec2 p){return 0.;}'}
attribute float lift,rank;
attribute vec2 side;
uniform float uTime;
${WIND_GLSL}
uniform vec3 uCar;
uniform vec2 uFade;`).replace('#include <beginnormal_vertex>',`// Up-facing normals light the blades like the ground they grow from.
vec3 objectNormal=vec3(0.,1.,0.);`).replace('#include <begin_vertex>',`#include <begin_vertex>
{
 vec2 p=transformed.xz;
 // Blades shrink into the ground before the chunk edge, so chunks never pop.
 float away=distance(p,cameraPosition.xz);
 float keep=1.-.8*clamp((away-9.)/34.,0.,1.);
 float fade=(1.0-smoothstep(uFade.x,uFade.y,away))*(1.-smoothstep(keep*.8,keep,rank)*step(keep,.999));
 transformed.xz+=side*min(3.,1.35/keep)*step(.001,fade);
 vec2 fromCar=p-uCar.xz;
 float press=smoothstep(1.4,2.7,length(fromCar));
 float rut=rutDepth(p);
 float k=fade*mix(.2,1.0,press)*(1.-.87*smoothstep(.004,.031,rut));
 transformed.y-=rut;
 // The field bows as a gust runs over it, and the bowed blades catch the light: the waves you see
 // crossing a meadow.
 float g=windGust(p,uTime),bow=.1+.62*g+.13*(.3+g)*sin(uTime*3.4+p.x*1.9+p.y*2.7);
 transformed.y-=lift*(1.0-k*(1.-.42*bow*bow));
 transformed.xz+=lift*k*(vec2(.872,.49)*bow+vec2(-.49,.872)*.09*sin(uTime*5.9+p.x*4.1+p.y*3.3));
 vColor.rgb*=.93+(.1+.22*step(.001,lift))*g;
 transformed.xz+=normalize(fromCar+1e-4)*lift*.55*(1.0-press)*fade;
}`)
  // Both faces keep the up normal, so a blade seen from behind is lit like its front.
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',leafLight.replace('mu*mu*.5','mu*mu*.3')).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
 }
 const chunks=new Map<string,T.Mesh>()
 let tufts=0,told=-1
 const jumped=new T.Vector3(1e6,0,0)
 let job:{i:number,j:number,it:ReturnType<typeof buildChunk>}|null=null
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
   const finish=(i:number,j:number,g:T.BufferGeometry)=>{
    const m=new T.Mesh(g,material)
    m.name='grass';m.receiveShadow=true;m.matrixAutoUpdate=false
    tufts+=g.getAttribute('position').count/(3*meadow.blades)
    chunks.set(key(i,j),m);scene.add(m)
   }
   // A jump (respawn, travel) leaves no grass in reach: start over as on the first frame.
   const jump=jumped.distanceToSquared(cam.position)>90*90
   jumped.copy(cam.position)
   if(jump){
    job=null
    // First frame, behind the loading screen: fill the whole meadow at once.
    for(const [,i,j] of wanted){
     const it=buildChunk(i,j,blocked);let s=it.next()
     while(!s.done)s=it.next()
     finish(i,j,s.value)
    }
   }else{
    // One chunk is always in the making, a slice per frame, so driving never waits for grass.
    const t0=performance.now()
    while(performance.now()-t0<meadow.budgetMs){
     if(!job){
      const w=wanted.find(([,i,j])=>!chunks.has(key(i,j)))
      if(!w)break
      job={i:w[1],j:w[2],it:buildChunk(w[1],w[2],blocked)}
     }
     const s=job.it.next()
     if(s.done){finish(job.i,job.j,s.value);job=null}
    }
   }
   const drop2=(r+2*c)**2
   for(const [k,m] of chunks){
    const [i,j]=k.split(',').map(Number)
    const dx=(i+.5)*c-cam.position.x,dz=(j+.5)*c-cam.position.z
    if(dx*dx+dz*dz>drop2){
     tufts-=m.geometry.getAttribute('position').count/(3*meadow.blades)
     m.removeFromParent();m.geometry.dispose();chunks.delete(k)
     continue
    }
    // Ranks are sorted, so the tail that is thinned away at the nearest corner is not drawn at all.
    const near=Math.max(0,Math.sqrt(dx*dx+dz*dz)-c*.71),count=m.geometry.getAttribute('position').count,V=meadow.blades*3
    m.visible=near<meadow.radius
    m.geometry.setDrawRange(0,Math.ceil(count/V*thin(near))*V)
   }
   if(canvas&&told!==tufts)canvas.dataset.grass=String(told=tufts)
  },
  /** Something was built or taken down there: the turf around it grows anew. */
  redo(x:number,z:number,r:number){
   const c=meadow.chunk
   for(let i=Math.floor((x-r)/c);i<=Math.floor((x+r)/c);i++)for(let j=Math.floor((z-r)/c);j<=Math.floor((z+r)/c);j++){
    const k=key(i,j),old=chunks.get(k);if(job?.i===i&&job.j===j)job=null
    if(!old)continue
    const it=buildChunk(i,j,blocked);let s=it.next();while(!s.done)s=it.next()
    tufts+=(s.value.getAttribute('position').count-old.geometry.getAttribute('position').count)/(3*meadow.blades);old.geometry.dispose();old.geometry=s.value
   }
  },
  dispose(){
   for(const m of chunks.values()){m.removeFromParent();m.geometry.dispose()}
   chunks.clear();material.dispose()
  }
 }
}
