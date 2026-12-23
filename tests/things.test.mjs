import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {RACK,ROOF} from '../src/simulation/camp.ts'
import {stoneKg,LIFT,TIMBER,CUT,boughs} from '../src/simulation/things.ts'
import {saveGame,loadGame} from '../src/simulation/save.ts'
import {Gait} from '../src/simulation/gait.ts'
import {toScreen,toWorld} from '../src/client/mapView.ts'

await R.init();useValley(true)
const HOME={x:98,z:44}
const g=new Game();g.goHome();for(let i=0;i<20;i++)g.step({});g.leave()
const near=(id,p=HOME,r=30)=>g.camp.things.near(p.x,p.z,r).filter(s=>s.id===id).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]
// Stands next to a thing and looks at it.
function look(s,d=1.5,h=.4){
 for(let a=0;a<6.28;a+=.3){
  const x=s.x-Math.sin(a)*(d+Math.max(s.w,s.d)/2),z=s.z-Math.cos(a)*(d+Math.max(s.w,s.d)/2),y=s.y+1.62
  const t=g.camp.findTarget({x,y,z},a,Math.atan2(s.y+s.h*h-y,Math.hypot(s.x-x,s.z-z)),g.chassis)
  if(t&&(t.site===s||t.tree===s||t.rack?.site===s||t.fire&&Math.hypot(t.fire.x-s.x,t.fire.z-s.z)<.1||t.tent&&Math.hypot(t.tent.x-s.x,t.tent.z-s.z)<.1)){g.camp.follow(x,z);return t}
 }
 assert.fail('cannot aim at '+s.id)
}
// Plays the arc without a miss until the axe is put away.
const work=(until=()=>false)=>{for(let i=0;i<60*60&&!until()&&(g.camp.work||g.camp.falls.length);i++){const w=g.camp.work;if(w&&!w.stroke&&Math.abs(w.needle-w.zone.at)<w.zone.wide*.4)g.camp.strike();g.camp.step(1/60)}}

