import {preview} from 'vite'
import {chromium} from 'playwright'
import fs from 'node:fs'
const server=await preview({preview:{host:'127.0.0.1',port:4198,strictPort:true}})
const browser=await chromium.launch({channel:'chrome'})
const rows=[]
try{
 for(const skin of ['graybox','offroad','offroad','graybox']){
  const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  await p.goto(server.resolvedUrls.local[0]+'?vehicle='+skin)
  await p.waitForFunction(()=>document.body.dataset.phase==='running'&&document.querySelectorAll('#wheels .contact').length===4)
  if(skin==='offroad')await p.waitForSelector('canvas[data-skin="offroad"]')
  await p.waitForTimeout(2500)
  const row=await p.evaluate(async skin=>{
   const deadline=performance.now()+20000
   const gl=document.querySelector('#game canvas').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
   const times=[],frame=()=>new Promise(r=>requestAnimationFrame(r))
   let prev=await frame()
   for(let i=0;i<360;i++){
    if(performance.now()>deadline)throw Error('frame timeout')
    const t=await frame()
    times.push(t-prev);prev=t
   }
   times.sort((a,b)=>a-b)
   return {skin,gpu,frames:times.length,meanFps:Math.round(360000/times.reduce((a,b)=>a+b)),p50:times[179],p95:times[341],p99:times[356]}
  },skin)
  rows.push(row)
  fs.writeFileSync('reports/skin-perf.json',JSON.stringify(rows,null,2)+'\n')
  console.log(row)
  await p.close()
 }
 fs.writeFileSync('reports/skin-perf.json',JSON.stringify(rows,null,2)+'\n')
}finally{await browser.close();server.httpServer.close()}
