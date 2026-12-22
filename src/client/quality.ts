// Graphics quality: a user preset (K cycles it, saved in localStorage) plus dynamic
// resolution that holds 60 fps by trading render scale, never draw distance.
//
// The preset picks the ceiling: device pixel ratio cap, shadow map, fog and how far
// scenery is drawn. The governor then scales the render resolution inside that ceiling
// from the measured frame time, so a fast GPU renders at full (retina) resolution and a
// slow one drops pixels before it drops frames.

export type PresetName='low'|'medium'|'high'|'ultra'
export type Preset={label:string,dprCap:number,minScale:number,shadowMap:number,softShadows:boolean,
 fog:number,far:number,reach:number}

export const presets:Record<PresetName,Preset>={
 // fog: valley fog density; reach: multiplier on scenery draw distances; far: camera far plane.
 // fog/far: the distant horizon is drawn by cheap far-forest cards and coarse terrain LODs,
 // so the fog can open up without paying for full scenery out there.
 low:   {label:'Düşük', dprCap:1,   minScale:.6, shadowMap:1024,softShadows:false,fog:.0042,far:620, reach:.85},
 medium:{label:'Orta',  dprCap:1.1, minScale:.65,shadowMap:1024,softShadows:false,fog:.003, far:820, reach:1},
 high:  {label:'Yüksek',dprCap:1.35,minScale:.65,shadowMap:2048,softShadows:false, fog:.0022,far:1050,reach:1.25},
 ultra: {label:'Ultra', dprCap:2, minScale:.7,shadowMap:4096,softShadows:true, fog:.0016,far:1350,reach:1.55},
}
const order:PresetName[]=['low','medium','high','ultra']
const KEY='wildter.quality'

function stored():PresetName|null{
 try{
  const v=localStorage.getItem(KEY) as PresetName|null
  if(v&&v in presets)return v
 }catch{}
 return null
}
// auto: no preset chosen yet, so the view may step it down on a GPU that cannot keep up.
// Phones start a step lower: soft shadows and a retina-sized framebuffer cost battery and heat
// for little visible gain on a small screen.
const coarse=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches
export const quality={name:stored()??(coarse?'medium':'high'),auto:stored()===null}
// Frame-rate cap: 30 fps on phones by default (half the GPU work, far less heat), 60 elsewhere.
const FPS='wildter.fps'
function storedFps(){try{const v=Number(localStorage.getItem(FPS));if(v===30||v===60)return v}catch{}return null}
export const frameCap={fps:storedFps()??(coarse?30:60)}
export function setFps(fps:number){frameCap.fps=fps===30?30:60;try{localStorage.setItem(FPS,String(frameCap.fps))}catch{}}
export const current=()=>presets[quality.name]
// One preset lower, for a device that misses its frame time even at the lowest resolution.
export function stepDown(){
 const i=order.indexOf(quality.name)
 if(i<=0)return false
 quality.name=order[i-1]
 return true
}
export function choose(name:PresetName){
 quality.auto=false
 quality.name=name
 try{localStorage.setItem(KEY,name)}catch{}
 return current()
}
export const cycle=()=>choose(order[(order.indexOf(quality.name)+1)%order.length])

// Dynamic resolution. Frame times are smoothed; the scale steps down fast when frames run
// long and creeps up slowly while they keep up. A scale that just failed is locked out for a
// while, so the governor does not oscillate around the GPU's limit.
export class Governor {
 scale=1
 avg=1000/60
 // Seconds spent at the resolution floor while still missing the frame time.
 struggle=0
 private clock=0
 private good=0
 private ceiling=1
 private lock=0
 constructor(public target=1000/60){}
 // dt in seconds; returns true when the scale changed. gpuMs is the measured GPU time when
 // known: a GPU with time to spare is not what makes the frame late, so pixels stay.
 sample(dt:number,minScale:number,gpuMs:number|null=null){
  const ms=Math.min(100,dt*1000)
  this.avg+=(ms-this.avg)*.08
  this.clock+=dt
  this.lock=Math.max(0,this.lock-dt)
  this.struggle=this.scale<=minScale+1e-3&&this.avg>this.target*1.3?this.struggle+dt:Math.max(0,this.struggle-dt*2)
  if(this.lock<=0)this.ceiling=1
  if(this.clock<.5)return false
  this.clock=0
  const before=this.scale
  // Above ~57 fps counts as holding 60 (vsync jitter); below ~54 is a real miss.
  if(this.avg>this.target*1.1&&gpuMs!==null&&gpuMs<this.target*.6){
   this.good=0
  }else if(this.avg>this.target*1.1){
   this.ceiling=Math.max(minScale,this.scale-.02);this.lock=20
   this.scale=Math.max(minScale,this.scale-(this.avg>this.target*1.4?.15:.07))
   this.good=0
  }else if(this.avg<this.target*1.04){
   if(++this.good>=4&&this.scale<this.ceiling){this.scale=Math.min(this.ceiling,this.scale+.05);this.good=0}
  }else this.good=0
  return this.scale!==before
 }
}

// GPU limits shared with the model loaders (set by the view once the renderer exists).
export const gpu={anisotropy:8}
// Sharp textures at grazing angles: roads, roofs and walls seen edge-on stop blurring.
export function sharpen(root:{traverse(fn:(o:unknown)=>void):void}){
 root.traverse(o=>{
  const m=(o as {material?:unknown}).material
  for(const mat of [m].flat()){
   if(!mat||typeof mat!=='object')continue
   for(const v of Object.values(mat))if(v&&typeof v==='object'&&'anisotropy' in v&&'isTexture' in v){
    const t=v as {anisotropy:number,needsUpdate:boolean}
    if(t.anisotropy<gpu.anisotropy){t.anisotropy=gpu.anisotropy;t.needsUpdate=true}
   }
  }
 })
}
