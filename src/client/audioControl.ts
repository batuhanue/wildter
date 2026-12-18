import type {AudioBus} from './audioBus.ts'

export function audioControl(signal:AbortSignal){
 const button=document.createElement('button')
 button.id='audioToggle'
 button.type='button'
 button.textContent='Motor sesi kapalı'
 button.title='Motor sesleri devre dışı'
 button.disabled=true
 button.setAttribute('aria-pressed','false')
 document.querySelector('.tools')!.prepend(button)
 const bus:AudioBus|undefined=undefined
 const error=(_id:string)=>{}
 signal.addEventListener('abort',()=>{button.remove()},{once:true})
 return {get bus(){return bus},error}
}
