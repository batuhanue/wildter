import {roads,distances,valleyHeight,valleySurface,waterLevel,forestAt,lots,inLot,natural,type Lot,type Road,type Site} from './valley.ts'
import {towns,campgrounds,BUILDINGS,PARTS,type Service} from './townPlans.ts'
import type {Block} from './world.ts'

// Man-made life for the Çamlıgöl valley. Everything has a reason to be where it is: tyres and
// drums in the repair yard, pallets at the warehouse, firewood on the wall of a home, a post box
// at its gate, boats at the shore. Pure and deterministic: the same seed gives the same valley
// in the browser, the tile worker and the tests.

// Model sizes in metres [w, h, d]: the procedural models are built to exactly these boxes.
export const PROP_SIZE={
 fence:[3,1.15,.14],
 guardrail:[4,.82,.3],
 hay_bale:[1.4,1.4,1.25],
 hay_stack:[2.5,1.75,1.25],
 log_pile:[4.6,1.35,2.3],
 pallet:[1.25,.16,1.05],
 road_sign:[.95,2.55,.12],
 lookout_tower:[4.6,15.5,4.6],
 radio_mast:[4.2,42,4.2],
 water_tower:[6.4,17,6.4],
 dock:[3.2,.55,15],
 tyre_stack:[.82,.92,.8],
 container:[6.06,2.6,2.44],
 bench:[1.7,.9,.6],
 notice_board:[2.1,2.2,.5],
 mailbox:[.26,1.37,.46],
 dumpster:[1.8,1.2,1.12],
 picnic_table:[1.8,.78,1.6],
 fire_pit:[1.55,.42,1.55],
 trailer:[2.1,1.1,3.55],
 cone:[.4,.7,.4],
 flagpole:[.6,7.5,.6]
} as const satisfies Record<string,readonly [number,number,number]>
// Downloaded props (public/valley/<id>.glb) at their real size.
export const MODEL_SIZE={
 utility_pole:[3.2,9.2,.55],
 oil_drum:[.62,.88,.62],
 wood_crate:[.85,.85,.8],
 wood_rack:[2.1,1.8,1.02],
 water_tank:[1.05,1.25,1.1],
 concrete_barrier:[2.4,1,.76],
 rowboat:[4.2,.97,1.87],
 camp_tent:[3.5,2.1,3.24],
 camp_chair:[.68,.94,.62],
 oil_lantern:[.2,.38,.18]
} as const satisfies Record<string,readonly [number,number,number]>
export type PropId=keyof typeof PROP_SIZE|keyof typeof MODEL_SIZE

export type Pole={x:number,y:number,z:number,yaw:number}
export type TownSign={x:number,y:number,z:number,yaw:number,text:string}
export type Beacon={x:number,y:number,z:number}
// Freight: logging yards where timber is loaded and sawmill depots where it is delivered.
// x/z is the centre of the stop zone on the road; the truck must halt inside `radius`.
export type Stop={id:string,name:string,x:number,y:number,z:number,radius:number}
export type PropApi={
 rng:()=>number
 add:(id:string,x:number,z:number,w:number,h:number,d:number,yaw:number,kind?:Block['kind'],sink?:number,tint?:number)=>void
 site:(s:Site)=>void
 solid:(b:Block)=>void
 wall:(l:{x:number,z:number,yaw:number},x0:number,x1:number,z0:number,z1:number,y:number,h:number)=>Block
 clear:(x:number,z:number,r:number)=>boolean
}

