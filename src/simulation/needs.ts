// Hunger, thirst and hygiene, on the game clock: a meter runs from 100 (full) to 0 over a
// number of game hours. Time is read from the day cycle, so sleeping drains them too.
import type {DayCycle} from './time.ts'

export const NEEDS={
 // Game hours from full to empty.
 hungerHours:30,thirstHours:16,hygieneHours:40,
 // How much each item restores.
 fruit:{hunger:10,thirst:6},cookedFish:{hunger:38,thirst:0},water:{thirst:45},
 // Below this a meter slows the player down (no running) and the HUD warns.
 low:15,
} as const

export type NeedKey='hunger'|'thirst'|'hygiene'

export class Needs {
 hunger=100
 thirst=100
 hygiene=100
 private last=-1

 reset(){this.hunger=this.thirst=this.hygiene=100;this.last=-1}

 // Absolute game minutes; jumps over 12 h (a fresh load) are ignored.
 step(time:DayCycle,running=false,dirty=0){
  const now=(time.day-1)*1440+time.minutes
  if(this.last<0||now<this.last||now-this.last>720){this.last=now;return}
  const h=(now-this.last)/60
  this.last=now
  this.hunger=Math.max(0,this.hunger-100*h/NEEDS.hungerHours)
  this.thirst=Math.max(0,this.thirst-100*h/NEEDS.thirstHours*(running?1.6:1))
  // Mud, sweat and smoke: dirt builds faster when running or splashed by the truck.
  this.hygiene=Math.max(0,this.hygiene-100*h/NEEDS.hygieneHours*(1+(running?.5:0)+dirty))
 }
 // A sleep moves the clock a long way at once: drain for those hours as well.
 slept(hours:number){
  this.hunger=Math.max(0,this.hunger-100*hours/NEEDS.hungerHours*.6)
  this.thirst=Math.max(0,this.thirst-100*hours/NEEDS.thirstHours*.6)
  this.last=-1
 }
 eat(item:'fruit'|'cookedFish'){
  const f=NEEDS[item]
  this.hunger=Math.min(100,this.hunger+f.hunger)
  this.thirst=Math.min(100,this.thirst+f.thirst)
 }
 drink(amount:number=NEEDS.water.thirst){this.thirst=Math.min(100,this.thirst+amount)}
 wash(){this.hygiene=100}
 get weak(){return this.hunger<NEEDS.low||this.thirst<NEEDS.low}
 warning(){
  if(this.thirst<NEEDS.low)return 'Çok susadın · su iç'
  if(this.hunger<NEEDS.low)return 'Çok acıktın · bir şey ye'
  if(this.hygiene<NEEDS.low)return 'Çok kirlendin · çeşmede ya da gölde yıkan'
  return ''
 }
 snapshot(){return {hunger:Math.round(this.hunger),thirst:Math.round(this.thirst),hygiene:Math.round(this.hygiene)}}
 restore(d:unknown){
  const o=d as Partial<Record<NeedKey,unknown>>|null
  if(!o||typeof o!=='object')return
  for(const k of ['hunger','thirst','hygiene'] as NeedKey[]){const v=o[k];if(typeof v==='number'&&Number.isFinite(v))this[k]=Math.max(0,Math.min(100,v))}
  this.last=-1
 }
}
