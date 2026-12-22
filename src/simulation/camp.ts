import R from '@dimforge/rapier3d-compat'
import {valley,distances} from '../valley.ts'
import {height,surfaceAt,seedRandom,SIZE,type Block} from '../world.ts'
import type {Service} from '../townPlans.ts'
import {Inventory,ITEMS,type InventoryItemId} from './inventory.ts'
import type {DayCycle,SleepResult} from './time.ts'
import {CABIN,FINISHED,PLOT_REACH,type LandSystem,type Plot} from './land.ts'
import {Needs} from './needs.ts'

// Authoritative on-foot trunk, inventory storage, foraging, campfire (with burn timer & stoking) and tent state.
// Every mutable world item carries a stable ID so future multiplayer replication
// can sync interactions as discrete validated commands (see Network Architecture §8).

export type ItemKind='wood'|'metal'|'pallet'
export type Pickup={id:string,kind:ItemKind,x:number,y:number,z:number,yaw:number,collected:boolean}
export type Campfire={id:string,x:number,y:number,z:number,yaw:number,lit:boolean,litAt:number,fuel:number,maxFuel:number,collider:R.Collider}
export type Tent={id:string,x:number,y:number,z:number,yaw:number,collider:R.Collider}
// Survival world: taps on the water tanks, fruit trees, market doors, firewood racks, job boards.
export type Fountain={id:string,x:number,y:number,z:number}
export type FruitTree={id:string,x:number,y:number,z:number,r:number,readyAt:number}
export type Shop={id:string,x:number,y:number,z:number}
export type Rack={id:string,x:number,y:number,z:number,readyAt:number}
export const RACK={wood:3,refillMin:12*60} as const
export const SHOP={rod:120,axe:180,bottle:15,battery:12} as const
// Flashlight: game minutes one battery lasts.
export const TORCH={minutes:240}
export const CHOP={wood:2,cooldownMin:8*60} as const
export const PALLET_WOOD=4
export const FISH={seconds:6,chance:.55} as const

export type FocusTarget=
 |{kind:'trunk',action:'open'|'matches'|'close',label:string}
 |{kind:'pickup',item:Pickup,label:string}
 |{kind:'fire',fire:Campfire,canLight:boolean,label:string}
 |{kind:'tent',tent:Tent,label:string}
 |{kind:'plot',plot:Plot,label:string}
 |{kind:'fountain',fountain:Fountain,label:string}
 |{kind:'water',label:string}
 |{kind:'fruit',tree:FruitTree,label:string}
 |{kind:'chop',tree:Block,label:string}
 |{kind:'shop',shop:Shop,label:string}
 |{kind:'rack',rack:Rack,label:string}
 |{kind:'board',label:string}

export const CAMP_COST={wood:3,metal:3} as const
export const CAMP_REACH={trunk:2.55,pickup:2.65,fire:2.75,tent:3.1} as const
export const FIRE_BURN={initial:180,perWood:90,max:420,warmRadius:7.5} as const
export const BACKPACK_SLOTS=8
export const TRUNK_SLOTS=12

export function formatDuration(seconds:number){
 const s=Math.max(0,Math.ceil(seconds))
 const m=Math.floor(s/60)
 const rem=s%60
 return `${m}:${String(rem).padStart(2,'0')}`
}

export class CampSystem {
 trunkOpen=false
 // Smooth visual angle 0..1 stepped in fixed simulation or view interpolation
 trunkTarget=0
 backpack=new Inventory(BACKPACK_SLOTS)
 trunk=new Inventory(TRUNK_SLOTS)
 pickups:Pickup[]=[]
 fires:Campfire[]=[]
 tents:Tent[]=[]
 land?:LandSystem
 needs=new Needs()
 fountains:Fountain[]=[]
 fruitTrees:FruitTree[]=[]
 shops:Shop[]=[]
 racks:Rack[]=[]
 boards:Shop[]=[]
 // Game minutes since day 1 00:00, set by the game each step (fruit regrowth, chop cooldowns).
 clock=0
 // Money for the shops (the freight account), wired by the game.
 wallet?:{get():number,spend(n:number):boolean}
 // Feedback raised outside an interaction (a fish biting), drained by the HUD.
 messages:string[]=[]
 // Seconds left on a cast line; 0 when not fishing.
 fishing=0
 // Flashlight: on/off and the charge (0-100) of the battery in it. Lit only on foot.
 torchOn=false
 torchCharge=100
 walking=false
 private torchClock=-1
 private chopped=new Map<Block,number>()
 private nextId=1
 private world:R.World
 private blocks:Block[]

 constructor(world:R.World,blocks:Block[],services:Service[]=[]){
  this.world=world
  this.blocks=blocks
  this.trunk.add('matches',1)
  this.trunk.add('bottle',1)
  this.backpack.add('flashlight',1)
  this.backpack.add('battery',2)
  this.spawnPickups()
  this.spawnSurvival(services)
 }

 // Backward-compatible summary accessors backed by the slot-based Inventory containers.
 get matchesInTrunk(){return this.trunk.count('matches')>0}
 get inventory(){
  return {
   matches:this.backpack.count('matches')>0,
   wood:this.backpack.count('wood'),
   metal:this.backpack.count('metal')
  }
 }

