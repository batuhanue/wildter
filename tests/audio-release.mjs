import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const bank=JSON.parse(readFileSync('src/client/engine.json'))
const server=await preview({preview:{host:'127.0.0.1',port:5196,strictPort:true}})
let browser
try{
 browser=await chromium.launch({...process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:process.argv[2]||'chrome'},args:['--mute-audio','--disable-background-networking']})
 const p=await browser.newPage({viewport:{width:800,height:450}})
 p.setDefaultTimeout(60000)
 const errors=[],files=[]
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:5196/')?r.continue():r.abort())
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{
  if(r.url().includes('/audio/engine/')){
   if(!r.ok())errors.push(r.status())
   files.push(r.url().split('/audio/engine/').pop())
  }
 })
 await p.addInitScript(()=>{
  localStorage.setItem('wildter.quality','low')
  window.created=0;window.started=[];window.peakLive=0;let live=0
  window.AudioContext=class extends AudioContext{
   constructor(){super();window.created++}
   createBufferSource(){
    const s=super.createBufferSource(),start=s.start.bind(s)
    s.start=(...args)=>{
     window.started.push([+s.buffer.duration.toFixed(3),s.loop]);start(...args)
     window.peakLive=Math.max(window.peakLive,++live)
     s.addEventListener('ended',()=>live--)
    }
    return s
   }
  }
 })
 await p.goto(server.resolvedUrls.local[0])
 await p.waitForSelector('canvas[data-skin=offroad]')
 assert.equal(files.length,0)
 await p.keyboard.press('Shift')
 await p.waitForFunction(()=>window.started.length>0)
 await p.waitForFunction(n=>performance.getEntriesByType('resource').filter(e=>e.name.includes('/audio/engine/')).length>=n,bank.clips.length)
 assert.deepEqual(new Set(files),new Set(bank.clips.map(c=>c.path)))
 const duration=id=>+bank.clips.find(c=>c.id===id).duration_sec.toFixed(3)
 const played=id=>p.waitForFunction(d=>window.started.some(([x])=>Math.abs(x-d)<.002),duration(id))
 await played('off_0850')
 const waitKey=state=>p.waitForFunction(x=>document.querySelector('#keyIcon').dataset.state===x,state)
 await p.keyboard.press('i')
 await waitKey('off')
 await played('shutdown')
 await p.keyboard.down('w')
 await p.waitForTimeout(500)
 assert.equal(await p.locator('#speed').innerText(),'0')
 await p.keyboard.up('w')
 await p.keyboard.press('i')
 await waitKey('on')
 await played('start')
 await p.keyboard.press('v')
 await p.waitForFunction(()=>document.body.dataset.camera==='Takip')
 await p.keyboard.down('w')
 await p.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>25)
 await p.keyboard.up('w')
 await p.waitForTimeout(600)
 const loops=await p.evaluate(()=>window.started.filter(([,loop])=>loop).map(([d])=>d))
 const heard=new Set(bank.clips.filter(c=>c.kind==='loop'&&loops.some(d=>Math.abs(d-c.duration_sec)<.002)).map(c=>c.rpm))
 console.log('Anchors heard',[...heard].sort((a,b)=>a-b))
 assert(heard.size>=5&&Math.max(...heard)>=2270,'rev sweep')
 // Volume to zero in the settings mutes and is remembered.
 await p.keyboard.press('Escape')
 await p.click('#pauseSettings')
 await p.click('#menu .tabs button:nth-child(2)')
 await p.locator('#menu input[type=range]').first().fill('0')
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('wildter.sound')).master),0)
 assert.equal(await p.evaluate(()=>window.created),1)
 const live=await p.evaluate(()=>window.peakLive)
 console.log('Peak simultaneous sources',live)
 assert(live<=8)
 assert.deepEqual(errors,[])
 console.log('release OK')
}finally{await browser?.close();server.httpServer.close()}
