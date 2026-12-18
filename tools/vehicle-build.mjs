import {Document,NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTMeshoptCompression,KHRTextureBasisu} from '@gltf-transform/extensions'
import {ready,generateTangents} from 'three/addons/libs/mikktspace.module.js'
import {simplifyPrimitive,tangents,unweld,weld} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
import {Vector3} from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {source,names} from './vehicle-source.mjs'
import {config} from '../src/simulation/core.ts'
import fs from 'node:fs'
import {validateBytes} from 'gltf-validator'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene('vehicle_root')
doc.createExtension(KHRTextureBasisu).setRequired(true)
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
const meshes=[[],[]], car=config.car
const dims=[[1.84,1.60,4.04],[2*car.radius,2*car.radius,car.width],[1.48,.52,3.65],
 [.84,1.24,.43],[.79,1.24,.16],[2.03,.29,1.31],[.51,.94,.66],[.39,.39,.14],[1.26,1.31,.77]]
for(const [i,name] of names.entries()){
 const {geo,size}=source(i)
 geo.scale(...dims[i].map((n,j)=>n/size[j]))
 // Fit the separately generated rear window frame to the roof rake.
 if(i===8){
  const p=geo.attributes.position
  for(let j=0;j<p.count;j++)p.setZ(j,p.getZ(j)-.125*Math.max(0,p.getY(j)/.655))
  geo.computeVertexNormals()
 }
 const tex=s=>doc.createTexture(name+'-'+s).setMimeType('image/ktx2').setImage(fs.readFileSync('test-results/skin/'+name+'-'+s+'.ktx2'))
 const mat=doc.createMaterial(name).setBaseColorTexture(tex('base')).setNormalTexture(tex('normal')).setMetallicRoughnessTexture(tex('mr'))
 for(const lod of [0,1]){
  let model=geo
  if(lod){
   const raw=geo.clone()
   raw.deleteAttribute('normal')
   model=mergeVertices(raw,1e-5)
   model.computeVertexNormals()
  }
  const prim=doc.createPrimitive().setMaterial(mat)
  const attr=(type,a)=>doc.createAccessor().setBuffer(buf).setType(type).setArray(a.slice())
  for(const [key,id] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']]){
   const a=model.attributes[id].array.slice()
   if(id==='uv')for(let j=1;j<a.length;j+=2)a[j]=1-a[j]
   prim.setAttribute(key,attr(id==='uv'?'VEC2':'VEC3',a))
  }
  prim.setIndices(attr('SCALAR',model.index.array))
  if(lod)simplifyPrimitive(prim,{simplifier:MeshoptSimplifier,ratio:i===0?.68:.27,error:.012})
  meshes[lod].push(doc.createMesh(name+lod).addPrimitive(prim))
 }
}
const node=(parent,n,p=[0,0,0],yaw=0)=>{
 const x=doc.createNode(n).setTranslation(p).setRotation([0,Math.sin(yaw/2),0,Math.cos(yaw/2)])
 parent.addChild(x)
 return x
}
// The source body has open window apertures. Keep glass off the physics rig.
const glass=doc.createMaterial('tinted_glass').setBaseColorFactor([.09,.16,.19,.40])
 .setRoughnessFactor(.17).setMetallicFactor(0).setAlphaMode('BLEND').setDoubleSided(true)
function panes(name,points){
 const positions=[],normals=[],indices=[]
 for(const corners of points){
  const k=positions.length/3
  positions.push(...corners.flat())
  const [a,b,c]=corners.map(v=>new Vector3(...v))
  const n=b.sub(a).cross(c.sub(a)).normalize().toArray()
  for(let j=0;j<4;j++)normals.push(...n)
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 const vec=a=>doc.createAccessor().setBuffer(buf).setType('VEC3').setArray(new Float32Array(a))
 return doc.createMesh(name).addPrimitive(doc.createPrimitive().setMaterial(glass)
  .setAttribute('POSITION',vec(positions)).setAttribute('NORMAL',vec(normals))
  .setIndices(doc.createAccessor().setBuffer(buf).setType('SCALAR').setArray(new Uint16Array(indices))))
}
const windows=panes('windows',[
 [[-.67,.52,.82],[.67,.52,.82],[.61,1.075,.52],[-.61,1.075,.52]],
 ...[-1,1].map(s=>[[s*.681,.55,-1.64],[s*.681,.55,-.93],[s*.625,1.065,-.93],[s*.625,1.065,-1.56]])
])
const back=panes('rear_glass',[[[-1.16,.035,.025],[-.09,.035,.025],[-.09,.55,.15],[-1.16,.55,.15]]])
for(const lod of [0,1]){
 const root=node(scene,'lod'+lod)
 const part=(i,p,yaw=0,parent=root)=>node(parent,names[i]+'_'+lod,p,yaw).setMesh(meshes[lod][i])
 part(0,[0,.42,.04])
 part(2,[0,-.27,0])
 part(5,[0,1.315,-.51],Math.PI/2)
 for(const sign of [1,-1]){
  const side=node(root,sign===1?'left':'right').setScale([sign,1,1])
  part(3,[.012,0,-.42],Math.PI/2,node(side,'door_front',[.765,.425,.70]))
  part(4,[0,0,-.395],Math.PI/2,node(side,'door_rear',[.715,.425,-.17]))
  part(6,[.36,.215,.09],0,side)
 }
 part(7,[0,0,0],Math.PI,node(root,'steering'+lod,[.36,.525,.57]))
 const tail=node(root,'trunk_lid',[.625,.49,-1.882])
 node(root,'glass').setMesh(windows)
 node(tail,'back_glass').setMesh(back)
 part(8,[-.625,0,.315],Math.PI,tail)
 part(1,[-.365,-.16,-.235],Math.PI,tail).setScale([.87,.87,.84])
 car.axles.forEach(([x,y,z],i)=>part(1,[0,0,0],Math.sign(x)*Math.PI/2,node(root,'hub'+lod+'_'+i,[x,y-car.rest,z])))
 console.log('LOD',lod,meshes[lod].reduce((sum,m,i)=>sum+m.listPrimitives()[0].getIndices().getCount()/3*[1,5,1,2,2,1,2,1,1][i],0))
}
await ready
await doc.transform(unweld(),tangents({generateTangents}),weld())
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const bytes=await io.writeBinary(doc)
const result=await validateBytes(bytes,{maxIssues:1000})
console.log(bytes.length,result.issues.numErrors,result.issues.numWarnings,result.issues.messages.reduce((h,m)=>{h[m.code]=(h[m.code]||0)+1;return h},{}))
if(result.issues.numErrors)throw Error('Invalid glTF')
fs.mkdirSync('public/vehicle',{recursive:true})
fs.writeFileSync('public/vehicle/offroad.glb',bytes)

