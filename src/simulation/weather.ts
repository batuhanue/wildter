// The valley's weather is a pure function of the game clock: the same day and hour bring the same sky
// everywhere, a night slept through passes its showers, and nothing has to be saved. Mirrored in weather.gd.
import type {Scenario} from './terrain.ts'

export type Weather={
 /** 0 clear, 1 closed grey sky. */
 cloud:number
 /** How hard it falls now, 0 to 1. */
 rain:number
 /** How wet the ground is: soon soaked, slow to dry. */
 wet:number
 /** Thunder about, 0 to 1. */
 storm:number
}
export const CLEAR:Weather={cloud:0,rain:0,wet:0,storm:0}
/** One shower at most in each half of a day; the first day keeps its morning and gets one after lunch. */
const BLOCK=720,CHANCE=.52
export const SKY={gather:80,part:75,dry:170}

/** The same dice on both platforms: whole numbers below 2^53 only. */
export function dice(n:number,k:number){
 let h=(n*1103515+k*7919+12345)%2147483647
 for(let i=0;i<3;i++)h=(h*48271+k)%2147483647
 return h/2147483647
}
export type Spell={from:number,to:number,hard:number}
/** The shower of half-day n (0 is the first morning), in minutes from the start of the first day. */
export function spell(n:number):Spell|null{
 if(n<1)return null
 if(n===1)return {from:14.5*60,to:17.6*60,hard:.72}
 if(dice(n,0)>CHANCE)return null
 const long=130+dice(n,2)*130
 return {from:n*BLOCK+40+dice(n,1)*(BLOCK-80-long),to:n*BLOCK+40+dice(n,1)*(BLOCK-80-long)+long,hard:.42+.58*dice(n,3)}
}
const ease=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export function weatherAt(day:number,minutes:number):Weather{
 const t=(day-1)*1440+minutes,n=Math.floor(t/BLOCK),w={cloud:0,rain:0,wet:0,storm:0}
 for(let i=n-1;i<=n+1;i++){
  const s=spell(i);if(!s)continue
  w.cloud=Math.max(w.cloud,ease((t-s.from+SKY.gather)/SKY.gather)*(1-ease((t-s.to)/SKY.part)))
  // It comes in waves, and thins out before it stops.
  const fall=ease((t-s.from)/22)*(1-ease((t-s.to+34)/34))*s.hard*(.8+.2*Math.sin(t*.13+i))
  w.rain=Math.max(w.rain,fall)
  w.wet=Math.max(w.wet,t<s.from?0:Math.min(1,(t-s.from)/26)*Math.min(1,1-(t-s.to)/SKY.dry))
  if(s.hard>.8)w.storm=Math.max(w.storm,fall)
 }
 return w
}
/** What the tyres are told. */
export const groundOf=(w:Weather):Scenario=>w.wet>.62?'wet':w.wet>.2?'damp':'dry'
/** Hours until the next drop falls (0: it rains now), for the radio and for whoever watches the sky. */
export function nextRain(day:number,minutes:number,within=48):number{
 const t=(day-1)*1440+minutes
 for(let i=Math.floor(t/BLOCK)-1;i<=Math.floor((t+within*60)/BLOCK);i++){const s=spell(i);if(s&&s.to-20>t)return Math.max(0,(s.from-t)/60)}
 return Infinity
}
/** What the truck's radio says when the engine starts: the next day of sky in a few words. */
export const RADIO={rest:180}
export function forecast(day:number,minutes:number):string{
 const t=(day-1)*1440+minutes
 const clock=(m:number)=>{const h=Math.round(m/30)*30%1440;return `${String(Math.floor(h/60)).padStart(2,'0')}:${h%60?'30':'00'}`}
 for(let i=Math.floor(t/BLOCK)-1;i<=Math.floor((t+1440)/BLOCK);i++){
  const s=spell(i);if(!s||s.to-20<=t)continue
  if(s.from<=t)return `yağmur ${clock(s.to)} gibi diner`
  if(s.from>t+1440)break
  return `${Math.floor(s.from/1440)>day-1?'yarın ':''}${clock(s.from)} sularında ${s.hard>.8?'fırtına':s.hard<.55?'hafif yağmur':'yağmur'}`
 }
 return 'yarına kadar yağmur yok'
}