const TAU=Math.PI*2
const wet=(x:number,z:number)=>waterLevel(x,z)>-1e8
function at(r:Road,s:number){
 let lo=0,hi=r.s.length-1
 while(hi-lo>1){const m=(lo+hi)>>1;if(r.s[m]<=s)lo=m;else hi=m}
 const t=Math.min(1,Math.max(0,(s-r.s[lo])/((r.s[hi]-r.s[lo])||1)))
 const x=r.x[lo]+(r.x[hi]-r.x[lo])*t,z=r.z[lo]+(r.z[hi]-r.z[lo])*t,h=r.h[lo]+(r.h[hi]-r.h[lo])*t
 const tx=r.x[hi]-r.x[lo],tz=r.z[hi]-r.z[lo],l=Math.hypot(tx,tz)||1
 // Right-hand normal, same sign convention as Near.u in valley.ts.
 return {x,z,h,tx:tx/l,tz:tz/l,nx:tz/l,nz:-tx/l}
}
const road=(id:string)=>roads.find(r=>r.id===id)!
// Yaw that turns a model's +X axis onto the direction (dx, dz).
const alongX=(dx:number,dz:number)=>Math.atan2(-dz,dx)
// Yaw that turns a model's +Z axis onto the direction (dx, dz).
const alongZ=(dx:number,dz:number)=>Math.atan2(dx,dz)
function slopeAt(x:number,z:number,e=2){
 return Math.hypot(valleyHeight(x+e,z)-valleyHeight(x-e,z),valleyHeight(x,z+e)-valleyHeight(x,z-e))/(2*e)
}

const nearTown=(x:number,z:number,r:number)=>towns.some(t=>t.span>0&&Math.hypot(x-t.x,z-t.z)<r)

