import R from '@dimforge/rapier3d-compat'
import {valley,distances} from '../valley.ts'
import {height,surfaceAt,seedRandom,SIZE,type Block} from '../world.ts'
import {PLOT_SPOTS} from '../townPlans.ts'
import type {Inventory} from './inventory.ts'

// Land plots for sale and a simple wooden cabin the player builds on them.
// Three separate costs: the plot price, the builder's fee and the building materials
// (wood and metal gathered along the way). The cabin is plain timber on piles: it needs
// no levelled ground, and a nomad can own it without being tied to it.

export type PlotState={owned:boolean,wood:number,metal:number,stage:number,progress:number}
export type Plot={id:string,name:string,x:number,y:number,z:number,yaw:number,size:number,price:number,
 state:PlotState,collider?:R.Collider}
export type Wallet={money:number}

export const CABIN={
 name:'Ahşap kulübe',
 fee:600,
 wood:18,
 metal:6,
 // Seconds of work per stage once the fee is paid and the materials are in.
 stageTime:20,
 // 0 bare plot · 1 piles · 2 floor · 3 walls · 4 roof (finished)
 stages:['Boş arsa','Kazıklar','Döşeme','Duvarlar','Çatı'] as const,
 half:{w:2.6,d:3.1},
} as const
export const PLOT_REACH=6
export const FINISHED=CABIN.stages.length-1

const NAMES=['Çam Yamacı','Dere Kenarı','Kuzey Düzlük','Meşe Altı','Taş Sırt','Göl Bakışı','Yel Tepe','Kızılçam','Eski Mera','Sis Vadisi']

const fresh=():PlotState=>({owned:false,wood:0,metal:0,stage:0,progress:0})

// Deterministic plots on flat, dry grass close to (but not on) a road, clear of trees and buildings.
export function surveyPlots(blocks:Block[],count=8,seed=0x4c414e44):Plot[]{
 if(valley)return PLOT_SPOTS.slice(0,count).map(([x,z,yaw,price],i)=>({id:`plot-${String(i+1).padStart(2,'0')}`,name:NAMES[i],x,y:height(x,z),z,yaw,size:14,price,state:fresh()}))
 const rng=seedRandom(seed),plots:Plot[]=[]
 // The valley value is fixed: saved plots must stay where they were bought.
 const half=valley?940:SIZE/2-20
 const size=14
 const clear=(x:number,z:number)=>{
  if(surfaceAt(x,z)!=='grass')return false
  const e=size/2,y=height(x,z)
  for(const [dx,dz] of [[-e,-e],[e,-e],[-e,e],[e,e],[0,0],[e,0],[-e,0],[0,e],[0,-e]]){
   const s=surfaceAt(x+dx,z+dz)
   if(s==='water'||s==='mud'||s==='rock')return false
   if(Math.abs(height(x+dx,z+dz)-y)>size*.11)return false
  }
  return !blocks.some(b=>Math.abs(x-b.x)<b.w/2+e+1.5&&Math.abs(z-b.z)<b.d/2+e+1.5)
 }
 for(let i=0;i<6000&&plots.length<count;i++){
  const x=(rng()*2-1)*half,z=(rng()*2-1)*half
  if(plots.some(p=>Math.hypot(p.x-x,p.z-z)<(valley?260:60)))continue
  let yaw=rng()*Math.PI*2
  if(valley){
   const d=distances(x,z)
   if(d.edge<size*.75||d.edge>45)continue
   // Face the nearest road so the door looks toward the way in.
   const gx=distances(x+2,z).edge-distances(x-2,z).edge,gz=distances(x,z+2).edge-distances(x,z-2).edge
   if(Math.hypot(gx,gz)>.1)yaw=Math.atan2(-gx,-gz)
  }
  if(!clear(x,z))continue
  // Pricier near the village start, cheaper far out.
  const far=Math.min(1,Math.hypot(x,z)/(half||1))
  const price=Math.round((1200-700*far+rng()*150)/50)*50
  plots.push({id:`plot-${String(plots.length+1).padStart(2,'0')}`,name:NAMES[plots.length%NAMES.length],
   x,y:height(x,z),z,yaw,size,price,state:fresh()})
 }
 return plots
}

export type LandAction='buy'|'deposit'|'build'|'none'

export class LandSystem {
 plots:Plot[]
 private world:R.World
 private wallet:Wallet
 constructor(world:R.World,blocks:Block[],wallet:Wallet){
  this.world=world
  this.wallet=wallet
  this.plots=surveyPlots(blocks)
 }

 reset(){
  for(const p of this.plots){this.setCollider(p,false);p.state=fresh()}
 }

 // Builders work while the player is away: progress runs on game time.
 step(dt:number){
  if(!Number.isFinite(dt)||dt<=0)return
  for(const p of this.plots){
   const s=p.state
   if(!s.owned||s.stage===0||s.stage>=FINISHED)continue
   s.progress+=dt/CABIN.stageTime
   while(s.progress>=1&&s.stage<FINISHED){s.progress-=1;s.stage++}
   if(s.stage>=FINISHED){s.progress=0;this.setCollider(p,true)}
  }
 }

