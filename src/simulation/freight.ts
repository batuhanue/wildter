import type {Stop} from '../valleyProps.ts'
import {seedRandom} from '../world.ts'

// Timber haulage: pick a job on the board, drive to the logging yard, stop inside the yard
// to load logs onto the roof rack, then bring them to the sawmill depot named in the job.
// Hard knocks bruise the load (lower pay); rolling the truck past ~60° or a recovery spills
// it (job failed). Pure state: the Game feeds it the chassis motion every fixed step, the
// client only reads it and calls accept / abandon.

export const FREIGHT={
 loadSeconds:6,unloadSeconds:5,stopSpeed:.7,
 logMass:70,minLogs:3,maxLogs:5,
 // Velocity change in one 60 Hz step that starts to hurt the load (about 13 g).
 knock:2.2,knockDamage:9,
 // Up-vector height under which the logs slide off (roll or pitch past ~60°).
 spillUp:.5,
 offers:3,roadFactor:1.35
} as const

export type Job={id:string,from:Stop,to:Stop,logs:number,pay:number,distance:number,par:number,express:boolean}
export type Phase='idle'|'toYard'|'loading'|'toDepot'|'unloading'
export type FreightEvent={text:string,seconds:number,tone:'info'|'good'|'bad'}
export type Motion={x:number,y:number,z:number,vx:number,vy:number,vz:number,up:number,onFoot:boolean}

export class Freight {
 money=0
 deliveries=0
 offers:Job[]=[]
 active?:Job
 // Logs on the rack and their state, 0..100.
 cargo?:{logs:number,condition:number}
 progress=0
 elapsed=0
 events:FreightEvent[]=[]
 private round=0
 private prev?:{vx:number,vy:number,vz:number}
 readonly yards:Stop[]
 readonly depots:Stop[]
 private seed:number
 constructor(yards:Stop[],depots:Stop[],seed=7){this.yards=yards;this.depots=depots;this.seed=seed;this.refresh()}

 get phase():Phase{
  if(!this.active)return 'idle'
  if(!this.cargo)return this.progress>0?'loading':'toYard'
  return this.progress>0?'unloading':'toDepot'
 }
 // Where the player should drive next.
 get target():Stop|undefined{
  if(!this.active)return undefined
  return this.cargo?this.active.to:this.active.from
 }

 refresh(){
  this.offers=[]
  if(!this.yards.length||!this.depots.length)return
  const rng=seedRandom(this.seed*7919+this.round++*104729)
  const used=new Set<string>()
  for(let i=0;i<FREIGHT.offers*4&&this.offers.length<FREIGHT.offers;i++){
   const from=this.yards[Math.floor(rng()*this.yards.length)],to=this.depots[Math.floor(rng()*this.depots.length)]
   const key=from.id+to.id
   if(used.has(key))continue
   used.add(key)
   const logs=FREIGHT.minLogs+Math.floor(rng()*(FREIGHT.maxLogs-FREIGHT.minLogs+1))
   const express=rng()<.3
   const distance=Math.hypot(from.x-to.x,from.z-to.z)*FREIGHT.roadFactor
   const pay=Math.round((120+distance/1000*260)*(1+(logs-3)*.18)*(express?1.35:1)/5)*5
   // Par time for the haul leg only (loaded): express jobs want a brisk drive.
   const par=Math.round(distance/(express?9:6.5)+60)
   this.offers.push({id:`job-${this.round}-${i}`,from,to,logs,pay,distance,par,express})
  }
 }

 accept(id:string){
  if(this.active)return {ok:false,message:'Önce elindeki işi bitir ya da bırak'}
  const job=this.offers.find(j=>j.id===id)
  if(!job)return {ok:false,message:'Bu iş artık yok'}
  this.active=job;this.progress=0;this.elapsed=0;this.cargo=undefined
  return {ok:true,message:`İş alındı · ${job.from.name} kesim alanına git, ${job.logs} tomruk yükle`}
 }

 abandon(){
  if(!this.active)return {ok:false,message:'Aktif iş yok'}
  const lost=!!this.cargo
  this.clear()
  this.refresh()
  return {ok:true,message:lost?'İş bırakıldı · tomruklar kesim alanına geri gönderildi':'İş bırakıldı'}
 }

 // Recovery or a rollover: the logs are gone and the job fails.
 spill(text:string){
  if(!this.active||!this.cargo)return
  this.clear()
  this.refresh()
  this.say(text,4,'bad')
 }

 step(dt:number,m:Motion){
  const prev=this.prev
  this.prev={vx:m.vx,vy:m.vy,vz:m.vz}
  if(!this.active)return
  if(this.cargo){
   this.elapsed+=dt
   if(m.up<FREIGHT.spillUp){this.spill('Araç devrildi · tomruklar düştü, iş başarısız');return}
   if(prev){
    const dv=Math.hypot(m.vx-prev.vx,m.vy-prev.vy,m.vz-prev.vz)
    if(dv>FREIGHT.knock){
     const before=this.cargo.condition
     this.cargo.condition=Math.max(0,before-(dv-FREIGHT.knock)*FREIGHT.knockDamage)
     if(Math.floor(before/10)!==Math.floor(this.cargo.condition/10))this.say(`Sert darbe · yük durumu %${Math.round(this.cargo.condition)}`,2.2,'bad')
    }
   }
  }
  const stop=this.target!
  const inside=Math.hypot(m.x-stop.x,m.z-stop.z)<stop.radius&&Math.abs(m.y-stop.y)<8
  const still=Math.hypot(m.vx,m.vz)<FREIGHT.stopSpeed&&!m.onFoot&&m.up>.85
  if(!inside||!still){this.progress=0;return}
  const total=this.cargo?FREIGHT.unloadSeconds:FREIGHT.loadSeconds
  this.progress=Math.min(1,this.progress+dt/total)
  if(this.progress<1)return
  this.progress=0
  if(!this.cargo){
   this.cargo={logs:this.active.logs,condition:100}
   this.elapsed=0
   this.say(`${this.active.logs} tomruk yüklendi · ${this.active.to.name} deposuna götür`,3.5,'good')
  }else this.deliver()
 }

 // Pay for the load: condition scales it, a quick haul earns a bonus, a late express loses.
 quote(){
  const job=this.active,c=this.cargo
  if(!job||!c)return 0
  const care=Math.max(.3,c.condition/100)
  const time=this.elapsed<=job.par?1.2:job.express?.6:1
  return Math.round(job.pay*care*time/5)*5
 }

 private deliver(){
  const job=this.active!,c=this.cargo!
  const earned=this.quote()
  const onTime=this.elapsed<=job.par
  this.money+=earned
  this.deliveries++
  this.clear()
  this.refresh()
  this.say(`Teslim edildi · +${earned} ₺ · yük %${Math.round(c.condition)}${onTime?' · zamanında, %20 prim':job.express?' · ekspres iş geç kaldı':''}`,5,'good')
 }

 private clear(){this.active=undefined;this.cargo=undefined;this.progress=0;this.elapsed=0}
 private say(text:string,seconds:number,tone:FreightEvent['tone']){this.events.push({text,seconds,tone})}

 save(){return {money:this.money,deliveries:this.deliveries}}
 load(data:unknown){
  const d=data as {money?:unknown,deliveries?:unknown}|null
  if(d&&Number.isFinite(d.money)&&Number.isFinite(d.deliveries)){
   this.money=Math.max(0,Math.floor(d.money as number))
   this.deliveries=Math.max(0,Math.floor(d.deliveries as number))
  }
 }
}
