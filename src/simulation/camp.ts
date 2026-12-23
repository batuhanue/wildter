import R from '@dimforge/rapier3d-compat'
import {valley,distances} from '../valley.ts'
import {height,surfaceAt,seedRandom,SIZE,type Block} from '../world.ts'
import type {Service} from '../townPlans.ts'
import type {Site} from '../valley.ts'
import {Things,KINDS,SEAT,TIMBER,CUT,NAMES,LIFT,stoneKg,felled,logs,shorter,boughs,trunkOf,type Placed} from './things.ts'
import {Chop,SWING,cutAt,type Struck} from './chop.ts'
import {Saw} from './saw.ts'
import {Angling,FISHES,kilo,portions} from './angling.ts'
import {Inventory,ITEMS,type InventoryItemId} from './inventory.ts'
import type {DayCycle,SleepResult} from './time.ts'
import {CABIN,FINISHED,PLOT_REACH,type LandSystem,type Plot} from './land.ts'
import {Barns,type Barn} from './barn.ts'
import {Needs} from './needs.ts'
import {HUBS,WHERE,lie,type Gear} from './gear.ts'
import {JACK} from './spare.ts'
import {Shelter,CLOTH,type ShelterPart} from './shelter.ts'
import {campgrounds} from '../townPlans.ts'
import {Campsite,CAMP,LEVEL_NAMES,LOG,PART,PARTS,SIGN,type Need,type Part,type PartId,type Spot} from './campsite.ts'
import {FILLER,ISLAND,type Fuel,type Held,type Pump} from './fuel.ts'

// Authoritative on-foot trunk, inventory storage, foraging, campfire (with burn timer & stoking) and tent state.
// Every mutable world item carries a stable ID so future multiplayer replication
// can sync interactions as discrete validated commands (see Network Architecture §8).

export type ItemKind='brush'|'wood'|'metal'|'pallet'
export type Pickup={id:string,kind:ItemKind,x:number,y:number,z:number,yaw:number,collected:boolean,dropped?:boolean}
export type Campfire={id:string,x:number,y:number,z:number,yaw:number,lit:boolean,litAt:number,fuel:number,maxFuel:number,collider?:R.Collider,fixed?:boolean,pot?:number}
export type Tent={id:string,x:number,y:number,z:number,yaw:number,collider?:R.Collider,fixed?:boolean,own?:boolean}
// Survival world: taps on the water tanks, fruit trees, market doors, firewood racks, job boards.
export type Fountain={id:string,x:number,y:number,z:number}
export type FruitTree={id:string,x:number,y:number,z:number,r:number,readyAt:number}
export type Shop={id:string,x:number,y:number,z:number}
export type Rack={id:string,x:number,y:number,z:number,left:number,at:number,site?:Site,own?:boolean}
// A rack holds twelve logs; each press takes two and one grows back every hour and a half.
export const RACK={full:12,wood:2,refillMin:90} as const
export const ROOF={max:12,kg:8,reach:1.9} as const
export const SHOP={rod:120,axe:180,battery:12,saw:950,mix:35,nails:25,canvas:350,fish:18,smokedFish:45} as const
export type Goods='rod'|'axe'|'battery'|'nails'|'canvas'|'saw'|'mix'
export const GOODS:Goods[]=['canvas','nails','axe','saw','mix','rod','battery']
const NEEDS_NAME:Record<string,string>={stone:'taş',wood:'odun',metal:'boru',canvas:'bez',nails:'çivi'}
// The water can and the pot: litres, and seconds over a fire until it may be drunk.
export const WATER={can:5,sip:.5,pot:3,boil:24,start:1} as const
// Flashlight: game minutes one battery lasts.
export const TORCH={minutes:240}
export const CHOP={wood:2,cooldownMin:8*60} as const
export const PALLET_WOOD=4

export type FocusTarget=
 |{kind:'trunk',action:'open'|'matches'|'close',label:string}
 |{kind:'pickup',item:Pickup,label:string}
 |{kind:'fire',fire:Campfire,canLight:boolean,label:string}
 |{kind:'tent',tent:Tent,label:string}
 |{kind:'plot',plot:Plot,label:string}
 |{kind:'fountain',fountain:Fountain,label:string}
 |{kind:'water',label:string}
 |{kind:'fruit',tree:FruitTree,label:string}
 |{kind:'chop',tree:Site,label:string}
 |{kind:'shop',shop:Shop,label:string}
 |{kind:'rack',rack:Rack,label:string}
 |{kind:'board',label:string}
 |{kind:'timber',site:Site,label:string}
 |{kind:'bough',site:Site,label:string}
 |{kind:'stone',site:Site,label:string}
 |{kind:'seat',site:Site,label:string}
 |{kind:'lantern',site:Site,label:string}
 |{kind:'axe',site:Site,label:string}
 |{kind:'stow',label:string}
 |{kind:'roof',label:string}
 |{kind:'hand',label:string}
 |{kind:'wheel',wheel:number,side:number,label:string}
 |{kind:'boards',label:string}
 |{kind:'tyres',label:string}
 |{kind:'boat',site:Site|null,label:string}
 |{kind:'shelter',what:ShelterPart,i:number,label:string}
 |{kind:'camp',part:Part|null,label:string}
 |{kind:'lamp',site:Site,label:string}
 |{kind:'smoker',site:Site,label:string}
 |{kind:'barrel',site:Site,label:string}
 |{kind:'sign',site:Site,label:string}
 |{kind:'fuel',what:'pump'|'filler'|'can',i:number,label:string}
 |{kind:'gate',barn:Barn,label:string}

export const CAMP_COST={wood:3,metal:3} as const
export const CAMP_REACH={trunk:2.55,pickup:2.65,fire:2.75,tent:3.1} as const
export const FIRE_BURN={initial:180,perWood:90,perBrush:40,max:420,warmRadius:7.5} as const
export const BACKPACK_SLOTS=8
export const TRUNK_SLOTS=12

export function formatDuration(seconds:number){
 const s=Math.max(0,Math.ceil(seconds))
 const m=Math.floor(s/60)
 const rem=s%60
 return `${m}:${String(rem).padStart(2,'0')}`
}

