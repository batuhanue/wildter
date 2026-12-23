// What the interface costs while the game runs: canvas calls, changed elements, style and
// layout passes, bytes sent to the graphics card, per second: parked with the engine idling, driving, on foot beside it (engine off).
//   node tools/perf/hud.mjs [port] [seconds]
// The clock is held and stepped 60 times a second, so two runs count the same work. Once the world is in, the 3D
// draw calls are left out: a software renderer would take minutes and they are not what is counted here.
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const [port='5199',seconds='3']=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:900,height:520}})
page.on('pageerror',e=>console.log('HATA',e.message))
const T0=Date.parse('2026-01-01T09:00:00Z')
await page.clock.install({time:T0})
await page.addInitScript(()=>{
 localStorage.setItem('wildter.quality','low');let s=7;Math.random=()=>(s=(s*16807)%2147483647)/2147483647
 // Every call on a 2D canvas, by the canvas's name.
 const hud=window.__hud={calls:{},ms:{}},P=CanvasRenderingContext2D.prototype
 for(const k of Object.getOwnPropertyNames(P)){
  const d=Object.getOwnPropertyDescriptor(P,k);if(typeof d.value!=='function'||k==='constructor')continue
  P[k]=function(...a){const id=this.canvas.id||this.canvas.parentElement?.id||'-';hud.calls[id]=(hud.calls[id]??0)+1;return d.value.apply(this,a)}
 }
 // Bytes sent to the graphics card.
 const G=WebGL2RenderingContext.prototype
 for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const f=G[k];G[k]=function(...a){if(!hud.still)return f.apply(this,a)}}
 const add=(k,n)=>{hud.sent[k]=(hud.sent[k]??0)+n};hud.sent={}
 for(const k of ['texImage2D','texSubImage2D','bufferData','bufferSubData']){const f=G[k];G[k]=function(...a){const s=a.find(v=>ArrayBuffer.isView(v));if(s){const n=(k==='bufferSubData'&&a[4]?a[4]*s.BYTES_PER_ELEMENT:s.byteLength);add(k+' '+n+(hud.who?' '+(Error().stack.split('\n').slice(2).map(l=>/src\/[^?:]+[^)]*/.exec(l)?.[0].replace(/\?[^:]*/,'')).find(Boolean)??''):''),n)}return f.apply(this,a)}}
})
await page.goto(`http://localhost:${port}/?engine=${process.env.ENGINE??'on'}`)
await page.waitForFunction(()=>window.__wildter&&document.body.dataset.phase==='running',null,{timeout:100000,polling:200})
await page.evaluate(()=>window.__wildter.view.ready)
await page.clock.pauseAt(T0+3600e3)
await page.evaluate(()=>{
 const {game}=window.__wildter;game.time.minutes=660;window.__hud.still=true;window.__hud.who=true
 const seen=window.__hud.seen={}
 new MutationObserver(l=>{for(const m of l){let n=m.target;while(n&&!n.id)n=n.parentElement;const k=(n?.id||'?')+(m.type==='attributes'?'@'+m.attributeName:'');seen[k]=(seen[k]??0)+1}})
  .observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true})
})
const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable')
const read=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
const N=+seconds
for(const name of ['park','drive','walk']){
 if(name==='drive')await page.keyboard.down('w')
 if(name==='walk'){await page.keyboard.up('w');for(let i=0;i<150;i++)await page.clock.runFor(17);await page.keyboard.press('i');for(let i=0;i<120;i++)await page.clock.runFor(17);await page.keyboard.press('f')}
 for(let i=0;i<60;i++)await page.clock.runFor(17)
 await page.evaluate(()=>{window.__hud.calls={};window.__hud.sent={};for(const k in window.__hud.seen)delete window.__hud.seen[k]})
 const a=await read();for(let i=0;i<60*N;i++)await page.clock.runFor(17)
 const b=await read(),h=await page.evaluate(()=>({calls:window.__hud.calls,sent:window.__hud.sent,seen:window.__hud.seen,foot:!!window.__wildter.game.walker,speed:+Math.hypot(...Object.values(window.__wildter.game.chassis.linvel())).toFixed(1),phase:window.__wildter.game.ignition.phase}))
 const per=o=>Object.fromEntries(Object.entries(o).sort((x,y)=>y[1]-x[1]).slice(0,14).map(([k,v])=>[k,+(v/N).toFixed(1)]))
 console.log(JSON.stringify({name,foot:h.foot,speed:h.speed,phase:h.phase,layout:+((b.LayoutCount-a.LayoutCount)/N).toFixed(1),style:+((b.RecalcStyleCount-a.RecalcStyleCount)/N).toFixed(1),layoutMs:+(1000*(b.LayoutDuration-a.LayoutDuration)/N).toFixed(2),styleMs:+(1000*(b.RecalcStyleDuration-a.RecalcStyleDuration)/N).toFixed(2),sentKB:Object.fromEntries(Object.entries(h.sent).sort((x,y)=>y[1]-x[1]).slice(0,10).map(([k,v])=>[k,+(v/N/1024).toFixed(1)])),canvas:per(h.calls),changed:per(h.seen)}))
}
await browser.close()
