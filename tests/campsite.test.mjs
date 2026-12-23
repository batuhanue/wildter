import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {height} from '../src/world.ts'
import {Game} from '../src/simulation/game.ts'
import {HOME} from '../src/home.ts'
import {Campsite,PART,PARTS} from '../src/simulation/campsite.ts'
import {saveGame,loadGame} from '../src/simulation/save.ts'
await R.init();useValley(true)
const aim=(g,p)=>{const e=g.walker.eye(),dx=p.x-e.x,dy=p.y-e.y,dz=p.z-e.z;g.walk.yaw=Math.atan2(dx,dz);g.walk.pitch=Math.atan2(dy,Math.hypot(dx,dz));return g.camp.findTarget(e,g.walk.yaw,g.walk.pitch,g.chassis)}
const to=(g,x,z)=>{g.walker.dispose();const W=g.walker.constructor;g.walker=new W(g.world,{x,y:height(x,z)+.05,z});for(let i=0;i<4;i++)g.step({brake:1})}
const FAR={x:1e6,z:1e6}
/** The first place round a point where the rules allow a camp. */
const spot=(g,X,Z,from=16,truck=FAR)=>{for(let r=from;r<220;r+=6)for(let a=0;a<12;a++)for(let k=0;k<4;k++){const s={x:X+Math.cos(a*.524)*r,z:Z+Math.sin(a*.524)*r,yaw:k*1.571};if(!g.camp.campground(s,truck))return s}return null}
/** Stand where a piece can be reached and look at it. */
const reach=(g,q,kind)=>{const o=g.camp.campsite.place(q);for(const d of [1.4,1.9,2.4,2.9])for(let a=0;a<16;a++){const x=o.x+Math.sin(a*.393)*(d+q.d*.3),z=o.z+Math.cos(a*.393)*(d+q.w*.3);to(g,x,z);const e=g.walker.eye();const l=Math.hypot(o.x-e.x,o.z-e.z)||1,k=Math.min(l,Math.min(q.w,q.d)*.42),t=aim(g,{x:o.x+(e.x-o.x)/l*k,y:height(o.x,o.z)+Math.min(.75,q.h*.6),z:o.z+(e.z-o.z)/l*k});if(t?.kind===kind&&(kind!=='camp'||t.part?.id===q.id))return t}return null}
const nailIt=(g,q)=>{const t=reach(g,q,'camp');assert(t,'reach '+q.id);g.camp.interact(t,0);assert.equal(g.camp.work?.job,'nail');for(let i=0;i<9000&&!g.camp.campsite.done.has(q.id);i++){const w=g.camp.work;if(w&&!w.stroke&&Math.abs(w.needle-w.zone.at)<w.zone.wide*.3)g.camp.strike();g.step({brake:1})}assert(g.camp.campsite.done.has(q.id),'nailed '+q.id)}

