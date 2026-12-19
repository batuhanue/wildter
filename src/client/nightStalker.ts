import * as THREE from 'three'
import {height} from '../world.ts'
import type {Site} from '../valley.ts'

const CELL=64
const cellKey=(cx:number,cz:number)=>(cx+512)*1024+(cz+512)

type CoverSpot={
 x:number
 z:number
 radius:number
 isHouse:boolean
}

type State='idle'|'peeking'|'caught'|'vanishing'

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
  osc.frequency.exponentialRampToValueAtTime(42,now+0.42)
  gain.gain.setValueAtTime(0.0001,now)
  gain.gain.linearRampToValueAtTime(0.055,now+0.05)
  gain.gain.exponentialRampToValueAtTime(0.0001,now+0.46)
  osc.connect(gain)
  gain.connect(whisperCtx.destination)
  osc.start(now)
  osc.stop(now+0.48)

  // Filtered breathy whisper tail.
  const len=Math.floor(whisperCtx.sampleRate*0.38)
  const buf=whisperCtx.createBuffer(1,len,whisperCtx.sampleRate)
  const data=buf.getChannelData(0)
  for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.sin((i/len)*Math.PI)
  const noise=whisperCtx.createBufferSource()
  noise.buffer=buf
  const filter=whisperCtx.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.setValueAtTime(680,now)
  filter.frequency.exponentialRampToValueAtTime(220,now+0.36)
  filter.Q.value=2.4
  const nGain=whisperCtx.createGain()
  nGain.gain.setValueAtTime(0.045,now)
  nGain.gain.exponentialRampToValueAtTime(0.0001,now+0.38)
  noise.connect(filter)
  filter.connect(nGain)
  nGain.connect(whisperCtx.destination)
  noise.start(now)
 }catch{
  // Ignore audio restrictions silently.
 }
}

function buildSilhouette(){
 const root=new THREE.Group()
 const body=new THREE.Group()
 root.add(body)

 // Pitch-black light-absorbing shadowy material that blends into night fog.
 const shadowMat=new THREE.MeshBasicMaterial({
  color:0x020305,
  transparent:true,
  opacity:0,
  fog:true,
  depthWrite:true
 })
 const mistMat=new THREE.MeshBasicMaterial({
  color:0x030508,
  transparent:true,
  opacity:0,
  fog:true,
  depthWrite:false
 })

 const addPart=(geo:THREE.BufferGeometry,x:number,y:number,z:number,rx=0,ry=0,rz=0,parent:THREE.Object3D=body,mat=shadowMat)=>{
  const m=new THREE.Mesh(geo,mat)
  m.position.set(x,y,z)
  m.rotation.set(rx,ry,rz)
  parent.add(m)
  return m
 }

 // Tall, gaunt, eerie human silhouette (~1.92 m tall).
 const headPivot=new THREE.Group()
 headPivot.position.set(0,1.64,0)
 body.add(headPivot)
 addPart(new THREE.SphereGeometry(0.115,10,8),0,0.12,0.01,0,0,0,headPivot)
 addPart(new THREE.CylinderGeometry(0.048,0.058,0.11,8),0,0.01,0,0,0,0,headPivot)

 // Shoulders & gaunt torso / long coat silhouette.
 addPart(new THREE.CapsuleGeometry(0.135,0.42,4,8),0,1.33,0)
 addPart(new THREE.CylinderGeometry(0.22,0.15,0.22,8),0,1.50,0)
 addPart(new THREE.CylinderGeometry(0.15,0.19,0.52,8),0,0.92,0)

 // Legs.
 addPart(new THREE.CylinderGeometry(0.068,0.052,0.78,7),-0.085,0.39,0)
 addPart(new THREE.CylinderGeometry(0.068,0.052,0.78,7),0.085,0.39,0)

 // Arms (one hanging, one slightly bent as if gripping a wall/tree edge).
 const leftArm=addPart(new THREE.CylinderGeometry(0.046,0.036,0.68,7),-0.21,1.22,0.02,0.08,0,0.12)
 const rightArm=addPart(new THREE.CylinderGeometry(0.046,0.036,0.68,7),0.21,1.22,0.02,0.08,0,-0.12)

 // Soft dark shadow wisps around base & torso.
 const wisps:THREE.Mesh[]=[]
 const wispGeo=new THREE.IcosahedronGeometry(0.26,1)
 for(let i=0;i<4;i++){
  const w=addPart(wispGeo,(i-1.5)*0.11,0.35+i*0.34,-0.04,0,0,0,body,mistMat)
  w.scale.set(1.1,1.35,0.85)
  wisps.push(w)
 }

 root.visible=false
 return {root,body,headPivot,leftArm,rightArm,wisps,shadowMat,mistMat}
}

