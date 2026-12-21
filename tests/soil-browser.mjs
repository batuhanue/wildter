// Run against a local Vite dev server so the game probe is available.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5189,strictPort:true}})
await server.listen()
let browser
try{
 const options=process.env.SOIL_CHROMIUM?{executablePath:process.env.SOIL_CHROMIUM,args:JSON.parse(process.env.SOIL_ARGS||'[]')}:{args:['--enable-unsafe-swiftshader']}
 browser=await chromium.launch(options)
 const page=await browser.newPage({viewport:{width:360,height:240}})
 await page.addInitScript(()=>localStorage.setItem('wildter.quality','low'))
 page.setDefaultNavigationTimeout(150000)
 const issues=[]
 page.on('pageerror',e=>{console.log('WEBGL error',String(e));issues.push(String(e))})
 page.on('console',m=>{if(m.type()==='error'&&/shader|webgl|three|glsl/i.test(m.text())){issues.push(m.text());console.log('WEBGL',m.text().slice(0,1000))}})
 await page.goto('http://127.0.0.1:5189/?weather=rain&at=-700,-650',{waitUntil:'domcontentloaded'})
 const check=async()=>{
  await page.waitForFunction(()=>!!window.__wildter,undefined,{timeout:90000,polling:500})
  console.log('WEBGL opened',await page.evaluate(()=>window.__wildter.view.mode))
  await page.waitForFunction(()=>window.__wildter?.game.tick>=8,undefined,{timeout:120000,polling:300})
  return page.evaluate(()=>{
   const {view,game}=window.__wildter
   const patch=view.scene.getObjectByName('ground-patch')
   return {mode:view.mode,vertices:patch?.geometry.attributes.position.count,weather:game.drive.scenario,depth:game.drive.ruts.depth(-700,-650)}
  })
 }
 const initial=await check()
 console.log('WEBGL initial',initial)
 assert.equal(initial.mode,'WebGL 2')
 assert.equal(initial.weather,'wet')
 assert.ok(initial.vertices>60000)
 await page.evaluate(()=>{
  const r=window.__wildter.game.drive.ruts
  for(let i=0;i<10;i++)r.stamp(-700,-650,0,1,.32,1,0)
 })
 await page.waitForFunction(()=>!window.__wildter.game.drive.ruts.pending.size,undefined,{timeout:90000,polling:500})
 await page.waitForTimeout(500)
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 console.log('WEBGL stored')
 await page.reload({waitUntil:'domcontentloaded'})
 const restored=await check()
 await page.waitForFunction(()=>window.__wildter.game.drive.ruts.depth(-700,-650)>.025,undefined,{timeout:90000,polling:500})
 restored.depth=await page.evaluate(()=>window.__wildter.game.drive.ruts.depth(-700,-650))
 console.log('WEBGL restored',restored)
 assert.deepEqual(issues,[])
}finally{await browser?.close();await server.close()}
