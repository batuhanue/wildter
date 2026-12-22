import {AudioBus,type Bank} from './audioBus.ts'
import bank from './engine.json'

// Loudness chosen in the settings, kept on this device. `rest` silences everything in menus.
const KEY='wildter.sound'
type Channel='master'|'engine'|'world'
const base={master:.7,engine:1,world:.42}
export const loud={master:1,engine:1,world:1}
try{for(const [k,v] of Object.entries(JSON.parse(localStorage.getItem(KEY)??'{}')))if(k in loud&&typeof v==='number'&&v>=0&&v<=1)loud[k as Channel]=v}catch{}
let apply=()=>{},resting=false
export function setLoud(channel:Channel,v:number){
 loud[channel]=v
 try{localStorage.setItem(KEY,JSON.stringify(loud))}catch{}
 apply()
}
export function rest(on:boolean){resting=on;apply()}

// Browsers only start audio after a user gesture: the first key press, click or touch anywhere.
export function audioControl(signal:AbortSignal){
 let bus:AudioBus|undefined
 const error=(id:string)=>console.warn('Ses yüklenemedi:',id)
 const wake=()=>{if(!document.hidden&&bus&&!bus.muted&&!resting)void bus.ctx.resume().catch(()=>error('Ses'))}
 const sleep=()=>{if(bus)void bus.ctx.suspend().catch(()=>{})}
 const levels=()=>{
  if(!bus)return
  bus.muted=loud.master===0
  bus.volume=base.master*loud.master
  bus.engine.gain.value=base.engine*loud.engine;bus.world.gain.value=base.world*loud.world
  bus.setMaster()
  if(resting)sleep()
  else wake()
 }
 apply=levels
 const open=()=>{
  if(bus)return
  try{
   bus=new AudioBus(bank as Bank)
   void bus.preload(error)
   levels()
  }catch{error('Web Audio')}
 }
 // Capture phase: the bus exists before the key reaches the game (e.g. I starts the engine).
 for(const type of ['keydown','pointerdown','touchstart'])
  window.addEventListener(type,open,{signal,capture:true})
 window.addEventListener('blur',sleep,{signal})
 window.addEventListener('focus',wake,{signal})
 window.addEventListener('pagehide',sleep,{signal})
 window.addEventListener('pageshow',wake,{signal})
 document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake(),{signal})
 signal.addEventListener('abort',()=>{bus?.close();apply=()=>{}},{once:true})
 return {get bus(){return bus},error}
}
