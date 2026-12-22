// Packs the painterly model set for the valley. Sources: single-mesh .glb files, or .fbx files with
// a colour .png of the same name beside them (not in the repo).
//
// Every model keeps its hand-painted colour texture (no normal, roughness or metal maps) and gets a
// near and a 'distant' mesh that share it. Vertex colours carry baked occlusion: darker near the
// ground and inside a crown. Crown normals lean out from the trunk, so a tree is lit as one volume.
// Usage: node tools/valley-paint.mjs <source folder> [id ...]
import fs from 'node:fs'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {NodeIO,Document} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTTextureWebP,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const sharp=createRequire(import.meta.resolve('ndarray-pixels'))('sharp')
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})

// part of the file name, id, kind, near and distant triangle budgets, texture size, extras
const list=[
 ['Norway_Spruce','spruce','tree',2800,760,512],['Pine_Tree','fir','tree',2800,760,512],
 ['Scots_Pine','scots_pine','tree',2600,700,512],['Slender_Larch','larch','tree',2600,760,512],
 ['Upright_Birch','birch','tree',2800,760,512],['Curved_Birch','birch_bent','tree',2600,700,512],
 ['Ancient_Oak','oak','tree',3000,800,512],
 ['Fern_Plant','fern_plant','plant',460,120,512],['Blueberry_Bush','berry_bush','plant',640,140,512],
 ['Heather_Bush','heather','plant',1000,230,512,{tone:'heather'}],['Wild_Daisies','daisies','plant',440,130,512],
 ['Foliage_Grass','grass_clump','plant',420,110,256],['Grass_Bush','tall_grass','plant',420,110,256],
 ['Reed_Grass','cattail_reeds','plant',460,120,256],
 ['Boulder','mossy_rock','rock',620,140,512,{tone:'rock'}],['Boulder','pebble','rock',90,30,128,{tone:'rock'}],['Birch_Log','fallen_log','rock',320,80,512],
 ['Tent','camp_tent','build',1500,440,512],
 ['Nordic_Cabin','red_cabin','build',3000,1000,1024],['Nordic_Cabin','green_cabin','build',3000,1000,1024,{paint:[.40,.47,.33]}],
 ['Nordic_Cabin','wooden_cabin','build',3000,1000,1024,{paint:[.60,.43,.26]}],
 ['Nordic_Cabin','stone_house','build',3000,1000,1024,{paint:[.86,.79,.66]}],
 ['Village_Shop','market','build',4200,1500,1024],['Gas_Station','fuel_station','build',4000,1040,1024],
 ['Workshop_Garage','repair_shop','build',3400,1300,1024,{open:[-.118,.332,.515,.4,.6]}],['Workshop_Garage','workshop','build',3400,1300,1024,{paint:[.36,.45,.50]}],
 ['Open_Timber_Shed','lumber_mill','build',3600,1700,1024],['Watermill','watermill','build',4600,1900,1024]
]

