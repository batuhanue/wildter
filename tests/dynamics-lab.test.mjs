import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,settled,physics,fresh,advance,ground,tire,surfaces,axleKin} from '../src/simulation/dynamics.mjs'
test('Lab: tyre peak, soil footprint, pressure and slip sign',()=>{
 const a=ground(surfaces.mud,4000,12,0),b=ground(surfaces.mud,4000,30,0)
 assert.ok(a.length>b.length&&a.sink<=b.sink&&b.sink===.32)
 assert.equal(tire(surfaces.mud,a,.4),-tire(surfaces.mud,a,-.4))
 assert.equal(ground(surfaces.air,0,18,0).peak,0)
})
test('Lab: all source terrains and link lengths',()=>{
 for(const scenario of ['flat','cross','ditch','ramp','split','mud','washboard','manual','lift']){
  const c={...defaults(),scenario,gas:45,height:.15,lift:.4,manual:[.12,0,0,.12]}
  const s=settled(c)
  for(let j=0;j<1400;j++)physics(s,c)
  assert.ok(s.tele.every(o=>Number.isFinite(o.normal)&&o.normal>=0))
  assert.ok([0,1].every(i=>axleKin(i).err<.001))
  console.log('LAB',scenario,s.x,s.rutMax,s.airTime)
 }
})
test('coupled centre, axle locks, reverse, brake and airborne wheel',()=>{
 for(const drive of ['rwd','fwd','4open','4lsd','4lock']){
  const c={...defaults(),drive,gear:-1,range:'low',gas:70,front:'lock',rear:'lock'}
  const s=fresh(c)
  const input=[0,1,2,3].map(i=>({normal:i===0?0:3900,kind:i===0?'air':i===1?'ice':'rock',du:0,dv:0,steer:0,scale:1,power:0,ct:{n:[0,0,1],w:[i<2?1.25:-1.25,i%2?-.81:.81,0],p:[0,0,0]},ix:0,iy:0}))
  for(let i=0;i<30;i++)advance(s,c,input)
  assert.ok(Math.min(...s.w)<0)
  assert.ok(Math.abs(s.w[0]-s.w[1])<.0001&&Math.abs(s.w[2]-s.w[3])<.0001)
  if(drive==='4lock')assert.ok(Math.abs(s.w[0]-s.w[3])<.0001)
  assert.equal(input[0].ix,0)
  c.gas=0;c.gear=0;c.brake=100
  for(let i=0;i<60;i++)advance(s,c,input)
  assert.ok(s.w.every(w=>Math.abs(w)<.1))
 }
})
import {labSuspension} from '../src/simulation/liveAxle.ts'
test('Lab bypass, thermal fade, droop strap and bump stop',()=>{
 const c=defaults(),at=(x,v,temp=24)=>labSuspension(x,v,temp,c)
 assert.ok(at(.05,1).stopN>0&&at(.44,-1).stopN<0)
 assert.ok(at(.05,1).damperN>at(.20,1).damperN)
 assert.ok(at(.2,1,150).damperN<at(.2,1).damperN)
 assert.equal(at(.44,0).springN,0)
})
