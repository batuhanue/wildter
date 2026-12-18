import {AudioBus} from './audioBus.ts'
import clips from './i6.json'

export function audioControl(signal:AbortSignal){
 const button=document.createElement('button')
 button.id='audioToggle'
 button.type='button'
 button.textContent='Ses aç'
 button.setAttribute('aria-pressed','false')
 document.querySelector('.tools')!.prepend(button)
 let bus:AudioBus|undefined
 const approved=new Set(clips.filter(a=>!['engine_rev','engine_deceleration'].includes(a.id)).map(a=>a.id))
 function error(id:string){
  button.title=id+' yüklenemedi'
  button.textContent='Ses hatası'
 }
 const wake=()=>{if(!document.hidden&&bus&&!bus.muted)void bus.ctx.resume().catch(()=>error('Ses'))}
 const sleep=()=>{if(bus)void bus.ctx.suspend().catch(()=>{})}
 button.onclick=()=>{
  try{
   if(!bus)bus=new AudioBus(clips,'/audio/i6/')
   else bus.muted=!bus.muted
   bus.setMaster()
   if(!bus.muted)wake()
   button.textContent=bus.muted?'Ses aç':'Sustur'
   button.setAttribute('aria-pressed',String(!bus.muted))
  }catch{error('Web Audio')}
 }
 window.addEventListener('blur',sleep,{signal})
 window.addEventListener('focus',wake,{signal})
 window.addEventListener('pagehide',sleep,{signal})
 window.addEventListener('pageshow',wake,{signal})
 document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake(),{signal})
 signal.addEventListener('abort',()=>{bus?.close();button.remove()},{once:true})
 return {get bus(){return bus},listening:false,approved,error,meter:null}
}
