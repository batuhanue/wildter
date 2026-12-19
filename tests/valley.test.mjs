import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {useValley,distances,riverZ,snowAt} from '../src/valley.ts'
import {PROP_SIZE} from '../src/valleyProps.ts'
import {height,buildWorld,surfaceAt,roadX} from '../src/world.ts'
import {layout,generate} from '../src/client/tiles.ts'
import {Game} from '../src/simulation/game.ts'
import R from '@dimforge/rapier3d-compat'
await R.init()
useValley(true)
test('village asset integrity, deterministic clearances',()=>{
 const a=buildWorld()
 assert.deepEqual(a.sites,buildWorld().sites)
 const report=JSON.parse(fs.readFileSync('reports/valley.json'))
 const ids=new Set(a.sites.map(s=>s.id))
 console.log('sites',a.sites.length,'blocks',a.blocks.length,ids.size)
 // Procedural props (valleyProps.ts) are built in code; every other id is a shipped GLB.
 const glb=[...ids].filter(id=>!(id in PROP_SIZE)||fs.existsSync('public/valley/'+id+'.glb'))
 assert.equal(glb.length,22)
 assert(Object.keys(PROP_SIZE).every(id=>ids.has(id)),'every prop placed')
 for(const id of glb){
  const b=fs.readFileSync('public/valley/'+id+'.glb')
  assert.equal(createHash('sha256').update(b).digest('hex'),report[id].sha256)
 }
 for(const b of a.blocks){
  const clearance=distances(b.x,b.z).min-Math.hypot(b.w,b.d)/2
  assert(clearance>2,'road '+JSON.stringify(b))
 }
 const stations=a.blocks.filter(b=>b.kind==='station').length
 const trees=a.sites.filter(s=>s.solid?.kind==='tree')
 const treeTints=new Set(trees.map(s=>s.tint).filter(v=>v!==undefined))
 console.log('stations',stations,'trees',trees.length,'treeVariants',treeTints.size)
 assert(stations>=75,'expanded towns stations '+stations)
 assert(trees.length>=20000,'dense forest trees '+trees.length)
 assert(treeTints.size>=10,'multi-species tree variety '+treeTints.size)
 assert.equal(surfaceAt(55,46),'water')
 assert.equal(surfaceAt(-650,-760),'water')
 // The swamp basin is mostly mud and the river runs the full width of the map.
 let mud=0
 for(let x=-850;x<=-450;x+=20)for(let z=-950;z<=-600;z+=20)if(surfaceAt(x,z)==='mud')mud++
 assert(mud>60,'swamp mud '+mud)
 for(const x of [-900,-300,300,900])assert.equal(surfaceAt(x,riverZ(x)),'water')
 // Snow exists strictly inside the single NW alpine mountain zone; 0 everywhere else.
 for(const [x,z] of [[0,-40],[610,-305],[-650,-760],[600,600],[420,120],[-560,45]])assert.equal(snowAt(x,z),0)
 assert(snowAt(-360,680)>.55)
 assert.equal(surfaceAt(0,-64),'asphalt')
 for(let z=-108;z<=108;z++)assert(Math.abs(height(roadX(z+1),z+1)-height(roadX(z),z))<.35)
})
test('stream terrain equals physics, no lab ramps',()=>{
 for(const t of layout()){
  const p=generate(t).position
  for(let i=0;i<p.length;i+=33)assert(Math.abs(height(p[i],p[i+2])-p[i+1])<.0001)
 }
 assert(!buildWorld().blocks.some(b=>b.kind==='fixture'))
})
test('real chassis through village, reset and building collision',()=>{
 const g=new Game()
 try{
  for(let i=0;i<90;i++)g.step({})
  assert(g.contacts().every(Boolean))
  for(let i=0;i<370;i++)g.step({throttle:.72})
  const pos=g.chassis.translation()
  console.log('road',pos)
  assert(pos.z> -60)
  g.reset()
  assert.equal(g.chassis.translation().z,-93)
  const hit=g.world.castRay(new R.Ray({x:0,y:3,z:-60},{x:-1,y:0,z:0}),20,true)
  assert(hit&&hit.timeOfImpact<12)
 }finally{g.dispose()}
})
