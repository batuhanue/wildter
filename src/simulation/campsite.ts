import {height} from '../world.ts'
import type {InventoryItemId} from './inventory.ts'
import type {Placed} from './things.ts'

// The camp the player founds where they like and builds up piece by piece. A place is chosen once for all
// of it; every piece then stands there as a plan, takes its material, and is nailed or put up by hand.
// Finished pieces are ordinary things of the valley (things.ts), so sleeping, sitting, the fire and the
// wood rack work by themselves. Mirrored in campsite.gd.
export type PartId='hearth'|'tent'|'rack'|'table'|'lamp'|'smoke'|'deck'|'barrel'|'awning'
export type Need=InventoryItemId|'stone'
/** `how`: laid by hand, put up while the button is held, or nailed on the arc. u to the left, v to the back. */
export type Part={id:PartId,thing:string,name:string,level:number,u:number,v:number,turn:number,w:number,h:number,d:number,need:Partial<Record<Need,number>>,how:'lay'|'raise'|'nail',blows:number,solid:boolean}
const part=(id:PartId,thing:string,name:string,level:number,[u,v,turn]:number[],[w,h,d]:number[],need:Part['need'],how:Part['how'],blows=0,solid=true):Part=>({id,thing,name,level,u,v,turn,w,h,d,need,how,blows,solid})
export const PARTS:Part[]=[
 part('hearth','camp_fire','Ocak',2,[0,0,.3],[1.74,1.71,1.71],{stone:4},'lay'),
 part('tent','camp_tent','Çadır',2,[0,5.1,Math.PI],[4.1,2.46,3.8],{canvas:1,metal:4},'raise'),
 part('rack','wood_rack_0','Odunluk',2,[-4.6,1.4,1.87],[2.1,1.8,1.02],{wood:6,nails:1},'nail',4),
 part('table','camp_table','Masa',3,[4.2,-.9,.2],[1.9,.98,1.72],{wood:8,nails:1},'nail',5),
 part('lamp','lantern_post','Fener direği',3,[2.6,2.7,2.6],[.8,2.33,.38],{wood:2,metal:1,nails:1},'nail',3),
 part('smoke','smoke_rack','Tütsü rafı',3,[-3.3,-2.5,.92],[1.5,1.75,.95],{wood:6,nails:1},'nail',4),
 part('deck','camp_deck','Teras',4,[0,2.55,0],[3.6,.16,1.5],{wood:12,nails:2},'nail',6,false),
 part('barrel','water_barrel','Su fıçısı',4,[3.05,4.7,2.4],[.92,1.4,.74],{wood:4,metal:2,nails:1},'nail',4),
 part('awning','camp_awning','Tente',4,[4.2,-.9,.2],[3.5,2.45,3.1],{canvas:1,metal:4},'raise',0,false)
]
export const PART=Object.fromEntries(PARTS.map(p=>[p.id,p])) as Record<PartId,Part>
/** The board at the way in, and the log by the fire: they come with the place and with the hearth. */
export const SIGN={thing:'camp_sign',u:-1.7,v:-3.9,turn:Math.PI,w:.9,h:1.35,d:.12},LOG={thing:'log_seat',u:0,v:-2,turn:0,w:1.95,h:.61,d:.61}
export const LEVEL_NAMES=['','Barınak','Yeni kamp','Yerleşik kamp','Ana kamp'] as const
export const CAMP={ahead:6.6,raise:2.6,top:4,barrel:40,first:12,smoke:8,cure:240} as const
export type Spot={x:number,z:number,yaw:number}