 near(x:number,z:number,reach=PLOT_REACH+7){
  let best:Plot|null=null,bd=reach
  for(const p of this.plots){const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p}}
  return best
 }
 home(){return this.plots.find(p=>p.state.stage>=FINISHED)??null}

 needs(p:Plot){return {wood:Math.max(0,CABIN.wood-p.state.wood),metal:Math.max(0,CABIN.metal-p.state.metal)}}

 action(p:Plot):LandAction{
  const s=p.state
  if(!s.owned)return 'buy'
  if(s.stage>0)return 'none'
  const n=this.needs(p)
  return n.wood>0||n.metal>0?'deposit':'build'
 }

 label(p:Plot,bag:Inventory){
  const s=p.state,n=this.needs(p)
  if(!s.owned)return `${p.name} · Satılık arsa ${p.price}₺ · [E] Satın al`
  if(s.stage>=FINISHED)return `${p.name} · ${CABIN.name} · [E] Evde uyu`
  if(s.stage>0)return `${p.name} · İnşaat: ${CABIN.stages[s.stage]} (%${Math.round((s.stage-1+s.progress)/(FINISHED-1)*100)})`
  if(n.wood>0||n.metal>0){
   const have=bag.count('wood')>0||bag.count('metal')>0
   return `${p.name} · Malzeme: Odun ${s.wood}/${CABIN.wood} · Metal ${s.metal}/${CABIN.metal}`+(have?' · [E] Malzeme bırak':' · Çantayla malzeme getir')
  }
  return `${p.name} · Malzeme tamam · [E] Ustaya ${CABIN.fee}₺ öde, inşaata başla`
 }

 buy(id:string){
  const p=this.plots.find(q=>q.id===id)
  if(!p)return {ok:false,message:'Arsa bulunamadı'}
  if(p.state.owned)return {ok:false,message:'Bu arsa zaten senin'}
  if(this.wallet.money<p.price)return {ok:false,message:`Para yetmiyor: ${p.price}₺ gerekli (sende ${Math.floor(this.wallet.money)}₺)`}
  this.wallet.money-=p.price
  p.state.owned=true
  return {ok:true,message:`${p.name} senin! Ev için ${CABIN.wood} odun, ${CABIN.metal} metal getir`}
 }

 deposit(id:string,bag:Inventory){
  const p=this.plots.find(q=>q.id===id)
  if(!p||!p.state.owned)return {ok:false,message:'Önce arsayı satın al'}
  if(p.state.stage>0)return {ok:false,message:'İnşaat zaten başladı'}
  const n=this.needs(p)
  const wood=Math.min(n.wood,bag.count('wood')),metal=Math.min(n.metal,bag.count('metal'))
  if(wood+metal<=0)return {ok:false,message:n.wood+n.metal>0?'Çantada gereken malzeme yok':'Malzeme zaten tamam'}
  if(wood)bag.remove('wood',wood)
  if(metal)bag.remove('metal',metal)
  p.state.wood+=wood;p.state.metal+=metal
  const left=this.needs(p)
  return {ok:true,message:left.wood+left.metal>0
   ?`Bırakıldı: ${wood} odun, ${metal} metal · Kalan: ${left.wood} odun, ${left.metal} metal`
   :`Malzeme tamam · [E] Ustaya ${CABIN.fee}₺ öde`}
 }

 build(id:string){
  const p=this.plots.find(q=>q.id===id)
  if(!p||!p.state.owned)return {ok:false,message:'Önce arsayı satın al'}
  if(p.state.stage>0)return {ok:false,message:'İnşaat zaten başladı'}
  const n=this.needs(p)
  if(n.wood>0||n.metal>0)return {ok:false,message:`Eksik malzeme: ${n.wood} odun, ${n.metal} metal`}
  if(this.wallet.money<CABIN.fee)return {ok:false,message:`Usta ücreti ${CABIN.fee}₺ (sende ${Math.floor(this.wallet.money)}₺)`}
  this.wallet.money-=CABIN.fee
  p.state.stage=1;p.state.progress=0
  return {ok:true,message:`Usta işe başladı · ${CABIN.name} yaklaşık ${Math.round(CABIN.stageTime*(FINISHED-1))} sn'de biter`}
 }

 // Cabin body: a solid box the truck and walker cannot pass through.
 private setCollider(p:Plot,on:boolean){
  if(!on&&p.collider){this.world.removeCollider(p.collider,true);p.collider=undefined}
  if(on&&!p.collider)p.collider=this.world.createCollider(
   R.ColliderDesc.cuboid(CABIN.half.w,1.6,CABIN.half.d).setTranslation(p.x,p.y+1.9,p.z)
    .setRotation({x:0,y:Math.sin(p.yaw/2),z:0,w:Math.cos(p.yaw/2)}))
 }

 snapshot(){
  return this.plots.filter(p=>p.state.owned).map(p=>({id:p.id,...p.state,progress:Math.round(p.state.progress*1000)/1000}))
 }
 restore(data:unknown){
  this.reset()
  if(!Array.isArray(data))return false
  const num=(v:unknown,max:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,v)):0
  for(const d of data.slice(0,this.plots.length)){
   const p=this.plots.find(q=>q.id===(d as {id?:unknown})?.id)
   if(!p)continue
   const s=d as Partial<PlotState>
   p.state={owned:true,wood:Math.floor(num(s.wood,CABIN.wood)),metal:Math.floor(num(s.metal,CABIN.metal)),
    stage:Math.floor(num(s.stage,FINISHED)),progress:num(s.progress,.999)}
   if(p.state.stage>=FINISHED)this.setCollider(p,true)
  }
  return true
 }
}
