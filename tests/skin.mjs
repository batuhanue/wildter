import {createServer} from 'vite'
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5193,strictPort:true}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:960,height:540}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,180))})
 const url=server.resolvedUrls.local[0]
 await p.route('**/studio.html',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"></body>'}))
 await p.goto(url+'studio.html')
 const output=await p.evaluate(async()=>{
  const T=await import('/tests/skin-three.mjs')
  const {loadSkin}=await import('/src/client/vehicleSkin.ts')
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(960,540)
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.22
  document.body.append(renderer.domElement)
  const skin=await loadSkin(renderer)
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,16/9,.1,100)
  scene.background=new T.Color(0xb4cfd3)
  const sun=new T.DirectionalLight(0xffe4b5,3)
  sun.position.set(4,6,3)
  scene.add(skin.scene,sun,new T.HemisphereLight(0xf4f5df,0x7c8467,2.1))
  const wheels=[0,1,2,3].map(i=>{
   const w=new T.Group()
   w.position.copy(skin.scene.getObjectByName('hub0_'+i).position)
   w.add(new T.Group())
   return w
  })
  const rows=[]
  for(const [x,y,z,d] of [[5,2.1,5,9],[6,0,0,9],[-5,2,-5,9],[5,2,5,15],[5,2,5,13],[5,2,5,11]]){
   skin.sync(d,wheels)
   cam.position.set(x,y,z)
   cam.lookAt(0,.25,0)
   renderer.render(scene,cam)
   rows.push([renderer.info.render.calls,renderer.info.render.triangles,renderer.info.memory.textures,renderer.domElement.toDataURL().split(',')[1]])
  }
  wheels[0].rotation.y=.35
  wheels[0].children[0].rotation.x=1.7
  wheels[0].position.y+=.12
  skin.sync(8,wheels)
  const hub=skin.scene.getObjectByName('hub0_0')
  if(!hub.position.equals(wheels[0].position)||hub.quaternion.angleTo(wheels[0].quaternion.clone().multiply(wheels[0].children[0].quaternion))>1e-6)throw Error('wheel')
  skin.dispose()
  renderer.render(scene,cam)
  return {rows,memory:renderer.info.memory}
 })
 fs.mkdirSync('test-results',{recursive:true})
 output.rows.forEach((r,i)=>fs.writeFileSync('test-results/vehicle-'+i+'.png',Buffer.from(r.pop(),'base64')))
 console.log(JSON.stringify(output))
 assert(output.rows[3][1]<output.rows[0][1]*.5)
 assert.equal(output.rows[4][1],output.rows[3][1])
 assert.equal(output.rows[5][1],output.rows[0][1])
 assert.equal(output.memory.textures,0)
 assert.equal(output.memory.geometries,0)
 await p.goto(url+'?vehicle=offroad')
 await p.waitForSelector('canvas[data-skin="offroad"]',{timeout:60000})
 await p.waitForFunction(()=>document.body.dataset.phase==='running'&&document.querySelectorAll('#wheels .contact').length===4)
 await p.keyboard.down('w')
 await p.waitForTimeout(1150)
 await p.keyboard.up('w')
 await p.screenshot({path:'test-results/vehicle-drive.png'})
 assert.deepEqual(errors,[])
 await p.route('**/offroad.glb',r=>r.abort())
 await p.reload()
 await p.waitForSelector('canvas[data-skin="graybox"]')
 await p.waitForFunction(()=>document.body.dataset.phase==='running')
 assert.deepEqual(errors,[])
 console.log('Vehicle skin and fallback OK')
}finally{await browser.close();await server.close()}
