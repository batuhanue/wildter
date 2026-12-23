import {seedRandom,height,surfaceAt,type Block} from '../world.ts'
import type {Site} from '../valley.ts'

// The placed things a player can use by hand: stones to lift, timber to chop, seats, camp fires,
// tents, lanterns, wood racks. They are the same instances the scenery draws; taking one away or
// putting one down tells the view and the colliders through the hooks. Mirrored in things.gd.
export type ThingKind='stone'|'timber'|'tree'|'seat'|'fire'|'tent'|'lantern'|'rack'|'block'|'trunk'|'bough'|'lamp'|'smoker'|'barrel'|'sign'|'part'|'tyres'|'boat'
export const KINDS:Record<string,ThingKind>={
 mossy_rock:'stone',boulder:'stone',pebble:'stone',
 fallen_log:'timber',log_stack:'timber',tree_stump:'timber',log_pile:'timber',
 spruce:'tree',fir:'tree',scots_pine:'tree',larch:'tree',birch:'tree',birch_bent:'tree',oak:'tree',
 felled_trunk:'trunk',felled_birch:'trunk',bough_fir:'bough',bough_leaf:'bough',
 bench:'seat',camp_chair:'seat',log_seat:'seat',picnic_table:'seat',
 camp_fire:'fire',fire_pit:'fire',camp_tent:'tent',oil_lantern:'lantern',wood_rack:'rack',chop_block:'block',chop_block_bare:'block',
 camp_table:'seat',lantern_post:'lamp',smoke_rack:'smoker',smoke_rack_full:'smoker',water_barrel:'barrel',camp_sign:'sign',camp_deck:'part',camp_awning:'part',tyre_stack:'tyres',rowboat:'boat'
}
// Seat surface over the ground, metres.
export const SEAT:Record<string,number>={bench:.47,camp_chair:.43,log_seat:.55,picnic_table:.46,camp_table:.44}
// Timber: clean strokes each piece takes. A single log loses a length of `cut` metres with each.
export const TIMBER:Record<string,number>={fallen_log:3,log_stack:6,tree_stump:1,log_pile:15}
export const CUT={long:.65,wood:2} as const
export const NAMES:Record<string,string>={fallen_log:'Devrik kütük',log_stack:'Kütük yığını',tree_stump:'Ağaç kütüğü',log_pile:'Tomruk istifi',felled_trunk:'Devrilen gövde',felled_birch:'Devrilen gövde',bough_fir:'Dal',bough_leaf:'Dal',
 spruce:'Ladin',fir:'Köknar',scots_pine:'Sarıçam',larch:'Karaçam',birch:'Huş',birch_bent:'Huş',oak:'Meşe',
 bench:'Bank',camp_chair:'Kamp sandalyesi',log_seat:'Kütük',picnic_table:'Piknik masası',camp_table:'Masa'}
/** Weight of a stone; the model fills about half of its box. */
export const stoneKg=(s:Site)=>2500*.45*s.w*s.h*s.d
export const LIFT={hand:45,roll:1600} as const
const CELL=16,key=(x:number,z:number)=>(Math.floor(x/CELL)+4096)*8192+Math.floor(z/CELL)+4096
export type Gone=[id:string,x:number,z:number]
/** `own`: a piece of the player's camp, saved by the camp itself (campsite.ts). */
export type Placed=Site&{lit?:boolean,own?:boolean}

