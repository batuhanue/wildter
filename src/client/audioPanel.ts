import {AudioBus,type Clip} from './audioBus.ts'
export function audioPanel(signal:AbortSignal){
 const ui=document.createElement('details')
 ui.style.cssText='position:fixed;z-index:25;top:68px;right:12px;max-width:min(410px,94vw);max-height:65vh;overflow:auto;background:#12251fee;color:white;padding:10px;border-radius:12px;font:13px/1.7 system-ui;pointer-events:auto'
 ui.innerHTML='<summary>Ses laboratuvarı · yerel</summary><output></output><br><button>Ses aç</button> <button>Sustur</button> <button>Durdur</button><div></div><p>Her döngüyü 30–60 sn dinle. Yalnızca tutarlı bulduğun kayıtları yerel sürüş için işaretle.</p><section></section>'
 document.body.append(ui)
 const [enable,mute,stop]=ui.querySelectorAll('button')
 const status=ui.querySelector('output')!,box=ui.querySelector('section')!
 const approved=new Set<string>()
 let bus:AudioBus|undefined,preview:ReturnType<AudioBus['play']>|undefined,token=0,a='',b='',pending=false
 ui.open=true
 const error=(id:string)=>{status.textContent=id+' çözülemedi · sürüş devam ediyor'}
 function end(){token++;pending=false;preview?.stop();preview=undefined}
 stop.onclick=end
 enable.disabled=true
 fetch('/__i6/index',{signal}).then(r=>r.json()).then((clips:Clip[])=>{
  enable.disabled=false
  enable.onclick=()=>{
   try{
    bus??=new AudioBus(clips)
    void bus.ctx.resume().catch(()=>error('Ses'))
    enable.textContent='Ses açık'
    enable.disabled=true
    for(const [name,key] of [['Ana','master'],['Motor','engine'],['Yol','world']] as const){
     const slider=document.createElement('input')
     slider.type='range';slider.max='1';slider.step='.01';slider.value=String(bus[key].gain.value)
     slider.oninput=()=>{
      if(!bus)return
      if(key==='master'){bus.volume=+slider.value;bus.setMaster()}
      else bus[key].gain.setTargetAtTime(+slider.value,bus.ctx.currentTime,.025)
     }
     ui.querySelector('div')!.append(name,slider,document.createElement('br'))
    }
   }catch{error('Web Audio')}
  }
  mute.onclick=()=>{if(bus){bus.muted=!bus.muted;bus.setMaster();mute.textContent=bus.muted?'Sesi geri aç':'Sustur'}}
  async function audition(id:string){
   if(!bus||!id)return
   end();const ticket=token;pending=true
   try{
    const buf=await bus.decode(id)
    if(ticket!==token)return
    const loop=clips.find(x=>x.id===id)!.kind==='loop'
    preview=bus.play(buf,loop,bus.master,()=>{if(token===ticket)end()})
    preview.set(.6,1,.01)
    status.textContent=id+(loop?' · döngü':'')
   }catch{if(ticket===token){end();error(id)}}
  }
  const button=(label:string,fn:()=>void)=>{
   const item=document.createElement('button');item.textContent=label;item.onclick=fn;box.append(item)
   return item
  }
  button('A dinle',()=>void audition(a));button('B dinle',()=>void audition(b))
  for(const x of clips){
   const line=document.createElement('div')
   line.textContent=x.id+' · '+x.source.filename+' · '+x.duration_sec+' s · tepe/RMS '+x.output.peak_dbfs+'/'+x.output.rms_dbfs+' dBFS'
   box.append(line)
   button(x.kind==='loop'?'Döngü':'Dinle',()=>void audition(x.id))
   button('A seç',()=>{a=x.id;status.textContent='A · '+a})
   button('B seç',()=>{b=x.id;status.textContent='B · '+b})
   if(!['engine_idle','engine_rev','engine_deceleration'].includes(x.id)){
    const flag=document.createElement('input');flag.type='checkbox'
    flag.onchange=()=>{if(flag.checked)approved.add(x.id);else approved.delete(x.id)}
    box.append(flag,'Sürüşte kullan')
   }
  }
 }).catch(()=>error('Paket'))
 const meter=document.createElement('div');ui.querySelector('summary')!.after(meter)
 const sleep=()=>{end();void bus?.ctx.suspend().catch(()=>{})}
 const wake=()=>{if(!document.hidden)void bus?.ctx.resume().catch(()=>{})}
 window.addEventListener('blur',sleep,{signal})
 window.addEventListener('focus',wake,{signal})
 document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake(),{signal})
 signal.addEventListener('abort',()=>{end();bus?.close();ui.remove()},{once:true})
 return {get bus(){return bus},get listening(){return pending},meter,approved,error}
}
