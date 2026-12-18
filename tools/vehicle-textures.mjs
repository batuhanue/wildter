import sharp from 'sharp'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {source,names} from './vehicle-source.mjs'
const dir='test-results/skin'
fs.mkdirSync(dir,{recursive:true})
for(const [i,name] of names.entries()){
 const {base}=source(i)
 for(const slot of ['base','normal','mr']){
  const size=i===0&&slot!=='mr'?2048:slot==='mr'||i===6||i===7?512:1024
  const out=dir+'/'+name+'-'+slot
  const map=s=>sharp(base+s+'.png').removeAlpha().resize(size,size)
  if(slot==='mr'){
   const [rough,metal]=await Promise.all(['_roughness','_metallic'].map(s=>map(s).extractChannel(0).raw().toBuffer()))
   const rgb=Buffer.alloc(size*size*3,255)
   for(let j=0;j<rough.length;j++){rgb[3*j+1]=rough[j];rgb[3*j+2]=metal[j]}
   await sharp(rgb,{raw:{width:size,height:size,channels:3}}).png().toFile(out+'.png')
  }else await map(slot==='base'?'':'_normal').png().toFile(out+'.png')
  execFileSync(process.argv[3]||'basisu',['-ktx2','-mipmap','-uastc','-uastc_level','1','-max_threads','6',...(slot==='base'?[]:['-linear']),...(slot==='normal'?['-mip_renorm']:[]),'-file',out+'.png','-output_file',out+'.ktx2'])
  console.log(name,slot,size,fs.statSync(out+'.ktx2').size)
 }
}

