import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import fs from 'node:fs'
import {useValley} from '../src/valley.ts'
import {height} from '../src/world.ts'
import {Game} from '../src/simulation/game.ts'
import {HOME} from '../src/home.ts'
import {Story,CHAPTERS} from '../src/simulation/story.ts'
import {CLOTH} from '../src/simulation/shelter.ts'
import {guide} from '../src/simulation/guide.ts'
import {RACK,WATER} from '../src/simulation/camp.ts'
import {saveGame,loadGame} from '../src/simulation/save.ts'
await R.init();useValley(true)

test('chapters: every step has a text and one cause, ids are unique, the Android copy is the same',()=>{
 const ids=CHAPTERS.flatMap(c=>c.missions.map(m=>m.id));assert.equal(new Set(ids).size,ids.length)
 for(const m of CHAPTERS.flatMap(c=>c.missions)){assert(m.xp>0&&m.steps.length);for(const s of m.steps)assert(s.text&&!!s.on!==!!s.has,m.id)}
 assert.equal(fs.readFileSync('godot/data/chapters.json','utf8'),fs.readFileSync('src/simulation/chapters.json','utf8'))
})
test('story: steps, levels, order and saves',()=>{
 const s=new Story();let paid=0;s.pay=n=>paid+=n;s.look();assert.equal(s.news.shift().kind,'step')
 s.tell('tarp');assert.equal(s.step.i,0);s.tell('metal',9);assert.equal(s.count[0],4);assert.equal(s.step.i,2)
 const again=new Story();again.restore(JSON.parse(JSON.stringify(s.snapshot())));assert.deepEqual(again.count,s.count)
 s.tell('plant',4);s.tell('tie',4);assert.equal(s.now.id,'su');assert(s.level>=2);assert(s.news.some(n=>n.kind==='mission'&&n.text==='Barınak'))
 // The rest of the chapter, in order; what has to be so waits for its turn.
 const facts={money:0};s.fact=w=>facts[w]??0;facts.hard=1
 for(let g=0;s.now&&g<200;g++){const t=s.step.step;if(t.on)s.tell(t.on,t.n??1);else{facts[t.has]=t.n??1;if(t.has==='level'&&s.level<t.n)s.tell('fish',50);facts.level=s.level;s.look()}}
 assert.equal(s.now,null);assert.equal(s.done.size,CHAPTERS[0].missions.length);assert(paid>0);assert(s.level>=9)
 for(const bad of [null,5,{done:'x',count:[1e9],xp:-4},{chapter:99,done:['nope'],at:'su',count:['a']}]){again.restore(bad);again.look();assert(again.xp>=0)}
})
const aim=(g,p)=>{const e=g.walker.eye(),dx=p.x-e.x,dy=p.y-e.y,dz=p.z-e.z;g.walk.yaw=Math.atan2(dx,dz);g.walk.pitch=Math.atan2(dy,Math.hypot(dx,dz));return g.camp.findTarget(e,g.walk.yaw,g.walk.pitch,g.chassis)}
const to=(g,x,z)=>{g.walker.dispose();const W=g.walker.constructor;g.walker=new W(g.world,{x,y:height(x,z)+.05,z});for(let i=0;i<4;i++)g.step({brake:1})}
const walk=(g,x,z)=>{for(let i=0;i<900;i++){const f=g.walker.feet(),dx=x-f.x,dz=z-f.z;if(Math.hypot(dx,dz)<.25)break;Object.assign(g.walk,{forward:1,yaw:Math.atan2(dx,dz),hold:false});g.step({brake:1})}g.walk.forward=0;g.step({brake:1})}
const hold=(g,p,ticks=130)=>{const t=aim(g,p);assert.equal(t?.kind,'shelter',t?.label);g.camp.interact(t,0);g.walk.hold=true;for(let i=0;i<ticks&&(i<2||g.camp.shelter.work);i++)g.step({brake:1});g.walk.hold=false;g.step({brake:1});return t}
test('the first two missions, by hand',()=>{
 const g=new Game();g.goHome();assert(g.walker,'on foot');const c=g.camp,s=c.shelter
 assert(!c.tents.some(t=>Math.hypot(t.x-HOME.x,t.z-HOME.z)<25),'no tent waits at the camp')
 // Pipes lie about; the mark leads from one to the next.
 for(let i=0;i<4;i++){const q=guide(g);assert(q&&Math.hypot(q.x-HOME.x,q.z-HOME.z)<30);to(g,q.x+.9,q.z);const t=aim(g,q);assert.equal(t?.kind,'pickup',t?.label);c.interact(t,0)}
 assert.equal(c.backpack.count('metal'),4);assert.equal(g.story.step.i,1)
 const tp=c.trunkPoint(g.chassis),b=g.chassis.translation(),l=Math.hypot(tp.x-b.x,tp.z-b.z);to(g,tp.x+(tp.x-b.x)/l*1.1,tp.z+(tp.z-b.z)/l*1.1)
 c.interact(aim(g,tp),0);assert.match(aim(g,tp).label,/Branda/);c.interact(aim(g,tp),0);assert.equal(c.backpack.count('tarp'),1)
 // A level spot in the camp: the first pole goes where the player looks.
 let set=false
 for(const [x,z] of [[HOME.x+1,HOME.z+4],[HOME.x+3,HOME.z+3],[HOME.x+5,HOME.z],[HOME.x+6,HOME.z+5],[HOME.x+9,HOME.z+2]]){for(let k=0;k<8&&!set;k++){to(g,x,z);const e=g.walker.eye(),t=aim(g,{x:e.x+Math.sin(k*.785)*3,y:e.y-1.62,z:e.z+Math.cos(k*.785)*3});if(t?.kind==='shelter'&&s.ghost?.ok){hold(g,{x:e.x+Math.sin(k*.785)*3,y:e.y-1.62,z:e.z+Math.cos(k*.785)*3});set=true}}if(set)break}
 assert(set,'a place was found');assert.equal(s.posts,1)
 // Letting go too early leaves the pole out.
 const next=()=>s.planted.findIndex(p=>!p)
 {const f=s.foot(next());to(g,f.x+(f.x-s.at.x)*.7,f.z+(f.z-s.at.z)*.7);hold(g,{...f,y:f.y+.25},30);for(let i=0;i<60;i++)g.step({brake:1});assert.equal(s.posts,1)}
 while(s.posts<4){const f=s.foot(next()),n=s.posts;to(g,f.x+(f.x-s.at.x)*.7,f.z+(f.z-s.at.z)*.7);hold(g,{...f,y:f.y+.25});assert.equal(s.posts,n+1)}
 assert.equal(c.backpack.count('metal'),0)
 // The canvas: tied, carried round, tied again. It never stretches far, never sinks, never blows up.
 let worst=0
 for(const i of [0,1,2,3]){
  const f=s.foot(i),k=1.45,x=s.at.x+(f.x-s.at.x)*k,z=s.at.z+(f.z-s.at.z)*k
  if(i===0)to(g,x,z);else walk(g,x,z)
  assert(i===0||s.held>=0,'still in the hand at '+i);const q=s.top(i);hold(g,{...q,y:q.y-.1});assert(s.tied[i],'tied '+i)
  for(let a=0;a<s.pos.length;a+=3){assert(Number.isFinite(s.pos[a]));worst=Math.max(worst,height(s.pos[a],s.pos[a+2])-s.pos[a+1])}
 }
 assert(worst<.12,'sinks '+worst);assert(s.done);for(let i=0;i<200;i++)g.step({brake:1})
 const mid=(3*8+3)*3,roof=s.pos[mid+1]-height(s.pos[mid],s.pos[mid+2]);console.log('# roof',roof);assert(roof>.95&&roof<1.6,'the middle hangs at '+roof.toFixed(2))
 let still=0;const was=Float32Array.from(s.pos);for(let i=0;i<30;i++)g.step({brake:1});for(let a=0;a<was.length;a++)still=Math.max(still,Math.abs(was[a]-s.pos[a]));assert(still<.12,'flutters by '+still)
 assert.equal(g.story.now.id,'su')
 // Brushwood, fire, lake water in the pot, the can.
 for(let i=0;i<4;i++){const q=guide(g);to(g,q.x+.9,q.z);const t=aim(g,q);assert.equal(t?.kind,'pickup',t?.label);c.interact(t,0)}
 const fire=c.fires.reduce((a,f)=>Math.hypot(f.x-HOME.x,f.z-HOME.z)<Math.hypot(a.x-HOME.x,a.z-HOME.z)?f:a);assert.equal(fire.fuel,0)
 const F={kind:'fire',fire};assert.match(c.interact(F,0),/boş/);for(let i=0;i<4;i++)c.stokeFire(fire.id)
 assert.match(c.interact(F,0),/Kibrit/);c.trunkOpen=true;c.takeFromTrunk('matches');c.takeFromTrunk('pot');c.interact(F,0);assert(fire.lit)
 assert.match(c.interact({kind:'water'},0),/Tencere/);assert.equal(c.hand.id,'pot');c.interact(F,0);assert.equal(c.hand,null)
 assert.match(c.interact(F,0),/kaynamadı/);for(let i=0;i<WATER.boil*60+5;i++)c.step(1/60)
 const had=c.can;c.interact(F,0);assert.equal(c.can,Math.min(WATER.can,had+WATER.pot));assert.equal(c.backpack.count('pot'),1);assert.equal(g.story.now.id,'odunluk')
 const thirst=c.needs.thirst=40;c.drink();assert(c.needs.thirst>thirst&&c.can<had+WATER.pot)
 // The camp's own rack is empty and is filled by hand.
 const rack=c.racks.find(k=>k.own);assert.equal(rack.left,0);c.backpack.add('wood',5);c.interact({kind:'rack',rack},0);assert.equal(rack.left,5);assert.equal(rack.site.id,'wood_rack_6')
 // All of it is still so after a load, and packing up gives everything back.
 const h=new Game();loadGame(h,JSON.parse(JSON.stringify(saveGame(g))));const d=h.camp
 assert(d.shelter.done&&d.tents.some(t=>t.id==='shelter'));assert.equal(d.can,Math.round(c.can*100)/100);assert.equal(d.racks.find(k=>k.own).left,5);assert.equal(h.story.now.id,'odunluk');assert.equal(h.story.xp,g.story.xp)
 assert(d.packTent('shelter').ok);assert.equal(d.backpack.count('metal'),4);assert.equal(d.backpack.count('tarp'),1);assert(!d.shelter.at)
 assert(CLOTH.w>3);g.dispose();h.dispose()
})
