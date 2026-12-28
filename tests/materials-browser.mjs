// Offline WebGL2 material smoke test. Optionally save the reference view locally.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5216,strictPort:true}})
await server.listen()
let browser
try{
 browser=await chromium.launch({...process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'},args:['--disable-background-networking','--enable-unsafe-swiftshader']})
 const page=await browser.newPage(),errors=[]
 const local=server.resolvedUrls.local[0]
 await page.route('**/*',r=>r.request().url().startsWith(local)?r.continue():r.abort())
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(local+'tools/godot/empty.html')
 const result=await page.evaluate(async()=>{
  const T=await import('/tests/skin-three.mjs')
  const {dissolve,eye}=await import('/src/client/fade.ts')
  const {procedural,built}=await import('/src/client/procedural.ts')
  const {installGrade}=await import('/src/client/grade.ts')
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(900,630)
  renderer.toneMapping=installGrade()
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(37,900/630,.1,90)
  scene.background=new T.Color(0xaccbd9)
  const sun=new T.DirectionalLight(0xffe1b1,2.35)
  sun.position.set(-5,4,3)
  scene.add(sun,new T.HemisphereLight(0xf0f4ff,0xad9475,1.52))
  const craft=await new T.TextureLoader().loadAsync('/art/craft.png')
  craft.flipY=false
  const band={inFrom:-2,inTo:-1,outFrom:45,outTo:60,invert:false}
  const g=procedural.chalet()[0].geometry
  const shape=new T.InstancedMesh(g,dissolve(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),band,{panes:'mark',craft}),1)
  shape.setMatrixAt(0,new T.Matrix4().makeScale(...built.get('chalet')))
  scene.add(shape)
  cam.position.set(4.8,3.8,11.6);cam.lookAt(0,3,3);eye.value.copy(cam.position)
  renderer.render(scene,cam)
  const pixels=new Uint8Array(900*630*4),gl=renderer.getContext()
  gl.readPixels(0,0,900,630,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  let visible=0
  for(let i=0;i<pixels.length;i+=4)if(pixels[i+2]<158)visible++
  if(visible<60000)throw Error('Missing facade '+visible)
  const view=renderer.domElement.toDataURL().split(',')[1]
  const stats={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
  const nearStats=renderer.info.render.calls
  const baseline=shape.material
  shape.material=dissolve(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),band,{panes:'mark'})
  renderer.render(scene,cam)
  const before=new Uint8Array(pixels.length)
  gl.readPixels(0,0,900,630,gl.RGBA,gl.UNSIGNED_BYTE,before)
  if(renderer.info.render.calls!==nearStats)throw Error('Extra facade pass')
  let changed=0
  for(let j=0;j<pixels.length;j+=4)if(Math.abs(before[j]-pixels[j])>3)changed++
  if(changed<20000)throw Error('Relief is not visible '+changed)
  stats.changed=changed
  shape.material.dispose();shape.material=baseline
  const {streetLights}=await import('/src/client/streetLights.ts')
  const lamps=new T.Scene(),lights=streetLights(lamps)
  lights.update(cam,1,.5)
  renderer.compile(lamps,cam)
  for(const p of renderer.info.programs)p.getUniforms()
  const {vehicleLook}=await import('/src/client/vehicleLook.ts')
  const panel=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
  panel.material.name='body'
  const paint=vehicleLook(renderer,panel)
  scene.remove(shape);scene.add(panel);renderer.render(scene,cam);scene.remove(panel)
  paint.dispose()
  const {createTerrainMaterial}=await import('/src/client/terrainMaterial.ts')
  const {GRID}=await import('/src/world.ts')
  const surface=createTerrainMaterial([],new Float32Array(3*(GRID+1)**2),1,false)
  for(const m of [surface.material,surface.roadMaterial,surface.patchMaterial,surface.areaMaterial]){
   const mesh=new T.Mesh(new T.PlaneGeometry(),m)
   scene.add(mesh);renderer.compile(scene,cam)
   for(const program of renderer.info.programs)program.getUniforms()
   scene.remove(mesh)
  }
  await surface.ready
  surface.dispose()
  const programs=renderer.info.programs?.length
  renderer.dispose()
  return {stats,view,programs}
 })
 if(process.argv[2])writeFileSync(process.argv[2],Buffer.from(result.view,'base64'))
 console.log(result.stats)
 assert.equal(result.stats.calls,1)
 assert(result.stats.triangles>100)
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}
