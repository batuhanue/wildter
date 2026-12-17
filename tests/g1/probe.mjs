// Standalone test entry. Production input, gameplay and RAF are never patched.
import R from '@dimforge/rapier3d-compat'
import {REVISION} from 'three'
import {Game} from '../../src/simulation/game.ts'
import {FixedClock,config} from '../../src/simulation/core.ts'
import {createView} from '../../src/client/view.ts'
import {summarize,continuity} from './stats.mjs'

let ready
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
function timers(gl,raw){
 const ext=gl?.getExtension('EXT_disjoint_timer_query_webgl2')
 const pending=[]
 let current=null,discarded=0
 function clear(){
  while(pending.length){gl.deleteQuery(pending.pop());discarded++}
 }
 function begin(){
  if(!ext)return
  if(gl.getParameter(ext.GPU_DISJOINT_EXT))clear()
  while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
   const q=pending.shift()
   const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
   if(Number.isFinite(ms)&&ms>0)raw.gpu.push(ms)
   else discarded++
   gl.deleteQuery(q)
  }
  if(pending.length<8){
   current=gl.createQuery()
   if(current)gl.beginQuery(ext.TIME_ELAPSED_EXT,current)
  }
 }
 function end(){
  if(!current)return
  gl.endQuery(ext.TIME_ELAPSED_EXT)
  pending.push(current)
  current=null
 }
 return {begin,end,finish(){clear();return {supported:!!ext,discarded}}}
}
export async function measure(durationMs,progress=()=>{}){
 if(!Number.isFinite(durationMs)||durationMs<1000||durationMs>1800000)throw Error('Invalid duration')
 const opened=performance.now()
 await (ready??=R.init())
 if(R.version()!=='0.19.3'||REVISION!=='180')throw Error('Unexpected runtime')
 const g=new Game(),clock=new FixedClock()
 const v=createView(g,document.getElementById('game'))
 const gl=v.mode==='CPU'?null:v.renderer.getContext()
 const debug=gl?.getExtension('WEBGL_debug_renderer_info')
 const raw={frame:[],physics:[],renderCPU:[],gpu:[],longTasks:[],samples:[],events:[]}
 const timer=timers(gl,raw)
 const longTask=PerformanceObserver.supportedEntryTypes.includes('longtask')
 const observer=longTask?new PerformanceObserver(list=>{
  for(const e of list.getEntries())raw.longTasks.push(e.duration)
 }):null
 const initial={three:REVISION,rapier:R.version(),seed:config.seed,profile:config.version,
  viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,buffer:[v.canvas.width,v.canvas.height],
  backend:v.mode,adapter:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,
  ua:navigator.userAgent,cores:navigator.hardwareConcurrency,longTask,temperature:null}
 const onLost=()=>raw.events.push(['lost',clock.tick])
 const resize=()=>{raw.events.push(['resize',clock.tick]);v.resize()}
 const visibility=()=>raw.events.push([document.visibilityState,clock.tick])
 v.canvas.addEventListener('webglcontextlost',onLost)
 window.addEventListener('resize',resize)
 document.addEventListener('visibilitychange',visibility)
 try{
  g.select(0)
  v.resize()
  v.draw(0,0)
  const firstDrawMs=performance.now()-opened
  for(let i=0;i<90;i++)g.step({})
  for(let i=0;i<8;i++){await frame();v.draw(1/60,0)}
  observer?.observe({type:'longtask'})
  const start=await frame()
  let prev=start,elapsed=0,direction=1,turns=0,distance=0,last=-1000,mode=0
  const resets=g.resets
  while(elapsed<durationMs){
   const now=await frame()
   elapsed=now-start
   const dt=now-prev
   prev=now
   raw.frame.push(dt)
   clock.advance(dt/1000,tick=>{
    const z=g.chassis.translation().z
    if((direction===1&&z> -70)||(direction===-1&&z< -127)){
     direction*=-1
     turns++
     raw.events.push(['reverse',tick])
    }
    mode=Math.floor(tick/240)%3
    const before=performance.now()
    g.step({throttle:direction*.7})
    raw.physics.push(performance.now()-before)
    distance+=Math.abs(g.chassis.translation().z-z)
   })
   timer.begin()
   const before=performance.now()
   v.draw(dt/1000,mode)
   raw.renderCPU.push(performance.now()-before)
   timer.end()
   if(now-start-last>=1000||elapsed>=durationMs){
    last=elapsed
    const info=v.renderer.info
    const point=g.chassis.translation()
    const sample={elapsed,tick:clock.tick,camera:mode,x:point.x,z:point.z,
     heap:performance.memory?.usedJSHeapSize??null,dropped:clock.dropped,
     calls:info?.render.calls??null,triangles:info?.render.triangles??null,
     points:info?.render.points??null,geometries:info?.memory.geometries??null,
     textures:info?.memory.textures??null}
    raw.samples.push(sample)
    if(raw.samples.length%60===0)progress(sample)
   }
  }
  for(const e of observer?.takeRecords()??[])raw.longTasks.push(e.duration)
  const summary={...initial,firstDrawMs,durationMs,elapsed,turns,distance,ticks:clock.tick,
   resets:g.resets-resets,dropped:clock.dropped,peakBacklog:clock.peakBacklog,
   timer:timer.finish(),...summarize(raw),...continuity(raw,durationMs)}
  if(!Number.isFinite(distance)||!clock.tick||summary.resets||gl?.isContextLost()||raw.events.some(e=>e[0]==='lost'))throw Error('Invalid drive')
  return {summary,raw}
 }finally{
  observer?.disconnect()
  timer.finish()
  window.removeEventListener('resize',resize)
  document.removeEventListener('visibilitychange',visibility)
  v.canvas.removeEventListener('webglcontextlost',onLost)
  v.dispose()
  g.dispose()
 }
}
