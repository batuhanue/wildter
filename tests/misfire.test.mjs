import test from 'node:test'
import assert from 'node:assert/strict'
import {Drivetrain,MISFIRE} from '../src/simulation/drivetrain.ts'

const idle=t=>{const w=[0,0,0,0];for(let i=0;i<60*30;i++)t.step(1/60,0,0,w,0,true)}
test('no misfires unless enabled, so physics runs stay repeatable',()=>{
 const t=new Drivetrain();idle(t);assert.equal(t.misfires,0)
})
test('an enabled engine misfires now and then and the rpm dips',()=>{
 const t=new Drivetrain();t.misfireRate=MISFIRE.perMinute*20
 const w=[0,0,0,0];let low=1e9,steady=0
 for(let i=0;i<60*30;i++){
  t.step(1/60,0,0,w,0,true)
  if(t.misfire>0)low=Math.min(low,t.rpm);else if(i>120)steady=Math.max(steady,t.rpm)
 }
 assert(t.misfires>3&&t.misfires<60,String(t.misfires))
 assert(low<steady-30,low+' vs '+steady)
})