export class Things{
 private grid=new Map<number,Site[]>()
 /** Things of the valley that were taken away, and things put down since. */
 gone:Gone[]=[]
 placed:Placed[]=[]
 /** The undergrowth is planted by the view, which lends its loose stones here. */
 loose?:(x:number,z:number,r:number)=>Site[]
 view?:(out:Site|null,into:Site|null)=>void
 /** Plants the undergrowth again, for a valley set back to how it was. */
 replant?:()=>void
 private taken:Site[]=[]
 private solid:(out:Block|undefined,into:Block|undefined)=>void
 constructor(sites:Site[],solid:(out:Block|undefined,into:Block|undefined)=>void){
  this.solid=solid
  for(const s of sites)if(KINDS[s.id])this.index(s)
 }
 private index(s:Site){const k=key(s.x,s.z),l=this.grid.get(k);if(l)l.push(s);else this.grid.set(k,[s])}
 near(x:number,z:number,r:number){
  const out:Site[]=[]
  for(let a=Math.floor((x-r)/CELL);a<=Math.floor((x+r)/CELL);a++)for(let b=Math.floor((z-r)/CELL);b<=Math.floor((z+r)/CELL);b++)
   for(const s of this.grid.get((a+4096)*8192+b+4096)??[])if((s.x-x)**2+(s.z-z)**2<r*r)out.push(s)
  for(const s of this.loose?.(x,z,r)??[])if(KINDS[s.id]&&s.h>=.16&&!out.includes(s))out.push(s)
  return out
 }
 all(kind:ThingKind){return [...this.grid.values()].flat().filter(s=>KINDS[s.id]===kind)}
 /** In use and drawn by itself (the boat under way): lost to nobody when the game is saved. */
 out:Placed|null=null
 /** Out of the world: into a hand, or chopped up. */
 take(s:Site){
  const i=this.placed.indexOf(s)
  if(i>=0)this.placed.splice(i,1);else{this.gone.push([s.id,s.x,s.z]);if(this.grid.get(key(s.x,s.z))?.includes(s))this.taken.push(s)}
  this.lift(s)
 }
 private lift(s:Site){
  const l=this.grid.get(key(s.x,s.z)),i=l?.indexOf(s)??-1
  if(i>=0)l!.splice(i,1)
  this.solid(s.solid,undefined);this.view?.(s,null)
 }
 put(s:Placed,solid=false){
  if(solid||['stone','timber','trunk'].includes(KINDS[s.id])){
   const c=Math.abs(Math.cos(s.yaw)),n=Math.abs(Math.sin(s.yaw)),w=s.w*.88,d=s.d*.88
   s.solid={kind:'rock',x:s.x,z:s.z,y:s.y+s.h*.455,h:s.h*.91,w:w*c+d*n,d:w*n+d*c,turn:{w,d,yaw:s.yaw,tilt:s.tilt}}
  }else s.solid=undefined
  this.placed.push(s);this.index(s);this.solid(undefined,s.solid);this.view?.(null,s)
 }
 /** Same thing, another look (a rack with less wood on it). */
 swap(s:Site,id:string){if(s.id===id)return;this.view?.(s,null);s.id=id;this.view?.(null,s)}
 /** The valley as it first was. */
 reset(){
  this.out=null
  if(!this.placed.length&&!this.gone.length)return
  for(const s of this.placed.splice(0))this.lift(s)
  for(const s of this.taken.splice(0)){this.index(s);this.solid(undefined,s.solid);this.view?.(null,s)}
  this.gone=[];this.replant?.()
 }
 snapshot(){
  const r=(v:number)=>Math.round(v*1000)/1000
  return {gone:this.gone.map(([id,x,z])=>[id,r(x),r(z)]),placed:[...this.placed.filter(s=>!s.own),...this.out?[this.out]:[]].map(s=>[s.id,r(s.x),r(s.y),r(s.z),r(s.yaw),r(s.w),r(s.h),r(s.d),s.tint??0xffffff,s.lit?1:0,r(s.tilt??0)])}
 }
 restore(d:unknown,limit:number){
  const q=d as {gone?:unknown,placed?:unknown}|null,num=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=16777215
  for(const e of Array.isArray(q?.gone)?q.gone.slice(0,5000):[]){
   if(!Array.isArray(e)||!KINDS[e[0]]||!num(e[1])||!num(e[2]))continue
   const s=this.grid.get(key(e[1],e[2]))?.find(s=>s.id===e[0]&&Math.abs(s.x-e[1])<.02&&Math.abs(s.z-e[2])<.02)
   // A stone of the undergrowth may not be planted yet: the view leaves it out when it is.
   if(s)this.take(s);else this.gone.push([e[0],e[1],e[2]])
  }
  for(const e of Array.isArray(q?.placed)?q.placed.slice(0,3000):[]){
   if(!Array.isArray(e)||!KINDS[e[0]]||!e.slice(1,9).every(num)||e[10]!==undefined&&!(num(e[10])&&Math.abs(e[10])<1)||Math.max(Math.abs(e[1]),Math.abs(e[3]))>limit)continue
   const [id,x,y,z,yaw,w,h,dd,tint]=e as [string,number,number,number,number,number,number,number,number]
   if(Math.max(w,h,dd)>12||Math.min(w,h,dd)<.02||Math.abs(y-height(x,z))>4)continue
   this.put({id,x,y,z,yaw,w,h,d:dd,...(tint!==0xffffff?{tint}:{}),lit:!!e[9],...(e[10]?{tilt:e[10] as number}:{})})
  }
 }
 /** Whether a planted stone was carried off. */
 missing(id:string,x:number,z:number){return this.gone.some(g=>g[0]===id&&Math.abs(g[1]-x)<.02&&Math.abs(g[2]-z)<.02)}
}

