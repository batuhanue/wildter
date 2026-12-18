import fs from 'node:fs'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTTextureWebP,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {simplifyPrimitive,weldPrimitive} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
import {createHash} from 'node:crypto'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const sharp=createRequire(import.meta.resolve('ndarray-pixels'))('sharp')
const folder='public/valley',manifest={}
fs.mkdirSync(folder,{recursive:true})
for(const f of fs.readdirSync(process.argv[2],{recursive:true}).filter(f=>f.endsWith('.glb')).sort()){
 const id=f.split('_2026')[0].replace('Meshy_AI_','').replace('Stylized_','').replace('_Low_Poly','').replace('Village_','').toLowerCase()
 const nature=f.includes('Stylized')
 const file=join(process.argv[2],f)
 const doc=await io.read(file),root=doc.getRoot()
 doc.createExtension(EXTTextureWebP).setRequired(true)
 doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
 const mat=root.listMaterials()[0],mesh=root.listMeshes()[0],prim=mesh.listPrimitives()[0]
 const count=p=>p.getIndices().getCount()/3
 const source=count(prim)
 for(const tex of root.listTextures()){
  const base=tex===mat.getBaseColorTexture()
  const side=base?(nature?512:1024):tex===mat.getNormalTexture()?512:256
  tex.setImage(await sharp(tex.getImage()).resize(side,side).webp({quality:base?88:82}).toBuffer()).setMimeType('image/webp')
 }
 if(nature){
  weldPrimitive(prim)
  simplifyPrimitive(prim,{simplifier:MeshoptSimplifier,ratio:.22,error:.008})
  const far=prim.clone()
  simplifyPrimitive(far,{simplifier:MeshoptSimplifier,ratio:.23,error:.035})
  const node=doc.createNode('distant').setMesh(doc.createMesh('distant').addPrimitive(far))
  root.listScenes()[0].addChild(node)
 }
 const bytes=await io.writeBinary(doc)
 const pos=prim.getAttribute('POSITION'),max=pos.getMax([]),min=pos.getMin([])
 manifest[id]={source,triangles:root.listMeshes().map(m=>count(m.listPrimitives()[0])),size:max.map((x,i)=>+(x-min[i]).toFixed(3)),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
 fs.writeFileSync(folder+'/'+id+'.glb',bytes)
 console.log(id,bytes.length,manifest[id].triangles)
}
fs.writeFileSync('reports/valley.json',JSON.stringify(manifest,null,2)+'\n')