 reset(){
  this.trunkOpen=false
  this.trunkTarget=0
  this.backpack.clear()
  this.trunk.clear()
  this.trunk.add('matches',1)
  this.trunk.add('bottle',1)
  this.backpack.add('flashlight',1)
  this.backpack.add('battery',2)
  this.torchOn=false;this.torchCharge=100
  this.needs.reset()
  this.fishing=0
  this.chopped.clear()
  for(const t of this.fruitTrees)t.readyAt=0
  for(const k of this.racks)k.readyAt=0
  for(const p of this.pickups)p.collected=false
  for(const f of this.fires)this.world.removeCollider(f.collider,true)
  for(const t of this.tents)this.world.removeCollider(t.collider,true)
  this.fires=[]
  this.tents=[]
  this.nextId=1
 }

 // Advance active campfire burn timers; fires extinguish when fuel reaches zero.
 step(dt:number){
  if(!Number.isFinite(dt)||dt<=0)return
  this.stepTorch()
  for(const fire of this.fires){
   if(!fire.lit)continue
   fire.fuel=Math.max(0,fire.fuel-dt)
   if(fire.fuel<=0)fire.lit=false
  }
  if(this.fishing>0&&(this.fishing-=dt)<=0){
   this.fishing=0
   if(Math.random()<FISH.chance){
    const got=this.backpack.add('fish',1)
    this.messages.push(got?'Balık yakaladın! · Ateşte pişir':'Balık kaçtı · çantada yer yok')
   }else this.messages.push('Balık oltadan kaçtı · tekrar dene')
  }
 }

 // The valley says where its taps, shops, racks and boards are; the lab has one of the first two.
 private spawnSurvival(services:Service[]){
  const list:Service[]=valley?services:[{kind:'water',x:5,z:-60},{kind:'market',x:-19,z:-50}]
  const at=(kind:Service['kind'],id:string)=>list.filter(q=>q.kind===kind&&surfaceAt(q.x,q.z)!=='water')
   .map((q,i)=>({id:`${id}-${i+1}`,x:q.x,y:height(q.x,q.z),z:q.z}))
  this.fountains=at('water','fountain')
  this.shops=at('market','shop')
  this.boards=at('board','board')
  this.racks=at('wood','rack').map(k=>({...k,readyAt:0}))
  this.fruitTrees=valley?at('fruit','apple').map(t=>({...t,r:1.5,readyAt:0}))
   :this.blocks.filter(b=>b.kind==='tree').flatMap((t,i)=>i%5===2?[{id:`fruit-${i}`,x:t.x,y:height(t.x,t.z),z:t.z,r:Math.max(.6,t.w/2),readyAt:0}]:[])
 }
 // Open water within a few metres of the player (lake shore, river bank).
 nearWater(p:{x:number,z:number}){
  for(let k=0;k<8;k++){const a=k*Math.PI/4;if(surfaceAt(p.x+Math.cos(a)*2.6,p.z+Math.sin(a)*2.6)==='water')return true}
  return surfaceAt(p.x,p.z)==='water'
 }
 eat(){
  const id=this.backpack.count('cookedFish')?'cookedFish':this.backpack.count('fruit')?'fruit':null
  if(!id)return this.backpack.count('fish')?'Çiğ balık yenmez · önce yanan ateşte pişir':'Yiyecek yok · meyve topla ya da balık tut'
  this.backpack.remove(id,1);this.needs.eat(id)
  return id==='fruit'?`Elma yedin · tokluk %${Math.round(this.needs.hunger)}`:`Pişmiş balık yedin · tokluk %${Math.round(this.needs.hunger)}`
 }
 drink(){
  if(!this.backpack.count('water'))return this.backpack.count('bottle')?'Matara boş · su tankından ya da gölden doldur':'Mataran yok · bagajdan al'
  this.backpack.remove('water',1);this.backpack.add('bottle',1);this.needs.drink()
  return `Su içtin · susuzluk %${Math.round(this.needs.thirst)}`
 }
 private fill(){
  const n=this.backpack.count('bottle')
  if(!n)return ''
  const moved=Math.min(n,this.backpack.freeSpaceFor('water')+n)
  this.backpack.remove('bottle',moved);const got=this.backpack.add('water',moved)
  if(got<moved)this.backpack.add('bottle',moved-got)
  return got?` · ${got} matara dolduruldu`:''
 }

