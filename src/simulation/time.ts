// Authoritative day-night cycle state for Wildter.
// Time is tracked in continuous in-game minutes [0, 1440) so lighting, shadows,
// sleep transitions, and future multiplayer replication share one deterministic clock.

export type DayPhase='Gece'|'Şafak'|'Sabah'|'Öğle'|'Akşamüstü'|'Gün batımı'|'Alacakaranlık'

export type DayState={
 day:number
 minutes:number
 hours:number
 timeText:string
 phase:DayPhase
 sunElevation:number
 sunDir:{x:number,y:number,z:number}
 moonDir:{x:number,y:number,z:number}
 daylight:number
 twilight:number
 night:number
 isNight:boolean
}

export type SleepResult={
 hoursSlept:number
 day:number
 timeText:string
}

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
const smoothstep=(e0:number,e1:number,x:number)=>{
 const t=clamp((x-e0)/(e1-e0),0,1)
 return t*t*(3-2*t)
}

export const DAY_MINUTES=1440
export const DEFAULT_START_MINUTES=9*60 // 09:00 bright morning
// 1.2 in-game minutes per real second => 20 real minutes per full 24h cycle (50 s per game hour).
// Players found the 10-minute day rushed: night fell before a camp was set up.
export const DEFAULT_MINUTES_PER_SEC=1.2

export class DayCycle {
 day=1
 minutes=DEFAULT_START_MINUTES
 minutesPerSec=DEFAULT_MINUTES_PER_SEC
 paused=false

 reset(){
  this.day=1
  this.minutes=DEFAULT_START_MINUTES
  this.paused=false
 }

 setTime(hours:number){
  if(!Number.isFinite(hours))return
  const wrapped=((hours%24)+24)%24
  this.minutes=wrapped*60
 }

 step(dt:number){
  if(this.paused||!Number.isFinite(dt)||dt<=0)return
  this.minutes+=dt*this.minutesPerSec
  while(this.minutes>=DAY_MINUTES){
   this.minutes-=DAY_MINUTES
   this.day++
  }
 }

 // Advance clock to the next occurrence of targetHour (0..23.99).
 // If targetHour is within the next 15 minutes, advances to the same hour on the next day.
 sleepUntil(targetHour:number):SleepResult{
  const targetMin=((targetHour%24)+24)%24*60
  let delta=targetMin-this.minutes
  if(delta<=15){
   delta+=DAY_MINUTES
   this.day++
  }
  this.minutes=targetMin
  const hoursSlept=Math.round((delta/60)*10)/10
  return {hoursSlept,day:this.day,timeText:this.format()}
 }

 // Advance clock by a chosen number of hours (1..24), rolling over days as needed.
 sleepHours(hours:number):SleepResult{
  const clamped=clamp(Number.isFinite(hours)?hours:8,1,24)
  const delta=clamped*60
  this.minutes+=delta
  while(this.minutes>=DAY_MINUTES){
   this.minutes-=DAY_MINUTES
   this.day++
  }
  const hoursSlept=Math.round(clamped*10)/10
  return {hoursSlept,day:this.day,timeText:this.format()}
 }

 // Advance clock to the next morning (default 07:00).
 sleepUntilMorning(targetHour=7):SleepResult{
  return this.sleepUntil(targetHour)
 }

 format(){
  const total=Math.floor(this.minutes)%DAY_MINUTES
  const h=Math.floor(total/60)
  const m=total%60
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
 }

 phase():DayPhase{
  const h=this.minutes/60
  if(h<5||h>=21)return 'Gece'
  if(h<7)return 'Şafak'
  if(h<11.5)return 'Sabah'
  if(h<16)return 'Öğle'
  if(h<18.5)return 'Akşamüstü'
  if(h<20.25)return 'Gün batımı'
  return 'Alacakaranlık'
 }

 /** The sky now, or at another minute of the day. */
 state(minutes=this.minutes):DayState{
  const hours=minutes/60
  // Sun rises at 06:00 (angle 0), peaks at 12:30 (~58° elevation), sets at 19:00 (angle π).
  const angle=((hours-6)/24)*Math.PI*2
  const sinA=Math.sin(angle)
  const cosA=Math.cos(angle)
  // Tilted solar arc so midday sits nicely in the southern sky (+Z/+X like default valley sun).
  const sx=cosA*.82+.18
  const sy=sinA*.86
  const sz=.48+sinA*.24
  const len=Math.hypot(sx,sy,sz)||1
  const sunDir={x:sx/len,y:sy/len,z:sz/len}
  const moonDir={x:-sunDir.x,y:-sunDir.y,z:-sunDir.z}
  const sunElevation=sunDir.y
  const daylight=smoothstep(-.08,.18,sunElevation)
  const twilight=smoothstep(-.18,.02,sunElevation)*(1-smoothstep(.06,.30,sunElevation))
  const night=1-daylight
  return {
   day:this.day,
   minutes,
   hours,
   timeText:this.format(),
   phase:this.phase(),
   sunElevation,
   sunDir,
   moonDir,
   daylight,
   twilight,
   night,
   isNight:sunElevation<-.04
  }
 }
}
