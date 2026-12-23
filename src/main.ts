import {FUEL} from './simulation/fuel.ts'
import type {Party} from './client/herdView.ts'
import {vehicleSetup} from './client/vehicleSetup.ts'
import {soilStore} from './client/soilStore.ts'
import R from '@dimforge/rapier3d-compat'
import {WebGLRenderer} from 'three'
import {useValley,valley} from './valley.ts'
import {choose,cycle as cycleQuality,frameCap,presets,quality as graphics,setFps,type PresetName} from './client/quality.ts'
import {createMenu,type Tab} from './client/menu.ts'
import {truckIcons} from './client/truckIcons.ts'
import {loud,rest,setLoud} from './client/audioControl.ts'
import {icons,itemIcons} from './client/icons.ts'
import {settle} from './simulation/save.ts'
import {saved,serverUrl} from './net/auth.ts'
import {MISFIRE} from './simulation/drivetrain.ts'
import {Game} from './simulation/game.ts'
import {CLEAR,groundOf} from './simulation/weather.ts'
import {CAMP_COST,GOODS,SHOP} from './simulation/camp.ts'
import {Saw} from './simulation/saw.ts'
import {FINISHED,CABIN} from './simulation/land.ts'
import {ITEMS,type InventoryItemId} from './simulation/inventory.ts'
import {FixedClock,FrameGate,InputState,Action} from './simulation/core.ts'
import {surfaceAt,surfaces,height} from './world.ts'
import {createView} from './client/view.ts'
import {createMap} from './client/map.ts'
import {drivetrainHud} from './client/drivetrainHud.ts'
import {createMobileControls,type MobileController} from './client/mobileControls.ts'
import {panel} from './client/panel.ts'
import {saves} from './client/saves.ts'
import {createVitals,iconize} from './client/vitals.ts'
import {createStoryHud} from './client/storyHud.ts'
import {createChopHud} from './client/chopHud.ts'
import {createFishHud} from './client/fishHud.ts'
import {guide} from './simulation/guide.ts'
import './style.css'

