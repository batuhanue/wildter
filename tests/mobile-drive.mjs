// Exercise touch input all the way to the physics controller, using the small lab.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5192,strictPort:true}})
await server.listen()
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:process.env.MOBILE_CPU?['--disable-webgl']:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:667,height:375}})
 page.setDefaultTimeout(90000)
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
  const map=document.getElementById('minimap'),rect=map.getBoundingClientRect()
  const marker=map.querySelector('.mapMe').getBoundingClientRect()
  const offset=Math.abs(marker.x+marker.width/2-rect.x-rect.width/2)
  return {offset,steer:g.drive.steeringInput,angle:g.drive.wheels[0].angle,throttle:g.drive.throttle,map:pixels('map'),chassis:pixels('drivetrain')}
 })
 console.log('Touch drive',JSON.stringify(state))
 assert.ok(state.offset<1&&state.map&&state.chassis&&state.steer<0&&state.steer>-1)
 await touch('touchEnd',[])
 await page.waitForFunction(()=>{const d=window.__wildter.game.drive;return !d.steeringInput&&!d.throttle})
 console.log('Touch drive centred')
 // Pause, hide the map in the settings, go back and drive on.
 for(const want of [true,false]){
  await page.tap('#openMenu',{timeout:90000})
  await page.tap('#pauseSettings')
  await page.tap('#menu .tabs button:nth-child(3)')
  await page.locator('#menu .row',{hasText:'Küçük harita'}).locator('button').nth(want?1:0).tap()
  await page.tap('#menu .back')
  await page.tap('#resume')
  await page.waitForFunction(h=>document.getElementById('minimap').hidden===h&&document.getElementById('menu').hidden,want)
 }
 assert.deepEqual(errors,[])
 console.log('Mobile drive release and map toggle OK')
}finally{await browser?.close();await server.close()}
