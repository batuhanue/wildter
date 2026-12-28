// Texture sources for the Godot project, with their import settings.
import fs from 'node:fs'
import sharp from 'sharp'
import {ground} from './art/ground.mjs'
const src=process.argv[2]??'.cache/godot-bake',dst='godot/textures'
fs.mkdirSync(dst,{recursive:true})
const vram=(o={})=>({'compress/mode':2,'compress/high_quality':true,'mipmaps/generate':true,'detect_3d/compress_to':0,...o})
function settings(file,params,importer='texture',type='CompressedTexture2D'){
 const v=x=>typeof x==='string'?JSON.stringify(x):String(x)
 fs.writeFileSync(file+'.import',`[remap]\n\nimporter="${importer}"\ntype="${type}"\n\n[deps]\n\nsource_file="res://${file.replace(/^godot\//,'')}"\n\n[params]\n\n${Object.entries(params).map(([k,x])=>k+'='+v(x)).join('\n')}\n`)
}
const jobs=[]
// Terrain: albedo and (normal xz, height, roughness), five by three layers.
jobs.push((async()=>{
 await ground(dst)
 for(const f of ['terrain_albedo.webp','terrain_pbr.png'])settings(dst+'/'+f,{'compress/mode':2,'compress/high_quality':true,'compress/channel_pack':1,'mipmaps/generate':true,'slices/horizontal':5,'slices/vertical':3},'2d_array_texture','CompressedTexture2DArray')
 for(const skin of ['skins','skins_orm'])settings(dst+'/'+skin+'.png',{'process/fix_alpha_border':false,'compress/mode':2,'compress/high_quality':true,'compress/channel_pack':1,'mipmaps/generate':true,'slices/horizontal':1,'slices/vertical':4},'2d_array_texture','CompressedTexture2DArray')
 settings(dst+'/ripples.png',{'compress/mode':0,'mipmaps/generate':true,'process/fix_alpha_border':false,'detect_3d/compress_to':0})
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
// The truck brings its own colours (art/wildter): no pictures of it.
for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.png')&&!f.startsWith('truck_'))){
 const o=dst+'/'+f.replace('.png','.webp')
 jobs.push(sharp(src+'/'+f).webp({quality:f.includes('normal')?96:94,alphaQuality:100,effort:5}).toFile(o).then(()=>settings(o,vram(f.includes('_normal')?{'compress/normal_map':1}:{}))))
}
await Promise.all(jobs)
console.log(fs.readdirSync(dst).filter(f=>!f.endsWith('.import')).length,'textures',fs.readdirSync(dst).reduce((a,f)=>a+fs.statSync(dst+'/'+f).size,0)/1e6)
