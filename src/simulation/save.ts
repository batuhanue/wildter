// Saved game: everything a player needs to carry on where they left off. Plain JSON, small
// (≈2 KB), versioned. The same document goes to localStorage and, when signed in, to the
// player's account on the game server. Loading validates every field: a damaged or foreign
// document changes nothing it cannot read.
import type {Game} from './game.ts'
import {height,SIZE} from '../world.ts'
import {ranges,type Range} from './drive.ts'

export const SAVE_VERSION=1
export type SaveData={
 v:number,at:number,
 truck:{x:number,z:number,yaw:number,range:Range,handbrake:boolean},
 freight:{money:number,deliveries:number},
 time:{day:number,minutes:number},
 warmth:number,
 camp:unknown,
 mark?:[number,number]|null,
 land?:unknown,
 story?:unknown
}
const num=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)

export function saveGame(g:Game,now=Date.now()):SaveData{
 const b=g.chassis,p=b.translation(),q=b.rotation()
 // Heading only: the truck is set down upright on load.
 const yaw=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x))
 // On foot, the truck stays where it was parked; the player resumes in the driver's seat.
 return {v:SAVE_VERSION,at:now,
  truck:{x:round(p.x),z:round(p.z),yaw:round(yaw,3),range:g.drive.range,handbrake:g.drive.handbrake},
  freight:g.freight.save(),
  time:{day:g.time.day,minutes:round(g.time.minutes,1)},
  warmth:round(g.thermal.warmth,1),
  camp:g.camp.snapshot(),
  mark:g.mark?[round(g.mark.x,1),round(g.mark.z,1)]:null,
  land:g.land.snapshot(),story:g.story.snapshot()}
}
const round=(v:number,d=2)=>Math.round(v*10**d)/10**d

// Progress worth keeping: a fresh game is not uploaded over an account's real save.
export const progress=(s:SaveData|null)=>!s?0:s.freight.money+(Array.isArray(s.land)?s.land.length*1000:0)+s.freight.deliveries*100+(s.time.day-1)*50+
 (Array.isArray((s.camp as {collected?:unknown[]})?.collected)?(s.camp as {collected:unknown[]}).collected.length:0)

export function parseSave(raw:unknown):SaveData|null{
 const d=raw as SaveData|null
 if(!d||typeof d!=='object'||d.v!==SAVE_VERSION||!num(d.at))return null
 const t=d.truck,f=d.freight,time=d.time
 if(!t||!num(t.x)||!num(t.z)||!num(t.yaw)||!f||!num(f.money)||!num(f.deliveries)||!time||!num(time.day)||!num(time.minutes))return null
 return d
}

export function loadGame(g:Game,raw:unknown){
 const d=parseSave(raw)
 if(!d)return false
 g.freight.abandon()
 g.freight.load(d.freight)
 g.time.day=Math.max(1,Math.floor(d.time.day))
 g.time.minutes=Math.max(0,Math.min(1439.9,d.time.minutes))
 if(num(d.warmth))g.thermal.warmth=Math.max(5,Math.min(100,d.warmth))
 g.camp.clock=(g.time.day-1)*1440+g.time.minutes
 g.camp.restore(d.camp)
 g.mark=Array.isArray(d.mark)&&d.mark.every(v=>num(v)&&Math.abs(v)<SIZE/2)?{x:d.mark[0],z:d.mark[1]}:null
 g.land.restore(d.land);g.story.restore(d.story)
 g.board()
 const {x,z,yaw}=d.truck
 const before=g.resets
 if(Math.max(Math.abs(x),Math.abs(z))<SIZE/2-4){
  try{g.reset({x,y:height(x,z)+1.35,z})}catch{/* blocked spot: the default start is used */}
 }
 if(g.resets===before)g.reset()
 const p=g.chassis.translation()
 // Only turn the truck if it really was set down at the saved spot.
 if(Math.hypot(p.x-x,p.z-z)<.5){
  g.turn(yaw)
 }
 if((ranges as readonly string[]).includes(d.truck.range))g.drive.range=d.truck.range
 g.drive.handbrake=!!d.truck.handbrake
 return true
}

// Lets a truck that was just set down come to rest on its springs, so the player never sees it
// drop. Runs the fixed simulation until it is still (at most two seconds of game time).
export function settle(g:Game,park=true){
 g.drive.handbrake=park
 let still=0
 for(let i=0;i<120&&still<6;i++){
  g.step({tick:g.tick,throttle:0,steer:0,brake:1,actions:0})
  const v=g.chassis.linvel()
  still=i>10&&Math.hypot(v.x,v.y,v.z)<.02?still+1:0
 }
}
