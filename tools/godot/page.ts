// Runs inside the real game page (vite dev server) and hands the world, the procedural models,
// the ground maps and the truck to tools/godot/bake.mjs, so the Android build shares one source.
import {joins} from '../../src/roadNet.ts'
import {RoadGraph} from '../../src/client/route.ts'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {decompress} from 'three/addons/utils/WebGLTextureUtils.js'
import {useValley,riverZ,riverLevel,roads,lakes,streams,bridges,lots,aprons,forestAt,fbm,townAt,waterLevel,valleySurface,snowAt,waterDist,distances,RIVER} from '../../src/valley.ts'
import * as W from '../../src/world.ts'
import {towns,campgrounds,PLOT_SPOTS} from '../../src/townPlans.ts'
import {areaAt} from '../../src/townMaps.ts'
import {createTerrainMaterial} from '../../src/client/terrainMaterial.ts'
import {townGround} from '../../src/client/townGround.ts'
import {roadRibbons} from '../../src/client/bigTerrain.ts'
import {water} from '../../src/client/water.ts'
import {farForest} from '../../src/client/impostors.ts'
import {streetLights} from '../../src/client/streetLights.ts'
import {chimneySmoke} from '../../src/client/chimneySmoke.ts'
import {beasts,crow,JOINT} from '../../src/client/animalModels.ts'
import {parties} from '../../src/client/herdView.ts'
import {infrastructure} from '../../src/client/infrastructure.ts'
import {procedural} from '../../src/client/procedural.ts'
import {COVER,COVER_CELL} from '../../src/cover.ts'
import {axeModel,firewood} from '../../src/client/campModels.ts'
import {holster,jerrycan,nozzle,truckSide} from '../../src/client/fuelModels.ts'
import {rodPiece,rodRing,rodGrip,floatModel,fishModel} from '../../src/client/fishModels.ts'
import {shade} from '../../src/client/craft.ts'
import {FISHES} from '../../src/simulation/angling.ts'
import {bedroll,brushwood,mallet,pipeLying,pole,pot} from '../../src/client/storyModels.ts'
import {oar,rowlock} from '../../src/client/boatModels.ts'
import {ventModel} from '../../src/client/ventView.ts'
import {chainLink,motorSaw} from '../../src/client/sawModel.ts'
import {compressor,crossWrench,jackBar,jackHandle,jackRunner,plugKit,plugTool,recoveryBoard} from '../../src/client/gearModels.ts'
import {RACKS,thinRack} from '../../src/client/rackLogs.ts'
import {CampSystem} from '../../src/simulation/camp.ts'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tone} from '../../src/client/tone.ts'
import {boughs} from '../../src/client/treeWind.ts'
import {TREE} from '../../src/client/landscape.ts'
import {roofLoad} from '../../src/client/roofLoad.ts'
import {vista} from '../../src/client/vista.ts'
import {noiseTexture} from '../../src/client/noiseTexture.ts'
import {grassAt} from '../../src/client/grass.ts'
import {loadSkin} from '../../src/client/vehicleSkin.ts'
import * as kit from '../../src/client/kit.ts'

