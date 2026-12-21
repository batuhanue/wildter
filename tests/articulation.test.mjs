import {drivetrainHud} from '../src/client/drivetrainHud.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {useValley} from '../src/valley.ts'
import {height} from '../src/world.ts'
import {wheelRates,oilStep,barTransfer} from '../src/simulation/suspension.ts'
test('travel, valves, thermal fade and unilateral transfer',()=>{
 const rate=(l,s,t=20)=>wheelRates(l,s,t,1550)
 assert.ok(rate(.05,0).k>rate(.2,0).k)
 assert.ok(rate(.2,0).rebound>rate(.2,0).bump)
 assert.ok(rate(.2,2).bump<rate(.2,.1).bump)
 assert.ok(rate(.2,.1,120).bump<rate(.2,.1).bump)
 assert.ok(oilStep(100,0)<100&&oilStep(20,3000)>20)
 assert.equal(barTransfer(4000,0,.1,.3,3600),0)
 assert.equal(barTransfer(4000,100,.1,.3,3600),100)
})
test('one wheel on a 12 cm step, release, settle and roof payload',async()=>{
 await R.init()
 useValley(true)
 const g=new Game()
 try{
  const y=height(0,-93)+4
  g.world.createCollider(R.ColliderDesc.cuboid(5,.1,5).setTranslation(0,y-.1,-93))
  g.reset()
  g.chassis.setTranslation({x:0,y:y+1.35,z:-93},true)
  const advance=n=>{while(n--)g.step({brake:1})}
  advance(180)
  // Record the end-view stroke endpoints for both axles.
  globalThis.devicePixelRatio=1
  const ends=[]
  const ctx=new Proxy({lineTo(x,y){if(x===76)ends.push(y)}},{get:(t,k)=>t[k]??(()=>{})})
  const draw=drivetrainHud({width:104,height:150,style:{},getContext:()=>ctx})
  draw(g,100)
  const rest=ends.splice(0)
  const w=g.drive.wheels,avg=()=>w.reduce((a,b)=>a+b.length,0)/4
  const before=avg(),p=w[0].point
  assert.ok(Math.abs(p.y-y)<.001)
  const block=g.world.createCollider(R.ColliderDesc.cuboid(.38,.06,.38).setTranslation(p.x,p.y+.06,p.z))
  advance(90)
  draw(g,200)
  assert.ok(rest.length>=4&&ends.every(Number.isFinite)&&Math.abs(rest[0]-ends[0])>.3)
  const split=w[1].length-w[0].length,bar=w[0].barN
  console.log('AXLE step',split,bar,w[1].barN)
  assert.ok(split>.025&&bar>0&&w[1].barN===-bar)
  g.world.removeCollider(block,true)
  advance(180)
  const settled=avg()
  const still=avg()
  const meanLength=()=>{
   let sum=0
   for(let i=0;i<120;i++){advance(1);sum+=avg();if(i%30===0)console.log("TRACE",g.chassis.mass(),g.vehicle.wheelSuspensionStiffness(0),avg(),g.chassis.linvel().y,w.map(k=>Math.round(k.load)).join("/"),g.chassis.angvel().z)}
   return sum/120
  }
  const empty=meanLength()
  console.log('AXLE stability',avg()-still,g.chassis.linvel().y)
  g.setLoad(true)
  advance(180)
  const loaded=meanLength()
  console.log('AXLE lengths',before,settled,empty,loaded)
  assert.ok(Math.abs(before-settled)<.01&&loaded<empty-.002)
 }finally{delete globalThis.devicePixelRatio;g.dispose();useValley(false)}
})
