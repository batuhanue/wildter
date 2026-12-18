import {serve} from '../tools/audio-local.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const server=await serve(5198)
let b
try{
 b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-networking']})
 const p=await b.newPage({viewport:{width:1366,height:768}})
 p.setDefaultTimeout(15000)
 const errors=[],requests=[]
 await p.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:5198/')?route.continue():route.abort())
 async function sample(){
  return p.evaluate(async()=>{
   const frame=()=>new Promise(r=>requestAnimationFrame(r)),times=[]
   let t=await frame()
   for(let i=0;i<180;i++){
    const next=await frame();times.push(next-t);t=next
   }
   times.sort((a,b)=>a-b)
   return {fps:180000/times.reduce((a,b)=>a+b),p99:times[178],heap:performance.memory?.usedJSHeapSize}
  })
 }
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,110))})
 p.on('request',r=>{if(r.url().includes('/__i6/'))requests.push(r.url())})
 await p.addInitScript(()=>{
  window.contexts=[]
  window.AudioContext=class extends AudioContext{
   constructor(){super();window.contexts.push(this)}
  }
 })
 await p.goto('http://127.0.0.1:5198/?audio=local')
 await p.waitForSelector('canvas[data-skin=offroad]')
 await p.waitForSelector('details[open] summary')
 const state=name=>p.waitForFunction(n=>Array.from(document.querySelectorAll('details div')).some(x=>x.textContent.startsWith(n+' ·')),name)
 await state('RUNNING')
 assert.equal(requests.length,1)
 console.log('before',await sample())
 await p.getByText('Ses aç',{exact:true}).click()
 await p.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('engine_idle.wav')))
 await p.waitForTimeout(500)
 console.log('idle',await sample())
 await p.keyboard.press('v')
 await p.waitForFunction(()=>document.querySelector('#cameraName').textContent==='Yakın')
 await p.keyboard.press('i');await state('OFF')
 await p.keyboard.down('w')
 await p.waitForTimeout(650)
 assert.equal(await p.locator('#speed').innerText(),'0')
 await p.keyboard.up('w')
 await p.getByText('Sonraki marş başarısız').click()
 await p.keyboard.press('i');await state('FAILED');await state('OFF')
 await p.keyboard.press('i');await state('RUNNING')
 await p.keyboard.down('w')
 await p.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>3)
 await p.keyboard.up('w')
 await p.keyboard.press('c')
 await p.waitForFunction(()=>document.querySelector('#cameraName').textContent==='Takip')
 await p.keyboard.press('c',{delay:80})
 await p.waitForFunction(()=>document.querySelector('#cameraName').textContent==='Kabin')
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await p.waitForFunction(()=>contexts[0].state==='suspended')
 await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await p.waitForFunction(()=>contexts[0].state==='running')
 assert.equal(await p.evaluate(()=>contexts.length),1)
 assert.equal(requests.length,2)
 assert.deepEqual(errors,[])
 console.log('Default idle, off torque, failed start, restart, motion, camera, blur/focus, one context OK',requests)
}finally{await b?.close();await server.close()}
