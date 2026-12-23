// How many fragments the GPU shades in the game's real drawing order, and what another order would save.
//   node tools/perf/shading.mjs out.json [quality] [width] [height]     POSES as in capture.mjs
// Every mesh keeps its vertex shader, depth test, depth write and discards, but writes 1 into the channel
// of its group and adds up. With an early depth test that is exactly the number of fragments shaded.
// Cards with an alpha test also pay for the texels they throw away: they are counted once more, whole,
// at their place in the order (`cards`).
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const [out='shading.json',quality='high',W='480',H='270']=process.argv.slice(2)
const poses=JSON.parse(process.env.POSES??readFileSync(new URL('./poses.json',import.meta.url),'utf8'))
// Each order: rules [name pattern, renderOrder], the first match wins; no match keeps what the game set.
const orders=JSON.parse(process.env.ORDERS??'{"oyundaki":[]}')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:1})
page.on('pageerror',e=>console.log('HATA',e.message))
await page.addInitScript(q=>localStorage.setItem('wildter.quality',q),quality)
await page.goto(`http://localhost:${process.env.PORT??5199}/?engine=off`)
await page.waitForFunction(()=>window.__wildter&&document.body.dataset.phase==='running',null,{timeout:100000})
await page.evaluate(async()=>{const v=window.__wildter.view;await v.ready;window.__wildter.game.time.minutes=660;v.scene.onBeforeRender=r=>{window.__r=r}})
const result=[]
for(const [name,eye,at] of poses){
 await page.evaluate(([e,t])=>window.__wildter.view.setShot(e,t),[eye,at]);await page.waitForTimeout(2200)
 const r=await page.evaluate(measure,[+W,+H,orders]);result.push({name,...r})
 console.log('\n'+name+' · ekran katı');for(const [o,g] of Object.entries(r.orders))console.log(o.padEnd(22),Object.entries(g).map(([k,v])=>k+' '+v.toFixed(2)).join('  '))
}
writeFileSync(out,JSON.stringify({quality,size:[+W,+H],poses:result},null,1)+'\n');await browser.close()

async function measure([w,h,orders]){
 const T=await import('/node_modules/.vite/deps/three.js').catch(()=>import('/node_modules/three/build/three.module.js'))
 const {view}=window.__wildter,r=window.__r,scene=view.scene,cam=view.cam,all=[]
 const rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const buf=new Uint16Array(w*h*4),half=v=>{const e=v>>10&31,m=v&1023;return e?(1+m/1024)*2**(e-15):m/1024*2**-14}
 scene.traverseVisible(o=>{if(o.isMesh&&o.material&&o.layers.test(cam.layers)&&![o.material].flat()[0].transparent)all.push(o)})
 const names=['yakın','uzak model','ot','kart','arazi','yol','diğer','gök']
 const kind=o=>{const n=o.name||'';return n==='far-forest'?3:/^(terrain-chunk|ground-patch)/.test(n)?4:/^(road|town-ground|town-paint)/.test(n)?5:n==='grass'?2:/sky|clouds|far-mountains/.test(n)?7:o.isInstancedMesh?(/-far$/.test(n)?1:0):6}
 const keep={target:r.getRenderTarget(),auto:r.autoClear,hook:scene.onBeforeRender,bg:scene.background,sh:r.shadowMap.autoUpdate,alpha:r.getClearAlpha(),clear:r.getClearColor(new T.Color())}
 scene.onBeforeRender=()=>{};scene.background=null;r.shadowMap.autoUpdate=false;r.setRenderTarget(rt);r.setClearColor(0,0);r.autoClear=true
 const cache=new Map()
 const counting=(m,ch,whole)=>{
  const id=m.uuid+ch+whole;if(cache.has(id))return cache.get(id)
  const c=m.clone(),old=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m),v='vec4('+[0,1,2,3].map(i=>i===ch?'1.':'0.').join(',')+')'
  c.onBeforeCompile=(sh,x)=>{old.call(m,sh,x);sh.fragmentShader=whole?sh.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,'void main(){gl_FragColor='+v+';if(gl_FragCoord.x>-1.)return;'):sh.fragmentShader.replace(/\}\s*$/,'gl_FragColor='+v+';}')}
  c.customProgramCacheKey=()=>key()+'|count'+ch+whole
  c.blending=T.CustomBlending;c.blendEquation=T.AddEquation;c.blendSrc=T.OneFactor;c.blendDst=T.OneFactor;c.toneMapped=false
  // `transparent` would move it to the other list and change the order, so the blend is forced here.
  if(whole)c.depthWrite=false
  cache.set(id,c);return c}
 const sum=()=>{r.readRenderTargetPixels(rt,0,0,w,h,buf);const s=[0,0,0,0];for(let i=0;i<buf.length;i++)s[i&3]+=half(buf[i]);return s.map(v=>v/(w*h))}
 const mats=all.map(o=>o.material),was=all.map(o=>o.renderOrder),res={}
 for(const [label,rules] of Object.entries(orders)){
  all.forEach((o,i)=>{const k=rules.find(([re])=>new RegExp(re).test(o.name));o.renderOrder=k?k[1]:was[i]})
  const row={}
  for(let pass=0;pass<2;pass++){
   all.forEach((o,i)=>{const k=kind(o),ch=(k>>2)===pass?k&3:-1;o.material=Array.isArray(mats[i])?mats[i].map(m=>counting(m,ch,false)):counting(mats[i],ch,false)})
   r.render(scene,cam);const s=sum();s.forEach((v,i)=>{const n=names[pass*4+i];if(n)row[n]=v})
  }
  const card=all.find(o=>o.name==='far-forest')
  if(card?.visible){const twin=card.clone();twin.material=counting(mats[all.indexOf(card)],0,true);twin.renderOrder=card.renderOrder-1e-6;twin.count=card.count;twin.frustumCulled=false
   all.forEach((o,i)=>{o.material=Array.isArray(mats[i])?mats[i].map(m=>counting(m,-1,false)):counting(mats[i],-1,false)});scene.add(twin);r.render(scene,cam);row.kartlar=sum()[0];scene.remove(twin)}
  res[label]=row
 }
 all.forEach((o,i)=>{o.material=mats[i];o.renderOrder=was[i]});for(const c of cache.values())c.dispose()
 scene.onBeforeRender=keep.hook;scene.background=keep.bg;r.autoClear=keep.auto;r.shadowMap.autoUpdate=keep.sh;r.setRenderTarget(keep.target);r.setClearColor(keep.clear,keep.alpha);rt.dispose()
 return {instanced:all.filter(o=>o.isInstancedMesh&&o.count).map(o=>o.name+':'+o.count).slice(0,120),orders:res}
}