test('campsite: places are easy to find all over the valley',()=>{
 const g=new Game();let ok=0;const N=40
 for(let i=0;i<N;i++){const a=i*2.4,r=120+i*21,x=Math.cos(a)*r,z=Math.sin(a)*r;if(spot(g,x,z,0))ok++}
 assert(ok>=N*.85,`${ok}/${N}`);assert(g.camp.campground({x:HOME.x,z:HOME.z,yaw:0},FAR))
})
test('campsite: found, build all four levels, use, strike, build again, save',()=>{
 const g=new Game();g.goHome();const c=g.camp,s=c.campsite,s0=spot(g,HOME.x+40,HOME.z,0);assert(s0)
 g.chassis.setTranslation({x:s0.x+13,y:height(s0.x+13,s0.z)+1.2,z:s0.z},true);g.step({brake:1})
 // Without canvas there is no plan; with it the player looks at the ground and sets the camp.
 const yaw=s0.yaw,sx=s0.x-Math.sin(yaw)*6.6,sz=s0.z-Math.cos(yaw)*6.6;to(g,sx,sz);const look=()=>c.findTarget(g.walker.eye(),yaw,-.3,g.chassis)
 assert.notEqual(look()?.kind,'camp');g.freight.money=5000
 assert.match(c.buy('canvas'),/satın/);assert.match(c.buy('nails'),/satın/);assert.equal(g.freight.money,4625);assert.equal(c.campFact('tentkit'),2)
 let t=look();assert.equal(t?.kind,'camp',t?.label);assert.equal(t.label,'[E] Kampı buraya kur');c.interact(t,0);assert(s.at);assert.equal(s.level,1);assert.equal(s.open.length,3)
 // Stones by hand.
 const stone={id:'boulder',x:0,y:0,z:0,yaw:0}
 for(let i=0;i<4;i++){c.hand={...stone,w:.3,h:.25,d:.3};const h=reach(g,PART.hearth,'camp');assert(h,'hearth '+i);c.interact(h,0);assert.equal(c.hand,null)}
 assert(s.done.has('hearth'));assert(c.fires.some(f=>f.id==='camp-fire'))
 const give=q=>{for(const [n,k] of s.lack(q))if(n!=='stone')for(let left=k;left>0;){const m=c.trunk.add(n,left)||c.backpack.add(n,left);if(!m)break;left-=m;if(left>0){const h=reach(g,q,'camp');c.interact(h,0)}}}
 const lay=q=>{give(q);for(let i=0;i<8&&s.lack(q).length;i++){const h=reach(g,q,'camp');assert(h,'lay '+q.id);c.interact(h,0)}assert.equal(s.lack(q).length,0,q.id)}
 const raise=q=>{const h=reach(g,q,'camp');assert(h,'raise '+q.id);c.interact(h,0);g.walk.hold=true;for(let i=0;i<400&&!s.done.has(q.id);i++)g.step({brake:1});g.walk.hold=false;g.step({brake:1});assert(s.done.has(q.id),'raised '+q.id)}
 for(const q of PARTS){if(s.done.has(q.id))continue;assert(s.open.includes(q),'open '+q.id);lay(q);q.how==='raise'?raise(q):nailIt(g,q)}
 assert.equal(s.level,4);assert.equal(s.open.length,0)
 // Every piece is a thing of the valley, and its use answers.
 const sleep=reach(g,PART.tent,'tent');assert.match(sleep?.label??'',/Uyu/)
 for(const [id,kind] of [['lamp','lamp'],['smoke','smoker'],['barrel','barrel'],['table','seat'],['rack','rack']])assert(reach(g,PART[id],kind),kind)
 c.backpack.clear();c.backpack.add('fish',5);c.backpack.add('brush',1);c.interact(reach(g,PART.smoke,'smoker'),0);assert.equal(s.fish,5);assert.equal(c.backpack.count('fish'),0)
 s.hung-=300;c.interact(reach(g,PART.smoke,'smoker'),0);assert.equal(c.backpack.count('smokedFish'),5);const m=g.freight.money;c.sell('smokedFish');assert.equal(g.freight.money,m+225)
 const w=s.water;c.interact(reach(g,PART.barrel,'barrel'),0);assert(s.water<w);const lamp=reach(g,PART.lamp,'lamp');c.interact(lamp,0);assert(lamp.site.lit)
 // Saved and loaded: the same camp.
 const save=JSON.parse(JSON.stringify(saveGame(g))),h=new Game();loadGame(h,save);const o=h.camp.campsite
 assert.equal(o.level,4);assert.equal(o.sites.size,s.sites.size);assert.equal(o.lit,true);assert.equal(h.camp.racks.filter(k=>k.id==='camp-rack').length,1);assert.equal(h.camp.fires.filter(f=>f.id==='camp-fire').length,1);assert.equal(h.camp.tents.filter(f=>f.id==='camp-tent').length,1)
 loadGame(h,save);assert.equal(h.camp.things.placed.filter(x=>x.own).length,o.sites.size)
 const before=h.terrain.blocks.length;h.camp.reset();assert.equal(h.camp.campsite.at,null);assert(h.terrain.blocks.length<before);assert(!h.camp.things.placed.some(x=>x.own))
 // Down and up elsewhere: nothing has to be found again.
 const rack=c.racks.find(k=>k.id==='camp-rack');rack.left=9
 const sign=reach(g,{...PART.lamp,id:'x',u:-1.7,v:-3.9,turn:Math.PI,w:.9,d:.12,h:1.35},'sign');assert(sign);const said=[c.alt(sign),c.alt(sign)];assert.equal(s.at,null,said.join()+Math.hypot(g.chassis.translation().x-s0.x,g.chassis.translation().z-s0.z));assert(!c.tents.some(k=>k.id==='camp-tent'))
 const s1=spot(g,s0.x+60,s0.z,0);to(g,s1.x-Math.sin(s1.yaw)*6.6,s1.z-Math.cos(s1.yaw)*6.6);t=c.findTarget(g.walker.eye(),s1.yaw,-.3,g.chassis);assert.equal(t?.label,'[E] Kampı buraya kur');c.interact(t,0)
 assert(s.done.has('hearth'));assert(PARTS.every(q=>!s.lack(q).length));raise(PART.tent);nailIt(g,PART.rack);assert.equal(c.racks.find(k=>k.id==='camp-rack').left,9)
})
test('campsite: broken saves do no harm',()=>{
 const g=new Game();for(const bad of [5,{at:[1e9,0,0]},{at:'x',done:['tent']},{at:[0,0,0],done:['nope',4],put:{tent:{canvas:1e9,x:3}},nails:{rack:-4},water:'a'}]){g.camp.restore({campsite:bad});assert(Number.isFinite(g.camp.campsite.water))}
 assert(new Campsite().level===0)
})
