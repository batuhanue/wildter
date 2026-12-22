// Texture sources for the Godot project, with their import settings.
import fs from 'node:fs'
import sharp from 'sharp'
const src=process.argv[2]??'.cache/godot-bake',dst='godot/textures'
fs.mkdirSync(dst,{recursive:true})
const vram=(o={})=>({'compress/mode':2,'compress/high_quality':true,'mipmaps/generate':true,'detect_3d/compress_to':0,...o})
function settings(file,params,importer='texture',type='CompressedTexture2D'){
 const v=x=>typeof x==='string'?JSON.stringify(x):String(x)
 fs.writeFileSync(file+'.import',`[remap]\n\nimporter="${importer}"\ntype="${type}"\n\n[deps]\n\nsource_file="res://${file.replace(/^godot\//,'')}"\n\n[params]\n\n${Object.entries(params).map(([k,x])=>k+'='+v(x)).join('\n')}\n`)
}
const jobs=[]
// Terrain: albedo and (normal xz, height, roughness), five by three layers.
const T='public/terrain/'
jobs.push((async()=>{
 fs.copyFileSync(T+'albedo.webp',dst+'/terrain_albedo.webp')
 const p=await sharp(T+'pbr.webp').removeAlpha().raw().toBuffer({resolveWithObject:true}),r=await sharp(T+'rough.webp').extractChannel(0).raw().toBuffer()
 const n=p.info.width*p.info.height,o=Buffer.alloc(n*4)
 for(let i=0;i<n;i++){o[i*4]=p.data[i*3];o[i*4+1]=p.data[i*3+1];o[i*4+2]=p.data[i*3+2];o[i*4+3]=r[i]}
 await sharp(o,{raw:{width:p.info.width,height:p.info.height,channels:4}}).png().toFile(dst+'/terrain_pbr.png')
 for(const f of ['terrain_albedo.webp','terrain_pbr.png'])settings(dst+'/'+f,{'compress/mode':2,'compress/high_quality':true,'compress/channel_pack':1,'mipmaps/generate':true,'slices/horizontal':5,'slices/vertical':3},'2d_array_texture','CompressedTexture2DArray')
})())
// Models keep their original webp pictures; files the world does not use stay out.
const world=JSON.parse(fs.readFileSync(src+'/world.json'))
for(const f of fs.readdirSync('public/valley')){
 const b=fs.readFileSync('public/valley/'+f),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=28+n,id=f.replace('.glb','')
 if(!world.models[id]||world.models[id][0].proc)continue
 const slots={}
 for(const m of j.materials??[]){const p=m.pbrMetallicRoughness??{};for(const [k,t] of [['albedo',p.baseColorTexture],['normal',m.normalTexture],['emissive',m.emissiveTexture]])if(t)slots[k]=t.index}
 for(const [k,i] of Object.entries(slots)){
  if(k==='normal'&&!/^(barn|church|market|workshop|lumber_mill|fuel_station|repair_shop|.*house|.*cabin)$/.test(id))continue
  const t=j.textures[i],v=j.bufferViews[j.images[t.extensions?.EXT_texture_webp?.source??t.source].bufferView],o=`${dst}/${id}_${k}.webp`
  fs.writeFileSync(o,b.subarray(bin+(v.byteOffset??0),bin+(v.byteOffset??0)+v.byteLength));settings(o,vram(k==='normal'?{'compress/normal_map':1}:{}))
 }
}
for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.png'))){
 const o=dst+'/'+f.replace('.png','.webp')
 // The truck's unpacked KTX2 pictures come out of WebGL bottom up.
 jobs.push(sharp(src+'/'+f).flip(f.startsWith('truck_')).webp({quality:f.includes('normal')?96:94,alphaQuality:100,effort:5}).toFile(o).then(()=>settings(o,vram(f.includes('_normal')?{'compress/normal_map':1}:{}))))
}
await Promise.all(jobs)
console.log(fs.readdirSync(dst).filter(f=>!f.endsWith('.import')).length,'textures',fs.readdirSync(dst).reduce((a,f)=>a+fs.statSync(dst+'/'+f).size,0)/1e6)
