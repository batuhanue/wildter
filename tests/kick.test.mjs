import test from 'node:test'
import assert from 'node:assert/strict'
import {Kick} from '../src/simulation/kick.ts'
const run=(f,n=120)=>{const k=new Kick();let most=0;for(let i=0;i<n;i++){const [v,down]=f(i);k.step(1/60,v,down);k.pose(1/60,Math.hypot(v.x,v.z));most=Math.max(most,Math.abs(k.roll)+Math.abs(k.pitch))}return [k,most]}
test('a steady drive leaves the camera alone',()=>{const [k,m]=run(()=>[{x:0,y:0,z:15},4]);assert.ok(m<1e-3);assert.ok(Math.abs(k.y)<1e-3)})
test('a landing hits harder from higher and then settles',()=>{
 const fall=t=>i=>i<t?[{x:0,y:-9.81*i/60,z:10},0]:[{x:0,y:0,z:10},4]
 const [,low]=run(fall(20),60),[k,high]=run(fall(45),70);assert.ok(high>low&&low>.005,`${low} ${high}`);assert.ok(high<.2)
 for(let i=0;i<240;i++){k.step(1/60,{x:0,y:0,z:10},4);k.pose(1/60,10)}
 assert.ok(Math.abs(k.roll)+Math.abs(k.pitch)<2e-3)
})
test('the setting turns it off',()=>{const k=new Kick();k.amount=0;k.add(1);k.pose(1/60,20);assert.equal(Math.abs(k.roll)+Math.abs(k.y)+Math.abs(k.fov),0)})
