import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {Angling,LINE,portions,FISHES} from '../src/simulation/angling.ts'
import {flowAt} from '../src/simulation/afloat.ts'
import {wade} from '../src/simulation/dynamics.mjs'
import {Walker,body} from '../src/simulation/walker.ts'
import {useValley,valleyHeight,waterLevel,riverZ} from '../src/valley.ts'
await R.init();useValley(true)
const wet=()=>true,run=(a,s,each=()=>{})=>{const got=[];for(let i=0;i<s*60;i++){each(a);if(a.step(1/60))a.settle(wet,600);got.push(...a.heard.splice(0))}return got}

test('the cast flies as far as it was loaded, and only water takes the float',()=>{
 const near=new Angling(1),far=new Angling(1)
 near.press();run(near,.1);near.release();far.press();run(far,LINE.load*.95);far.release()
 assert(near.cast<7&&far.cast>17,near.cast+' '+far.cast)
 run(far,LINE.fly+.1);assert.equal(far.phase,'wait')
 for(let i=0;i<70;i++)near.step(1/60);near.settle(()=>false,600);assert.equal(near.phase,'ready');assert(near.heard.includes('dry'))
})
test('striking a nibble loses the fish, striking the dip hooks it',()=>{
 const a=new Angling(5);a.press();run(a,.8);a.release();run(a,2);a.press();assert(a.heard.includes('early'));a.release()
 let hooked=false
 for(let i=0;i<60*90&&!hooked;i++){if(a.biting){a.press();hooked=a.phase==='fight'}if(a.step(1/60))a.settle(wet,600)}
 assert(hooked&&a.fish)
})
test('a line held tight breaks, one let go slips, one kept in the green lands the fish',()=>{
 const hook=seed=>{const a=new Angling(seed);a.press();run(a,.9);a.release();for(let i=0;i<60*120&&a.phase!=='fight';i++){if(a.biting)a.press();else a.release();if(a.step(1/60))a.settle(wet,600)}a.heard.length=0;return a}
 assert(run(hook(3),12,a=>a.press()).includes('snap'));assert(run(hook(3),12,a=>a.release()).includes('slip'))
 let landed=0;for(let s=0;s<30;s++){const a=hook(s*17+2),f=a.fish;if(run(a,60,a=>{if(a.phase==='fight')a.tension<a.zone.at?a.press():a.release()}).includes('land'))landed++;const k=FISHES.find(k=>k.id===f.id);assert(f.kg>=k.min&&f.kg<=k.max&&portions(f.kg)>=1)}
 assert(landed>=27,'landed '+landed)
})
test('drag never pushes a corner backwards and lift fades as the hull fills',()=>{
 for(const u of [-12,-3,0,3,12]){const f=wade(.6,[u,u,u],0,1500,1/60);assert(f[0]*u<=0&&Math.abs(f[0])*4/1500/60<=Math.abs(u))}
 assert(wade(1,[0,0,0],1,1500,1/60)[2]<wade(1,[0,0,0],0,1500,1/60)[2]*.2)
})
test('the lake lifts the truck, fills it and drowns the engine; wading slows a walker, deep water carries them',()=>{
 const g=new Game();g.step({brake:1});g.chassis.setTranslation({x:55,y:-.8,z:46},true);const lake=waterLevel(55,46),bed=valleyHeight(55,46);let high=-99,stalled=false
 for(let i=0;i<60*16;i++){g.step({throttle:0,brake:0});high=Math.max(high,g.chassis.translation().y);stalled||=g.ignition.phase!=='RUNNING'}
 const p=g.chassis.translation();assert(high>-2.1);assert(g.afloat.flood>.05&&stalled)
 for(let i=0;i<60*40;i++)g.step({throttle:0,brake:0});assert(g.chassis.translation().y<bed+1.6&&g.afloat.flood===1,'sunk '+(g.chassis.translation().y-bed))
 const w=new Walker(g.world,{x:55,y:lake-.2,z:40});for(let i=0;i<240;i++){w.step({forward:1,strafe:0,run:false,jump:false,yaw:0},1/60);g.world.step()}
 assert(w.swim&&Math.abs(w.eye().y-lake)<.45,'eye '+(w.eye().y-lake));assert(w.speed>.8&&w.speed<1.6,'swims '+w.speed)
})
test('the river runs east down its middle, dries out at the banks and leaves a standing walker be',()=>{
 const g=new Game(),x=-300,z=riverZ(x),[u,v]=flowAt(x,z);assert(u>0&&Math.abs(Math.hypot(u,v)-1.25)<.01);assert.deepEqual(flowAt(x,z+14),[0,0])
 const w=new Walker(g.world,{x,y:waterLevel(x,z)-.3,z}),at=w.feet().x;for(let i=0;i<180;i++){w.step({forward:0,strafe:0,run:false,jump:false,yaw:0},1/60);g.world.step()}
 assert(w.depth>.6&&!w.swim&&Math.abs(w.feet().x-at)<.2)
})
