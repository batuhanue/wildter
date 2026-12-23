import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import '../src/client/procedural.ts'
import {houses} from '../src/client/houses.ts'
import {useValley,streams,lakes,waterLevel} from '../src/valley.ts'
import {height} from '../src/world.ts'
import {Game} from '../src/simulation/game.ts'
import {Walker} from '../src/simulation/walker.ts'
import {BOX,GATE,HOLD,LEAF,RUN,inside,leafSite,run,spot} from '../src/simulation/barn.ts'

await R.init()
useValley(true)
const size=id=>{const b=new T.Box3();for(const g of houses[id]()[0]){g.computeBoundingBox();b.union(g.boundingBox)}return {b,s:b.getSize(new T.Vector3()),c:b.getCenter(new T.Vector3())}}
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m}: ${a} ~ ${b}`)

test('the numbers of the doors are those of the models',()=>{
 const barn=size('barn'),leaf=size('barn_door'),hold=size('barn_inside')
 near(barn.c.x,BOX.x,.02,'middle');near(barn.s.x,BOX.w,.02,'width');near(barn.s.y,BOX.h,.02,'height');near(barn.s.z,BOX.d,.02,'depth')
 near(leaf.s.x,LEAF.w,.02,'leaf width');near(leaf.s.y,LEAF.h,.02,'leaf height');near(leaf.s.z,LEAF.d,.02,'leaf depth');near(leaf.b.min.y,LEAF.y,.02,'leaf foot')
 near(hold.c.x,HOLD.x,.02,'inside');near(hold.s.x,HOLD.w,.02,'inside width');near(hold.s.y,HOLD.h,.02,'inside height');near(hold.s.z,HOLD.d,.02,'inside depth');near(hold.b.min.y,HOLD.y,.02,'floor')
})

test('two leaves cover the doorway when shut and clear it when open',()=>{
 const s={id:'barn',x:40,y:3,z:-20,yaw:.7,w:BOX.w,h:BOX.h,d:BOX.d}
 const p=spot(s,2,5),q=inside(s,p.x,p.z);near(q.x,2,1e-9,'x');near(q.z,5,1e-9,'z')
 const mid=(i,o)=>{const l=leafSite(s,i,o);return inside(s,l.x,l.z).x}
 assert.ok(mid(0,0)-LEAF.w/2<-GATE.half&&mid(1,0)+LEAF.w/2>GATE.half,'shut: to both posts');near(mid(0,0)+LEAF.w/2,mid(1,0)-LEAF.w/2,.06,'they meet')
 assert.ok(mid(0,1)+LEAF.w/2<-GATE.half+.1&&mid(1,1)-LEAF.w/2>GATE.half-.1,'open: out of the way')
 assert.ok(run(.4,0)>run(.4,1),'one after the other');near(run(1,1),RUN.way,1e-9,'all the way')
})

test('every barn of the valley has a gate; shut it stops a walker and a truck, open it lets both in',()=>{
 const g=new Game(),b=g.camp.barns;assert.ok(b.list.length>=15,b.list.length+' barns')
 const blocks=new Set(g.terrain.blocks);for(const x of b.list)assert.ok(blocks.has(x.gate),'its gate stands')
 const barn=b.near(-2,-72),site=barn.site,out=spot(site,0,RUN.out+1.7),deep=spot(site,0,2),yaw=Math.atan2(deep.x-out.x,deep.z-out.z)
 const stand=()=>{g.walker?.dispose();g.walker=new Walker(g.world,{x:out.x,y:height(out.x,out.z),z:out.z});g.walk={forward:0,strafe:0,run:false,jump:false,yaw};for(let i=0;i<30;i++)g.step({})}
 const walk=s=>{g.walk={forward:1,strafe:0,run:false,jump:false,yaw};for(let i=0;i<s*60;i++)g.step({});const p=g.walker.rigid.translation();return inside(site,p.x,p.z)}
 g.goHome();g.leave();stand();assert.ok(walk(2.5).z>RUN.out,'the shut gate holds')
 stand();const look=q=>g.camp.findTarget({x:q.x,y:height(q.x,q.z)+1.7,z:q.z},yaw,0,g.chassis),t=look(out)
 assert.equal(t?.kind,'gate');assert.match(t.label,/Aç/);assert.equal(g.camp.interact(t),'');assert.equal(barn.to,1);assert.deepEqual(b.heard.map(h=>h.id),['gate'])
 for(let i=0;i<60*RUN.time+10;i++)g.step({});assert.equal(barn.open,1);assert.equal(b.heard.at(-1).id,'gatestop')
 const at=walk(3.5);assert.ok(at.z<4,'walked in to '+at.z);assert.ok(Math.abs(g.walker.rigid.translation().y-(height(deep.x,deep.z)))<1.8)
 assert.ok(g.camp.roofed(deep.x,deep.z)&&!g.camp.roofed(out.x,out.z),'a roof inside, none before the door')
 const side=spot(site,2.6,RUN.out+1.2);assert.match(look(side)?.label??'',/Kapat/)
 // The truck drives out of it (it is set down facing the yard) through the open gate, and not through the shut one.
 const out2=open=>{
  g.walker?.dispose();g.walker=null;const p=spot(site,0,1.2);g.camp.barns.reset();if(open)b.use(barn,[]);g.reset({x:p.x,y:height(p.x,p.z)+1.35,z:p.z})
  for(let i=0;i<40;i++)g.step({brake:1});const from=g.chassis.translation();assert.ok(Math.abs(inside(site,from.x,from.z).z-1.2)<.3,"set down in the barn");for(let i=0;i<300;i++)g.step({throttle:.45});const q=g.chassis.translation();return inside(site,q.x,q.z)
 }
 const held=out2(false),gone=out2(true);assert.ok(held.z<RUN.out-1.5,'held inside at '+held.z);assert.ok(gone.z>RUN.out+2,'out in the yard at '+gone.z)
})

test('it does not shut on the truck, is saved open and is shut in a new valley',()=>{
 const g=new Game(),b=g.camp.barns,barn=b.near(-2,-72);b.use(barn,[])
 const mid=spot(barn.site,.4,RUN.out);assert.equal(b.use(barn,[mid]),'Kapının arası dolu');assert.equal(barn.to,1)
 const kept=b.snapshot();assert.equal(kept.length,1)
 const h=new Game();h.camp.barns.restore(kept);const o=h.camp.barns.near(-2,-72);assert.equal(o.to,1);assert.equal(o.open,1)
 h.camp.barns.restore([[1,2],'x',null,[NaN]]);assert.equal(h.camp.barns.snapshot().length,1)
 h.camp.barns.reset();assert.equal(o.to,0);assert.equal(b.use(barn,[spot(barn.site,0,1)]),'','a truck deep inside is no hindrance')
})

test('the west brook runs down into Çamlıgöl without a rise',()=>{
 const s=streams.find(s=>Math.hypot(s.x.at(-1)-74,s.z.at(-1)-68)<12);assert.ok(s,'it is there')
 for(let i=1;i<s.level.length;i++)assert.ok(s.level[i]<=s.level[i-1]+1e-4,'falls at '+i)
 near(s.level.at(-1),lakes[0].level,.4,'meets the lake')
 let wet=0;for(let i=4;i<s.x.length-4;i++)if(waterLevel(s.x[i],s.z[i])>height(s.x[i],s.z[i]))wet++
 assert.ok(wet>(s.x.length-8)*.9,`bed under water ${wet}/${s.x.length-8}`)
})
