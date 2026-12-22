import {listen,position,spatial,RemoteEngines} from './audioSpace.ts'
import type {Remote} from '../net/online.ts'
import type {PerspectiveCamera} from 'three'
import type {Game} from '../simulation/game.ts'
import type {Phase} from '../simulation/ignition.ts'
import {telemetry} from './audioMix.ts'
import {audioControl} from './audioControl.ts'
import {Voice} from './audioVoice.ts'
import {WorldSound} from './audioWorld.ts'
import {BodySound} from './audioBody.ts'
import {LifeSound} from './audioLife.ts'
import type {Party} from './herdView.ts'
import type {Sound} from './audioBus.ts'
// One recording per key turn: 'start' runs from the solenoid through cranking and the catch
// into idle, 'failed' cranks without catching. The outcome is known when cranking begins.
const events=(phase:Phase,failing:boolean)=>phase==='CRANKING'?failing?'failed':'start':phase==='STOPPING'?'shutdown':undefined
export function localAudio(game:Game,cam:PerspectiveCamera,signal:AbortSignal){
 const ui=audioControl(signal)
 let panner:PannerNode|undefined
 let voice:Voice|undefined,world:WorldSound|undefined,body:BodySound|undefined,life:LifeSound|undefined,last=game.ignition.phase,serial=0
 let event:Sound|undefined
 // A key turn that lands before the audio context runs is played late, from where it would be.
 let queued:{id:string,at:number}|undefined,clock=0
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
 signal.addEventListener('abort',()=>{serial++;voice?.dispose();world?.dispose();life?.dispose();panner?.disconnect();fail.remove()},{once:true})
 window.addEventListener('blur',()=>cut(),{signal})
 // Afterfire: unburnt mixture from a misfire lights off in the exhaust, a short dull pop.
 let pop:AudioBuffer|undefined,misfires=game.drive.train.misfires,popDue=-1
 const makePop=(ctx:BaseAudioContext)=>{
  const n=Math.round(ctx.sampleRate*.16),b=ctx.createBuffer(1,n,ctx.sampleRate),x=b.getChannelData(0)
  let lp=0,seed=91
  for(let i=0;i<n;i++){
   const t=i/ctx.sampleRate
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   lp+=((seed/4294967296*2-1)-lp)*.18
   x[i]=lp*Math.exp(-t/.018)*1.6+Math.sin(2*Math.PI*68*t)*Math.exp(-t/.045)*.7
  }
  return b
 }
 let others:RemoteEngines|undefined
 signal.addEventListener('abort',()=>others?.dispose(),{once:true})
 const update=(mode:number,dt:number,foot=0,flown:Party|null=null)=>{
  const failing=game.ignition.failNext
  const s=telemetry(game.drive,game.ignition.phase,mode===1)
  const changed=s.phase!==last,from=last
  clock+=dt
  if(changed){const id=events(s.phase,failing);queued=id?{id,at:clock}:undefined}
  last=s.phase
  if(s.phase==='RUNNING'){
   if(changed)settling=from==='CATCHING'?1.5:0
   // The start recording idles on until the loops have faded in, then hands over.
   if(settling>0&&(s.throttle>0||settling<=dt))event?.stop(s.throttle>0?.35:.5)
   if(s.throttle>0)settling=0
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
  // Tyres on the ground under them, wheel spin and the meadow around.
  world??=new WorldSound(bus,ui.error)
  world.update(game,s.cabin,dt)
  if(bus.muted){cut();queued=undefined;return}
  body??=new BodySound(bus);body.update(game,foot)
  life??=new LifeSound(bus,game);life.update(game,cam.position,s.cabin,flown,dt)
  const t=game.drive.train
  if(t.misfires!==misfires){misfires=t.misfires;if(Math.random()<.55)popDue=0}
  if(popDue>=0&&t.misfire<=0&&s.phase==='RUNNING'){
   popDue=-1
   pop??=makePop(bus.ctx)
   bus.play(pop,false,panner,()=>{}).set(.32+.25*Math.random(),.9+.2*Math.random(),.002)
  }
  if(!queued)return
  const {id,at}=queued
  queued=undefined
  cut(.06)
  const buffer=bus.ready.get(id),ticket=serial
  const begin=(b:AudioBuffer)=>{
   if(ticket!==serial||bus.ctx.state!=='running'||bus.muted)return
   const late=clock-at
   if(late>b.duration-.3)return
   event=bus.play(b,false,panner!,()=>{if(ticket===serial)event=undefined},late>.05?late:0)
   event.set(1,1,.005)
  }
  if(buffer)begin(buffer)
  else bus.decode(id).then(begin).catch(()=>ui.error(id))
 }
 // Other players' engines, placed at their trucks; nearest 8 within 68 m are heard.
 const remote=(list:Remote[])=>{
  const bus=ui.bus
  if(!bus||bus.ctx.state!=='running'||bus.muted){others?.dispose();return}
  others??=new RemoteEngines(bus,'',"online",ui.error)
  const now=performance.now(),me=cam.position
  for(const r of list){const s=r.state
   others.receive({id:r.id,epoch:'online',generation:1,tick:s.seq,p:s.p,rpm:s.rpm,gear:s.gear<0?'R':s.gear>0?'D':'N',ratio:Math.max(1,s.gear)},me,now)}
  others.expire(now)
 }
 return Object.assign(update,{remote})
}
