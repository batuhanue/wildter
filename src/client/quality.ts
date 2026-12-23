// Graphics quality: a user preset (K cycles it, saved in localStorage).
//
// Every preset draws at the screen's own resolution, and nothing lowers the resolution or the
// preset behind the player's back: a slow frame is made faster by drawing less that cannot be
// seen, never by drawing it worse. The preset picks shadow map, fog and how far scenery goes.

export type PresetName='low'|'medium'|'high'|'ultra'
export type Preset={label:string,shadowMap:number,softShadows:boolean,
 fog:number,far:number,reach:number}

export const presets:Record<PresetName,Preset>={
 // fog: valley fog density; reach: multiplier on scenery draw distances; far: camera far plane.
 // fog/far: the distant horizon is drawn by cheap far-forest cards and coarse terrain LODs,
 // so the fog can open up without paying for full scenery out there.
 low:   {label:'Düşük', shadowMap:1024,softShadows:false,fog:.0042,far:620, reach:.85},
 medium:{label:'Orta', shadowMap:1024,softShadows:false,fog:.003, far:820, reach:1},
 high:  {label:'Yüksek', shadowMap:2048,softShadows:false, fog:.0022,far:1050,reach:1.25},
 ultra: {label:'Ultra', shadowMap:4096,softShadows:true, fog:.0016,far:1350,reach:1.55},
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
// Phones start a step lower: soft shadows cost battery and heat.
const coarse=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches
export const quality={name:stored()??(coarse?'medium':'high')}
// Frame-rate cap: 60 everywhere. 30 stays in the menu for whoever wants a longer battery; nothing picks
// it for the player.
const FPS='wildter.fps'
function storedFps(){try{const v=Number(localStorage.getItem(FPS));if(v===30||v===60)return v}catch{}return null}
export const frameCap={fps:storedFps()??60}
export function setFps(fps:number){frameCap.fps=fps===30?30:60;try{localStorage.setItem(FPS,String(frameCap.fps))}catch{}}
export const current=()=>presets[quality.name]
export function choose(name:PresetName){
 quality.name=name
 try{localStorage.setItem(KEY,name)}catch{}
 return current()
}
export const cycle=()=>choose(order[(order.indexOf(quality.name)+1)%order.length])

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
