import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {SIZE} from '../world.ts'
import {type Site} from '../valley.ts'
import {dissolve,dissolveDepth,eye,type Band} from './fade.ts'

// Draw distances for scenery. Objects dissolve over the last `fade` share of their
// reach and near/distant LODs crossfade over `blend` metres either side of the split.
export const reach={building:300,tall:265,medium:195,small:145,fade:.24,blend:12}

export function terrainUV(g:T.BufferGeometry){
 const p=g.getAttribute('position'),uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/SIZE+.5;uv[i*2+1]=p.getZ(i)/SIZE+.5}
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
}
export function scenery(scene:T.Scene,sites:Site[],canvas:HTMLCanvasElement){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const batches:{model:T.InstancedMesh,items:Site[],from:number,to:number}[]=[]
 const ids=[...new Set(sites.map(s=>s.id))]
 const obj=new T.Object3D(),tint=new T.Color(),frustum=new T.Frustum(),projection=new T.Matrix4(),sphere=new T.Sphere()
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
     if(items.some(s=>s.tint!==undefined)){inst.setColorAt(0,tint.setHex(0xffffff));inst.instanceColor!.setUsage(T.DynamicDrawUsage)}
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
    const colored=!!model.instanceColor
    for(const s of items){
     const dist=Math.hypot(cam.position.x-s.x,cam.position.z-s.z)
     // Small margin: lists refresh every 45 ms, the fade itself is evaluated per frame.
     if(dist>to+2||dist<from-2)continue
     sphere.center.set(s.x,s.y+s.h/2,s.z)
     sphere.radius=Math.max(s.w,s.d,s.h)+2
     if(dist>30&&!frustum.intersectsSphere(sphere))continue
     obj.position.set(s.x,s.y,s.z);obj.rotation.y=s.yaw;obj.scale.set(s.w,s.h,s.d)
     obj.updateMatrix();model.setMatrixAt(n,obj.matrix)
     if(colored)model.setColorAt(n,tint.setHex(s.tint??0xffffff))
     n++
    }
    model.count=n;model.visible=n>0;model.instanceMatrix.needsUpdate=true
    if(colored&&model.instanceColor)model.instanceColor.needsUpdate=true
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
