import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:5196,strictPort:true}})
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-networking']})
 const p=await browser.newPage({viewport:{width:1366,height:768}})
 p.setDefaultTimeout(20000)
 const errors=[],files=[]
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:5196/')?r.continue():r.abort())
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{
  if(r.url().includes('/audio/')){
   if(!r.ok())errors.push(r.status())
   files.push(r.url().split('/').pop())
  }
 })
 await p.addInitScript(()=>{
  window.created=0;window.played=0
  window.AudioContext=class extends AudioContext{
   constructor(){super();window.created++}
   createBufferSource(){
    const s=super.createBufferSource(),start=s.start.bind(s)
    s.start=(...args)=>{window.played++;start(...args)}
    return s
   }
  }
 })
 await p.goto(server.resolvedUrls.local[0])
 await p.waitForSelector('canvas[data-skin=offroad]')
 assert.equal(files.length,0)
 await p.click('#audioToggle')
 await p.waitForFunction(()=>window.played>0)
 assert.deepEqual(files,['engine_idle.wav'])
 await p.click('#ignition')
 const waitLabel=name=>p.waitForFunction(x=>document.querySelector('#ignition span').textContent===x,name)
 await waitLabel('Çalıştır')
 await p.keyboard.down('w')
 await p.waitForTimeout(500)
 assert.equal(await p.locator('#speed').innerText(),'0')
 await p.keyboard.up('w')
 await p.click('#ignition')
 await waitLabel('Motoru durdur')
 await p.click('#closeCam')
 await p.waitForFunction(()=>document.querySelector('#cameraName').textContent==='Yakın')
 await p.keyboard.down('w')
 await p.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>17)
 await p.keyboard.up('w')
 await p.click('#audioToggle')
 assert.equal(await p.locator('#audioToggle').innerText(),'Ses aç')
 assert.equal(await p.evaluate(()=>window.created),1)
 assert.deepEqual(errors,[])
 console.log('Audio requests',files)
 for(const name of ['starter_motor.m4a','engine_start_to_idle.m4a'])assert(files.includes(name))
 assert(files.some(x=>x.includes('heavy_load')||x.includes('drive_exterior')))
 assert(!files.some(x=>/sweep|engine_rev\.|deceleration/.test(x)))
 console.log('release OK')
}finally{await browser?.close();server.httpServer.close()}
