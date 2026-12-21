// Mixing rules for the world layers: tyre roll per surface, wheel spin and the meadow bed.
// Pure functions so the crossfades can be tested without Web Audio.
export type WorldClip={id:string,family:'tire'|'spin'|'ambience',surface?:string,speed?:number,time?:string}
export type Weights=Record<string,{gain:number,rate:number}>
const clamp=(n:number,l=0,h=1)=>Math.max(l,Math.min(h,n))

// Game surface (and the snow field on top of it) -> the recording family that covers it.
// Shallow water has no recording yet: wading borrows the mud squelch.
const COVER:Record<string,string>={asphalt:'asphalt',gravel:'gravel',dirt:'dirt',mud:'mud',rock:'rock',grass:'grass',water:'mud',snow:'snow'}
export const soundSurface=(kind:string,snow=0)=>snow>.5&&kind!=='asphalt'&&kind!=='water'&&kind!=='mud'?'snow':COVER[kind]??'dirt'

// Tyre roll for one surface at ground speed v (m/s). Between two recording speeds the two
// clips crossfade at equal power; outside them the nearest clip is pitched and levelled.
// Below the slowest recording the roll fades towards silence at a standstill.
export function tireMix(clips:readonly WorldClip[],surface:string,v:number):Weights{
 const out:Weights={}
 v=Math.abs(v)
 if(!Number.isFinite(v)||v<.15)return out
 const set=clips.filter(c=>c.family==='tire'&&c.surface===surface).sort((a,b)=>a.speed!-b.speed!)
 if(!set.length)return out
 const first=set[0],last=set.at(-1)!
 if(v<=first.speed!){
  const x=v/first.speed!
  const g=clamp((v-.15)/(first.speed!*.9))
  out[first.id]={gain:g*(2-g),rate:.78+.22*x}
  return out
 }
 if(v>=last.speed!){
  const x=v/last.speed!
  out[last.id]={gain:clamp(x**.45,1,1.7),rate:clamp(x**.28,1,1.3)}
  return out
 }
 let i=0
 while(v>set[i+1].speed!)i++
 const a=set[i],b=set[i+1],x=clamp(Math.log(v/a.speed!)/Math.log(b.speed!/a.speed!))
 out[a.id]={gain:Math.cos(x*Math.PI/2),rate:clamp((v/a.speed!)**.2,1,1.2)}
 out[b.id]={gain:Math.sin(x*Math.PI/2),rate:clamp((v/b.speed!)**.2,.85,1)}
 for(const k in out)if(out[k].gain<.001)delete out[k]
 return out
}

// Wheel spin: how much faster the tread runs than the ground (m/s), on a soft surface.
const SOFT:Record<string,number>={mud:1,water:1,dirt:.75,grass:.65,gravel:.6,snow:.6,rock:.25,asphalt:0}
export function spinMix(clips:readonly WorldClip[],surface:string,spin:number):Weights{
 const clip=clips.find(c=>c.family==='spin')
 const gain=clamp((spin-.7)/4)*(SOFT[surface]??.5)
 return clip&&gain>.001?{[clip.id]:{gain,rate:.9+.3*clamp(spin/22)}}:{}
}

// Meadow bed: birdsong by day, crickets from dusk through the night, equal power between.
export function ambienceMix(clips:readonly WorldClip[],daylight:number,twilight:number):Weights{
 const day=clips.find(c=>c.family==='ambience'&&c.time==='day'),dusk=clips.find(c=>c.family==='ambience'&&c.time==='dusk')
 const x=clamp(1-daylight+twilight*.6)
 const out:Weights={}
 if(day&&x<.999)out[day.id]={gain:Math.cos(x*Math.PI/2),rate:1}
 if(dusk&&x>.001)out[dusk.id]={gain:Math.sin(x*Math.PI/2),rate:1}
 return out
}

// Exponential follow, so a wheel crossing a road edge blends rather than flips the sound.
export function follow(level:Record<string,number>,target:Record<string,number>,dt:number,tau:number){
 const k=1-Math.exp(-Math.max(0,dt)/tau)
 for(const key of new Set([...Object.keys(level),...Object.keys(target)])){
  const v=(level[key]??0)+((target[key]??0)-(level[key]??0))*k
  if(v<1e-4&&!(target[key]>0))delete level[key]
  else level[key]=v
 }
 return level
}
