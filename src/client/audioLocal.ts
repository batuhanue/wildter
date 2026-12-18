import {listen,position,spatial} from './audioSpace.ts'
import type {PerspectiveCamera} from 'three'
import type {Game} from '../simulation/game.ts'
import {BrakeEdge,type Phase} from '../simulation/ignition.ts'
import {telemetry} from './audioMix.ts'
import {audioControl} from './audioControl.ts'
import {audioPanel} from './audioPanel.ts'
import {Voice} from './audioVoice.ts'
import type {AudioBus} from './audioBus.ts'
const events:Partial<Record<Phase,string>>={CRANKING:'starter_motor',CATCHING:'engine_start_to_idle',FAILED:'engine_failed_start'}
export function localAudio(game:Game,cam:PerspectiveCamera,signal:AbortSignal,lab=false){
 const ui=lab?audioPanel(signal):audioControl(signal),edge=new BrakeEdge()
 let panner:PannerNode|undefined
 let voice:Voice|undefined,last=game.ignition.phase,serial=0
 let event:ReturnType<AudioBus['play']>|undefined
 const fail=document.createElement('button')
 fail.textContent='Sonraki marş başarısız'
 fail.onclick=()=>{game.ignition.failNext=true}
 ui.meter?.after(fail)
 const cut=()=>{
  serial++
  event?.stop(.12);event=undefined
 }
 signal.addEventListener('abort',()=>{serial++;voice?.dispose();panner?.disconnect()},{once:true})
 window.addEventListener('blur',cut,{signal})
 return (mode:number,dt:number)=>{
  const s=telemetry(game.drive,game.ignition.phase,mode===1)
  if(ui.meter?.parentElement?.hasAttribute("open"))ui.meter.textContent=s.phase+' · '+Math.round(s.rpm)+' dev/dk · yük %'+Math.round(s.load*100)+' · vites '+s.gear
  const braking=edge.step(s.speed,s.brake,s.gravel,dt)
  const changed=s.phase!==last
  last=s.phase
  const bus=ui.bus
  if(!bus||bus.ctx.state!=='running')return
  panner??=spatial(bus)
  listen(bus.ctx,cam)
  position(panner,game.chassis.translation())
  voice??=new Voice(bus,ui.error,panner)
  voice.update(s,ui.approved,ui.listening||bus.muted)
  if(changed||ui.listening||bus.muted)cut()
  if(bus.muted)return
  const id=changed?events[s.phase]:braking&&s.phase==='RUNNING'?'vehicle_brake_stop':undefined
  if(!id||ui.listening||!ui.approved.has(id)||event)return
  const ticket=++serial,output=id==='vehicle_brake_stop'?bus.world:panner
  bus.decode(id).then(buf=>{
   if(ticket!==serial||ui.listening||bus.ctx.state!=='running')return
   event=bus.play(buf,false,output,()=>{if(ticket===serial)event=undefined})
   event.set(.65,1,.02)
  }).catch(()=>ui.error(id))
 }
}
