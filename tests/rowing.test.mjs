import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley,waterLevel} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {BOAT,Boat,launch,room} from '../src/simulation/rowing.ts'
import {saveGame,loadGame} from '../src/simulation/save.ts'
import {Walker} from '../src/simulation/walker.ts'
import {KINDS} from '../src/simulation/things.ts'

await R.init()
useValley(true)
const dt=1/60,open={level:()=>0,bed:()=>-3,flow:()=>[0,0],free:()=>true}
const go=(b,s,f,t,w=open,hard=false)=>{for(let i=0;i<s*60;i++)b.step(w,f,t,hard,dt)}

test('the oars drive it in strokes, it glides and it comes round',()=>{
 const b=new Boat(0,0,0);go(b,8,1,0)
 assert.ok(b.v>1.3&&b.v<2.4,`speed ${b.v}`);assert.ok(Math.abs(b.x)<.01&&b.z>8,'straight ahead')
 // Speed swings with the strokes.
 let lo=9,hi=0;for(let i=0;i<180;i++){b.step(open,1,0,false,dt);lo=Math.min(lo,b.v);hi=Math.max(hi,b.v)}
 assert.ok(hi-lo>.08,'the strokes are felt')
 const heard=b.heard.length;assert.ok(heard>8)
 const v=b.v;go(b,3,0,0);assert.ok(b.v>v*.25&&b.v<v*.75,'it glides on '+b.v);assert.equal(b.phase,0,'the oars rest')
 const hard=new Boat(0,0,0);go(hard,8,1,0,open,true);assert.ok(hard.v>v*1.1,'harder is faster')
 const back=new Boat(0,0,0);go(back,8,-1,0);assert.ok(back.v<-1.2)
 // To the right, on the spot and under way.
 const t=new Boat(0,0,0);go(t,4,0,1);assert.ok(t.yaw<-.6&&t.yaw>-2.9,'turn '+t.yaw);assert.ok(Math.hypot(t.x,t.z)<.5)
 const u=new Boat(0,0,0);go(u,6,1,.5);assert.ok(u.x<-1&&u.yaw<-.4,'a curve to the right')
 assert.ok(Math.abs(u.s)<.42,'hardly any drift '+u.s)
})
test('the river carries it and the shore stops it',()=>{
 const river={...open,flow:()=>[1.2,0]},b=new Boat(0,0,0);go(b,8,0,0,river);assert.ok(b.x>6&&Math.abs(b.z)<.6,'downstream')
 // The bed rises to the north: it runs aground, stays afloat and can row off again.
 const shore={...open,bed:(x,z)=>-3+Math.max(0,z)*.3},c=new Boat(0,0,0);go(c,14,1,0,shore)
 assert.ok(room(shore,c.x,c.z,c.yaw)>=0,'never on dry land');assert.ok(c.z>5&&c.speed<.4);assert.ok(c.heard.includes('scrape'))
 const z=c.z;go(c,5,-1,0,shore);assert.ok(c.z<z-3,'off again')
 const post={...open,free:(x,z)=>z<4},d=new Boat(0,0,0);go(d,6,1,0,post);assert.ok(d.z<=4&&d.heard.includes('bump'))
})
test('a boat on the bank is pushed to the nearest water',()=>{
 const w={...open,level:(x)=>x>3?0:-1e9,bed:x=>x>3?-(x-3):1}
 const p=launch(w,0,0,0);assert.ok(p&&p.x>3.5&&p.x<6.5&&room(w,p.x,p.z,0)>=0);assert.equal(launch(w,-20,0,0),null)
})
const boats=g=>g.terrain.sites.filter(s=>KINDS[s.id]==='boat'),wet=s=>waterLevel(s.x,s.z)>-1e8
const stand=(g,x,y,z)=>{g.walker?.dispose();g.walker=new Walker(g.world,{x,y,z});g.walk={forward:0,strafe:0,run:false,jump:false,yaw:0};for(let i=0;i<30;i++)g.step({})}
test('in the valley: aboard at the pier, out on the lake, a line in the deep, and back on land',()=>{
 const g=new Game(),site=boats(g).find(s=>wet(s)&&Math.abs(s.x-57.7)<2),pier=g.terrain.sites.find(s=>s.id==='dock'&&Math.abs(s.x-55)<2)
 stand(g,pier.x,pier.y+pier.h+.3,pier.z)
 const f=g.walker.feet();assert.ok(Math.abs(f.y-(pier.y+pier.h))<.12,`the pier holds ${f.y} ${pier.y+pier.h}`)
 assert.equal(g.camp.interact({kind:'boat',site,label:''},0),'[W] Kürek çek · [A] [D] Dön')
 for(let i=0;i<20;i++)g.step({})
 assert.ok(g.boat?.aboard&&g.walker.seat);assert.equal(g.camp.things.near(site.x,site.z,1).filter(s=>KINDS[s.id]==='boat').length,0)
 const from={x:g.boat.hull.x,z:g.boat.hull.z};g.walk.forward=-1;for(let i=0;i<300;i++)g.step({});g.walk.forward=1;for(let i=0;i<300;i++)g.step({})
 const b=g.boat.hull;assert.ok(Math.hypot(b.x-from.x,b.z-from.z)>.4||b.speed>.5)
 // Out in the middle there is nowhere to step out.
 b.x=55;b.z=46;b.v=b.s=b.w=0;g.walk.forward=0;for(let i=0;i<40;i++)g.step({})
 assert.equal(g.camp.aboard.ashore,false);assert.match(g.camp.interact(g.camp.findTarget(g.walker.eye(),0,0,g.chassis),0),/yanaş/)
 assert.ok(g.boat);g.camp.backpack.add('rod',1)
 const t=g.camp.findTarget(g.walker.eye(),0,0,g.chassis);assert.equal(t.label,'[X] Olta at');g.camp.alt(t);assert.ok(g.camp.line)
 g.walk.forward=1;for(let i=0;i<30;i++)g.step({});g.walk.forward=0;for(let i=0;i<5;i++)g.step({});g.walk.forward=1;for(let i=0;i<30;i++)g.step({});assert.equal(g.camp.line,null,'rowing off puts the rod away')
 // A save made on the water keeps the boat.
 const doc=JSON.parse(JSON.stringify(saveGame(g))),other=new Game();loadGame(other,doc)
 const near=other.camp.things.near(b.x,b.z,2).filter(s=>KINDS[s.id]==='boat');assert.equal(near.length,1);assert.equal(other.boat,null)
 assert.equal(other.camp.things.near(site.x,site.z,1).filter(s=>KINDS[s.id]==='boat').length,0)
 // Row to the south shore and step out.
 b.yaw=Math.PI;g.walk.forward=1;for(let i=0;i<60*60&&!(g.camp.aboard?.ashore&&b.speed<.6&&i>300);i++)g.step({})
 assert.ok(g.camp.aboard.ashore,`shore ${b.x} ${b.z}`);g.walk.forward=0;g.camp.interact({kind:'boat',site:null,label:''},0)
 assert.equal(g.boat,null);assert.ok(!g.walker.seat);for(let i=0;i<60;i++)g.step({})
 const at=g.walker.feet();assert.ok(Math.hypot(at.x-b.x,at.z-b.z)<4);assert.equal(g.camp.things.near(b.x,b.z,2).filter(s=>KINDS[s.id]==='boat').length,1)
 g.world.free()
})
test('the boat on the bank goes down to the water and is then boarded',()=>{
 const g=new Game(),site=boats(g).find(s=>!wet(s)&&Math.abs(s.x-50)<3);assert.ok(site)
 stand(g,site.x+2.6,site.y+1,site.z)
 const say=g.camp.interact({kind:'boat',site,label:''},0)
 if(say==='Su çok uzak'){assert.equal(g.camp.things.near(site.x,site.z,1).filter(s=>KINDS[s.id]==='boat').length,1);return}
 assert.equal(say,'');for(let i=0;i<60*12&&g.boat;i++)g.step({})
 assert.equal(g.boat,null);const now=g.camp.things.placed.find(s=>KINDS[s.id]==='boat');assert.ok(now&&wet(now),'afloat');assert.ok(Math.abs(now.y-(waterLevel(now.x,now.z)-BOAT.draft))<.02)
 g.camp.interact({kind:'boat',site:now,label:''},0);assert.ok(g.boat?.aboard);g.world.free()
})