export class Campsite{
 at:Spot|null=null
 done=new Set<PartId>()
 /** What lies at each plan, and the nails driven so far. */
 put:Partial<Record<PartId,Partial<Record<Need,number>>>>={}
 nails:Partial<Record<PartId,number>>={}
 /** Where it would go, while the player looks for a place. */
 ghost:(Spot&{ok:boolean,why:string})|null=null
 /** A piece being put up, 0 to 1. */
 work:{id:PartId,t:number}|null=null
 /** Litres in the barrel; fish on the rack and the minute they were hung. */
 water=0
 fish=0
 hung=0
 /** The lantern on its post burns. */
 lit=false
 sites=new Map<PartId|'sign'|'log',Placed>()
 /** 0 before there is a camp; 1 while the first pieces are missing. */
 get level(){
  if(!this.at)return 0
  let l=1;while(l<CAMP.top&&PARTS.every(p=>p.level>l+1||this.done.has(p.id)))l++
  return l
 }
 /** The level being built; pieces of later ones are not shown yet. */
 get next(){return Math.min(CAMP.top,this.level+1)}
 get open(){return this.at?PARTS.filter(p=>p.level<=this.next&&!this.done.has(p.id)):[]}
 laid(p:Part,n:Need){return this.put[p.id]?.[n]??0}
 /** Material still to come. */
 lack(p:Part){return (Object.entries(p.need) as [Need,number][]).map(([n,k])=>[n,k-this.laid(p,n)] as const).filter(e=>e[1]>0)}
 lay(p:Part,n:Need,k:number){const q=this.put[p.id]??={};q[n]=(q[n]??0)+k}
 /** How much of a piece stands, 0 to 1. */
 part(p:Part){
  if(this.done.has(p.id))return 1
  let have=0,all=0;for(const [n,k] of Object.entries(p.need) as [Need,number][]){have+=this.laid(p,n);all+=k}
  const m=have/all
  return p.how==='lay'?m*.99:p.how==='raise'?(this.work?.id===p.id?this.work.t:0):m*.3+(this.nails[p.id]??0)/p.blows*.69
 }
 place(o:{u:number,v:number,turn:number,h?:number},s:Spot=this.at!){
  const c=Math.cos(s.yaw),n=Math.sin(s.yaw),x=s.x+o.u*c+o.v*n,z=s.z-o.u*n+o.v*c
  return {x,z,yaw:s.yaw+o.turn}
 }
 /** Corners of a piece's ground and its middle. */
 static foot(o:{u:number,v:number,turn:number,w:number,d:number},s:Spot,grow=0){
  const c=Math.cos(s.yaw),n=Math.sin(s.yaw),a=Math.cos(o.turn),b=Math.sin(o.turn)
  return [[0,0],[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const p=i*(o.w/2+grow),q=j*(o.d/2+grow),u=o.u+p*a+q*b,v=o.v-p*b+q*a;return {x:s.x+u*c+v*n,z:s.z-u*n+v*c}})
 }
 /** The thing a piece becomes. A deck lies on its highest corner, everything else sits in the ground a little. */
 site(o:{thing:string,u:number,v:number,turn:number,w:number,h:number,d:number},s:Spot=this.at!):Placed{
  const p=this.place(o,s),h=Campsite.foot(o,s).map(q=>height(q.x,q.z))
  return {id:o.thing,...p,y:o.thing==='camp_deck'?Math.max(...h)-.1:h[0]-.04,w:o.w,h:o.h,d:o.d,own:true}
 }
 /** Trodden ground: no grass in the pieces nor round the fire. */
 /** One of the things that stand here. */
 owns(p:unknown){return [...this.sites.values()].includes(p as Placed)}
 bare(x:number,z:number){
  const s=this.at;if(!s||Math.hypot(x-s.x,z-s.z)>8)return false
  const c=Math.cos(s.yaw),n=Math.sin(s.yaw),u=(x-s.x)*c-(z-s.z)*n,v=(x-s.x)*n+(z-s.z)*c
  if(Math.hypot(u,v)<1.9)return true
  return [...PARTS,LOG].some(p=>{const a=Math.cos(p.turn),b=Math.sin(p.turn),i=(u-p.u)*a-(v-p.v)*b,j=(u-p.u)*b+(v-p.v)*a;return Math.abs(i)<p.w/2+.1&&Math.abs(j)<p.d/2+.1})
 }
 /** Under the awning. */
 roofed(x:number,z:number){
  if(!this.at||!this.done.has('awning'))return false
  const p=PART.awning,o=this.place(p),c=Math.cos(o.yaw),n=Math.sin(o.yaw),u=(x-o.x)*c-(z-o.z)*n,v=(x-o.x)*n+(z-o.z)*c
  return Math.abs(u)<p.w/2&&Math.abs(v)<p.d/2
 }
 clear(){this.at=null;this.done.clear();this.put={};this.nails={};this.ghost=null;this.work=null;this.water=this.fish=this.hung=0;this.lit=false;this.sites.clear()}
 snapshot(){
  const r=(v:number)=>Math.round(v*1000)/1000
  if(!this.at&&!Object.keys(this.put).length)return null
  return {at:this.at?[r(this.at.x),r(this.at.z),r(this.at.yaw)]:null,done:[...this.done],put:this.put,nails:this.nails,water:r(this.water),fish:this.fish,hung:Math.round(this.hung),lit:this.lit?1:0}
 }
 restore(d:unknown,limit:number){
  this.clear()
  const o=d as {at?:unknown,done?:unknown,put?:unknown,nails?:unknown,water?:unknown,fish?:unknown,hung?:unknown,lit?:unknown}|null
  const num=(v:unknown,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max
  if(!o||typeof o!=='object')return
  if(Array.isArray(o.at)&&o.at.length===3&&o.at.every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<limit))this.at={x:o.at[0],z:o.at[1],yaw:o.at[2]}
  for(const p of PARTS){
   const q=(o.put as Record<string,Record<string,unknown>>|undefined)?.[p.id]
   if(q&&typeof q==='object')for(const [n,k] of Object.entries(p.need) as [Need,number][])if(num(q[n],k))this.lay(p,n,Math.floor(q[n] as number))
   const b=(o.nails as Record<string,unknown>|undefined)?.[p.id];if(num(b,p.blows))this.nails[p.id]=Math.floor(b)
   if(this.at&&Array.isArray(o.done)&&o.done.includes(p.id))this.done.add(p.id)
  }
  if(num(o.water,CAMP.barrel))this.water=o.water
  if(num(o.fish,CAMP.smoke))this.fish=Math.floor(o.fish)
  if(num(o.hung,1e9))this.hung=o.hung
  this.lit=!!o.lit
 }
}
