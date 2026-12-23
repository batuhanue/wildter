// F0: how many pixels each part of the scene asks the GPU for, and how many of them it keeps.
//   node tools/foliage/overdraw.mjs out.json [quality] [width] [height] [minutes]
// Needs the dev server (npx vite --port 5199). Every group is drawn once more with its own vertex
// shader and a fragment shader that only counts, so the numbers are raster fragments, not GPU time:
//   all    every fragment the shapes cover (what a GPU without any early depth test would shade)
//   front  those not hidden behind the finished picture (the least any draw order can shade)
//   kept   those left after the alpha test and the dither
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const [out='overdraw.json',quality='high',W='1280',H='720',minutes='660']=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:1})
page.on('pageerror',e=>console.log('HATA',e.message))
await page.addInitScript(q=>localStorage.setItem('wildter.quality',q),quality)
await page.goto('http://localhost:5199/?engine=off&minutes='+minutes)
await page.waitForFunction(()=>window.__wildter&&document.body.dataset.phase==='running',null,{timeout:100000})
await page.evaluate(()=>{const v=window.__wildter.view;v.scene.onBeforeRender=r=>{window.__r=r}})
await page.waitForFunction(()=>window.__r)
const poses=process.env.POSES?JSON.parse(process.env.POSES):null
const result=[]
for(const pose of poses??[null]){
 if(pose)await page.evaluate(([,eye,at])=>window.__wildter.view.setShot(eye,at),pose)
 await page.waitForTimeout(2500)
 result.push({name:pose?.[0]??'başlangıç',...await page.evaluate(measure,[+W,+H])})
 console.log(JSON.stringify(result.at(-1)))
}
writeFileSync(out,JSON.stringify({quality,size:[+W,+H],minutes:+minutes,poses:result},null,1)+'\n')
await browser.close()

async function measure([w,h]){
 const T=await import('/node_modules/.vite/deps/three.js').catch(()=>import('/node_modules/three/build/three.module.js'))
 const {view}=window.__wildter,r=window.__r,scene=view.scene,cam=view.cam
 const rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:true,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const buf=new Uint16Array(w*h*4),half=v=>{const e=v>>10&31,m=v&1023;return e?(1+m/1024)*2**(e-15):m/1024*2**-14}
 const groups=new Map(),all=[]
 scene.traverseVisible(o=>{if((o.isMesh||o.isPoints||o.isSprite)&&o.material&&o.layers.test(cam.layers))all.push(o)})
 const kind=o=>{const n=o.name||'';const m=[o.material].flat()[0]
  if(n==='far-forest')return 'uzak orman kartı'
  if(/terrain|road|patch|chunk/.test(n))return 'arazi ve yol'
  if(/meadow|grass/.test(n))return 'çim'
  if(o.isInstancedMesh)return m?.alphaTest>0?'yakın bitki (alfalı)':'yakın bitki ve nesne'
  return m?.transparent?'saydam':'diğer'}
 for(const o of all){const k=kind(o);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}
 const shadow=r.shadowMap.autoUpdate,was=r.getRenderTarget(),needs=r.shadowMap.needsUpdate;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false
 const clear=new T.Color(),alpha=r.getClearAlpha();r.getClearColor(clear)
 const hook=scene.onBeforeRender,bg=scene.background,auto=r.autoClear;scene.onBeforeRender=()=>{}
 const counting=(m,kept,depth)=>{
  const c=m.clone(),old=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m)
  c.onBeforeCompile=(sh,x)=>{old.call(m,sh,x);sh.fragmentShader=kept
   ?sh.fragmentShader.replace(/\}\s*$/,'gl_FragColor=vec4(1.);}')
   :sh.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,'void main(){gl_FragColor=vec4(1.);if(gl_FragCoord.x>-1.)return;')}
  c.customProgramCacheKey=()=>key()+(kept?'|kept':'|all')
  c.blending=T.CustomBlending;c.blendEquation=T.AddEquation;c.blendSrc=T.OneFactor;c.blendDst=T.OneFactor;c.transparent=true;c.depthWrite=false;c.depthTest=depth;c.toneMapped=false
  return c}
 const count=()=>{r.readRenderTargetPixels(rt,0,0,w,h,buf);let n=0,max=0;for(let i=0;i<buf.length;i+=4){const v=half(buf[i]);n+=v;if(v>max)max=v}return {n,max}}
 const res={pixels:w*h,groups:{}}
 const visible=all.map(o=>o.visible)
 for(const [k,list] of groups){
  const row={meshes:list.length,instances:0,triangles:0}
  for(const o of list){const g=o.geometry,t=(g.index?Math.min(g.index.count,g.drawRange.count):Math.min(g.attributes.position.count,g.drawRange.count))/3,i=o.isInstancedMesh?o.count:1;row.instances+=i;row.triangles+=Math.round(t*i)}
  for(const [name,kept,depth] of [['all',false,false],['front',false,true],['kept',true,true]]){
   r.setRenderTarget(rt);r.autoClear=true;r.setClearColor(0,0);scene.background=null
   if(depth){all.forEach((o,i)=>o.visible=visible[i]);r.render(scene,cam)}else r.clear()
   // Colour starts from nothing, the finished depth stays.
   r.setClearColor(0,0);r.clear(true,false,false);r.autoClear=false
   const mats=list.map(o=>o.material),made=[]
   all.forEach(o=>o.visible=false);for(const o of list){o.visible=true;o.material=Array.isArray(o.material)?o.material.map(m=>{const c=counting(m,kept,depth);made.push(c);return c}):(made.push(counting(o.material,kept,depth)),made.at(-1))}
   r.render(scene,cam);const c=count();row[name]=+(c.n/(w*h)).toFixed(3);if(name==='all')row.deepest=c.max
   list.forEach((o,i)=>o.material=mats[i]);made.forEach(m=>m.dispose())
  }
  res.groups[k]=row
 }
 all.forEach((o,i)=>o.visible=visible[i]);scene.background=bg;scene.onBeforeRender=hook;r.autoClear=auto;r.setRenderTarget(was);r.setClearColor(clear,alpha);r.shadowMap.autoUpdate=shadow;r.shadowMap.needsUpdate=needs;rt.dispose()
 return res
}
