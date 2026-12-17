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
 assert.equal(await p.inputValue('#traction'),'t2')
 await p.selectOption('#lane','0')
 for(const [option,label] of [['dry','2.80'],['damp','2.45'],['wet','2.10']]){
  await p.selectOption('#moisture',option)
  await p.waitForFunction(label=>document.querySelector('#stats').innerText.split('Tahmini tutuş')[1]?.split(label+' / '+label).length===5,label)
 }
 const download=p.waitForEvent('download')
 await p.click('#save')
 const data=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'))
 assert.equal(data.terrain.predictionOnly,false)
 const readings={},applied={}
 for(const row of data.rows){
  const v=row.vehicle
  if(v.wheels.every(w=>w.contact)){
   for(const w of v.wheels){
    assert.equal(w.grip,2.8)
    assert.equal(w.terrain.wetness,data.terrain.scenarios[v.terrainScenario])
   }
   readings[v.terrainScenario]=v.wheels[0].terrain.predictedGrip
   applied[v.terrainScenario]=v.wheels[0].appliedGrip
  }
 }
 assert.deepEqual(Object.keys(readings),['dry','damp','wet'])
 for(const [k,g] of Object.entries(readings))assert(Math.abs(applied[k]-g)<.005)
 assert.deepEqual(errors,[])
 console.log('T2browser',JSON.stringify({rows:data.rows.length,readings,applied,chrome:browser.version()}))
}finally{await browser.close();server.httpServer.close()}