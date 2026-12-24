import {PARTS} from '../src/simulation/campsite.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {useValley,distances,riverZ,snowAt,lots,inLot,TREES} from '../src/valley.ts'
import {PROP_SIZE,MODEL_SIZE} from '../src/valleyProps.ts'
import {BUILDINGS} from '../src/townPlans.ts'
import {COVER} from '../src/cover.ts'
import '../src/client/procedural.ts'
import {flora} from '../src/client/flora.ts'
import {houses} from '../src/client/houses.ts'
import {village} from '../src/client/village.ts'
import {alpine} from '../src/client/alpine.ts'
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
 // Procedural props (valleyProps.ts) and houses (houses.ts, village.ts, alpine.ts) are built in code; every other id is a shipped GLB.
 // The plain houses of the first valley still shape its first plan, but the houses of villages.ts stand in their place.
 for(const id of ['red_cabin','green_cabin','stone_house','balcony_townhouse','two_story_house']){assert(!ids.has(id),'replaced '+id);ids.add(id)}
 const glb=[...new Set([...ids,...COVER])].filter(id=>!(id in PROP_SIZE)&&!(id in houses)&&!(id in village)&&!(id in alpine)&&!(id in flora)||fs.existsSync('public/valley/'+id+'.glb'))
 for(const id of [...Object.keys(BUILDINGS),...Object.keys(MODEL_SIZE)])assert(ids.has(id),'placed '+id)
 assert.deepEqual(glb.sort(),Object.keys(report).sort())
 // What the player builds is not there before they have built it.
 const made=new Set([...PARTS.map(p=>p.thing),'camp_sign','smoke_rack_full'])
 assert(Object.keys(PROP_SIZE).every(id=>ids.has(id)||made.has(id)),'every prop placed')
 for(const id of glb){
  const b=fs.readFileSync('public/valley/'+id+'.glb')
  assert.equal(createHash('sha256').update(b).digest('hex'),report[id].sha256)
 }
 for(const b of a.blocks){
  if(b.kind==='bridge')continue
  // No corner or side of anything solid reaches into a road.
  const w=b.turn?.w??b.w,d=b.turn?.d??b.d,c=Math.cos(b.turn?.yaw??0),s=Math.sin(b.turn?.yaw??0)
  for(const u of [-.5,0,.5])for(const v of [-.5,0,.5])
   assert(distances(b.x+u*w*c+v*d*s,b.z-u*w*s+v*d*c).edge>0,'road '+JSON.stringify(b))
 }
 const stations=a.blocks.filter(b=>b.kind==='station').length
 const trees=a.sites.filter(s=>s.solid?.kind==='tree')
 const species=new Set(trees.map(s=>s.id))
 console.log('stations',stations,'trees',trees.length,'species',species.size)
 assert(stations>=75,'expanded towns stations '+stations)
 assert(trees.length>=20000,'dense forest trees '+trees.length)
 assert.deepEqual([...species].sort(),Object.keys(TREES).sort())
 // Shops are at market doors and taps, racks and boards stand on dry ground off the road.
 assert.equal(a.services.filter(s=>s.kind==='market').length,lots.filter(l=>l.id==='market').length)
 for(const s of a.services)assert(distances(s.x,s.z).edge>.5&&surfaceAt(s.x,s.z)!=='water','service '+JSON.stringify(s))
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
 assert.equal(surfaceAt(roadX(-64),-64),'asphalt')
 for(let z=-108;z<=108;z++)assert(Math.abs(height(roadX(z+1),z+1)-height(roadX(z),z))<.35)
})
test('stream terrain equals physics, no lab ramps',()=>{
 for(const t of layout()){
  const p=generate(t).position
  for(let i=0;i<p.length;i+=33)assert(Math.abs(height(p[i],p[i+2])-p[i+1])<.0001)
 }
 assert(!buildWorld().blocks.some(b=>b.kind==='fixture'))
})
test('the repair shop door is open and its walls are solid',()=>{
 const g=new Game(),l=lots.find(l=>l.id==='repair_shop')
 try{
  // Colliders stream round the truck.
  g.chassis.setTranslation({x:l.x+Math.sin(l.yaw)*14,y:height(l.x,l.z)+2,z:l.z+Math.cos(l.yaw)*14},true)
  g.step({});g.step({})
  const y=height(l.x,l.z)+1,dir={x:-Math.sin(l.yaw),y:0,z:-Math.cos(l.yaw)}
  const cast=u=>{const [x,z]=inLot(l,u,l.d/2+3);return g.world.castRay(new R.Ray({x,y,z},dir),30,true)?.timeOfImpact??99}
  assert(cast(.8)>10,'drive in '+cast(.8))
  assert(cast(5)<5,'front wall '+cast(5))
 }finally{g.dispose()}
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
  assert.equal(g.chassis.translation().z,-82)
  // The barn by the road is solid from every side.
  const barn=lots.find(l=>l.id==='barn'&&l.town==='Çamlıgöl'),dx=barn.x-roadX(barn.z)
  const hit=g.world.castRay(new R.Ray({x:roadX(barn.z),y:height(barn.x,barn.z)+2,z:barn.z},{x:Math.sign(dx),y:0,z:0}),Math.abs(dx),true)
  assert(hit&&hit.timeOfImpact<Math.abs(dx))
 }finally{g.dispose()}
})
