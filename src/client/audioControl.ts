import {AudioBus,type Bank} from './audioBus.ts'
import bank from './engine.json'

// Browsers only start audio after a user gesture. The first key press, click or touch
// anywhere turns sound on; the button mutes and unmutes it afterwards.
export function audioControl(signal:AbortSignal){
 const button=document.createElement('button')
 button.id='audioToggle'
 button.type='button'
 button.textContent='Ses aç'
 button.setAttribute('aria-pressed','false')
 document.querySelector('.tools')!.prepend(button)
 let bus:AudioBus|undefined
 function error(id:string){
  button.title=id+' yüklenemedi'
  button.textContent='Ses hatası'
 }
 const wake=()=>{if(!document.hidden&&bus&&!bus.muted)void bus.ctx.resume().catch(()=>error('Ses'))}
 const sleep=()=>{if(bus)void bus.ctx.suspend().catch(()=>{})}
 const sync=()=>{
  bus!.setMaster()
  if(!bus!.muted)wake()
  button.textContent=bus!.muted?'Ses aç':'Sustur'
  button.setAttribute('aria-pressed',String(!bus!.muted))
 }
 const open=()=>{
  if(bus)return false
  try{
   bus=new AudioBus(bank as Bank)
   void bus.preload(error)
   sync()
  }catch{error('Web Audio')}
  return true
 }
 button.onclick=()=>{
  if(open()||!bus)return
  bus.muted=!bus.muted
  sync()
 }
 // Capture phase: the bus exists before the key reaches the game (e.g. I starts the engine).
 for(const type of ['keydown','pointerdown','touchstart'])
  window.addEventListener(type,e=>{if(e.target!==button)open()},{signal,capture:true})
 window.addEventListener('blur',sleep,{signal})
 window.addEventListener('focus',wake,{signal})
 window.addEventListener('pagehide',sleep,{signal})
 window.addEventListener('pageshow',wake,{signal})
 document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake(),{signal})
 signal.addEventListener('abort',()=>{bus?.close();button.remove()},{once:true})
 return {get bus(){return bus},error}
}