export function createNightStalker(scene:THREE.Scene,sites:Site[]){
 // Index all houses and tall trees into a lightweight spatial grid once.
 const grid=new Map<number,CoverSpot[]>()
 for(const s of sites){
  const isHouse=s.solid?.kind==='station'
  const isTree=s.solid?.kind==='tree'||(!isHouse&&s.h>4.5)
  if(!isHouse&&!isTree)continue
  const radius=isHouse
   ?Math.max(1.8,Math.hypot(s.solid!.w,s.solid!.d)*0.44)
   :Math.max(0.36,(s.solid?.w??0.7)*0.58)
  const key=cellKey(Math.floor(s.x/CELL),Math.floor(s.z/CELL))
  let list=grid.get(key)
  if(!list){list=[];grid.set(key,list)}
  list.push({x:s.x,z:s.z,radius,isHouse})
 }

 const fig=buildSilhouette()
 scene.add(fig.root)

 let state:State='idle'
 let cooldown=5.5
 let timer=0
 let peekProgress=0
 let peekSide=1
 let currentOpacity=0
 const hidePos=new THREE.Vector3()
 const peekPos=new THREE.Vector3()
 const camDir=new THREE.Vector3()
 const toSpot=new THREE.Vector3()
 const sideVec=new THREE.Vector3()
 const lookVec=new THREE.Vector3()
 let rng=(Date.now()^0x5f3759df)>>>0
 const rand=()=>{rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}

 function trySpawn(cam:THREE.Camera){
  const cx=Math.floor(cam.position.x/CELL)
  const cz=Math.floor(cam.position.z/CELL)
  cam.getWorldDirection(camDir)
  camDir.y=0
  if(camDir.lengthSq()<1e-5)camDir.set(0,0,1)
  else camDir.normalize()

  let best:CoverSpot|null=null
  let bestScore=-1

  for(let dz=-1;dz<=1;dz++){
   for(let dx=-1;dx<=1;dx++){
    const list=grid.get(cellKey(cx+dx,cz+dz))
    if(!list)continue
    for(const spot of list){
     const vx=spot.x-cam.position.x
     const vz=spot.z-cam.position.z
     const dist=Math.hypot(vx,vz)
     if(dist<17||dist>48)continue
     const inv=1/dist
     const dot=(vx*camDir.x+vz*camDir.z)*inv
     // Prefer peripheral vision (roughly 18°–68° off center) so the player catches it
     // out of the corner of their eye before turning directly toward it.
     if(dot<0.38||dot>0.95)continue
     const distScore=1-Math.abs(dist-29)/22
     const houseBonus=spot.isHouse?0.35:0
     const score=distScore+houseBonus+rand()*0.45
     if(score>bestScore){
      bestScore=score
      best=spot
     }
    }
   }
  }

  if(!best)return false

  // Position behind the tree/house edge relative to the player, peeking out to one side.
  toSpot.set(best.x-cam.position.x,0,best.z-cam.position.z).normalize()
  // Right-hand perpendicular vector relative to player->cover line.
  sideVec.set(-toSpot.z,0,toSpot.x)
  peekSide=rand()<0.5?-1:1

  const backDist=best.radius*0.62
  const edgeOffset=best.radius+0.24
  const hideOffset=Math.max(0.05,best.radius-0.38)

  const hx=best.x+toSpot.x*backDist+sideVec.x*peekSide*hideOffset
  const hz=best.z+toSpot.z*backDist+sideVec.z*peekSide*hideOffset
  const px=best.x+toSpot.x*(backDist-0.12)+sideVec.x*peekSide*edgeOffset
  const pz=best.z+toSpot.z*(backDist-0.12)+sideVec.z*peekSide*edgeOffset

  hidePos.set(hx,height(hx,hz)-0.04,hz)
  peekPos.set(px,height(px,pz)-0.04,pz)

  fig.root.position.copy(hidePos)
  fig.root.visible=true
  state='peeking'
  timer=0
  peekProgress=0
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
    fig.mistMat.opacity=0
   }
   cooldown=4.5
   return
  }

  if(state==='idle'){
   cooldown-=safeDt
   if(cooldown<=0){
    if(!trySpawn(cam))cooldown=3.5
   }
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

  // Always face the player while watching.
  const yaw=Math.atan2(cam.position.x-fig.root.position.x,cam.position.z-fig.root.position.z)
  fig.root.rotation.y=yaw

  if(state==='peeking'){
   peekProgress=Math.min(1,peekProgress+safeDt*1.35)
   const ease=1-(1-peekProgress)*(1-peekProgress)
   fig.root.position.lerpVectors(hidePos,peekPos,ease)
   currentOpacity=Math.min(0.93,ease*0.93)

   // Eerie lean & tilted head peeking around the tree/wall.
   const sway=Math.sin(nowSec*1.4)*0.025
   fig.body.rotation.z=-peekSide*(0.13*ease+sway)
   fig.headPivot.rotation.z=-peekSide*(0.16+Math.sin(nowSec*0.9)*0.05)
   // Hand closest to cover reaches slightly toward the trunk/wall edge.
   fig.leftArm.rotation.z=peekSide>0?0.32:0.1
   fig.rightArm.rotation.z=peekSide<0?-0.32:-0.1

   // Trigger 1: Player turns gaze directly onto the silhouette.
   if(peekProgress>0.35&&cosAngle>0.962&&dist<52){
    state='caught'
    timer=0
   }
   // Trigger 2: Player gets too close.
   else if(dist<14.5){
    state='vanishing'
    timer=0
    playEerieVanish()
   }
   // Quietly retreat if player moves far away or ignores it too long.
   else if(dist>60||timer>17){
    state='vanishing'
    timer=0
   }
  }else if(state==='caught'){
   // Tiny chilling freeze-beat (~0.2s) so the player definitely sees it staring back before it darts away.
   fig.headPivot.rotation.z*=0.85
   if(timer>0.2||dist<14){
    state='vanishing'
    timer=0
    playEerieVanish()
   }
  }else if(state==='vanishing'){
   // Rapidly slip back behind the tree/wall and dissolve into shadow mist.
   const t=Math.min(1,timer/0.3)
   const ease=t*t
   fig.root.position.lerpVectors(peekPos,hidePos,ease)
   fig.body.rotation.z=-peekSide*0.13*(1-ease)
   currentOpacity=Math.max(0,0.93*(1-t*1.15))
   if(t>=1){
    state='idle'
    fig.root.visible=false
    cooldown=11+rand()*15
   }
  }

  fig.shadowMat.opacity=currentOpacity
  fig.mistMat.opacity=currentOpacity*0.28
  for(let i=0;i<fig.wisps.length;i++){
   const w=fig.wisps[i]
   w.position.x=Math.sin(nowSec*1.3+i*1.7)*0.12
   w.rotation.y=nowSec*0.6+i
   const puff=state==='vanishing'?1+timer*3.2:1
   w.scale.set(1.1*puff,1.35*puff,0.85*puff)
  }
 }

 function dispose(){
  fig.root.removeFromParent()
  fig.root.traverse(o=>{
   if(o instanceof THREE.Mesh)o.geometry.dispose()
  })
  fig.shadowMat.dispose()
  fig.mistMat.dispose()
 }

 return {update,dispose}
}
