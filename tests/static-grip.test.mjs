import {Drive as Old} from '../src/simulation/oldDrive.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {angles} from '../src/simulation/drive.ts'
import {useValley} from '../src/valley.ts'
import {height} from '../src/world.ts'

test('valley rest, brake hold and release',async()=>{
 await R.init()
 useValley(true)
 const g=new Game()
 try{
  const current=g.drive; for(const old of [true,false]){g.drive=old?new Old():current;g.drive.ruts=current.ruts;console.log(old?'BEFORE':'AFTER');for(const [name,x,z,brake,park] of [['spawn',0,-93,0,false],['brake',-700,-650,1,false],['park',-700,-650,0,true]]){
   g.reset({x,y:height(x,z)+1.35,z})
   g.drive.handbrake=park
   for(let i=0;i<180;i++)g.step({brake})
   const p=g.chassis.translation(),a=angles(g.chassis).yaw
   let drift=0,turn=0
   for(let i=0;i<600;i++){
    g.step({brake})
    const q=g.chassis.translation()
    drift=Math.max(drift,Math.hypot(p.x-q.x,p.z-q.z))
    turn=Math.max(turn,Math.abs(angles(g.chassis).yaw-a))
   }
   console.log('REST',name,JSON.stringify({drift,turn,contacts:g.contacts()}))
   if(!old)assert.ok(drift<.01&&turn<.1,name)
   g.drive.handbrake=false
   for(let i=0;i<180;i++)g.step({throttle:.7})
   const q=g.chassis.translation()
   if(!old)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>1)
  }
 }}finally{g.dispose();useValley(false)}
})

test('front wheels reach opposite Ackermann locks at rest',async()=>{
 await R.init()
 useValley(true)
 const g=new Game()
 try{
  g.reset({x:0,y:height(0,-93)+1.35,z:-93})
  for(const steer of [1,-1]){
   for(let i=0;i<180;i++)g.step({steer,brake:1})
   const a=g.drive.wheels.map(w=>w.angle*180/Math.PI*steer)
   console.log('LOCK',steer,a)
   assert.ok(Math.max(...a)>42&&Math.max(...a)<48&&Math.min(a[0],a[1])>28)
   assert.ok(a[2]===0&&a[3]===0)
  }
 }finally{g.dispose();useValley(false)}
})