 private spawnPickups(){
  const rng=seedRandom(0x57494c44)
  const list:Pickup[]=[]
  let wid=1,mid=1,pid=1
  const blocked=(x:number,z:number,pad=1.2)=>
   this.blocks.some(b=>Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad)||
   list.some(p=>Math.hypot(x-p.x,z-p.z)<1.6)
  const add=(kind:ItemKind,x:number,z:number)=>{
   if(Math.max(Math.abs(x),Math.abs(z))>SIZE/2-8)return false
   if(surfaceAt(x,z)==='water')return false
   if(blocked(x,z,.85))return false
   const id=kind==='wood'?`wood-${String(wid++).padStart(3,'0')}`:kind==='pallet'?`pallet-${String(pid++).padStart(3,'0')}`:`metal-${String(mid++).padStart(3,'0')}`
   list.push({id,kind,x,y:height(x,z),z,yaw:rng()*Math.PI*2,collected:false})
   return true
  }

  if(valley){
   // Curated nearby pickups around Camligol village south entrance (spawn at 0, -93)
   // so the player can immediately forage wood & metal parts after stepping out.
   const nearWood:[number,number][]=[
    [7.5,-85],[-8.2,-82],[9.4,-70],[-9.6,-66],[11.5,-45],[-10.5,-39],[15.5,-23],[-19.5,-49]
   ]
   const nearMetal:[number,number][]=[
    [-8.8,-77],[8.6,-74],[11.2,-63],[-10.4,-56],[9.8,-51],[-28,-57],[10.6,-30],[-8.5,-26]
   ]
   for(const [x,z] of nearWood)add('wood',x,z)
   for(const [x,z] of nearMetal)add('metal',x,z)

   // Scatter wood near trees and metal parts near buildings/roadsides across the 2 km valley.
   const trees=this.blocks.filter(b=>b.kind==='tree')
   const stations=this.blocks.filter(b=>b.kind==='station')
   for(let i=0;i<trees.length&&wid<=300;i+=Math.max(1,Math.floor(trees.length/330))){
    const t=trees[i],a=rng()*Math.PI*2,r=t.w/2+1.4+rng()*2.2
    const x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r
    if(distances(x,z).edge>1.5)add('wood',x,z)
   }
   for(const s of stations){
    for(let k=0;k<3&&mid<=84;k++){
     const a=rng()*Math.PI*2,r=Math.max(s.w,s.d)/2+1.6+rng()*3.2
     const x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r
     if(distances(x,z).edge>1.2)add('metal',x,z)
    }
    // Old pallets lean by the buildings: break them for firewood.
    if(rng()<.7){
     const a=rng()*Math.PI*2,r=Math.max(s.w,s.d)/2+2+rng()*3
     const x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r
     if(distances(x,z).edge>1.2)add('pallet',x,z)
    }
   }
   for(const [x,z] of [[-6.5,-80],[12,-58]] as [number,number][])add('pallet',x,z)
  }else{
   // Physics lab fallback world (spawn around z = -65)
   for(const [x,z] of [[-7,-62],[-8,-54],[7,-58],[8,-48],[-6,-44],[7,-38]] as [number,number][])add('wood',x,z)
   for(const [x,z] of [[-11,-56],[-12,-51],[6,-64],[9,-61],[-9,-68],[6,-52]] as [number,number][])add('metal',x,z)
  }
  this.pickups=list
 }

