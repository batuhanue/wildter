import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley,distances} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {CABIN,FINISHED} from '../src/simulation/land.ts'
import {saveGame,loadGame} from '../src/simulation/save.ts'
import {surfaceAt} from '../src/world.ts'

await R.init()
useValley(true)

test('plots for sale lie on dry grass beside a road, spread over the valley, priced apart from the cabin',()=>{
 const g=new Game()
 try{
  const plots=g.land.plots
  assert.ok(plots.length>=6,`only ${plots.length} plots`)
  for(const p of plots){
   assert.equal(surfaceAt(p.x,p.z),'grass')
   const e=distances(p.x,p.z).edge
   assert.ok(e>8&&e<46,`${p.id} edge ${e}`)
   assert.ok(p.price>=400&&p.price<=1300,`${p.id} price ${p.price}`)
   for(const q of plots)if(q!==p)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>200)
   assert.ok(!g.terrain.blocks.some(b=>Math.abs(p.x-b.x)<b.w/2+7&&Math.abs(p.z-b.z)<b.d/2+7),`${p.id} blocked`)
  }
  // Deterministic: every player sees the same plots.
  const h=new Game()
  try{assert.deepEqual(h.land.plots.map(p=>[p.id,p.x,p.z,p.price]),plots.map(p=>[p.id,p.x,p.z,p.price]))}
  finally{h.world.free()}
 }finally{g.world.free()}
})

test('buy plot, bring materials, pay the builder, cabin stands and survives save/load',()=>{
 const g=new Game(),h=new Game()
 try{
  const p=g.land.plots[0]
  g.freight.money=p.price-1
  assert.equal(g.land.buy(p.id).ok,false)
  g.freight.money=p.price+CABIN.fee+5
  assert.equal(g.land.action(p),'buy')
  assert.equal(g.land.buy(p.id).ok,true)
  assert.equal(g.freight.money,CABIN.fee+5)
  assert.equal(g.land.build(p.id).ok,false,'no materials yet')
  // Several trips with a 6-slot backpack.
  while(g.land.action(p)==='deposit'){
   g.camp.backpack.clear()
   g.camp.backpack.add('wood',24);g.camp.backpack.add('metal',6)
   assert.equal(g.land.deposit(p.id,g.camp.backpack).ok,true)
  }
  assert.equal(p.state.wood,CABIN.wood);assert.equal(p.state.metal,CABIN.metal)
  assert.equal(g.land.action(p),'build')
  assert.equal(g.land.build(p.id).ok,true)
  assert.equal(g.freight.money,5)
  assert.equal(p.collider,undefined)
  // Half way: a save mid-build keeps the stage.
  for(let t=0;t<CABIN.stageTime*1.5*60;t++)g.land.step(1/60)
  const mid=p.state.stage
  assert.ok(mid>=2&&mid<FINISHED)
  loadGame(h,JSON.parse(JSON.stringify(saveGame(g))))
  assert.equal(h.land.plots[0].state.stage,mid)
  assert.equal(h.land.plots[0].state.owned,true)
  for(let t=0;t<CABIN.stageTime*FINISHED*60;t++)g.land.step(1/60)
  assert.equal(p.state.stage,FINISHED)
  assert.ok(p.collider,'finished cabin is solid')
  assert.equal(g.land.home(),p)
  loadGame(h,JSON.parse(JSON.stringify(saveGame(g))))
  assert.equal(h.land.home()?.id,p.id)
  assert.ok(h.land.plots[0].collider)
  // A damaged land entry is ignored, the rest stays unowned.
  const s=saveGame(g);s.land=[{id:'nope',stage:4},'x']
  loadGame(h,s)
  assert.equal(h.land.plots.some(q=>q.state.owned),false)
  assert.equal(h.land.plots[0].collider,undefined)
 }finally{g.world.free();h.world.free()}
})

test('on foot, looking at a plot offers to buy it; a finished cabin offers a bed',()=>{
 const g=new Game()
 try{
  const p=g.land.plots[1]
  const eye={x:p.x,y:p.y+1.6,z:p.z-4}
  let t=g.camp.findTarget(eye,0,-.15,g.chassis)
  assert.equal(t?.kind,'plot')
  assert.match(t.label,/Satın al/)
  assert.match(t.label,new RegExp(String(p.price)))
  g.freight.money=p.price;g.land.buy(p.id)
  t=g.camp.findTarget(eye,0,-.15,g.chassis)
  assert.match(t.label,/Odun 0\/18/)
  Object.assign(p.state,{wood:18,metal:6,stage:4})
  t=g.camp.findTarget(eye,0,-.1,g.chassis)
  assert.match(t.label,/uyu/)
  const before=g.time.day
  g.time.minutes=22*60
  const r=g.camp.sleep(g.time)
  assert.ok(r.ok);assert.equal(g.time.day,before+1)
 }finally{g.world.free()}
})
