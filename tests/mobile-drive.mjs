// Exercise touch input all the way to the physics controller, using the small lab.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5192,strictPort:true}})
await server.listen()
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:667,height:375}})
 const errors=[]
 page.on('pageerror',e=>{console.log(String(e));errors.push(String(e))})
 await page.goto('http://127.0.0.1:5192/?world=lab&engine=on&title=off',{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction(()=>window.__wildter?.game.tick>=12,undefined,{timeout:90000})
 const client=await page.context().newCDPSession(page)
 const touch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
 const centre=async(selector,id)=>{
  const r=await page.locator(selector).boundingBox()
  return {x:r.x+r.width/2,y:r.y+r.height/2,id}
 }
 const wheel=await centre('#mSteerPad',1),gas=await centre('.mGas',2)
 const start=await page.evaluate(()=>window.__wildter.game.tick)
 await touch('touchStart',[wheel])
 await touch('touchStart',[wheel,gas])
 await touch('touchMove',[{...wheel,x:wheel.x+35},gas])
 await page.waitForFunction(t=>{
  const g=window.__wildter.game
  return g.tick>t+12&&g.drive.throttle>.1&&g.drive.wheels[0].angle<-.01
 },start,{timeout:45000})
 const state=await page.evaluate(()=>{
  const g=window.__wildter.game
  const pixels=id=>{
   const c=document.getElementById(id)
   return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(n=>n>0)
  }
  return {steer:g.drive.steeringInput,angle:g.drive.wheels[0].angle,throttle:g.drive.throttle,map:pixels('map'),chassis:pixels('drivetrain')}
 })
 console.log('Touch drive',JSON.stringify(state))
 assert.ok(state.map&&state.chassis&&state.steer<0&&state.steer>-1)
 await touch('touchEnd',[])
 await page.waitForFunction(()=>{const d=window.__wildter.game.drive;return !d.steeringInput&&!d.throttle})
 await page.tap('#openSettings')
 await page.tap('#toggleMap')
 await page.waitForFunction(()=>document.getElementById('minimap').hidden)
 await page.tap('#openSettings')
 await page.tap('#toggleMap')
 await page.waitForFunction(()=>!document.getElementById('minimap').hidden)
 assert.deepEqual(errors,[])
 console.log('Mobile drive release and map toggle OK')
}finally{await browser?.close();await server.close()}
