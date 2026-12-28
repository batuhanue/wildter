import {retry} from './retry.ts'
import * as T from 'three'
import {tone} from './tone.ts'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {SIZE} from '../world.ts'
import {type Site} from '../valley.ts'
import {sharpen} from './quality.ts'
import {COVER,COVER_CELL,plantCell} from '../cover.ts'
import {RACKS,thinRack} from './rackLogs.ts'
import {procedural} from './procedural.ts'
import {mapTree} from './mapTrees.ts'
import {WIND_TURN} from './air.ts'
import {boughs} from './treeWind.ts'
import {dissolve,dissolveDepth,eye,gust,type Band,type Look} from './fade.ts'

// Draw distances tuned to the valley's GTA-style atmospheric fog wall:
// nearby & mid-ground scenery stays 100% solid, dissolving only deep inside the mist.
export const reachBase={building:260,tall:215,medium:135,small:85}
// Live values: view.ts scales the base distances by the quality preset before scenery() runs.
export const reach={...reachBase,fade:.18,blend:8}
const CELL=64
// Cell offsets ordered by the closest any point of the cell can be to the camera.
const ring=(cell:number,n:number)=>{
 const out:[number,number,number][]=[]
 for(let x=-n;x<=n;x++)for(let z=-n;z<=n;z++)out.push([x,z,cell*Math.hypot(Math.max(0,Math.abs(x)-1),Math.max(0,Math.abs(z)-1))])
 return out.sort((a,b)=>a[2]-b[2])
}
const cells=ring(CELL,10),coverCells=ring(COVER_CELL,6)
export const TREE=new Set(['spruce','fir','scots_pine','larch','birch','birch_bent','oak'])
// Low things that still need their shadow: the camp is looked at from close by.
const CAMP=new Set(['camp_tent','tent_gear','backpack','camp_fire','log_seat','log_stack','chop_block','camp_table','lantern_post','smoke_rack','smoke_rack_full','water_barrel','camp_awning','camp_sign'])
const STONE=new Set(['mossy_rock','pebble','boulder','fallen_log','tree_stump'])
const cellKey=(cx:number,cz:number)=>(cx+512)*1024+(cz+512)

type Batch={
 model:T.InstancedMesh
 grid:Map<number,Cell>
 cover:boolean
 id:string
 from:number
 to:number
 maxCap:number
 /** What stands at each place of the instance list now, so only what changed is written and uploaded. */
 drawn:(Site|undefined)[]
 /** The same thing drawn at any distance, for the map. */
 always():T.InstancedMesh
 high:number
}
/** The things of one square of ground. `made` is worked out once: their matrices and colours, a sphere round them all. */
type Cell=Site[]&{made?:Made}
type Made={count:number,matrix:Float32Array,color:Float32Array,x:number,y:number,z:number,r:number}

