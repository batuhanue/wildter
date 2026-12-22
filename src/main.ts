import {vehicleSetup} from './client/vehicleSetup.ts'
import {soilStore} from './client/soilStore.ts'
import R from '@dimforge/rapier3d-compat'
import {useValley,valley} from './valley.ts'
import {cycle as cycleQuality,cycleFps,frameCap} from './client/quality.ts'
import {MISFIRE} from './simulation/drivetrain.ts'
import {Game} from './simulation/game.ts'
import {CAMP_COST} from './simulation/camp.ts'
import {FINISHED,CABIN} from './simulation/land.ts'
import {ITEMS} from './simulation/inventory.ts'
import {FixedClock,InputState,Action} from './simulation/core.ts'
import {surfaceAt,surfaces,height} from './world.ts'
import {createView} from './client/view.ts'
import {createMap} from './client/map.ts'
import {drivetrainHud} from './client/drivetrainHud.ts'
import {createMobileControls,type MobileController} from './client/mobileControls.ts'
import {panel} from './client/panel.ts'
import {saves} from './client/saves.ts'
import {createVitals,iconize} from './client/vitals.ts'
import './style.css'

useValley(new URLSearchParams(location.search).get('world')!=='lab')
if(valley){
 document.title='Wildter · Çamlıgöl'
}
const el=(id:string)=>document.getElementById(id)!
const labels=['Takip','Kabin','Uzak','Yakın']
const look={mouse:.0022,drag:.0045,keys:2.2,cabinYaw:2.1,cabinUp:.7,cabinDown:-.9,walkPitch:1.45,recenter:1.6}
const driveHelp='<b>I</b> Kontak <span>·</span> <b>W A S D</b> Sürüş <span>·</span> <b>SPACE</b> Fren <span>·</span> <b>P</b> El freni <span>·</span> <b>C</b> Kamera / FPS <span>·</span> <b>V</b> Yakın <span>·</span> <b>F</b> İn / Bin <span>·</span> <b>TAB</b> Çanta <span>·</span> <b>J</b> İşler <span>·</span> <b>R</b> Kurtar <span>·</span> <b>G</b> Oto/Manuel <span>·</span> <b>Q E</b> Vites <span>·</span> <b>H</b> 2H/4H/4L <span>·</span> <b>L</b> Kilit <span>·</span> <b>X</b> ATC <span>·</span> <b>B</b> Vinç <span>·</span> <b>Z</b> Sar <span>·</span> <b>K</b> Kalite <span>·</span> <b>Y</b> Zemin nemi'
const padHelp='<b>RT</b> Gaz <span>·</span> <b>LT</b> Fren/Geri <span>·</span> <b>B</b> Fren <span>·</span> <b>LB RB</b> Vites <span>·</span> <b>Y</b> İn/Bin <span>·</span> <b>A X</b> Vinç sar/sal <span>·</span> <b>D-pad</b> ↑Kontak ↓Vinç ←Çekiş →Kilit <span>·</span> <b>L3</b> ATC <span>·</span> <b>R3</b> Yakın <span>·</span> <b>View</b> Kamera (basılı: kurtar) <span>·</span> <b>Menu</b> Oto/Man'
const walkHelp='<b>FARE</b> Bakış <span>·</span> <b>W A S D</b> Yürü <span>·</span> <b>SHIFT</b> Koş <span>·</span> <b>E</b> Etkileşim / Uyu <span>·</span> <b>X</b> Odun At / Çadır Topla <span>·</span> <b>G</b> Bagaj Deposu <span>·</span> <b>TAB</b> Çanta <span>·</span> <b>J</b> İşler <span>·</span> <b>1</b> Ateş <span>·</span> <b>2</b> Çadır <span>·</span> <b>F</b> Araca bin'
const keys:Record<string,number>={KeyC:Action.camera,KeyM:Action.map,KeyR:Action.reset,KeyT:Action.debug}
// Optional manual box: G toggles auto/manual, Q/E shift down/up, H cycles 2H/4H/4L,
// L cycles diff locks (open → rear → both), X toggles traction control.
// B hooks/unhooks the winch to the nearest tree or rock ahead; Z reels in, Shift+Z pays out.
function gearbox(g:Game,code:string,say:(text:string,seconds?:number)=>void){
 const t=g.drive.train
 if(code==='KeyG'){t.mode=t.mode==='auto'?'manual':'auto';if(t.mode==='auto'&&t.gear>0)t.shift(Math.max(1,t.gear))}
 else if(code==='KeyE'&&t.mode==='manual')t.up()
 else if(code==='KeyQ'&&t.mode==='manual')t.down()
 else if(code==='KeyH'){const r=['2H','4H','4L'];g.drive.range=r[(r.indexOf(g.drive.range)+1)%3] as typeof g.drive.range}
 else if(code==='KeyB'){if(g.winch.attached)g.winch.release();else if(!g.winch.attach(g.world,g.chassis))say('Vinç: 28 m içinde bağlanacak ağaç ya da kaya yok',2.5)}
 else if(code==='KeyP'){g.drive.handbrake=!g.drive.handbrake;say(g.drive.handbrake?'El freni çekildi (P)':'El freni indirildi',1.8)}
 else if(code==='KeyX')g.drive.tc=!g.drive.tc
 else if(code==='KeyL'){const s=(+t.lockRear+ +t.lockFront+1)%3;t.lockRear=s>0;t.lockFront=s>1}
}
let stop=()=>{}
// This player's state for the room server (see src/net/protocol.ts).
function onlineState(g:Game,yaw:number){
 const p=g.chassis.translation(),q=g.chassis.rotation(),vel=g.chassis.linvel(),d=g.drive
 const f=g.walker?.feet()
 const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x))
 return {p:[p.x,p.y,p.z] as [number,number,number],q:[q.x,q.y,q.z,q.w] as [number,number,number,number],v:[vel.x,vel.y,vel.z] as [number,number,number],
  rpm:g.ignition.phase==='RUNNING'?clamp(d.rpm,0,9000):0,gear:d.gear==='R'?-1:d.gear==='D'?clamp(Math.round(d.ratio),1,5):0,
  steer:clamp(d.wheels[0]?.angle??0,-1,1),lights:false,resets:g.resets,walk:f?[f.x,f.y,f.z,yaw] as [number,number,number,number]:null}
}
const ready=R.init()
async function start(){
 stop()
 const events=new AbortController(),options={signal:events.signal}
 const clock=new FixedClock(),input=new InputState()
 let frameId=0,prev=0,mode=3,paused=false,disposed=false
 let game:Game|undefined,view:ReturnType<typeof createView>|undefined
 const loading=el('loading'),retry=el('retry')
 const phase=(s:string)=>document.body.dataset.phase=s
 phase('loading')
 loading.hidden=false
 loading.classList.remove('ready')
 retry.hidden=true
 el('play').hidden=false;(el('play') as HTMLButtonElement).disabled=true;el('play').textContent='Yükleniyor…'
 el('loadText').textContent='Fizik motoru ve vadi hazırlanıyor.'
 const progress=(k:number,text:string)=>{(el('loadBar') as HTMLElement).style.width=Math.round(k*100)+'%';el('loadText').textContent=text}
 progress(.05,'Fizik motoru hazırlanıyor.')
 // Title screen: open until the player presses Oyna (skipped for automated test browsers).
 const titleParam=new URLSearchParams(location.search).get('title')
 let titleOpen=titleParam==='on'||!navigator.webdriver&&titleParam!=='off'
 el('settings').hidden=true
 el('telemetry').hidden=true
 el('minimap').hidden=false
 el('toggleMap').setAttribute('aria-pressed','true')
 el('cameraName').textContent=labels[mode]
 el('crosshair').hidden=true
 el('crosshair').classList.remove('active')
 el('campHud').hidden=true
 el('invModal').hidden=true
 el('sleepModal').hidden=true
 el('sleepFade').hidden=true
 el('sleepFade').classList.remove('active')
 el('prompt').hidden=true
 el('jobModal').hidden=true
 el('help').innerHTML=driveHelp
 document.body.dataset.pov='drive'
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
  el('play').hidden=true;el('loadText').textContent='Simülasyon durdu. Yeniden deneyin veya sayfayı yenileyin.'
  retry.hidden=false
  retry.onclick=()=>{retry.onclick=null;void start()}
 }
 try{
  await ready
  if(disposed)return
  const g=game=new Game()
  const streamSoil=valley?soilStore(g.drive.ruts,events.signal):undefined
  const weather=new URLSearchParams(location.search).get('weather')
  if(valley)g.drive.scenario=weather==='rain'?'wet':weather==='damp'?'damp':'dry'
  // The truck waits with the engine off; the driver starts it with I. Automated browser
  // runs (navigator.webdriver) and ?engine=on keep a running engine so drive checks need no key.
  const engineOn=new URLSearchParams(location.search).get('engine')==='on'||navigator.webdriver
  if(!engineOn)g.ignition.change('OFF')
  // The old 454 stutters now and then (drivetrain.ts MISFIRE).
  g.drive.train.misfireRate=MISFIRE.perMinute
  // ?at=x,z starts the truck anywhere on the map (spot checks and screenshots).
  const at=new URLSearchParams(location.search).get('at')?.split(',').map(Number)
  // Progress survives a reload and follows the signed-in account (client/saves.ts). A job
  // in progress does not (the load would be mid-air). ?at= keeps its spot for spot checks.
  const progressSave=saves(g,(text,seconds)=>prompt(text,seconds))
  if(at?.length===2&&at.every(Number.isFinite))g.reset({x:at[0],y:height(at[0],at[1])+1.35,z:at[1]})
  // The lab world has no yards or depots: no freight work there.
  el('jobHud').hidden=el('openJobs').hidden=!g.freight.yards.length
  progress(.3,'Vadi ve araç yükleniyor.')
  const v=view=createView(g,el('game'))
  // Dev builds expose the live game for spot checks from the console and test scripts.
  if(import.meta.env.DEV)Object.assign(window,{__wildter:{game:g,view:v}})
  // Head direction for first-person views: world yaw on foot, relative to the cab when seated.
  const pov={yaw:0,pitch:0}
  let mobile:MobileController|undefined
  let idle=0,walking=false,notice=0,lastHint='',invOpen=false,jobsOpen=false,sleepPickerTent:string|null=null,sleeping=false
  let sleepPlan:{mode:'hours',hours:number}|{mode:'until',targetHour:number}={mode:'until',targetHour:7}
  const sleepTimers:number[]=[]
  // [E] style key hints become key caps; touch screens hide them (the buttons say it).
  const keycaps=(text:string)=>text.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]!).replace(/\[([^\]]{1,5})\]/g,'<kbd>$1</kbd>')
  const prompt=(text:string,seconds=0)=>{
   lastHint=text
   el('prompt').innerHTML=keycaps(text)
   el('prompt').hidden=!text
   notice=seconds
  }
  const syncClock=()=>{
   const st=g.time.state()
   el('clockIcon').textContent=st.isNight?'☽':st.twilight>.35?'◐':'☀'
   el('clockTime').textContent=st.timeText
   el('clockMeta').textContent=`Gün ${st.day} · ${st.phase}`
   el('clock').classList.toggle('night',st.isNight)
  }
  iconize(document.body)
  // The rings sit just above the minimap, wherever the layout puts it.
  const placeVitals=()=>{
   const r=el('minimap').getBoundingClientRect(),v=el('vitals')
   if(!r.width){v.hidden=true;return}
   v.hidden=false
   // No room above (map at the top on phones): line them up to the right of the map.
   const above=r.top-v.offsetHeight-8
   // No room above (map at the top on phones): under the clock, which sits under the map.
   const c=el('clock').getBoundingClientRect(),under=Math.max(r.bottom,c.bottom)+8
   v.style.left=`${r.left}px`;v.style.top=`${above<4?under:above}px`
  }
  const vitals=createVitals(el('vitals'))
  const syncThermal=()=>{
   const th=g.thermal.state()
   const wEl=el('warmth')
   const pct=Math.round(th.warmth)
   el('warmthIcon').textContent=th.warming?'🔥':th.warmth<20?'❄':'🌡'
   el('warmthVal').textContent=th.warming?`${pct}% ↑`:`${pct}%`
   el('warmthTemp').textContent=`${th.ambientC}°C · ${th.status}`
   ;(el('warmthFill') as HTMLElement).style.width=`${pct}%`
   wEl.classList.toggle('warming',th.warming)
   wEl.classList.toggle('cold',!th.warming&&th.warmth<45&&th.warmth>=20)
   wEl.classList.toggle('freezing',!th.warming&&th.warmth<20)
   const n=g.camp.needs
   vitals({hunger:{value:n.hunger},thirst:{value:n.thirst},warmth:{value:th.warmth,rising:th.warming,cold:th.warmth<20},
    energy:{value:n.energy,rising:n.resting&&n.energy<99.5},hygiene:{value:n.hygiene}})
   placeVitals()
   const frost=th.warmth<35?Math.min(1,(35-th.warmth)/35):0
   el('frostOverlay').style.opacity=frost.toFixed(3)
  }
  const canAccessTrunk=()=>!!g.walker&&g.camp.isNearTrunk(g.walker.feet(),g.chassis)
  const syncCampHud=()=>{
   const inv=g.camp.inventory
   const mEl=el('invMatches'),wEl=el('invWood'),tEl=el('invMetal')
   mEl.querySelector('strong')!.textContent=inv.matches?'':g.camp.matchesInTrunk?'bagaj':'yok'
   mEl.classList.toggle('ready',inv.matches)
   wEl.querySelector('strong')!.textContent=String(inv.wood)
   wEl.classList.toggle('ready',inv.wood>=CAMP_COST.wood)
   tEl.querySelector('strong')!.textContent=String(inv.metal)
   tEl.classList.toggle('ready',inv.metal>=CAMP_COST.metal)
   el('buildFire').classList.toggle('ready',inv.wood>=CAMP_COST.wood)
   el('buildTent').classList.toggle('ready',inv.metal>=CAMP_COST.metal)
   // Only what can be done now shows: build with the material, eat/drink with something to.
   const bp=g.camp.backpack
   el('buildFire').classList.toggle('unavailable',inv.wood<CAMP_COST.wood)
   el('buildTent').classList.toggle('unavailable',inv.metal<CAMP_COST.metal)
   el('eatBtn').classList.toggle('unavailable',!bp.count('fruit')&&!bp.count('cookedFish'))
   el('drinkBtn').classList.toggle('unavailable',!bp.count('water'))
   const tb=el('torchBtn')
   tb.classList.toggle('unavailable',!bp.count('flashlight'))
   tb.classList.toggle('ready',g.camp.torchOn)
   tb.querySelector('b')!.textContent=`${Math.ceil(g.camp.torchCharge)}%`
   tb.title=`El feneri · pil %${Math.ceil(g.camp.torchCharge)} · yedek ${bp.count('battery')}`
   syncThermal()
   if(invOpen)renderInventory()
  }
  const renderInventory=()=>{
   const bag=g.camp.backpack,trunk=g.camp.trunk
   const trunkReady=canAccessTrunk()
   el('bagStats').textContent=`${bag.usedSlots()} / ${bag.capacity} yuva · ${bag.totalWeight()} kg`
   el('trunkStats').textContent=`${trunk.usedSlots()} / ${trunk.capacity} yuva · ${trunk.totalWeight()} kg`
   el('trunkBox').classList.toggle('locked',!trunkReady)
   el('trunkState').hidden=trunkReady
   el('invHint').textContent=trunkReady
    ?'Bagaj açık · Aktarmak için yuvaya tıkla (Shift+Tık: tüm yığın)'
    :'Bagaja eşya koymak veya almak için aracın arkasına geçip bagajı [E] ile aç'

   const bagGrid=el('bagGrid')
   bagGrid.replaceChildren(...bag.slots.map((slot,idx)=>{
    const btn=document.createElement('button')
    btn.type='button'
    btn.className='invSlot'+(slot?' filled':' empty')+(slot&&trunkReady?' interactive':'')
    if(slot){
     const def=ITEMS[slot.id]
     btn.title=trunkReady?`${def.name} (${slot.qty}/${def.maxStack}) · Tıkla: 1 bagaja koy · Shift+Tık: tümünü koy`:`${def.name} · ${def.desc}`
     btn.innerHTML=`<span class="slotIcon">${def.icon}</span><span class="slotName">${def.short}</span><span class="slotQty">×${slot.qty}</span>`
     if(trunkReady){
      btn.addEventListener('click',e=>{
       const res=g.camp.storeSlotInTrunk(idx,e.shiftKey?undefined:1)
       prompt(res.message,2);syncCampHud()
      })
     }
    }
    return btn
   }))

   const trunkGrid=el('trunkGrid')
   trunkGrid.replaceChildren(...trunk.slots.map((slot,idx)=>{
    const btn=document.createElement('button')
    btn.type='button'
    btn.className='invSlot'+(slot?' filled':' empty')+(slot&&trunkReady?' interactive':'')
    if(slot){
     const def=ITEMS[slot.id]
     btn.title=trunkReady?`${def.name} (${slot.qty}/${def.maxStack}) · Tıkla: 1 çantaya al · Shift+Tık: tümünü al`:`${def.name} (Bagajda)`
     btn.innerHTML=`<span class="slotIcon">${def.icon}</span><span class="slotName">${def.short}</span><span class="slotQty">×${slot.qty}</span>`
     if(trunkReady){
      btn.addEventListener('click',e=>{
       const res=g.camp.takeSlotFromTrunk(idx,e.shiftKey?undefined:1)
       prompt(res.message,2);syncCampHud()
      })
     }
    }
    return btn
   }))

   const craftFire=el('invCraftFire') as HTMLButtonElement
   const craftTent=el('invCraftTent') as HTMLButtonElement
   const storeAll=el('invStoreAll') as HTMLButtonElement
   const takeAll=el('invTakeAll') as HTMLButtonElement
   craftFire.disabled=!g.walker||bag.count('wood')<CAMP_COST.wood
   craftTent.disabled=!g.walker||bag.count('metal')<CAMP_COST.metal
   storeAll.disabled=!trunkReady||bag.usedSlots()===0
   takeAll.disabled=!trunkReady||trunk.usedSlots()===0
  }
  const modalOpen=()=>invOpen||jobsOpen||sleepPickerTent!==null
  // --- Freight: job board and HUD card ---
  const money=(n:number)=>n.toLocaleString('tr-TR')+' ₺'
  const km=(m:number)=>m<950?Math.round(m/10)*10+' m':(m/1000).toFixed(1)+' km'
  const mins=(s:number)=>{const m=Math.floor(s/60);return m+':'+String(Math.floor(s%60)).padStart(2,'0')}
  const renderJobs=()=>{
   const f=g.freight,job=f.active
   el('jobStats').textContent=`Kasa ${money(f.money)} · ${f.deliveries} teslimat`
   const card=(html:string,cls='')=>{const d=document.createElement('div');d.className='jobCard'+cls;d.innerHTML=html;return d}
   const active=el('jobActive')
   active.replaceChildren()
   if(job){
    const c=card(`<div><strong>${job.from.name} → ${job.to.name}${job.express?'<span class="tag">EKSPRES</span>':''}</strong><small>${job.logs} tomruk · ${km(job.distance)} · hedef süre ${mins(job.par)} · ${f.cargo?'yük %'+Math.round(f.cargo.condition)+' · şu an '+money(f.quote()):'yüklenmedi'}</small></div>`,' current')
    const b=document.createElement('button');b.type='button';b.className='danger';b.textContent='İşi bırak'
    b.addEventListener('click',()=>{const r=f.abandon();prompt(r.message,2.5);renderJobs()})
    c.append(b)
    active.append(Object.assign(document.createElement('div'),{className:'jobSection',textContent:'AKTİF İŞ'}),c)
   }
   const offers=el('jobOffers')
   offers.replaceChildren(Object.assign(document.createElement('div'),{className:'jobSection',textContent:'TEKLİFLER'}),...f.offers.map(o=>{
    const c=card(`<div><strong>${o.from.name} → ${o.to.name}${o.express?'<span class="tag">EKSPRES</span>':''}</strong><small>${o.logs} tomruk · ${km(o.distance)} · hedef süre ${mins(o.par)}</small></div><b>${money(o.pay)}</b>`)
    const b=document.createElement('button');b.type='button';b.textContent='Kabul et';b.disabled=!!job
    b.addEventListener('click',()=>{const r=f.accept(o.id);prompt(r.message,3);if(r.ok)setJobsOpen(false);else renderJobs()})
    c.append(b);return c
   }))
   // Land: plots for sale and the player's own, with what each still needs.
   const me=g.walker?g.walker.feet():g.chassis.translation()
   const dir=(x:number,z:number)=>['K','KD','D','GD','G','GB','B','KB'][Math.round(((Math.atan2(x-me.x,z-me.z)*180/Math.PI+360)%360)/45)%8]
   offers.append(Object.assign(document.createElement('div'),{className:'jobSection',
    textContent:`ARSALAR · ${CABIN.name.toUpperCase()}: usta ${money(CABIN.fee)} + ${CABIN.wood} odun + ${CABIN.metal} metal`}),
    ...[...g.land.plots].sort((a,b)=>Number(b.state.owned)-Number(a.state.owned)||Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z)).map(pl=>{
     const st=pl.state,d=Math.hypot(pl.x-me.x,pl.z-me.z)
     const status=!st.owned?'satılık':st.stage>=FINISHED?'evin hazır':st.stage>0?'inşaat sürüyor':`malzeme ${st.wood}/${CABIN.wood} odun · ${st.metal}/${CABIN.metal} metal`
     return card(`<div><strong>${pl.name}${st.owned?'<span class="tag">SENİN</span>':''}</strong><small>${km(d)} ${dir(pl.x,pl.z)} · ${status}</small></div>${st.owned?'':`<b>${money(pl.price)}</b>`}`)
    }))
  }
  const setJobsOpen=(open:boolean)=>{
   if(sleeping)return
   if(open){setInventoryOpen(false);closeSleepPicker()}
   jobsOpen=open
   el('jobModal').hidden=!open
   if(open){
    input.clear();mobile?.clear()
    if(document.pointerLockElement)document.exitPointerLock()
    renderJobs()
   }
  }
  const syncJobs=(actor:{x:number,z:number},fx:number,fz:number)=>{
   const f=g.freight,job=f.active,stop=f.target,hud=el('jobHud')
   el('jobMoney').textContent=money(f.money)
   hud.classList.toggle('active',!!job)
   hud.classList.toggle('loaded',!!f.cargo)
   el('jobProgressBar').hidden=f.progress<=0
   ;(el('jobProgress') as HTMLElement).style.width=Math.round(f.progress*100)+'%'
   el('jobCondRow').hidden=!f.cargo
   if(f.cargo){
    const c=Math.round(f.cargo.condition)
    ;(el('jobCond') as HTMLElement).style.width=c+'%'
    el('jobCondVal').textContent=c+'%'
    el('jobCondRow').classList.toggle('hurt',c<60)
   }
   hud.hidden=!job||!stop
   if(!job||!stop){
    el('jobTitle').textContent='KERESTE TAŞIMA'
    el('jobLine').textContent='İş yok'
    el('jobMeta').textContent='J · İş panosunu aç'
    el('jobArrow').style.transform=''
    return
   }
   const tx=stop.x-actor.x,tz=stop.z-actor.z,d=Math.hypot(tx,tz)
   // Bearing on screen: + is to the right of the way the truck (or walker) faces.
   const right=-fz*tx+fx*tz,ahead=fx*tx+fz*tz
   el('jobArrow').style.transform=`rotate(${Math.atan2(right,ahead)}rad)`
   el('jobTitle').textContent=(job.express?'EKSPRES · ':'')+(f.cargo?'TESLİMAT':'YÜKLEME')
   el('jobLine').textContent=(f.cargo?'Depo: ':'Kesim: ')+stop.name
   const inside=d<stop.radius
   el('jobMeta').textContent=f.progress>0?(f.cargo?'Boşaltılıyor… ':'Yükleniyor… ')+Math.round(f.progress*100)+'%'
    :inside?(g.walker?'Araca bin ve dur':'Işığın içinde dur')
    :`${km(d)} · ${job.logs} tomruk${f.cargo?' · '+mins(f.elapsed)+' / '+mins(job.par):''}`
   if(jobsOpen)renderJobs()
  }
  const setInventoryOpen=(open:boolean)=>{
   if(sleeping)return
   if(open)closeSleepPicker()
   invOpen=open
   el('invModal').hidden=!open
   if(open){
    input.clear();mobile?.clear()
    if(document.pointerLockElement)document.exitPointerLock()
    renderInventory()
   }
  }
  const phaseForHour=(h:number)=>{
   if(h<5||h>=21)return {label:'Gece',icon:'☽'}
   if(h<7)return {label:'Şafak',icon:'◐'}
   if(h<11.5)return {label:'Sabah',icon:'☀'}
   if(h<16)return {label:'Öğle',icon:'☀'}
   if(h<18.5)return {label:'Akşamüstü',icon:'☀'}
   if(h<20.25)return {label:'Gün batımı',icon:'◐'}
   return {label:'Alacakaranlık',icon:'◐'}
  }
  const renderSleepPicker=()=>{
   const st=g.time.state()
   el('sleepNow').textContent=`Şu an: Gün ${st.day} · ${st.timeText} · ${st.phase}`
   let wakeMin=0,wakeDay=st.day,hoursSlept=8
   if(sleepPlan.mode==='until'){
    const targetMin=((sleepPlan.targetHour%24)+24)%24*60
    let delta=targetMin-g.time.minutes
    if(delta<=15){delta+=1440;wakeDay++}
    wakeMin=targetMin
    hoursSlept=Math.round((delta/60)*10)/10
   }else{
    const total=g.time.minutes+sleepPlan.hours*60
    wakeDay=st.day+Math.floor(total/1440)
    wakeMin=total%1440
    hoursSlept=sleepPlan.hours
   }
   const wh=Math.floor(wakeMin/60)%24,wm=Math.floor(wakeMin)%60
   const ph=phaseForHour(wakeMin/60)
   el('sleepWakeIcon').textContent=ph.icon
   el('sleepWakeTime').textContent=`${String(wh).padStart(2,'0')}:${String(wm).padStart(2,'0')}`
   el('sleepWakeMeta').textContent=`Gün ${wakeDay} · ${ph.label} · ${hoursSlept} saat uyku`
   const slider=el('sleepHours') as HTMLInputElement
   const sliderVal=Math.max(1,Math.min(23,Math.round(hoursSlept)))
   slider.value=String(sliderVal)
   el('sleepHoursLabel').textContent=`${sliderVal} saat`
   for(const btn of document.querySelectorAll<HTMLButtonElement>('#sleepModal [data-wake]')){
    btn.classList.toggle('selected',sleepPlan.mode==='until'&&Number(btn.dataset.wake)===sleepPlan.targetHour)
   }
  }
  const openSleepPicker=(tentId:string)=>{
   if(sleeping)return
   setInventoryOpen(false)
   sleepPickerTent=tentId
   el('sleepTitle').textContent=tentId.startsWith('plot-')?'KULÜBEDE UYU':'ÇADIRDA UYU'
   sleepPlan={mode:'until',targetHour:g.time.state().isNight||g.time.minutes>=18*60?7:23}
   input.clear();mobile?.clear()
   if(document.pointerLockElement)document.exitPointerLock()
   el('sleepModal').hidden=false
   renderSleepPicker()
  }
  const closeSleepPicker=()=>{
   sleepPickerTent=null
   el('sleepModal').hidden=true
  }
  const beginSleep=(tentId:string,plan:{mode:'hours',hours:number}|{mode:'until',targetHour:number})=>{
   if(sleeping)return
   closeSleepPicker()
   sleeping=true
   setInventoryOpen(false)
   input.clear()
   const fade=el('sleepFade')
   const inCabin=tentId.startsWith('plot-')
   el('sleepText').textContent=inCabin?'Kulübede uyunuyor…':'Çadırda uyunuyor…'
   el('sleepFade').querySelector('.sleepIcon')!.textContent=inCabin?'🛖':'⛺'
   el('sleepSub').textContent=plan.mode==='hours'?`${plan.hours} saat dinleniliyor`:`${String(plan.targetHour).padStart(2,'0')}:00'a kadar dinleniliyor`
   fade.hidden=false
   requestAnimationFrame(()=>fade.classList.add('active'))
   sleepTimers.push(window.setTimeout(()=>{
    if(disposed)return
    const tent=g.camp.tents.find(t=>t.id===tentId)
    const cabin=g.land.plots.find(p=>p.id===tentId&&p.state.stage>=FINISHED)
    const hadWarmFire=!!tent&&g.camp.fires.some(f=>f.lit&&f.fuel>0&&Math.hypot(tent.x-f.x,tent.z-f.z)<=10)
    const res=cabin?g.camp.sleep(g.time,plan):g.camp.sleepInTent(tentId,g.time,plan)
    // A cabin's stove keeps the night out.
    if(res.ok&&cabin)g.thermal.warmth=100
    else if(res.ok&&tent){
     if(hadWarmFire)g.thermal.warmth=100
     else g.thermal.restInTent(tent,g.camp.fires)
    }
    syncClock();syncThermal()
    if(res.ok&&res.result){
     g.camp.needs.slept(res.result.hoursSlept)
     el('sleepText').textContent=`Gün ${res.result.day} · ${res.result.timeText}`
     el('sleepSub').textContent=`${res.result.hoursSlept} saat uyudun · ${g.time.phase()}`
    }
    sleepTimers.push(window.setTimeout(()=>{
     if(disposed)return
     fade.classList.remove('active')
     sleepTimers.push(window.setTimeout(()=>{
      if(disposed)return
      fade.hidden=true
      sleeping=false
      prompt(res.message,3.2)
     },460))
    },650))
   },520))
  }
  const onFootAct=(code:string)=>{
   if(paused||sleeping||!g.walker)return
   if(code==='KeyG'){
    const near=!canAccessTrunk()&&!modalOpen()?g.camp.findTarget(g.walker.eye(),pov.yaw,pov.pitch,g.chassis):null
    const washed=near?g.camp.wash(near):null
    if(washed){prompt(washed,2.4);syncCampHud();return}
    if(canAccessTrunk()){
     setInventoryOpen(!invOpen)
    }else if(!g.camp.trunkOpen&&Math.hypot(g.walker.feet().x-g.camp.trunkPoint(g.chassis).x,g.walker.feet().z-g.camp.trunkPoint(g.chassis).z)<3.2){
     g.camp.trunkOpen=true;g.camp.trunkTarget=1
     setInventoryOpen(true)
    }else{
     prompt('Bagaj deposu için aracın arkasına yaklaş ve bagajı aç',2.2)
    }
    return
   }
   if(modalOpen())return
   if(code==='KeyE'){
    const target=g.camp.findTarget(g.walker.eye(),pov.yaw,pov.pitch,g.chassis)
    if(target?.kind==='tent'){
     openSleepPicker(target.tent.id)
     return
    }
    if(target?.kind==='plot'){
     const p=target.plot,act=g.land.action(p)
     if(p.state.stage>=FINISHED){openSleepPicker(p.id);return}
     const res=act==='buy'?g.land.buy(p.id):act==='deposit'?g.land.deposit(p.id,g.camp.backpack):act==='build'?g.land.build(p.id):null
     if(res){prompt(res.message,3);syncCampHud();if(res.ok)progressSave.flush()}
     return
    }
    const msg=g.camp.interact(target,performance.now()/1000)
    if(msg){prompt(msg,2.2);syncCampHud()}
   }else if(code==='KeyX'){
    const target=g.camp.findTarget(g.walker.eye(),pov.yaw,pov.pitch,g.chassis)
    if(target?.kind==='tent'){
     const res=g.camp.packTent(target.tent.id)
     prompt(res.message,2.5);syncCampHud()
    }else if(target?.kind==='fire'){
     const res=g.camp.stokeFire(target.fire.id)
     prompt(res.message,2.3);syncCampHud()
    }else{
     const msg=g.camp.alt(target)
     if(msg){prompt(msg,2.4);syncCampHud()}
    }
   }else if(code==='KeyL'){
    const m=g.camp.toggleTorch();if(m)prompt(m,2.4);syncCampHud()
   }else if(code==='Digit3'||code==='Numpad3'){
    prompt(g.camp.eat(),2.4);syncCampHud()
   }else if(code==='Digit4'||code==='Numpad4'){
    prompt(g.camp.drink(),2.4);syncCampHud()
   }else if(code==='Digit1'||code==='Numpad1'){
    const res=g.camp.buildFire(g.walker.feet(),pov.yaw,g.chassis)
    prompt(res.message,2.3);syncCampHud()
   }else if(code==='Digit2'||code==='Numpad2'){
    const res=g.camp.buildTent(g.walker.feet(),pov.yaw,g.chassis)
    prompt(res.message,2.3);syncCampHud()
   }
  }
  const firstPerson=()=>!!g.walker||mode===1
  const label=()=>{el('cameraName').textContent=g.walker?'Yaya':labels[mode]}
  const close=()=>{
   if(g.walker)return
   mode=mode===3?0:3
   label()
  }
  const toggle=()=>{if(!paused&&!g.walker&&!modalOpen())g.ignition.pending=true}
  const toggleHandbrake=()=>{if(!paused&&!g.walker&&!modalOpen())gearbox(g,'KeyP',prompt)}
  const seat=()=>{
   if(paused||sleeping)return
   if(invOpen)setInventoryOpen(false)
   if(sleepPickerTent)closeSleepPicker()
   if(!g.walker){
    const s=g.chassis.linvel()
    if(Math.hypot(s.x,s.y,s.z)>Game.seat.exitSpeed){prompt('İnmek için aracı durdur',1.6);return}
   }else if(!g.near()){prompt('Araca binmek için kapıya yaklaş',1.6);return}
   g.seatPending=true
  }
  // One path for keyboard and gamepad commands.
  const press=(code:string)=>{
   if(modalOpen()||sleeping)return
   input.actions|=keys[code]??0
   if(code==='KeyI')toggle()
   if(code==='KeyV')close()
   if(code==='KeyF')seat()
   if(g.walker)onFootAct(code)
   else gearbox(g,code,prompt)
  }
  // Gamepad layout (standard mapping):
  //  RT gas · LT brake/reverse · left stick steer / walk · right stick look · B brake
  //  A winch in (on foot: jump) · X winch out · Y get in/out · LB/RB shift down/up
  //  D-pad ↑ ignition ↓ winch hook ← range → diff lock · L3 ATC (on foot: run) · R3 near camera
  //  View: tap camera, hold 1 s recover · Menu auto/manual · Home map
  const padMap:Record<number,string>={3:'KeyF',4:'KeyQ',5:'KeyE',9:'KeyG',10:'KeyX',11:'KeyV',12:'KeyI',13:'KeyB',14:'KeyH',15:'KeyL',16:'KeyM'}
  let viewHeld=-1,lastVy=0
  const gamepad=(tick:number)=>{
   const pad=input.pad
   if(!pad.connected||modalOpen()||sleeping)return
   for(const i of pad.pressed){
    if(i===8){viewHeld=0;continue}
    if(g.walker){
     if(i===2){onFootAct('KeyE');continue}
     if(i===4){onFootAct('Digit1');continue}
     if(i===5){onFootAct('Digit2');continue}
     if(i===10){onFootAct('KeyX');continue}
     if(i===9){setInventoryOpen(!invOpen);continue}
     if([0,13,14,15].includes(i))continue
    }
    if(padMap[i])press(padMap[i])
   }
   if(viewHeld>=0){
    viewHeld+=1/60
    if(viewHeld>1){press('KeyR');viewHeld=-1;input.rumble(.6,0,200)}
    else if(pad.released.includes(8)){press('KeyC');viewHeld=-1}
   }
   const [,,rx,ry]=pad.axes
   if(rx||ry)turn(rx*14,ry*10,look.mouse*1.6)
   if(tick%6===0&&!g.walker){
    const vy=g.chassis.linvel().y,jolt=Math.abs(vy-lastVy)/4;lastVy=vy
    const spin=Math.max(0,...g.drive.wheels.map(w=>w.contact&&Math.abs(w.omega*.4)>1.2?Math.abs(w.slip)-.2:0))
    input.rumble(jolt+g.winch.tension/42000*.25,spin*.5,110)
   }
  }
  window.addEventListener('gamepadconnected',e=>{
   prompt('Kumanda bağlandı · RT gaz · LT fren · Y in/bin · View basılı tut: kurtar',4)
   el('help').innerHTML=padHelp
   void e
  },options)
  window.addEventListener('gamepaddisconnected',()=>{prompt('Kumanda ayrıldı',2);el('help').innerHTML=g.walker?walkHelp:driveHelp},options)
  el('ignition').addEventListener('click',toggle,options)
  el('handbrake').addEventListener('click',toggleHandbrake,options)
  el('closeCam').addEventListener('click',close,options)
  el('seat').addEventListener('click',seat,options)
  el('buildFire').addEventListener('click',()=>onFootAct('Digit1'),options)
  el('buildTent').addEventListener('click',()=>onFootAct('Digit2'),options)
  el('torchBtn').addEventListener('click',()=>onFootAct('KeyL'),options)
  el('eatBtn').addEventListener('click',()=>onFootAct('Digit3'),options)
  el('drinkBtn').addEventListener('click',()=>onFootAct('Digit4'),options)
  el('openInv').addEventListener('click',()=>setInventoryOpen(!invOpen),options)
  el('closeInv').addEventListener('click',()=>setInventoryOpen(false),options)
  el('openJobs').addEventListener('click',()=>setJobsOpen(!jobsOpen),options)
  el('jobHud').addEventListener('click',()=>setJobsOpen(true),options)
  el('closeJobs').addEventListener('click',()=>setJobsOpen(false),options)
  el('jobModal').addEventListener('click',e=>{if(e.target===el('jobModal'))setJobsOpen(false)},options)
  el('invModal').addEventListener('click',e=>{if(e.target===el('invModal'))setInventoryOpen(false)},options)
  el('closeSleep').addEventListener('click',closeSleepPicker,options)
  el('cancelSleep').addEventListener('click',closeSleepPicker,options)
  el('sleepModal').addEventListener('click',e=>{if(e.target===el('sleepModal'))closeSleepPicker()},options)
  for(const btn of document.querySelectorAll<HTMLButtonElement>('#sleepModal [data-wake]')){
   btn.addEventListener('click',()=>{
    sleepPlan={mode:'until',targetHour:Number(btn.dataset.wake)}
    renderSleepPicker()
   },options)
  }
  el('sleepHours').addEventListener('input',e=>{
   sleepPlan={mode:'hours',hours:Number((e.target as HTMLInputElement).value)}
   renderSleepPicker()
  },options)
  el('confirmSleep').addEventListener('click',()=>{
   if(sleepPickerTent)beginSleep(sleepPickerTent,sleepPlan)
  },options)
  el('invCraftFire').addEventListener('click',()=>{
   if(!g.walker)return
   setInventoryOpen(false)
   const res=g.camp.buildFire(g.walker.feet(),pov.yaw,g.chassis)
   prompt(res.message,2.3);syncCampHud()
  },options)
  el('invCraftTent').addEventListener('click',()=>{
   if(!g.walker)return
   setInventoryOpen(false)
   const res=g.camp.buildTent(g.walker.feet(),pov.yaw,g.chassis)
   prompt(res.message,2.3);syncCampHud()
  },options)
  el('invStoreAll').addEventListener('click',()=>{
   if(!canAccessTrunk())return
   const res=g.camp.storeAllInTrunk()
   prompt(res.message,2);syncCampHud()
  },options)
  el('invTakeAll').addEventListener('click',()=>{
   if(!canAccessTrunk())return
   const res=g.camp.takeAllFromTrunk()
   prompt(res.message,2);syncCampHud()
  },options)
  const turn=(dx:number,dy:number,k:number)=>{
   if(!firstPerson()||modalOpen()||sleeping)return
   pov.yaw-=dx*k;pov.pitch-=dy*k;idle=0
   if(g.walker)pov.pitch=Math.max(-look.walkPitch,Math.min(look.walkPitch,pov.pitch))
   else{
    pov.yaw=Math.max(-look.cabinYaw,Math.min(look.cabinYaw,pov.yaw))
    pov.pitch=Math.max(look.cabinDown,Math.min(look.cabinUp,pov.pitch))
   }
  }
  mobile=createMobileControls(input,{
   press,
   toggleInventory:()=>setInventoryOpen(!invOpen),
   toggleHandbrake,
   toggleIgnition:toggle,
   toggleSeat:seat
  },options)
  v.canvas.addEventListener('click',()=>{
   if(!mobile?.active&&firstPerson()&&!modalOpen()&&!sleeping&&document.pointerLockElement!==v.canvas)v.canvas.requestPointerLock?.()?.catch?.(()=>{})
  },options)
  document.addEventListener('mousemove',e=>{
   if(document.pointerLockElement===v.canvas)turn(e.movementX,e.movementY,look.mouse)
  },options)
  // Drag to look works without pointer lock and on multi-touch screens.
  let drag:{id:number,x:number,y:number}|undefined
  v.canvas.addEventListener('pointerdown',e=>{if(!drag&&!modalOpen()&&!sleeping&&document.pointerLockElement!==v.canvas)drag={id:e.pointerId,x:e.clientX,y:e.clientY}},options)
  v.canvas.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return
   turn(e.clientX-drag.x,e.clientY-drag.y,look.drag)
   drag.x=e.clientX;drag.y=e.clientY
  },options)
  for(const name of ['pointerup','pointercancel'] as const)v.canvas.addEventListener(name,e=>{if(drag&&drag.id===e.pointerId)drag=undefined},options)
  let sound:((mode:number,dt:number)=>void)|undefined
  let remoteSound:((list:import('./net/online.ts').Remote[])=>void)|undefined
  import('./client/audioLocal.ts').then(({localAudio})=>{
   if(disposed)return
   const a=localAudio(g,v.cam,events.signal)
   sound=a;remoteSound=list=>{try{a.remote(list)}catch(error){console.warn(error);remoteSound=undefined}}
  }).catch(console.warn)
  const drawMap=createMap(el,g.terrain.sites,g.camp,g.freight)
  // Online: sign-in, other players' trucks and engines. Loaded after the valley so a
  // missing or slow server never holds up single-player.
  let net:import('./client/account.ts').Account|undefined
  let others:ReturnType<typeof import('./client/remoteView.ts').remoteView>|undefined
  const status=()=>net?.label()??'Yerel · '+v.mode
  const showStatus=()=>{
   if(!paused)el('status').textContent=status()
   const t=el('titleAccount');t.hidden=!net?.available
   t.textContent=net?.name?net.name+' · çevrimiçi':'Google ile giriş yap'
  }
  Promise.all([import('./client/account.ts'),import('./client/remoteView.ts')]).then(([{account},{remoteView}])=>{
   if(disposed)return
   net=account(showStatus,prompt,session=>void progressSave.session(session))
   others=remoteView(v.scene,v.renderer)
   const chip=el('status').parentElement!
   chip.classList.add('account');chip.title='Hesap ve çevrimiçi oyun'
   chip.addEventListener('click',()=>net?.open(),options)
   events.signal.addEventListener('abort',()=>{net?.dispose();others?.dispose()})
   showStatus()
  }).catch(console.warn)
  function pause(){
   paused=true
   if(document.pointerLockElement)document.exitPointerLock()
   input.clear();mobile?.clear()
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
   el('status').textContent=status()
   frameId=requestAnimationFrame(frame)
  }
  events.signal.addEventListener('abort',()=>{for(const id of sleepTimers)clearTimeout(id)})
  window.addEventListener('blur',pause,options)
  window.addEventListener('focus',resume,options)
  // Write the game before the tab hides or closes (mobile browsers may never come back).
  document.addEventListener('visibilitychange',()=>{if(document.hidden)progressSave.flush()},options)
  events.signal.addEventListener('abort',()=>{try{progressSave.flush()}catch{/* already disposed */}})
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume(),options)
  window.addEventListener('pagehide',e=>e.persisted?pause():stop(),options)
  window.addEventListener('pageshow',e=>{if(e.persisted)resume()},options)
  window.addEventListener('resize',()=>{try{v.resize()}catch(e){fail(e)}},options)
  v.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('WebGL context lost'))},options)
  window.addEventListener('keydown',e=>{
   if(paused||e.ctrlKey||e.metaKey||e.altKey)return
   if(e.code==='Tab'){
    e.preventDefault()
    if(!e.repeat)setInventoryOpen(!invOpen)
    return
   }
   if(e.code==='KeyJ'&&!sleeping&&g.freight.yards.length){
    e.preventDefault()
    if(!e.repeat)setJobsOpen(!jobsOpen)
    return
   }
   if(titleOpen)return
   if(e.code==='Escape'&&!modalOpen()){
    e.preventDefault()
    if(!e.repeat)setSettingsOpen(el('settings').hidden)
    return
   }
   if(e.code==='Escape'&&modalOpen()){
    e.preventDefault()
    if(jobsOpen)setJobsOpen(false)
    if(invOpen)setInventoryOpen(false)
    if(sleepPickerTent)closeSleepPicker()
    return
   }
   if(sleeping)return
   if(sleepPickerTent){
    if(!e.repeat&&e.code==='Enter'){e.preventDefault();beginSleep(sleepPickerTent,sleepPlan)}
    return
   }
   if(invOpen){
    if(!e.repeat&&e.code==='KeyG'&&g.walker)setInventoryOpen(false)
    return
   }
   if(jobsOpen)return
   if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
   if(!e.repeat&&e.code==='KeyU'&&!modalOpen())tuning?.open()
   if(!e.repeat&&e.code==='KeyI')toggle()
   if(!e.repeat&&e.code==='KeyV')close()
   if(!e.repeat&&e.code==='KeyK')quality()
   if(valley&&!e.repeat&&e.code==='KeyY'){
    const d=g.drive
    d.scenario=d.scenario==='dry'?'damp':d.scenario==='damp'?'wet':'dry'
    prompt(d.scenario==='dry'?'Kuru zemin':d.scenario==='wet'?'Yağmur · Islak zemin':'Nemli zemin',2)
   }
   if(!e.repeat&&e.code==='KeyF')seat()
   if(!e.repeat&&game){
    if(game.walker)onFootAct(e.code)
    else gearbox(game,e.code,prompt)
   }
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
  const lab=panel(g,options,()=>{input.clear();mobile?.clear()})
  // Settings: the controls list and the less frequent actions, out of the driving view.
  const quality=()=>{
   const q=cycleQuality();v.applyQuality()
   prompt('Görüntü kalitesi: '+q.label+' · çözünürlük 60 FPS için otomatik · görüş mesafesi bir sonraki açılışta',3.5)
  }
  // Day length, remembered on this device: game minutes per real second.
  const daySteps=[.6,1.2,2.4,4.8]
  try{const d=Number(localStorage.getItem('wildter.daySpeed'));if(daySteps.includes(d))g.time.minutesPerSec=d}catch{}
  const dayLabel=()=>{el('daySpeed').firstElementChild!.textContent=`Gün · ${Math.round(24/g.time.minutesPerSec)} dk`}
  dayLabel()
  el('daySpeed').addEventListener('click',()=>{
   const i=daySteps.indexOf(g.time.minutesPerSec)
   g.time.minutesPerSec=daySteps[(i+1)%daySteps.length]
   try{localStorage.setItem('wildter.daySpeed',String(g.time.minutesPerSec))}catch{}
   dayLabel()
   prompt(`Bir oyun günü artık ${Math.round(24/g.time.minutesPerSec)} gerçek dakika`,3)
  },options)
  const fpsLabel=()=>{el('fpsCap').firstElementChild!.textContent=`FPS sınırı · ${frameCap.fps}`}
  fpsLabel()
  el('atc').addEventListener('click',()=>{g.drive.tc=!g.drive.tc});
  el('fpsCap').addEventListener('click',()=>{
   const f=cycleFps();fpsLabel()
   prompt(f===30?'30 FPS · pil tasarrufu, daha az ısınma':'60 FPS · daha akıcı, daha çok pil',3)
  },options)
  const setSettingsOpen=(open:boolean)=>{
   el('settings').hidden=!open
   if(open&&mobile?.active){input.clear();mobile.clear()}
   if(open&&document.pointerLockElement)document.exitPointerLock()
  }
  if(mobile.active)el('settings').addEventListener('click',e=>{
   if((e.target as Element).closest('.tools button'))setSettingsOpen(false)
  },options)
  el('openSettings').addEventListener('click',()=>setSettingsOpen(el('settings').hidden),options)
  el('closeSettings').addEventListener('click',()=>setSettingsOpen(false),options)
  el('quality').addEventListener('click',quality,options)
  el('account').addEventListener('click',()=>net?.open(),options)
  el('titleAccount').addEventListener('click',()=>net?.open(),options)
  const tuning=valley?vehicleSetup(g,el('drivetrain'),events.signal):null
  const drawTrain=drivetrainHud(el('drivetrain') as HTMLCanvasElement)
  syncClock();syncThermal()
  let squared=0,frames=0,last=performance.now(),physics=0,steps=0,render=0,throttle=0
  let drawn=0,needsClock=0,needsWarned=''
  function frame(now:number){
   if(paused||disposed)return
   // Frame cap: skip whole frames (physics catches up on the next drawn one). Also halves a 120 Hz screen at 60.
   if(now-drawn<1000/frameCap.fps-4){frameId=requestAnimationFrame(frame);return}
   drawn=now
   try{
    const dt=Math.max(0,(now-prev)/1000)
    squared+=(dt*1000)**2
    prev=now
    clock.advance(dt,tick=>{
     input.poll()
     gamepad(tick)
     const command=modalOpen()||sleeping?{tick,throttle:0,steer:0,brake:1,actions:0}:input.read(tick),a=command.actions
     {const k=input.keys,shift=k.has('ShiftLeft')||k.has('ShiftRight'),b=input.pad.buttons
      g.winchWind=modalOpen()||sleeping?0:k.has('KeyZ')?(shift?-1:1):(b[0]??0)>.5?1:(b[2]??0)>.5?-1:0}
     if(a&Action.camera&&!g.walker){
      mode=mode===3?1:(mode+1)%3
      if(mode===1)pov.yaw=pov.pitch=0
      label()
     }
     if(a&Action.map){
      const map=el('minimap')
      map.hidden=!map.hidden
      el('toggleMap').setAttribute('aria-pressed',String(!map.hidden))
     }
     if(a&Action.debug)el('telemetry').hidden=!el('telemetry').hidden
     if(a&Action.reset){input.clear();mobile?.clear();command.throttle=command.steer=command.brake=0}
     throttle=command.throttle
     if(g.walker){
      if(modalOpen()||sleeping){
       g.walk={forward:0,strafe:0,run:false,jump:false,yaw:pov.yaw}
      }else{
       const k=input.keys,on=(...c:string[])=>c.some(x=>k.has(x)||[...input.pointers.values()].includes(x))
       pov.yaw+=(Number(on('ArrowLeft'))-Number(on('ArrowRight')))*look.keys/60
       g.walk={forward:Number(on('KeyW','ArrowUp'))-Number(on('KeyS','ArrowDown')),
        strafe:Number(on('KeyD'))-Number(on('KeyA')),run:on('ShiftLeft','ShiftRight'),jump:on('Space'),yaw:pov.yaw}
       if(mobile&&(mobile.walk.forward||mobile.walk.strafe)){
        g.walk.forward=mobile.walk.forward;g.walk.strafe=mobile.walk.strafe
        if(mobile.walk.run)g.walk.run=true
       }
       const [lx,ly]=input.pad.axes,b=input.pad.buttons
       if(lx||ly){g.walk.forward=-ly;g.walk.strafe=lx}
       if((b[10]??0)>.5||(b[7]??0)>.5)g.walk.run=true
       if((b[0]??0)>.5)g.walk.jump=true
       if(g.thermal.warmth<15||g.camp.needs.weak)g.walk.run=false
      }
     }
     const t=performance.now()
     g.step(command)
     physics+=performance.now()-t
     if(!!g.walker!==walking){
      if(mobile?.active){input.clear();mobile.clear()}
      walking=!!g.walker
      // Leaving: face the way the truck faces. Boarding: look ahead through the windscreen.
      pov.yaw=walking?g.walk.yaw:0;pov.pitch=0
      if(!walking&&mode!==1&&document.pointerLockElement)document.exitPointerLock()
      document.body.dataset.pov=walking?'walk':'drive'
      el('crosshair').hidden=!walking
      el('crosshair').classList.remove('active')
      el('campHud').hidden=!walking
      if(walking)syncCampHud()
      el('help').innerHTML=input.pad.connected?padHelp:walking?walkHelp:driveHelp
      label()
     }
     lab.record(command)
     steps++
    })
    for(const e of g.freight.events.splice(0))prompt(e.text,e.seconds)
    for(const m of g.camp.messages.splice(0)){prompt(m,2.6);syncCampHud()}
    // Needs: refresh the camp HUD now and then, and warn once when a meter runs low.
    if(g.walker&&(needsClock-=dt)<=0){
     needsClock=1;syncCampHud()
     const w=g.camp.needs.warning()
     if(w&&w!==needsWarned&&notice<=0)prompt(w,3)
     needsWarned=w
    }
    progressSave.step(dt)
    const t=performance.now()
    // Seated free look eases back to the road once the mouse rests and the truck rolls.
    idle+=dt
    const roll=g.chassis.linvel()
    if(!g.walker&&mode===1&&idle>look.recenter&&Math.hypot(roll.x,roll.z)>2){
     const k=Math.exp(-dt*2.5);pov.yaw*=k;pov.pitch*=k
    }
    if(notice>0&&(notice-=dt)<=0)prompt('')
    let targetLabel=''
    if(!g.walker||modalOpen()||sleeping)g.camp.focusPoint=null
    if(g.walker&&!modalOpen()&&!sleeping){
     const focusTarget=g.camp.findTarget(g.walker.eye(),pov.yaw,pov.pitch,g.chassis)
     targetLabel=focusTarget?.label??''
     el('crosshair').classList.toggle('active',!!focusTarget)
     if(notice<=0){
      const hint=focusTarget?focusTarget.label:g.near()?'[F] Araca bin':''
      if(hint!==lastHint){
       lastHint=hint
       el('prompt').innerHTML=keycaps(hint)
       el('prompt').hidden=!hint
      }
     }
    }
    mobile?.sync(g,targetLabel)
    if(net?.online){
     const o=net.online
     if(valley)o.soil=g.drive.ruts
     o.send(onlineState(g,pov.yaw))
     const list=o.remotes()
     others?.update(list,v.cam)
     remoteSound?.(list)
    }else if(others?.count)others.update([],v.cam)
    if(streamSoil){
     const p=g.walker?.feet()??g.chassis.translation()
     streamSoil(p.x,p.z,now)
    }
    v.draw(dt,mode,pov)
    drawTrain(g,now);tuning?.draw(now)
    {const actor=g.walker?g.walker.feet():g.chassis.translation()
     const heading=g.walker?{x:0,y:Math.sin(pov.yaw/2),z:0,w:Math.cos(pov.yaw/2)}:g.chassis.rotation()
     drawMap(actor,heading)}
    try{sound?.(mode,dt)}catch(error){console.warn(error);sound=undefined}
    render+=performance.now()-t
    frames++
    {const g=game!
     // Pedals: gas fill follows the ramped pedal; brake shows service brake and assist.
     const gas=Math.abs(g.drive.throttle),brk=Math.max(g.drive.brake,g.drive.hillActive?.5:0)
     ;(el('pedalGas').firstElementChild as HTMLElement).style.height=Math.round(gas*100)+'%'
     ;(el('pedalBrake').firstElementChild as HTMLElement).style.height=Math.round(brk*100)+'%'
     el('pedalGas').classList.toggle('reverse',g.drive.throttle<0)
     el('pedalPct').textContent=Math.round(gas*100)+'%'
    }
    if(now-last>=250){
     const p=g.chassis.translation(),q=g.chassis.rotation(),vel=g.chassis.linvel()
     const speed=Math.hypot(vel.x,vel.z)*3.6
     const actor=g.walker?g.walker.feet():p
     const heading=g.walker?{x:0,y:Math.sin(pov.yaw/2),z:0,w:Math.cos(pov.yaw/2)}:q
     const surface=surfaces[surfaceAt(actor.x,actor.z)]
     let active=0
     g.world.forEachActiveRigidBody(()=>active++)
     const contacts=g.contacts()
     contacts.forEach((c,i)=>el('wheels').children[i].classList.toggle('contact',c))
     el('speed').textContent=String(Math.round(g.walker?g.walker.speed*3.6:speed))
     el('ignition').firstElementChild!.textContent=({RUNNING:'Motoru durdur',OFF:'Çalıştır',FAILED:'Marş başarısız',CRANKING:'Marş…',CATCHING:'Ateşleme…',STOPPING:'Duruyor…'})[g.ignition.phase]
     el('gear').textContent=g.gear+(g.gear==='D'?g.drive.ratio:'')
     const tr=g.drive.train
     el('drive').textContent=(g.drive.range!=='2H'&&g.drive.center==='fwd'?'FWD':g.drive.range)+(tr.lockRear?tr.lockFront?' ⊕⊕':' ⊕':'')
     el('rpm').textContent=String(Math.round(g.drive.rpm/50)*50)
     ;(el('rpmBar') as HTMLElement).style.width=Math.min(100,g.drive.rpm/50)+'%'
     const spin=Math.max(...g.drive.wheels.map(w=>w.contact?Math.abs(w.slip):0))
     el('slip').textContent=String(Math.round(Math.min(1,spin)*100))
     el('atc').textContent=g.drive.tc?g.drive.tcActive?'ATC ●':'ATC':'ATC KAPALI'
     el('winch').textContent=g.winch.attached?Math.round(g.winch.tension/1000)+' kN':g.winch.broke?'KOPTU':'—'
     el('hold').hidden=!g.drive.hillActive
     el('pbrake').hidden=!g.drive.handbrake
     el('handbrake').classList.toggle('active',g.drive.handbrake)
     el('handbrake').firstElementChild!.textContent=g.drive.handbrake?'El freni: Çekili':'El freni'
     el('box').textContent=tr.mode==='auto'?'OTO':'MAN'
     el('surface').textContent=surface.label
     el('seat').firstElementChild!.textContent=g.walker?'Araca bin':'Araçtan in'
     syncClock();syncThermal()
     if(!g.walker&&notice<=0)prompt(g.ignition.phase==='OFF'?'Motor kapalı · çalıştırmak için I':'')
     {const h=heading;syncJobs(actor,2*(h.x*h.z+h.w*h.y),1-2*(h.x*h.x+h.y*h.y))}
     const m={rms:Math.sqrt(squared/frames),roll:g.telemetry().roll,lane:g.lane,mass:g.chassis.mass(),mode:v.mode,tick:clock.tick,active,frames,steps,render,physics,elapsed:now-last,
       x:p.x,z:p.z,speed,throttle,dropped:clock.dropped,backlog:clock.peakBacklog,resets:g.resets,foot:!!g.walker}
     el('stats').dataset.sample=JSON.stringify(m)
     if(!el('telemetry').hidden)el('stats').textContent=v.profiler.text()+'\n'+lab.format(m)
     squared=frames=steps=physics=render=0
     last=now
    }
    frameId=requestAnimationFrame(frame)
   }catch(e){fail(e)}
  }
  v.resize()
  progress(.55,'Arazi, orman ve araç dokuları yükleniyor.')
  if(valley){
   // Hold the loading screen until terrain, scenery and truck textures are in, so a slow
   // connection does not start the run on placeholder colours.
   await Promise.race([v.ready,new Promise(r=>setTimeout(r,45000))])
   if(disposed)return
   v.draw(0,mode,pov)
   progress(.85,'Işık ve gölgeler hazırlanıyor.')
   await Promise.race([v.warm(),new Promise(r=>setTimeout(r,20000))])
   if(disposed)return
  }
  v.draw(0,mode,pov)
  progress(1,'Hazır.')
  const enter=()=>{
   titleOpen=false
   delete document.body.dataset.title
   loading.hidden=true;loading.classList.remove('ready')
   resume()
  }
  if(!titleOpen){enter();return}
  // The valley is live behind the title screen; the drive starts on Oyna.
  loading.classList.add('ready')
  document.body.dataset.title='on'
  const play=el('play') as HTMLButtonElement
  play.disabled=false;play.textContent='Oyna';play.focus()
  play.onclick=()=>{play.onclick=null;enter()}
  resume()
 }catch(e){fail(e)}
}
void start()
