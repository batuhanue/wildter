import R from '@dimforge/rapier3d-compat'
import {valley,distances} from '../valley.ts'
import {height,surfaceAt,seedRandom,SIZE,type Block} from '../world.ts'

// Authoritative on-foot trunk, foraging, campfire and tent state.
// Every mutable world item carries a stable ID so future multiplayer replication
// can sync interactions as discrete validated commands (see Network Architecture §8).

export type ItemKind='wood'|'metal'
export type Pickup={id:string,kind:ItemKind,x:number,y:number,z:number,yaw:number,collected:boolean}
export type Campfire={id:string,x:number,y:number,z:number,yaw:number,lit:boolean,litAt:number,collider:R.Collider}
export type Tent={id:string,x:number,y:number,z:number,yaw:number,collider:R.Collider}

export type FocusTarget=
 |{kind:'trunk',action:'open'|'matches'|'close',label:string}
 |{kind:'pickup',item:Pickup,label:string}
 |{kind:'fire',fire:Campfire,canLight:boolean,label:string}

export const CAMP_COST={wood:3,metal:3} as const
export const CAMP_REACH={trunk:2.55,pickup:2.65,fire:2.75} as const

export class CampSystem {
 trunkOpen=false
 // Smooth visual angle 0..1 stepped in fixed simulation or view interpolation
 trunkTarget=0
 matchesInTrunk=true
 inventory={matches:false,wood:0,metal:0}
 pickups:Pickup[]=[]
 fires:Campfire[]=[]
 tents:Tent[]=[]
 private nextId=1
 private world:R.World
 private blocks:Block[]

 constructor(world:R.World,blocks:Block[]){
  this.world=world
  this.blocks=blocks
  this.spawnPickups()
 }

 reset(){
  this.trunkOpen=false
  this.trunkTarget=0
  this.matchesInTrunk=true
  this.inventory={matches:false,wood:0,metal:0}
  for(const p of this.pickups)p.collected=false
  for(const f of this.fires)this.world.removeCollider(f.collider,true)
  for(const t of this.tents)this.world.removeCollider(t.collider,true)
  this.fires=[]
  this.tents=[]
  this.nextId=1
 }

 private spawnPickups(){
  const rng=seedRandom(0x57494c44)
  const list:Pickup[]=[]
  let wid=1,mid=1
  const blocked=(x:number,z:number,pad=1.2)=>
   this.blocks.some(b=>Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad)||
   list.some(p=>Math.hypot(x-p.x,z-p.z)<1.6)
  const add=(kind:ItemKind,x:number,z:number)=>{
   if(Math.max(Math.abs(x),Math.abs(z))>SIZE/2-8)return false
   if(surfaceAt(x,z)==='water')return false
   if(blocked(x,z,.85))return false
   const id=kind==='wood'?`wood-${String(wid++).padStart(3,'0')}`:`metal-${String(mid++).padStart(3,'0')}`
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
   for(let i=0;i<trees.length&&wid<=96;i+=Math.max(1,Math.floor(trees.length/110))){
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
   }
  }else{
   // Physics lab fallback world (spawn around z = -65)
   for(const [x,z] of [[-7,-62],[-8,-54],[7,-58],[8,-48],[-6,-44],[7,-38]] as [number,number][])add('wood',x,z)
   for(const [x,z] of [[-11,-56],[-12,-51],[6,-64],[9,-61],[-9,-68],[6,-52]] as [number,number][])add('metal',x,z)
  }
  this.pickups=list
 }

 // World position of the rear trunk interaction point (just behind the tailgate at local z = -2.05).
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

 // Best interactive object in front of the on-foot player within reach.
 findTarget(eye:{x:number,y:number,z:number},yaw:number,pitch:number,chassis:R.RigidBody):FocusTarget|null{
  const cp=Math.cos(pitch)
  const fx=Math.sin(yaw)*cp,fy=Math.sin(pitch),fz=Math.cos(yaw)*cp
  let bestScore=1e9,best:FocusTarget|null=null

  const consider=(tx:number,ty:number,tz:number,reach:number,minDot:number,make:()=>FocusTarget)=>{
   const dx=tx-eye.x,dy=ty-eye.y,dz=tz-eye.z
   const dist=Math.hypot(dx,dy,dz)
   if(dist>reach)return
   const dot=dist<1e-3?1:(dx*fx+dy*fy+dz*fz)/dist
   // Close underfoot items remain reachable with a wider cone; farther items require looking toward them.
   if(dot<(dist<1.15?.05:minDot))return
   const score=dist*(1.35-dot*.65)
   if(score<bestScore){bestScore=score;best=make()}
  }

  // 1) Rear trunk of the vehicle
  const tp=this.trunkPoint(chassis)
  consider(tp.x,tp.y,tp.z,CAMP_REACH.trunk,.28,()=>{
   if(!this.trunkOpen)return {kind:'trunk',action:'open',label:'[E] Bagajı aç'}
   if(this.matchesInTrunk)return {kind:'trunk',action:'matches',label:'[E] Bagajdan kibriti al'}
   return {kind:'trunk',action:'close',label:'[E] Bagajı kapat'}
  })

  // 2) Placed campfires
  for(const fire of this.fires){
   consider(fire.x,fire.y+.35,fire.z,CAMP_REACH.fire,.25,()=>{
    if(fire.lit)return {kind:'fire',fire,canLight:true,label:'Kamp ateşi yanıyor · [E] Söndür'}
    if(this.inventory.matches)return {kind:'fire',fire,canLight:true,label:'[E] Kibrit ile ateşi yak'}
    return {kind:'fire',fire,canLight:false,label:'Ateşi yakmak için bagajdan kibrit al'}
   })
  }

  // 3) Uncollected wood & metal pickups
  for(const item of this.pickups){
   if(item.collected)continue
   if(Math.abs(item.x-eye.x)>CAMP_REACH.pickup||Math.abs(item.z-eye.z)>CAMP_REACH.pickup)continue
   consider(item.x,item.y+.18,item.z,CAMP_REACH.pickup,.22,()=>({
    kind:'pickup',
    item,
    label:item.kind==='wood'
     ?`[E] Odun topla (${this.inventory.wood}/${CAMP_COST.wood})`
     :`[E] Metal parça topla (${this.inventory.metal}/${CAMP_COST.metal})`
   }))
  }

  return best
 }