const litres=(v:number)=>v.toFixed(1).replace('.',',').replace(',0','')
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
 /** Lays the boards at a wheel; the game knows how the truck stands. */
 layBoards?:(wheel:number,side:number)=>void
 /** The next piece of work on a torn tyre, wired by the game. */
 change?:(wheel:number)=>string
 /** A boat on the shore is pushed off, one on the water carries the player; null steps out of it (game.ts). */
 sail?:(site:Site|null)=>string
 /** Aboard: whether there is ground to step out on. */
 aboard:{ashore:boolean}|null=null
 private away=0
 /** Compressor, plugs and recovery boards of the truck, wired by the game. */
 gear?:Gear
 fuel?:Fuel
 needs=new Needs()
 fountains:Fountain[]=[]
 fruitTrees:FruitTree[]=[]
 shops:Shop[]=[]
 pumps:Pump[]=[]
 racks:Rack[]=[]
 boards:Shop[]=[]
 // Game minutes since day 1 00:00, set by the game each step (fruit regrowth, chop cooldowns).
 clock=0
 /** How hard it rains now, 0 to 1 (weather.ts). */
 rain=0
 // Money for the shops (the freight account), wired by the game.
 wallet?:{get():number,spend(n:number):boolean}
 // Feedback raised outside an interaction (a fish biting), drained by the HUD.
 messages:string[]=[]
 /** The rod in the hands, from the first cast to putting it away (angling.ts). */
 line:Angling|null=null
 /** Heaviest fish so far. */
 record:{name:string,kg:number}|null=null
 // Flashlight: on/off and the charge (0-100) of the battery in it. Lit only on foot.
 torchOn=false
 torchCharge=100
 /** Share of the motor saw's tank. */
 sawFuel=1
 walking=false
 private torchClock=-1
 things:Things
 readonly barns:Barns
 // What the player carries in both hands: a stone, the camp chair or the oil lantern.
 hand:Placed|null=null
 // Firewood strapped to the roof rack.
 roofWood=0
 // The stroke in progress: seconds into it, strokes made, what it lands on.
 work:Chop|null=null
 // For the view and the ear: where the bit just landed, and trees on their way down.
 struck:Struck[]=[]
 /** What the axe and the wood have just sounded like. */
 sounds:string[]=[]
 /** Trees that have just come down, and firewood that has just come off: for the view. */
 landed:{x:number,z:number,dx:number,dz:number,h:number,leaf:boolean}[]=[]
 chips:{x:number,y:number,z:number,yaw:number}[]=[]
 falls:{site:Site,dx:number,dz:number,t:number}[]=[]
 // Heading the player should turn to (after sitting down), taken by the client.
 face:number|null=null
 private seated:Site|null=null
 /** The roof the player builds by hand. */
 shelter=new Shelter()
 /** The camp they found and build up where they like. */
 campsite=new Campsite()
 /** Litres of drinking water in the can. */
 can:number=WATER.start
 /** The use button is down (the game says so every tick). */
 holding=false
 /** What was done, for the story. */
 tell:(what:string,n?:number)=>void=()=>{}
 private posts:R.Collider[]=[]
 private rounds=new Map<Site,number>()
 private nextId=1
 private world:R.World
 private blocks:Block[]

 constructor(world:R.World,blocks:Block[],services:Service[]=[],sites:Site[]=[],solid:(out:Block|undefined,into:Block|undefined)=>void=()=>{}){
  this.world=world
  this.things=new Things(sites,solid);this.barns=new Barns(sites,solid)
  this.blocks=blocks
  this.pack()
  this.spawnPickups()
  this.spawnSurvival(services)
  this.standing()
 }
 /** What the truck is packed with for a trip. */
 private pack(){
  for(const id of ['matches','tarp','pot','rod'] as const)this.trunk.add(id,1)
  this.backpack.add('can',1);this.backpack.add('flashlight',1);this.backpack.add('battery',2)
 }
 // Fires and tents that belong to the valley: they stay where they are.
 private standing(){
  const id=(s:Site)=>s.id+'@'+Math.round(s.x)+','+Math.round(s.z)
  this.fires=this.things.all('fire').map(s=>({id:id(s),x:s.x,y:s.y,z:s.z,yaw:s.yaw,lit:false,litAt:0,fuel:0,maxFuel:FIRE_BURN.max,fixed:true}))
  this.tents=this.things.all('tent').map(s=>({id:id(s),x:s.x,y:s.y,z:s.z,yaw:s.yaw,fixed:true}))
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
  this.pack();this.takeDown();this.can=WATER.start
  this.torchOn=false;this.torchCharge=100;this.sawFuel=1
  this.needs.reset();this.gear?.reset();this.fuel?.reset()
  this.line=null;this.record=null
  this.hand=null;this.roofWood=0;this.work=null;this.falls=[];this.landed=[];this.chips=[];this.seated=null;this.rounds.clear()
  for(const t of this.fruitTrees)t.readyAt=0
  this.lower();this.campsite.clear();this.stash=0;this.racks=this.racks.filter(k=>k.id!=='camp-rack')
  this.things.reset();this.barns.reset()
  for(const s of this.things.all('block'))this.things.swap(s,'chop_block')
  for(const k of this.racks){k.left=k.own?0:RACK.full;this.dress(k)}
  for(const p of this.pickups)p.collected=false
  this.pickups=this.pickups.filter(p=>!p.dropped)
  for(const f of [...this.fires,...this.tents])if(f.collider)this.world.removeCollider(f.collider,true)
  this.standing()
  this.nextId=1
 }

 // Advance active campfire burn timers; fires extinguish when fuel reaches zero.
 step(dt:number){
  if(!Number.isFinite(dt)||dt<=0)return
  this.stepTorch();this.stepAxe(dt);this.barns.step(dt)
  for(const k of this.racks)if(!k.own&&k.left<RACK.full&&this.clock-k.at>=RACK.refillMin){const n=Math.floor((this.clock-k.at)/RACK.refillMin);k.left=Math.min(RACK.full,k.left+n);k.at+=n*RACK.refillMin;this.dress(k)}
  for(const fire of this.fires){
   if(!fire.lit)continue
   // Rain eats an open fire three times as fast; under a roof it burns as always.
   fire.fuel=Math.max(0,fire.fuel-dt*(this.rain>.05&&!this.roofed(fire.x,fire.z)?1+2*this.rain:1))
   if(fire.pot!==undefined&&fire.pot<WATER.boil&&(fire.pot+=dt)>=WATER.boil){this.messages.push('Su kaynadı · bidona doldur');this.tell('boil')}
   if(fire.fuel<=0)fire.lit=false
  }
  // The barrel stands open to the sky: a shower fills it.
  if(this.rain>.05&&this.campsite.done.has('barrel'))this.campsite.water=Math.min(CAMP.barrel,this.campsite.water+this.rain*dt*.16)
  this.stepLine(dt);this.stepCampsite(dt)
 }

 // The valley says where its taps, shops, racks and boards are; the lab has one of the first two.
 private spawnSurvival(services:Service[]){
  const list:Service[]=valley?services:[{kind:'water',x:5,z:-60},{kind:'market',x:-19,z:-50}]
  const at=(kind:Service['kind'],id:string)=>list.filter(q=>q.kind===kind&&surfaceAt(q.x,q.z)!=='water')
   .map((q,i)=>({id:`${id}-${i+1}`,x:q.x,y:height(q.x,q.z),z:q.z}))
  this.fountains=at('water','fountain')
  this.shops=at('market','shop')
  this.boards=at('board','board')
  this.pumps=list.filter(q=>q.kind==='fuel').map(q=>({x:q.x,y:height(q.x,q.z)+ISLAND.h,z:q.z,yaw:q.yaw??0}))
  const stands=this.things.all('rack')
  this.racks=at('wood','rack').map(k=>({...k,at:0,site:stands.find(s=>Math.hypot(s.x-k.x,s.z-k.z)<2.5),own:valley&&Math.hypot(k.x-campgrounds[0][1],k.z-campgrounds[0][2])<20})).map(k=>({...k,left:k.own?0:RACK.full}))
  for(const k of this.racks)this.dress(k)
  this.fruitTrees=valley?at('fruit','apple').map(t=>({...t,r:1.5,readyAt:0}))
   :this.blocks.filter(b=>b.kind==='tree').flatMap((t,i)=>i%5===2?[{id:`fruit-${i}`,x:t.x,y:height(t.x,t.z),z:t.z,r:Math.max(.6,t.w/2),readyAt:0}]:[])
 }
 // Open water within a few metres of the player (lake shore, river bank).
 nearWater(p:{x:number,z:number}){
  for(let k=0;k<8;k++){const a=k*Math.PI/4;if(surfaceAt(p.x+Math.cos(a)*2.6,p.z+Math.sin(a)*2.6)==='water')return true}
  return surfaceAt(p.x,p.z)==='water'
 }
 eat(){
  const id=this.backpack.count('cookedFish')?'cookedFish':this.backpack.count('smokedFish')?'smokedFish':this.backpack.count('fruit')?'fruit':null
  if(!id)return this.backpack.count('fish')?'Çiğ balık yenmez · önce yanan ateşte pişir':'Yiyecek yok · meyve topla ya da balık tut'
  this.backpack.remove(id,1);this.needs.eat(id);if(id==='cookedFish')this.tell('eatfish')
  return id==='fruit'?`Elma yedin · tokluk %${Math.round(this.needs.hunger)}`:`${id==='smokedFish'?'Tütsülenmiş':'Pişmiş'} balık yedin · tokluk %${Math.round(this.needs.hunger)}`
 }
 drink(){
  if(!this.backpack.count('can'))return 'Su bidonu bagajda'
  if(this.can<WATER.sip)return 'Bidon boş · göl suyunu kaynat ya da su tankından doldur'
  this.can=Math.max(0,this.can-WATER.sip);this.needs.drink(22);this.tell('drink')
  return `Su içtin · bidonda ${litres(this.can)} L`
 }
 private fill(n:number=WATER.can){
  if(!this.backpack.count('can'))return ''
  const got=Math.min(n,WATER.can-this.can);this.can+=got
  return got>.05?` · bidon ${litres(this.can)} L`:''
 }
 /** Something the player has with them, in the bag or in the truck. */
 private has(id:InventoryItemId){return this.backpack.count(id)+this.trunk.count(id)>0}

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
   const id=kind==='brush'?`wood-${String(wid++).padStart(3,'0')}`:kind==='pallet'?`pallet-${String(pid++).padStart(3,'0')}`:`metal-${String(mid++).padStart(3,'0')}`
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
   for(const [x,z] of nearWood)add('brush',x,z)
   for(const [x,z] of nearMetal)add('metal',x,z)
   // The first camp: pipes left over from the water tank and the rack, brushwood under its trees.
   {
    const [,cx,cz,yaw]=campgrounds[0],c=Math.cos(yaw),s=Math.sin(yaw),at=(kind:ItemKind,u:number,v:number)=>add(kind,cx+u*c+v*s,cz-u*s+v*c)
    for(const [u,v] of [[-9.8,4.1],[-6.9,3.6],[-10.7,-3.6],[-7.2,-3.4],[-12.6,2.2],[8.2,-1.2],[2.2,7.6]])at('metal',u,v)
    for(const [u,v] of [[7.2,4.6],[9.4,1.6],[5.9,6.8],[10.6,5.4],[-3.6,6.6],[-5.1,-4.4],[12.8,1.6],[6.6,-4.9],[1.2,8.6],[-12.2,-1.4]])at('brush',u,v)
   }

   // Scatter wood near trees and metal parts near buildings/roadsides across the 2 km valley.
   const trees=this.blocks.filter(b=>b.kind==='tree')
   const stations=this.blocks.filter(b=>b.kind==='station'&&!b.part).map(b=>b.plot??b)
   for(let i=0;i<trees.length&&wid<=300;i+=Math.max(1,Math.floor(trees.length/330))){
    const t=trees[i],a=rng()*Math.PI*2,r=t.w/2+1.4+rng()*2.2
    const x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r
    if(distances(x,z).edge>1.5)add('brush',x,z)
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
   for(const [x,z] of [[-7,-62],[-8,-54],[7,-58],[8,-48],[-6,-44],[7,-38]] as [number,number][])add('brush',x,z)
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
  if(this.aboard){
   this.focusPoint=null
   return {kind:'boat',site:null,label:[this.aboard.ashore?'[E] Kayıktan in':'',this.backpack.count('rod')?'[X] Olta at':''].filter(Boolean).join(' · ')}
  }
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
   // What the eye is on beats what is merely closer.
   const score=dist*(1+(1-dot)*4)
   if(score<bestScore){
    bestScore=score;best=make();point={x:tx,y:ty,z:tz}
    // The work in hand goes before what happens to lie beside it.
    const kind=(best as FocusTarget).kind;if(kind==='shelter')bestScore*=.45;else if(kind==='camp')bestScore*=.6;else if(kind==='pickup')bestScore*=.7
    else if(best.kind==='wheel'&&(this.gear!.spare.job||this.gear!.spare.torn[best.wheel]))bestScore*=.5
   }
  }

  // 1) Rear trunk of the vehicle
  const tp=this.trunkPoint(chassis)
  consider(tp.x,tp.y,tp.z,CAMP_REACH.trunk,.28,()=>{
   if(!this.trunkOpen)return {kind:'trunk',action:'open',label:'[E] Bagajı aç'}
   {const next=this.wanted();if(next)return {kind:'trunk',action:'matches',label:`[E] ${ITEMS[next].name} al · [G] Bagaj deposu`}}
   return {kind:'trunk',action:'close',label:'[E] Bagajı kapat · [G] Bagaj deposu'}
  })

  if(this.hand&&(this.hand.id==='camp_chair'||this.hand.id==='oil_lantern'))
   consider(tp.x,tp.y,tp.z,CAMP_REACH.trunk+.3,.2,()=>({kind:'stow',label:`[E] ${this.hand!.id==='camp_chair'?'Sandalyeyi':'Gaz lambasını'} bagaja koy`}))
  // The roof rack, reached from beside the doors.
  if(this.backpack.count('wood')||this.roofWood)for(const side of [-1,1]){
   const q=this.beside(chassis,side*.95,-.1)
   consider(q.x,q.y+1.15,q.z,ROOF.reach,.35,()=>({kind:'roof',label:`Tavan · ${this.roofWood}/${ROOF.max} odun`+(this.backpack.count('wood')&&this.roofWood<ROOF.max?' · [E] Odunları bağla':'')+(this.roofWood?' · [X] İndir':'')}))
  }

  this.findGear(eye,chassis,consider);this.findFuel(eye,chassis,consider,(x,y,z)=>((x-eye.x)*fx+(y-eye.y)*fy+(z-eye.z)*fz)/(Math.hypot(x-eye.x,y-eye.y,z-eye.z)||1))

  if(!this.hand&&this.shelter.work){const w=this.shelter.work;this.shelter.ghost=null;return {kind:'shelter',what:w.what==='plant'?'post':'tie',i:w.i,label:w.what==='plant'?'Direk dikiliyor':'Köşe bağlanıyor'}}
  if(valley){
   if(this.campsite.work){const p=PART[this.campsite.work.id];return {kind:'camp',part:p,label:p.name+' kuruluyor'}}
   this.findCampsite(eye,yaw,pitch,chassis,consider)
  }
  if(!this.hand)this.findShelter(eye,yaw,pitch,chassis,consider)

  // 2) Placed campfires (burn timer, stoking with wood, lighting/extinguishing)
  for(const fire of this.fires){
   consider(fire.x,fire.y+.35,fire.z,CAMP_REACH.fire,.25,()=>{
    const rem=formatDuration(fire.fuel)
    const canStoke=fire.fuel<fire.maxFuel-1
    const stokeHint=canStoke?` · [X] ${this.backpack.count('wood')||!this.backpack.count('brush')?'Odun':'Çalı'} at`:''
    if(fire.pot!==undefined)return {kind:'fire',fire,canLight:true,label:fire.pot>=WATER.boil?'Su kaynadı · [E] Bidona doldur':fire.lit?`Su ısınıyor · %${Math.round(100*fire.pot/WATER.boil)}${stokeHint}`:fire.fuel>0?'[E] Ateşi yak':'Ateş söndü · [X] Odun ya da çalı at'}
    if(this.hand?.id==='pot'&&fire.lit)return {kind:'fire',fire,canLight:true,label:'[E] Tencereyi ateşe koy'}
    if(fire.lit){
     if(this.backpack.count('fish'))return {kind:'fire',fire,canLight:true,label:`Kamp ateşi (${rem}) · [E] Balık pişir${stokeHint}`}
     return {kind:'fire',fire,canLight:true,label:`Kamp ateşi (${rem})${stokeHint} · [E] Söndür`}
    }
    if(fire.fuel<=0){
     return {kind:'fire',fire,canLight:false,label:'Ocak boş · [X] Çalı ya da odun koy'}
    }
    if(this.inventory.matches){
     return {kind:'fire',fire,canLight:true,label:`[E] Ateşi yak (${rem})${stokeHint}`}
    }
    return {kind:'fire',fire,canLight:false,label:`Ateşi yakmak için bagajdan kibrit al (${rem})`}
   })
  }

  // 3) Placed tents (sleep until morning or pack up to reclaim 3 metal parts)
  for(const tent of this.tents){
   // A standing tent is a big thing: its nearest side counts, not its middle.
   const dx=eye.x-tent.x,dz=eye.z-tent.z,l=Math.hypot(dx,dz)||1,in_=tent.fixed?Math.min(l,1.45)/l:0
   consider(tent.x+dx*in_,tent.y+.65,tent.z+dz*in_,CAMP_REACH.tent-(tent.fixed?.6:0),.24,()=>({
    kind:'tent',
    tent,
    label:tent.own?'Çadırın · [E] Uyu':tent.fixed?'[E] Çadırda uyu':tent.id==='shelter'?'[E] Barınakta uyu · [X] Topla':`[E] Çadırda uyu · [X] Çadırı topla (+${CAMP_COST.metal} boru)`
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
   consider(f.x,f.y+.8,f.z,2.8,.2,()=>({kind:'fountain',fountain:f,label:'Su tankı · [E] İç, bidonu doldur · [X] Yıkan'}))
  }
  for(const k of this.racks){
   if(Math.abs(k.x-eye.x)>4||Math.abs(k.z-eye.z)>4)continue
   consider(k.x,k.y+.9,k.z,2.6,.2,()=>({kind:'rack',rack:k,label:k.own
     ?`Odunluğun · ${k.left}/${RACK.full}`+(this.backpack.count('wood')&&k.left<RACK.full?' · [E] Diz':'')+(k.left?' · [X] Al':'')
     :k.left>0?`Odunluk · ${k.left} odun · [E] Al`:'Odunluk boş'}))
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
  const barn=this.barns.near(eye.x,eye.z);if(barn){const g=this.barns.grip(barn,eye.x,eye.z);consider(g.x,g.y,g.z,2.7,.3,()=>({kind:'gate',barn,label:`Ambar kapısı · [E] ${barn.to?'Kapat':'Aç'}`}))}
  const axe=this.backpack.count('axe')+this.backpack.count('saw')>0,full=!!this.hand&&this.hand.id!=='oil_lantern'
  for(const s of this.things.near(eye.x,eye.z,5.5)){
   if(s===this.seated)continue
   const kind=KINDS[s.id],r=Math.max(s.w,s.d)/2,top=s.y+s.h
   if(kind==='boat'){
    if(full)continue
    const wet=surfaceAt(s.x,s.z)==='water'
    consider(s.x,s.y+.6,s.z,1.6+r,.2,()=>({kind:'boat',site:s,label:wet?'Kayık · [E] Bin':'Kayık · [E] Suya it'}))
   }else if(kind==='tyres'){
    // Only a truck with a torn tyre has any business here.
    const n=this.gear?.worn??0;if(n&&!this.hand)consider(s.x,s.y+.5,s.z,2.4,.35,()=>({kind:'tyres',label:`Lastikçi · ${n} yeni lastik ${n*JACK.price}₺ · [E] Al, taktır`}))
    continue
   }
   if(kind==='tree'){
    if(!axe||full||this.fruitTrees.some(t=>t.x===s.x&&t.z===s.z))continue
    consider(s.x,s.y+1.2,s.z,2.1,.45,()=>({kind:'chop',tree:s,label:`${NAMES[s.id]} · [E] Kes`}))
   }else if(kind==='timber'){
    if(full)continue
    // The nearest point of a long stack, not its middle.
    const c=Math.cos(s.yaw),n=Math.sin(s.yaw),dx=eye.x-s.x,dz=eye.z-s.z,u=Math.max(-s.w/2,Math.min(s.w/2,dx*c-dz*n))*.8
    consider(s.x+u*c,Math.min(top,s.y+.7),s.z-u*n,2.4,.3,()=>({kind:'timber',site:s,label:axe?`${NAMES[s.id]} · [E] Odun yap`:`${NAMES[s.id]} · balta gerek`}))
   }else if(kind==='bough'){
    if(full)continue
    consider(s.x,s.y+s.h*.35,s.z,2.7,.45,()=>({kind:'bough',site:s,label:axe?'[E] Dalı kes':'Dal · balta gerek'}))
   }else if(kind==='trunk'){
    const c=Math.cos(s.yaw),n=Math.sin(s.yaw),dx=eye.x-s.x,dz=eye.z-s.z,u=Math.max(-s.w/2,Math.min(s.w/2,dx*c-dz*n))
    consider(s.x+u*c,s.y+s.h*.6+u*Math.tan(s.tilt??0),s.z-u*n,2.4,1.1,()=>({kind:'timber',site:s,label:'Gövde · önce dallarını temizle'}))
   }else if(kind==='stone'){
    if(this.hand||s.h<.16)continue
    const kg=stoneKg(s)
    consider(s.x,s.y+s.h*.6,s.z,2+r,.55,()=>({kind:'stone',site:s,label:kg<LIFT.hand?'[E] Taşı kaldır':kg<LIFT.roll?'[E] Kayayı yuvarla':'Kaya yerinden oynamıyor'}))
   }else if(kind==='seat'){
    if(full)continue
    consider(s.x,s.y+.5,s.z,1.9+r,.3,()=>({kind:'seat',site:s,label:`${NAMES[s.id]} · [E] Otur`+(s.id==='camp_chair'&&!this.hand?' · [X] Eline al':'')}))
   }else if(kind==='lantern'){
    if(this.hand)continue
    consider(s.x,s.y+.2,s.z,2.6,.3,()=>({kind:'lantern',site:s,label:`Gaz lambası · [E] Eline al · [X] ${(s as Placed).lit?'Söndür':'Yak'}`}))
   }else if(kind==='lamp'){
    if(full)continue
    consider(s.x,s.y+1.5,s.z,2.7,.3,()=>({kind:'lamp',site:s,label:`Fener direği · [E] ${(s as Placed).lit?'Söndür':'Yak'}`}))
   }else if(kind==='smoker'){
    if(full)continue
    const c=this.campsite,left=Math.ceil((CAMP.cure-(this.clock-c.hung))/60),n=this.backpack.count('fish')
    consider(s.x,s.y+1,s.z,2.7,.3,()=>({kind:'smoker',site:s,label:c.fish?left>0?`Tütsü rafı · ${c.fish} balık · ${left} saat sonra hazır`:`${c.fish} balık tütsülendi · [E] Al`:n?`Tütsü rafı · [E] ${Math.min(n,CAMP.smoke)} balığı as`:'Tütsü rafı · çiğ balık as'}))
   }else if(kind==='barrel'){
    if(full&&this.hand!.id!=='pot')continue
    consider(s.x,s.y+.8,s.z,2.6,.25,()=>({kind:'barrel',site:s,label:`Su fıçısı · ${Math.floor(this.campsite.water)} L · ${this.hand?.id==='pot'?'[E] Göl suyunu süzgece dök':'[E] İç, bidonu doldur · [X] Yıkan'}`}))
   }else if(kind==='sign'){
    if(full)continue
    const c=this.campsite,l=c.level
    consider(s.x,s.y+.9,s.z,2.6,.35,()=>({kind:'sign',site:s,label:`${l>1?LEVEL_NAMES[l]:'Kampın'} · ${c.open.length?'eksik: '+c.open.map(p=>p.name.toLocaleLowerCase('tr')).join(', '):'tamam'} · [X] ${this.armed?'Bir daha bas, topla':'Kampı topla'}`}))
   }else if(kind==='block'&&s.id==='chop_block'&&!this.backpack.count('axe')&&!this.trunk.count('axe'))
    consider(s.x,s.y+.7,s.z,2.4,.3,()=>({kind:'axe',site:s,label:'[E] Baltayı al'}))
  }
  if(!best&&this.nearWater(eye)){
   point=null
   const rod=this.backpack.count('rod')>0
   best={kind:'water',label:`Göl · ${this.hand?.id==='pot'?'Tencere dolu':'[E] Tencereyi doldur'} · ${rod?'[X] Olta at · [G] Yıkan':'[X] Yıkan'}`}
  }

  // 5) Brushwood, pipes and dropped firewood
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
     label:`[E] ${ITEMS[item.kind as InventoryItemId].name} al`
    }
   })
  }

  if(!best&&!this.hand&&this.shelter.ghost)best={kind:'shelter',what:'site',i:0,label:this.shelter.ghost.ok?'[E] Basılı tut · Barınağı buraya kur':this.shelter.ghost.why}
  if(this.campsite.ghost){
   // The camp comes before the first roof once there is canvas for it, and before what lies about: that is picked up looking down.
   const g=this.campsite.ghost;this.shelter.ghost=null
   if(!best||['shelter','stone','pickup'].includes((best as FocusTarget).kind)){point=null;best={kind:'camp',part:null,label:g.ok?'[E] Kampı buraya kur':g.why}}else this.campsite.ghost=null
  }
  if(best&&(best as FocusTarget).kind!=='shelter')this.shelter.ghost=null
  if(!best&&this.hand){
   const h=this.hand
   point=null
   best={kind:'hand',label:h.id==='boards'?'[E] Levhaları yere koy':h.id==='pot'?'Göl suyu · ateşte kaynat · [X] Dök':h.id==='jerrycan'?`Bidon · ${this.fuel?.can.toFixed(0)} L · [E] Yere koy`:h.id==='nozzle'?'Mazot tabancası · depoya, bidona ya da yerine tak':h.id==='oil_lantern'?`Gaz lambası · [X] Yere bırak · [L] ${h.lit?'Söndür':'Yak'}`:h.id==='camp_chair'?'[E] Sandalyeyi buraya kur':stoneKg(h)<LIFT.hand?'[E] Taşı bırak':'[E] Kayayı bırak'}
  }
  this.focusPoint=best?point:null
  return best
 }

 /** What the story needs next out of the trunk comes to hand first. */
 private wanted():InventoryItemId|null{
  for(const id of ['tarp','matches','pot','rod'] as const)if(this.trunk.count(id))return id
  return null
 }
 private took(id:InventoryItemId){if(id==='tarp')this.tell('tarp')}

 // --- The player's own camp (campsite.ts): a place, its pieces, what they are for -----------------
 private spotted={x:1e9,z:0,yaw:0,why:''}
 /** The truck stands by: what is in it and on its roof is at hand for the work. */
 private handy=false
 private armed=0
 private has_(n:Need){
  if(n==='stone')return this.hand&&KINDS[this.hand.id]==='stone'?1:0
  return this.backpack.count(n)+(this.handy?this.trunk.count(n)+(n==='wood'?this.roofWood:0):0)
 }
 private spend_(n:Need,k:number){
  if(n==='stone'){this.hand=null;return}
  k-=this.backpack.remove(n,k);if(k>0)k-=this.trunk.remove(n,k);if(k>0&&n==='wood')this.roofWood-=k
 }
 private findCampsite(eye:{x:number,y:number,z:number},yaw:number,pitch:number,chassis:R.RigidBody,consider:(x:number,y:number,z:number,reach:number,dot:number,make:()=>FocusTarget)=>void){
  const c=this.campsite,p=chassis.translation(),stone=!!this.hand&&KINDS[this.hand.id]==='stone';c.ghost=null
  if(c.at){
   if(Math.hypot(c.at.x-eye.x,c.at.z-eye.z)>14)return
   this.handy=Math.hypot(p.x-c.at.x,p.z-c.at.z)<18
   if(this.hand&&!stone)return
   for(const q of c.open){
    if(stone!==(q.how==='lay'))continue
    // The nearest side of a big piece, not its middle.
    const o=c.place(q),dx=eye.x-o.x,dz=eye.z-o.z,l=Math.hypot(dx,dz)||1,k=Math.min(l,Math.min(q.w,q.d)*.42)/l,x=o.x+dx*k,z=o.z+dz*k
    consider(x,height(x,z)+Math.min(.75,q.h*.6),z,2.9,.3,()=>({kind:'camp',part:q,label:this.campLabel(q)}))
   }
   return
  }
  const kit=this.backpack.count('canvas')>0||c.put.tent?.canvas
  if(!kit||this.hand||pitch>-.1||pitch<-.6)return
  const x=eye.x+Math.sin(yaw)*CAMP.ahead,z=eye.z+Math.cos(yaw)*CAMP.ahead,l=this.spotted
  if(Math.hypot(l.x-x,l.z-z)>.2||Math.abs(l.yaw-yaw)>.05)this.spotted={x,z,yaw,why:this.campground({x,z,yaw},p)}
  c.ghost={...this.spotted,ok:!this.spotted.why}
 }
 /** Why no camp can be founded there; empty when it can. */
 campground(s:Spot,truck:{x:number,z:number}):string{
  if(Math.max(Math.abs(s.x),Math.abs(s.z))>SIZE/2-14)return 'Harita sınırına çok yakın'
  if(campgrounds.some(([,x,z])=>Math.hypot(x-s.x,z-s.z)<30))return 'Burada zaten bir kamp var'
  if(this.land?.plots.some(q=>Math.hypot(q.x-s.x,q.z-s.z)<16))return 'Burası satılık arsa'
  if(this.blocks.some(b=>Math.min(b.w,b.d)>3&&b.h>2.2&&Math.hypot(b.x-s.x,b.z-s.z)<24))return 'Evlere çok yakın, kasabadan uzaklaş'
  const near=this.blocks.filter(b=>Math.abs(b.x-s.x)<9+b.w/2&&Math.abs(b.z-s.z)<9+b.d/2)
  let low=1e9,high=-1e9
  for(const q of [...PARTS,SIGN,LOG]){
   const f=Campsite.foot(q,s,.15),h=f.map(v=>height(v.x,v.z)),n=Math.ceil(Math.max(q.w,q.d)/.8)
   low=Math.min(low,h[0]);high=Math.max(high,h[0])
   if(Math.max(...h)-Math.min(...h)>.2+Math.max(q.w,q.d)*.13)return 'Zemin eğri, daha düz bir yer seç'
   for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    const a=f[1],b=f[2],d=f[4],x=a.x+(b.x-a.x)*i/n+(d.x-a.x)*j/n,z=a.z+(b.z-a.z)*i/n+(d.z-a.z)*j/n
    if(surfaceAt(x,z)==='water')return 'Suya çok yakın'
    if(near.some(o=>Math.abs(x-o.x)<o.w/2+.1&&Math.abs(z-o.z)<o.d/2+.1))return 'Engel var, açık bir düzlük seç'
   }
   if(distances(f[0].x,f[0].z).edge<2.2)return 'Yola çok yakın'
   if(Math.hypot(f[0].x-truck.x,f[0].z-truck.z)<Math.max(q.w,q.d)/2+2.2)return 'Aracı biraz uzağa çek'
  }
  return high-low>1.3?'Zemin eğri, daha düz bir yer seç':''
 }
 private campLabel(p:Part){
  const c=this.campsite,lack=c.lack(p)
  if(!lack.length)return `${p.name} · ${p.how==='nail'?`${c.nails[p.id]??0}/${p.blows} · [E] Çak`:'[E] Basılı tut · Ger'}`
  return `${p.name} · ${lack.map(([n])=>`${NEEDS_NAME[n]} ${c.laid(p,n)}/${p.need[n]}`).join(' · ')}${lack.some(([n])=>this.has_(n)>0)?' · [E] Koy':''}`
 }
 private useCampsite(p:Part|null):string{
  const c=this.campsite
  if(!p){
   if(!c.ghost?.ok)return ''
   c.at={x:c.ghost.x,z:c.ghost.z,yaw:c.ghost.yaw};c.ghost=null;this.raise('sign');this.say('peg')
   for(const q of PARTS)if(q.how==='lay'&&!c.lack(q).length)this.finish(q)
   this.tell('found');return 'Kamp yeri senin'
  }
  const lack=c.lack(p)
  if(!lack.length){
   if(p.how==='raise')c.work={id:p.id,t:.05}
   else{this.nailing=p;this.work=new Chop(c.site(p),this.clock*7+p.w*31);this.work.need=p.blows;this.work.done=c.nails[p.id]??0}
   return ''
  }
  let got=0
  for(const [n,k] of lack){const m=Math.min(k,this.has_(n));if(m<=0)continue;this.spend_(n,m);c.lay(p,n,m);got+=m}
  if(!got)return 'Malzeme yok · '+lack.map(([n,k])=>`${k} ${NEEDS_NAME[n]}`).join(', ')
  this.say(p.how==='lay'?'stone':'glance')
  if(p.how==='lay'&&!c.lack(p).length)this.finish(p)
  return ''
 }
 private nailing:Part|null=null
 /** A piece is done: it becomes a thing of the valley. */
 private finish(p:Part){
  const c=this.campsite,was=c.level
  c.done.add(p.id);this.raise(p.id);this.say('best');this.tell('camp')
  if(p.id==='barrel'&&!c.water)c.water=CAMP.first
  if(c.level>was)this.messages.push(`${LEVEL_NAMES[c.level]} · kamp seviyesi ${c.level}`)
 }
 private raise(id:PartId|'sign'){
  const c=this.campsite,o=id==='sign'?SIGN:PART[id],s=c.site(o)
  if(id==='smoke'&&c.fish)s.id='smoke_rack_full'
  if(id==='lamp')s.lit=c.lit
  this.things.put(s,id==='sign'?false:PART[id].solid);c.sites.set(id,s)
  const at={x:s.x,y:s.y,z:s.z,yaw:s.yaw}
  if(id==='hearth'){
   this.fires.push({...at,id:'camp-fire',lit:false,litAt:0,fuel:0,maxFuel:FIRE_BURN.max,fixed:true})
   const l=c.site(LOG);this.things.put(l,true);c.sites.set('log',l)
  }
  if(id==='tent')this.tents.push({...at,id:'camp-tent',fixed:true,own:true})
  if(id==='rack'){
   const k:Rack={id:'camp-rack',x:s.x+Math.sin(s.yaw)*1.1,y:s.y,z:s.z+Math.cos(s.yaw)*1.1,left:this.stash,at:0,site:s,own:true};this.stash=0;this.racks.push(k);this.dress(k)
  }
 }
 private stash=0
 /** Everything comes down and goes into the truck: put up again elsewhere it only has to be nailed. */
 private strike_():string{
  const c=this.campsite
  if(!this.handy)return 'Aracı kampa yaklaştır'
  if(!this.armed){this.armed=6;return 'Kampı toplamak için bir daha bas'}
  this.lower();this.stash=this.racks.find(k=>k.id==='camp-rack')?.left??0;this.racks=this.racks.filter(k=>k.id!=='camp-rack')
  for(const p of c.done)if(PART[p].how==='nail')c.nails[p]=PART[p].blows-1
  c.done.clear();c.at=null;this.armed=0
  return 'Kamp toplandı · başka bir düzlükte yeniden kur'
 }
 private lower(){
  const c=this.campsite
  for(const s of c.sites.values())this.things.take(s)
  c.sites.clear();c.work=null;this.nailing=null
  this.fires=this.fires.filter(f=>f.id!=='camp-fire');this.tents=this.tents.filter(t=>t.id!=='camp-tent')
 }
 private stepCampsite(dt:number){
  const c=this.campsite,w=c.work;this.armed=Math.max(0,this.armed-dt)
  if(!w)return
  const p=PART[w.id],o=c.place(p),far=Math.hypot(o.x-this.from.x,o.z-this.from.z)>3.6+Math.max(p.w,p.d)/2,was=w.t
  w.t+=this.holding&&!far?dt/CAMP.raise:-dt*1.4
  if(w.t<=0||far)c.work=null
  else if(w.t>=1){c.work=null;this.finish(p)}
  else if(Math.floor(w.t*6+.35)>Math.floor(was*6+.35))this.say(Math.floor(w.t*6+.35)%3?'peg':'canvas')
 }
 /** How far a piece of the camp is, or what is bought for it: for the story. */
 campFact(what:string):number{
  const c=this.campsite,had=(id:PartId,n:'canvas'|'nails')=>this.backpack.count(n)+this.trunk.count(n)+(c.put[id]?.[n]??0)>0||c.done.has(id)
  if(what==='camp')return c.at?1:0
  if(what==='tentkit')return Number(had('tent','canvas'))+Number(had('rack','nails'))
  if(what==='tentmoney'||what==='roofmoney'){const p=what==='tentmoney'?'tent':'awning';return had(p,'canvas')?1e6:this.wallet?.get()??0}
  if(what==='roofkit')return Number(had('awning','canvas'))
  if(what==='hearth')return c.done.has('hearth')?4:c.laid(PART.hearth,'stone')
  return PART[what as PartId]&&c.done.has(what as PartId)?1:0
 }
 /** No undergrowth grows through a roof, a floor or a fire. */
 bare(x:number,z:number){return this.shelter.bare(x,z)||this.campsite.bare(x,z)}
 /** Under the canvas the player tied, or under the awning of the camp: dry in the rain. */
 roofed(x:number,z:number){return this.shelter.bare(x,z)||this.campsite.roofed(x,z)||this.barns.roofed(x,z)}
 /** Points on the truck and the walker: nothing may shut on them. Lent by the game. */
 about?:()=>{x:number,z:number}[]

 // --- The shelter: a place for it, its poles, the canvas -----------------------------------
 private looked={x:1e9,z:0,yaw:0,why:null as string|null}
 private findShelter(eye:{x:number,y:number,z:number},yaw:number,pitch:number,chassis:R.RigidBody,consider:(x:number,y:number,z:number,reach:number,dot:number,make:()=>FocusTarget)=>void){
  const s=this.shelter,pipes=this.backpack.count('metal'),busy=s.work;s.ghost=null
  if(s.done)return
  if(busy)return
  if(s.at){
   const up=s.posts===4,tarp=this.backpack.count('tarp')>0
   for(let i=0;i<4;i++){
    const f=s.foot(i)
    if(!s.planted[i]){if(pipes)consider(f.x,f.y+.25,f.z,2.7,.4,()=>({kind:'shelter',what:'post',i,label:'[E] Basılı tut · Direği dik'}))}
    else if(up&&!s.tied[i]&&(s.held>=0||!s.out&&tarp)){const t=s.top(i);consider(t.x,t.y-.1,t.z,CLOTH.reach,.2,()=>({kind:'shelter',what:'tie',i,label:'[E] Basılı tut · Köşeyi bağla'}))}
   }
   if(s.out&&s.held<0){const i=s.nearest(eye),c=s.corner(i);consider(c.x,c.y,c.z,2.8,.2,()=>({kind:'shelter',what:'cloth',i,label:'[E] Brandanın ucunu tut'}))}
   else if(up&&!s.out&&!tarp)for(let i=0;i<4;i++){const f=s.foot(i);consider(f.x,f.y+1,f.z,2,.5,()=>({kind:'shelter',what:'cloth',i:-1,label:'Branda bagajda'}))}
   if(s.posts)return
  }
  // A place for it: where the player looks on the ground, the open side towards them.
  if(pipes<4||pitch>-.12||pitch<-1.2)return
  const d=Math.min(4.2,Math.max(2.4,1.6/Math.tan(-pitch))),x=eye.x+Math.sin(yaw)*d,z=eye.z+Math.cos(yaw)*d,l=this.looked
  if(Math.hypot(l.x-x,l.z-z)>.12||Math.abs(l.yaw-yaw)>.08)Object.assign(l,{x,z,yaw,why:this.validSite(x,z,1.35,chassis)??(Shelter.level({x,z,yaw})?null:'Zemin eğri, daha düz bir yer seç')})
  s.ghost={x,z,yaw,ok:!l.why,why:l.why??''}
 }
 private useShelter(what:ShelterPart,i:number){
  const s=this.shelter
  if(what==='cloth'){if(i>=0){s.held=i;s.heard.push('canvas')}return}
  if(what==='site'){
   if(!s.ghost?.ok)return
   s.at={x:s.ghost.x,z:s.ghost.z,yaw:s.ghost.yaw}
   let best=0,d=1e9;for(let k=0;k<4;k++){const f=s.foot(k),e=Math.hypot(f.x-this.from.x,f.z-this.from.z);if(e<d){d=e;best=k}}
   s.begin('plant',best);return
  }
  if(what==='post')s.begin('plant',i)
  else{
   if(!s.out&&!this.backpack.remove('tarp',1))return
   s.begin('tie',i)
  }
 }
 /** Moves the work on, and the canvas with the hand that holds it. */
 stepShelter(dt:number,hand:{x:number,y:number,z:number}|null,gust=0){
  const s=this.shelter
  if(!s.at)return
  s.step(dt,hand,this.holding,gust)
  for(const w of s.did.splice(0)){
   if(w==='slip'){this.messages.push('Branda elinden kaydı');continue}
   if(w==='plant'){this.backpack.remove('metal',1);this.stakes()}
   else if(s.done){this.roofUp();this.messages.push('Barınak hazır')}
   this.tell(w)
  }
 }
 private roofUp(){const {x,z,yaw}=this.shelter.at!;if(!this.tents.some(t=>t.id==='shelter'))this.tents.push({id:'shelter',x,y:height(x,z),z,yaw:yaw+Math.PI})}
 /** The truck runs into the poles, the player walks between them. */
 private stakes(){
  for(const c of this.posts.splice(0))this.world.removeCollider(c,true)
  const s=this.shelter
  if(s.at)for(let i=0;i<4;i++)if(s.planted[i]){const f=s.foot(i);this.posts.push(this.world.createCollider(R.ColliderDesc.cuboid(.04,.45,.04).setTranslation(f.x,f.y+.45,f.z)))}
 }
 private takeDown(){this.shelter.clear();this.stakes();this.tents=this.tents.filter(t=>t.id!=='shelter')}

 // The tyres, and the boards on the truck, in the hands or in the mud.
 private findGear(eye:{x:number,z:number},chassis:R.RigidBody,consider:(x:number,y:number,z:number,reach:number,dot:number,make:()=>FocusTarget)=>void){
  const g=this.gear,p=chassis.translation(),held=this.hand?.id==='boards';this.away=Math.hypot(p.x-eye.x,p.z-eye.z)
  if(!g)return
  if(Math.hypot(p.x-eye.x,p.z-eye.z)<4.5&&(!this.hand||held)){
   HUBS.forEach(([x,z],i)=>{
    const q=this.beside(chassis,x*1.15,z);consider(q.x,Math.min(p.y,height(q.x,q.z)+.36),q.z,g.spare.torn[i]||g.spare.job?.wheel===i?2.5:1.9,.6,()=>{
     // Which end of the tyre the player stands at says where the boards go; beside it, outwards from the truck.
     const f=this.beside(chassis,0,1),along=(eye.x-q.x)*(f.x-p.x)+(eye.z-q.z)*(f.z-p.z),side=Math.abs(along)>.35?Math.sign(along):Math.sign(z)
     if(held)return {kind:'wheel',wheel:i,side,label:`[E] Levhaları tekerin ${side>0?'önüne':'arkasına'} koy`}
     const say=g.spare.label(i)
     if(say||g.spare.job)return {kind:'wheel',wheel:i,side,label:say??'Önce öteki tekerleği bitir'}
     if(g.mending)return {kind:'wheel',wheel:i,side,label:'Delik kapatılıyor…'}
     if(g.hole[i])return {kind:'wheel',wheel:i,side,label:`${WHERE[i]} lastik patlak · [E] Tıkaçla onar`}
     return {kind:'wheel',wheel:i,side,label:`${WHERE[i]} lastik · ${g.cold[i].toFixed(1).replace('.',',')} psi${g.blowing?` → ${g.pump!.goal}`:''} · [E] İndir · [X] Şişir`}
    })
   })
   if(held||g.stowed){const q=this.beside(chassis,-.95,-1.05);consider(q.x,q.y+.75,q.z,2,.62,()=>({kind:'boards',label:held?'[E] Levhaları yerine tak':'Kurtarma levhaları · [E] Al'}))}
  }
  if(!this.hand)for(const b of g.boards)if(Math.abs(b.x-eye.x)<3&&Math.abs(b.z-eye.z)<3)consider(b.x,lie(b).y+.05,b.z,2.4,.5,()=>({kind:'boards',label:'[E] Levhaları al'}))
 }

 // The diesel pump, the filler and the can beside it on the left rear panel.
 private findFuel(eye:{x:number,z:number},chassis:R.RigidBody,consider:(x:number,y:number,z:number,reach:number,dot:number,make:()=>FocusTarget)=>void,towards:(x:number,y:number,z:number)=>number){
  const f=this.fuel,id=this.hand?.id;if(!f||id&&id!=='nozzle'&&id!=='jerrycan')return
  const held=(id??null) as Held,p=chassis.translation(),take=(what:'pump'|'filler'|'can',i=0)=>():FocusTarget=>({kind:'fuel',what,i,label:f.label(what,held)})
  if(id!=='jerrycan')f.pumps.forEach((q,i)=>{if(Math.abs(q.x-eye.x)<4&&Math.abs(q.z-eye.z)<4&&(!f.nozzle||f.nozzle.pump===i))consider(q.x,q.y+1.2,q.z,2.7,.45,take('pump',i))})
  if(Math.hypot(p.x-eye.x,p.z-eye.z)<4.5){
   // The neck and the shelf above it are a hand apart: the one the eye points at, not the nearer.
   const q=this.beside(chassis,.95,FILLER[2]),a=q.y+FILLER[1],b=q.y+.78,shelf=(f.at==='truck'||id==='jerrycan')&&towards(q.x,b,q.z)>towards(q.x,a,q.z)
   consider(q.x,shelf?b:a,q.z,2.1,.72,take(shelf?'can':'filler'))
  }
  if(!id&&typeof f.at==='object'){const a=f.at;if(Math.abs(a.x-eye.x)<3&&Math.abs(a.z-eye.z)<3)consider(a.x,height(a.x,a.z)+.25,a.z,2.4,.45,take('can'))}
 }

 // Execute [E] interaction on the current target; returns a feedback message for the HUD.
 interact(target:FocusTarget|null,timeSec:number):string{
  if(!target)return ''
  if(target.kind==='trunk'){
   if(target.action==='open'){
    this.trunkOpen=true;this.trunkTarget=1
    return 'Bagaj açıldı · [G] Bagaj deposu'
   }
   if(target.action==='matches'){
    const id=this.wanted();if(!id)return ''
    if(!this.trunk.transferTo(this.backpack,id,1))return 'Çanta dolu · önce yer aç'
    this.took(id)
    return `${ITEMS[id].name} alındı`
   }
   this.trunkOpen=false;this.trunkTarget=0
   return 'Bagaj kapandı'
  }
  if(target.kind==='wheel'){
   const g=this.gear!
   if(this.hand){this.layBoards?.(target.wheel,target.side);this.hand=null;return 'Levhalar yerinde · yavaşça gaz ver'}
   if(g.spare.job||g.spare.torn[target.wheel])return this.change?.(target.wheel)??''
   return g.mending?'':g.hole[target.wheel]?g.mend(target.wheel):g.turn(target.wheel,false)
  }
  if(target.kind==='fuel'){
   const [held,say]=this.fuel!.use(target.what,target.i,(this.hand?.id??null) as Held)
   if(held!==(this.hand?.id??null))this.hand=held?{id:held,x:0,y:0,z:0,yaw:0,w:1,h:1,d:1}:null
   return say
  }
  if(target.kind==='tyres'){
   const g=this.gear!,cost=g.worn*JACK.price
   if(this.away>25)return 'Aracı yanaştır, lastiği burada takalım'
   if(!this.wallet?.spend(cost))return `Yeterli paran yok (${cost}₺)`
   g.renew();return 'Yeni lastik takıldı · stepne yerinde'
  }
  if(target.kind==='boards'){
   const g=this.gear!
   if(this.hand){this.hand=null;g.stowed=true;return 'Levhalar yerine takıldı'}
   g.stowed=false;g.boards=[];this.hand={id:'boards',x:0,y:0,z:0,yaw:0,w:1,h:1,d:1};return ''
  }
  if(target.kind==='pickup'&&target.item.kind==='pallet'){
   if(target.item.collected)return ''
   if(this.backpack.freeSpaceFor('wood')<1)return 'Çanta dolu! Odunları bagaja bırak [Tab]'
   target.item.collected=true
   const got=this.backpack.add('wood',PALLET_WOOD)
   return `Palet kırıldı · +${got} odun`
  }
  if(target.kind==='shelter'){this.useShelter(target.what,target.i);return ''}
  if(target.kind==='camp')return this.useCampsite(target.part)
  if(target.kind==='lamp'){const l=target.site as Placed;l.lit=this.campsite.lit=!l.lit;return ''}
  if(target.kind==='sign')return this.campsite.open.length?'Sıradaki · '+this.campsite.open.map(p=>`${p.name}: ${this.campsite.lack(p).map(([n,k])=>`${k} ${NEEDS_NAME[n]}`).join(', ')||'kur'}`).join(' · '):'Kampın tamam'
  if(target.kind==='smoker'){
   const c=this.campsite
   if(c.fish){
    if(this.clock-c.hung<CAMP.cure)return ''
    const got=this.backpack.add('smokedFish',c.fish);if(!got)return 'Çanta dolu'
    c.fish-=got;this.tell('smoke',got);if(!c.fish)this.things.swap(target.site,'smoke_rack');return `+${got} tütsülenmiş balık`
   }
   const n=Math.min(this.backpack.count('fish'),CAMP.smoke);if(!n)return 'Asacak çiğ balığın yok'
   if(!this.backpack.remove('brush',1)&&!this.backpack.remove('wood',1))return 'Duman için bir çalı ya da odun gerek'
   this.backpack.remove('fish',n);c.fish=n;c.hung=this.clock;this.things.swap(target.site,'smoke_rack_full');this.tell('hang',n);return `${n} balık asıldı · 4 saatte hazır`
  }
  if(target.kind==='barrel'){
   const c=this.campsite
   if(this.hand?.id==='pot'){
    if(c.water>CAMP.barrel-.1)return 'Fıçı dolu'
    this.hand=null;if(!this.backpack.add('pot',1))this.trunk.add('pot',1);c.water=Math.min(CAMP.barrel,c.water+WATER.pot);this.say('plop');return `Fıçıda ${Math.floor(c.water)} L süzülmüş su var`
   }
   if(c.water<WATER.sip)return 'Fıçı boş · tencereyle göl suyu getir'
   c.water-=WATER.sip;this.needs.drink(30);const was=this.can,say=this.fill(c.water);c.water=Math.max(0,c.water-(this.can-was));return 'Su içtin'+say
  }
  if(target.kind==='boat')return this.sail?.(target.site)??''
  if(target.kind==='gate')return this.barns.use(target.barn,this.about?.()??[])
  if(target.kind==='water'){
   if(this.hand)return ''
   if(!this.backpack.remove('pot',1))return this.trunk.count('pot')?'Göl suyu kaynatılmadan içilmez · tencere bagajda':'Göl suyu kaynatılmadan içilmez'
   this.hand={id:'pot',x:0,y:0,z:0,yaw:0,w:.3,h:.24,d:.3};this.tell('scoop')
   return 'Tencere doldu · ateşte kaynat'
  }
  if(target.kind==='fountain'){this.needs.drink(60);return `Su içtin${this.fill()}`}
  if(target.kind==='fruit'){
   if(this.clock<target.tree.readyAt)return 'Ağaçta olgun elma kalmadı'
   const got=this.backpack.add('fruit',3)
   if(!got)return 'Çanta dolu! Eşyaları bagaja bırak [Tab]'
   target.tree.readyAt=this.clock+24*60
   return `+${got} elma toplandı · [3] Ye`
  }
  if(target.kind==='chop'||target.kind==='timber'||target.kind==='bough'){
   const site=target.kind==='chop'?target.tree:target.site
   const saw=this.backpack.count('saw')>0&&(this.sawFuel>0||this.refuel())
   if(!saw&&!this.backpack.count('axe'))return this.backpack.count('saw')?'Testerenin yakıtı bitti · marketten yakıt al':this.trunk.count('saw')?'Testere bagajda · çantana al':this.trunk.count('axe')?'Balta bagajda · çantana al':'Baltan yok · kamptaki kütükte ya da markette var'
   if(target.kind==='timber'&&KINDS[site.id]==='trunk')return ''
   const seed=this.clock*7+site.x*31+site.z*17;this.work??=saw?new Saw(site,seed):new Chop(site,seed)
   return ''
  }
  if(target.kind==='axe'){
   if(!this.backpack.add('axe',1))return 'Çanta dolu! Eşyaları bagaja bırak'
   this.things.swap(target.site,'chop_block_bare');this.tell('axe')
   return 'Balta alındı · ağaç ve kütük kesebilirsin'
  }
  if(target.kind==='stone'||target.kind==='lantern'){
   const h=target.site as Placed
   if(target.kind==='stone'&&stoneKg(h)>=LIFT.roll)return 'Bu kaya elle oynamaz'
   this.things.take(h);this.hand=h
   if(target.kind==='lantern'){h.lit=true;return 'Gaz lambası elinde'}
   return ''
  }
  if(target.kind==='stow'){
   const id=this.hand!.id==='camp_chair'?'chair':'lantern'
   if(!this.trunk.add(id,1))return 'Bagaj dolu!'
   this.trunkOpen=true;this.trunkTarget=1
   this.hand=null
   return id==='chair'?'Sandalye bagajda':'Gaz lambası bagajda'
  }
  if(target.kind==='roof'){
   const n=Math.min(this.backpack.count('wood'),ROOF.max-this.roofWood)
   if(n<=0)return this.roofWood>=ROOF.max?'Tavan dolu':'Çantada odun yok'
   this.backpack.remove('wood',n);this.roofWood+=n
   return `${n} odun tavana bağlandı`
  }
  if(target.kind==='rack'){
   const k=target.rack
   if(k.own){
    const n=Math.min(this.backpack.count('wood'),RACK.full-k.left)
    if(n<=0)return k.left>=RACK.full?'Odunluk dolu':'Çantada odun yok'
    this.backpack.remove('wood',n);k.left+=n;this.dress(k);this.tell('stack',n)
    return `Odunluğun ${k.left}/${RACK.full}`
   }
   if(k.left<=0)return 'Odunluk boş · zamanla dolar'
   const got=this.backpack.add('wood',Math.min(RACK.wood,k.left))
   if(!got)return 'Çanta dolu! Odunları bagaja ya da tavana koy'
   if(k.left===RACK.full)k.at=this.clock
   k.left-=got;this.dress(k)
   return `+${got} odun`
  }
  if(target.kind==='pickup'){
   if(target.item.collected)return ''
   if(!this.backpack.canAdd(target.item.kind==='pallet'?'wood':target.item.kind,1)){
    return 'Çanta dolu! Eşyaları bagaja bırak [Tab]'
   }
   target.item.collected=true
   this.backpack.add(target.item.kind==='pallet'?'wood':target.item.kind,1)
   this.tell(target.item.kind);const id=target.item.kind as InventoryItemId
   return `${ITEMS[id].name} · ${this.backpack.count(id)}`
  }
  if(target.kind==='fire'){
   const f=target.fire
   if(f.pot!==undefined&&f.pot>=WATER.boil){
    if(!this.backpack.count('can'))return 'Su bidonu bagajda'
    if(this.can>WATER.can-.1)return 'Bidon dolu'
    f.pot=undefined;if(!this.backpack.add('pot',1))this.trunk.add('pot',1)
    const say='Kaynamış su dolduruldu'+this.fill(WATER.pot);this.tell('pour');return say
   }
   if(f.pot!==undefined&&f.lit)return 'Su daha kaynamadı'
   if(f.lit&&this.hand?.id==='pot'){this.hand=null;f.pot=0;return 'Tencere ateşte'}
   if(target.fire.lit&&this.backpack.count('fish')){
    const n=this.backpack.count('fish')
    this.backpack.remove('fish',n);const got=this.backpack.add('cookedFish',n)
    if(got<n)this.backpack.add('fish',n-got)
    this.tell('cook',got)
    return `${got} balık pişirildi · [3] Ye`
   }
   if(target.fire.lit){
    target.fire.lit=false
    return `Kamp ateşi söndürüldü (kalan yakıt: ${formatDuration(target.fire.fuel)})`
   }
   if(target.fire.fuel<=0)return 'Ocak boş · önce [X] ile çalı ya da odun koy'
   if(!this.inventory.matches)return 'Kibrit bagajda'
   target.fire.lit=true;this.tell('light')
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
  if(target.kind==='seat'&&target.site.id==='camp_chair'&&!this.hand){this.things.take(target.site);this.hand=target.site as Placed;return ''}
  if(target.kind==='wheel'){const g=this.gear!;return this.hand||g.mending||g.spare.job||g.hole[target.wheel]?null:g.turn(target.wheel,true)}
  if(target.kind==='lantern'){const l=target.site as Placed;l.lit=!l.lit;return l.lit?'Lamba yandı':'Lamba söndü'}
  if(target.kind==='roof'){
   const got=this.backpack.add('wood',Math.min(6,this.roofWood));this.roofWood-=got
   return got?`${got} odun indirildi`:this.roofWood?'Çanta dolu!':'Tavanda odun yok'
  }
  if(target.kind==='fountain'){this.needs.wash();return 'Elini yüzünü yıkadın · tertemizsin'}
  if(target.kind==='boat'){
   if(target.site||!this.backpack.count('rod'))return ''
   // Out on the water the line goes down where the big ones are.
   this.line=new Angling(this.clock*13+this.nextId,.45);return ''
  }
  if(target.kind==='water'){
   if(!this.backpack.count('rod')){this.needs.wash();return 'Gölde yıkandın · tertemizsin (balık için marketten olta al)'}
   if(this.hand)return 'Önce elindekini bırak'
   this.line=new Angling(this.clock*13+this.nextId);return ''
  }
  if(target.kind==='sign')return this.strike_()
  if(target.kind==='barrel'){const c=this.campsite;if(c.water<3)return 'Fıçıda yıkanacak kadar su yok';c.water-=3;this.needs.wash();return 'Yıkandın · tertemizsin'}
  if(target.kind==='rack'&&target.rack.own){
   const k=target.rack,got=this.backpack.add('wood',Math.min(6,k.left));k.left-=got;this.dress(k)
   return got?`${got} odun alındı`:k.left?'Çanta dolu!':'Odunluk boş'
  }
  return null
 }
 // [G] at open water: wash.
 wash(target:FocusTarget|null):string|null{
  if(target?.kind==='water'){this.needs.wash();return 'Gölde yıkandın · tertemizsin'}
  return null
 }
 /** The shop takes the whole catch, raw or smoked. */
 sell(id:'fish'|'smokedFish'='fish'):string{
  const n=this.backpack.count(id);if(!n)return id==='fish'?'Satacak çiğ balığın yok':'Tütsülenmiş balığın yok'
  this.backpack.remove(id,n);this.wallet?.spend(-n*SHOP[id]);this.tell(id==='fish'?'sell':'sellsmoked',n)
  return `${n} balık satıldı · +${n*SHOP[id]}₺`
 }
 // [L] on foot: flashlight on/off. A dead battery is swapped for a spare from the backpack.
 toggleTorch():string{
  if(this.hand?.id==='oil_lantern'){this.hand.lit=!this.hand.lit;return ''}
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
  return 'Market · [E] Alışveriş'
 }
 /** Things one has only one of. */
 owned(id:Goods){return (id==='rod'||id==='axe'||id==='saw')&&this.has(id)}
 buy(id:Goods){
  const name=ITEMS[id].name
  if(this.owned(id))return `${name} zaten var`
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
  const log=this.backpack.remove('wood',1)>0
  if(!log&&!this.backpack.remove('brush',1)){
   return {ok:false,message:'Ateşe atmak için çantada çalı ya da odun yok',fuel:fire.fuel}
  }
  fire.fuel=Math.min(fire.maxFuel,fire.fuel+(log?FIRE_BURN.perWood:FIRE_BURN.perBrush));if(log)this.tell('stoke')
  return {
   ok:true,
   fuel:fire.fuel,
   message:`Ateşe ${log?'odun':'çalı'} atıldı · Kalan süre: ${formatDuration(fire.fuel)}`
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
  if(!tent.fixed||tent.own)this.tell('sleep')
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
  if(tentId==='shelter'){
   if(!this.backpack.canAdd('metal',4)||!this.backpack.canAdd('tarp',1))return {ok:false,message:'Barınağı toplamak için çantada yer aç',returned:0}
   this.takeDown();this.backpack.add('tarp',1)
   return {ok:true,returned:this.backpack.add('metal',4),message:'Barınak toplandı · başka bir yere kurabilirsin'}
  }
  if(this.tents[idx].fixed)return {ok:false,message:'Bu çadır kampın, yerinde kalır',returned:0}
  if(!this.backpack.canAdd('metal',CAMP_COST.metal)){
   return {
    ok:false,
    message:`Çantada ${CAMP_COST.metal} metal için yer yok · Önce bagaja eşya bırak`,
    returned:0
   }
  }
  const [tent]=this.tents.splice(idx,1)
  if(tent.collider)this.world.removeCollider(tent.collider,true)
  const returned=this.backpack.add('metal',CAMP_COST.metal)
  return {
   ok:true,
   returned,
   message:`Çadır toplandı · +${returned} metal parça çantaya eklendi`
  }
 }

 // A point beside the truck: metres to its left and ahead.
 private beside(chassis:R.RigidBody,x:number,z:number){
  const p=chassis.translation(),q=chassis.rotation(),yaw=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x)),c=Math.cos(yaw),s=Math.sin(yaw)
  return {x:p.x+x*c+z*s,y:p.y,z:p.z-x*s+z*c}
 }
 // The rack shows the logs that are left on it.
 private dress(k:Rack){if(k.site)this.things.swap(k.site,k.left>=RACK.full?'wood_rack':'wood_rack_'+Math.ceil(k.left/2)*2)}
 /** Where the eye goes when the player sits on a thing, and which way it looks. */
 sit(s:Site,feet:{x:number,z:number}){
  const c=Math.cos(s.yaw),n=Math.sin(s.yaw),dx=feet.x-s.x,dz=feet.z-s.z,u=dx*c-dz*n,v=dx*n+dz*c,side=v<0?-1:1
  // Benches and chairs have a back; on a log you face the way you came, at a table its middle.
  let at=.02,look=s.yaw
  if(s.id==='log_seat')look=s.yaw+(side<0?Math.PI:0)
  else if(s.id==='picnic_table'){at=side*.74;look=s.yaw+(side>0?Math.PI:0)}
  const along=s.id==='camp_chair'?0:Math.max(-s.w/2+.35,Math.min(s.w/2-.35,u))
  this.seated=s;this.face=Math.atan2(Math.sin(look),Math.cos(look))
  return {x:s.x+along*c+at*n,y:s.y+SEAT[s.id]+.76,z:s.z-along*n+at*c}
 }
 stand(){this.seated=null}
 /** Puts down what is in the hands, a step ahead. */
 putDown(feet:{x:number,y:number,z:number},yaw:number):string{
  const h=this.hand;if(!h)return ''
  if(h.id==='boards'){this.gear!.drop(feet.x,feet.z,yaw);this.hand=null;return ''}
  if(h.id==='nozzle')return 'Tabancayı pompadaki yerine as'
  if(h.id==='pot'){this.hand=null;if(!this.backpack.add('pot',1))this.trunk.add('pot',1);return 'Su döküldü'}
  if(h.id==='jerrycan'){const x=feet.x+Math.sin(yaw)*.7,z=feet.z+Math.cos(yaw)*.7;this.fuel!.at={x,z,yaw};this.fuel!.pouring=false;this.hand=null;return ''}
  const r=.75+Math.max(h.w,h.d)/2,x=feet.x+Math.sin(yaw)*r,z=feet.z+Math.cos(yaw)*r
  if(Math.max(Math.abs(x),Math.abs(z))>SIZE/2-4)return 'Buraya bırakılmaz'
  if(this.blocks.some(b=>Math.abs(x-b.x)<b.w/2+h.w*.3&&Math.abs(z-b.z)<b.d/2+h.d*.3&&Math.abs(b.y-feet.y)<3))return 'Burada yer yok'
  const stone=KINDS[h.id]==='stone'
  this.things.put({...h,x,y:height(x,z)-(stone?h.h*.12:0),z,yaw:stone?h.yaw:yaw})
  this.hand=null
  return ''
 }
 /** One tick with the rod: the button is `holding`, the float asks the ground where it fell. */
 private stepLine(dt:number){
  const a=this.line;if(!a)return
  if(this.holding)a.press();else a.release()
  if(a.step(dt))a.settle((x,z)=>surfaceAt(x,z)==='water',this.clock%1440)
  if(a.phase==='fight'&&a.down&&(this.reel-=dt)<=0){this.reel=.14;this.say('reel')}
  if(a.phase==='landed'&&a.t>3.2)a.again()
  for(const h of a.heard.splice(0)){
   this.say(h)
   if(h==='dry')this.messages.push('Şamandıra karaya düştü · suya doğru at')
   else if(h==='early')this.messages.push('Erken çektin · batmasını bekle')
   else if(h==='gone')this.messages.push('Yemi alıp gitti')
   else if(h==='snap')this.messages.push('Misina koptu · yeşilde tut')
   else if(h==='slip')this.messages.push('Balık kurtuldu · misina boş kaldı')
   else if(h==='land'&&a.fish){
    const f=a.fish,n=portions(f.kg),best=!this.record||f.kg>this.record.kg,got=Math.min(n,this.backpack.freeSpaceFor('fish'))
    if(got)this.backpack.add('fish',got)
    this.messages.push(`${f.name} · ${kilo(f.kg)}${best&&this.record?' · rekor':''}${got?'':' · çanta dolu, geri bıraktın'}`)
    if(best)this.record={name:f.name,kg:f.kg}
    this.tell('fish')
   }
  }
 }
 private reel=0
 /** The rod goes back: by walking off, by the second key, or by climbing in. */
 stow(){this.line=null}
 private say(id:string){this.sounds.push(id);if(this.sounds.length>8)this.sounds.shift()}
 /** The player strikes: now, wherever the needle is (chop.ts). */
 strike(){return this.work?.hit()??false}
 /** A bottle of mix into the saw's tank. */
 private refuel(){
  if(!this.backpack.remove('mix',1))return false
  this.sawFuel=1;const n=this.backpack.count('mix');this.messages.push(`Testereye yakıt kondu · ${n?`${n} şişe kaldı`:'son şişeydi'}`);return true
 }
 private stepAxe(dt:number){
  for(const f of this.falls)f.t+=dt
  while(this.falls.length&&this.falls[0].t>=SWING.fall){
   const f=this.falls.shift()!
   const left=felled(f.site,f.dx,f.dz);for(const s of left)this.things.put(s)
   // Over water only bare logs are left to work on.
   if(!left.some(s=>KINDS[s.id]==='bough'))this.tell('limb',9)
   this.landed.push({x:f.site.x,z:f.site.z,dx:f.dx,dz:f.dz,h:f.site.h,leaf:/birch|oak/.test(f.site.id)})
  }
  const w=this.work
  if(!w)return
  w.tired=this.needs.energy<25
  const saw=w instanceof Saw?w:null;if(saw)saw.down=this.holding
  const b=w.step(dt)
  if(saw){
   this.sawFuel=Math.max(0,this.sawFuel-saw.burnt);saw.burnt=0
   if(!this.sawFuel&&!this.refuel()&&!b){this.work=null;this.messages.push('Testerenin yakıtı bitti · marketten yakıt al');return}
  }
  if(!b)return
  const s=w.site,job=w.job
  const at=cutAt(s,this.from);this.struck.push({x:at.x,y:at.y,z:at.z,job,clean:b.clean,best:b.best})
  if(!saw)this.say(job==='nail'?b.clean?'peg':'glance':b.best?'best':b.clean?'chop':'glance');if(job==='fell'&&b.clean&&w.done<w.need&&w.done>=w.need*.6)this.say('creak')
  this.needs.energy=Math.max(0,this.needs.energy-(saw?.05:b.clean?.12:.3))
  if(job==='nail'&&this.nailing){
   const p=this.nailing;this.campsite.nails[p.id]=w.done
   if(w.done>=w.need){this.work=null;this.nailing=null;this.finish(p)}
   return
  }
  if(!b.clean||w.done<w.need)return
  this.needs.hygiene=Math.max(0,this.needs.hygiene-1)
  if(job==='fell'){
   const dx=s.x-this.from.x,dz=s.z-this.from.z,l=Math.hypot(dx,dz)||1
   this.work=null;this.things.take(s);this.tell('fell');this.falls.push({site:s,dx:dx/l,dz:dz/l,t:0});this.say('timber')
  }else if(job==='limb'){
   const t=trunkOf(this.things,s)
   this.things.take(s);this.tell('limb');this.give('brush',1,s)
   const left=t?boughs(this.things,t):[]
   if(t&&!left.length){this.things.take(t);for(const l of logs(t))this.things.put(l);this.messages.push('Gövde temiz · kütükleri odun yap')}
   // On to the next bough an arm's length away; the rest are a few steps along the trunk.
   const next=left.filter(q=>Math.hypot(q.x-this.from.x,q.z-this.from.z)<2.7).sort((p,q)=>Math.hypot(p.x-this.from.x,p.z-this.from.z)-Math.hypot(q.x-this.from.x,q.z-this.from.z))[0]
   if(next)w.next(next);else this.work=null
  }else{
   this.chips.push({x:at.x,y:at.y+.1,z:at.z,yaw:s.yaw});this.tell('split');this.give('wood',CUT.wood,s)
   if(s.id==='fallen_log'){
    const rest=shorter(s as Placed,this.from)
    this.things.take(s);if(rest)this.things.put(rest)
    if(rest)w.next(rest);else this.work=null
   }else{
    const n=(this.rounds.get(s)??0)+1
    if(n>=TIMBER[s.id]){this.rounds.delete(s);this.things.take(s);this.work=null}else{this.rounds.set(s,n);w.next(s)}
   }
  }
 }
 /** Into the bag, and on the ground what does not fit. */
 private give(id:'wood'|'brush',n:number,s:Site){
  const got=this.backpack.add(id,n)
  for(let i=got;i<n;i++){
   const a=i*2.1+s.x,x=this.from.x+(s.x-this.from.x)*.5+Math.cos(a)*.35,z=this.from.z+(s.z-this.from.z)*.5+Math.sin(a)*.35
   this.pickups.push({id:'drop-'+this.nextId++,kind:id,x,y:height(x,z),z,yaw:a,collected:false,dropped:true})
  }
  this.messages.push(got<n?'Çanta dolu · yere düştü':`+${n} ${id==='wood'?'odun':'çalı'}`)
 }
 /** Feet of the player, kept by the game: where a stroke comes from. Walking off ends the work. */
 from={x:0,z:0}
 follow(x:number,z:number){
  this.from.x=x;this.from.z=z
  const w=this.work
  if(w&&Math.hypot(w.site.x-x,w.site.z-z)>3.4+Math.max(w.site.w,w.site.d)/2*(w.job==='fell'?0:1))this.work=null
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
  if(id==='chair'||id==='lantern')return this.unpack(id)
  const moved=this.trunk.transferTo(this.backpack,id,qty)
  if(moved<=0){
   return {
    ok:false,
    moved:0,
    message:this.trunk.count(id)<=0?`Bagajda ${ITEMS[id].short} yok`:'Çanta dolu!'
   }
  }
  this.took(id)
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
  const big=this.trunk.slots[slotIndex]?.id
  if(big==='chair'||big==='lantern')return this.unpack(big)
  const res=this.trunk.transferSlotTo(slotIndex,this.backpack,qty)
  if(res.moved<=0)return {ok:false,moved:0,message:res.id?'Çanta dolu!':'Boş yuva'}
  this.took(res.id!)
  return {ok:true,moved:res.moved,message:`${res.moved}× ${ITEMS[res.id!].short} çantaya alındı`}
 }

 // The chair and the lantern do not fit a backpack: they come out into the hands.
 unpack(id:'chair'|'lantern'):{ok:boolean,moved:number,message:string}{
  if(this.hand)return {ok:false,moved:0,message:'Elin dolu'}
  this.trunk.remove(id,1)
  this.hand=id==='chair'?{id:'camp_chair',x:0,y:0,z:0,yaw:0,w:.68,h:.94,d:.62}:{id:'oil_lantern',x:0,y:0,z:0,yaw:0,w:.2,h:.38,d:.18,lit:true}
  return {ok:true,moved:1,message:id==='chair'?'Sandalye elinde':'Gaz lambası elinde'}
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
  if(this.backpack.count('tarp'))this.took('tarp')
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
   fires:this.fires.filter(f=>!f.fixed).map(f=>({x:f.x,z:f.z,yaw:f.yaw,lit:f.lit,fuel:f.fuel})),
   campsite:this.campsite.snapshot(),stash:this.stash,
   camps:this.fires.filter(f=>f.fixed&&(f.lit||f.fuel>0)).map(f=>[f.id,Math.round(f.fuel),f.lit?1:0]),
   things:this.things.snapshot(),barns:this.barns.snapshot(),roof:this.roofWood,
   hand:this.hand?[this.hand.id,this.hand.w,this.hand.h,this.hand.d,this.hand.tint??0xffffff]:null,
   racks:this.racks.filter(k=>k.left!==(k.own?0:RACK.full)).map(k=>[k.id,k.left,Math.round(this.clock-k.at)]),
   drops:this.pickups.filter(p=>p.dropped&&!p.collected).map(p=>[Math.round(p.x*100)/100,Math.round(p.z*100)/100]),
   axe:this.things.all('block').filter(s=>s.id==='chop_block_bare').map(s=>[s.x,s.z]),
   can:Math.round(this.can*100)/100,shelter:this.shelter.snapshot(),
   tents:this.tents.filter(t=>!t.fixed&&t.id!=='shelter').map(t=>({x:t.x,z:t.z,yaw:t.yaw})),
   needs:this.needs.snapshot(),gear:this.gear?.snapshot(),fuel:this.fuel?.snapshot(),
   torch:Math.round(this.torchCharge),saw:+this.sawFuel.toFixed(3),record:this.record?[this.record.name,this.record.kg]:null,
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
  this.needs.restore(d.needs);this.gear?.restore(d.gear,SIZE/2-4);this.fuel?.restore(d.fuel,SIZE/2-4)
  if(num(d.saw))this.sawFuel=Math.max(0,Math.min(1,d.saw as number))
  if(num(d.torch))this.torchCharge=Math.max(0,Math.min(100,d.torch as number))
  if(Array.isArray(d.record)&&num(d.record[1])){const k=FISHES.find(k=>k.name===d.record![0]);if(k)this.record={name:k.name,kg:Math.max(0,Math.min(k.max,d.record[1] as number))}}
  if(num(d.can))this.can=Math.max(0,Math.min(WATER.can,d.can as number))
  this.shelter.restore(d.shelter,SIZE/2-4);if(this.shelter.done)this.roofUp();this.stakes()
  // What the truck is packed with is never lost: older saves had none of it, and a pot may have been on a fire.
  for(const id of ['matches','can','pot','tarp','rod'] as const)if(!this.has(id)&&!(id==='tarp'&&this.shelter.out)&&!this.trunk.add(id,1))this.backpack.add(id,1)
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
  const list=(v:unknown,n:number)=>Array.isArray(v)?(v as unknown[]).slice(0,n).filter(Array.isArray) as unknown[][]:[]
  this.things.restore(d.things,SIZE/2);this.barns.restore(d.barns)
  this.campsite.restore(d.campsite,SIZE/2-10);if(num(d.stash))this.stash=Math.max(0,Math.min(RACK.full,Math.floor(d.stash)))
  if(this.campsite.at){this.raise('sign');for(const id of this.campsite.done)this.raise(id)}
  if(num(d.roof))this.roofWood=Math.max(0,Math.min(ROOF.max,Math.floor(d.roof as number)))
  for(const [id,fuel,lit] of list(d.camps,40)){const f=this.fires.find(f=>f.id===id);if(f&&num(fuel)){f.fuel=Math.max(0,Math.min(f.maxFuel,fuel as number));f.lit=!!lit&&f.fuel>0}}
  for(const [id,left,ago] of list(d.racks,200)){const k=this.racks.find(k=>k.id===id);if(k&&num(left)&&num(ago)){k.left=Math.max(0,Math.min(RACK.full,Math.floor(left as number)));k.at=this.clock-(ago as number);this.dress(k)}}
  for(const [x,z] of list(d.drops,200))if(inside(x,z))this.pickups.push({id:'drop-'+this.nextId++,kind:'wood',x:x as number,y:height(x as number,z as number),z:z as number,yaw:(x as number)*3,collected:false,dropped:true})
  for(const [x,z] of list(d.axe,40)){const s=this.things.all('block').find(s=>s.id==='chop_block'&&s.x===x&&s.z===z);if(s)this.things.swap(s,'chop_block_bare')}
  if(Array.isArray(d.hand)&&['stone','lantern','seat'].includes(KINDS[d.hand[0] as string])&&d.hand.slice(1,4).every(v=>num(v)&&(v as number)<4)){
   const [id,w,h,dd,tint]=d.hand as [string,number,number,number,number]
   this.hand={id,x:0,y:0,z:0,yaw:0,w,h,d:dd,...(tint!==0xffffff&&num(tint)?{tint}:{}),lit:id==='oil_lantern'}
  }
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
  const kind=this.backpack.count('brush')>=CAMP_COST.wood?'brush':'wood'
  if(this.backpack.count(kind)<CAMP_COST.wood)
   return {ok:false,message:`Ateş kurmak için ${CAMP_COST.wood} çalı ya da odun gerekli`}
  const x=feet.x+Math.sin(yaw)*2.2,z=feet.z+Math.cos(yaw)*2.2
  const err=this.validSite(x,z,.65,chassis)
  if(err)return {ok:false,message:err}
  const y=height(x,z)
  const collider=this.world.createCollider(R.ColliderDesc.cuboid(.48,.22,.48).setTranslation(x,y+.22,z))
  this.backpack.remove(kind,CAMP_COST.wood)
  const fire:Campfire={id:`campfire-${this.nextId++}`,x,y,z,yaw,lit:false,litAt:0,fuel:kind==='wood'?FIRE_BURN.initial:FIRE_BURN.perBrush*CAMP_COST.wood,maxFuel:FIRE_BURN.max,collider}
  this.fires.push(fire)
  return {
   ok:true,
   message:this.inventory.matches?'Kamp ateşi hazırlandı · [E] ile yak · [X] Odun at':'Kamp ateşi hazırlandı · Yakmak için bagajdan kibrit al'
  }
 }

 // Pitch a tent 3.1 m ahead of the player facing back toward them (costs 3 metal parts).
}
