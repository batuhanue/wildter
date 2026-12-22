// Re-simplifies the nature models' level-of-detail meshes in public/valley in place.
// The Meshy sources are not in the repo, so this works on the shipped GLBs: the near mesh
// is capped at a NEAR budget and the 'distant' mesh at a budget for its size class.
// Leafy models are many separate cards, so the simplifier often stops above the budget.
// Usage: node tools/valley-lod.mjs            all of them
//        node tools/valley-lod.mjs id=60 ...  only the far mesh of these, to that many triangles
import fs from 'node:fs'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {simplifyPrimitive,weldPrimitive} from '@gltf-transform/functions'
import {createHash} from 'node:crypto'
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
const folder='public/valley',NEAR={tree:3600,plant:1800},FAR={tree:640,plant:420}
const only=new Map(process.argv.slice(2).map(a=>a.split('=')).map(([k,n])=>[k,+n]))
const trees=new Set(['pine_tree','tall_pine','oak_tree','birch_tree'])
const count=p=>p.getIndices().getCount()/3
const manifest=JSON.parse(fs.readFileSync('reports/valley.json','utf8'))
for(const f of fs.readdirSync(folder).filter(f=>f.endsWith('.glb')&&(!only.size||only.has(f.slice(0,-4)))).sort()){
 const doc=await io.read(folder+'/'+f),meshes=doc.getRoot().listMeshes()
 const distant=meshes.find(m=>m.getName()==='distant')
 if(!distant)continue
 const id=f.replace('.glb',''),before=meshes.map(m=>count(m.listPrimitives()[0]))
 const fit=(prim,target,error)=>{
  if(count(prim)<=target)return
  weldPrimitive(prim)
  simplifyPrimitive(prim,{simplifier:MeshoptSimplifier,ratio:target/count(prim),error})
 }
 // Far away only the silhouette matters: point UV-seam twins at one vertex first, so the
 // simplifier sees one connected surface instead of stopping at every seam.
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
 for(const m of meshes){
  const prim=m.listPrimitives()[0]
  if(only.size&&m!==distant)continue
  if(m===distant)seamless(prim)
  fit(prim,only.get(id)??(m===distant?FAR:NEAR)[trees.has(id)?'tree':'plant'],m===distant?only.size?1:.3:.04)
 }
 const bytes=await io.writeBinary(doc)
 fs.writeFileSync(folder+'/'+f,bytes)
 Object.assign(manifest[id],{triangles:meshes.map(m=>count(m.listPrimitives()[0])),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')})
 console.log(id.padEnd(16),before.join('/'),'->',meshes.map(m=>count(m.listPrimitives()[0])).join('/'))
}
fs.writeFileSync('reports/valley.json',JSON.stringify(manifest,null,2)+'\n')