useValley(new URLSearchParams(location.search).get('world')!=='lab')
if(valley){
 document.title='Wildter · Çamlıgöl'
}
const el=(id:string)=>document.getElementById(id)!
const labels=['Takip','Kabin','Uzak','Yakın']
const look={mouse:.0022,drag:.0045,keys:2.2,cabinYaw:2.1,cabinUp:.7,cabinDown:-.9,walkPitch:1.45,recenter:1.6}
const driveKeys:[string,string][]=[['W A S D','Sürüş'],['Boşluk','Fren'],['P','El freni'],['I','Kontak'],['F','İn / bin'],['C','Kamera'],['V','Yakın kamera'],['G','Otomatik / manuel'],['Q E','Vites'],['H','2H / 4H / 4L'],['L','Diferansiyel kilidi'],['X','Çekiş kontrolü'],['B','Vinç bağla'],['Z','Vinç sar'],['R','Aracı kurtar'],['U','Araç ayarı'],['J','İşler'],['Tab','Çanta'],['Esc','Duraklat']]
const walkKeys:[string,string][]=[['W A S D','Yürü'],['Shift','Koş'],['Boşluk','Zıpla'],['E','Etkileşim'],['X','İkinci işlem'],['G','Bagaj / yıkan'],['1','Ateş kur'],['2','Çadır kur'],['3','Ye'],['4','Su iç'],['L','El feneri']]
const padKeys:[string,string][]=[['RT','Gaz'],['LT','Fren / geri'],['B','Fren'],['LB RB','Vites'],['Y','İn / bin'],['A X','Vinç sar / sal'],['↑ ↓','Kontak / vinç'],['← →','Çekiş / kilit'],['L3','Çekiş kontrolü'],['View','Kamera, basılı: kurtar'],['Menu','Duraklat']]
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
 else if(code==='KeyX'){g.drive.tc=!g.drive.tc;say(g.drive.tc?'Çekiş kontrolü açık (X)':'Çekiş kontrolü kapalı (X)',1.8)}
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
 const clock=new FixedClock(),gate=new FrameGate(),input=new InputState()
 let frameId=0,prev=0,mode=3,paused=false,disposed=false
 let game:Game|undefined,view:ReturnType<typeof createView>|undefined
 const phase=(s:string)=>document.body.dataset.phase=s
 phase('loading')
 // Main menu first; automated test browsers go straight in unless ?title=on.
 const titleParam=new URLSearchParams(location.search).get('title')
 let wanted=false
 let resumeGame=()=>{},startGame=()=>{wanted=true;menu.show('loading')}
 const useMenu=titleParam==='on'||!navigator.webdriver&&titleParam!=='off'
 el('telemetry').hidden=true
 el('minimap').hidden=false
 document.body.dataset.camera=labels[mode]
 el('crosshair').hidden=true
 el('crosshair').classList.remove('active')
 el('invModal').hidden=true
 el('sleepModal').hidden=true
 el('sleepFade').hidden=true
 el('sleepFade').classList.remove('active')
 el('prompt').hidden=true
 el('jobModal').hidden=true
 el('shopModal').hidden=true
 document.body.dataset.pov='drive'
 // Filled in once the game exists; the menu itself is up before anything is loaded.
 let net:import('./client/account.ts').Account|undefined
 let act={jobs:()=>{},recover:()=>{},leave:()=>{}}
 const tabs:Tab[]=[]
 const accountItem=(id:string)=>({id,text:()=>net?.name??'Giriş yap',act:()=>net?.open(),show:()=>!!net?.available})
 const menu=createMenu(el('menu'),[
  {id:'play',text:()=>'Oyuna başla',act:()=>startGame()},
  {...accountItem('titleAccount'),show:()=>!!net?.available&&!net.name},
  {id:'titleSettings',text:()=>'Ayarlar',act:()=>menu.push('settings')}
 ],[
  {id:'resume',text:()=>'Devam et',act:()=>resumeGame()},
  {id:'openJobs',text:()=>'İşler ve arsalar',act:()=>act.jobs(),show:()=>!!game?.freight.yards.length},
  {id:'recover',text:()=>'Aracı kurtar',act:()=>act.recover()},
  {id:'pauseSettings',text:()=>'Ayarlar',act:()=>menu.push('settings')},
  accountItem('account'),
  {id:'toMain',text:()=>'Ana menü',act:()=>act.leave()}
 ],tabs,()=>resumeGame(),events.signal)
 const progress=(k:number,text:string)=>menu.progress(k,text)
 progress(.05,'Fizik motoru')
 menu.show(useMenu?'main':'loading')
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
  menu.fail(()=>void start())
 }
 try{
  await ready
  if(disposed)return
  const g=game=new Game()
  const streamSoil=valley?soilStore(g.drive.ruts,events.signal):undefined
  const weather=new URLSearchParams(location.search).get('weather')
  // ?weather=rain|damp|dry|storm holds the sky still; without it the weather follows the clock.
  const hold=(kind:string)=>{
   g.skies=false;g.sky=kind==='storm'?{cloud:1,rain:1,wet:1,storm:1}:kind==='rain'?{cloud:1,rain:.72,wet:1,storm:0}:kind==='damp'?{cloud:.5,rain:0,wet:.45,storm:0}:{...CLEAR}
   g.drive.scenario=groundOf(g.sky)
  }
  if(valley){if(weather)hold(weather);else if(!navigator.webdriver||new URLSearchParams(location.search).has('sky'))g.skies=true}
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
  else if(valley)g.goHome(engineOn)
  // Standing on its wheels before anyone sees it, parked with the brake pulled.
  settle(g,!engineOn)
  el('jobHud').hidden=!g.freight.yards.length
  // A signed-in player's save is read while the valley loads, so the truck is in its place on entry.
  let saveRead=()=>{}
  const saveIn=new Promise<void>(done=>{saveRead=done;const s=serverUrl();if(!s||!saved(s))done()})
  progress(.2,'Arazi')
  await new Promise(done=>setTimeout(done,30))
  if(disposed)return
  const v=view=createView(g,el('game'))
  // Dev builds expose the live game for spot checks from the console and test scripts.
  if(import.meta.env.DEV)Object.assign(window,{__wildter:{game:g,view:v}})
  // Head direction for first-person views: world yaw on foot, relative to the cab when seated.
  let casting=false
  const pov={yaw:g.walker?g.walk.yaw:0,pitch:0}
  if(import.meta.env.DEV)Object.assign((window as unknown as {__wildter:object}).__wildter,{pov})
  let mobile:MobileController|undefined
  let idle=0,walking=false,notice=0,lastHint='',invOpen=false,jobsOpen=false,shopOpen=false,sleepPickerTent:string|null=null,sleeping=false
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
   const glyph=st.isNight?'moon':st.twilight>.35?'dusk':'sun'
   if(el('clockIcon').dataset.glyph!==glyph){el('clockIcon').dataset.glyph=glyph;el('clockIcon').innerHTML=icons[glyph]}
   el('clockTime').textContent=st.timeText
   el('clockMeta').textContent=`Gün ${st.day} · ${st.phase}`
  }
  iconize(document.body)
  // The rings sit just above the minimap, wherever the layout puts it.
  const compactHud=matchMedia('(pointer:coarse),(max-width:650px)').matches||document.body.classList.contains('mobile-ui')
  const placeVitals=()=>{
   const r=el('minimap').getBoundingClientRect(),v=el('vitals')
   if(!r.width){v.hidden=true;return}
   v.hidden=false
   // No room above (map at the top on phones): line them up to the right of the map.
   const above=compactHud?r.top-v.offsetHeight-8:r.bottom+9
   // No room above (map at the top on phones): under the clock, which sits under the map.
   const c=el('clock').getBoundingClientRect(),under=Math.max(r.bottom,c.bottom)+8
   if(!compactHud){v.style.left=`${r.left}px`;v.style.top=`${above}px`;return}
   v.style.left=`${r.left}px`;v.style.top=`${above<4?under:above}px`
  }
  const vitals=createVitals(el('vitals'))
  const syncThermal=()=>{
   const th=g.thermal.state()
   const n=g.camp.needs
   vitals({hunger:{value:n.hunger},thirst:{value:n.thirst},warmth:{value:th.warmth,rising:th.warming,cold:th.warmth<20},
    energy:{value:n.energy,rising:n.resting&&n.energy<99.5},hygiene:{value:n.hygiene}})
   placeVitals()
   const frost=th.warmth<35?Math.min(1,(35-th.warmth)/35):0
   el('frostOverlay').style.opacity=frost.toFixed(3)
  }
  const canAccessTrunk=()=>!!g.walker&&g.camp.isNearTrunk(g.walker.feet(),g.chassis)
  const syncCampHud=()=>{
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
     btn.innerHTML=`<span class="slotIcon">${itemIcons[slot.id]}</span><span class="slotName">${def.short}</span><span class="slotQty">×${slot.qty}</span>`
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
     btn.innerHTML=`<span class="slotIcon">${itemIcons[slot.id]}</span><span class="slotName">${def.short}</span><span class="slotQty">×${slot.qty}</span>`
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
   const storeAll=el('invStoreAll') as HTMLButtonElement
   const takeAll=el('invTakeAll') as HTMLButtonElement
   craftFire.disabled=!g.walker||Math.max(bag.count('wood'),bag.count('brush'))<CAMP_COST.wood
   storeAll.disabled=!trunkReady||bag.usedSlots()===0
   takeAll.disabled=!trunkReady||trunk.usedSlots()===0
  }
  // The strip: Tab, a number or a tap uses the thing; an open trunk within reach opens beside the bag instead.
  const useItem=(id:InventoryItemId)=>{
   if(sleeping)return
   const c=g.camp
   if(id==='can')prompt(c.drink(),2.4)
   else if(id==='fruit'||id==='cookedFish'||id==='smokedFish')prompt(c.eat(),2.4)
   else if(!g.walker)prompt(ITEMS[id].desc,2.6)
   else if(id==='flashlight')onFootAct('KeyL')
   else if((id==='brush'||id==='wood')&&c.backpack.count(id)>=CAMP_COST.wood&&!c.fires.some(f=>Math.hypot(f.x-g.walker!.feet().x,f.z-g.walker!.feet().z)<6))onFootAct('Digit1')
   else if(id==='chair'||id==='lantern'){const m=c.unpack(id);prompt(m.message,2.4);story.showStrip(false)}
   else prompt(ITEMS[id].desc,2.8)
   syncCampHud()
  }
  const story=createStoryHud(g,useItem,events.signal),chopHud=createChopHud(g,events.signal),fishHud=createFishHud(g,events.signal)
  const bagKey=()=>{
   if(sleeping)return
   if(invOpen||canAccessTrunk()){story.showStrip(false);setInventoryOpen(!invOpen);return}
   if(jobsOpen||shopOpen||sleepPickerTent)return
   const on=!story.strip
   if(on&&document.pointerLockElement)document.exitPointerLock()
   story.showStrip(on)
  }
  const modalOpen=()=>invOpen||jobsOpen||shopOpen||sleepPickerTent!==null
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
  // The market: what it sells, then what it takes. A thing one has only one of says so.
  const renderShop=()=>{
   el('shopMoney').textContent=`Kasa ${money(g.freight.money)}`
   const row=(id:InventoryItemId,note:string,label:string,off:boolean,act:()=>string)=>{
    const d=document.createElement('div');d.className='jobCard shopCard'
    d.innerHTML=`<i>${itemIcons[id]}</i><div><strong>${ITEMS[id].name}</strong><small>${note}</small></div>`
    const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=off
    b.addEventListener('click',()=>{prompt(act(),2.4);renderShop();syncCampHud()});d.append(b);return d
   }
   const section=(t:string)=>Object.assign(document.createElement('div'),{className:'jobSection',textContent:t}),c=g.camp
   el('shopList').replaceChildren(section('AL'),...GOODS.map(id=>row(id,ITEMS[id].desc,c.owned(id)?'Var':`${SHOP[id]} ₺`,c.owned(id)||g.freight.money<SHOP[id],()=>c.buy(id))),
    section('SAT'),...(['fish','smokedFish'] as const).map(id=>{const n=c.backpack.count(id);return row(id,n?`${n} adet · tanesi ${SHOP[id]} ₺`:`Tanesi ${SHOP[id]} ₺`,n?`+${n*SHOP[id]} ₺`:'Yok',!n,()=>c.sell(id))}))
  }
  const setShopOpen=(open:boolean)=>{
   if(sleeping)return
   if(open){setInventoryOpen(false);closeSleepPicker()}
   shopOpen=open;el('shopModal').hidden=!open
   if(!open)return
   input.clear();mobile?.clear();if(document.pointerLockElement)document.exitPointerLock();renderShop()
  }
  if(import.meta.env.DEV)Object.assign((window as unknown as {__wildter:object}).__wildter,{shop:setShopOpen})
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
    el('jobMeta').textContent=''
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
   if(h<5||h>=21)return {label:'Gece',icon:'moon' as const}
   if(h<7)return {label:'Şafak',icon:'dusk' as const}
   if(h<11.5)return {label:'Sabah',icon:'sun' as const}
   if(h<16)return {label:'Öğle',icon:'sun' as const}
   if(h<18.5)return {label:'Akşamüstü',icon:'sun' as const}
   if(h<20.25)return {label:'Gün batımı',icon:'dusk' as const}
   return {label:'Alacakaranlık',icon:'dusk' as const}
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
   el('sleepWakeIcon').innerHTML=icons[ph.icon]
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
   el('sleepTitle').textContent=tentId.startsWith('plot-')?'EVİNDE UYU':tentId==='shelter'?'BARINAKTA UYU':'ÇADIRDA UYU'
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
   el('sleepText').textContent=inCabin?'Evinde uyuyorsun…':tentId==='shelter'?'Barınakta uyuyorsun…':'Çadırda uyuyorsun…'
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
    if(res.ok&&cabin){g.thermal.warmth=100;g.story.tell('sleephome')}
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
   if(g.camp.work){if(code==='KeyE'||code==='Space')g.camp.strike();return}
   if(g.camp.line){if(code==='KeyX')g.camp.stow();return}
   // Nothing is built, lit or pitched in a boat.
   if(g.camp.aboard&&(code==='Digit1'||code==='Numpad1'))return
   if(code==='KeyE'){
    const target=g.camp.findTarget(g.walker.eye(),pov.yaw,pov.pitch,g.chassis)
    if(target?.kind==='tent'){
     openSleepPicker(target.tent.id)
     return
    }
    if(target?.kind==='board'){setJobsOpen(true);return}
    if(target?.kind==='shop'){setShopOpen(true);return}
    if(target?.kind==='seat'){g.sit(target.site);return}
    if(target?.kind==='hand'&&g.camp.hand?.id!=='oil_lantern'){const m=g.camp.putDown(g.walker.feet(),pov.yaw);if(m)prompt(m,2);return}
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
    if(target?.kind==='hand'||g.camp.hand?.id==='oil_lantern'&&!target){const m=g.camp.putDown(g.walker.feet(),pov.yaw);if(m)prompt(m,2);return}
    if(target?.kind==='tent'&&!target.tent.fixed){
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
   }
  }
  const firstPerson=()=>!!g.walker||mode===1
  const label=()=>{document.body.dataset.camera=g.walker?'Yaya':labels[mode]}
  const close=()=>{
   if(g.walker)return
   mode=mode===3?0:3
   label()
  }
  const toggle=()=>{if(!paused&&!g.walker&&!modalOpen())g.ignition.pending=true}
  const toggleHandbrake=()=>{if(!paused&&!g.walker&&!modalOpen())gearbox(g,'KeyP',prompt)}
  const seat=()=>{
   if(paused||sleeping)return
   if(g.camp.aboard){const m=g.camp.sail?.(null);if(m)prompt(m,1.8);return}
   if(g.walker?.seat){g.walker.seat=undefined;return}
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
  const padMap:Record<number,string>={3:'KeyF',4:'KeyQ',5:'KeyE',10:'KeyX',11:'KeyV',12:'KeyI',13:'KeyB',14:'KeyH',15:'KeyL',16:'KeyM'}
  let viewHeld=-1,lastVy=0,rumbled=0,felt=0
  const gamepad=(tick:number)=>{
   const pad=input.pad
   if(!pad.connected||modalOpen()||sleeping)return
   for(const i of pad.pressed){
    if(i===8){viewHeld=0;continue}
    if(i===9){openPause();continue}
    if(g.walker){
     if(i===2){onFootAct('KeyE');continue}
     if(i===4){onFootAct('Digit1');continue}
     if(i===5){story.showStrip(!story.strip);continue}
     if(i===16||i===12){story.showList(!story.list);continue}
     if(i===10){onFootAct('KeyX');continue}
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
   if(tick%6===0&&!g.walker&&tick>rumbled){
    const vy=g.chassis.linvel().y,jolt=Math.abs(vy-lastVy)/4;lastVy=vy
    const spin=Math.max(0,...g.drive.wheels.map(w=>w.contact&&Math.abs(w.omega*.4)>1.2?Math.abs(w.slip)-.2:0))
    input.rumble(jolt+g.winch.tension/42000*.25,spin*.5,110)
   }
  }
  window.addEventListener('gamepadconnected',e=>{
   prompt('Kumanda bağlandı · RT gaz · LT fren · Y in/bin · View basılı tut: kurtar',4)
   void e
  },options)
  window.addEventListener('gamepaddisconnected',()=>prompt('Kumanda ayrıldı',2),options)
  el('closeInv').addEventListener('click',()=>setInventoryOpen(false),options)
  el('jobHud').addEventListener('click',()=>setJobsOpen(true),options)
  el('closeJobs').addEventListener('click',()=>setJobsOpen(false),options)
  el('jobModal').addEventListener('click',e=>{if(e.target===el('jobModal'))setJobsOpen(false)},options)
  el('closeShop').addEventListener('click',()=>setShopOpen(false),options)
  el('shopModal').addEventListener('click',e=>{if(e.target===el('shopModal'))setShopOpen(false)},options)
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
   toggleInventory:()=>bagKey(),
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
  // With a rod in the hands the whole picture is the button. While the float rests a finger may still look
  // round: only a short tap counts as a strike then.
  let tap:{id:number,x:number,y:number,at:number}|undefined
  const letGo=(e:PointerEvent)=>{
   if(tap?.id===e.pointerId){if(e.type==='pointerup'&&performance.now()-tap.at<260&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<12){casting=true;setTimeout(()=>{casting=false},60)}tap=undefined}
   else casting=false
  }
  document.addEventListener('pointerup',letGo,options);document.addEventListener('pointercancel',letGo,options)
  v.canvas.addEventListener('pointerdown',e=>{if(g.walker&&g.camp.work&&!modalOpen()&&e.button===0){e.preventDefault();casting=true;g.camp.strike();return}const rod=g.walker&&!modalOpen()&&e.button===0?g.camp.line:null;if(rod){if(rod.phase!=='wait'||rod.biting||document.pointerLockElement===v.canvas)casting=true;else tap={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()}}if(!drag&&!modalOpen()&&!sleeping&&document.pointerLockElement!==v.canvas)drag={id:e.pointerId,x:e.clientX,y:e.clientY}},options)
  v.canvas.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return
   turn(e.clientX-drag.x,e.clientY-drag.y,look.drag)
   drag.x=e.clientX;drag.y=e.clientY
  },options)
  for(const name of ['pointerup','pointercancel'] as const)v.canvas.addEventListener(name,e=>{if(drag&&drag.id===e.pointerId)drag=undefined},options)
  let sound:((mode:number,dt:number,foot?:number,flown?:Party|null)=>void)|undefined
  let remoteSound:((list:import('./net/online.ts').Remote[])=>void)|undefined
  import('./client/audioLocal.ts').then(({localAudio})=>{
   if(disposed)return
   const a=localAudio(g,v.cam,events.signal)
   sound=a;remoteSound=list=>{try{a.remote(list)}catch(error){console.warn(error);remoteSound=undefined}}
  }).catch(console.warn)
  // The game stands still behind the full map, so the truck is exactly where it was left.
  const drawMap=createMap(el,g.terrain.sites,g,{open:()=>{if(modalOpen()||sleeping||menu.open||paused)return false;pause();rest(true);return true},close:()=>{rest(false);resume()}},events.signal,v.overview)
  if(import.meta.env.DEV)Object.assign((window as unknown as {__wildter:object}).__wildter,{map:drawMap.big})
  // Online: sign-in, other players' trucks and engines. Loaded after the valley so a
  // missing or slow server never holds up single-player.
  let others:ReturnType<typeof import('./client/remoteView.ts').remoteView>|undefined
  Promise.all([import('./client/account.ts'),import('./client/remoteView.ts')]).then(([{account},{remoteView}])=>{
   if(disposed)return
   net=account(menu.refresh,prompt,session=>void progressSave.session(session).finally(saveRead))
   others=remoteView(v.scene,v.renderer)
   events.signal.addEventListener('abort',()=>{net?.dispose();others?.dispose()})
   menu.refresh()
  }).catch(e=>{saveRead();console.warn(e)})
  const mapOpen=()=>drawMap.big.open
  function pause(){
   paused=true
   if(document.pointerLockElement)document.exitPointerLock()
   input.clear();mobile?.clear()
   clock.pause()
   cancelAnimationFrame(frameId)
   phase('paused')
  }
  function resume(){
   if(disposed||document.hidden||menu.open||mapOpen())return
   cancelAnimationFrame(frameId)
   prev=performance.now();gate.reset()
   paused=false
   phase('running')
   frameId=requestAnimationFrame(frame)
  }
  // Paused: the last frame stays behind the menu and neither the CPU nor the GPU has work.
  function openPause(){
   if(menu.open||sleeping)return
   progressSave.flush()
   pause();rest(true)
   menu.show('pause')
  }
  resumeGame=()=>{menu.show(null);rest(false);resume()}
  act={
   jobs:()=>{resumeGame();setJobsOpen(true)},
   recover:()=>{input.actions|=Action.reset;resumeGame()},
   leave:()=>{progressSave.flush();menu.show('main')}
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
    if(!e.repeat)bagKey()
    return
   }
   if(e.code==='KeyJ'&&!sleeping){
    e.preventDefault()
    if(jobsOpen)setJobsOpen(false);else if(!e.repeat&&!modalOpen())story.showList(!story.list)
    return
   }
   if(e.code==='Escape'&&!modalOpen()){
    e.preventDefault()
    if(story.strip||story.list){story.showStrip(false);story.showList(false)}
    else if(!e.repeat)openPause()
    return
   }
   if(e.code==='Escape'&&modalOpen()){
    e.preventDefault()
    if(shopOpen){setShopOpen(false);return}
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
   if(jobsOpen||shopOpen)return
   if(story.strip&&/^(Digit|Numpad)[1-9]$/.test(e.code)){if(!e.repeat)story.pick(Number(e.code.slice(-1))-1);return}
   if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
   if(!e.repeat&&e.code==='KeyU'&&!modalOpen())tuning?.open()
   if(!e.repeat&&e.code==='KeyI')toggle()
   if(!e.repeat&&e.code==='KeyV')close()
   if(!e.repeat&&e.code==='KeyK')quality()
   if(valley&&!e.repeat&&e.code==='KeyY'){
    // Clear, damp, rain, and back to what the clock says.
    const s=g.drive.scenario
    if(g.skies)hold('dry');else if(s==='dry')hold('damp');else if(s==='damp')hold('rain');else g.skies=true
    prompt(g.skies?'Hava saate uyuyor':s==='dry'?'Nemli zemin':s==='damp'?'Yağmur · Islak zemin':'Açık hava',2)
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
  const quality=()=>{
   const q=cycleQuality();v.applyQuality()
   prompt('Görüntü kalitesi: '+q.label+' · görüş mesafesi bir sonraki açılışta',3.5)
  }
  // Day length, remembered on this device: game minutes per real second.
  const daySteps=[.6,1.2,2.4,4.8]
  try{const d=Number(localStorage.getItem('wildter.daySpeed'));if(daySteps.includes(d))g.time.minutesPerSec=d}catch{}
  const gpuName=()=>{
   const gl=v.renderer instanceof WebGLRenderer?v.renderer.getContext():null
   const ext=gl?.getExtension('WEBGL_debug_renderer_info')
   const name=ext&&gl?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):v.mode
   return name.replace(/^ANGLE \(([^,]+), /,'').replace(/ (Direct3D|OpenGL|Metal|Vulkan).*$/,'').replace(/ \(0x[^)]*\).*$/,'')
  }
  const onOff=():[string,string][]=>[['on','Açık'],['off','Kapalı']]
  tabs.push(
   {name:'Görüntü',rows:[
    {kind:'choice',label:'Kalite',hint:'Görüş mesafesi bir sonraki açılışta değişir.',options:()=>Object.entries(presets).map(([k,p])=>[k,p.label]),get:()=>graphics.name,set:q=>{choose(q as PresetName);v.applyQuality()}},
    {kind:'choice',label:'Kare hızı',hint:'30, pili ve fanı rahatlatır.',options:()=>[['30','30'],['60','60']],get:()=>String(frameCap.fps),set:f=>setFps(Number(f))},
    {kind:'info',label:'Ekran kartı',text:gpuName}]},
   {name:'Ses',rows:[
    {kind:'level',label:'Genel',get:()=>loud.master,set:x=>setLoud('master',x)},
    {kind:'level',label:'Motor',get:()=>loud.engine,set:x=>setLoud('engine',x)},
    {kind:'level',label:'Çevre',get:()=>loud.world,set:x=>setLoud('world',x)}]},
   {name:'Oyun',rows:[
    {kind:'level',label:'Kamera sarsıntısı',get:()=>v.kick.amount,set:x=>{v.kick.amount=x;localStorage.setItem('wildter.shake',String(x))}},
    {kind:'choice',label:'Bir günün süresi',options:()=>daySteps.map(d=>[String(d),Math.round(24/d)+' dk']),get:()=>String(g.time.minutesPerSec),set:d=>{
     g.time.minutesPerSec=Number(d)
     try{localStorage.setItem('wildter.daySpeed',d)}catch{}
    }},
    {kind:'choice',label:'Vites',options:()=>[['auto','Otomatik'],['manual','Manuel']],get:()=>g.drive.train.mode,set:m=>{if(m!==g.drive.train.mode)gearbox(g,'KeyG',prompt)}},
    {kind:'choice',label:'Küçük harita',options:onOff,get:()=>el('minimap').hidden?'off':'on',set:x=>{el('minimap').hidden=x==='off'}},
    {kind:'choice',label:'Fizik verileri',options:onOff,get:()=>el('telemetry').hidden?'off':'on',set:x=>{el('telemetry').hidden=x==='off'}}]},
   {name:'Kontroller',rows:mobile.active
    ?[{kind:'keys',title:'Dokunmatik',keys:[['Direksiyon','Çevir, bırakınca toplar'],['Sol çubuk','Yürü, sona iterek koş'],['Ekranı sürükle','Bak'],['Harita','Dokun: büyük harita, yakınlaştır, işaret koy'],['Şasi','Dokun, araç ayarı']]}]
    :[{kind:'keys',title:'Araçta',keys:driveKeys},{kind:'keys',title:'Yaya',keys:walkKeys},{kind:'keys',title:'Kumanda',keys:padKeys}]})
  el('openMenu').addEventListener('click',openPause,options)
  const drawIcons=truckIcons(el('truckIcons'),{ignition:toggle,park:toggleHandbrake})
  const tuning=valley?vehicleSetup(g,el('drivetrain'),events.signal):null
  const drawTrain=drivetrainHud(el('drivetrain') as HTMLCanvasElement)
  syncClock();syncThermal()
  let squared=0,frames=0,last=performance.now(),physics=0,steps=0,render=0,throttle=0
  let needsClock=0,needsWarned='',resets=g.resets,ground='',groundShown=0
  let wantMap=false,guideAt=0
  function frame(now:number){
   if(paused||disposed)return
   if(wantMap){wantMap=false;drawMap.big.show(true);if(paused)return}
   // Frame cap: skip whole refreshes (physics catches up on the next drawn one).
   if(!gate.due(now,frameCap.fps)){frameId=requestAnimationFrame(frame);return}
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
     if(a&Action.map)wantMap=true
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
        strafe:Number(on('KeyD'))-Number(on('KeyA')),run:on('ShiftLeft','ShiftRight'),jump:on('Space'),yaw:pov.yaw,pitch:pov.pitch,hold:k.has('KeyE')||(!!g.camp.line||!!g.camp.work)&&(casting||k.has('Space'))||!!mobile?.using||(input.pad.buttons[2]??0)>.5}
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
     v.capture()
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
      if(walking)syncCampHud()
      label()
     }
     lab.record(command)
     steps++
    })
    // Set down by a recovery: rest it on its springs before it is drawn.
    if(g.resets!==resets){resets=g.resets;if(useMenu){settle(g);resets=g.resets}}
    // A hard landing or a crash is felt in the hands too, and a real flight gets its length told.
    if(g.impact.hits!==felt){
     const i=g.impact,part=Math.min(1,i.force/8);felt=i.hits
     if(v.kick.amount>0){const ms=Math.round(60+190*part);rumbled=g.tick+18;input.rumble(.25+.75*part,.3*part,ms);if(matchMedia('(pointer: coarse)').matches)navigator.vibrate?.(Math.round(ms*.5))}
     if(!i.crashed&&i.flight.time>1)prompt(`Uçuş · ${Math.round(i.flight.metres)} m`,2.6)
    }
    story.update()
    for(const e of g.freight.events.splice(0))prompt(e.text,e.seconds)
    g.camp.messages.push(...g.drive.kit.messages.splice(0))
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
     const sat=!!g.walker.seat
    const focusTarget=g.camp.work||g.camp.line?null:g.camp.findTarget(g.walker.eye(),pov.yaw,pov.pitch,g.chassis)
    // The eye goes to where the bit will land, then it is the player's again.
    const cut=g.camp.work&&g.camp.work.time<1.1?v.axeAim():null
    if(cut){const eye=g.walker.eye(),x=cut.x-eye.x,z=cut.z-eye.z,k=1-Math.exp(-dt*8),y=Math.atan2(x,z)-pov.yaw;pov.yaw+=Math.atan2(Math.sin(y),Math.cos(y))*k;pov.pitch+=(Math.max(-1.1,Math.atan2(cut.y-eye.y,Math.hypot(x,z))-.13)-pov.pitch)*k}
    // While a fish pulls, the eye follows it, gently: the hand can still turn it away.
    const pull=v.fishAim()
    if(pull){const eye=g.walker.eye(),x=pull.x-eye.x,z=pull.z-eye.z,k=1-Math.exp(-dt*2.2),y=Math.atan2(x,z)-pov.yaw;pov.yaw+=Math.atan2(Math.sin(y),Math.cos(y))*k;pov.pitch+=(Math.atan2(pull.y-eye.y,Math.hypot(x,z))+.05-pov.pitch)*k}
    if(g.camp.face!==null){pov.yaw=g.camp.face;pov.pitch=-.06;g.camp.face=null}
     targetLabel=focusTarget?.label??''
     el('crosshair').classList.toggle('active',!!targetLabel)
     if(notice<=0){
      const hint=focusTarget?focusTarget.label:sat?'Oturuyorsun · kalkmak için yürü':g.near()?'[F] Araca bin':''
      if(hint!==lastHint){
       lastHint=hint
       el('prompt').innerHTML=keycaps(hint)
       el('prompt').hidden=!hint
      }
     }
    }
    if(now-guideAt>250){guideAt=now;g.guide=guide(g)}
    chopHud.update(!!mobile?.active,!g.walker||modalOpen()||sleeping);fishHud.update(!!mobile?.active,!g.walker||modalOpen()||sleeping)
    document.body.classList.toggle('fishing',!!g.camp.line)
    document.body.classList.toggle('chopping',!!g.camp.work)
    mobile?.sync(g,g.camp.work?g.camp.work instanceof Saw?'Kes':'Vur':g.camp.line?'Olta':targetLabel)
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
    v.draw(dt,mode,pov,Math.min(1,clock.remainder*60))
    drawTrain(g,now);if(!g.walker)drawIcons(g,dt);tuning?.draw(now)
    {const actor=g.walker?g.walker.feet():g.chassis.translation()
     const heading=g.walker?{x:0,y:Math.sin(pov.yaw/2),z:0,w:Math.cos(pov.yaw/2)}:g.chassis.rotation()
     drawMap(actor,heading)}
    try{sound?.(mode,dt,v.step(),v.flown())}catch(error){console.warn(error);sound=undefined}
    g.heard.length=g.camp.shelter.heard.length=0
    render+=performance.now()-t
    frames++
    {const g=game!
     // Pedals: gas fill follows the ramped pedal; brake shows service brake and assist.
     const gas=Math.abs(g.drive.throttle),brk=Math.max(g.drive.brake,g.drive.hillActive?.5:0)
     ;(el('pedalGas').firstElementChild as HTMLElement).style.height=Math.round(gas*100)+'%'
     ;(el('pedalBrake').firstElementChild as HTMLElement).style.height=Math.round(brk*100)+'%'
     el('pedalGas').classList.toggle('reverse',g.drive.throttle<0)
    }
    if(now-last>=250){
     const p=g.chassis.translation(),q=g.chassis.rotation(),vel=g.chassis.linvel()
     const speed=Math.hypot(vel.x,vel.z)*3.6
     const actor=g.walker?g.walker.feet():p
     const heading=g.walker?{x:0,y:Math.sin(pov.yaw/2),z:0,w:Math.cos(pov.yaw/2)}:q
     const surface=surfaces[surfaceAt(actor.x,actor.z)]
     let active=0
     g.world.forEachActiveRigidBody(()=>active++)
     el('speed').textContent=String(Math.round(g.walker?g.walker.speed*3.6:speed))
     el('gear').textContent=(g.drive.train.mode==='manual'?'M ':'')+g.gear+(g.gear==='D'?g.drive.ratio:'')
     {const t=g.fuel.tank/FUEL.size;(el('fuelBar') as HTMLElement).style.width=(100*t).toFixed(1)+'%';el('fuel').classList.toggle('low',g.fuel.tank<FUEL.reserve)}
     ;(el('rpmBar') as HTMLElement).style.transform=`scaleX(${Math.min(1,g.drive.rpm/5000).toFixed(3)})`
     // The ground is named when it changes, then the line fades away.
     if(surface.label!==ground){ground=surface.label;el('surface').textContent=ground;groundShown=now}
     el('surface').classList.toggle('quiet',now-groundShown>3500)
     syncClock();syncThermal()
     if(!g.walker&&notice<=0)prompt(g.fallen>.6?'Araç devrildi · doğrultmak için R':g.ignition.phase==='OFF'?'Motor kapalı · çalıştırmak için I':'')
     {const h=heading;syncJobs(actor,2*(h.x*h.z+h.w*h.y),1-2*(h.x*h.x+h.y*h.y))}
     const m={rms:Math.sqrt(squared/frames),roll:g.telemetry().roll,lane:g.lane,mass:g.chassis.mass(),mode:v.mode,tick:clock.tick,active,frames,steps,render,physics,elapsed:now-last,
       x:p.x,z:p.z,speed,throttle,dropped:clock.dropped,backlog:clock.peakBacklog,resets:g.resets,foot:!!g.walker,contacts:g.contacts().filter(Boolean).length}
     el('stats').dataset.sample=JSON.stringify(m)
     if(!el('telemetry').hidden)el('stats').textContent=v.profiler.text()+'\n'+lab.format(m)
     squared=frames=steps=physics=render=0
     last=now
    }
    frameId=requestAnimationFrame(frame)
   }catch(e){fail(e)}
  }
  v.resize()
  progress(.45,'Orman, köy ve araç')
  if(valley){
   // Hold the loading screen until terrain, scenery and truck textures are in, so a slow
   // connection does not start the run on placeholder colours.
   await Promise.race([v.ready,new Promise(r=>setTimeout(r,45000))])
   if(disposed)return
   v.draw(0,mode,pov)
   progress(.85,'Işık')
   await Promise.race([v.warm(),new Promise(r=>setTimeout(r,20000))])
   if(disposed)return
  }
  v.draw(0,mode,pov)
  if(useMenu)await Promise.race([saveIn,new Promise(done=>setTimeout(done,5000))])
  if(disposed)return
  resets=g.resets
  v.draw(0,mode,pov)
  progress(1,'Hazır')
  startGame=resumeGame
  // A start pressed during loading goes in as soon as the valley is complete.
  if(!useMenu||wanted||menu.open==='loading')resumeGame()
 }catch(e){fail(e)}
}
void start()
