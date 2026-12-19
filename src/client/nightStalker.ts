import * as THREE from 'three'
import {height} from '../world.ts'
import type {Site} from '../valley.ts'

type State='idle'|'floating'|'caught'|'vanishing'

let whisperCtx:AudioContext|null=null
function playEerieVanish(){
 if(typeof window==='undefined')return
 const Ctx=window.AudioContext||(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext
 if(!Ctx)return
 try{
  if(!whisperCtx)whisperCtx=new Ctx()
  if(whisperCtx.state==='suspended')return
  const now=whisperCtx.currentTime
  // Subtle, low breathy sub-shiver (atmospheric dread, never a loud jumpscare).
  const osc=whisperCtx.createOscillator()
  const gain=whisperCtx.createGain()
  osc.type='sine'
  osc.frequency.setValueAtTime(92,now)
  osc.frequency.exponentialRampToValueAtTime(38,now+0.44)
  gain.gain.setValueAtTime(0.0001,now)
  gain.gain.linearRampToValueAtTime(0.055,now+0.05)
  gain.gain.exponentialRampToValueAtTime(0.0001,now+0.48)
  osc.connect(gain)
  gain.connect(whisperCtx.destination)
  osc.start(now)
  osc.stop(now+0.5)

  // Filtered breathy smoke-dissipate whisper.
  const len=Math.floor(whisperCtx.sampleRate*0.4)
  const buf=whisperCtx.createBuffer(1,len,whisperCtx.sampleRate)
  const data=buf.getChannelData(0)
  for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.sin((i/len)*Math.PI)
  const noise=whisperCtx.createBufferSource()
  noise.buffer=buf
  const filter=whisperCtx.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.setValueAtTime(720,now)
  filter.frequency.exponentialRampToValueAtTime(200,now+0.38)
  filter.Q.value=2.4
  const nGain=whisperCtx.createGain()
  nGain.gain.setValueAtTime(0.048,now)
  nGain.gain.exponentialRampToValueAtTime(0.0001,now+0.4)
  noise.connect(filter)
  filter.connect(nGain)
  nGain.connect(whisperCtx.destination)
  noise.start(now)
 }catch{
  // Ignore audio restrictions silently.
 }
}

function buildShadowWraith(){
 const root=new THREE.Group()
 const body=new THREE.Group()
 root.add(body)

 // Pure pitch-black smoky silhouette that blends eerily into the night fog.
 const shadowMat=new THREE.MeshBasicMaterial({
  color:0x020305,
  transparent:true,
  opacity:0,
  fog:true,
  depthWrite:false
 })
 const smokeMat=new THREE.MeshBasicMaterial({
  color:0x04060a,
  transparent:true,
  opacity:0,
  fog:true,
  depthWrite:false
 })
 // Eerie glowing red eyes piercing dimly through the darkness.
 const eyeMat=new THREE.MeshBasicMaterial({
  color:0xff2020,
  transparent:true,
  opacity:0,
  fog:false,
  depthWrite:false
 })

 const addPart=(geo:THREE.BufferGeometry,x:number,y:number,z:number,parent:THREE.Object3D=body,mat=shadowMat)=>{
  const m=new THREE.Mesh(geo,mat)
  m.position.set(x,y,z)
  parent.add(m)
  return m
 }

 // Head silhouette + two red pinprick eyes facing +Z (toward the player).
 const headPivot=new THREE.Group()
 headPivot.position.set(0,1.52,0)
 body.add(headPivot)
 addPart(new THREE.SphereGeometry(0.13,10,8),0,0.12,0,headPivot,shadowMat)
 addPart(new THREE.CylinderGeometry(0.055,0.08,0.12,8),0,0.0,0,headPivot,shadowMat)

 const eyeGeo=new THREE.SphereGeometry(0.017,7,6)
 const leftEye=addPart(eyeGeo,-0.044,0.135,0.118,headPivot,eyeMat)
 const rightEye=addPart(eyeGeo,0.044,0.135,0.118,headPivot,eyeMat)
 leftEye.scale.set(1.25,0.72,0.8)
 rightEye.scale.set(1.25,0.72,0.8)

 // Floating smoky torso tapering down into a wisp tail (no legs — hovers like dark smoke).
 addPart(new THREE.CylinderGeometry(0.24,0.17,0.34,9),0,1.30,0,body,shadowMat)
 addPart(new THREE.CylinderGeometry(0.17,0.09,0.62,9),0,0.84,0,body,shadowMat)
 addPart(new THREE.ConeGeometry(0.11,0.52,8),0,0.30,0,body,shadowMat).rotation.x=Math.PI

 // Wispy smoky shoulder/cloak puffs & trailing lower mist.
 const wisps:{mesh:THREE.Mesh,baseX:number,baseY:number,baseZ:number,phase:number,scale:number}[]=[]
 const wispGeo=new THREE.IcosahedronGeometry(0.22,1)
 const specs:[number,number,number,number,number][]=[
  [-0.22,1.28,-0.03,0.0,1.05],
  [0.22,1.26,-0.03,1.4,1.05],
  [-0.14,0.92,-0.04,2.3,1.2],
  [0.14,0.86,-0.04,3.5,1.15],
  [0.0,0.55,-0.05,4.2,1.3],
  [-0.08,0.22,-0.03,5.1,1.15],
  [0.09,0.12,-0.02,0.8,1.0],
  [0.0,1.64,-0.06,2.8,0.95]
 ]
 for(const [bx,by,bz,phase,scale] of specs){
  const mesh=addPart(wispGeo,bx,by,bz,body,smokeMat)
  mesh.scale.set(scale,scale*1.35,scale*0.85)
  wisps.push({mesh,baseX:bx,baseY:by,baseZ:bz,phase,scale})
 }

 root.visible=false
 return {root,body,headPivot,wisps,shadowMat,smokeMat,eyeMat}
}

export function createNightStalker(scene:THREE.Scene,_sites?:Site[]){
 const fig=buildShadowWraith()
 scene.add(fig.root)

 let state:State='idle'
 let cooldown=5.0
 let timer=0
 let fadeIn=0
 let hoverHeight=0.95
 let driftSign=1
 let currentOpacity=0
 const spawnPos=new THREE.Vector3()
 const camDir=new THREE.Vector3()
 const sideVec=new THREE.Vector3()
 const lookVec=new THREE.Vector3()
 let rng=(Date.now()^0x5f3759df)>>>0
 const rand=()=>{rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}

 function trySpawn(cam:THREE.Camera){
  cam.getWorldDirection(camDir)
  camDir.y=0
  if(camDir.lengthSq()<1e-5)camDir.set(0,0,1)
  else camDir.normalize()

  // Spawn anywhere inside the player's field of view (18–44 m away, 14°–54° left or right
  // of center so it materializes in view without instantly triggering the dead-center vanish).
  sideVec.set(-camDir.z,0,camDir.x)
  driftSign=rand()<0.5?-1:1
  const angle=(0.24+rand()*0.70)*driftSign
  const dist=18+rand()*26
  const fx=camDir.x*Math.cos(angle)+sideVec.x*Math.sin(angle)
  const fz=camDir.z*Math.cos(angle)+sideVec.z*Math.sin(angle)

  const x=cam.position.x+fx*dist
  const z=cam.position.z+fz*dist
  hoverHeight=0.75+rand()*0.65
  const groundY=height(x,z)

  spawnPos.set(x,groundY+hoverHeight,z)
  fig.root.position.copy(spawnPos)
  fig.root.visible=true
  state='floating'
  timer=0
  fadeIn=0
  currentOpacity=0
  return true
 }

 function update(cam:THREE.Camera,dt:number,hours:number,nowSec:number){
  const safeDt=Math.min(0.05,Math.max(0,dt))
  // Active specifically after midnight (00:00 – 05:00).
  const isMidnightWindow=hours>=0&&hours<5

  if(!isMidnightWindow){
   if(state!=='idle'){
    state='idle'
    fig.root.visible=false
    fig.shadowMat.opacity=0
    fig.smokeMat.opacity=0
    fig.eyeMat.opacity=0
   }
   cooldown=4.0
   return
  }

  if(state==='idle'){
   cooldown-=safeDt
   if(cooldown<=0)trySpawn(cam)
   return
  }

  timer+=safeDt
  cam.getWorldDirection(camDir)
  lookVec.set(
   fig.root.position.x-cam.position.x,
   fig.root.position.y+1.45-cam.position.y,
   fig.root.position.z-cam.position.z
  )
  const dist=lookVec.length()
  const cosAngle=dist>1e-4?camDir.dot(lookVec)/dist:0

  // Always face the player while hovering.
  const yaw=Math.atan2(cam.position.x-fig.root.position.x,cam.position.z-fig.root.position.z)
  fig.root.rotation.y=yaw

  if(state==='floating'){
   fadeIn=Math.min(1,fadeIn+safeDt*1.2)
   const ease=1-(1-fadeIn)*(1-fadeIn)
   currentOpacity=ease*0.86

   // Smooth eerie levitation bob & smoky sway in mid-air.
   const bob=Math.sin(nowSec*1.65)*0.22
   const drift=Math.sin(nowSec*0.75)*0.28*driftSign
   fig.root.position.set(spawnPos.x+drift,spawnPos.y+bob,spawnPos.z)
   fig.body.rotation.z=Math.sin(nowSec*1.1)*0.07
   fig.headPivot.rotation.z=Math.sin(nowSec*0.85)*0.11

   // Trigger 1: Player turns gaze directly onto the silhouette.
   if(fadeIn>0.35&&cosAngle>0.962&&dist<52){
    state='caught'
    timer=0
   }
   // Trigger 2: Player gets too close.
   else if(dist<14.5){
    state='vanishing'
    timer=0
    playEerieVanish()
   }
   // Quietly dissipate if player drives far past or ignores it too long.
   else if(dist>62||timer>16){
    state='vanishing'
    timer=0
   }
  }else if(state==='caught'){
   // Brief chilling freeze-beat (~0.24 s) of red eyes locked on the player before dispersing into smoke.
   fig.headPivot.rotation.z*=0.85
   fig.root.position.y+=safeDt*0.18
   if(timer>0.24||dist<14){
    state='vanishing'
    timer=0
    playEerieVanish()
   }
  }else if(state==='vanishing'){
   // Rise slightly and disperse outward like dark smoke.
   const t=Math.min(1,timer/0.38)
   fig.root.position.y+=safeDt*1.05
   currentOpacity=Math.max(0,0.86*(1-t*1.12))
   if(t>=1){
    state='idle'
    fig.root.visible=false
    cooldown=10+rand()*14
   }
  }

  fig.shadowMat.opacity=currentOpacity
  fig.smokeMat.opacity=currentOpacity*0.44
  fig.eyeMat.opacity=Math.min(1,currentOpacity*1.25)

  const disperse=state==='vanishing'?1+timer*4.5:1
  for(const w of fig.wisps){
   const swayX=Math.sin(nowSec*1.7+w.phase)*0.11*disperse
   const swayY=Math.cos(nowSec*1.3+w.phase)*0.07
   w.mesh.position.set(w.baseX*disperse+swayX,w.baseY+swayY,w.baseZ)
   w.mesh.rotation.y=nowSec*0.7+w.phase
   const s=w.scale*(state==='vanishing'?1+timer*2.8:1+Math.sin(nowSec*2.1+w.phase)*0.08)
   w.mesh.scale.set(s,s*1.35,s*0.85)
  }
 }

 function dispose(){
  fig.root.removeFromParent()
  fig.root.traverse(o=>{
   if(o instanceof THREE.Mesh)o.geometry.dispose()
  })
  fig.shadowMat.dispose()
  fig.smokeMat.dispose()
  fig.eyeMat.dispose()
 }

 return {update,dispose}
}