test('camps: the hearth lights with wood and matches; the tent of another camp sleeps and stays',()=>{
 g.camp.backpack.add('matches',1);g.camp.backpack.add('brush',2)
 const f=look(near('camp_fire'));assert.equal(f.kind,'fire');assert(!f.canLight);g.camp.stokeFire(f.fire.id);g.camp.interact(look(near('camp_fire')),1);assert(f.fire.lit)
 assert(!near('camp_tent'),'the own camp starts without a tent')
 const far=g.terrain.sites.filter(s=>s.id==='camp_tent').sort((a,b)=>Math.hypot(a.x-HOME.x,a.z-HOME.z)-Math.hypot(b.x-HOME.x,b.z-HOME.z))[0],t=look(far);assert.equal(t.kind,'tent');assert.equal(g.camp.packTent(t.tent.id).ok,false)
 const day=g.time.day;g.time.setTime(22);assert(g.camp.sleepInTent(t.tent.id,g.time).ok);assert.equal(g.time.day,day+1);g.time.setTime(12)
})
test('seats: the eye goes down to the chair and a step gets up',()=>{
 const t=look(near('camp_chair'));assert.equal(t.kind,'seat')
 g.sit(t.site);assert(g.walker.seat);assert(Math.abs(g.walker.eye().y-t.site.y-1.19)<.05)
 for(let i=0;i<30;i++)g.step({});assert(g.walker.seat,'stays seated');assert(g.camp.needs.resting)
 g.walk.forward=1;g.step({});g.walk.forward=0;assert(!g.walker.seat)
})
test('chair and lantern: into the hands, the trunk and back on the ground',()=>{
 const c=near('camp_chair');assert.equal(g.camp.alt(look(c)),'');assert.equal(g.camp.hand.id,'camp_chair')
 assert(!near('camp_chair',c,.5));g.camp.interact({kind:'stow'},1);assert.equal(g.camp.trunk.count('chair'),1);assert.equal(g.camp.hand,null)
 assert(g.camp.takeFromTrunk('chair').ok);assert.equal(g.camp.hand.id,'camp_chair')
 g.camp.putDown({x:c.x,y:c.y,z:c.z},0);assert.equal(g.camp.hand,null);assert.equal(g.camp.things.placed.length,1)
 const l=near('oil_lantern');g.camp.interact(look(l),1);assert(g.camp.hand.lit);g.camp.toggleTorch();assert(!g.camp.hand.lit);g.camp.toggleTorch()
 g.camp.putDown({x:HOME.x+3,y:l.y,z:HOME.z},0);assert(g.camp.things.placed.some(s=>s.id==='oil_lantern'&&s.lit))
})
test('stones: a small one lifts with its collider and lies where it is put; a cliff does not',()=>{
 const all=g.terrain.sites.filter(s=>s.id==='mossy_rock'),s=all.find(s=>stoneKg(s)<LIFT.roll&&s.solid),big=all.find(s=>stoneKg(s)>LIFT.roll)
 const b=s.solid;g.camp.interact({kind:'stone',site:big},1);assert.equal(g.camp.hand,null)
 g.camp.interact({kind:'stone',site:s},1);assert.equal(g.camp.hand,s);assert(!g.terrain.blocks.includes(b))
 const f=g.walker.feet();let ok=false
 for(let a=0;a<6.3&&!ok;a+=.4){g.camp.putDown(f,a);ok=!g.camp.hand}
 assert(ok);const p=g.camp.things.placed.at(-1);assert.equal(p.id,'mossy_rock');assert(g.terrain.blocks.includes(p.solid));assert(Math.hypot(p.x-f.x,p.z-f.z)<4)
})
test('axe: from the block, through a fallen log and a tree; wood goes on the roof with its weight',()=>{
 const block=near('chop_block');g.camp.interact(look(block),1);assert.equal(g.camp.backpack.count('axe'),1);assert.equal(block.id,'chop_block_bare')
 const log=near('log_stack'),before=g.camp.backpack.count('wood')
 g.camp.interact(look(log),1);assert(g.camp.work);work();assert.equal(g.camp.backpack.count('wood'),before+TIMBER.log_stack*CUT.wood)
 const tree=g.terrain.sites.filter(s=>s.id==='spruce').sort((a,b)=>Math.hypot(a.x-98,a.z-44)-Math.hypot(b.x-98,b.z-44))[0]
 g.camp.interact(look(tree,1.3-Math.max(tree.w,tree.d)/2,.1),1);const job=g.camp.work;assert.equal(job.job,'fell')
 // A tap beside the painted part costs time, not the tree.
 for(let i=0;i<30;i++)g.camp.step(1/60);job.phase=Math.asin(job.zone.at/74)+Math.PI*.6;assert(Math.abs(job.needle-job.zone.at)>job.zone.wide);g.camp.strike();for(let i=0;i<80;i++)g.camp.step(1/60);assert.equal(job.done,0)
 work(()=>g.camp.work!==job);assert.equal(job.done,job.need);assert(!g.terrain.blocks.includes(tree.solid),'way is clear');work(()=>!g.camp.falls.length)
 const lie=id=>g.camp.things.placed.filter(s=>s.id===id);assert(lie('tree_stump').length)
 const trunk=lie('felled_trunk')[0];assert(trunk);assert(g.terrain.blocks.includes(trunk.solid))
 // Bare first, then it is logs.
 const arms=boughs(g.camp.things,trunk);assert(arms.length>=2);assert(!lie('fallen_log').length)
 for(const b of arms)if(lie('bough_fir').includes(b)){g.camp.interact({kind:'bough',site:b,label:''},1);work(()=>!lie('bough_fir').includes(b))}
 g.camp.work=null;assert(!lie('felled_trunk').length);assert(!g.terrain.blocks.includes(trunk.solid));const logs=lie('fallen_log');assert(logs.length>=2)
 const had=g.camp.backpack.count('wood'),long=logs[0].w;g.camp.backpack.remove('wood',99);g.camp.interact({kind:'timber',site:logs[0],label:''},1);work(()=>g.camp.backpack.count('wood')>0)
 assert.equal(g.camp.backpack.count('wood'),CUT.wood);assert(!lie('fallen_log').includes(logs[0])||logs[0].w<long);g.camp.work=null;g.camp.backpack.add('wood',had)
 const kg=g.chassis.mass(),wood=g.camp.backpack.count('wood');g.camp.interact({kind:'roof'},1);assert.equal(g.camp.roofWood,Math.min(ROOF.max,wood));g.step({})
 assert(Math.abs(g.chassis.mass()-kg-g.camp.roofWood*ROOF.kg)<1)
})
test('wood rack: every take shows, and the hours fill it again',()=>{
 const k=g.camp.racks.find(k=>k.site&&!k.own),bp=g.camp.backpack
 for(let n=RACK.full;n>0;n-=2){bp.remove('wood',99);assert.match(g.camp.interact({kind:'rack',rack:k},1),/\+2/);assert.equal(k.left,n-2);assert.equal(k.site.id,'wood_rack_'+(n-2))}
 assert.match(g.camp.interact({kind:'rack',rack:k},1),/boş/)
 g.camp.clock+=RACK.refillMin*3+1;g.camp.step(1/60);assert.equal(k.left,3);assert.equal(k.site.id,'wood_rack_4')
})
test('all of it comes back from a save',()=>{
 g.mark={x:200,z:-300};const hearth=g.camp.fires.find(f=>f.fixed);hearth.fuel=200;hearth.lit=true
 const s=JSON.parse(JSON.stringify(saveGame(g))),h=new Game()
 assert(loadGame(h,s));const a=g.camp,b=h.camp
 assert.equal(b.things.placed.length,a.things.placed.length);assert.equal(b.things.gone.length,a.things.gone.length);assert.equal(b.roofWood,a.roofWood)
 assert.equal(b.racks.find(k=>k.site?.id==='wood_rack_4')?.left,3);assert(b.fires.some(f=>f.fixed&&f.lit));assert.deepEqual(h.mark,g.mark)
 assert.equal(h.terrain.blocks.length,g.terrain.blocks.length)
 // Anything may arrive from outside.
 assert(loadGame(h,{...s,camp:{...s.camp,things:{gone:[[1],null,['x',2,3]],placed:[['mossy_rock',1e9],['bomb',0,0,0,0,1,1,1,0,0]]},hand:['bomb',1,1,1],racks:[['no',1,1]]}}))
 assert.equal(h.camp.things.placed.length,0);assert.equal(h.camp.hand,null);h.dispose()
})
test('gait: one foot a step, a steady head, still when standing',()=>{
 const t=new Gait();let n=0,lo=1,hi=-1
 for(let i=0;i<600;i++){t.step(1/60,2.6,0,true,0);if(t.foot)n++;if(i>120){lo=Math.min(lo,t.y);hi=Math.max(hi,t.y)}}
 assert(n>20&&n<30,'steps '+n);assert(hi-lo>.015&&hi-lo<.05,'rise '+(hi-lo));assert(Math.abs(t.x)<.03&&Math.abs(t.roll)<.01)
 for(let i=0;i<240;i++)t.step(1/60,0,0,true,0);assert(Math.abs(t.y)<.006&&t.foot===0)
})
test('map: what is under a finger is where the mark goes, at any turn and zoom',()=>{
 for(const e of [{x:98,z:44,k:.4,turn:1.1,cx:120,cy:90,w:240,h:160},{x:-500,z:700,k:4,turn:0,cx:400,cy:300,w:800,h:600}]){
  const [x,y]=toScreen(e,e.x+37,e.z-12),p=toWorld(e,x,y);assert(Math.hypot(p.x-e.x-37,p.z-e.z+12)<1e-6);const c=toScreen(e,e.x,e.z);assert.deepEqual(c.map(Math.round),[e.cx,e.cy])
 }
})
test.after(()=>g.dispose())