 // World position of the rear trunk interaction point (just behind the tailgate at local z = -2.08).
 trunkPoint(chassis:R.RigidBody){
  const p=chassis.translation(),q=chassis.rotation()
  const yaw=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x))
  const lx=0,lz=-2.08
  return {
   x:p.x+lx*Math.cos(yaw)+lz*Math.sin(yaw),
   y:p.y+.42,
   z:p.z-lx*Math.sin(yaw)+lz*Math.cos(yaw)
  }
 }

 isNearTrunk(feet:{x:number,y:number,z:number},chassis:R.RigidBody){
  if(!this.trunkOpen)return false
  const tp=this.trunkPoint(chassis)
  return Math.hypot(feet.x-tp.x,feet.z-tp.z)<3.2&&Math.abs(feet.y-tp.y)<2.4
 }

 // World point of the last findTarget() hit: the view hangs an interaction marker on it.
 focusPoint:{x:number,y:number,z:number}|null=null

 // Best interactive object in front of the on-foot player within reach.
 findTarget(eye:{x:number,y:number,z:number},yaw:number,pitch:number,chassis:R.RigidBody):FocusTarget|null{
  const cp=Math.cos(pitch)
  const fx=Math.sin(yaw)*cp,fy=Math.sin(pitch),fz=Math.cos(yaw)*cp
  let bestScore=1e9,best:FocusTarget|null=null,point:{x:number,y:number,z:number}|null=null

  const consider=(tx:number,ty:number,tz:number,reach:number,minDot:number,make:()=>FocusTarget)=>{
   const dx=tx-eye.x,dy=ty-eye.y,dz=tz-eye.z
   const dist=Math.hypot(dx,dy,dz)
   if(dist>reach)return
   const dot=dist<1e-3?1:(dx*fx+dy*fy+dz*fz)/dist
   // Close underfoot items remain reachable with a wider cone; farther items require looking toward them.
   if(dot<(dist<1.15?.05:minDot))return
   const score=dist*(1.35-dot*.65)
   if(score<bestScore){bestScore=score;best=make();point={x:tx,y:ty,z:tz}}
  }

  // 1) Rear trunk of the vehicle
  const tp=this.trunkPoint(chassis)
  consider(tp.x,tp.y,tp.z,CAMP_REACH.trunk,.28,()=>{
   if(!this.trunkOpen)return {kind:'trunk',action:'open',label:'[E] Bagajı aç'}
   if(this.matchesInTrunk)return {kind:'trunk',action:'matches',label:'[E] Kibriti al · [G] Bagaj deposu'}
   return {kind:'trunk',action:'close',label:'[E] Bagajı kapat · [G] Bagaj deposu'}
  })

  // 2) Placed campfires (burn timer, stoking with wood, lighting/extinguishing)
  for(const fire of this.fires){
   consider(fire.x,fire.y+.35,fire.z,CAMP_REACH.fire,.25,()=>{
    const rem=formatDuration(fire.fuel)
    const canStoke=fire.fuel<fire.maxFuel-1
    const stokeHint=canStoke?' · [X] Odun at (+1:30)':''
    if(fire.lit){
     if(this.backpack.count('fish'))return {kind:'fire',fire,canLight:true,label:`Kamp ateşi (${rem}) · [E] Balık pişir${stokeHint}`}
     return {kind:'fire',fire,canLight:true,label:`Kamp ateşi (${rem})${stokeHint} · [E] Söndür`}
    }
    if(fire.fuel<=0){
     return {kind:'fire',fire,canLight:false,label:'Ateşin yakıtı bitti · [X] Odun at'}
    }
    if(this.inventory.matches){
     return {kind:'fire',fire,canLight:true,label:`[E] Kibrit ile yak (${rem})${stokeHint}`}
    }
    return {kind:'fire',fire,canLight:false,label:`Ateşi yakmak için bagajdan kibrit al (${rem})`}
   })
  }

  // 3) Placed tents (sleep until morning or pack up to reclaim 3 metal parts)
  for(const tent of this.tents){
   consider(tent.x,tent.y+.65,tent.z,CAMP_REACH.tent,.24,()=>({
    kind:'tent',
    tent,
    label:`[E] Çadırda uyu · [X] Çadırı topla (+${CAMP_COST.metal} Metal)`
   }))
  }

  // 4) Land plots: the sign post by the plot's road side, or the cabin once it stands.
  for(const plot of this.land?.plots??[]){
   if(Math.abs(plot.x-eye.x)>PLOT_REACH+CABIN.half.d||Math.abs(plot.z-eye.z)>PLOT_REACH+CABIN.half.d)continue
   const built=plot.state.stage>=FINISHED
   consider(plot.x,plot.y+(built?1.2:.9),plot.z,PLOT_REACH,built?.2:.3,()=>({kind:'plot',plot,label:this.land!.label(plot,this.backpack)}))
  }

  // 4b) Water: fountains, open water (drink, fill, wash, fish), fruit, shops, trees to chop.
  for(const f of this.fountains){
   if(Math.abs(f.x-eye.x)>4||Math.abs(f.z-eye.z)>4)continue
   consider(f.x,f.y+.8,f.z,2.8,.2,()=>({kind:'fountain',fountain:f,label:'Su tankı · [E] İç, matarayı doldur · [X] Yıkan'}))
  }
  for(const k of this.racks){
   if(Math.abs(k.x-eye.x)>4||Math.abs(k.z-eye.z)>4)continue
   const wait=k.readyAt-this.clock
   consider(k.x,k.y+.9,k.z,2.6,.2,()=>({kind:'rack',rack:k,label:wait>0?`Odunluk · ${Math.ceil(wait/60)} saat sonra dolar`:`Odunluk · [E] ${RACK.wood} odun al`}))
  }
  for(const k of this.boards){
   if(Math.abs(k.x-eye.x)>4||Math.abs(k.z-eye.z)>4)continue
   consider(k.x,k.y+1.3,k.z,2.8,.25,()=>({kind:'board',label:'İlan panosu · [E] İşlere bak'}))
  }
  for(const t of this.fruitTrees){
   if(Math.abs(t.x-eye.x)>t.r+3||Math.abs(t.z-eye.z)>t.r+3)continue
   const ready=this.clock>=t.readyAt
   consider(t.x,t.y+1.6,t.z,t.r+2.4,.15,()=>({kind:'fruit',tree:t,label:ready?'Elma ağacı · [E] Elma topla':`Elma ağacı · yeni meyve ${Math.ceil((t.readyAt-this.clock)/60)} saat sonra`}))
  }
  for(const s of this.shops){
   if(Math.abs(s.x-eye.x)>4||Math.abs(s.z-eye.z)>4)continue
   consider(s.x,s.y+1.1,s.z,3,.2,()=>({kind:'shop',shop:s,label:this.shopLabel()}))
  }
  if(this.backpack.count('axe')){
   for(const b of this.blocks){
    if(b.kind!=='tree'||Math.abs(b.x-eye.x)>4||Math.abs(b.z-eye.z)>4)continue
    if(this.fruitTrees.some(t=>t.x===b.x&&t.z===b.z))continue
    const wait=(this.chopped.get(b)??-1e9)+CHOP.cooldownMin-this.clock
    consider(b.x,height(b.x,b.z)+1.1,b.z,Math.max(.6,b.w/2)+2,.2,()=>({kind:'chop',tree:b,label:wait>0?`Bu ağaç kesildi · ${Math.ceil(wait/60)} saat sonra yeniden`:`[E] Baltayla odun kes (+${CHOP.wood})`}))
   }
  }
  if(!best&&this.nearWater(eye)){
   point=null
   const rod=this.backpack.count('rod')>0
   best={kind:'water',label:this.fishing>0?'Olta suda… bekle':`Su · [E] İç, matara doldur · ${rod?'[X] Olta at · [G] Yıkan':'[X] Yıkan'}`}
  }

  // 5) Uncollected wood & metal pickups
  for(const item of this.pickups){
   if(item.collected)continue
   if(Math.abs(item.x-eye.x)>CAMP_REACH.pickup||Math.abs(item.z-eye.z)>CAMP_REACH.pickup)continue
   consider(item.x,item.y+.18,item.z,CAMP_REACH.pickup,.22,()=>{
    if(!this.backpack.canAdd(item.kind==='pallet'?'wood':item.kind,1)){
     return {kind:'pickup',item,label:'Çanta dolu · Eşyaları bagaja bırak [Tab]'}
    }
    if(item.kind==='pallet')return {kind:'pickup',item,label:`[E] Paleti kır (+${PALLET_WOOD} odun)`}
    return {
     kind:'pickup',
     item,
     label:item.kind==='wood'
      ?`[E] Odun topla (${this.inventory.wood}/${CAMP_COST.wood})`
      :`[E] Metal parça topla (${this.inventory.metal}/${CAMP_COST.metal})`
    }
   })
  }

  this.focusPoint=best?point:null
  return best
 }

 // Execute [E] interaction on the current target; returns a feedback message for the HUD.
 interact(target:FocusTarget|null,timeSec:number):string{
  if(!target)return ''
  if(target.kind==='trunk'){
   if(target.action==='open'){
    this.trunkOpen=true;this.trunkTarget=1
    return this.matchesInTrunk?'Bagaj açıldı · İçeride kibrit kutusu var · [G] Bagaj deposu':'Bagaj açıldı · [G] Bagaj deposu'
   }
   if(target.action==='matches'){
    if(!this.backpack.canAdd('matches',1))return 'Çanta dolu · Kibriti almak için yer aç'
    this.trunk.transferTo(this.backpack,'matches',1)
    return 'Kibrit kutusu alındı!'
   }
   this.trunkOpen=false;this.trunkTarget=0
   return 'Bagaj kapandı'
  }
  if(target.kind==='pickup'&&target.item.kind==='pallet'){
   if(target.item.collected)return ''
   if(this.backpack.freeSpaceFor('wood')<1)return 'Çanta dolu! Odunları bagaja bırak [Tab]'
   target.item.collected=true
   const got=this.backpack.add('wood',PALLET_WOOD)
   return `Palet kırıldı · +${got} odun`
  }
  if(target.kind==='fountain'||target.kind==='water'){
   if(target.kind==='water'&&this.fishing>0)return 'Olta suda… bekle'
   this.needs.drink(60)
   return `Su içtin (susuzluk %${Math.round(this.needs.thirst)})${this.fill()}`
  }
  if(target.kind==='fruit'){
   if(this.clock<target.tree.readyAt)return 'Ağaçta olgun elma kalmadı'
   const got=this.backpack.add('fruit',3)
   if(!got)return 'Çanta dolu! Eşyaları bagaja bırak [Tab]'
   target.tree.readyAt=this.clock+24*60
   return `+${got} elma toplandı · [3] Ye`
  }
  if(target.kind==='chop'){
   const wait=(this.chopped.get(target.tree)??-1e9)+CHOP.cooldownMin-this.clock
   if(wait>0)return 'Bu ağaçtan yeni kestin'
   const got=this.backpack.add('wood',CHOP.wood)
   if(!got)return 'Çanta dolu! Odunları bagaja bırak [Tab]'
   this.chopped.set(target.tree,this.clock)
   this.needs.hygiene=Math.max(0,this.needs.hygiene-4)
   return `Ağaçtan odun kestin · +${got} odun`
  }
  if(target.kind==='rack'){
   if(this.clock<target.rack.readyAt)return 'Odunluk boş'
   const got=this.backpack.add('wood',RACK.wood)
   if(!got)return 'Çanta dolu! Odunları bagaja bırak [Tab]'
   target.rack.readyAt=this.clock+RACK.refillMin
   return `Odunluktan +${got} odun`
  }
  if(target.kind==='shop')return this.buy('rod')
  if(target.kind==='pickup'){
   if(target.item.collected)return ''
   if(!this.backpack.canAdd(target.item.kind==='pallet'?'wood':target.item.kind,1)){
    return 'Çanta dolu! Eşyaları bagaja bırak [Tab]'
   }
   target.item.collected=true
   this.backpack.add(target.item.kind==='pallet'?'wood':target.item.kind,1)
   if(target.item.kind==='wood'){
    return `Odun toplandı (${this.inventory.wood}/${CAMP_COST.wood})`
   }
   return `Metal parça toplandı (${this.inventory.metal}/${CAMP_COST.metal})`
  }
  if(target.kind==='fire'){
   if(target.fire.lit&&this.backpack.count('fish')){
    const n=this.backpack.count('fish')
    this.backpack.remove('fish',n);const got=this.backpack.add('cookedFish',n)
    if(got<n)this.backpack.add('fish',n-got)
    return `${got} balık pişirildi · [3] Ye`
   }
   if(target.fire.lit){
    target.fire.lit=false
    return `Kamp ateşi söndürüldü (kalan yakıt: ${formatDuration(target.fire.fuel)})`
   }
   if(target.fire.fuel<=0)return 'Ateşin yakıtı bitti · Önce [X] ile odun at'
   if(!this.inventory.matches)return 'Ateşi yakmak için önce bagajdan kibrit al!'
   target.fire.lit=true
   target.fire.litAt=timeSec
   return `Kamp ateşi yakıldı! (${formatDuration(target.fire.fuel)})`
  }
  if(target.kind==='tent'){
   return 'Çadırda uyunuyor…'
  }
  return ''
 }

 // Second action [X] for the survival targets; null when the target has none.
 alt(target:FocusTarget|null):string|null{
  if(!target)return null
  if(target.kind==='fountain'){this.needs.wash();return 'Elini yüzünü yıkadın · tertemizsin'}
  if(target.kind==='water'){
   if(!this.backpack.count('rod')){this.needs.wash();return 'Gölde yıkandın · tertemizsin (balık için marketten olta al)'}
   if(this.fishing>0)return 'Olta zaten suda'
   this.fishing=FISH.seconds
   return 'Olta atıldı… bekle'
  }
  if(target.kind==='shop')return this.buy('axe')
  return null
 }
 // [G] at open water: wash. At a shop: buy a bottle.
 wash(target:FocusTarget|null):string|null{
  if(target?.kind==='water'){this.needs.wash();return 'Gölde yıkandın · tertemizsin'}
  if(target?.kind==='shop')return this.buy('bottle')
  return null
 }
 // [L] on foot: flashlight on/off. A dead battery is swapped for a spare from the backpack.
 toggleTorch():string{
  if(!this.backpack.count('flashlight'))return this.trunk.count('flashlight')?'Fener bagajda · çantana al [Tab]':'El fenerin yok'
  if(this.torchOn){this.torchOn=false;return ''}
  if(this.torchCharge<=0&&!this.swapBattery())return 'Fenerin pili bitti · marketten pil al'
  this.torchOn=true
  return ''
 }
 private swapBattery(){
  if(!this.backpack.remove('battery',1))return false
  this.torchCharge=100
  return true
 }
 // Battery drains on the game clock while the light is on.
 private stepTorch(){
  const now=this.clock
  const dm=this.torchClock<0||now<this.torchClock||now-this.torchClock>60?0:now-this.torchClock
  this.torchClock=now
  if(!this.torchOn)return
  if(!this.backpack.count('flashlight')){this.torchOn=false;return}
  if(!this.walking)return
  this.torchCharge=Math.max(0,this.torchCharge-dm*100/TORCH.minutes)
  if(this.torchCharge>0)return
  if(this.swapBattery())this.messages.push(`Fenerin pili bitti · yedek pil takıldı (${this.backpack.count('battery')} pil kaldı)`)
  else{this.torchOn=false;this.messages.push('Fenerin pili bitti · marketten pil al')}
 }
 shopLabel(){
  const have=(id:'rod'|'axe')=>this.backpack.count(id)||this.trunk.count(id)
  return `Market · [E] Olta ${have('rod')?'✓':SHOP.rod+'₺'} · [X] ${have('axe')?'Pil '+SHOP.battery:'Balta '+SHOP.axe}₺ · [G] Matara ${SHOP.bottle}₺`
 }
 buy(id:'rod'|'axe'|'bottle'|'battery'){
  if(id==='axe'&&(this.backpack.count('axe')||this.trunk.count('axe')))id='battery'
  const name={rod:'Olta',axe:'Balta',bottle:'Matara',battery:'Pil'}[id]
  if(id!=='bottle'&&id!=='battery'&&(this.backpack.count(id)||this.trunk.count(id)))return `${name} zaten var`
  if(!this.backpack.canAdd(id,1))return 'Çanta dolu! Eşyaları bagaja bırak [Tab]'
  const price=SHOP[id]
  if(!this.wallet?.spend(price))return `${name} ${price}₺ · paran yetmiyor (${Math.round(this.wallet?.get()??0)}₺)`
  this.backpack.add(id,1)
  return `${name} satın alındı (-${price}₺)`
 }

 // Throw 1 wood log onto a campfire to extend its burn duration by FIRE_BURN.perWood seconds.
 stokeFire(fireId:string):{ok:boolean,message:string,fuel:number}{
  const fire=this.fires.find(f=>f.id===fireId)
  if(!fire)return {ok:false,message:'Kamp ateşi bulunamadı',fuel:0}
  if(fire.fuel>=fire.maxFuel-1){
   return {ok:false,message:`Ateş zaten tam yakıtta (${formatDuration(fire.fuel)})`,fuel:fire.fuel}
  }
  if(this.backpack.count('wood')<1){
   return {ok:false,message:'Ateşe atmak için çantada odun yok',fuel:fire.fuel}
  }
  this.backpack.remove('wood',1)
  fire.fuel=Math.min(fire.maxFuel,fire.fuel+FIRE_BURN.perWood)
  return {
   ok:true,
   fuel:fire.fuel,
   message:`Ateşe odun atıldı · Kalan süre: ${formatDuration(fire.fuel)}`
  }
 }

 // Sleep in a placed tent for a chosen duration or until a chosen wake-up hour (default: 07:00 morning).
 sleepInTent(
  tentId:string,
  dayCycle:DayCycle,
  option?:{mode:'hours',hours:number}|{mode:'until',targetHour:number}
 ):{ok:boolean,message:string,result?:SleepResult}{
  const tent=this.tents.find(t=>t.id===tentId)
  if(!tent)return {ok:false,message:'Çadır bulunamadı'}
  return this.sleep(dayCycle,option)
 }
 // Sleep anywhere with a roof: a tent or a finished cabin.
 sleep(dayCycle:DayCycle,option?:{mode:'hours',hours:number}|{mode:'until',targetHour:number}):{ok:boolean,message:string,result?:SleepResult}{
  const result=!option
   ?dayCycle.sleepUntilMorning(7)
   :option.mode==='hours'
    ?dayCycle.sleepHours(option.hours)
    :dayCycle.sleepUntil(option.targetHour)
  // Burn active campfires according to in-game hours slept (1 in-game hour = 60 s fuel).
  if(result.hoursSlept>0)this.step(result.hoursSlept*60)
  const phase=dayCycle.phase()
  return {
   ok:true,
   result,
   message:`${result.hoursSlept} saat uyudun · Gün ${result.day}, ${result.timeText} (${phase})`
  }
 }

 // Pack up a placed tent, removing its physics collider and returning 3 metal parts to the backpack.
 packTent(tentId:string):{ok:boolean,message:string,returned:number}{
  const idx=this.tents.findIndex(t=>t.id===tentId)
  if(idx<0)return {ok:false,message:'Çadır bulunamadı',returned:0}
  if(!this.backpack.canAdd('metal',CAMP_COST.metal)){
   return {
    ok:false,
    message:`Çantada ${CAMP_COST.metal} metal için yer yok · Önce bagaja eşya bırak`,
    returned:0
   }
  }
  const [tent]=this.tents.splice(idx,1)
  this.world.removeCollider(tent.collider,true)
  const returned=this.backpack.add('metal',CAMP_COST.metal)
  return {
   ok:true,
   returned,
   message:`Çadır toplandı · +${returned} metal parça çantaya eklendi`
  }
 }

 // Transfer helpers between backpack and vehicle trunk.
 storeInTrunk(id:InventoryItemId,qty=1):{ok:boolean,moved:number,message:string}{
  if(!this.trunkOpen)return {ok:false,moved:0,message:'Önce bagajı aç'}
  const moved=this.backpack.transferTo(this.trunk,id,qty)
  if(moved<=0){
   return {
    ok:false,
    moved:0,
    message:this.backpack.count(id)<=0?`Çantada ${ITEMS[id].short} yok`:'Bagaj dolu!'
   }
  }
  return {ok:true,moved,message:`${moved}× ${ITEMS[id].short} bagaja konuldu`}
 }

 takeFromTrunk(id:InventoryItemId,qty=1):{ok:boolean,moved:number,message:string}{
  if(!this.trunkOpen)return {ok:false,moved:0,message:'Önce bagajı aç'}
  const moved=this.trunk.transferTo(this.backpack,id,qty)
  if(moved<=0){
   return {
    ok:false,
    moved:0,
    message:this.trunk.count(id)<=0?`Bagajda ${ITEMS[id].short} yok`:'Çanta dolu!'
   }
  }
  return {ok:true,moved,message:`${moved}× ${ITEMS[id].short} çantaya alındı`}
 }

 storeSlotInTrunk(slotIndex:number,qty?:number):{ok:boolean,moved:number,message:string}{
  if(!this.trunkOpen)return {ok:false,moved:0,message:'Önce bagajı aç'}
  const res=this.backpack.transferSlotTo(slotIndex,this.trunk,qty)
  if(res.moved<=0)return {ok:false,moved:0,message:res.id?'Bagaj dolu!':'Boş yuva'}
  return {ok:true,moved:res.moved,message:`${res.moved}× ${ITEMS[res.id!].short} bagaja konuldu`}
 }

 takeSlotFromTrunk(slotIndex:number,qty?:number):{ok:boolean,moved:number,message:string}{
  if(!this.trunkOpen)return {ok:false,moved:0,message:'Önce bagajı aç'}
  const res=this.trunk.transferSlotTo(slotIndex,this.backpack,qty)
  if(res.moved<=0)return {ok:false,moved:0,message:res.id?'Çanta dolu!':'Boş yuva'}
  return {ok:true,moved:res.moved,message:`${res.moved}× ${ITEMS[res.id!].short} çantaya alındı`}
 }

 storeAllInTrunk():{ok:boolean,moved:number,message:string}{
  if(!this.trunkOpen)return {ok:false,moved:0,message:'Önce bagajı aç'}
  const moved=this.backpack.transferAllTo(this.trunk)
  if(moved<=0)return {ok:false,moved:0,message:'Aktarılacak eşya yok veya bagaj dolu'}
  return {ok:true,moved,message:`${moved} eşya bagaja aktarıldı`}
 }

 takeAllFromTrunk():{ok:boolean,moved:number,message:string}{
  if(!this.trunkOpen)return {ok:false,moved:0,message:'Önce bagajı aç'}
  const moved=this.trunk.transferAllTo(this.backpack)
  if(moved<=0)return {ok:false,moved:0,message:'Bagaj boş veya çanta dolu'}
  return {ok:true,moved,message:`${moved} eşya çantaya alındı`}
 }

 private validSite(x:number,z:number,radius:number,chassis:R.RigidBody){
  if(Math.max(Math.abs(x),Math.abs(z))>SIZE/2-5)return 'Harita sınırına çok yakın'
  if(surfaceAt(x,z)==='water')return 'Suyun içine kurulamaz, kuru zemine geç'
  const e=.8,y=height(x,z)
  const slope=Math.hypot(height(x+e,z)-height(x-e,z),height(x,z+e)-height(x,z-e))/(2*e)
  if(slope>.52)return 'Zemin çok dik, daha düz bir yer seç'
  const cp=chassis.translation()
  if(Math.hypot(x-cp.x,z-cp.z)<radius+2.3)return 'Araca çok yakın, biraz açıktan kur'
  if(this.blocks.some(b=>Math.abs(x-b.x)<b.w/2+radius&&Math.abs(z-b.z)<b.d/2+radius))return 'Engel var, açık bir alana geç'
  if(this.fires.some(f=>Math.hypot(x-f.x,z-f.z)<radius+1.1))return 'Başka bir kamp ateşine çok yakın'
  if(this.tents.some(t=>Math.hypot(x-t.x,z-t.z)<radius+1.9))return 'Çadıra çok yakın'
  if(this.land?.plots.some(p=>p.state.stage>0&&Math.hypot(x-p.x,z-p.z)<radius+4.2))return 'Evin dibine kurulamaz'
  if(!Number.isFinite(y))return 'Geçersiz zemin'
  return null
 }

 // Saved games: inventories, collected pickups, fires and tents (colliders rebuilt on load).
 snapshot(){
  const slots=(inv:Inventory)=>inv.slots.map(s=>s?{id:s.id,qty:s.qty}:null)
  return {backpack:slots(this.backpack),trunk:slots(this.trunk),
   collected:this.pickups.filter(p=>p.collected).map(p=>p.id),
   fires:this.fires.map(f=>({x:f.x,z:f.z,yaw:f.yaw,lit:f.lit,fuel:f.fuel})),
   tents:this.tents.map(t=>({x:t.x,z:t.z,yaw:t.yaw})),
   needs:this.needs.snapshot(),
   torch:Math.round(this.torchCharge),
   fruit:this.fruitTrees.filter(t=>t.readyAt>this.clock).map(t=>[t.id,Math.round(t.readyAt-this.clock)])}
 }
 restore(data:unknown){
  const d=data as ReturnType<CampSystem['snapshot']>|null
  if(!d||typeof d!=='object')return false
  const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)
  const inside=(x:unknown,z:unknown)=>num(x)&&num(z)&&Math.max(Math.abs(x as number),Math.abs(z as number))<SIZE/2
  this.reset()
  const fill=(inv:Inventory,list:unknown)=>{
   if(!Array.isArray(list))return
   inv.clear()
   for(const s of list.slice(0,inv.capacity)){
    const id=(s as {id?:unknown})?.id,qty=(s as {qty?:unknown})?.qty
    if(typeof id==='string'&&Object.hasOwn(ITEMS,id)&&num(qty)&&(qty as number)>0)inv.add(id as InventoryItemId,Math.min(Math.floor(qty as number),ITEMS[id as InventoryItemId].maxStack))
   }
  }
  fill(this.backpack,d.backpack)
  fill(this.trunk,d.trunk)
  this.needs.restore(d.needs)
  if(num(d.torch))this.torchCharge=Math.max(0,Math.min(100,d.torch as number))
  // Saves from before the flashlight: hand one over with two spare batteries.
  else if(!this.backpack.count('flashlight')&&!this.trunk.count('flashlight')){
   if(this.backpack.canAdd('flashlight',1))this.backpack.add('flashlight',1);else this.trunk.add('flashlight',1)
   if(this.backpack.canAdd('battery',2))this.backpack.add('battery',2);else this.trunk.add('battery',2)
  }
  for(const e of Array.isArray(d.fruit)?d.fruit:[]){
   const t=this.fruitTrees.find(t=>t.id===e?.[0]);if(t&&num(e[1]))t.readyAt=this.clock+Math.min(1440,e[1] as number)
  }
  const collected=new Set(Array.isArray(d.collected)?d.collected.filter(v=>typeof v==='string'):[])
  for(const p of this.pickups)p.collected=collected.has(p.id)
  for(const f of Array.isArray(d.fires)?d.fires.slice(0,40):[]){
   if(!inside(f?.x,f?.z)||!num(f.yaw)||!num(f.fuel))continue
   const y=height(f.x,f.z)
   const collider=this.world.createCollider(R.ColliderDesc.cuboid(.48,.22,.48).setTranslation(f.x,y+.22,f.z))
   const fuel=Math.max(0,Math.min(FIRE_BURN.max,f.fuel))
   this.fires.push({id:`campfire-${this.nextId++}`,x:f.x,y,z:f.z,yaw:f.yaw,lit:!!f.lit&&fuel>0,litAt:0,fuel,maxFuel:FIRE_BURN.max,collider})
  }
  for(const t of Array.isArray(d.tents)?d.tents.slice(0,40):[]){
   if(!inside(t?.x,t?.z)||!num(t.yaw))continue
   const y=height(t.x,t.z)
   const collider=this.world.createCollider(R.ColliderDesc.cuboid(1.05,.75,1.3).setTranslation(t.x,y+.75,t.z)
    .setRotation({x:0,y:Math.sin(t.yaw/2),z:0,w:Math.cos(t.yaw/2)}))
   this.tents.push({id:`tent-${this.nextId++}`,x:t.x,y,z:t.z,yaw:t.yaw,collider})
  }
  return true
 }

 // Place an unlit campfire 2.2 m ahead of the player (costs 3 wood; lit afterwards with matches).
 buildFire(feet:{x:number,y:number,z:number},yaw:number,chassis:R.RigidBody):{ok:boolean,message:string}{
  const wood=this.backpack.count('wood')
  if(wood<CAMP_COST.wood)
   return {ok:false,message:`Ateş kurmak için ${CAMP_COST.wood} odun gerekli (${wood}/${CAMP_COST.wood})`}
  const x=feet.x+Math.sin(yaw)*2.2,z=feet.z+Math.cos(yaw)*2.2
  const err=this.validSite(x,z,.65,chassis)
  if(err)return {ok:false,message:err}
  const y=height(x,z)
  const collider=this.world.createCollider(R.ColliderDesc.cuboid(.48,.22,.48).setTranslation(x,y+.22,z))
  this.backpack.remove('wood',CAMP_COST.wood)
  const fire:Campfire={id:`campfire-${this.nextId++}`,x,y,z,yaw,lit:false,litAt:0,fuel:FIRE_BURN.initial,maxFuel:FIRE_BURN.max,collider}
  this.fires.push(fire)
  return {
   ok:true,
   message:this.inventory.matches?'Kamp ateşi hazırlandı · [E] ile yak · [X] Odun at':'Kamp ateşi hazırlandı · Yakmak için bagajdan kibrit al'
  }
 }

 // Pitch a tent 3.1 m ahead of the player facing back toward them (costs 3 metal parts).
 buildTent(feet:{x:number,y:number,z:number},yaw:number,chassis:R.RigidBody):{ok:boolean,message:string}{
  const metal=this.backpack.count('metal')
  if(metal<CAMP_COST.metal)
   return {ok:false,message:`Çadır kurmak için ${CAMP_COST.metal} metal parça gerekli (${metal}/${CAMP_COST.metal})`}
  const x=feet.x+Math.sin(yaw)*3.1,z=feet.z+Math.cos(yaw)*3.1
  const err=this.validSite(x,z,1.45,chassis)
  if(err)return {ok:false,message:err}
  const y=height(x,z),facing=yaw+Math.PI
  const collider=this.world.createCollider(
   R.ColliderDesc.cuboid(1.05,.75,1.3)
    .setTranslation(x,y+.75,z)
    .setRotation({x:0,y:Math.sin(facing/2),z:0,w:Math.cos(facing/2)})
  )
  this.backpack.remove('metal',CAMP_COST.metal)
  const tent:Tent={id:`tent-${this.nextId++}`,x,y,z,yaw:facing,collider}
  this.tents.push(tent)
  return {ok:true,message:'Çadır kuruldu! [E] Uyu · [X] Topla'}
 }
}