// --- Reading ----------------------------------------------------------------------------------
async function readGlb(file){
 const root=(await io.read(file)).getRoot(),p=root.listMeshes()[0].listPrimitives()[0]
 return {pos:new Float32Array(p.getAttribute('POSITION').getArray()),nor:new Float32Array(p.getAttribute('NORMAL').getArray()),uv:new Float32Array(p.getAttribute('TEXCOORD_0').getArray()),
  idx:new Uint32Array(p.getIndices().getArray()),image:Buffer.from(root.listMaterials()[0].getBaseColorTexture().getImage())}
}
async function readFbx(file){
 // FBXLoader only touches the DOM to start loading textures; the geometry does not need them.
 const dummy=()=>({addEventListener(){},removeEventListener(){},style:{}})
 globalThis.document??={createElementNS:dummy,createElement:dummy}
 globalThis.window??=globalThis
 const {FBXLoader}=await import('three/examples/jsm/loaders/FBXLoader.js')
 const {mergeVertices}=await import('three/examples/jsm/utils/BufferGeometryUtils.js')
 const warn=console.warn;console.warn=()=>{}
 const b=fs.readFileSync(file),o=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
 console.warn=warn
 o.updateMatrixWorld(true)
 let g;o.traverse(m=>{if(m.isMesh)g=m.geometry.clone().applyMatrix4(m.matrixWorld)})
 for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
 g.clearGroups();g=mergeVertices(g,1e-5)
 const uv=new Float32Array(g.attributes.uv.array)
 for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i]
 return {pos:new Float32Array(g.attributes.position.array),nor:new Float32Array(g.attributes.normal.array),uv,idx:new Uint32Array(g.index.array),image:fs.readFileSync(file.replace('.fbx','.png'))}
}
/** Unit height, standing on y=0, centred. */
function settle(m){
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],p=m.pos
 for(let i=0;i<p.length;i++){lo[i%3]=Math.min(lo[i%3],p[i]);hi[i%3]=Math.max(hi[i%3],p[i])}
 const k=1/(hi[1]-lo[1]),c=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
 for(let i=0;i<p.length;i++)p[i]=(p[i]-c[i%3])*k
 return hi.map((v,i)=>(v-lo[i])*k)
}
// --- Paint ------------------------------------------------------------------------------------
/** Red boards take a new colour with the light and dark of the old paint; white trim keeps its own. */
async function repaint(image,[R,G,B]){
 const {data,info}=await sharp(image).removeAlpha().raw().toBuffer({resolveWithObject:true})
 for(let i=0;i<data.length;i+=3){
  const [r,g,b]=[data[i],data[i+1],data[i+2]],k=Math.min(1,Math.max(0,(r/(Math.max(g,b)+6)-1.45)/.5))
  const v=r/255/.52*255
  data[i]=r+(Math.min(255,R*v)-r)*k;data[i+1]=g+(Math.min(255,G*v)-g)*k;data[i+2]=b+(Math.min(255,B*v)-b)*k
 }
 return sharp(data,{raw:info}).png().toBuffer()
}
/** Per-part colour fixes, so every model sits in one palette: grey-beige rock, violet heath bells. */
const TONES={
 // Foliage leans to grey-olive; the source greens are a little loud beside the painted meadow.
 leaf:([r,g,b])=>{const l=.3*r+.59*g+.11*b,k=g>r*.96&&g>b?.78:.95;return [l+(r-l)*k,l+(g-l)*k,l+(b-l)*k]},
 rock:([r,g,b])=>{const l=(r+g+b)/3,k=g>r?.55:.25;return [r,g,b].map((c,i)=>(l+(c-l)*k*1.6)*[1.36,1.33,1.27][i]+10)},
 heather:([r,g,b])=>{const bell=Math.min(1,Math.max(0,((r+b)/2-g-3)/16)),v=.45+(r+g+b)/3/150
  return [r*1.15*(1-bell)+186*v*bell,g*1.35*(1-bell)+128*v*bell,b*(1-bell)+178*v*bell]}
}
async function retone(image,f){
 const {data,info}=await sharp(image).removeAlpha().raw().toBuffer({resolveWithObject:true})
 for(let i=0;i<data.length;i+=3){const c=f([data[i],data[i+1],data[i+2]]);for(let k=0;k<3;k++)data[i+k]=Math.max(0,Math.min(255,c[k]))}
 return sharp(data,{raw:info}).png().toBuffer()
}
// --- Shape ------------------------------------------------------------------------------------
/** Edges may collapse across texture seams; the attribute error keeps the paint in place. */
function simplify(m,target,errors){
 let idx=m.idx
 if(idx.length/3>target)for(const e of errors){
  idx=MeshoptSimplifier.simplifyWithAttributes(m.idx,m.pos,3,m.uv,2,[1.5,1.5],null,target*3,e,['Permissive'])[0]
  if(idx.length<=target*3*1.1)break
 }
 return compact(m,idx)
}
function compact(m,idx,keep=['pos','nor','uv']){
 const map=new Map(),o={};for(const k of keep)o[k]=[]
 const out=new Uint32Array(idx.length)
 for(let i=0;i<idx.length;i++){
  const v=idx[i];let n=map.get(v)
  if(n===undefined){n=map.size;map.set(v,n);for(const k of keep){const s=k==='uv'?2:3;for(let c=0;c<s;c++)o[k].push(m[k][v*s+c])}}
  out[i]=n
 }
 return {...o,idx:out}
}
function faceNormal(p,a,b,c){
 const u=[0,1,2].map(k=>p[b*3+k]-p[a*3+k]),v=[0,1,2].map(k=>p[c*3+k]-p[a*3+k])
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1
 return n.map(x=>x/l)
}
function smoothNormals(m){
 const n=new Float32Array(m.pos.length)
 for(let t=0;t<m.idx.length;t+=3){const f=faceNormal(m.pos,m.idx[t],m.idx[t+1],m.idx[t+2]);for(let k=0;k<3;k++)for(let c=0;c<3;c++)n[m.idx[t+k]*3+c]+=f[c]}
 for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}
 return n
}
/** Crowns are lit as one soft volume: every leaf normal leans out from the trunk and up. */
function crown(m,size,k){
 const {pos,nor}=m,r=Math.max(size[0],size[2])/2
 for(let i=0;i<pos.length;i+=3){
  const y=pos[i+1],bark=y<.1||Math.hypot(pos[i],pos[i+2])<.03
  const o=[pos[i]/r,.75+(y-.55)*.6,pos[i+2]/r],l=Math.hypot(...o),w=bark?.1:k
  const s=nor[i]*o[0]+nor[i+1]*o[1]+nor[i+2]*o[2]<0?-1:1
  const n=[0,1,2].map(c=>nor[i+c]*s*(1-w)+o[c]/l*w),q=Math.hypot(...n)||1
  for(let c=0;c<3;c++)nor[i+c]=n[c]/q
 }
}
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
/** Occlusion: dark inside a crown, under it and where a plant meets the ground. */
const shade=(kind,size)=>(x,y,z)=>{
 if(kind==='tree'){const r=Math.hypot(x/size[0],z/size[2])*2;return y<.12?.86:.60+.40*clamp(r*1.05+(y-.55)*.55)}
 if(kind==='plant')return .52+.48*clamp(y*1.7)
 if(kind==='rock')return .74+.26*clamp(y*2.6)
 return .80+.20*clamp(y*5)
}
// --- Writing ----------------------------------------------------------------------------------
const only=new Set(process.argv.slice(3)),folder=process.argv[2],files=fs.readdirSync(folder)
const manifest=JSON.parse(fs.readFileSync('reports/valley.json','utf8'))
for(const [part,id,kind,near,far,side,extra={}] of list){
 if(only.size&&!only.has(id))continue
 const f=files.find(f=>f.includes(part)&&/\.(glb|fbx)$/.test(f))
 if(!f){console.log('missing',part);continue}
 const src=await (f.endsWith('.fbx')?readFbx:readGlb)(join(folder,f)),size=settle(src),source=src.idx.length/3
 if(extra.paint)src.image=await repaint(src.image,extra.paint)
 const tone=extra.tone??(kind==='tree'||kind==='plant'?'leaf':null)
 if(tone)src.image=await retone(src.image,TONES[tone])
 if(extra.open){
  // The middle door stands open: its panel is taken out, frame and lintel stay.
  const [x0,x1,y1,z0,z1]=extra.open,keep=[],P=src.pos
  for(let t=0;t<src.idx.length;t+=3){
   const v=[0,1,2].map(k=>src.idx[t+k]*3),inside=v.every(i=>P[i]>x0&&P[i]<x1&&P[i+1]<y1&&P[i+2]>z0&&P[i+2]<z1)
   if(!inside)keep.push(src.idx[t],src.idx[t+1],src.idx[t+2])
  }
  console.log('  door:',src.idx.length/3-keep.length/3,'triangles out');src.idx=Uint32Array.from(keep)
 }
 const ao=shade(kind,size)
 const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene()
 doc.createExtension(EXTTextureWebP).setRequired(true)
 doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
 const put=(name,m,mat)=>{
  const p=doc.createPrimitive().setMaterial(mat),n=m.pos.length/3
  const add=(k,type,a)=>p.setAttribute(k,doc.createAccessor().setType(type).setArray(a).setBuffer(buffer))
  add('POSITION','VEC3',Float32Array.from(m.pos));add('NORMAL','VEC3',Float32Array.from(m.nor))
  if(m.uv)add('TEXCOORD_0','VEC2',Float32Array.from(m.uv))
  const c=new Uint8Array(n*4).fill(255);for(let i=0;i<n;i++)c.fill(Math.round(ao(m.pos[i*3],m.pos[i*3+1],m.pos[i*3+2])*255),i*4,i*4+3)
  p.setAttribute('COLOR_0',doc.createAccessor().setType('VEC4').setArray(c).setNormalized(true).setBuffer(buffer))
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(n<65536?Uint16Array.from(m.idx):Uint32Array.from(m.idx)).setBuffer(buffer))
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)))
  return p.getIndices().getCount()/3
 }
 const tex=doc.createTexture('paint').setImage(await sharp(src.image).resize(side,side,{kernel:'lanczos3'}).webp({quality:84}).toBuffer()).setMimeType('image/webp')
 const mat=doc.createMaterial(kind).setRoughnessFactor(1).setMetallicFactor(0).setDoubleSided(kind!=='rock').setBaseColorTexture(tex)
 const tris=[[near,'near',[.01,.03,.08,.2]],[far,'distant',[.05,.15,.4,.9]]].map(([budget,name,errors])=>{
  const m=simplify(src,budget,errors)
  if(kind!=='build')m.nor=smoothNormals(m)
  if(kind==='tree'||kind==='plant')crown(m,size,kind==='tree'?.6:.7)
  return put(name,m,mat)
 })
 const bytes=await io.writeBinary(doc)
 manifest[id]={source,triangles:tris,size:size.map(v=>+v.toFixed(3)),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
 fs.writeFileSync('public/valley/'+id+'.glb',bytes)
 console.log(id.padEnd(18),source,'->',tris.join('/'),manifest[id].size.join('x'),Math.round(bytes.length/1024)+' KB')
}
fs.writeFileSync('reports/valley.json',JSON.stringify(manifest,null,1)+'\n')
