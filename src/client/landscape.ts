import {retry} from './retry.ts'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {SIZE} from '../world.ts'
import {type Site} from '../valley.ts'
import {sharpen} from './quality.ts'
import {procedural} from './procedural.ts'
import {dissolve,dissolveDepth,eye,type Band} from './fade.ts'

// Draw distances tuned to the valley's GTA-style atmospheric fog wall:
// nearby & mid-ground scenery stays 100% solid, dissolving only deep inside the mist.
export const reachBase={building:260,tall:215,medium:135,small:85}
// Live values: view.ts scales the base distances by the quality preset before scenery() runs.
export const reach={...reachBase,fade:.18,blend:8}
const CELL=64
// Cell offsets ordered by the closest any point of the cell can be to the camera.
const cells:[number,number,number][]=[]
for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++)cells.push([x,z,CELL*Math.hypot(Math.max(0,Math.abs(x)-1),Math.max(0,Math.abs(z)-1))])
cells.sort((a,b)=>a[2]-b[2])
const cellKey=(cx:number,cz:number)=>(cx+512)*1024+(cz+512)

type Batch={
 model:T.InstancedMesh
 grid:Map<number,Site[]>
 from:number
 to:number
 maxCap:number
}

export function terrainUV(g:T.BufferGeometry){
 const p=g.getAttribute('position'),uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/SIZE+.5;uv[i*2+1]=p.getZ(i)/SIZE+.5}
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
}
export function scenery(scene:T.Scene,sites:Site[],canvas:HTMLCanvasElement){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const batches:Batch[]=[]
 const ids=[...new Set(sites.map(s=>s.id))]
 const obj=new T.Object3D(),tint=new T.Color(),frustum=new T.Frustum(),projection=new T.Matrix4(),sphere=new T.Sphere()
 const placeholders=new Map<Site,T.Mesh>()
 const box=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({color:0x937859})
 for(const s of sites)if(s.solid&&s.solid.kind==='station'){
  const b=s.solid,m=new T.Mesh(box,mat)
  m.position.set(b.x,b.y,b.z);m.scale.set(b.w,b.h,b.d)
  placeholders.set(s,m);scene.add(m)
 }
 const dispose=new Set<{dispose():void}>()
 let closed=false,loaded=0,errors=0,last=-1,dirty=true
 const lastCamPos=new T.Vector3(1e9,0,1e9),lastCamDir=new T.Vector3(0,0,1),camDir=new T.Vector3()
 canvas.dataset.scenery='loading'
 async function worker(){
  while(!closed&&ids.length){
   const id=ids.shift()!
   try{
    // Procedural props are built in code, already normalised, all parts in LOD 0.
    const proc=procedural[id]
    const meshes:T.Mesh[]=[]
    if(proc)meshes.push(...proc())
    else{
     const gltf=await retry(()=>loader.loadAsync('/valley/'+id+'.glb'))
     sharpen(gltf.scene)
     gltf.scene.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)})
    }
    if(!meshes.length)throw Error('No mesh')
    const items=sites.filter(s=>s.id===id)
    const grid=new Map<number,Site[]>()
    for(const s of items){
     const k=cellKey(Math.floor(s.x/CELL),Math.floor(s.z/CELL))
     let list=grid.get(k)
     if(!list){list=[];grid.set(k,list)}
     list.push(s)
    }
    const building=items[0].solid?.kind==='station'
    const end=building?reach.building:items[0].h>5?reach.tall:items[0].h>1?reach.medium:reach.small
    const lods=!proc&&meshes.length>1
    const split=lods?(items[0].h>5?56:items[0].h>1?52:38):end
    const fadeFrom=end*(1-reach.fade),b=reach.blend
    const hasTint=items.some(s=>s.tint!==undefined)
    let full:T.InstancedMesh|undefined,fullBand:Band|undefined
    for(const [i,m] of meshes.entries()){
     const g=m.geometry,source=m.material as T.MeshStandardMaterial
     const textures=Object.values(source).filter(t=>t instanceof T.Texture)
     if(closed){[g,source,...textures].forEach(t=>t.dispose());continue}
     const far=lods&&i>0
     const band:Band=far
      ?{inFrom:split-b,inTo:split+b,outFrom:fadeFrom,outTo:end,invert:true,final:true}
      :{inFrom:-2,inTo:-1,outFrom:lods?split-b:fadeFrom,outTo:lods?split+b:end,invert:false,final:!lods}
     // Lambert instead of PBR: foliage is mostly overdraw, and its gloss is invisible.
     const lit=new T.MeshLambertMaterial({map:source.map,color:source.color,vertexColors:source.vertexColors,
      side:source.side,alphaTest:source.alphaTest,transparent:source.transparent,flatShading:source.flatShading,
      emissive:source.emissive,emissiveMap:source.emissiveMap,emissiveIntensity:source.emissiveIntensity,
      normalMap:building?source.normalMap:null})
     lit.name=source.name
     const material=dissolve(lit,band),depth=dissolveDepth(band,material)
     source.dispose()
     for(const t of [g,material,depth,...textures])dispose.add(t)
     if(!proc){
      g.computeBoundingBox()
      const center=g.boundingBox!.getCenter(new T.Vector3()),size=g.boundingBox!.getSize(new T.Vector3())
      g.translate(-center.x,-g.boundingBox!.min.y,-center.z)
      g.scale(1/size.x,1/size.y,1/size.z)
     }
     // Cap GPU instance buffer to local draw-radius budget instead of full 2km map count.
     const maxCap=Math.min(items.length,far?3200:building?140:1600)
     const inst=new T.InstancedMesh(g,material,maxCap)
     inst.name=id+'-'+i;inst.count=0;inst.frustumCulled=false
     inst.castShadow=(i===0||!!proc)&&(building||items[0].h>3)
     // A tree's shadow shows only its outline: near trees cast the light model instead of the full one.
     if(lods&&!building&&inst.castShadow){inst.castShadow=false;full=inst;fullBand=band}
     else if(far&&full&&i===1){
      const caster=new T.InstancedMesh(g,material,1),near=full,shade=dissolveDepth(fullBand!,material)
      caster.instanceMatrix=near.instanceMatrix
      caster.name=id+'-shadow';caster.count=0;caster.frustumCulled=false;caster.castShadow=true;caster.customDepthMaterial=shade
      // Empty in the colour pass, so it costs nothing there.
      caster.onBeforeShadow=()=>{caster.count=near.count}
      caster.onAfterShadow=()=>{caster.count=0}
      dispose.add(shade);scene.add(caster)
     }
     inst.customDepthMaterial=depth
     inst.receiveShadow=true;inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
     if(hasTint){inst.setColorAt(0,tint.setHex(0xffffff));inst.instanceColor!.setUsage(T.DynamicDrawUsage)}
     scene.add(inst);batches.push({model:inst,grid,from:far?split-b:0,to:far||!lods?end:split+b,maxCap})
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
   // The dissolve shader reads the eye every frame; instance lists refresh only when camera moves/turns.
   eye.value.copy(cam.position)
   const now=performance.now()
   if(!dirty){
    cam.getWorldDirection(camDir)
    // A fast turn refreshes at once, so scenery never lags behind the view.
    if(now-last<140&&camDir.dot(lastCamDir)>.97)return
    if(cam.position.distanceToSquared(lastCamPos)<9&&camDir.dot(lastCamDir)>.992)return
   }else{
    cam.getWorldDirection(camDir)
   }
   last=now;dirty=false;lastCamPos.copy(cam.position);lastCamDir.copy(camDir)
   cam.updateMatrixWorld()
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const camX=cam.position.x,camZ=cam.position.z
   const baseCx=Math.floor(camX/CELL),baseCz=Math.floor(camZ/CELL)
   for(const {model,grid,from,to,maxCap} of batches){
    let n=0
    const colored=!!model.instanceColor
    const min2=Math.max(0,from-2)**2,max2=(to+2)**2
    // Nearest cells first: when the instance cap is reached, only the farthest props drop out.
    outer: for(const [ox,oz,near] of cells){
     if(near>to+2)break
     {
      const cell=grid.get(cellKey(baseCx+ox,baseCz+oz))
      if(!cell)continue
      for(let k=0;k<cell.length;k++){
       const s=cell[k]
       const dx=camX-s.x,dz=camZ-s.z,d2=dx*dx+dz*dz
       if(d2>max2||d2<min2)continue
       if(d2>900){
        sphere.center.set(s.x,s.y+s.h*.5,s.z)
        sphere.radius=Math.max(s.w,s.d,s.h)+6
        if(!frustum.intersectsSphere(sphere))continue
       }
       obj.position.set(s.x,s.y,s.z);obj.rotation.y=s.yaw;obj.scale.set(s.w,s.h,s.d)
       obj.updateMatrix();model.setMatrixAt(n,obj.matrix)
       if(colored)model.setColorAt(n,tint.setHex(s.tint??0xffffff))
       if(++n>=maxCap){canvas.dataset.capped=model.name;break outer}
      }
     }
    }
    model.count=n;model.visible=n>0
    if(n>0){
     model.instanceMatrix.clearUpdateRanges()
     model.instanceMatrix.addUpdateRange(0,n*16)
     model.instanceMatrix.needsUpdate=true
     if(colored&&model.instanceColor){
      model.instanceColor.clearUpdateRanges()
      model.instanceColor.addUpdateRange(0,n*3)
      model.instanceColor.needsUpdate=true
     }
    }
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
