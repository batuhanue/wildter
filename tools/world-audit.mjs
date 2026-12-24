// What stands in the valley and how it hangs together, in numbers, and a map of it.
// node --experimental-strip-types tools/world-audit.mjs [out.json] [out.svg]
import fs from 'node:fs'
const v=await import('../src/valley.ts');v.useValley(true)
const {towns,PLOT_SPOTS,campgrounds}=await import('../src/townPlans.ts'),{townMaps}=await import('../src/townMaps.ts')
const CLASS={asphalt:'main',cobble:'village',gravel:'gravel',dirt:'farm',mud:'technical',rock:'technical'}
const r1=x=>Math.round(x*10)/10
const local=new Set(townMaps.flatMap(m=>m.streets.map(s=>s.id)))
const roads=v.roads.map(r=>{let up=0,steep=0,turn=Infinity
 for(let i=5;i<r.s.length;i+=5){const g=Math.abs(r.h[i]-r.h[i-5])/Math.max(.1,r.s[i]-r.s[i-5]);steep=Math.max(steep,g);up+=Math.max(0,r.h[i]-r.h[i-5])}
 return {id:r.id,kind:r.kind,width:r.width,m:Math.round(r.length),climb:Math.round(up),steepest:r1(steep*100),town:local.has(r.id)}})
const km=f=>r1(roads.filter(f).reduce((a,r)=>a+r.m,0)/1000)
// Ends that touch another road are joints; the rest are dead ends.
const at=(r,i)=>[r.x[i],r.z[i]],touch=(p,self)=>v.roads.some(q=>q!==self&&[...q.x.keys()].some(i=>Math.hypot(q.x[i]-p[0],q.z[i]-p[1])<Math.max(7,q.width/2+3)))
const dead=[];for(const r of v.roads)for(const [name,i] of [['baş',0],['son',r.x.length-1]]){const p=at(r,i);if(!touch(p,r)&&Math.max(Math.abs(p[0]),Math.abs(p[1]))<1400)dead.push({road:r.id,end:name,x:Math.round(p[0]),z:Math.round(p[1])})}
// Connected parts of the network.
const {RoadGraph}=await import('../src/client/route.ts'),g=new RoadGraph(v.roads),part=new Int32Array(g.x.length).fill(-1);let parts=0
for(let i=0;i<part.length;i++)if(part[i]<0){const st=[i];part[i]=parts;while(st.length){const n=st.pop();for(const m of g.adj[n])if(part[m]<0){part[m]=parts;st.push(m)}}parts++}
const size=Array(parts).fill(0);for(const p of part)size[p]++
const place=towns.map(t=>{const own=v.lots.filter(l=>l.town===t.name);const n=own.map(l=>Math.min(...own.filter(o=>o!==l).map(o=>Math.hypot(o.x-l.x,o.z-l.z)))).sort((a,b)=>a-b)
 const near=g.nearest(t.x,t.z);return {name:t.name,x:Math.round(t.x),z:Math.round(t.z),drawn:townMaps.some(m=>m.name===t.name),buildings:own.length,gap:r1(n[n.length>>1]??0),height:r1(v.valleyHeight(t.x,t.z)),part:part[near.node]}})
const main=place.filter(p=>p.buildings),ways=[]
for(const a of main){let best=null;for(const b of main)if(a!==b){const w=g.route(a.x,a.z,b.x,b.z);if(!best||w.length<best.m)best={to:b.name,m:Math.round(w.length),line:Math.round(Math.hypot(a.x-b.x,a.z-b.z))}}ways.push({from:a.name,...best})}
// How far one has to look from the roads for the next thing worth stopping at.
const spots=[...v.lots,...campgrounds.map(c=>({x:c[1],z:c[2]})),...v.lakes.map(l=>({x:l.x??l[0],z:l.z??l[1]}))];let empty=0,all=0,gapMax=0
for(const r of v.roads.filter(r=>!local.has(r.id))){let run=0;for(let i=0;i<r.x.length;i+=5){const d=Math.min(...spots.map(s=>Math.hypot(s.x-r.x[i],s.z-r.z[i])));all++;if(d>120){empty++;run+=r.s[Math.min(i+5,r.s.length-1)]-r.s[i];gapMax=Math.max(gapMax,run)}else run=0}}
const out={edge:v.SIZE,roads:{count:roads.length,km:km(()=>1),open:km(r=>!r.town),town:km(r=>r.town),byClass:Object.fromEntries([...new Set(Object.values(CLASS))].map(c=>[c,km(r=>CLASS[r.kind]===c)]))},parts:{count:parts,share:r1(Math.max(...size)/part.length*100)},dead,towns:place,ways,empty:{share:r1(empty/all*100),longest:Math.round(gapMax)},bridges:v.bridges.length,lakes:v.lakes,plots:PLOT_SPOTS.length,list:roads}
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1));const {list,...short}=out;if(!process.argv[3])console.log(JSON.stringify(short))
if(process.argv[3]){
 const S=2880,n=240,c=S/n,col=(x,z)=>{const h=v.valleyHeight(x,z),wl=v.waterLevel(x,z);if(wl>h)return '#5fb5bd';const f=v.forestAt(x,z)>.5,s=v.valleyHeight(x+6,z)-v.valleyHeight(x-6,z),k=Math.max(-22,Math.min(22,s*5)),b=v.snowAt(x,z)>.5?[225,230,235]:f?[92,112,70]:[146,158,92];return `rgb(${b.map(q=>Math.round(q+k+h*.12)).join()})`}
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-S/2} ${-S/2} ${S} ${S}" width="1400" height="1400">`
 s+=`<g transform="scale(-1 1)">` // +x points left when north is up
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i+.5)*c-S/2,z=(j+.5)*c-S/2;s+=`<rect x="${x-c/2}" y="${-z-c/2}" width="${c+.5}" height="${c+.5}" fill="${col(x,z)}"/>`}
 const ink={asphalt:'#333',cobble:'#776',gravel:'#eadcae',dirt:'#8a5a2b',mud:'#5b3a1c',rock:'#999'}
 for(const r of v.roads)s+=`<polyline fill="none" stroke="${ink[r.kind]}" stroke-width="${local.has(r.id)?5:10}" points="${[...r.x].filter((_,i)=>i%4===0||i===r.x.length-1).map((x,k,a)=>`${x.toFixed(0)},${(-r.z[Math.min(k*4,r.z.length-1)]).toFixed(0)}`).join(' ')}"/>`
 for(const l of v.lots)s+=`<rect x="${l.x-6}" y="${-l.z-6}" width="12" height="12" fill="#c0392b"/>`
 for(const d of dead)s+=`<circle cx="${d.x}" cy="${-d.z}" r="16" fill="none" stroke="#f0f" stroke-width="5"/>`
 for(const t of place)s+=`<text x="${t.x}" y="${-t.z-40}" font-size="42" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="2" font-family="sans-serif">${t.name} ${t.buildings}</text>`
 fs.writeFileSync(process.argv[3],s+'</g></svg>')
}
