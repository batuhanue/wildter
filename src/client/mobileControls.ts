import type {InputState} from '../simulation/core.ts'
import type {Game} from '../simulation/game.ts'

export type MobileActions={
 press:(code:string)=>void
 toggleInventory:()=>void
 toggleHandbrake:()=>void
 toggleIgnition:()=>void
 toggleSeat:()=>void
}

export type MobileController={
 readonly active:boolean
 /** The use button is held down. */
 readonly using:boolean
 readonly walk:{forward:number,strafe:number,run:boolean}
 sync:(game:Game,targetLabel:string)=>void
 clear:()=>void
}

export function detectMobile():boolean{
 if(typeof window==='undefined')return false
 const q=new URLSearchParams(location.search).get('mobile')
 if(q==='1'||q==='true')return true
 if(q==='0'||q==='false')return false
 const coarse=window.matchMedia?.('(pointer: coarse)').matches??false
 const noHover=window.matchMedia?.('(hover: none)').matches??false
 const touch=(navigator.maxTouchPoints??0)>0
 return (coarse&&noHover)||(coarse&&touch)
}

export function createMobileControls(
 input:InputState,
 actions:MobileActions,
 options:{signal:AbortSignal}
):MobileController{
 const active=detectMobile()
 document.body.classList.toggle('mobile-ui',active)
 const root=document.getElementById('mobileUi')
 const walk={forward:0,strafe:0,run:false}

 if(!active||!root){
  return {active:false,using:false,walk,sync(){},clear(){}}
 }

 root.hidden=false

 // Prevent long-press context menu on touch controls.
 root.addEventListener('contextmenu',e=>e.preventDefault(),options)

 // Clockwise rotation is right. The simulator uses positive values for left.
 const wheel=document.getElementById('mSteerPad')!
 const rim=document.getElementById('mRim')!
 let steering:number|null=null,cx=0,cy=0,radius=0
 let previous:number|null=null,lastX=0,angle=0,slide=false
 const lock=450
 function turn(degrees:number){
  angle=Math.max(-lock,Math.min(lock,degrees))
  const amount=Math.max(0,(Math.abs(angle)-2)/(lock-2))
  input.touchSteer=amount===0?0:-Math.sign(angle)*amount
  rim.style.transform='rotate('+angle+'deg)'
  wheel.setAttribute('aria-valuenow',String(Math.round(-100*input.touchSteer)))
 }
 function centre(){
  steering=null;previous=null
  wheel.classList.remove('held')
  turn(0);input.touchSteer=null
 }
 wheel.addEventListener('pointerdown',e=>{
  if(steering!==null||e.button!==0)return
  e.preventDefault()
  const rect=wheel.getBoundingClientRect()
  cx=rect.left+rect.width/2;cy=rect.top+rect.height/2;radius=rect.width/2
  lastX=e.clientX
  const dx=e.clientX-cx,dy=e.clientY-cy
  // A drag from the hub also works for one-handed use.
  slide=Math.hypot(dx,dy)<radius*.46
  previous=Math.atan2(dy,dx)
  steering=e.pointerId
  wheel.setPointerCapture(e.pointerId)
  wheel.classList.add('held')
  turn(0)
 },options)
 wheel.addEventListener('pointermove',e=>{
  if(e.pointerId!==steering)return
  const dx=e.clientX-cx,dy=e.clientY-cy
  if(slide){
   turn(angle+(e.clientX-lastX)*lock/radius)
   lastX=e.clientX
   return
  }
  if(Math.hypot(dx,dy)<radius*.22){previous=null;return}
  const next=Math.atan2(dy,dx)
  if(previous!==null){
   const d=next-previous
   turn(angle+Math.atan2(Math.sin(d),Math.cos(d))*180/Math.PI)
  }
  previous=next
 },options)
 for(const name of ['pointerup','pointercancel','lostpointercapture'] as const){
  wheel.addEventListener(name,e=>{if(e.pointerId===steering)centre()},options)
 }
 wheel.addEventListener('keydown',e=>{
  if(steering!==null||!['ArrowLeft','ArrowRight','Home'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  turn(e.key==='Home'?0:angle+(e.key==='ArrowRight'?11:-11))
 },options)
 wheel.addEventListener('keyup',e=>{if(steering===null&&['ArrowLeft','ArrowRight','Home'].includes(e.key))centre()},options)
 wheel.addEventListener('blur',()=>{if(steering===null)centre()},options)

 // Separate pointer ownership lets the driver turn, look and accelerate at once.
 const held=new Map<number,HTMLButtonElement>()
 for(const btn of root.querySelectorAll<HTMLButtonElement>('[data-mkey]')){
  const code=btn.dataset.mkey!
  btn.addEventListener('pointerdown',e=>{
   e.preventDefault()
   btn.setPointerCapture(e.pointerId)
   btn.classList.add('pressed')
   held.set(e.pointerId,btn)
   input.pointers.set(e.pointerId,code)
  },options)
  for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const){
   btn.addEventListener(ev,e=>{
    if(!held.delete(e.pointerId))return
    input.pointers.delete(e.pointerId)
    if(![...held.values()].includes(btn))btn.classList.remove('pressed')
   },options)
  }
 }

 // 2. Virtual analog joystick for walking mode (left thumb).
 const stick=document.getElementById('mStick')
 const knob=document.getElementById('mStickKnob')
 let stickPointer:number|null=null
 let stickOriginX=0,stickOriginY=0,stickRadius=44

 const resetStick=()=>{
  stickPointer=null
  walk.forward=0;walk.strafe=0;walk.run=false
  if(knob)knob.style.transform='translate(-50%, -50%)'
  stick?.classList.remove('active','sprinting')
 }

 if(stick&&knob){
  const updateStick=(clientX:number,clientY:number)=>{
   const dx=clientX-stickOriginX
   const dy=clientY-stickOriginY
   const dist=Math.hypot(dx,dy)
   const clamped=Math.min(dist,stickRadius)
   const angle=Math.atan2(dy,dx)
   const nx=dist>4?(Math.cos(angle)*clamped)/stickRadius:0
   const ny=dist>4?(Math.sin(angle)*clamped)/stickRadius:0
   knob.style.transform=`translate(calc(-50% + ${(nx*stickRadius).toFixed(1)}px), calc(-50% + ${(ny*stickRadius).toFixed(1)}px))`
   walk.strafe=nx
   walk.forward=-ny
   walk.run=clamped/stickRadius>0.82&&walk.forward>0.35
   stick.classList.toggle('sprinting',walk.run)
  }
  stick.addEventListener('pointerdown',e=>{
   e.preventDefault()
   if(stickPointer!==null)return
   stick.setPointerCapture(e.pointerId)
   const r=stick.getBoundingClientRect()
   stickPointer=e.pointerId
   stickOriginX=r.left+r.width*0.5
   stickOriginY=r.top+r.height*0.5
   stickRadius=Math.max(32,r.width*0.38)
   stick.classList.add('active')
   updateStick(e.clientX,e.clientY)
  },options)
  stick.addEventListener('pointermove',e=>{
   if(stickPointer!==e.pointerId)return
   updateStick(e.clientX,e.clientY)
  },options)
  for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const){
   stick.addEventListener(ev,e=>{
    if(stickPointer!==e.pointerId)return
    resetStick()
   },options)
  }
 }

 // 3. Tap action buttons (driving & walking).
 const taps=new Map<HTMLElement,number>()
 const bindTap=(id:string,fn:()=>void)=>{
  const b=document.getElementById(id)
  if(!b)return
  b.addEventListener('pointerdown',e=>{
   if(taps.has(b)||e.button!==0)return
   e.preventDefault()
   taps.set(b,e.pointerId)
   b.setPointerCapture(e.pointerId)
   b.classList.add('pressed')
  },options)
  for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const){
   b.addEventListener(ev,e=>{
    if(taps.get(b)!==e.pointerId)return
    taps.delete(b)
    b.classList.remove('pressed')
    if(e.type==='pointerup'&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))fn()
   },options)
  }
  // Assistive tech and keyboard activation do not produce pointer events.
  b.addEventListener('click',e=>{if(e.detail===0)fn()},options)
 }

 bindTap('mHandbrake',()=>actions.toggleHandbrake())
 bindTap('mSeat',()=>actions.toggleSeat())
 bindTap('mCam',()=>actions.press('KeyC'))
 bindTap('mRange',()=>actions.press('KeyH'))
 bindTap('mIgnition',()=>actions.toggleIgnition())
 bindTap('mInv',()=>actions.toggleInventory())
 // Use answers at once and stays down for work that takes a while.
 let using:number|null=null
 {const b=document.getElementById('mUse')
  b?.addEventListener('pointerdown',e=>{if(using!==null||e.button!==0)return;e.preventDefault();using=e.pointerId;b.setPointerCapture(e.pointerId);b.classList.add('pressed');actions.press('KeyE')},options)
  for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const)b?.addEventListener(ev,e=>{if(using!==e.pointerId)return;using=null;b.classList.remove('pressed')},options)
  b?.addEventListener('click',e=>{if(e.detail===0)actions.press('KeyE')},options)
 }
 bindTap('mAlt',()=>actions.press('KeyX'))

 const mHandbrake=document.getElementById('mHandbrake')
 const mSeat=document.getElementById('mSeat')
 const mRange=document.getElementById('mRange')
 const mIgnition=document.getElementById('mIgnition')
 const mUse=document.getElementById('mUse')
 const mAlt=document.getElementById('mAlt')

 function sync(game:Game,targetLabel:string){
  const walking=!!game.walker
  if(mHandbrake)mHandbrake.classList.toggle('active',game.drive.handbrake)
  if(mSeat){
   const label=walking?'Araca bin':'Araçtan in'
   if(mSeat.getAttribute('aria-label')!==label)mSeat.setAttribute('aria-label',label)
  }
  if(mRange){
   if(mRange.textContent!==game.drive.range)mRange.textContent=game.drive.range
   mRange.hidden=walking
  }
  if(mIgnition){
   const on=game.ignition.phase==='RUNNING'||game.ignition.phase==='CRANKING'||game.ignition.phase==='CATCHING'
   mIgnition.classList.toggle('active',on)
   mIgnition.hidden=walking
  }
  if(mUse){
   mUse.classList.toggle('ready',!!targetLabel)
  }
  if(mAlt){
   mAlt.hidden=!targetLabel
  }
 }

 function clear(){
  centre()
  for(const id of held.keys())input.pointers.delete(id)
  held.clear();taps.clear();using=null
  resetStick()
  for(const b of root!.querySelectorAll('.pressed'))b.classList.remove('pressed')
 }

 window.addEventListener('resize',clear,options)
 options.signal.addEventListener('abort',clear,{once:true})
 return {active,walk,sync,clear,get using(){return using!==null}}
}
