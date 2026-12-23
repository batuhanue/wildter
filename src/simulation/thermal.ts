import {valley,snowAt} from '../valley.ts'
import {surfaceAt} from '../world.ts'
import {FIRE_BURN,type Campfire} from './camp.ts'
import type {DayState} from './time.ts'

// Authoritative player body warmth & environmental temperature simulation.
// Nighttime, high-altitude snow, and water chill the player on foot;
// proximity to lit campfires and sitting inside the running vehicle warm them back up.

export type ThermalStatus='Isınıyor'|'Sıcak'|'Serin'|'Üşüyor'|'Donuyor!'

export type ThermalState={
 warmth:number
 ambientC:number
 fireBonus:number
 warming:boolean
 chilling:boolean
 sheltered:boolean
 status:ThermalStatus
}

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))

export class ThermalSystem {
 warmth=100
 ambientC=16
 fireBonus=0
 warming=false
 chilling=false
 sheltered=true

 reset(){
  this.warmth=100
  this.ambientC=16
  this.fireBonus=0
  this.warming=false
  this.chilling=false
  this.sheltered=true
 }

 ambientAt(x:number,z:number,cycle:DayState):number{
  // Valley daytime ~17°C, twilight ~9°C, valley night ~1°C
  let temp=1+cycle.daylight*16+cycle.twilight*2
  if(valley)temp-=snowAt(x,z)*14
  if(surfaceAt(x,z)==='water')temp-=8
  return Math.round(temp*10)/10
 }

 fireHeatAt(x:number,z:number,fires:Campfire[]):number{
  let heat=0
  for(const f of fires){
   if(!f.lit||f.fuel<=0)continue
   const d=Math.hypot(x-f.x,z-f.z)
   if(d>=FIRE_BURN.warmRadius)continue
   const falloff=Math.pow(1-d/FIRE_BURN.warmRadius,1.5)
   const fuelScale=Math.min(1,.45+(f.fuel/60)*.55)
   heat=Math.min(1,heat+falloff*fuelScale)
  }
  return heat
 }

 step(dt:number,pos:{x:number,y:number,z:number},inVehicle:boolean,engineRunning:boolean,fires:Campfire[],cycle:DayState,rain=0){
  if(!Number.isFinite(dt)||dt<=0)return
  // Rain on the back takes the warmth of a mild day; a roof or the cab keeps it off.
  this.ambientC=Math.round((this.ambientAt(pos.x,pos.z,cycle)-(inVehicle?0:8*rain))*10)/10
  this.fireBonus=this.fireHeatAt(pos.x,pos.z,fires)
  this.sheltered=inVehicle

  let delta=0
  if(this.fireBonus>.04){
   // Standing close to a lit campfire warms rapidly; closer = faster.
   delta=this.fireBonus*14.5
  }else if(inVehicle){
   // Inside the truck cab: running engine heater warms steadily; parked cab shields from wind.
   if(engineRunning)delta=6.5
   else if(this.ambientC<0)delta=this.ambientC*.08
   else if(this.warmth<85)delta=1.8
  }else if(this.ambientC<12){
   // Exposed to cold air on foot: chill accelerates in deep night, snow, or water.
   delta=-(12-this.ambientC)*.24
  }else{
   // Mild daytime sun gently restores warmth.
   delta=1.6
  }

  const prev=this.warmth
  this.warmth=clamp(this.warmth+delta*dt,0,100)
  this.warming=delta>.2&&(this.fireBonus>.04||(inVehicle&&engineRunning&&prev<99.5))
  this.chilling=delta<-.15&&this.warmth<99.5
 }

 // Resting in a tent shelters from cold; a lit campfire nearby restores full warmth.
 restInTent(tentPos:{x:number,z:number},fires:Campfire[]){
  const nearLitFire=fires.some(f=>f.lit&&f.fuel>0&&Math.hypot(tentPos.x-f.x,tentPos.z-f.z)<=10)
  this.warmth=nearLitFire?100:Math.min(100,Math.max(this.warmth+45,75))
 }

 status():ThermalStatus{
  if(this.fireBonus>.04&&this.warmth<99)return 'Isınıyor'
  if(this.warmth>=70)return 'Sıcak'
  if(this.warmth>=40)return 'Serin'
  if(this.warmth>=15)return 'Üşüyor'
  return 'Donuyor!'
 }

 state():ThermalState{
  return {
   warmth:this.warmth,
   ambientC:this.ambientC,
   fireBonus:this.fireBonus,
   warming:this.warming,
   chilling:this.chilling,
   sheltered:this.sheltered,
   status:this.status()
  }
 }
}
