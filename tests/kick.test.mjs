import test from 'node:test'
import assert from 'node:assert/strict'
import {Kick} from '../src/simulation/kick.ts'
import {Impact,bodyOn,hull,sprung} from '../src/simulation/impact.ts'
const X={x:1,y:0,z:0},Y={x:0,y:1,z:0},Z={x:0,y:0,z:1},none={x:0,y:0,z:0}
/** Feeds velocities to the pair the way the game does; f(i) gives {v,down,known,turn,kind,kg,ground}. */
const run=(f,n=120)=>{
 const i=new Impact(),k=new Kick(),o={most:0,low:0,ahead:0,dive:0,hits:0};let was=null
 for(let t=0;t<n;t++){
  const s={known:none,turn:none,kind:'asphalt',kg:hull.kg,ground:Y,...f(t)},w=was??s.v,d=typeof s.down==='number'?Array(4).fill(s.down>0):s.down;was=s.v
  // Springs explain what happens up and down unless the case says otherwise.
  i.step(1/60,{...s,known:s.known===none?{x:0,y:s.v.y-w.y,z:0}:s.known,left:X,up:Y,fwd:Z,down:d})
  k.step(1/60,i);k.pose(1/60,Math.hypot(s.v.x,s.v.z))
  o.most=Math.max(o.most,Math.abs(k.roll)+Math.abs(k.pitch));o.low=Math.min(o.low,k.y);o.ahead=Math.max(o.ahead,k.z);o.dive=Math.max(o.dive,k.dive)
 }
 return {i,k,...o}
}
const fall=(t,more={})=>n=>n<t?{v:{x:0,y:-9.81*n/60,z:14},down:0,...more}:{v:{x:0,y:0,z:14},down:4,...more}
test('a steady drive leaves the camera alone',()=>{const {k,i,most}=run(()=>({v:{x:0,y:0,z:15},down:4}));assert.ok(most<1e-3);assert.ok(Math.abs(k.y)<1e-3);assert.equal(i.hits,0)})
test('a landing hits harder from higher and then settles',()=>{
 const low=run(fall(20),40),high=run(fall(45),65);assert.ok(high.most>low.most&&low.most>.005,`${low.most} ${high.most}`);assert.ok(high.most<.3&&high.low<low.low&&high.low>-.6,`${low.low} ${high.low}`)
 const later=run(fall(45),330);assert.ok(Math.abs(later.k.roll)+Math.abs(later.k.pitch)<2e-3);assert.ok(Math.abs(later.k.fov-4*0)<2.5)
})
test('weight, ground and slope decide how hard a landing is',()=>{
 const hit=more=>run(fall(40,more),60).i.force,stock=hit({})
 assert.ok(hit({kg:hull.kg+400})>stock*1.08);assert.ok(hit({kind:'mud'})<stock*.8)
 // Coming down along a descent of 20 degrees the ground takes only part of the speed.
 const a=20*Math.PI/180;assert.ok(hit({ground:{x:0,y:Math.cos(a),z:Math.sin(a)}})<stock*.35)
})
test('a long flight leans the camera over the roof and the touchdown snaps it back',()=>{
 const {dive}=run(fall(80),80);assert.ok(dive>.3&&dive<1,String(dive))
 assert.ok(Math.abs(run(fall(80),95).k.dive)<dive*.35);assert.ok(run(fall(14),14).dive<.01,'a hop must not tilt it')
})
test('the side that lands first tips the picture',()=>{
 const one=down=>{const r=run(n=>n<40?{v:{x:0,y:-9.81*n/60,z:14},down:0}:{v:{x:0,y:0,z:14},down},43);return [r.i.side,r.i.nose]}
 assert.deepEqual(one([false,true,false,true]),[1,0]);assert.deepEqual(one([true,true,false,false]),[0,1])
})
test('a wall throws the camera forward and is reported as the lab does',()=>{
 const wall=v=>run(n=>({v:{x:0,y:0,z:n<30?v:0},down:4}),40),a=wall(16.7),b=wall(6)
 assert.equal(a.i.hits,1);assert.ok(a.i.crashed);assert.ok(Math.abs(a.i.crash.dv-16.7)<.01&&Math.abs(a.i.crash.closing-16.7)<.01);assert.ok(Math.abs(a.i.crash.impulse-16.7*hull.kg)<50)
 assert.ok(a.i.crash.from.z>.99);assert.ok(a.ahead>b.ahead&&a.ahead>.3&&a.ahead<.9,`${b.ahead} ${a.ahead}`)
})
test('the setting turns it off',()=>{const k=new Kick();k.amount=0;k.add(1);k.pose(1/60,20);assert.equal(Math.abs(k.roll)+Math.abs(k.y)+Math.abs(k.z)+Math.abs(k.fov),0)})
test('the body is the lab truck and slides by its ground',()=>{
 assert.equal(sprung.kg,1536);assert.ok(Math.abs((sprung.kg*(sprung.y+.76)+264*.43)/hull.kg-hull.cg)<1e-9);assert.ok(sprung.roll>700&&sprung.pitch>2300&&sprung.yaw>2600)
 assert.ok(bodyOn('asphalt',0).grip>bodyOn('asphalt',1).grip&&bodyOn('grass',0).grip>bodyOn('mud',0).grip&&bodyOn('mud',0).grip>bodyOn('snow',0).grip)
})
