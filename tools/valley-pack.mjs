// Packs downloaded building and prop models for the valley: meshopt + WebP, a capped near mesh
// and a 'distant' mesh that is drawn from about a hundred metres on.
// Usage: node tools/valley-pack.mjs <folder with .glb files>
import fs from 'node:fs'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTTextureWebP,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {simplifyPrimitive,transformMesh,weldPrimitive} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const sharp=createRequire(import.meta.resolve('ndarray-pixels'))('sharp')
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
// [file part, id, near triangles, distant triangles, colour texture size, quarter turns, green paint]
// Quarter turns bring each model's front (door, tap) to +Z, the side that faces the road.
const list=[
 ['Gas_Station','fuel_station',9000,1400,1024],['General_Store','market',9000,1400,1024],
 ['Lumber_Mill','lumber_mill',9000,1400,1024],['Red_Wooden_Cabin','red_cabin',8000,1200,1024,1],['Red_Wooden_Cabin','green_cabin',8000,1200,1024,1,true],
 ['Tamirhane_Auto_Repair','repair_shop',9000,1400,1024],['Workshop_Garage','workshop',8000,1200,1024],
 ['Camping_Tent','camp_tent',2200,260,512],['Concrete_Barrier','concrete_barrier',500,80,256],
 ['Firewood_Storage_Rack','wood_rack',1100,200,512],['Folding_Camping_Chair','camp_chair',900,160,256],
 ['IBC_Water_Tank','water_tank',1300,200,512,1],['Metal_Oil_Drum','oil_drum',700,100,256],
 ['Oil_Lantern','oil_lantern',900,100,256],['Wooden_Crate','wood_crate',500,60,256],
 ['Wooden_Rowboat','rowboat',1800,220,512],['Wooden_Utility_Pole','utility_pole',900,140,512]
]
const count=p=>p.getIndices().getCount()/3
const seamless=prim=>{
 const pos=prim.getAttribute('POSITION'),n=pos.getCount(),e=[],first=new Map(),canon=new Uint32Array(n)
 for(let i=0;i<n;i++){
  pos.getElement(i,e)
  const k=e.map(v=>Math.round(v*1e4)).join(',')
  if(!first.has(k))first.set(k,i)
  canon[i]=first.get(k)
 }
 const idx=prim.getIndices()
 idx.setArray(idx.getArray().map(i=>canon[i]))
}
const files=fs.readdirSync(process.argv[2],{recursive:true}).filter(f=>f.endsWith('.glb'))
const manifest=JSON.parse(fs.readFileSync('reports/valley.json','utf8'))
// Red boards to forest green; everything that is not clearly red keeps its colour.
async function green(image){
 const {data,info}=await sharp(image).removeAlpha().raw().toBuffer({resolveWithObject:true})
 for(let i=0;i<data.length;i+=3){
  const [r,g,b]=[data[i],data[i+1],data[i+2]],k=Math.min(1,Math.max(0,(r/(Math.max(g,b)+1)-1.35)/.5))
  data[i]=r+(r*.5-r)*k;data[i+1]=g+(r*.68-g)*k;data[i+2]=b+(r*.5-b)*k
 }
 return sharp(data,{raw:info}).png().toBuffer()
}
for(const [part,id,near,far,side,turn=0,repaint] of list){
 const f=files.find(f=>f.includes(part))
 if(!f){console.log('missing',part);continue}
 const doc=await io.read(join(process.argv[2],f)),root=doc.getRoot()
 doc.createExtension(EXTTextureWebP).setRequired(true)
 doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
 if(turn){const a=turn*Math.PI/2,c=Math.round(Math.cos(a)),n=Math.round(Math.sin(a));transformMesh(root.listMeshes()[0],[c,0,-n,0,0,1,0,0,n,0,c,0,0,0,0,1])}
 const mat=root.listMaterials()[0],prim=root.listMeshes()[0].listPrimitives()[0],source=count(prim)
 if(repaint)mat.getBaseColorTexture().setImage(await green(mat.getBaseColorTexture().getImage())).setMimeType('image/png')
 for(const tex of root.listTextures()){
  const base=tex===mat.getBaseColorTexture(),s=base?side:tex===mat.getNormalTexture()?side/2:256
  tex.setImage(await sharp(tex.getImage()).resize(s,s).webp({quality:base?86:80}).toBuffer()).setMimeType('image/webp')
 }
 weldPrimitive(prim)
 if(count(prim)>near)simplifyPrimitive(prim,{simplifier:MeshoptSimplifier,ratio:near/count(prim),error:.02})
 // clone() shares accessors: the distant mesh needs its own indices or it would rewrite the near one.
 const small=prim.clone()
 small.setIndices(prim.getIndices().clone())
 seamless(small)
 simplifyPrimitive(small,{simplifier:MeshoptSimplifier,ratio:far/count(small),error:.2})
 // A distant mesh that saves little is only download weight.
 if(count(small)<count(prim)*.6) root.listScenes()[0].addChild(doc.createNode('distant').setMesh(doc.createMesh('distant').addPrimitive(small)))
 const bytes=await io.writeBinary(doc),pos=prim.getAttribute('POSITION'),max=pos.getMax([]),min=pos.getMin([])
 manifest[id]={source,triangles:root.listMeshes().map(m=>count(m.listPrimitives()[0])),size:max.map((x,i)=>+(x-min[i]).toFixed(3)),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
 fs.writeFileSync('public/valley/'+id+'.glb',bytes)
 console.log(id.padEnd(17),root.listMeshes().length,root.listMaterials().length,source,manifest[id].triangles.join('/'),manifest[id].size.join('x'),bytes.length)
}
fs.writeFileSync('reports/valley.json',JSON.stringify(manifest,null,2)+'\n')