/** Marks items from `from` up to `to` for upload; what an earlier frame marked but never drew stays marked. */
export function markRange(a:T.BufferAttribute,from:number,to:number){
 const size=a.itemSize;let lo=from*size,hi=to*size
 for(const u of a.updateRanges){lo=Math.min(lo,u.start);hi=Math.max(hi,u.start+u.count)}
 if(hi<=lo)return
 a.clearUpdateRanges();a.addUpdateRange(lo,hi-lo);a.needsUpdate=true
}
export function terrainUV(g:T.BufferGeometry){
 const p=g.getAttribute('position'),uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/SIZE+.5;uv[i*2+1]=p.getZ(i)/SIZE+.5}
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
}
// Models with loose cloth, and packed houses whose panes are told by colour (fade.ts).
const PAINTED=new Set(['parked_car','car_hatch','car_pickup','tractor','container','shed']),CLOTH=new Set(['stall','stall_green','stall_yellow','parasol','flagpole','clothesline','camp_awning']),GLAZED=new Set(['green_cabin','wooden_cabin','stone_house','market','repair_shop'])
// How far a plant bows: grass and flowers with every gust, woody bushes hardly.
const LIMP:Record<string,number>={heather:.13,berry_bush:.13,fern_plant:.26,tall_grass:.4,grass_clump:.32,cattail_reeds:.22,sapling:.1}
export function scenery(scene:T.Scene,sites:Site[],canvas:HTMLCanvasElement,missing:(id:string,x:number,z:number)=>boolean=()=>false){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const batches:Batch[]=[],grids=new Map<string,Map<number,Cell>>()
 // Stones of the undergrowth that were set down somewhere else: kept through replanting.
 const extra=new Map<string,Site[]>()
 const byId=new Map<string,Site[]>()
 for(const s of sites){const l=byId.get(s.id);if(l)l.push(s);else byId.set(s.id,[s])}
 // Undergrowth cells, planted as the camera reaches them (cover.ts) and dropped far behind it.
 const cover=new Map<string,Map<number,Cell>>(COVER.map(id=>[id,new Map()])),planted=new Map<number,[number,number]>()
 const coverReach=Math.min(110,reach.small)
 let sowing:{cx:number,cz:number,it:ReturnType<typeof plantCell>}|null=null
 /** Works on the cell in hand (or cx, cz) until it is done or the time is up. */
 function plant(cx:number,cz:number,budget:number){
  sowing??={cx,cz,it:plantCell(cx,cz)}
  const t0=performance.now()
  for(;;){
   const s=sowing.it.next()
   if(s.done){
    const k=cellKey(sowing.cx,sowing.cz)
    planted.set(k,[sowing.cx,sowing.cz]);sowing=null
    for(const [id,l] of extra)for(const p of l)if(cellKey(Math.floor(p.x/COVER_CELL),Math.floor(p.z/COVER_CELL))===k){const g=cover.get(id)!,q=g.get(k);if(q)q.push(p);else g.set(k,[p])}
    for(const p of s.value){if(missing(p.id,p.x,p.z))continue;const g=cover.get(p.id)!,l=g.get(k);if(l)l.push(p);else g.set(k,[p])}
    return true
   }
   if(performance.now()-t0>budget)return false
  }
 }
 // What is behind the barn doors is built with the rest, so that opening one makes nothing new.
 const ids=[...byId.keys(),...COVER,...byId.has('barn_door')?['barn_inside']:[]]
 /** `slack` is what the view test below adds round a single thing. */
 function made(l:Cell,slack:number):Made{
  if(l.made?.count===l.length)return l.made
  const matrix=new Float32Array(l.length*16),color=new Float32Array(l.length*3),box=new T.Box3(),c=new T.Vector3()
  l.forEach((s,i)=>{
   obj.position.set(s.x,s.y,s.z);obj.rotation.set(0,s.yaw,s.tilt??0,'YXZ');obj.scale.set(s.w,s.h,s.d)
   obj.updateMatrix();obj.matrix.toArray(matrix,i*16);tint.setHex(s.tint??0xffffff).toArray(color,i*3)
   box.expandByPoint(c.set(s.x,s.y+s.h*.5,s.z))
  })
  box.getCenter(c);let r=0
  for(const s of l)r=Math.max(r,Math.hypot(s.x-c.x,s.y+s.h*.5-c.y,s.z-c.z)+Math.max(s.w,s.d,s.h)+slack)
  return l.made={count:l.length,matrix,color,x:c.x,y:c.y,z:c.z,r:r+.5}
 }
 const obj=new T.Object3D(),tint=new T.Color(),frustum=new T.Frustum(),projection=new T.Matrix4(),sphere=new T.Sphere()
 const placeholders=new Map<Site,T.Mesh>()
 const box=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({color:0x937859})
 for(const s of sites)if(s.solid&&s.solid.kind==='station'){
  const b=s.solid,m=new T.Mesh(box,mat)
  m.position.set(b.x,b.y,b.z);m.scale.set(b.w,b.h,b.d)
  placeholders.set(s,m);scene.add(m)
 }
 const dispose=new Set<{dispose():void}>()
 const craft=new T.TextureLoader().load('/art/craft.png')
 craft.flipY=false
 dispose.add(craft)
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
     const rack=RACKS.includes(id),gltf=await retry(()=>loader.loadAsync('/valley/'+(rack?'wood_rack':id)+'.glb'))
     sharpen(gltf.scene)
     gltf.scene.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)})
    }
    if(!meshes.length)throw Error('No mesh')
    const under=cover.get(id),items=byId.get(id)??[],tree=TREE.has(id),high=items[0]?.h??1.8
    const grid=under??new Map<number,Cell>();grids.set(id,grid)
    for(const s of items){
     const k=cellKey(Math.floor(s.x/CELL),Math.floor(s.z/CELL))
     let list=grid.get(k)
     if(!list){list=[];grid.set(k,list)}
     list.push(s)
    }
    const building=items[0]?.solid?.kind==='station'||id.startsWith('barn_')
    const end=under?coverReach*(id==='turf'?.5:id==='bell_spikes'||id==='berry_bush'||id==='sapling'||id==='arnica'?1:.8):building?reach.building:tree?reach.tall:high>5?reach.tall:high>1?reach.medium:reach.small
    const lods=meshes.length>1
    const split=lods?(under?17:tree?44:high>1?52:38):end
    const fadeFrom=end*(1-reach.fade),b=under?3:reach.blend
    const look:Look=tree?{sway:.017,facet:.3}:STONE.has(id)?{facet:.75}:under||id==='cattail_reeds'?{sway:LIMP[id]??.24,facet:.25}:CLOTH.has(id)?{cloth:true}:building&&procedural[id]?{panes:'mark'}:GLAZED.has(id)?{panes:'map'}:PAINTED.has(id)?{paint:true}:{}
    const hasTint=!!under||items.some(s=>s.tint!==undefined)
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
     const lit=new T.MeshLambertMaterial({map:source.map,color:tone(id,source.color),vertexColors:source.vertexColors,
      side:source.side,alphaTest:source.alphaTest,transparent:source.transparent,flatShading:source.flatShading,
      emissive:source.emissive,emissiveMap:source.emissiveMap,emissiveIntensity:source.emissiveIntensity,
      normalMap:building?source.normalMap:null})
     lit.name=source.name
     const material=dissolve(lit,band,!far&&look.panes==='mark'?{...look,craft}:look),depth=dissolveDepth(band,material,look)
     source.dispose()
     for(const t of [g,material,depth,...textures])dispose.add(t)
     if(!proc){
      g.computeBoundingBox()
      const rack=RACKS.includes(id)
      const center=g.boundingBox!.getCenter(new T.Vector3()),size=g.boundingBox!.getSize(new T.Vector3())
      if(rack)thinRack(g,Number(id.slice(10)))
      g.translate(-center.x,-(center.y-size.y/2),-center.z)
      g.scale(1/size.x,1/size.y,1/size.z)
     }
     if(tree)boughs(g)
     // Cap GPU instance buffer to local draw-radius budget instead of full 2km map count.
     const maxCap=under?(far||!!proc?3600:900):Math.min(items.length+64,far?3200:building?140:1600)
     const inst=new T.InstancedMesh(g,material,maxCap)
     inst.name=id+'-'+i+(far?'-far':'');inst.count=0;inst.frustumCulled=false
     // What stands near is drawn first, so the depth test throws out what it hides further off.
     if(far)inst.renderOrder=.4
     inst.castShadow=!under&&(i===0||!!proc)&&(building||tree||high>3||CAMP.has(id))
     // A tree's shadow shows only its outline: near trees cast the light model instead of the full one.
     if(lods&&!building&&inst.castShadow){inst.castShadow=false;full=inst;fullBand=band}
     else if(far&&full&&i===1){
      const caster=new T.InstancedMesh(g,material,1),near=full,shade=dissolveDepth(fullBand!,material,look)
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
     const always=()=>{
      // Same shaders as in the game, so opening the map compiles nothing new.
      const wide:Band={inFrom:-2,inTo:-1,outFrom:1e8,outTo:2e8,invert:false,final:band.final}
      const face=dissolve(lit.clone(),wide,look),shade=dissolveDepth(wide,material,look);dispose.add(face).add(shade)
      const m=new T.InstancedMesh(g,face,items.length+64)
      m.name=id+'-map';m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=building||tree||high>1;m.customDepthMaterial=shade
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if(hasTint)m.setColorAt(0,tint.setHex(0xffffff))
      return m
     }
     scene.add(inst);batches.push({model:inst,id,grid,cover:!!under,from:far?split-b:0,to:far||!lods?end:split+b,maxCap,drawn:[],always,high:building?1e3:high})
    }
    if(closed)return
    for(const s of late.get(id)??[])push(grid,s,CELL)
    late.delete(id)
    for(const s of items)placeholders.get(s)?.removeFromParent()
    canvas.dataset.models=String(++loaded);dirty=true
   }catch(e){errors++;console.warn('Valley model',id,e)}
  }
 }
 // Things put down before their model was in.
 const late=new Map<string,Site[]>()
 const push=(g:Map<number,Cell>,s:Site,size:number)=>{const k=cellKey(Math.floor(s.x/size),Math.floor(s.z/size)),l=g.get(k);if(l){l.push(s);l.made=undefined}else g.set(k,[s])}
 const drop=(g:Map<number,Cell>|undefined,s:Site,size:number)=>{const l=g?.get(cellKey(Math.floor(s.x/size),Math.floor(s.z/size))),i=l?.indexOf(s)??-1;if(i>=0){l!.splice(i,1);l!.made=undefined}}
 const wanted=new Set(ids)
 // The map's own copies: the lightest model of everything that stands in the valley.
 const survey=new Map<string,{batch:Batch,mesh:T.InstancedMesh}>()
 let leaf:T.MeshLambertMaterial|undefined
 const ready=Promise.all(Array.from({length:4},worker)).then(()=>{if(!closed)canvas.dataset.scenery=errors?'partial':'ready'})
 return {
  ready,
  /** A thing taken away or put down (simulation/things.ts). */
  change(out:Site|null,into:Site|null){
   dirty=true
   // The same thing may come back somewhere else, so its lists are written afresh.
   for(const b of batches)if(b.id===out?.id||b.id===into?.id)b.drawn.length=0
   if(out){
    const l=byId.get(out.id),i=l?.indexOf(out)??-1;if(i>=0)l!.splice(i,1)
    if(cover.has(out.id)){drop(cover.get(out.id),out,COVER_CELL);const e=extra.get(out.id),j=e?.indexOf(out)??-1;if(j>=0)e!.splice(j,1)}
    else drop(grids.get(out.id),out,CELL)
   }
   if(into){
    const id=into.id
    if(cover.has(id)){const e=extra.get(id);if(e)e.push(into);else extra.set(id,[into]);if(planted.has(cellKey(Math.floor(into.x/COVER_CELL),Math.floor(into.z/COVER_CELL))))push(cover.get(id)!,into,COVER_CELL);return}
    const g=grids.get(id);if(g){push(g,into,CELL);return}
    if(wanted.has(id)&&byId.has(id)&&ids.includes(id)){byId.get(id)!.push(into);return}
    const l=late.get(id);if(l)l.push(into);else late.set(id,[into])
    if(!wanted.has(id)){wanted.add(id);ids.push(id);void worker()}
   }
  },
  replant(){planted.clear();extra.clear();sowing=null;for(const g of cover.values())g.clear();dirty=true},
  /** One loose copy of a model for the hands, the roof or a falling tree; null until it is loaded. */
  single(id:string,count=1){
   const b=batches.find(b=>b.id===id);if(!b){if(!wanted.has(id)){wanted.add(id);ids.push(id);void worker()};return null}
   const m=new T.InstancedMesh(b.model.geometry,b.model.material,count);m.frustumCulled=false;m.receiveShadow=true;m.customDepthMaterial=b.model.customDepthMaterial
   if(b.model.instanceColor)for(let i=0;i<count;i++)m.setColorAt(i,tint.setHex(0xffffff))
   scene.add(m);return m
  },
  /** Undergrowth within r of a place, as planted so far. */
  near(x:number,z:number,r:number){
   const out:Site[]=[]
   for(let i=Math.floor((x-r)/COVER_CELL);i<=Math.floor((x+r)/COVER_CELL);i++)for(let j=Math.floor((z-r)/COVER_CELL);j<=Math.floor((z+r)/COVER_CELL);j++)
    for(const g of cover.values())for(const s of g.get(cellKey(i,j))??[])if((s.x-x)**2+(s.z-z)**2<r*r)out.push(s)
   return out
  },
  /** Lists what the map's camera sees: `px` is how many pixels a metre covers, `slack` how far the view may still move; `trees` as full models or as light ones. */
  overview(group:T.Group,view:T.Frustum,slack:number,px:number,trees:boolean){
   for(const b of batches){const s=survey.get(b.id);if(!b.cover&&s?.batch!==b&&(!s||batches.indexOf(b)>batches.indexOf(s.batch))){if(s){s.mesh.removeFromParent();s.mesh.dispose()}const mesh=b.always();survey.set(b.id,{batch:b,mesh});group.add(mesh)}}
   for(const id of TREE)if(survey.has(id)&&!survey.has('far '+id)){
    const {batch,mesh}=survey.get(id)!,far=new T.InstancedMesh(mapTree(id),leaf??=new T.MeshLambertMaterial({vertexColors:true,flatShading:true}),mesh.instanceMatrix.count)
    dispose.add(far.geometry).add(leaf);far.name=id+'-map-far';far.frustumCulled=false;far.castShadow=far.receiveShadow=true;far.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if(mesh.instanceColor)far.setColorAt(0,tint.setHex(0xffffff))
    survey.set('far '+id,{batch,mesh:far});group.add(far)
   }
   for(const [id,{batch,mesh}] of survey){
    const show=TREE.has(id)?trees:id.startsWith('far ')?!trees:batch.high*px>3
    let n=0
    if(show){
     const matrix=mesh.instanceMatrix.array,color=mesh.instanceColor?.array,room=mesh.instanceMatrix.count
     for(const cell of batch.grid.values()){
      if(!cell.length)continue
      const m=made(cell,6);let out=false
      for(const {normal:q,constant} of view.planes)if(q.x*m.x+q.y*m.y+q.z*m.z+constant<-m.r-slack){out=true;break}
      if(out)continue
      const k=Math.min(m.count,room-n);matrix.set(k<m.count?m.matrix.subarray(0,k*16):m.matrix,n*16);color?.set(k<m.count?m.color.subarray(0,k*3):m.color,n*3);n+=k
     }
     if(n){markRange(mesh.instanceMatrix,0,n);if(mesh.instanceColor)markRange(mesh.instanceColor,0,n)}
    }
    mesh.count=n;mesh.visible=n>0
   }
  },
  update(cam:T.PerspectiveCamera){
   // The dissolve shader reads the eye every frame; instance lists refresh only when camera moves/turns.
   eye.value.copy(cam.position)
   const now=performance.now()
   gust.value=now/1000%WIND_TURN
   // First frame, and after a jump: plant everything in reach at once. While moving, a slice a frame.
   const ux=Math.floor(cam.position.x/COVER_CELL),uz=Math.floor(cam.position.z/COVER_CELL),fresh=!planted.has(cellKey(ux,uz))
   if(fresh)sowing=null
   for(const [ox,oz,near] of coverCells){
    if(near>coverReach)break
    if(planted.has(cellKey(ux+ox,uz+oz)))continue
    if(plant(ux+ox,uz+oz,fresh?1e9:1.2))dirty=true
    if(!fresh)break
   }
   if(planted.size>220)for(const [k,[x,z]] of planted)if(Math.max(Math.abs(x-ux),Math.abs(z-uz))>7){planted.delete(k);for(const g of cover.values())g.delete(k)}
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
   for(const {model,grid,cover:under,from,to,maxCap,drawn} of batches){
    const size=under?COVER_CELL:CELL,baseCx=Math.floor(camX/size),baseCz=Math.floor(camZ/size)
    let n=0,first=-1
    const matrix=model.instanceMatrix.array,color=model.instanceColor?.array
    const min2=Math.max(0,from-2)**2,max2=(to+2)**2
    // Nearest cells first: when the instance cap is reached, only the farthest props drop out.
    outer: for(const [ox,oz,near] of under?coverCells:cells){
     if(near>to+2)break
     const cell=grid.get(cellKey(baseCx+ox,baseCz+oz))
     if(!cell?.length)continue
     const m=made(cell,under?1.5:6)
     // A square wholly out of view, or wholly in it, settles the question for everything that stands there.
     let side=1
     for(const {normal:q,constant} of frustum.planes){
      const d=q.x*m.x+q.y*m.y+q.z*m.z+constant
      if(d<-m.r){side=-1;break}
      if(d<m.r)side=0
     }
     if(side<0&&near*near>(under?30:900))continue
     for(let k=0;k<cell.length;k++){
      const s=cell[k]
      const dx=camX-s.x,dz=camZ-s.z,d2=dx*dx+dz*dz
      if(d2>max2||d2<min2)continue
      if(side<1&&d2>(under?30:900)){
       sphere.center.set(s.x,s.y+s.h*.5,s.z)
       sphere.radius=Math.max(s.w,s.d,s.h)+(under?1.5:6)
       if(!frustum.intersectsSphere(sphere))continue
      }
      if(drawn[n]!==s){
       if(first<0)first=n
       drawn[n]=s
       for(let j=0,a=n*16,b=k*16;j<16;j++)matrix[a+j]=m.matrix[b+j]
       if(color)for(let j=0,a=n*3,b=k*3;j<3;j++)color[a+j]=m.color[b+j]
      }
      if(++n>=maxCap){canvas.dataset.capped=model.name;break outer}
     }
    }
    model.count=n;model.visible=n>0
    // The list keeps its order, so everything before the first change is already on the graphics card.
    if(first>=0){markRange(model.instanceMatrix,first,n);if(model.instanceColor)markRange(model.instanceColor,first,n)}
   }
  },
  dispose(){
   closed=true
   for(const m of placeholders.values())m.removeFromParent()
   box.dispose();mat.dispose()
   for(const b of batches){b.model.removeFromParent();b.model.dispose()}
   for(const {mesh} of survey.values()){mesh.removeFromParent();mesh.dispose()}
   dispose.forEach(t=>t.dispose())
  }
 }
}
