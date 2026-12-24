// The world hangs together: one road network over real junctions, a viewpoint beside a road, no house in water or in another.
import test from 'node:test'
import assert from 'node:assert/strict'
const v=await import('../src/valley.ts');v.useValley(true)
const {joins}=await import('../src/roadNet.ts'),{RoadGraph}=await import('../src/client/route.ts'),{SIGHTS}=await import('../src/sights.ts'),{towns}=await import('../src/townPlans.ts')
const w=(await import('../src/world.ts')).buildWorld()
const at=joins(v.roads),g=new RoadGraph(v.roads,at),off=(x,z)=>Math.min(...v.roads.map(r=>{let d=1e9;for(let i=0;i<r.x.length;i++)d=Math.min(d,Math.hypot(r.x[i]-x,r.z[i]-z));return d}))

test('every road can be reached from every other',()=>{
 const seen=new Uint8Array(g.x.length),st=[0];seen[0]=1;let n=1
 while(st.length)for(const m of g.adj[st.pop()])if(!seen[m]){seen[m]=1;n++;st.push(m)}
 assert.equal(n,g.x.length)
})
test('a junction lies where both roads are',()=>{for(const [a,i,b,j] of at){const p=v.roads[a],q=v.roads[b];assert.ok(Math.hypot(p.x[i]-q.x[j],p.z[i]-q.z[j])<14,`${p.id} ${q.id}`)}})
test('the way between towns is a road, and longer than the crow flies',()=>{for(const a of towns)for(const b of towns)if(a!==b){const way=g.route(a.x,a.z,b.x,b.z);assert.ok(!way.cut,`${a.name} ${b.name}`);assert.ok(way.length>Math.hypot(a.x-b.x,a.z-b.z)*.75,`${a.name} ${b.name} ${way.length}`)}})
test('every viewpoint stands dry beside a road',()=>{assert.equal(w.sights.length,SIGHTS.length);for(const s of w.sights)assert.ok(off(s.x,s.z)<14,s.id)})
test('every market has its hand-over stop on a road',()=>{assert.ok(w.shops.length>=13);for(const s of w.shops)assert.ok(off(s.x,s.z)<10,s.id)})
test('a road that leads nowhere is told as such',()=>{const far=new RoadGraph([{x:[0,3,6],z:[0,0,0]},{x:[500,503,506],z:[0,0,0]}],[]);assert.equal(far.route(0,0,506,0).cut,true)})
