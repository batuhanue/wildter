import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {height} from '../src/world.ts'
import {Game} from '../src/simulation/game.ts'
import {Gear,HUBS,PUMP,hose,lie} from '../src/simulation/gear.ts'
import {saveGame,loadGame} from '../src/simulation/save.ts'

await R.init();useValley(true)
const g=new Game();g.goHome();for(let i=0;i<30;i++)g.step({brake:1});g.leave();for(let i=0;i<5;i++)g.step({})
const kit=g.drive.kit,run=s=>{for(let i=0;i<s*60;i++)g.step({})}
const at=(x,z)=>{const p=g.chassis.translation(),q=g.chassis.rotation(),y=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x)),c=Math.cos(y),s=Math.sin(y);return {x:p.x+x*c+z*s,z:p.z-x*s+z*c}}
const aim=(from,to,h)=>{const a=at(...from),b=at(...to),e={x:a.x,y:height(a.x,a.z)+1.62,z:a.z},d=Math.hypot(b.x-a.x,b.z-a.z);return g.camp.findTarget(e,Math.atan2(b.x-a.x,b.z-a.z),Math.atan2(height(b.x,b.z)+h-e.y,d),g.chassis)}

test('a cut tyre goes flat, is plugged at the wheel and blown up again',()=>{
 kit.hole[1]=true;run(12);assert.equal(kit.cold[1],0);assert(g.drive.soft.squash[1]>.055&&g.drive.soft.squash[1]>g.drive.soft.squash[0]*1.5,`${g.drive.soft.squash}`);assert(g.drive.soft.grip[1]<.75)
 const t=aim([1.9,1.35],HUBS[1],.4);assert.equal(t?.kind,'wheel');assert.equal(t.wheel,1);assert.match(t.label,/patlak/)
 g.camp.interact(t,0);assert(kit.mending);run(PUMP.mend+.2);assert(!kit.hole[1]&&kit.blowing===1);run(17);assert(Math.abs(kit.cold[1]-14)<1e-6);assert.equal(kit.blowing,0);run(3);assert.equal(kit.pump,null)
})
test('the compressor walks the marks both ways and writes the setting back',()=>{
 let t=aim([-1.9,-1.3],HUBS[2],.4);assert.equal(t?.kind,'wheel');assert.match(t.label,/14,0 psi/)
 g.camp.interact(t,0);assert.equal(kit.pump.goal,11);g.camp.interact(t,0);assert.equal(kit.pump.goal,8);run(5);assert.equal(g.drive.setup.psi,8);assert(kit.cold.every(c=>Math.abs(c-8)<1e-6))
 assert.match(g.camp.interact(t,0),/janttan/);assert.match(g.camp.alt(t),/11 psi/);run(5);assert.equal(g.drive.setup.psi,11);g.drive.setup.psi=14;run(.1);assert.deepEqual(kit.cold,[14,14,14,14])
})
test('boards: off the rack, under a tyre, saved, taken up and hung back',()=>{
 let t=aim([-2,-.95],[-.95,-1.05],1.5);assert.equal(t?.kind,'boards',t?.label);g.camp.interact(t,0);assert.equal(g.camp.hand.id,'boards');assert(!kit.stowed)
 t=aim([-1.9,-1.8],HUBS[2],.4);assert.equal(t?.kind,'wheel');assert.equal(t.side,-1);g.camp.interact(t,0);assert.equal(g.camp.hand,null);assert.equal(kit.boards.length,2)
 const b=kit.boards[0],l=lie(b);assert(kit.on(b.x,b.z)&&!kit.on(b.x+1.5,b.z));assert(Math.abs(l.pitch)<.6&&Number.isFinite(l.y+l.roll))
 kit.hole[3]=true;kit.cold[3]=4;const save=JSON.parse(JSON.stringify(saveGame(g)));kit.boards=[];kit.hole[3]=false;assert(loadGame(g,save));assert.equal(kit.boards.length,2);assert(kit.hole[3]&&kit.cold[3]<=4)
 g.leave();for(let i=0;i<5;i++)g.step({});const e=kit.boards[0],eye={x:e.x-.6,y:height(e.x-.6,e.z)+1.62,z:e.z};t=g.camp.findTarget(eye,Math.PI/2,-1.2,g.chassis);assert.equal(t?.kind,'boards',t?.label);g.camp.interact(t,0);assert.equal(kit.boards.length,0)
 t=aim([-2,-.95],[-.95,-1.05],1.5);g.camp.interact(t,0);assert(kit.stowed&&!g.camp.hand);kit.rescue();assert(!kit.hole[3])
})
test('rock cuts only a tyre squeezed to its rim, and a crawl never does',()=>{
 const k=new Gear({psi:14}),w=s=>[0,1,2,3].map(()=>({contact:true,squash:s,kind:'rock'}));for(let i=0;i<600;i++)k.step(1/60,w(.1),3);assert(k.hole.every(h=>!h))
 k.step(1/60,w(.15),3);assert(k.hole.every(h=>h));assert.equal(k.pops.length,4)
})
test('hoses reach every valve without crossing under the truck',()=>{
 for(let w=0;w<4;w++)for(let i=0;i<4;i++){const l=hose(w,i),e=l.at(-1);assert(Math.hypot(e[0]-Math.sign(HUBS[i][0])*.94,e[1]-HUBS[i][1]-.09)<.01)
  for(const [x,z] of l.slice(0,-4))assert(Math.abs(x)>.9||Math.abs(z)>2,`${w} ${i}: ${x} ${z}`)}
})
