import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {SIZE,seedRandom} from '../world.ts'
import {distances,valleySurface,type Site} from '../valley.ts'
import {dissolve,dissolveDepth,eye,type Band} from './fade.ts'

// Draw distances for scenery. Objects dissolve over the last `fade` share of their
// reach and near/distant LODs crossfade over `blend` metres either side of the split.
export const reach={building:280,tall:235,medium:165,small:115,fade:.24,blend:12}

export function terrainUV(g:T.BufferGeometry){
 const p=g.getAttribute('position'),uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/SIZE+.5;uv[i*2+1]=p.getZ(i)/SIZE+.5}
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
}
export function paint(sites:Site[],anisotropy=16){
 const n=2048,c=document.createElement('canvas')
 c.width=c.height=n
 const ctx=c.getContext('2d')!,pixels=ctx.createImageData(n,n),data=pixels.data,rng=seedRandom(219)
 const colors={asphalt:0x62615b,gravel:0xbda582,dirt:0xb38a5e,mud:0x76553c,water:0x72897b,grass:0x839753,rock:0x8a8775}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i/n-.5)*SIZE,z=(.5-j/n)*SIZE,d=distances(x,z)
  const type=valleySurface(x,z)
  const k=(j*n+i)*4
  let rgb=colors[type],v=(rng()-.5)*14
  if(type==='grass'){
   v+=10*Math.cos(z*.31+x*.15)+6*Math.sin(x*.73-z*.29)+5*Math.sin(z*.83)
   if(d.min<4.95+rng()*.35)rgb=0xae995f
  }else if(type==='asphalt'){
   if(d.spine<.10&&Math.abs(z%6)<3&&d.ring>6&&d.farm>5&&d.shore>5)rgb=0xe3c985
   if(Math.abs(d.spine-4)<.14&&d.farm>5&&d.ring>6&&d.shore>5)rgb=0xe5dfbe
  }else if(Math.abs(d.min-1)<.4)v-=12
  data[k]=(rgb>>16)+v;data[k+1]=((rgb>>8)&255)+v;data[k+2]=(rgb&255)+v;data[k+3]=255
 }
 ctx.putImageData(pixels,0,0)
 ctx.translate(n/2,n/2);ctx.scale(n/SIZE,-n/SIZE)
 for(const s of sites)if(s.solid?.kind==='station'){
  ctx.save();ctx.translate(s.x,s.z);ctx.rotate(-s.yaw)
  ctx.fillStyle='#a8936d';ctx.beginPath();ctx.roundRect(-s.w/2-1,-s.d/2-1,s.w+2,s.d+3,1);ctx.fill()
  ctx.fillRect(-1.6,0,3.2,s.d/2+4.4);ctx.restore()
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.max(4,anisotropy)
 return tex
}

export function scenery(scene:T.Scene,sites:Site[],canvas:HTMLCanvasElement){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const batches:{model:T.InstancedMesh,items:Site[],from:number,to:number}[]=[]
 const ids=[...new Set(sites.map(s=>s.id))]
 const obj=new T.Object3D(),frustum=new T.Frustum(),projection=new T.Matrix4(),sphere=new T.Sphere()
 const placeholders=new Map<Site,T.Mesh>()
 const box=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({color:0x937859})
 for(const s of sites)if(s.solid){
  const b=s.solid,m=new T.Mesh(box,mat)
  m.position.set(b.x,b.y,b.z);m.scale.set(b.w,b.h,b.d)
  placeholders.set(s,m);scene.add(m)
 }
 const dispose=new Set<{dispose():void}>()
 let closed=false,loaded=0,errors=0,last=-1,dirty=true
 canvas.dataset.scenery='loading'
 async function worker(){
  while(!closed&&ids.length){
   const id=ids.shift()!
   try{
    const gltf=await loader.loadAsync('/valley/'+id+'.glb')
    const meshes:T.Mesh[]=[]
    gltf.scene.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)})
    if(!meshes.length)throw Error('No mesh')
    const items=sites.filter(s=>s.id===id)
    const building=items[0].solid?.kind==='station'
    const end=building?reach.building:items[0].h>5?reach.tall:items[0].h>1?reach.medium:reach.small
    const lods=meshes.length>1
    const split=lods?(items[0].h>5?95:items[0].h>1?68:52):end
    const fadeFrom=end*(1-reach.fade),b=reach.blend
    for(const [i,m] of meshes.entries()){
     const g=m.geometry,source=m.material as T.MeshStandardMaterial
     const textures=Object.values(source).filter(t=>t instanceof T.Texture)
     if(closed){[g,source,...textures].forEach(t=>t.dispose());continue}
     const far=i>0
     const band:Band=far
      ?{inFrom:split-b,inTo:split+b,outFrom:fadeFrom,outTo:end,invert:true}
      :{inFrom:-2,inTo:-1,outFrom:lods?split-b:fadeFrom,outTo:lods?split+b:end,invert:false}
     const material=dissolve(source.clone(),band),depth=dissolveDepth(band)
     source.dispose()
     for(const t of [g,material,depth,...textures])dispose.add(t)
     g.computeBoundingBox()
     const center=g.boundingBox!.getCenter(new T.Vector3()),size=g.boundingBox!.getSize(new T.Vector3())
     g.translate(-center.x,-g.boundingBox!.min.y,-center.z)
     g.scale(1/size.x,1/size.y,1/size.z)
     const inst=new T.InstancedMesh(g,material,items.length)
     inst.name=id+'-'+i;inst.count=0;inst.frustumCulled=false
     inst.castShadow=i===0&&(building||items[0].h>2)
     inst.customDepthMaterial=depth
     inst.receiveShadow=true;inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
     scene.add(inst);batches.push({model:inst,items,from:far?split-b:0,to:far||!lods?end:split+b})
    }
    if(closed)return
    for(const s of items)placeholders.get(s)?.removeFromParent()
    canvas.dataset.models=String(++loaded);dirty=true
   }catch(e){errors++;console.warn('Valley model',id,e)}
  }
 }
 const ready=Promise.all(Array.from({length:4},worker)).then(()=>{if(!closed)canvas.dataset.scenery=errors?'partial':'ready'})
 return {
  ready,
  update(cam:T.PerspectiveCamera){
   // The dissolve shader reads the eye every frame; instance lists refresh less often.
   eye.value.copy(cam.position)
   const now=performance.now()
   if(!dirty&&now-last<45)return
   last=now;dirty=false
   cam.updateMatrixWorld()
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   for(const {model,items,from,to} of batches){
    let n=0
    for(const s of items){
     const dist=Math.hypot(cam.position.x-s.x,cam.position.z-s.z)
     // Small margin: lists refresh every 45 ms, the fade itself is evaluated per frame.
     if(dist>to+2||dist<from-2)continue
     sphere.center.set(s.x,s.y+s.h/2,s.z)
     sphere.radius=Math.max(s.w,s.d,s.h)+2
     if(dist>30&&!frustum.intersectsSphere(sphere))continue
     obj.position.set(s.x,s.y,s.z);obj.rotation.y=s.yaw;obj.scale.set(s.w,s.h,s.d)
     obj.updateMatrix();model.setMatrixAt(n++,obj.matrix)
    }
    model.count=n;model.visible=n>0;model.instanceMatrix.needsUpdate=true
   }
  },
  dispose(){
   closed=true
   for(const m of placeholders.values())m.removeFromParent()
   box.dispose();mat.dispose()
   for(const b of batches){b.model.removeFromParent();b.model.dispose()}
   dispose.forEach(t=>t.dispose())
  }
 }
}
