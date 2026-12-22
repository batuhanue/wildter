// Plots and the cabin of src/client/landView.ts for the Android game: each plot once, finished, with how many
// triangles stand at every tenth of every stage. node tools/godot/cabins.mjs
import fs from 'node:fs'
import {useValley} from '../../src/valley.ts'
useValley(true)
const {build}=await import('../../src/client/landView.ts'),{surveyPlots,CABIN}=await import('../../src/simulation/land.ts'),{BufferGeometry,BufferAttribute}=await import('three'),{mergeVertices}=await import('three/addons/utils/BufferGeometryUtils.js')
const out=process.argv[2]??'.cache/godot-bake',r=(a,k)=>Array.from(a,v=>Math.round(v*k)/k),raw=g=>({pos:g.attributes.position.array,nor:g.attributes.normal.array,col:g.attributes.color.array})
const pack=g=>({pos:r(g.pos,1e3),nor:r(g.nor,1e2),col:r(g.col,1e4)})
const cut=(g,from,to=1e9)=>({pos:g.pos.slice(from*3,to*3),nor:g.nor.slice(from*3,to*3),col:g.col.slice(from*3,to*3)})
const plots=surveyPlots([]).map(p=>{
 const at=(owned,wood,metal,stage,part)=>raw(build({...p,state:{owned,wood,metal,stage,progress:part}},stage,part).geo)
 const sign=at(true,0,0,0,0).pos.length/3,cabin=at(true,0,0,4,0),steps=[]
 for(let stage=1;stage<=3;stage++)for(let i=0;i<10;i++){
  const g=at(true,0,0,stage,i/10),n=g.pos.length;steps.push(n/3)
  for(let k=0;k<n;k++)if(g.pos[k]!==cabin.pos[k])throw new Error(`${p.id} ${stage}/${i}: not in building order at ${k} of ${n}`)
 }
 let top=-1e9;for(let i=1;i<cabin.pos.length;i+=3)top=Math.max(top,cabin.pos[i])
 return {id:p.id,name:p.name,x:p.x,y:p.y,z:p.z,yaw:p.yaw,size:p.size,price:p.price,sign,steps:[...steps,cabin.pos.length/3],top,
  sale:pack(at(false,0,0,0,0)),wood:pack(cut(at(true,CABIN.wood,0,0,0),sign)),metal:pack(cut(at(true,0,CABIN.metal,0,0),sign)),cabin:pack(cabin)}
})
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/cabins.json',JSON.stringify(plots))
console.log(plots.length+' plots, cabin '+plots[0].cabin.pos.length/9+' triangles')