export function placeProps(api:PropApi){
 const {rng,add}=api
 const size=(id:PropId)=>({...PROP_SIZE,...MODEL_SIZE})[id]
 const services:Service[]=[]
 const put=(id:PropId,x:number,z:number,yaw:number,kind?:Block['kind'],sink=.05,tint?:number,k=1)=>{
  const [w,h,d]=size(id)
  add(id,x,z,w*k,h*k,d*k,yaw,kind,sink,tint)
 }
 const lines:Pole[][]=[],signs:TownSign[]=[],beacons:Beacon[]=[]

 // --- Power lines: one wooden pole every ~38 m on the right of the main roads. -------------
 for(const id of ['ana-yol','dogu-yolu','ciftlik','gol-kiyisi','nehir-yolu','ova-yolu','tas-ocagi','kuzey-patika','bati-yolu','kuzey-yolu','turna-yolu','nehir-gecidi']){
  const r=road(id),off=r.width/2+4.6
  let line:Pole[]=[]
  const end=()=>{if(line.length>1)lines.push(line);line=[]}
  for(let s=12;s<r.length-12;s+=38){
   const p=at(r,s),x=p.x+p.nx*off,z=p.z+p.nz*off
   const d=distances(x,z)
   if(d.edge<2.6||wet(x,z)||slopeAt(x,z)>.55||!api.clear(x,z,1.2)){end();continue}
   const y=valleyHeight(x,z)-.15,yaw=alongZ(p.tx,p.tz)
   const prev=line[line.length-1]
   if(prev&&Math.hypot(prev.x-x,prev.z-z)>60)end()
   line.push({x,y,z,yaw})
   put('utility_pole',x,z,yaw,undefined,.15,undefined)
   api.solid({kind:'sign',x,y:y+4.5,z,w:.34,h:9,d:.34})
  }
  end()
 }

 // --- Farm paddocks behind every barn, with bales inside. -----------------------------------
 const fenceRun=(ax:number,az:number,bx:number,bz:number,gapAt=-1)=>{
  const l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/3)),dx=(bx-ax)/l,dz=(bz-az)/l
  const yaw=alongX(dx,dz)
  for(let i=0;i<n;i++){
   if(i===gapAt||i===gapAt+1)continue
   const t=(i+.5)*l/n,x=ax+dx*t,z=az+dz*t
   if(distances(x,z).edge<1.4||wet(x,z)||!api.clear(x,z,.4))continue
   if(rng()<.04)continue // a missing panel here and there
   const tilt=(rng()-.5)*.06
   put('fence',x,z,yaw+tilt,undefined,.04,rng()<.5?0xffffff:0xe6dccb)
  }
 }
 for(const l of lots){
  if(l.id!=='barn')continue
  const {x:bx,z:bz,w,d}=l
  const n=distances(bx,bz).road
  if(!n)continue
  const side=n.u>=0?1:-1,ax=n.tz*side,az=-n.tx*side,tx=n.tx,tz=n.tz
  const depth=Math.max(w,d)/2+11,cx=bx+ax*depth,cz=bz+az*depth,hw=12,hd=8
  const corner=(u:number,v:number):[number,number]=>[cx+tx*u+ax*v,cz+tz*u+az*v]
  const [p0,p1,p2,p3]=[corner(-hw,-hd),corner(hw,-hd),corner(hw,hd),corner(-hw,hd)]
  if(wet(cx,cz)||slopeAt(cx,cz,6)>.2)continue
  fenceRun(...p0,...p1,3);fenceRun(...p1,...p2);fenceRun(...p2,...p3);fenceRun(...p3,...p0)
  for(let i=0;i<5;i++){
   const [x,z]=corner((rng()-.5)*hw*1.5,(rng()-.5)*hd*1.4)
   if(api.clear(x,z,1.2))put('hay_bale',x,z,rng()*TAU,'rock',.08,0xffffff,.9+rng()*.2)
  }
  const [sx,sz]=corner(-hw-3,-hd+2)
  if(api.clear(sx,sz,2)&&distances(sx,sz).edge>2)put('hay_stack',sx,sz,alongX(tx,tz),'rock',.05)
 }

 // --- Roadside rail fences through the farmland near the farm towns. ------------------------
 for(const [id,cx,cz] of [['ciftlik',-460,15],['nehir-yolu',440,-615],['ova-yolu',440,90]] as const){
  const r=road(id)
  for(const side of [-1,1]){
   const off=r.width/2+2.6
   for(let s=6;s<r.length-6;s+=3){
    const p=at(r,s),x=p.x+p.nx*off*side,z=p.z+p.nz*off*side
    const dt=Math.hypot(x-cx,z-cz)
    if(dt<60||dt>260||forestAt(x,z)>.35)continue
    if(distances(x,z).edge<1.2||wet(x,z)||!api.clear(x,z,1.6)||rng()<.05)continue
    put('fence',x,z,alongX(p.tx,p.tz)+(rng()-.5)*.05,undefined,.04)
   }
  }
 }

 // --- Hay fields: open, flat grass near the farm towns, bales left in loose rows. -----------
 for(const [cx,cz,fields] of [[-460,15,4],[440,-615,3],[440,90,4],[-39,-59,1],[-12,87,1]] as const){
  let made=0
  for(let tries=0;tries<220&&made<fields;tries++){
   const a=rng()*TAU,r=60+rng()*150,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r
   if(valleySurface(x,z)!=='grass'||forestAt(x,z)>.25||distances(x,z).edge<16||wet(x,z)||slopeAt(x,z,10)>.12)continue
   const dir=rng()*Math.PI,ux=Math.cos(dir),uz=Math.sin(dir)
   let n=0
   for(let row=-2;row<=2;row++)for(let k=-3;k<=3;k++){
    if(rng()<.35)continue
    const x2=x+ux*k*9+(-uz)*row*11+(rng()-.5)*3,z2=z+uz*k*9+ux*row*11+(rng()-.5)*3
    if(distances(x2,z2).edge<4||wet(x2,z2)||!api.clear(x2,z2,1.2))continue
    put('hay_bale',x2,z2,alongZ(ux,uz)+(rng()-.5)*.6,'rock',.08,rng()<.3?0xe6e0c4:0xffffff,.9+rng()*.2)
    n++
   }
   if(n>4)made++
  }
 }

 // --- Yards: what each building needs for its work, in the building's own frame. ------------
 // u runs along the front, v toward the road; h = half width, f = half depth.
 const set=(l:Lot,id:PropId,u:number,v:number,turn=0,solid=true,tint?:number)=>{
  const [x,z]=inLot(l,u,v),[w,,d]=size(id)
  if(distances(x,z).edge<.9||wet(x,z)||!api.clear(x,z,Math.min(w,d)*.4))return false
  put(id,x,z,l.yaw+turn,solid?'rock':undefined,.03,tint)
  return true
 }
 const serve=(l:Lot,kind:Service['kind'],u:number,v:number)=>{const [x,z]=inLot(l,u,v);services.push({kind,x,z})}
 const Q=Math.PI/2
 lots.forEach((l,n)=>{
  const h=l.w/2,f=l.d/2,s=n%2?1:-1,j=()=>(rng()-.5)*.3
  if(l.id==='market'){
   // The door is behind the porch steps. Deliveries on one side, waste behind.
   serve(l,'market',0,f+.6)
   for(const [u,v] of [[h+.8,f-3],[h+.85,f-4],[h+1.7,f-3.2]])set(l,'wood_crate',u,v,j())
   set(l,'pallet',h+1.6,f-5.6,j(),false)
   set(l,'dumpster',-h+1.6,-f-1.2,Math.PI)
   if(set(l,'notice_board',-h-1.6,f-.6))serve(l,'board',-h-1.6,f)
   set(l,'bench',-h-4.2,f-.8);set(l,'bench',-h-6.4,f-.8)
   set(l,'flagpole',-h-5.3,f-3.2)
   if(set(l,'water_tank',-h-1.3,-f+2.4,-Q))serve(l,'water',-h-2,-f+2.4)
  }
  if(l.id==='fuel_station'){
   for(const [u,v] of [[h-.6,1.3],[h-1.3,1.1]])set(l,'oil_drum',u,v,j())
   set(l,'tyre_stack',h-2.6,1.2)
   set(l,'dumpster',h-2.6,-f-1,Math.PI)
   if(set(l,'water_tank',h+1,-f+3,Q))serve(l,'water',h+1.7,-f+3)
  }
  if(l.id==='repair_shop'){
   // Back yard: scrap tyres, parts, drums, a trailer waiting its turn.
   for(const [u,v] of [[h+1.2,1],[h+1.3,-.1],[h+2.2,.5],[h+1.2,-3.4]])set(l,'tyre_stack',u,v,rng()*TAU)
   for(const [u,v] of [[h+1,-1.6],[h+1.7,-2],[h+1.1,-2.4]])set(l,'oil_drum',u,v,rng()*TAU)
   set(l,'wood_crate',h+2.4,-3.9,j());set(l,'pallet',h+2.6,-1.2,j(),false)
   set(l,'trailer',-h-2,1.6,j())
   if(set(l,'water_tank',-h-1.2,-f+3,-Q))serve(l,'water',-h-1.9,-f+3)
  }
  if(l.id==='workshop'){
   for(const [u,v] of [[s*(h+.8),1.8],[s*(h+.8),1]])set(l,'oil_drum',u,v,rng()*TAU)
   set(l,'pallet',s*(h+1.4),-1,j(),false);set(l,'wood_crate',s*(h+1.1),-2.6,j());set(l,'tyre_stack',-s*(h+.9),2.4)
   if(set(l,'water_tank',-s*(h+1),-2,-s*Q))serve(l,'water',-s*(h+1.7),-2)
  }
  if(l.id==='barn'){
   set(l,'hay_stack',s*(h+1.7),2,Q);set(l,'trailer',-s*(h+2),3,j())
   if(set(l,'water_tank',s*(h+1.1),-3,s*Q))serve(l,'water',s*(h+1.8),-3)
  }
  if(/cabin|stone_house/.test(l.id)){
   // Firewood on the sheltered wall, a post box at the gate.
   if(set(l,'wood_rack',s*(h+.7),-1,s*Q))serve(l,'wood',s*(h+1.4),-1)
   set(l,'mailbox',-s*(h-1),f+2.3,0,false,n%3?0xffffff:0xd05a4a)
   if(n%3===0)set(l,'picnic_table',-s*(h+2.2),.5,j())
  }
  if(/townhouse|story/.test(l.id)){set(l,'bench',s*2.6,f+.6);set(l,'mailbox',-s*(h-.8),f+2,0,false)}
 })
 // Orchards: low apple trees in two rows behind the farmhouses and some cabins.
 lots.forEach((l,n)=>{
  if(!/stone_house|barn|cabin/.test(l.id)||n%2)return
  for(const [u,v] of [[-3,-4.5],[3,-4.6],[-3.2,-10],[2.8,-9.8]]){
   const [x,z]=inLot(l,u,v-l.d/2)
   if(distances(x,z).edge<2.5||wet(x,z)||slopeAt(x,z)>.45||!api.clear(x,z,2))continue
   const h=4.2+rng()*.6
   api.add('oak_tree',x,z,4.2,h,4.2,rng()*TAU,'tree',.1,0xcfe0b4)
   services.push({kind:'fruit',x,z})
  }
 })
 // Container yard behind the southern warehouses, with barriers along the road side.
 const depot=lots.filter(l=>l.town==='Güney Geçit'&&l.id==='workshop')
 if(depot.length){
  const l=depot[depot.length-1],paints=[0xb5492f,0x3d6f94,0xc08a34,0x587a55,0x9a9c9a]
  paints.forEach((tint,i)=>{
   const [x,z]=inLot(l,-10+(i%3)*7,-l.d/2-6-Math.floor(i/3)*3.4)
   if(distances(x,z).edge<3||!api.clear(x,z,1.4)||slopeAt(x,z,4)>.35)return
   const y=valleyHeight(x,z)-.12,[w,h,d]=PROP_SIZE.container,o={x,z,yaw:l.yaw}
   api.site({id:'container',x,y,z,w,h,d,yaw:l.yaw,tint,solid:api.wall(o,-w/2,w/2,-d/2,d/2,y,h)})
  })
  for(let i=0;i<5;i++)set(l,'concrete_barrier',l.w/2+3+i*2.7,l.d/2+.6)
  for(let i=0;i<4;i++)set(l,'cone',l.w/2+4+i*2.7,l.d/2+1.8,0,false)
 }

 // --- Camp grounds: two tents and chairs round a fire place, table, tap, wood, a parking bay. --
 for(const [,cx,cz,yaw] of campgrounds){
  const l={x:cx,z:cz,yaw} as Lot
  const dry=(u:number,v:number)=>{const [x,z]=inLot(l,u,v);return !wet(x,z)&&slopeAt(x,z)<.4}
  const camp=(id:PropId,u:number,v:number,turn=0,solid=true)=>dry(u,v)&&set(l,id,u,v,turn,solid)
  camp('fire_pit',0,0,0,false)
  camp('camp_tent',-4.6,-2.6,.75);camp('camp_tent',4.6,-2.6,-.75);camp('camp_tent',0,-6,0)
  camp('camp_chair',-1.7,.5,Q-.2,false);camp('camp_chair',1.7,.4,-Q+.2,false);camp('camp_chair',-.6,1.8,Math.PI-.2,false)
  camp('picnic_table',6,3.4,.2);camp('oil_lantern',-2.4,1.3,0,false)
  if(camp('water_tank',-6.8,3.2,.3))serve(l,'water',-6.6,4)
  if(camp('wood_rack',-7.6,-.4,Q))serve(l,'wood',-6.9,-.4)
 }

 const yards:Stop[]=[],depots:Stop[]=[]
 for(const [id,frac,name] of [['orman-kestirme',.35,'Kestirme Kesimi'],['kizak-yolu',.55,'Kızak Kesimi'],['bati-sirt',.3,'Batı Sırt Kesimi']] as const){
  const r=road(id),p=at(r,r.length*frac)
  yards.push({id:'yard-'+id,name,x:p.x,y:p.h,z:p.z,radius:16})
  for(const side of [-1,1]){
   const off=r.width/2+3.2,x=p.x+p.nx*off*side,z=p.z+p.nz*off*side
   if(wet(x,z)||!api.clear(x,z,.6))continue
   signs.push({x,y:valleyHeight(x,z)-.1,z,yaw:alongZ(p.tx*side,p.tz*side),text:name})
   api.solid({kind:'sign',x,y:valleyHeight(x,z)+1,z,w:.3,h:2,d:.3})
   break
  }
  for(let i=0;i<6;i++){
   const off=r.width/2+5+rng()*10,along=(rng()-.5)*28,side=i%2?1:-1
   const x=p.x+p.nx*off*side+p.tx*along,z=p.z+p.nz*off*side+p.tz*along
   if(distances(x,z).edge<3||wet(x,z)||!api.clear(x,z,2.6))continue
   put('log_pile',x,z,alongX(p.tx,p.tz)+(rng()-.5)*.5,'rock',.05,undefined,.85+rng()*.35)
  }
  for(let i=0;i<10;i++){
   const a=rng()*TAU,rr=6+rng()*18,x=p.x+Math.cos(a)*rr,z=p.z+Math.sin(a)*rr
   if(distances(x,z).edge<2.5||!api.clear(x,z,.8))continue
   add('tree_stump',x,z,.9,.6,.9,rng()*TAU,'rock',.12)
  }
 }

 // --- Guardrails where the asphalt runs on an embankment, curve warnings before bends. ------
 for(const id of ['ana-yol','dogu-yolu']){
  const r=road(id)
  for(const side of [-1,1]){
   const off=r.width/2+.75
   for(let s=4;s<r.length-4;s+=4){
    const p=at(r,s),x=p.x+p.nx*off*side,z=p.z+p.nz*off*side
    if(nearTown(x,z,90))continue
    const drop=p.h-natural(p.x+p.nx*(off+3.5)*side,p.z+p.nz*(off+3.5)*side)
    if(drop<1.5||distances(x,z).road?.road!==r)continue
    put('guardrail',x,z,alongX(p.tx,p.tz),undefined,.02)
   }
  }
 }

 // Curve warnings before every real bend, on all but village streets.
 for(const r of roads){
  if(r.kind==='cobble')continue
  let last=-1e9
  for(let s=40;s<r.length-40;s+=6){
   const a=at(r,s-28),b=at(r,s+28)
   const turn=Math.acos(Math.max(-1,Math.min(1,a.tx*b.tx+a.tz*b.tz)))
   if(turn<.3||s-last<160)continue
   for(const dir of [-1,1]){
    const q=at(r,s-dir*55),side=dir,off=r.width/2+1.6
    const x=q.x+q.nx*off*side,z=q.z+q.nz*off*side
    if(distances(x,z).edge<1||!api.clear(x,z,.6))continue
    // Face oncoming traffic.
    put('road_sign',x,z,alongZ(-q.tx*dir,-q.tz*dir),undefined,.15)
   }
   last=s
  }
 }

 // --- Town name boards at both ends of each town. ------------------------------------------
 for(const t of towns){
  if(!t.span)continue
  const r=road(t.road)
  let i0=0,best=1e9
  for(let i=0;i<r.x.length;i++){const dd=Math.hypot(r.x[i]-t.x,r.z[i]-t.z);if(dd<best){best=dd;i0=i}}
  for(const dir of [-1,1]){
   const s=r.s[i0]+dir*t.span
   if(s<5||s>r.length-5)continue
   const p=at(r,s),side=-dir,off=r.width/2+2
   const x=p.x+p.nx*off*side,z=p.z+p.nz*off*side
   if(wet(x,z))continue
   signs.push({x,y:valleyHeight(x,z)-.1,z,yaw:alongZ(p.tx*dir,p.tz*dir),text:t.name})
   api.solid({kind:'sign',x,y:valleyHeight(x,z)+1,z,w:.3,h:2,d:.3})
  }
 }

 // --- Sawmill depots beside the road on the edge of five towns: timber delivery points. --
 for(const [name,key] of [['Çamlıgöl','camligol'],['Kayalı','kayali'],['Ova','ova'],['Çiftlikköy','ciftlikkoy'],['Nehirköy','nehirkoy']] as const){
  const t=towns.find(t=>t.name===name)!,r=road(t.road)
  let i0=0,best=1e9
  for(let i=0;i<r.x.length;i++){const dd=Math.hypot(r.x[i]-t.x,r.z[i]-t.z);if(dd<best){best=dd;i0=i}}
  let done=false
  for(const along of [.62,.78,-.62,-.78,.5,-.5,.9,-.9,.4,-.4]){
   const s=r.s[i0]+along*t.span
   if(s<20||s>r.length-20)continue
   const p=at(r,s)
   for(const side of [1,-1]){
    // The shed stands square to the world so its collider matches; the yard faces the road.
    const [w,h,d]=BUILDINGS.lumber_mill,off=r.width/2+4.5+d/2,x=p.x+p.nx*off*side,z=p.z+p.nz*off*side
    if(distances(x,z).edge<d/2+2||wet(x,z)||slopeAt(x,z,10)>.14||!api.clear(x,z,13))continue
    const mill={id:'lumber_mill',town:t.name,x,z,w,h,d,yaw:Math.atan2(-p.nx*side,-p.nz*side)} as Lot,y=valleyHeight(x,z)-.2
    const walls=PARTS.lumber_mill!.map(([x0,x1,z0,z1,hh])=>api.wall(mill,x0,x1,z0,z1,y,hh))
    api.site({id:'lumber_mill',x,y,z,w,h,d,yaw:mill.yaw,solid:walls[0]})
    // Logs come in on one side, pallets go out on the other.
    set(mill,'log_pile',w/2+3.4,2);set(mill,'log_pile',w/2+3.4,-1.4);set(mill,'log_pile',-w/2-3.2,-3)
    for(let i=0;i<3;i++)set(mill,'pallet',-w/2-1.4,3+i*1.5,rng()*.3,false)
    if(set(mill,'wood_rack',-w/2-.9,.6,-Q))serve(mill,'wood',-w/2-1.6,.6)
    depots.push({id:'depot-'+key,name:name+' Kereste',x:p.x,y:p.h,z:p.z,radius:15})
    done=true
    break
   }
   if(done)break
  }
 }

 // --- Landmarks. ---------------------------------------------------------------------------
 const highest=(cx:number,cz:number,r:number,road?:string)=>{
  let best={x:cx,z:cz,h:-1e9}
  for(let i=0;i<500;i++){
   const a=rng()*TAU,rr=Math.sqrt(rng())*r,x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr
   const d=distances(x,z)
   if(d.edge<8||(road&&(d.road?.road.id!==road||d.edge>45))||wet(x,z)||slopeAt(x,z,4)>.35||!api.clear(x,z,4))continue
   const h=valleyHeight(x,z)
   if(h>best.h)best={x,z,h}
  }
  return best.h>-1e8?best:null
 }
 // Fire lookout over the northern highland, reachable from the north trail.
 const look=highest(-40,470,120,'kuzey-patika')
 if(look){
  put('lookout_tower',look.x,look.z,rng()*TAU,'station',.2)
 }
 // Radio mast on the mountain pass: visible from most of the valley; red light at night.
 const mast=highest(330,790,140,'dag-gecidi')
 if(mast){
  put('radio_mast',mast.x,mast.z,0,'station',.2)
  beacons.push({x:mast.x,y:valleyHeight(mast.x,mast.z)+PROP_SIZE.radio_mast[1]-.2,z:mast.z})
 }
 // Water towers: behind the start town's market and above Kayalı.
 for(const [tx,tz,near] of [[-40,-62,2],[610,-305,30]])for(let i=0;i<300;i++){
  const a=rng()*TAU,rr=near+rng()*(near>9?50:14),x=tx+Math.cos(a)*rr,z=tz+Math.sin(a)*rr
  if(distances(x,z).edge<6||!api.clear(x,z,4.5)||slopeAt(x,z,4)>.18)continue
  put('water_tower',x,z,rng()*TAU,'station',.15)
  break
 }
 // Docks: from the village-side shore of Çamlıgöl and the mountain lake into the water.
 for(const [lx,lz,rx,rz,level,ang] of [[55,46,33,38,-1.35,Math.PI],[-70,655,72,48,0,-Math.PI/2],[985,160,78,104,13,0]] as const){
  const sx=lx+Math.cos(ang)*rx*.98,sz=lz+Math.sin(ang)*rz*.98
  const dx=-Math.cos(ang),dz=-Math.sin(ang),[w,h,d]=PROP_SIZE.dock
  const x=sx+dx*(d/2-2),z=sz+dz*(d/2-2)
  api.site({id:'dock',x,y:level+.42-h,z,w,h,d,yaw:alongZ(dx,dz)})
  // One boat tied to the dock, one pulled up on the shore beside it.
  const [bw,bh,bd]=MODEL_SIZE.rowboat,along=alongX(dx,dz)
  api.site({id:'rowboat',x:x+dx*4-dz*2.7,y:level-.28,z:z+dz*4+dx*2.7,w:bw,h:bh,d:bd,yaw:along+.05})
  const ox=sx-dx*3.2+dz*5,oz=sz-dz*3.2-dx*5
  if(!wet(ox,oz)&&api.clear(ox,oz,1.6))put('rowboat',ox,oz,along+.35,'rock',.1)
 }
 return {lines,signs,beacons,yards,depots,services}
}
