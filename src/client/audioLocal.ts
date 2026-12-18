import {listen,position,spatial} from './audioSpace.ts'
import type {PerspectiveCamera} from 'three'
import type {Game} from '../simulation/game.ts'
import type {Phase} from '../simulation/ignition.ts'
import {telemetry} from './audioMix.ts'
import {audioControl} from './audioControl.ts'
import {Voice} from './audioVoice.ts'
import type {Sound} from './audioBus.ts'
// Engine Simulator recordings of the same phases the Ignition state machine walks through.
const events:Partial<Record<Phase,string>>={CRANKING:'starter',CATCHING:'start',FAILED:'failed',STOPPING:'shutdown'}
export function localAudio(game:Game,cam:PerspectiveCamera,signal:AbortSignal){
 const ui=audioControl(signal)
 let panner:PannerNode|undefined
 let voice:Voice|undefined,last=game.ignition.phase,serial=0
 let event:Sound|undefined
 // Running engines start at full level; after a key start the loops wait for the recording.
 let warm=last==='RUNNING'?1:0,settling=0
 const fail=document.createElement('button')
 fail.textContent='Sonraki marş başarısız'
 fail.onclick=()=>{game.ignition.failNext=true}
 document.querySelector('#telemetry .lab')?.append(fail)
 const cut=(fade=.12)=>{
  serial++
  event?.stop(fade);event=undefined
 }
 signal.addEventListener('abort',()=>{serial++;voice?.dispose();panner?.disconnect();fail.remove()},{once:true})
 window.addEventListener('blur',()=>cut(),{signal})
 return (mode:number,dt:number)=>{
  const s=telemetry(game.drive,game.ignition.phase,mode===1)
  const changed=s.phase!==last,from=last
  last=s.phase
  if(s.phase==='RUNNING'){
   if(changed)settling=from==='CATCHING'?1.5:0
   if(settling>0&&s.throttle>0){settling=0;event?.stop(.35)}
   settling=Math.max(0,settling-dt)
   warm=settling>0?0:Math.min(1,warm+dt/(s.throttle>0?.25:.5))
  }else warm=0
  const bus=ui.bus
  if(!bus||bus.ctx.state!=='running')return
  panner??=spatial(bus)
  listen(bus.ctx,cam)
  position(panner,game.chassis.translation())
  voice??=new Voice(bus,ui.error,panner)
  voice.update(s,dt,bus.muted,warm)
  if(bus.muted){cut();return}
  const id=changed?events[s.phase]:undefined
  if(!id)return
  cut(.06)
  const buffer=bus.ready.get(id),ticket=serial
  const begin=(b:AudioBuffer)=>{
   if(ticket!==serial||bus.ctx.state!=='running'||bus.muted)return
   event=bus.play(b,false,panner!,()=>{if(ticket===serial)event=undefined})
   event.set(1,1,.005)
  }
  if(buffer)begin(buffer)
  else bus.decode(id).then(begin).catch(()=>ui.error(id))
 }
}
