import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {height} from '../src/world.ts'
import {Game} from '../src/simulation/game.ts'
import {Gear,HUBS} from '../src/simulation/gear.ts'
import {CHANGE,JACK} from '../src/simulation/spare.ts'
import {saveGame,loadGame} from '../src/simulation/save.ts'

await R.init();useValley(true)
const g=new Game();g.goHome();for(let i=0;i<60;i++)g.step({brake:1});g.leave();for(let i=0;i<60;i++)g.step({})
const kit=g.drive.kit,s=kit.spare,run=n=>{for(let i=0;i<n*60;i++)g.step({})}
const at=(x,z)=>{const p=g.chassis.translation(),q=g.chassis.rotation(),y=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x)),c=Math.cos(y),n=Math.sin(y);return {x:p.x+x*c+z*n,z:p.z-x*n+z*c}}
const aim=w=>{const [x,z]=HUBS[w],a=at(x*2.35,z),b=at(x,z),e={x:a.x,y:height(a.x,a.z)+1.62,z:a.z},d=Math.hypot(b.x-a.x,b.z-a.z);return g.camp.findTarget(e,Math.atan2(b.x-a.x,b.z-a.z),Math.atan2(height(b.x,b.z)+.4-e.y,d),g.chassis)}

test('rock taken at speed tears the side, a slow one only cuts the tread',()=>{
 for(const [v,torn] of [[3,false],[9,true]]){const k=new Gear({psi:14});k.step(1/60,HUBS.map(()=>({contact:true,squash:.15,kind:'rock'})),v);assert(k.hole.every(Boolean));assert.deepEqual(k.spare.torn,Array(4).fill(torn));assert.match(k.messages[0],torn?/yanağı/:/patladı/)}
})
test('the jack lifts the wheel off the ground at every corner, and the spare goes on',()=>{
 for(let w=0;w<4;w++){
  kit.hole[w]=s.torn[w]=true;s.good=true;run(10);const from={...g.chassis.translation()}
  let t=aim(w);assert.equal(t?.kind,'wheel',t?.label);assert.equal(t.wheel,w);assert.match(t.label,/yırtık/);assert.equal(g.camp.alt(t),null)
  for(let k=0;k<4;k++){
   t=aim(w);assert.equal(g.camp.interact(t,0),'');assert.equal(s.job.stage,k);run(CHANGE[k].s+.5)
   if(k===1||k===2){assert(!g.drive.wheels[w].contact,`${w}: teker havada`);assert.equal(g.drive.wheels.filter(q=>q.contact).length,3);assert(s.job.wait)}
  }
  assert.equal(s.job,null);run(3);assert(!kit.hole[w]&&!s.torn[w]&&!s.good);assert(g.drive.wheels.every(q=>q.contact))
  const p=g.chassis.translation();assert(Math.hypot(p.x-from.x,p.y-from.y,p.z-from.z)<.12);assert.equal(g.camp.messages.filter(m=>/kaydı/.test(m)).length,0)
 }
})
test('nobody drives off a jack; the state is saved; new tyres are paid for',()=>{
 kit.hole[1]=s.torn[1]=true;s.good=true;g.camp.change(1);run(3.2);g.camp.change(1);run(6)
 g.seatPending=true;g.step({});assert(g.walker,'krikodayken binilmez');s.job=null;run(2)
 s.good=false;const save=JSON.parse(JSON.stringify(saveGame(g)));s.reset();kit.hole[1]=false;assert(loadGame(g,save));assert(s.torn[1]&&!s.good&&kit.worn===2)
 g.leave();run(.2);assert.match(g.camp.change(1),/Stepne/)
 const stack=g.camp.things.all('tyres');assert(stack.length>5);g.freight.money=100
 assert.match(g.camp.interact({kind:'tyres',label:''},0),/param|paran/);g.freight.money=1000;assert.match(g.camp.interact({kind:'tyres',label:''},0),/takıldı/);assert.equal(g.freight.money,1000-2*JACK.price);assert(!kit.hole[1]&&s.good&&!s.torn[1])
})
