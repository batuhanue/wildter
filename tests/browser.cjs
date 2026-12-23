const {chromium}=require('playwright')
const fs=require('node:fs')
const os=require('node:os')
const assert=require('node:assert/strict')
const out='test-results'
fs.mkdirSync(out,{recursive:true})

async function exercise(url,cpu){
 const browser=await chromium.launch({...process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'},args:cpu?['--disable-webgl']:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1024,height:640}})
  p.setDefaultTimeout(60000)
  const errors=[]
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.log('Browser:',m.text().slice(0,300))})
  const until=fn=>p.waitForFunction(fn)
  const sample=()=>p.evaluate(()=>JSON.parse(document.querySelector('#stats').dataset.sample))
  const ready=()=>until(()=>document.body.dataset.phase==='running'&&JSON.parse(document.querySelector('#stats').dataset.sample||'{}').contacts===4)
  await p.goto(url)
  await ready()
  const first=await sample()
  if(cpu)assert.equal(first.mode,'CPU')
  const info=await p.evaluate(()=>{
   const gl=document.querySelector('#game canvas').getContext('webgl2')
   const debug=gl?.getExtension('WEBGL_debug_renderer_info')
   return debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unavailable'
  })
  console.log('F06',first.mode,info,browser.version())
  const pic=await p.screenshot({path:out+'/'+(cpu?'cpu':'default')+'.jpg',quality:55})
  assert(pic.length>4000)

  assert.equal(await p.isVisible('#telemetry'),false)
  await p.keyboard.press('t')
  await p.waitForSelector('#telemetry',{state:'visible'})
  await until(()=>document.querySelector('#stats').textContent.includes('60 Hz'))
  // Escape pauses the simulation, Escape again goes on.
  await p.keyboard.press('Escape')
  await p.waitForSelector('#resume',{state:'visible'})
  const held=(await sample()).tick
  await p.waitForTimeout(500)
  assert.equal((await sample()).tick,held)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#menu',{state:'hidden'})
  // M opens the full map over the game and closes it again; the small one stays.
  await p.keyboard.press('m')
  await p.waitForSelector('#bigMap canvas',{state:'visible'})
  // The game stands still behind it; a tap puts a mark down and the road to it is worked out.
  const frozen=(await sample()).tick
  await p.mouse.wheel(0,-240)
  const spot=p.viewportSize()
  await p.mouse.click(Math.round(spot.width*.62),Math.round(spot.height*.4))
  await until(()=>/İşaretin .* yol/.test(document.querySelector('.mapFoot span').textContent))
  await p.click('.mapFoot button')
  await until(()=>/dokun/.test(document.querySelector('.mapFoot span').textContent))
  assert.equal((await sample()).tick,frozen)
  await p.keyboard.press('m')
  await p.waitForSelector('#bigMap',{state:'hidden'})
  await p.waitForSelector('#minimap')
  const map=()=>p.evaluate(()=>document.querySelector('#map').toDataURL())
  const initialMap=await map()
  await p.keyboard.press('c')
  await until(()=>document.body.dataset.camera==='Kabin')
  const cabin=await p.screenshot({path:out+'/cabin-'+cpu+'.jpg',quality:55})
  assert(!pic.equals(cabin))
  await p.keyboard.press('c')
  await until(()=>document.body.dataset.camera==='Uzak')
  await p.keyboard.down('w')
  await until(()=>JSON.parse(document.querySelector('#stats').dataset.sample).z> -58)
  await p.keyboard.up('w')
  assert.notEqual(initialMap,await map())
  await p.keyboard.press('r')
  await until(()=>Math.abs(JSON.parse(document.querySelector('#stats').dataset.sample).z+65)<.3)
  assert.equal(await p.innerText('#surface'),'Asfalt')
  console.log('F05 PASS',first.mode)
  await p.keyboard.down('ArrowUp')
  await until(()=>JSON.parse(document.querySelector('#stats').dataset.sample).throttle===1)
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  const tick=(await sample()).tick
  await p.waitForTimeout(700)
  assert.equal((await sample()).tick,tick)
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await until(()=>JSON.parse(document.querySelector('#stats').dataset.sample).throttle===0)
  await p.keyboard.up('ArrowUp')
  await p.setViewportSize({width:800,height:600})
  await until(()=>document.querySelector('#game canvas').width===800)
  // A phone's 3x screen gets every one of its pixels, on the scene and on the small map.
  if(!cpu){
   const cdp=await p.context().newCDPSession(p)
   await cdp.send('Emulation.setDeviceMetricsOverride',{width:400,height:300,deviceScaleFactor:3,mobile:false})
   await until(()=>document.querySelector('#game canvas').width===1200)
   assert.deepEqual(await p.evaluate(()=>{const c=document.querySelector('#game canvas'),g=c.getContext('webgl2');return [devicePixelRatio,c.width,c.height,g.drawingBufferWidth,g.drawingBufferHeight]}),[3,1200,900,1200,900])
   await until(()=>{const m=document.querySelector('#map');return !m.clientWidth||m.width===Math.round(document.querySelector('#minimap').clientWidth*3)})
   await cdp.send('Emulation.setDeviceMetricsOverride',{width:800,height:600,deviceScaleFactor:1,mobile:false})
   await until(()=>document.querySelector('#game canvas').width===800)
   console.log('F05 full resolution PASS')
  }
  await p.reload()
  await ready()
  await p.evaluate(()=>document.querySelector('#game canvas').dispatchEvent(new Event('webglcontextlost',{cancelable:true})))
  await p.waitForSelector('#retry')
  await p.click('#retry')
  await ready()
  assert.equal(await p.locator('#game canvas').count(),1)
  await p.keyboard.press('c')
  await until(()=>document.body.dataset.camera==='Kabin')
  assert.equal(errors.length,0)
  console.log('F07 PASS',first.mode)
  if(cpu){
   await p.setViewportSize({width:1220,height:800})
   await p.keyboard.press('t')
   await p.waitForSelector('#lane')
   await p.selectOption('#range','4L')
   await p.check('#load')
   await p.selectOption('#lane','7')
   await until(()=>document.querySelector('#range').value==='4L'&&JSON.parse(document.querySelector('#stats').dataset.sample).mass>1669)
   await p.uncheck('#load')
   await p.selectOption('#range','4H')
   await p.keyboard.press('c')
   await until(()=>document.body.dataset.camera==='Uzak')
   await p.keyboard.press('c')
   await until(()=>document.body.dataset.camera==='Takip')
   await p.waitForTimeout(1400)
   await p.keyboard.down('w')
   await until(()=>{
    const data=JSON.parse(document.querySelector('#stats').dataset.sample)
    if(data.lane===7&&Math.abs(data.roll)>2){
     window.dispatchEvent(new Event('blur'))
     return true
    }
    return false
   })
   await p.keyboard.up('w')
   const img=await p.screenshot({path:out+'/V04.jpg',quality:57})
   console.log('CURB='+img.toString('base64'))
   const [download]=await Promise.all([p.waitForEvent('download'),p.click('#save')])
   await download.saveAs(out+'/drive.json')
   const exported=JSON.parse(fs.readFileSync(out+'/drive.json','utf8'))
   assert(exported.rows.some(r=>Math.abs(r.vehicle.roll)>2&&r.vehicle.wheels.length===4))
   console.log('V04 browser PASS',exported.rows.length)
   await p.setViewportSize({width:800,height:600})
   await p.reload()
   await ready()
   await p.keyboard.press('c')
   await until(()=>document.body.dataset.camera==='Kabin')
  }
  if(cpu&&process.argv.includes('--benchmark')){
   await p.keyboard.press('c')
   await until(()=>document.body.dataset.camera==='Uzak')
   await p.keyboard.press('c')
   await until(()=>document.body.dataset.camera==='Takip')
   const rows=await p.evaluate(async()=>{
    const stats=document.querySelector('#stats'),rows=[]
    const start=performance.now()
    await new Promise((resolve,reject)=>{
     const watch=new MutationObserver(()=>{
      const elapsed=performance.now()-start
      rows.push({elapsedWall:elapsed,...JSON.parse(stats.dataset.sample)})
      if(elapsed>=60000){watch.disconnect();clearTimeout(timer);resolve()}
     })
     const timer=setTimeout(()=>reject(Error('benchmark stalled')),90000)
     watch.observe(stats,{attributes:true,attributeFilter:['data-sample']})
    })
    return rows
   })
   const sum=k=>rows.reduce((n,r)=>n+r[k],0)
   const result={cpu:os.cpus()[0].model,cores:os.cpus().length,mode:first.mode,viewport:'800x600',scenario:'stationary chase',
    ms:rows.at(-1).elapsedWall,frames:sum('frames'),fps:1000*sum('frames')/sum('elapsed'),
    renderMs:sum('render')/sum('frames'),physicsMs:sum('physics')/sum('steps'),ticks:sum('steps'),
    activeMin:Math.min(...rows.map(r=>r.active)),activeMax:Math.max(...rows.map(r=>r.active)),dropped:rows.at(-1).dropped-rows[0].dropped}
   console.log('F08',JSON.stringify(result))
   fs.writeFileSync(out+'/benchmark.json',JSON.stringify({result,rows},null,2))
   assert(result.ticks>0&&result.ms>=60000)
  }
 }finally{await browser.close()}
}
;(async()=>{
 const {preview}=await import('vite')
 const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
 try{
  for(const cpu of [false,true])await exercise('http://127.0.0.1:4173/?world=lab',cpu)
 }finally{server.httpServer.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