type Typed=Float32Array|Uint32Array|Uint8Array|Uint16Array|Int32Array
const blobs:Uint8Array[]=[];let size=0
// Every array becomes {o: byte offset, n: length, t: type} into one binary file.
function put(a:ArrayLike<number>|Typed,t:'f32'|'u32'|'u8'|'u16'='f32'){
 const v=t==='f32'?Float32Array.from(a):t==='u32'?Uint32Array.from(a):t==='u16'?Uint16Array.from(a):Uint8Array.from(a)
 const b=new Uint8Array(v.buffer),pad=(4-b.length%4)%4
 const o=size;blobs.push(b);size+=b.length
 if(pad){blobs.push(new Uint8Array(pad));size+=pad}
 return {o,n:v.length,t}
}
const files:[string,Uint8Array][]=[]
async function png(name:string,tex:T.Texture,renderer?:T.WebGLRenderer){
 let src=tex as T.Texture
 if((tex as T.CompressedTexture).isCompressedTexture)src=decompress(tex,4096,renderer)
 const im=src.image as CanvasImageSource&{width:number,height:number}
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height
 c.getContext('2d')!.drawImage(im,0,0)
 const blob=await new Promise<Blob>(r=>c.toBlob(b=>r(b!),'image/png'))
 files.push([name,new Uint8Array(await blob.arrayBuffer())])
 return [c.width,c.height]
}
function geometry(g:T.BufferGeometry,m?:T.Matrix4,extra:string[]=[]){
 const q=g.clone();if(m)q.applyMatrix4(m)
 const read=(k:string)=>{
  const a=q.attributes[k] as T.BufferAttribute|undefined;if(!a)return null
  const out=new Float32Array(a.count*a.itemSize)
  for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)out[i*a.itemSize+j]=a.getComponent(i,j)
  return {...put(out),k:a.itemSize}
 }
 if(!q.attributes.normal)q.computeVertexNormals()
 const o:Record<string,unknown>={pos:read('position'),nor:read('normal'),uv:read('uv'),col:read('color'),tan:read('tangent')}
 for(const e of extra)o[e]=read(e)
 // Godot fronts are clockwise: every triangle turns round, except in a mirrored part, whose own transform did it.
 const idx=q.index?Uint32Array.from(q.index.array):Uint32Array.from({length:q.attributes.position.count},(_,i)=>i)
 if(!m||m.determinant()>0)for(let i=0;i+2<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}
 o.idx=put(idx,'u32')
 return o
}
const look=(m:T.Material)=>{const s=m as T.MeshStandardMaterial;return {name:m.name,color:s.color?.toArray(),rough:s.roughness,metal:s.metalness,side:m.side,alphaTest:m.alphaTest,
 transparent:m.transparent,opacity:m.opacity,flat:s.flatShading,vertexColors:m.vertexColors,emissive:s.emissive?.toArray(),emissiveIntensity:s.emissiveIntensity,normalScale:s.normalScale?.toArray(),
 map:!!s.map,normalMap:!!s.normalMap,emissiveMap:!!s.emissiveMap,type:m.type}}

