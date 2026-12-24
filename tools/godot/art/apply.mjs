// The art pass of the Godot build: what the game shares with the web is baked by page.ts; what only the Godot game shows
// is added to that bake here, without a browser. Runs again and again on the same bake: the first run keeps the original.
//  node tools/godot/art/apply.mjs [.cache/godot-bake]
import fs from 'node:fs'
import {fuel_station} from './fuel_station.ts'
import {places,slabs} from './places.mjs'
import {occlusion} from './occlusion.mjs'
export async function apply(dir){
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
 // What this pass has put away is not in the file yet.
 const data=fs.readFileSync(bin),f32=a=>{const b=a.o<data.length?data.subarray(a.o,a.o+a.n*4):Buffer.concat(tail).subarray(a.o-data.length,a.o-data.length+a.n*4);return new Float32Array(Uint8Array.from(b).buffer)}
 await yards(w,f32,put);places(w,f32,put);slabs(w,f32,put)
 fs.appendFileSync(bin,Buffer.concat(tail));fs.writeFileSync(file,JSON.stringify(w))
 return occlusion(dir)
}
// Squares and yards, cut once more along the land's own triangles: page.ts loads the cutter before the map has its full
// size, so its cuts fall between those of the land and grass comes up through the asphalt.
async function yards(w,f32,put){
 const {useValley}=await import('../../../src/valley.ts');useValley(true)
 const T=await import('three'),{townGround}=await import('../../../src/client/townGround.ts'),s=new T.Scene(),H=f32(w.height),stat=townGround(s,new T.Material()).stats
 const land=(x,z)=>{const fx=(x+1440)/2.5,fz=(z+1440)/2.5,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,h=(a,b)=>H[b*1153+a];return u+v<=1?h(i,j)+(h(i+1,j)-h(i,j))*u+(h(i,j+1)-h(i,j))*v:h(i+1,j+1)+(h(i,j+1)-h(i+1,j+1))*(1-u)+(h(i+1,j)-h(i+1,j+1))*(1-v)}
 let lift=9;w.ground=s.children.map(m=>{
  const g=m.geometry.attributes,p=g.position.array,n=p.length/3,up=m.name==='town-paint'?.075:.03
  for(let i=0;i<p.length;i+=3){const y=land(p[i],p[i+2])+up;lift=Math.min(lift,p[i+1]-y+up);p[i+1]=y}
  return {name:m.name,pos:{...put(p,'f32'),k:3},nor:{...put(g.normal.array,'f32'),k:3},uv:null,col:{...put(g.color.array,'f32'),k:3},tan:null,aSurf:{...put(g.aSurf.array,'f32'),k:3},idx:put(Array.from({length:n},(_,i)=>i%3?i-i%3+3-i%3:i),'u32')}
 })
 console.log('yards',stat.triangles,'triangles, lowest',lift.toFixed(3))
}
const box=(p,s)=>[0,1,2].map(k=>{let a=1e9,b=-1e9;for(let i=k;i<p.length;i+=3){a=Math.min(a,p[i]);b=Math.max(b,p[i])}return (a*s[k]).toFixed(2)+'..'+(b*s[k]).toFixed(2)}).join(' ')
if(process.argv[1]?.endsWith('apply.mjs'))apply(process.argv[2]??'.cache/godot-bake').then(console.log)
