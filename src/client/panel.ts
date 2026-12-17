import {tireConfig} from '../simulation/tire.ts'
import {telemetrySchema} from '../simulation/telemetry.ts'
import {materials,scenarios,terrainVersion,type Scenario} from '../simulation/terrain.ts'
import {lanes} from '../world.ts'
import {ranges,profile,tractionProfile} from '../simulation/drive.ts'
import {config,type InputFrame} from '../simulation/core.ts'
import type {Game} from '../simulation/game.ts'

type Metrics={elapsed:number,frames:number,render:number,physics:number,steps:number,active:number,dropped:number,rms:number,backlog:number}
export function panel(game:Game,options:AddEventListenerOptions,clear:()=>void){
 const lane=document.querySelector<HTMLSelectElement>('#lane')!
 const range=document.querySelector<HTMLSelectElement>('#range')!
 const load=document.querySelector<HTMLInputElement>('#load')!
 const moisture=document.querySelector<HTMLSelectElement>('#moisture')!
 moisture.value=game.drive.scenario
 const traction=document.querySelector<HTMLSelectElement>('#traction')!
 traction.value=game.drive.tractionEnabled?'t2':'t1'
 const tires=document.querySelector<HTMLSelectElement>('#tires')!
 tires.value=game.drive.tireModel
 const details=document.querySelector<HTMLInputElement>('#diagnostics')!
 details.checked=false
 const save=document.querySelector<HTMLButtonElement>('#save')!
 lane.replaceChildren(...['Vadi',...lanes].map((name,i)=>new Option(name,String(i-1))))
 range.value=game.drive.range
 load.checked=false
 const history:Array<{input:InputFrame,vehicle:ReturnType<Game['telemetry']>,metrics?:Metrics}>=[]
 let cursor=0,latest:Metrics|undefined
 function change(){
  clear()
  game.drive.range=ranges[range.selectedIndex]
  game.setLoad(load.checked)
  game.select(Number(lane.value))
  history.length=cursor=0
  latest=undefined
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
 }
 for(const control of [lane,load,range])control.addEventListener('change',change,options)
 tires.addEventListener('change',()=>{
  game.drive.tireModel=tires.value==='experimental-tire'?'experimental-tire':'legacy-raycast'
  change()
 },options)
 traction.addEventListener('change',()=>{
  game.drive.tractionEnabled=traction.value==='t2'
  change()
 },options)
 moisture.addEventListener('change',()=>{
  const key=moisture.value
  if(!Object.hasOwn(scenarios,key))return
  game.drive.scenario=key as Scenario
  moisture.blur()
 },options)
 save.addEventListener('click',()=>{
  const rows=history.slice(cursor).concat(history.slice(0,cursor))
  const experiment=game.drive.tireModel==='experimental-tire'
  const schema=experiment?{...telemetrySchema,version:3,source:game.drive.tireModel,
   interval:'Current contact and load. patch.ix/iy in N s; patch.fx/fy in N. Rapier tire impulses are disabled.',
   estimates:['rpm','engineTorqueNm'],tireConfig}:telemetrySchema
  const data={telemetrySchema:schema,terrain:{version:terrainVersion,materials,scenarios,tractionProfile,predictionOnly:!game.drive.tractionEnabled},profile,config,step:1/60,lane:game.lane,range:game.drive.range,loaded:!!game.roof,
   units:'m kg s N, steering rad, body and slip angles deg, rpm and slip estimated',rows}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  link.download='lab-'+game.tick+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 },options)
 function record(input:InputFrame){
  if(document.getElementById('telemetry')!.hidden)return
  const state=game.telemetry()
  history[cursor]={input,vehicle:{...state,wheels:state.wheels.map(w=>({...w}))},metrics:latest}
  cursor=(cursor+1)%1800
 }
 function format(m:Metrics){
  latest=m
  const s=game.telemetry(),d=game.drive,p=s.position
  const f=(n:number)=>n.toFixed(2)
  const triplet=(x:number,y:number,z:number)=>[x,y,z].map(f).join(' / ')
  const {yawRateRadS,lateralG,longitudinalG,loads,steeringInput,engineTorqueNm,assist}=s.dynamics
  const value=(n:number|null)=>n===null?'—':n.toFixed(2)
  const wheelNames=['ÖSğ','ÖSl','ASğ','ASl']
  const extra=details.checked?[
   'Yanal / boyuna g   '+value(lateralG)+' / '+value(longitudinalG),
   'Dönüş °/s '+f(yawRateRadS*180/Math.PI)+'  Direksiyon '+f(steeringInput),
   'Motor ≈ '+Math.round(engineTorqueNm)+' Nm   Yön kilidi '+(assist.reverseInterlock?'açık':'kapalı'),
   'Yük ön / arka N    '+Math.round(loads.frontN)+' / '+Math.round(loads.rearN),
   'Öne / sola aktarım ≈ N  '+value(loads.frontShiftN)+' / '+value(loads.leftShiftN),
   d.tireModel==='experimental-tire'?'     Yay m/s   ω rad/s      Fx N   Fren N':'     Yay m/s   ω≈ rad/s   Motor N   Fren N',
   ...s.wheels.map((w,i)=>wheelNames[i]+' '+value(w.compressionSpeedMps).padStart(7)+'   '+
    f(w.omega).padStart(8)+' '+Math.round(w.force).toString().padStart(9)+' '+Math.round(w.brake).toString().padStart(8)),
   '     Boyuna / yanal darbe Ns   Kayma açısı≈ °',
   ...s.wheels.map((w,i)=>wheelNames[i]+' '+value(w.patch?.ix??w.forwardImpulseNs).padStart(8)+' / '+
    value(w.patch?.iy??w.sideImpulseNs).padStart(7)+'        '+value(w.slipAngleDeg)+(w.lockCandidate?'  Kilit?':''))
  ]:[]
  return [
   '60 Hz · '+s.tick+' adım · '+m.active+' aktif · '+Math.round(m.frames*1000/m.elapsed)+' FPS',
   'ms  RMS '+f(m.rms)+'  çizim '+f(m.render/m.frames)+'  fizik '+f(m.physics/Math.max(1,m.steps)),
   'Kayıp '+f(m.dropped)+' s · en uzun kuyruk '+m.backlog,
   'XYZ m   '+triplet(p.x,p.y,p.z),
   'Eğim / yatış / yön °  '+triplet(s.pitch,s.roll,s.yaw),
   s.mass.toFixed(0)+' kg · KM m '+triplet(s.com.x,s.com.y,s.com.z),
   f(s.signedSpeed*3.6)+' km/sa · '+s.range+' '+s.gear+(s.gear==='D'?s.ratio:'')+' · ≈'+Math.round(s.rpm)+' rpm',
   'Gaz '+f(s.throttle)+'  Fren '+f(s.brake)+'  Oran '+f(d.gear==='R'?profile.reverse:d.gear==='N'?0:profile.ratios[s.ratio-1]),
   '     yay m  açı°  kuru  kayma≈  yük N',
   ...s.wheels.map((w,i)=>['ÖSğ','ÖSl','ASğ','ASl'][i]+(w.contact?'● ':'○ ')+f(w.length)+' '+f(w.angle*180/Math.PI).padStart(6)+' '+f(w.grip)+' '+f(w.slip).padStart(6)+' '+Math.round(w.load)+' '+w.surface),
   'Yanal≈ ° '+s.wheels.map(w=>f(w.lateral)).join(' / '),
   ...extra,
   ...(d.tireModel==='experimental-tire'?['Lastik sınırı · '+s.wheels.map(w=>w.contact&&w.patch?Math.round(w.patch.peak*100)+'%':'—').join(' / ')]:[]),
   'Teker    Nem   Su (m)  Uygulanan / Tahmini tutuş',
   ...s.wheels.map((w,i)=>{
    const t=w.terrain
    return ['ÖSğ','ÖSl','ASğ','ASl'][i]+'   '+(t?
     (Math.round(t.wetness*100)+'%').padStart(5)+'    '+f(t.waterDepth)+'    '+f(w.appliedGrip)+' / '+f(t.predictedGrip):'Temas yok')
   })
  ].join('\n')
 }
 return {format,record}
}
