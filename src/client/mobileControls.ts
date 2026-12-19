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
  return {active:false,walk,sync(){},clear(){}}
 }

 root.hidden=false

 // Prevent long-press context menu on touch controls.
 root.addEventListener('contextmenu',e=>e.preventDefault(),options)

 // 1. Holdable key buttons (steering, gas, brake, reverse, jump).
 // For steering pad, also allow sliding thumb between left & right without lifting.
 const steerPad=document.getElementById('mSteerPad')
 const btnLeft=document.getElementById('mLeft') as HTMLButtonElement|null
 const btnRight=document.getElementById('mRight') as HTMLButtonElement|null
 let steerPointer:number|null=null

 const setSteerDir=(dir:'KeyA'|'KeyD'|null)=>{
  if(steerPointer!==null){
   if(dir)input.pointers.set(steerPointer,dir)
   else input.pointers.delete(steerPointer)
  }
  btnLeft?.classList.toggle('pressed',dir==='KeyA')
  btnRight?.classList.toggle('pressed',dir==='KeyD')
 }

 if(steerPad){
  const pickSteer=(clientX:number):'KeyA'|'KeyD'=>{
   const r=steerPad.getBoundingClientRect()
   return clientX<r.left+r.width*0.5?'KeyA':'KeyD'
  }
  steerPad.addEventListener('pointerdown',e=>{
   e.preventDefault()
   steerPad.setPointerCapture(e.pointerId)
   steerPointer=e.pointerId
   setSteerDir(pickSteer(e.clientX))
  },options)
  steerPad.addEventListener('pointermove',e=>{
   if(steerPointer!==e.pointerId)return
   setSteerDir(pickSteer(e.clientX))
  },options)
  for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const){
   steerPad.addEventListener(ev,e=>{
    if(steerPointer!==e.pointerId)return
    setSteerDir(null)
    steerPointer=null
   },options)
  }
 }

 for(const btn of root.querySelectorAll<HTMLButtonElement>('[data-mkey]')){
  const code=btn.dataset.mkey!
  btn.addEventListener('pointerdown',e=>{
   e.preventDefault()
   btn.setPointerCapture(e.pointerId)
   btn.classList.add('pressed')
   input.pointers.set(e.pointerId,code)
  },options)
  for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const){
   btn.addEventListener(ev,e=>{
    btn.classList.remove('pressed')
    input.pointers.delete(e.pointerId)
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
 const bindTap=(id:string,fn:()=>void)=>{
  const b=document.getElementById(id)
  if(!b)return
  b.addEventListener('pointerdown',e=>{
   e.preventDefault()
   b.classList.add('pressed')
  },options)
  b.addEventListener('pointerup',e=>{
   e.preventDefault()
   b.classList.remove('pressed')
   fn()
  },options)
  for(const ev of ['pointercancel','pointerleave'] as const){
   b.addEventListener(ev,()=>b.classList.remove('pressed'),options)
  }
 }

 bindTap('mHandbrake',()=>actions.toggleHandbrake())
 bindTap('mSeat',()=>actions.toggleSeat())
 bindTap('mCam',()=>actions.press('KeyC'))
 bindTap('mRange',()=>actions.press('KeyH'))
 bindTap('mIgnition',()=>actions.toggleIgnition())
 bindTap('mReset',()=>actions.press('KeyR'))
 bindTap('mMap',()=>actions.press('KeyM'))
 bindTap('mInv',()=>actions.toggleInventory())
 bindTap('mUse',()=>actions.press('KeyE'))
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
  if(mSeat)mSeat.textContent=walking?'🚗 Bin':'🚶 İn'
  if(mRange){
   mRange.textContent=game.drive.range
   mRange.hidden=walking
  }
  if(mIgnition){
   const on=game.ignition.phase==='RUNNING'||game.ignition.phase==='CRANKING'||game.ignition.phase==='CATCHING'
   mIgnition.classList.toggle('active',on)
   mIgnition.hidden=walking
  }
  if(mUse){
   mUse.classList.toggle('ready',!!targetLabel)
   mUse.textContent=targetLabel?'Etkileş':'E'
  }
  if(mAlt){
   mAlt.hidden=!targetLabel
  }
 }

 function clear(){
  setSteerDir(null)
  steerPointer=null
  resetStick()
  for(const b of root!.querySelectorAll('.pressed'))b.classList.remove('pressed')
 }

 return {active,walk,sync,clear}
}
