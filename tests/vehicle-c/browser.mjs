import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1024,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:4173/')
 await p.waitForFunction(()=>document.body.dataset.phase==='running')
 await p.keyboard.press('t')
 assert.equal(await p.inputValue('#tires'),'legacy-raycast')
 await p.selectOption('#lane','0')
 await p.selectOption('#moisture','wet')
 await p.check('#diagnostics')
 for(const model of ['experimental-tire','legacy-raycast']){
  await p.selectOption('#tires',model)
  await p.waitForFunction(()=>document.querySelectorAll('#wheels .contact').length===4)
  await p.keyboard.down('w')
  await p.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=8)
  await p.keyboard.up('w')
  await p.keyboard.down('Space')
  await p.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<2)
  await p.keyboard.up('Space')
  const waiting=p.waitForEvent('download')
  await p.click('#save')
  const {telemetrySchema:s,rows}=JSON.parse(fs.readFileSync(await (await waiting).path(),'utf8'))
  assert.equal(s.source,model)
  assert(rows.length>0&&rows.some(r=>r.input.brake>0)&&rows.some(r=>r.input.throttle>0))
  const wheels=rows.flatMap(r=>r.vehicle.wheels)
  if(model==='experimental-tire'){
   assert(wheels.some(w=>w.patch?.fx>0)&&wheels.some(w=>w.patch?.fx<0))
   assert(wheels.every(w=>!w.forwardImpulseNs&&!w.sideImpulseNs))
  }else assert(wheels.every(w=>w.patch===null))
  console.log('VCUI',model,rows.length)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
