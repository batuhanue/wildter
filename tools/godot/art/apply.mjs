// The art pass of the Godot build: what the game shares with the web is baked by page.ts; what only the Godot game shows
// is added to that bake here, without a browser. Runs again and again on the same bake: the first run keeps the original.
//  node tools/godot/art/apply.mjs [.cache/godot-bake]
import fs from 'node:fs'
import {fuel_station} from './fuel_station.ts'
import {places,slabs} from './places.mjs'
import {occlusion} from './occlusion.mjs'
export function apply(dir){
 const file=dir+'/world.json',kept=dir+'/world.base.json',bin=dir+'/world.bin'
 if(!fs.existsSync(kept)||!JSON.parse(fs.readFileSync(file)).art)fs.copyFileSync(file,kept)
 const w=JSON.parse(fs.readFileSync(kept));w.art??={base:fs.statSync(bin).size}
 // The first run knows how long the bake was; later runs cut their own tail off again.
 const old=JSON.parse(fs.readFileSync(file)).art;if(old){w.art=old;fs.truncateSync(bin,old.base)}
 let at=w.art.base;const tail=[]
 const put=(a,t)=>{const v=t==='u32'?Uint32Array.from(a):Float32Array.from(a),b=Buffer.from(v.buffer);const r={o:at,n:v.length,t};tail.push(b);at+=b.length;return r}
 const mat={...w.models.garage_house[0].mat}
 const model=(id,twins,[W,H,D])=>{
  w.models[id]=twins.map(list=>{
   const pos=[],nor=[],uv=[],col=[]
   for(let g of list){
    if(g.index)g=g.toNonIndexed();const {position:p,normal:n,uv:u,color:c}=g.attributes
    for(let i=0;i<p.count;i++){
     pos.push(p.getX(i)/W,p.getY(i)/H,p.getZ(i)/D);const N=[n.getX(i)*W,n.getY(i)*H,n.getZ(i)*D],l=Math.hypot(...N)||1;nor.push(N[0]/l,N[1]/l,N[2]/l)
     uv.push(u?u.getX(i):0,u?u.getY(i):0);col.push(...[c.getX(i),c.getY(i),c.getZ(i)])
    }
   }
   // Godot fronts are clockwise: every triangle turns round.
   const n=pos.length/3;console.log(id,n/3,'triangles',box(pos,[W,H,D]))
   return {pos:{...put(pos,'f32'),k:3},nor:{...put(nor,'f32'),k:3},uv:{...put(uv,'f32'),k:2},col:{...put(col,'f32'),k:3},tan:null,idx:put(Array.from({length:n},(_,i)=>i%3?i-i%3+3-i%3:i),'u32'),mat,lod:0,proc:true}
  })
 }
 model('fuel_station',fuel_station(),[13.3,8.2,14.5])
 const data=fs.readFileSync(bin),f32=a=>new Float32Array(data.buffer.slice(data.byteOffset+a.o,data.byteOffset+a.o+a.n*4))
 places(w,f32,put);slabs(w,f32,put)
 fs.appendFileSync(bin,Buffer.concat(tail));fs.writeFileSync(file,JSON.stringify(w))
 return occlusion(dir)
}
const box=(p,s)=>[0,1,2].map(k=>{let a=1e9,b=-1e9;for(let i=k;i<p.length;i+=3){a=Math.min(a,p[i]);b=Math.max(b,p[i])}return (a*s[k]).toFixed(2)+'..'+(b*s[k]).toFixed(2)}).join(' ')
if(process.argv[1]?.endsWith('apply.mjs'))console.log(apply(process.argv[2]??'.cache/godot-bake'))
