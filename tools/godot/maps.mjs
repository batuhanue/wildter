// One metre maps for the Godot build (surface kind and meadow cover) and the undergrowth, on all cores.
// node tools/godot/maps.mjs [out] [ground|cover]
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import fs from 'node:fs'
const parts=4,what=process.argv[3]
if(isMainThread){
 const out=process.argv[2]??'.cache/godot-bake';fs.mkdirSync(out,{recursive:true})
 const res=await Promise.all(Array.from({length:parts},(_,k)=>new Promise((ok,no)=>new Worker(new URL(import.meta.url),{workerData:k,argv:process.argv.slice(2)}).on('message',ok).on('error',no))))
 // Undergrowth: how many plants each 32 m cell has, then two bytes a plant (cover.ts).
 if(what!=='ground')fs.writeFileSync(out+'/cover.bin',Buffer.concat([...res.map(r=>Buffer.from(r.counts.buffer)),...res.map(r=>Buffer.from(r.plants.buffer))]))
 console.log('plants',res.reduce((a,r)=>a+r.plants.length,0))
 if(what!=='cover')for(const k of ['surface','grass'])fs.writeFileSync(out+'/'+k+'.bin',Buffer.concat(res.map(r=>Buffer.from(r[k]))))
 console.log('maps',res[0].n)
}else{
 const v=await import('../../src/valley.ts');v.useValley(true)
 const {SIZE:n}=await import('../../src/world.ts'),{grassAt}=await import('../../src/client/grass.ts')
 // Floors, forecourts and the feet of solid things stay free of grass, as in grass.ts.
 const w=await import('../../src/world.ts'),B=32,solid=new Map(),bare=new Map()
 const into=(m,o,x,z,r)=>{for(let i=Math.floor((x-r)/B);i<=Math.floor((x+r)/B);i++)for(let j=Math.floor((z-r)/B);j<=Math.floor((z+r)/B);j++){const k=i*4096+j;m.has(k)?m.get(k).push(o):m.set(k,[o])}}
 for(const s of w.buildWorld().sites)if(s.solid&&s.solid.kind!=='tree'){const b=s.solid;into(solid,b,b.x,b.z,Math.max(b.w,b.d)/2+3)}
 for(const a of [...v.lots.map(l=>({...l,w:l.w+.6,d:l.d+.6})),...v.aprons])into(bare,{x:a.x,z:a.z,c:Math.cos(a.yaw),s:Math.sin(a.yaw),w:a.w/2,d:a.d/2},a.x,a.z,Math.hypot(a.w,a.d)/2)
 const blocked=(x,z)=>{const k=Math.floor(x/B)*4096+Math.floor(z/B)
  return (bare.get(k)??[]).some(o=>{const dx=x-o.x,dz=z-o.z;return Math.max(Math.abs(dx*o.c-dz*o.s)-o.w,Math.abs(dx*o.s+dz*o.c)-o.d)<Math.sin(x*3.1+z*1.7)*.35})||
   (solid.get(k)??[]).some(b=>{const p=b.kind==='station'?2.8:.45;return Math.abs(x-b.x)<b.w/2+p&&Math.abs(z-b.z)<b.d/2+p})}
 const S=['asphalt','gravel','dirt','mud','rock','grass','water'],a=Math.floor(n*workerData/parts),b=Math.floor(n*(workerData+1)/parts)
 const {soilAt}=await import('../../src/simulation/ruts.ts')
 const surface=new Uint8Array(n*(b-a)),grass=new Uint8Array(n*(b-a))
 if(what!=='cover')for(let j=a;j<b;j++)for(let i=0;i<n;i++){
  const x=i+.5-n/2,z=j+.5-n/2,k=S.indexOf(v.valleySurface(x,z)),o=(j-a)*n+i
  // Wet sand along the shores and snow on the peaks drive differently from the meadow.
  const soil=k===5?soilAt(x,z,'grass'):'';surface[o]=soil==='sand'?7:soil==='snow'?8:k;if(k===5&&!blocked(x,z))grass[o]=Math.round(grassAt(x,z)*255)
 }
 const {plantCell,COVER,COVER_CELL}=await import('../../src/cover.ts'),side=n/COVER_CELL,counts=[],plants=[]
 // The forest floor of the phone game keeps two loose stones in five. Verges, meadows and shores keep them all.
 const STONE=['pebble','boulder'].map(id=>COVER.indexOf(id)),VERGE=9
 const strewn=(v16,s,cell)=>STONE.includes(v16>>11&15)&&v.forestAt(s.x,s.z)>.5&&v.waterDist(s.x,s.z)>1.35&&v.distances(s.x,s.z).edge>VERGE&&
  (Math.imul((v16&2047)+cell*2003,2654435761)>>>0)/2**32>=.4
 for(let j=Math.floor(side*workerData/parts);what!=='ground'&&j<Math.floor(side*(workerData+1)/parts);j++)for(let i=0;i<side;i++){
  const all=[],it=plantCell(i-side/2,j-side/2,all);let s=it.next();while(!s.done)s=it.next()
  const row=all.filter((q,k)=>!strewn(q,s.value[k],j*side+i))
  counts.push(row.length);for(const q of row)plants.push(q)
 }
 parentPort.postMessage({surface,grass,n,counts:Uint16Array.from(counts),plants:Uint16Array.from(plants)})
}