 // Execute [E] interaction on the current target; returns a feedback message for the HUD.
 interact(target:FocusTarget|null,timeSec:number):string{
  if(!target)return ''
  if(target.kind==='trunk'){
   if(target.action==='open'){
    this.trunkOpen=true;this.trunkTarget=1
    return this.matchesInTrunk?'Bagaj açıldı · İçeride kibrit kutusu var':'Bagaj açıldı'
   }
   if(target.action==='matches'){
    this.matchesInTrunk=false;this.inventory.matches=true
    return 'Kibrit kutusu alındı!'
   }
   this.trunkOpen=false;this.trunkTarget=0
   return 'Bagaj kapandı'
  }
  if(target.kind==='pickup'){
   if(target.item.collected)return ''
   target.item.collected=true
   if(target.item.kind==='wood'){
    this.inventory.wood++
    return `Odun toplandı (${this.inventory.wood}/${CAMP_COST.wood})`
   }
   this.inventory.metal++
   return `Metal parça toplandı (${this.inventory.metal}/${CAMP_COST.metal})`
  }
  if(target.kind==='fire'){
   if(target.fire.lit){
    target.fire.lit=false
    return 'Kamp ateşi söndürüldü'
   }
   if(!this.inventory.matches)return 'Ateşi yakmak için önce bagajdan kibrit al!'
   target.fire.lit=true
   target.fire.litAt=timeSec
   return 'Kamp ateşi yakıldı!'
  }
  return ''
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
  if(!Number.isFinite(y))return 'Geçersiz zemin'
  return null
 }

 // Place an unlit graybox campfire 2.2 m ahead of the player (costs 3 wood; lit afterwards with matches).
 buildFire(feet:{x:number,y:number,z:number},yaw:number,chassis:R.RigidBody):{ok:boolean,message:string}{
  if(this.inventory.wood<CAMP_COST.wood)
   return {ok:false,message:`Ateş kurmak için ${CAMP_COST.wood} odun gerekli (${this.inventory.wood}/${CAMP_COST.wood})`}
  const x=feet.x+Math.sin(yaw)*2.2,z=feet.z+Math.cos(yaw)*2.2
  const err=this.validSite(x,z,.65,chassis)
  if(err)return {ok:false,message:err}
  const y=height(x,z)
  const collider=this.world.createCollider(R.ColliderDesc.cuboid(.48,.22,.48).setTranslation(x,y+.22,z))
  this.inventory.wood-=CAMP_COST.wood
  const fire:Campfire={id:`campfire-${this.nextId++}`,x,y,z,yaw,lit:false,litAt:0,collider}
  this.fires.push(fire)
  return {
   ok:true,
   message:this.inventory.matches?'Kamp ateşi hazırlandı · [E] ile yak':'Kamp ateşi hazırlandı · Yakmak için bagajdan kibrit al'
  }
 }

 // Pitch a graybox tent 3.1 m ahead of the player facing back toward them (costs 3 metal parts).
 buildTent(feet:{x:number,y:number,z:number},yaw:number,chassis:R.RigidBody):{ok:boolean,message:string}{
  if(this.inventory.metal<CAMP_COST.metal)
   return {ok:false,message:`Çadır kurmak için ${CAMP_COST.metal} metal parça gerekli (${this.inventory.metal}/${CAMP_COST.metal})`}
  const x=feet.x+Math.sin(yaw)*3.1,z=feet.z+Math.cos(yaw)*3.1
  const err=this.validSite(x,z,1.45,chassis)
  if(err)return {ok:false,message:err}
  const y=height(x,z),facing=yaw+Math.PI
  const collider=this.world.createCollider(
   R.ColliderDesc.cuboid(1.05,.75,1.3)
    .setTranslation(x,y+.75,z)
    .setRotation({x:0,y:Math.sin(facing/2),z:0,w:Math.cos(facing/2)})
  )
  this.inventory.metal-=CAMP_COST.metal
  const tent:Tent={id:`tent-${this.nextId++}`,x,y,z,yaw:facing,collider}
  this.tents.push(tent)
  return {ok:true,message:'Çadır kuruldu!'}
 }
}