export async function bake(url:string){
 useValley(true)
 // In pieces: the test driver keeps a text copy of every request and gives up on one of 100 MB.
 const send=async(name:string,body:Uint8Array)=>{for(let at=0;!at||at<body.length;at+=8e6)await fetch(url+'/'+name+(at?'?more':''),{method:'POST',body:body.slice(at,at+8e6) as BodyInit})}
 const {SIZE,GRID}=W,world=W.buildWorld(),scene=new T.Scene()
 const meta:Record<string,unknown>={SIZE,GRID}
 const heights=new Float32Array((GRID+1)**2);for(let i=0;i<heights.length;i++)heights[i]=world.verts[i*3+1]
 meta.height=put(heights)
 // Sites grouped by model: x y z yaw w h d tint.
 const ids=[...new Set(world.sites.map(s=>s.id))],byId=new Map<string,number[]>(ids.map(i=>[i,[]]))
 for(const s of world.sites)byId.get(s.id)!.push(s.x,s.y,s.z,s.yaw,s.w,s.h,s.d,s.tint??0xffffff)
 meta.sites=ids.map(id=>({id,data:put(byId.get(id)!),station:world.sites.find(s=>s.id===id)!.solid?.kind==='station'}))
 const kinds=['tree','rock','fixture','station','sign','bridge']
 meta.blockKinds=kinds
 meta.blocks=put(world.blocks.flatMap(b=>[kinds.indexOf(b.kind),b.x,b.y,b.z,b.turn?.w??b.w,b.h,b.turn?.d??b.d,b.turn?.yaw??0]))
 // Metres of road between every two places goods go to, so the game never has to guess or search.
 const net=new RoadGraph(roads),stops=[...world.yards,...world.depots,...world.shops],hauls:Record<string,number>={}
 for(const a of stops)for(const b of stops)if(a.id<b.id)hauls[a.id+'|'+b.id]=Math.round(net.route(a.x,a.z,b.x,b.z).length)
 Object.assign(meta,{lines:world.lines,signs:world.signs,beacons:world.beacons,yards:world.yards,depots:world.depots,joins:joins(roads),sights:world.sights,shops:world.shops,hauls,services:world.services,lakes,bridges,river:RIVER,
  towns:towns.map(t=>({name:t.name,x:t.x,z:t.z,span:t.span})),campgrounds,plots:PLOT_SPOTS,lots,aprons})
 // Where the water stands: the river's middle and level every metre, the brooks point by point.
 const along=Array.from({length:SIZE+1},(_,i)=>i-SIZE/2);meta.riverZ=put(Float32Array.from(along,riverZ));meta.riverY=put(Float32Array.from(along,riverLevel))
 meta.brooks=streams.map(s=>({half:s.half,x:put(s.x),z:put(s.z),y:put(s.level)}))
 // Road centre lines with the two atlas layers they show.
 const layersAt=(r:typeof roads[number],x:number,z:number)=>{
  const f=forestAt(x,z),wet=waterLevel(x,z)>-1e8||Math.hypot((x+650)/300,(z+780)/210)<1,n=fbm(x/60,z/60,2),k=(a:number)=>Math.min(1,Math.max(0,a))
  if(townAt(x,z)>.15&&r.kind!=='mud')return [{asphalt:0,cobble:1,gravel:2,dirt:3,rock:7}[r.kind],2,0]
  switch(r.kind){case 'asphalt':return [0,2,k((n-.62)*3)];case 'cobble':return [1,0,0];case 'gravel':return [2,3,k((n-.55)*2.5+f*.3)]
   case 'dirt':return [3,n>.5?4:5,k(f*1.3-.15)];case 'mud':return [6,8,wet?1:k((n-.5)*2)];case 'rock':return [7,3,k((.45-n)*2)]}
 }
 meta.roads=roads.map(r=>({id:r.id,kind:r.kind,width:r.width,length:r.length,x:put(r.x),z:put(r.z),s:put(r.s),h:put(r.h),mix:put([...r.x].flatMap((x,i)=>layersAt(r,x,r.z[i])))}))
 // The one metre maps (surface kind, meadow cover) come from maps.mjs.
 meta.surfaces=['asphalt','gravel','dirt','mud','rock','grass','water'];meta.surfaceSpec=W.surfaces
 // Ground maps, exactly as the web shader reads them.
 const mat=createTerrainMaterial(world.sites,world.verts),u=mat.uniforms
 const map=(t:T.DataTexture,ch:number)=>{const im=t.image as {data:Uint8Array,width:number,height:number};return {...put(im.data,'u8'),w:im.width,h:im.height,ch}}
 meta.worldNormal=map(u.uWorldNormal.value,4);meta.worldContext=map(u.uWorldContext.value,4);meta.roadMask=map(u.uRoadMask.value,1);meta.noise=map(noiseTexture(),1)
 // Squares, yards, paint and water.
 const ground=new T.Scene();townGround(ground,new T.Material());meta.ground=ground.children.map(m=>({name:m.name,...geometry((m as T.Mesh).geometry,undefined,['aSurf'])}))
 const seas=new T.Scene();water(seas,{value:0});meta.water=seas.children.map(m=>{m.updateMatrixWorld();return geometry((m as T.Mesh).geometry,m.matrixWorld,['aShore'])})
 const infra=new T.Scene();infrastructure(infra,world);infra.updateMatrixWorld(true)
 const extras:unknown[]=[]
 for(const o of (()=>{const l:T.Mesh[]=[];infra.traverse(o=>{if((o as T.Mesh).geometry&&!(o as unknown as T.Sprite).isSprite)l.push(o as T.Mesh)});return l})()){
  const m=o.material as T.MeshStandardMaterial;if(m.map)await png('town_signs.png',m.map)
  extras.push({name:o.name||(m.map?'sign-faces':'sign-frames'),...geometry(o.geometry,o.matrixWorld),mat:look(m)})
 }
 meta.infra=extras
 // Road ribbons: the middle and far detail levels, the near one is a finer cut of the middle.
 const rs=new T.Scene(),rib=roadRibbons(rs,new T.Material()),eye=new T.PerspectiveCamera()
 meta.ribbons=rs.children.map(o=>{
  const m=o as T.Mesh,g1=m.geometry;eye.far=1e9;eye.position.set(1e5,0,0);rib.update(eye);const g2=m.geometry
  eye.position.set(m.geometry.boundingSphere!.center.x,m.geometry.boundingSphere!.center.y+m.geometry.boundingSphere!.radius+150,m.geometry.boundingSphere!.center.z);rib.update(eye)
  return {road:m.name.slice(5),order:m.renderOrder,mid:geometry(g1,undefined,['aRight','aMix']),far:geometry(g2,undefined,['aRight','aMix'])}
 })
 // Street lamps and chimney smoke.
 const lampScene=new T.Scene();streetLights(lampScene)
 meta.lamps=lampScene.children.filter(o=>o instanceof T.InstancedMesh).map(o=>{const m=o as T.InstancedMesh;return {...geometry(m.geometry),at:put(m.instanceMatrix.array),mat:look(m.material as T.Material),shadow:m.castShadow}})
 const smokeScene=new T.Scene();chimneySmoke(smokeScene,world.sites);const sg=(smokeScene.children[0] as T.Points).geometry
 meta.smoke={pos:put(sg.attributes.position.array),puff:put(sg.attributes.puff.array)}
 // Models: unit box, as scenery() normalises them.
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),models:Record<string,unknown[]>={}
 const dump=async(id:string,list:T.Mesh[],normalise:boolean)=>{
  const parts:unknown[]=[]
  for(const [i,m] of list.entries()){
   let mx:T.Matrix4|undefined
   if(normalise){const g=m.geometry;g.computeBoundingBox();const c=g.boundingBox!.getCenter(new T.Vector3()),s=g.boundingBox!.getSize(new T.Vector3())
    mx=new T.Matrix4().makeScale(1/s.x,1/s.y,1/s.z).multiply(new T.Matrix4().makeTranslation(-c.x,-g.boundingBox!.min.y,-c.z))}
   const mt=m.material as T.MeshStandardMaterial
   if(!normalise&&mt.map)await png(id+'_'+i+'.png',mt.map)
   if(mt.color)tone(id,mt.color)
   // The bough of every point, for the wind (treeWind.ts): baked in the unit box, as the web game does.
   let wind={};if(TREE.has(id)){const b=boughs(m.geometry.clone().applyMatrix4(mx??new T.Matrix4())).getAttribute('aBough');wind={bough:put(b.array,'u8')}}
   parts.push({...geometry(m.geometry,mx),...wind,mat:look(mt),lod:normalise||COVER.includes(id)?i:0,proc:!normalise})
  }
  models[id]=parts
 }
 for(const id of [...ids,...COVER]){
  const proc=procedural[id]
  if(proc){await dump(id,proc(),false);continue}
  const gltf=await loader.loadAsync('/valley/'+id+'.glb'),list:T.Mesh[]=[];gltf.scene.traverse(o=>{if(o instanceof T.Mesh)list.push(o)})
  await dump(id,list,true)
 }
 // What the player uses by hand: racks with fewer logs, the bare block, the axe, firewood and finds.
 for(const id of RACKS){
  const gltf=await loader.loadAsync('/valley/wood_rack.glb'),list:T.Mesh[]=[];gltf.scene.traverse(o=>{if(o instanceof T.Mesh){thinRack(o.geometry,+id.slice(10));list.push(o)}})
  await dump(id,list,true)
 }
 const join=(l:T.BufferGeometry[])=>mergeGeometries(l.map(x=>{const q=x.index?x.toNonIndexed():x;for(const k of Object.keys(q.attributes))if(!['position','normal','color'].includes(k))q.deleteAttribute(k);return q}))!
 const paint=new T.MeshStandardMaterial({vertexColors:true}),flat=(o:unknown)=>{
  const root=(o instanceof T.Object3D?o:Object.values(o as object).find(v=>v instanceof T.Object3D)) as T.Object3D,l:T.BufferGeometry[]=[];root.updateMatrixWorld(true)
  root.traverse(c=>{if(c instanceof T.Mesh)l.push((c.geometry as T.BufferGeometry).clone().applyMatrix4(c.matrixWorld))});return join(l)}
 const board=(w:number,h:number,d:number,x:number,y:number,z:number,c:number)=>{const g=new T.BoxGeometry(w,h,d).translate(x,y,z),k=new T.Color(c),n=g.attributes.position.count;g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3).map((_,i)=>[k.r,k.g,k.b][i%3]),3));return g}
 const pallet=join([...[0,1,2,3,4].map(i=>board(1.1,.03,.16,0,.13,-.48+i*.24,0xb08a5a)),...[0,1,2].map(i=>board(.1,.1,1.12,-.48+i*.48,.06,0,0x8a6a44))])
 // The blank of the rod is painted white and tinted in the web game; here the tint is in the paint.
 const dark=(g:T.BufferGeometry)=>{const c=g.attributes.color,k=new T.Color(0x2b3034);for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*k.r,c.getY(i)*k.g,c.getZ(i)*k.b);return g},ao=(l:T.BufferGeometry[])=>{shade(l);return join(l)}
 for(const [id,g] of [['pickup_wood',flat(kit.woodBundle())],['pickup_metal',join(pipeLying())],['pickup_brush',join(brushwood())],['pole',join(pole())],['mallet',join(mallet())],['pot',join(pot())],['bedroll',join(bedroll())],['pickup_pallet',pallet],['axe',join(axeModel()).rotateY(Math.PI).translate(.62,0,0)],['firewood',join([firewood()])],['rod_piece',dark(join(rodPiece()))],['rod_ring',join(rodRing())],['rod_grip',ao(rodGrip())],['float',join(floatModel())],...FISHES.map(k=>['fish_'+k.id,ao(fishModel(k.id))]),['compressor',join(compressor())],['recovery_board',join(recoveryBoard())],['jack_bar',join(jackBar())],['jack_runner',join(jackRunner())],['jack_handle',join(jackHandle())],['cross_wrench',join(crossWrench())],['oar',ao(oar())],['rowlock',join(rowlock())],['motor_saw',join(motorSaw())],['saw_link',join(chainLink())],['vent',join([ventModel()])],['plug_tool',join(plugTool())],['plug_kit',join(plugKit())],['jerrycan',join(jerrycan())],['fuel_side',join(truckSide(false))],['fuel_side_open',join(truckSide(true))],['fuel_nozzle',join(nozzle())],['fuel_holster',join(holster(false))],['fuel_holster_bare',join(holster(true))]] as [string,T.BufferGeometry][])await dump(id,[new T.Mesh(g,paint)],false)
 for(const id of ['barn_inside','chop_block_bare','felled_trunk','felled_birch','bough_fir','bough_leaf','camp_table','lantern_post','smoke_rack','smoke_rack_full','camp_deck','water_barrel','camp_awning','camp_sign'])await dump(id,procedural[id](),false)
 meta.pickups=new CampSystem({} as never,world.blocks,world.services,world.sites).pickups.map(p=>[p.kind,p.x,p.z,p.yaw])
 // Animals at grass, crows on the wires and over the towns.
 meta.herds=world.herds;meta.joints=JOINT;meta.beasts=Object.fromEntries(Object.entries({...beasts,crow}).map(([k,f])=>[k,geometry(f())]))
 meta.crows=parties(world.lines,towns).map(p=>p.birds.map(b=>[b.x,b.y,b.z,b.yaw,b.weight,b.phase]))
 meta.cover={ids:COVER,cell:COVER_CELL}
 meta.load=geometry(roofLoad())
 const far=new T.Scene();vista(far);meta.vista=far.children.map(o=>({name:o.name,...geometry((o as T.Mesh).geometry)}))
 // Camp, cargo and marker pieces from kit.ts.
 const pieces:Record<string,unknown>={}
 for(const k of ['woodBundle','crate','roofLoad','cargoTray','matchbox','trunkLog','trunkBar','fireRing','tent','roofLogs'] as const){
  const made=(kit as unknown as Record<string,()=>unknown>)[k](),o=(made instanceof T.Object3D?made:Object.values(made as object).find(v=>v instanceof T.Object3D)) as T.Object3D
  if(!o){console.error('kit '+k);continue}
  o.updateMatrixWorld(true);const l:unknown[]=[]
  const seen:T.Mesh[]=[];o.traverse(c=>{if(c instanceof T.Mesh)seen.push(c)})
  for(const c of seen)l.push({...geometry(c.geometry,c.matrixWorld),mat:look(c.material as T.Material)})
  pieces[k]=l
 }
 meta.models=models;meta.kit=pieces
 // The truck: every mesh in the frame of the part that moves it, after the tailgate split.
 const renderer=new T.WebGLRenderer(),forest=farForest(new T.Scene(),renderer,world.sites);await forest.ready
 const card=(forest.mesh.material as T.MeshLambertMaterial).map as T.Texture&{renderTarget:T.WebGLRenderTarget},cw=card.renderTarget.width,ch=card.renderTarget.height,px=new Uint8Array(cw*ch*4)
 renderer.readRenderTargetPixels(card.renderTarget,0,0,cw,ch,px);meta.cards={...put(px,'u8'),w:cw,h:ch,ch:4}
 const skin=await loadSkin(renderer),car=skin.scene;car.updateMatrixWorld(true)
 const movers=new Map<T.Object3D,string>()
 for(const i of [0,1]){
  const root=car.getObjectByName('lod'+i)!;movers.set(root,'body'+i)
  const door=root.getObjectByName('left')?.getObjectByName('door_front'),lid=root.getObjectByName('trunk_lid'),st=car.getObjectByName('steering'+i)!
  if(door)movers.set(door,'door'+i);if(lid)movers.set(lid,'trunk'+i);movers.set(st,'steering'+i)
  for(let j=0;j<4;j++)movers.set(car.getObjectByName('hub'+i+'_'+j)!,'hub'+i+'_'+j)
 }
 const pivots:Record<string,number[]>={},meshes:unknown[]=[],mats:Record<string,unknown>={}
 for(const [o,k] of movers)pivots[k]=o.matrixWorld.toArray()
 const all:T.Mesh[]=[];car.traverse(o=>{if(o instanceof T.Mesh)all.push(o)})
 for(const m of all){
  let p:T.Object3D|null=m;while(p&&!movers.has(p))p=p.parent
  if(!p)throw Error('Loose truck mesh '+m.name)
  const mt=m.material as T.MeshStandardMaterial
  if(!mats[mt.name]){
   mats[mt.name]=look(mt)
   for(const [s,t] of [['albedo',mt.map],['normal',mt.normalMap],['orm',mt.roughnessMap]] as const)if(t){t.colorSpace=T.NoColorSpace;await png('truck_'+mt.name+'_'+s+'.png',t,renderer)}
  }
  meshes.push({name:m.name,part:movers.get(p),mat:mt.name,...geometry(m.geometry,new T.Matrix4().copy(p.matrixWorld).invert().multiply(m.matrixWorld))})
 }
 meta.truck={pivots,meshes,mats}
 for(const [n,b] of files)await send(n,b)
 const all8=new Uint8Array(size);let at=0;for(const b of blobs){all8.set(b,at);at+=b.length}
 await send('world.bin',all8);await send('world.json',new TextEncoder().encode(JSON.stringify(meta)))
 return {bytes:size,files:files.map(f=>f[0]+' '+f[1].length),models:Object.keys(models).length,mats:Object.keys(mats),pivots:Object.keys(pivots)}
}
