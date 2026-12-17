import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1024,height:640}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:4173/')
 await p.waitForFunction(()=>document.body.dataset.phase==='running')
 await p.keyboard.press('t')
 await p.check('#diagnostics')
 await p.waitForFunction(()=>document.querySelector('#stats').textContent.includes('Yanal / boyuna'))
 assert.equal(await p.inputValue('#traction'),'t2')
 await p.selectOption('#lane','0')
 for(const [option,label] of [['dry','2.80'],['damp','2.45'],['wet','2.10']]){
  await p.selectOption('#moisture',option)
  await p.waitForFunction(label=>document.querySelector('#stats').innerText.split('Tahmini tutuş')[1]?.split(label+' / '+label).length===5,label)
 }
 await p.keyboard.down('w')
 await p.keyboard.down('a')
 await p.waitForTimeout(1500)
 await p.keyboard.up('a')
 await p.keyboard.up('w')
 await p.keyboard.down('Space')
 await p.waitForTimeout(500)
 await p.keyboard.up('Space')
 const download=p.waitForEvent('download')
 await p.click('#save')
 const data=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'))
 assert.equal(data.terrain.predictionOnly,false)
 assert.equal(data.telemetrySchema.version,2)
 assert(data.rows.some(r=>r.vehicle.dynamics.steeringInput!==0&&r.vehicle.dynamics.engineTorqueNm>0))
 assert(data.rows.some(r=>r.vehicle.dynamics.brakeInput>0))
 assert(data.rows.length<=1800)
 assert(data.rows.every((r,i)=>!i||r.vehicle.tick>data.rows[i-1].vehicle.tick))
 assert(data.rows.some(r=>r.vehicle.wheels.some(w=>w.contact&&w.terrain?.normal&&w.normalLoadN>0&&w.controllerOmegaRadS!==null)))
 const readings={},applied={},kinds=new Set()
 let driving=false
 for(const row of data.rows){
  const v=row.vehicle
  driving ||= !!row.input.throttle||!!row.input.steer
  if(v.wheels.every(w=>w.contact)){
   for(const w of v.wheels){
    kinds.add(w.terrain.kind)
    assert.equal(w.grip,data.terrain.materials[w.terrain.kind].dryGrip)
    assert.equal(w.terrain.wetness,data.terrain.scenarios[v.terrainScenario])
   }
   if(driving)continue
   assert(v.wheels.every(w=>w.terrain.kind==='asphalt'))
   readings[v.terrainScenario]=v.wheels[0].terrain.predictedGrip
   applied[v.terrainScenario]=v.wheels[0].appliedGrip
  }
 }
 assert.deepEqual(Object.keys(readings),['dry','damp','wet'])
 for(const [k,g] of Object.entries(readings))assert(Math.abs(applied[k]-g)<.005)
 assert.deepEqual(errors,[])
 console.log('VBbrowser',JSON.stringify({rows:data.rows.length,kinds:[...kinds],readings,applied,chrome:browser.version()}))
}finally{await browser.close();server.httpServer.close()}