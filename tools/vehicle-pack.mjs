import fs from 'node:fs'
import {createHash} from 'node:crypto'
const file='public/vehicle/offroad.glb',folder='assets/offroad'
const digest=b=>createHash('sha256').update(b).digest('hex')
if(process.argv.includes('--pack')){
 const bytes=fs.readFileSync(file),parts=[]
 fs.mkdirSync(folder,{recursive:true})
 for(let i=0;i<bytes.length;i+=750000){
  const part=bytes.subarray(i,i+750000)
  const name=String(parts.length).padStart(3,'0')+'.bin'
  fs.writeFileSync(folder+'/'+name,part)
  parts.push(name)
 }
 fs.writeFileSync(folder+'/manifest.json',JSON.stringify({sha256:digest(bytes),parts},null,2)+'\n')
}else{
 const {sha256,parts}=JSON.parse(fs.readFileSync(folder+'/manifest.json'))
 const bytes=Buffer.concat(parts.map(name=>fs.readFileSync(folder+'/'+name)))
 if(digest(bytes)!==sha256||bytes.toString('ascii',0,4)!=='glTF')throw Error('Corrupt vehicle asset')
 if(!fs.existsSync(file)||digest(fs.readFileSync(file))!==sha256)fs.writeFileSync(file,bytes)
 console.log('Verified offroad.glb',bytes.length,sha256)
}
