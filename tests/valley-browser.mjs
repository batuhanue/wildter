import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server=await preview({preview:{host:'127.0.0.1',port:5195,strictPort:true}})
let b
try{
 b=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--mute-audio']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:5195/')?r.continue():r.abort())
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,155))})
 await p.goto(server.resolvedUrls.local[0])
 await p.waitForSelector('canvas[data-scenery=ready][data-skin=offroad]',{timeout:45000})
 await p.waitForFunction(()=>document.querySelectorAll('#wheels .contact').length===4)
 const sample=()=>p.evaluate(()=>JSON.parse(document.querySelector('#stats').dataset.sample))
 const a=await sample()
 assert.equal(await p.locator('#game canvas').getAttribute('data-models'),'22')
 await p.waitForFunction(()=>Number(document.querySelector('#game canvas').dataset.grass)>5000)
 console.log('grass tufts',await p.locator('#game canvas').getAttribute('data-grass'))
 await p.waitForFunction(()=>Number(document.querySelector('#game canvas').dataset.roads)>100000,undefined,{timeout:120000})
 console.log('road triangles',await p.locator('#game canvas').getAttribute('data-roads'))
 console.log('start',a.x,a.z)
 fs.mkdirSync('test-results',{recursive:true})
 await p.screenshot({path:'test-results/village.png'})
 await p.keyboard.down('w')
 await p.waitForFunction(()=>JSON.parse(document.querySelector('#stats').dataset.sample).z>-57)
 await p.keyboard.up('w')
 await p.screenshot({path:'test-results/road.png'})
 await p.keyboard.press('r')
 await p.waitForFunction(()=>JSON.parse(document.querySelector('#stats').dataset.sample).z < -91)
 assert.deepEqual(errors,[])
 await p.goto(server.resolvedUrls.local[0]+'?world=lab')
 await p.waitForFunction(()=>document.querySelectorAll('#wheels .contact').length===4)
 assert.equal(await p.locator('#game canvas').getAttribute('data-models'),null)
 assert(Math.abs((await sample()).z+65)<1)
 console.log('village, drive, reset, lab OK')
}finally{await b?.close();server.httpServer.close()}