/** Lays a thing `long` metres long along the ground: how high it lies and how it leans. */
export function lay(x:number,z:number,yaw:number,long:number){
 const c=Math.cos(yaw)*long*.42,n=-Math.sin(yaw)*long*.42,a=height(x-c,z-n),b=height(x+c,z+n),m=height(x,z)
 // It rests on the ends, or on the hump between them.
 return {y:Math.max((a+b)/2,m-.12),tilt:Math.max(-.6,Math.min(.6,Math.atan2(b-a,long*.84)))}
}
const thick=(t:Site)=>Math.max(.42,Math.min(.62,t.h*.045)),LOG=2.1
/** What a felled tree leaves: its stump, and the trunk along the line it fell with its lower boughs still on. */
export function felled(t:Site,dx:number,dz:number):Placed[]{
 const r=thick(t),n=t.h>11?3:2,yaw=Math.atan2(-dz,dx),out:Placed[]=[],rng=seedRandom(Math.abs(Math.round(t.x*71+t.z*37))+1),leaf=/birch|oak/.test(t.id)
 out.push({id:'tree_stump',x:t.x,y:height(t.x,t.z)-.08,z:t.z,yaw:rng()*6.28,w:r*1.7,h:.5,d:r*1.7})
 const long=n*LOG,s=.75+long/2,x=t.x+dx*s,z=t.z+dz*s,at=lay(x,z,yaw,long)
 if([-.5,0,.5].some(k=>surfaceAt(x+dx*long*k,z+dz*long*k)==='water'))return [...out,...logs({id:'felled_trunk',x,z,yaw,w:long,h:r,d:r} as Site)]
 out.push({id:leaf&&t.id!=='oak'?'felled_birch':'felled_trunk',x,y:at.y-.06,z,yaw,w:long,h:r,d:r,tilt:at.tilt})
 // Boughs left and right by turns, pointing on towards the crown.
 for(let i=0;i<n*2;i++){
  const side=i%2?1:-1,u=-long*.36+long*.8*(i+rng()*.3)/(n*2),a=yaw+side*(1.05+rng()*.2),l=1.25+rng()*.35-i*.05,q=.12+l*.44
  const bx=x+dx*u+Math.cos(a)*q,bz=z+dz*u-Math.sin(a)*q
  out.push({id:leaf?'bough_leaf':'bough_fir',x:bx,y:at.y+u*Math.tan(at.tilt)+r*.42,z:bz,yaw:a,w:l,h:l*.52,d:l*.72})
 }
 return out
}
/** The cleared trunk cut to lengths a man can work on. */
export function logs(t:Site):Placed[]{
 const n=Math.max(1,Math.round(t.w/LOG)),out:Placed[]=[],c=Math.cos(t.yaw),s=Math.sin(t.yaw)
 for(let i=0;i<n;i++){
  const u=(i-(n-1)/2)*LOG,x=t.x+c*u,z=t.z-s*u,d=t.d*(1-i*.1),yaw=t.yaw+(i%2?.05:-.04),at=lay(x,z,yaw,1.95)
  if(surfaceAt(x,z)!=='water')out.push({id:'fallen_log',x,y:at.y-.05,z,yaw,w:1.95,h:d,d,tilt:at.tilt})
 }
 return out
}
/** What is left of a log after a length is cut off the end nearer to `from`; null when that was the last. */
export function shorter(s:Placed,from:{x:number,z:number}):Placed|null{
 if(s.w<CUT.long*1.5)return null
 const c=Math.cos(s.yaw),n=-Math.sin(s.yaw),end=(from.x-s.x)*c+(from.z-s.z)*n>0?-1:1,x=s.x+c*end*CUT.long/2,z=s.z+n*end*CUT.long/2,w=s.w-CUT.long
 return {...s,solid:undefined,x,z,y:s.y+end*CUT.long/2*Math.tan(s.tilt??0),w}
}
/** The boughs still on a trunk, and the trunk a bough is on. */
export const boughs=(t:Things,s:Site)=>t.near(s.x,s.z,s.w/2+1.6).filter(b=>KINDS[b.id]==='bough')
export const trunkOf=(t:Things,b:Site)=>t.near(b.x,b.z,5).filter(s=>KINDS[s.id]==='trunk').sort((p,q)=>(p.x-b.x)**2+(p.z-b.z)**2-(q.x-b.x)**2-(q.z-b.z)**2)[0]
