import {createServer} from 'vite'
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5193,strictPort:true}})
await server.listen()
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'}),args:['--enable-unsafe-swiftshader','--no-sandbox','--use-gl=angle','--use-angle=swiftshader']})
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
  renderer.setSize(320,180)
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

  const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshStandardMaterial())
  floor.rotation.x=-Math.PI/2;floor.position.y=-1.1;floor.receiveShadow=true
  scene.add(floor)
  sun.castShadow=true;sun.shadow.camera.near=.1
  renderer.shadowMap.enabled=true
  cam.position.set(4,6,6);cam.lookAt(0,0,0)
  skin.scene.traverse(o=>{if(o.isMesh)o.receiveShadow=false})
  const gl=renderer.getContext()
  function pixels(){
   renderer.render(scene,cam)
   const buf=new Uint8Array(320*180*4)
   gl.readPixels(0,0,320,180,gl.RGBA,gl.UNSIGNED_BYTE,buf)
   return buf
  }
  return [6,16,11].map(d=>{
   skin.sync(d,wheels)
   floor.receiveShadow=false
   const before=pixels()
   floor.receiveShadow=true
   const after=pixels()
   let darker=0
   for(let i=0;i<after.length;i+=4)if(before[i]-after[i]>10)darker++
   return darker
  })
 })
 console.log('SHADOW floor pixels',output)
 assert.ok(output.every(x=>x>100))
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
