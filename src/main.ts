import R from '@dimforge/rapier3d-compat'
import {useValley,valley} from './valley.ts'
import {Game} from './simulation/game.ts'
import {FixedClock,InputState,Action} from './simulation/core.ts'
import {surfaceAt,surfaces} from './world.ts'
import {createView} from './client/view.ts'
import {createMap} from './client/map.ts'
import {panel} from './client/panel.ts'
import './style.css'

useValley(new URLSearchParams(location.search).get('world')!=='lab')
if(valley){
 document.title='Wildter · Çamlıgöl'
 document.querySelector('.brand small')!.textContent='ÇAMLIGÖL  /  01'
 document.querySelector('#minimap span')!.textContent='ÇAMLIGÖL'
}
const el=(id:string)=>document.getElementById(id)!
const labels=['Takip','Kabin','Uzak','Yakın']
const keys:Record<string,number>={KeyC:Action.camera,KeyM:Action.map,KeyR:Action.reset,KeyT:Action.debug}
let stop=()=>{}
const ready=R.init()
async function start(){
 stop()
 const events=new AbortController(),options={signal:events.signal}
 const clock=new FixedClock(),input=new InputState()
 let frameId=0,prev=0,mode=0,paused=false,disposed=false
 let game:Game|undefined,view:ReturnType<typeof createView>|undefined
 const loading=el('loading'),retry=el('retry')
 const phase=(s:string)=>document.body.dataset.phase=s
 phase('loading')
 loading.hidden=false
 retry.hidden=true
 el('telemetry').hidden=true
 el('minimap').hidden=false
 el('toggleMap').setAttribute('aria-pressed','true')
 el('cameraName').textContent=labels[0]
 stop=()=>{
  if(disposed)return
  disposed=true
  events.abort()
  cancelAnimationFrame(frameId)
  view?.dispose()
  game?.dispose()
  el('game').replaceChildren()
  phase('disposed')
 }
 function fail(e:unknown){
  if(disposed)return
  console.error(e)
  stop()
  phase('error')
  loading.hidden=false
  loading.querySelector('p')!.textContent='Simülasyon durdu. Yeniden deneyin veya sayfayı yenileyin.'
  retry.hidden=false
  retry.onclick=()=>{retry.onclick=null;void start()}
 }
 try{
  await ready
  if(disposed)return
  const g=game=new Game()
  const v=view=createView(g,el('game'))
  const close=()=>{
   mode=mode===3?0:3
   el('cameraName').textContent=labels[mode]
  }
  const toggle=()=>{if(!paused)g.ignition.pending=true}
  el('ignition').addEventListener('click',toggle,options)
  el('closeCam').addEventListener('click',close,options)
  let sound:((mode:number,dt:number)=>void)|undefined
  {
   const audition=location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).get('audio')==='local'
   import('./client/audioLocal.ts').then(({localAudio})=>{
    if(!disposed)sound=localAudio(g,v.cam,events.signal,audition)
   }).catch(console.warn)
  }
  const drawMap=createMap(el,g.terrain.sites)
  const status='Yerel · '+v.mode
  function pause(){
   paused=true
   input.clear()
   clock.pause()
   cancelAnimationFrame(frameId)
   phase('paused')
   el('status').textContent='Duraklatıldı'
  }
  function resume(){
   if(disposed||document.hidden)return
   cancelAnimationFrame(frameId)
   prev=performance.now()
   paused=false
   phase('running')
   el('status').textContent=status
   frameId=requestAnimationFrame(frame)
  }
  window.addEventListener('blur',pause,options)
  window.addEventListener('focus',resume,options)
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume(),options)
  window.addEventListener('pagehide',e=>e.persisted?pause():stop(),options)
  window.addEventListener('pageshow',e=>{if(e.persisted)resume()},options)
  window.addEventListener('resize',()=>{try{v.resize()}catch(e){fail(e)}},options)
  v.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('WebGL context lost'))},options)
  window.addEventListener('keydown',e=>{
   if(paused||e.ctrlKey||e.metaKey||e.altKey)return
   if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
   if(!e.repeat&&e.code==='KeyI')toggle()
   if(!e.repeat&&e.code==='KeyV')close()
   input.keys.add(e.code)
   if(!e.repeat)input.actions|=keys[e.code]??0
  },options)
  window.addEventListener('keyup',e=>input.keys.delete(e.code),options)
  for(const [id,action] of Object.entries({toggleMap:Action.map,camera:Action.camera,reset:Action.reset,debug:Action.debug}))
   el(id).addEventListener('click',()=>{input.actions|=action},options)
  for(const b of document.querySelectorAll<HTMLButtonElement>('[data-key]')){
   b.addEventListener('pointerdown',e=>{
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    input.pointers.set(e.pointerId,b.dataset.key!)
   },options)
   for(const name of ['pointerup','pointercancel','lostpointercapture'] as const)
    b.addEventListener(name,e=>input.pointers.delete(e.pointerId),options)
  }
  const lab=panel(g,options,()=>input.clear())
  let squared=0,frames=0,last=performance.now(),physics=0,steps=0,render=0,throttle=0
  function frame(now:number){
   if(paused||disposed)return
   try{
    const dt=Math.max(0,(now-prev)/1000)
    squared+=(dt*1000)**2
    prev=now
    clock.advance(dt,tick=>{
     const command=input.read(tick),a=command.actions
     if(a&Action.camera){
      mode=mode===3?0:(mode+1)%3
      el('cameraName').textContent=labels[mode]
     }
     if(a&Action.map){
      const map=el('minimap')
      map.hidden=!map.hidden
      el('toggleMap').setAttribute('aria-pressed',String(!map.hidden))
     }
     if(a&Action.debug)el('telemetry').hidden=!el('telemetry').hidden
     if(a&Action.reset){input.clear();command.throttle=command.steer=command.brake=0}
     throttle=command.throttle
     const t=performance.now()
     g.step(command)
     physics+=performance.now()-t
     lab.record(command)
     steps++
    })
    const t=performance.now()
    v.draw(dt,mode)
    try{sound?.(mode,dt)}catch(error){console.warn(error);sound=undefined}
    render+=performance.now()-t
    frames++
    if(now-last>=250){
     const p=g.chassis.translation(),q=g.chassis.rotation(),vel=g.chassis.linvel()
     const surface=surfaces[surfaceAt(p.x,p.z)],speed=Math.hypot(vel.x,vel.z)*3.6
     let active=0
     g.world.forEachActiveRigidBody(()=>active++)
     const contacts=g.contacts()
     contacts.forEach((c,i)=>el('wheels').children[i].classList.toggle('contact',c))
     el('speed').textContent=String(Math.round(speed))
     el('ignition').firstElementChild!.textContent=({RUNNING:'Motoru durdur',OFF:'Çalıştır',FAILED:'Marş başarısız',CRANKING:'Marş…',CATCHING:'Ateşleme…',STOPPING:'Duruyor…'})[g.ignition.phase]
     el('gear').textContent=g.gear+(g.gear==='D'?g.drive.ratio:'')
     el('drive').textContent=g.drive.range
     el('surface').textContent=surface.label
     if(!el('minimap').hidden)drawMap(p,q)
     const m={rms:Math.sqrt(squared/frames),roll:g.telemetry().roll,lane:g.lane,mass:g.chassis.mass(),mode:v.mode,tick:clock.tick,active,frames,steps,render,physics,elapsed:now-last,
       x:p.x,z:p.z,speed,throttle,dropped:clock.dropped,backlog:clock.peakBacklog,resets:g.resets}
     el('stats').dataset.sample=JSON.stringify(m)
     if(!el('telemetry').hidden)el('stats').textContent=lab.format(m)
     squared=frames=steps=physics=render=0
     last=now
    }
    frameId=requestAnimationFrame(frame)
   }catch(e){fail(e)}
  }
  v.resize()
  loading.hidden=true
  resume()
 }catch(e){fail(e)}
}
void start()
