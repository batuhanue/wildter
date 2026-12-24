import {roads as allRoads,firstRoads,firstLots,bridges,townAt,fbm,distances,valleyHeight,valleySurface,waterLevel,lakes,riverLevel,forestAt,inLot,natural,TREES,type Lot,type Road,type Site} from './valley.ts'
import {towns,campgrounds,BUILDINGS,PARTS,type Service} from './townPlans.ts'
import type {Meadow} from './pastures.ts'
import {townMaps,mapped,frame,areas as allAreas,areaAt,inPolygon,type TownMap,era} from './townMaps.ts'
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
 cairn:[.95,1.05,.9],
 bench:[1.57,.96,.76],
 notice_board:[2.1,2.2,.5],
 mailbox:[.26,1.37,.46],
 dumpster:[1.8,1.2,1.12],
 picnic_table:[1.8,.78,1.6],
 fire_pit:[1.55,.42,1.55],
 tent_gear:[2,2.12,2.7],
 backpack:[0.65,0.79,0.43],
 camp_fire:[1.74,1.71,1.71],
 log_seat:[1.95,0.61,0.61],
 log_stack:[1.5,0.66,1.07],
 chop_block:[0.9,0.94,0.74],
 camp_table:[1.9,.98,1.72],
 lantern_post:[.8,2.33,.38],
 smoke_rack:[1.5,1.75,.95],
 smoke_rack_full:[1.5,1.75,.95],
 camp_deck:[3.6,.16,1.5],
 water_barrel:[.92,1.4,.74],
 camp_awning:[3.5,2.45,3.1],
 camp_sign:[.9,1.35,.12],
 clothesline:[4.7,1.95,.95],
 wire_fence:[3.09,1.23,.18],
 trailer:[2.1,1.1,3.55],
 cone:[.4,.7,.4],
 flagpole:[1.84,7.5,.6],
 shed:[3.81,2.89,3.05],
 greenhouse:[5,2.6,3],
 stall:[3,2.75,2.3],
 stall_green:[3,2.75,2.3],
 stall_yellow:[3,2.75,2.3],
 gazebo:[5.4,4.5,5.4],
 well:[2.1,2.75,1.6],
 stone_wall:[3.04,.9,.55],
 quay:[3.05,3.05,2.8],
 lake_rail:[3.03,1.32,.65],
 fountain:[3.14,2.66,3.14],
 hedge:[3.4,1.35,1.3],
 garden_bed:[3,.45,1.15],
 silo:[3.6,8.8,3.7],
 gas_tank:[1.25,1.85,3.7],
 kayak_rack:[5.2,2.65,2.6],
 parasol:[2.6,2.5,2.6],
 planter:[1.5,.7,.55],
 hay_rows:[3.95,2.45,1.22],
 crop_wheat:[2.1,1,2.1],
 crop_corn:[2.2,2.25,2.2],
 crop_veg:[2,.36,2],
 parked_car:[2.03,1.71,4.46],
 car_hatch:[1.93,1.44,3.73],
 car_pickup:[2.05,1.94,4.55],
 hay_cart:[2,2.04,4.85],
 wood_shelter:[2.7,2.22,1.77],
 tractor:[1.98,2.62,3.3],
 log_truck:[2.35,2.75,8.3],
 boathouse:[5.7,5.65,6.8],
 watermill:[10.3,9.5,10.3],
 stone_bridge:[6.5,3.4,22],
 wood_bridge:[4,2,9]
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
 camp_tent:[4.1,2.46,3.8],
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
 /** Keeps a round of ground free of what is placed later. */
 keep:(x:number,z:number,r:number)=>void
 solid:(b:Block)=>void
 wall:(l:{x:number,z:number,yaw:number},x0:number,x1:number,z0:number,z1:number,y:number,h:number)=>Block
 clear:(x:number,z:number,r:number)=>boolean
}

// The first valley was planted round benches and cars of these sizes; they grow to their own once everything stands.
export const PLANTED:Partial<Record<string,readonly [number,number,number]>>={bench:[1.7,.9,.6],parked_car:[2,1.5,4.24]}
export const sizeOf=(id:PropId):readonly [number,number,number]=>era.first&&PLANTED[id]||({...PROP_SIZE,...MODEL_SIZE})[id]
const TAU=Math.PI*2
const wet=(x:number,z:number)=>waterLevel(x,z)>-1e8
function at(r:Road,s:number){
 let lo=0,hi=r.s.length-1
 while(hi-lo>1){const m=(lo+hi)>>1;if(r.s[m]<=s)lo=m;else hi=m}
 const t=Math.min(1,Math.max(0,(s-r.s[lo])/((r.s[hi]-r.s[lo])||1)))
 const x=r.x[lo]+(r.x[hi]-r.x[lo])*t,z=r.z[lo]+(r.z[hi]-r.z[lo])*t,rise=(i:number)=>r.h[i]-(era.first&&r.lift?r.lift[i]:0),h=rise(lo)+(rise(hi)-rise(lo))*t
 const tx=r.x[hi]-r.x[lo],tz=r.z[hi]-r.z[lo],l=Math.hypot(tx,tz)||1
 // Right-hand normal, same sign convention as Near.u in valley.ts.
 return {x,z,h,tx:tx/l,tz:tz/l,nx:tz/l,nz:-tx/l}
}
const road=(id:string)=>allRoads.find(r=>r.id===id)!
// Yaw that turns a model's +X axis onto the direction (dx, dz).
const alongX=(dx:number,dz:number)=>Math.atan2(-dz,dx)
// Yaw that turns a model's +Z axis onto the direction (dx, dz).
const alongZ=(dx:number,dz:number)=>Math.atan2(dx,dz)
function slopeAt(x:number,z:number,e=2){
 return Math.hypot(valleyHeight(x+e,z)-valleyHeight(x-e,z),valleyHeight(x,z+e)-valleyHeight(x,z-e))/(2*e)
}

// Surface of the lake or river a jetty reaches into, also from its dry end.
function lakeLevel(town:string,x:number,z:number){
 let best=1e9,level=0
 for(const l of lakes){const d=Math.hypot(x-l.x,z-l.z);if(d<best){best=d;level=l.level}}
 return town==='Nehirköy'?riverLevel(x):level
}
const nearTown=(x:number,z:number,r:number)=>towns.some(t=>t.span>0&&Math.hypot(x-t.x,z-t.z)<r)

const Q=Math.PI/2
const SOLID=new Set<string>(['shed','greenhouse','well','silo','gas_tank','kayak_rack','parked_car','car_hatch','car_pickup','cairn','hay_cart','wood_shelter','tractor','log_truck','container','hay_rows','stall','stall_green','stall_yellow','trailer','log_pile','dumpster','water_tank','planter','hay_stack','boathouse','fountain'])
const LOW=new Set<string>(['bench','garden_bed','pallet','cone','oil_lantern','camp_chair','parasol','flagpole','gazebo','fire_pit'])
/** Props, fences and planted trees of one town's plan. */
export function furnish(api:PropApi,m:TownMap,services:Service[],missed:string[]){
 const {rng,add}=api,size=sizeOf
 const f=frame(m)
 for(const [id,px,py,face=0,tint] of m.props){
  let [x,z]=f.at(px,py)
  const [w,h,d]=size(id as PropId),yaw=f.yaw(face),level=waterLevel(x,z)
  if(id==='watermill'){
   // The drawing marks the wheel, which stands in the stream; the mill is on the higher, free bank.
   const water=lakeLevel(m.name,x,z),spots=[]
   for(let along=-14;along<=14;along+=1)for(let across=-44;across<=44;across+=2)for(const t of [0,Q,2*Q,3*Q]){
    const wx=x+Math.sin(yaw)*along+Math.cos(yaw)*across,wz=z+Math.cos(yaw)*along-Math.sin(yaw)*across
    const at={x:wx-Math.cos(yaw+t)*2.95,z:wz+Math.sin(yaw+t)*2.95,yaw:yaw+t}
    const ground=[[-4,-4.4],[-4,4.4],[0,-4.4],[0,4.4],[-2,0]].map(([u,v])=>inLot(at,u,v))
    if(!wet(...inLot(at,3.6,0))||ground.some(([a,b])=>wet(a,b)||distances(a,b).edge<2.5||!api.clear(a,b,1.2)))continue
    spots.push({at,score:-Math.abs(along)*.5-Math.abs(across)})
   }
   const bank=spots.sort((p,q)=>q.score-p.score)[0]
   if(!bank){missed.push(m.name+' watermill');continue}
   const l=bank.at,Y=Math.max(water-.5,valleyHeight(...inLot(l,-3,0))-.25)
   api.site({id,...l,y:Y,w,h,d,solid:api.wall(l,-w*.41,w*.19,-d*.44,d*.42,Y,h*.85)})
   continue
  }
  if(id==='dock'||id==='rowboat'&&level>-1e8||id==='boathouse'){
   const water=lakeLevel(m.name,x,z)
   const y=id==='dock'?water+.42-h:id==='rowboat'?water-.28:id==='boathouse'?water-.75:water-.9
   api.site({id,x,y,z,w,h,d,yaw,...id==='boathouse'?{solid:api.wall({x,z,yaw},-w/2,w/2,-d/2,d/2,y,h*.8)}:id==='dock'?{solid:api.wall({x,z,yaw},-w/2,w/2,-d/2,d/2,y,h)}:{}})
   continue
  }
  // Never in the road or the water, never through a wall.
  const cy=Math.cos(yaw),sy=Math.sin(yaw)
  // Boards, taps and wood racks also need dry ground to stand on in front.
  const used=id==='notice_board'||id==='well'||id==='water_tank'||id==='wood_rack'
  const front=(X:number,Z:number)=>!used||[.7,.9].every(o=>{const a=X+sy*(d/2+o),b=Z+cy*(d/2+o);return distances(a,b).edge>.6&&!wet(a,b)})
  const free=(X:number,Z:number)=>front(X,Z)&&[-1,0,1].every(u=>[-1,0,1].every(v=>{
   const a=X+u*w/2*cy+v*d/2*sy,b=Z-u*w/2*sy+v*d/2*cy
   return distances(a,b).edge>.3&&!wet(a,b)&&api.clear(a,b,.15)
  }))
  let found=free(x,z)
  for(let q=.6;q<6.5&&!found;q+=.6)for(let a=0;a<12&&!found;a++){
   const X=x+Math.sin(a*TAU/12)*q,Z=z+Math.cos(a*TAU/12)*q
   if(free(X,Z)){x=X;z=Z;found=true}
  }
  if(!found){missed.push(m.name+' '+id+' '+px+','+py);continue}
  const y=valleyHeight(x,z)-.05
  const s:Site=tint===undefined?{id,x,y,z,w,h,d,yaw}:{id,x,y,z,w,h,d,yaw,tint}
  if(SOLID.has(id)){s.solid=api.wall({x,z,yaw},-w*.46,w*.46,-d*.46,d*.46,y,h*.9);s.solid.kind='rock'}
  else if(!LOW.has(id)){const b:Block={kind:'rock',x,z,y:y+h/2,w:Math.min(w,d)*.9,h,d:Math.min(w,d)*.9};api.solid(b);s.solid=b}
  api.site(s)
  if(id==='water_tank'||id==='well')services.push({kind:'water',x:x+Math.sin(yaw)*(d/2+.7),z:z+Math.cos(yaw)*(d/2+.7)})
  if(id==='wood_rack')services.push({kind:'wood',x:x+Math.sin(yaw)*(d/2+.7),z:z+Math.cos(yaw)*(d/2+.7)})
  if(id==='notice_board')services.push({kind:'board',x:x+Math.sin(yaw)*.8,z:z+Math.cos(yaw)*.8})
 }
 for(const [kind,pts] of m.lines)for(let i=0;i<pts.length-1;i++){
  const [ax,az]=f.at(...pts[i]),[bx,bz]=f.at(...pts[i+1]),l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/3)),dx=(bx-ax)/l,dz=(bz-az)/l
  for(let k=0;k<n;k++){
   const t=(k+.5)*l/n,x=ax+dx*t,z=az+dz*t
   if([-1.3,0,1.3].some(o=>distances(x+dx*o,z+dz*o).edge<.45)||wet(x,z)||!api.clear(x,z,.25))continue
   const id=kind==='wall'?'stone_wall':kind,[w,h,d]=PROP_SIZE[id],yaw=alongX(dx,dz),y=valleyHeight(x,z)-.06
   const s:Site={id,x,y,z,w:l/n+.03,h,d,yaw}
   if(kind==='wall'){s.solid=api.wall({x,z,yaw},-w/2,w/2,-d/2,d/2,y,h);s.solid.kind='rock'}
   else if(kind==='fence')s.tint=rng()<.5?0xffffff:0xe6dccb
   api.site(s)
  }
 }
 for(const e of m.trees.split(' ')){
  const [px,py]=e.slice(1).split(',').map(Number),[x,z]=f.at(px,py),k=e[0],rock=k==='r'
  if(distances(x,z).edge<(rock?1.6:1)||wet(x,z)||!api.clear(x,z,rock?.8:.6))continue
  if(rock){const h=Math.min(1.3+rng()*rng()*3.2,(distances(x,z).edge-.3)/1.25);add('mossy_rock',x,z,h*1.6,h,h*1.6,rng()*TAU,'rock',.35)}
  else if(k==='p'){const h=8+rng()*5,id=rng()<.7?'spruce':'scots_pine',[tw,td]=TREES[id];add(id,x,z,h*tw,h,h*td,rng()*TAU,'tree',.3,rng()<.5?0xffffff:0xeef0e0)}
  else{
   const h=k==='t'?5.4+rng()*2.2:3.6+rng()*.7,w=h*(k==='t'?.85:1)
   add('oak',x,z,w,h,w,rng()*TAU,'tree',.15,k==='b'?0xfff0ee:k==='a'?0xf3f0cc:0xffffff)
   if(k==='a')services.push({kind:'fruit',x,z})
  }
 }
}

export function placeProps(api:PropApi){
 // What the towns have grown since (villages.ts) comes after everything else, in `furnish`.
 const {rng,add}=api,lots=firstLots,roads=firstRoads,areas=allAreas.filter(a=>!a.late)
 const size=sizeOf
 const services:Service[]=[]
 const put=(id:PropId,x:number,z:number,yaw:number,kind?:Block['kind'],sink=.05,tint?:number,k=1)=>{
  const [w,h,d]=size(id)
  add(id,x,z,w*k,h*k,d*k,yaw,kind,sink,tint)
 }
 const lines:Pole[][]=[],signs:TownSign[]=[],beacons:Beacon[]=[]

 // --- Power lines: one wooden pole every ~38 m on the right of the main roads. -------------
 for(const id of ['ana-yol','dogu-yolu','ciftlik-koy','ciftlik','ciftlik-bati','gol-kiyisi','nehir-koy','nehir-yolu','nehir-dogu','ova-koy','ova-yolu','ova-kuzey','tas-ocagi','yayla-koy','kuzey-patika','bati-yolu','kuzey-yolu','golbasi','turna-yolu','turna-kuzey','nehir-gecidi']){
  const r=road(id),off=r.width/2+4.6
  let line:Pole[]=[]
  const end=()=>{if(line.length>1)lines.push(line);line=[]}
  for(let s=12;s<r.length-12;s+=38){
   const p=at(r,s),x=p.x+p.nx*off,z=p.z+p.nz*off
   const d=distances(x,z)
   if(d.edge<2.6||wet(x,z)||areaAt(x,z)||slopeAt(x,z)>.55||!api.clear(x,z,1.2)){end();continue}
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
  if(l.id!=='barn'||mapped.has(l.town))continue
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

 // --- Posts and wire where a road runs beside running water, on the water's side. -------------
 for(const id of ['nehir-yolu','nehir-gecidi','nk-alt','nk-dis','dg-dere','dg-bag','ck-dongu','ck-sol','yy-bati'])for(const side of [-1,1]){
  const r=road(id),off=r.width/2+1.7
  for(let s=3;s<r.length-3;s+=3){
   const p=at(r,s),x=p.x+p.nx*off*side,z=p.z+p.nz*off*side
   if(![5,9,13,18].some(o=>wet(x+p.nx*o*side,z+p.nz*o*side))||wet(x,z)||distances(x,z).edge<1.1||slopeAt(x,z)>.5||!api.clear(x,z,.7))continue
   put('wire_fence',x,z,alongX(p.tx,p.tz),undefined,.03)
  }
 }
 // --- Reindeer: small herds in the open, always within sight of a quiet road. ----------------
 const wild:Meadow[]=[]
 for(const id of ['nehir-gecidi','kuzey-patika','dg-dere','nk-alt','yayla-koy','kuzey-yolu','bati-yolu','ova-kuzey','golbasi']){
  const r=road(id);if(!r)continue
  for(let s=40,herds=0;s<r.length-20&&herds<3;s+=35){
   const p=at(r,s),side=herds%2?1:-1,cx=p.x+p.nx*side*24,cz=p.z+p.nz*side*24
   if(forestAt(cx,cz)>.62||wet(cx,cz)||areaAt(cx,cz)||slopeAt(cx,cz,6)>.3)continue
   let n=0;for(let i=0;i<9&&n<4;i++){
    const a=i*2.4+s,q=2+i*1.25,x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q
    if(distances(x,z).edge<7||wet(x,z)||areaAt(x,z)||!api.clear(x,z,1.5))continue
    api.keep(x,z,n%2?1.12:.8);n++
   }
   if(n){wild.push({kind:'reindeer',x:cx,z:cz});herds++;s+=170}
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
 // --- Planned towns: everything the drawings show, where they show it. ----------------------
 const missed:string[]=[]
 for(const b of bridges){
  // The model's box runs from the bed to the parapet top; the deck is what wheels and feet stand on.
  const top=b.y+(b.style==='stone'?.95:.9),l={x:b.x,z:b.z,yaw:b.yaw},hw=b.w/2,hl=b.length/2,deck=api.wall(l,-hw,hw,-hl,hl,b.y-.5,.5)
  deck.kind='bridge'
  for(const s of [-1,1])api.wall(l,s*hw-.25,s*hw+.25,-hl,hl,b.y,.85).kind='bridge'
  const under=b.style==='stone'?b.y-(top-b.y)*2.92:b.y-(top-b.y)*1.38
  api.site({id:b.style+'_bridge',x:b.x,y:under,z:b.z,w:b.w,h:top-under,d:b.length,yaw:b.yaw})
 }
 for(const m of townMaps)furnish(api,m,services,missed)
 // The surrounding woods come up to the garden fences; clearings stay where the ground is used.
 for(const m of townMaps){
  const f=frame(m),near=lots.filter(l=>l.town===m.name),gap=(x:number,z:number)=>Math.min(...near.map(l=>Math.hypot(l.x-x,l.z-z)-Math.hypot(l.w,l.d)/2))
  const yards=areas.filter(a=>a.town===m.name)
  for(let i=0;i<23;i++)for(let j=0;j<23;j++){
   const px=(i+.1+rng()*.8)*1254/23,py=(j+.1+rng()*.8)*1254/23,[x,z]=f.at(px,py),roll=rng(),leaf=rng()<m.woods[1],size=rng(),turn=rng()*TAU
   const rim=Math.max(Math.abs(px-627),Math.abs(py-627))/627
   // Dense at the edge of the plan, in clumps further in.
   if(roll>m.woods[0]*(rim>.72?1:fbm(x/26,z/26,2)>.5?.8:.1))continue
   if(yards.some(a=>inPolygon(x,z,a.pts)))continue
   if(gap(x,z)<4.5||distances(x,z).edge<3||wet(x,z)||!api.clear(x,z,2.4)||campgrounds.some(c=>Math.hypot(c[1]-x,c[2]-z)<22))continue
   if(leaf){const h=6+size*3,id=size<.45?'birch':size<.6?'birch_bent':'oak',[tw,td]=TREES[id];add(id,x,z,h*tw,h,h*td,turn,'tree',.15,size<.5?0xffffff:0xf0f2e2)}
   else{const h=8.5+size*5.5;const id=size>.75?'scots_pine':'spruce',[tw,td]=TREES[id];add(id,x,z,h*tw,h,h*td,turn,'tree',.3,size<.5?0xffffff:0xeef0e0)}
  }
 }
 // Standing crops, row by row across each field.
 for(const a of areas){
  const id=a.kind==='wheat'?'crop_wheat':a.kind==='corn'?'crop_corn':a.kind==='veg'?'crop_veg':''
  if(!id)continue
  const m=townMaps.find(m=>m.name===a.town)!,f=frame(m),yaw=f.yaw(0),c=Math.cos(yaw),s=Math.sin(yaw),mx=(a.x0+a.x1)/2,mz=(a.z0+a.z1)/2,R=Math.hypot(a.x1-a.x0,a.z1-a.z0)/2
  for(let u=-R;u<R;u+=2)for(let v=-R;v<R;v+=2){
   const x=mx+u*c+v*s,z=mz-u*s+v*c
   if(!inPolygon(x,z,a.pts)||distances(x,z).edge<1.4||wet(x,z)||!api.clear(x,z,.9))continue
   const [w,h,d]=PROP_SIZE[id];api.site({id,x,y:valleyHeight(x,z)-.03,z,w,h:h*(.9+rng()*.2),d,yaw:id==='crop_wheat'?yaw+Math.floor(rng()*4)*Q:yaw})
  }
 }
 lots.forEach((l,n)=>{
  const h=l.w/2,f=l.d/2,s=n%2?1:-1,j=()=>(rng()-.5)*.3
  if(l.id==='market'){
   // The door is behind the porch steps. Deliveries on one side, waste behind.
   serve(l,'market',0,f+.6)
   for(const [u,v] of [[h+.8,f-3],[h+.85,f-4],[h+1.7,f-3.2]])set(l,'wood_crate',u,v,j())
   set(l,'pallet',h+1.6,f-5.6,j(),false)
   set(l,'dumpster',-h+1.6,-f-1.2,Math.PI)
   if(!mapped.has(l.town)&&set(l,'notice_board',-h-1.6,f-.6))serve(l,'board',-h-1.6,f)
   set(l,'bench',-h-4.2,f-.8);set(l,'bench',-h-6.4,f-.8)
   if(set(l,'flagpole',-h-5.3,f-3.2,0,false))api.wall(l,-h-6.2,-h-5.6,f-3.5,f-2.9,valleyHeight(...inLot(l,-h-5.3,f-3.2)),6)
   if(set(l,'water_tank',-h-1.3,-f+2.4,-Q))serve(l,'water',-h-2,-f+2.4)
  }
  if(l.id==='fuel_station'){
   // Diesel hangs on the bare side of the left pump, between the two.
   serve(l,'fuel',-.76,5.93);services.at(-1)!.yaw=l.yaw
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
  if(!/stone_house|barn|cabin/.test(l.id)||n%2||mapped.has(l.town))return
  for(const [u,v] of [[-3,-4.5],[3,-4.6],[-3.2,-10],[2.8,-9.8]]){
   const [x,z]=inLot(l,u,v-l.d/2)
   if(distances(x,z).edge<2.5||wet(x,z)||slopeAt(x,z)>.45||!api.clear(x,z,2))continue
   const h=4.2+rng()*.6
   api.add('oak',x,z,4.2,h,4.2,rng()*TAU,'tree',.1,0xf3f0cc)
   services.push({kind:'fruit',x,z})
  }
 })
 // --- Camp grounds: two tents and chairs round a fire place, table, tap, wood, a parking bay. --
 for(const [,cx,cz,yaw] of campgrounds){
  const l={x:cx,z:cz,yaw} as Lot
  const dry=(u:number,v:number)=>{const [x,z]=inLot(l,u,v);return !wet(x,z)&&slopeAt(x,z)<.4}
  const camp=(id:PropId,u:number,v:number,turn=0,solid=true,tint?:number)=>dry(u,v)&&set(l,id,u,v,turn,solid,tint)
  // The open tent on one side, wood on the other, the fire between them and the view kept free.
  const SAND=0xe2e4ea
  const mine=cx===campgrounds[0][1]&&cz===campgrounds[0][2]
  // The player's own camp starts bare: its roof is the first thing they build.
  camp('camp_fire',0,0,.3);if(!mine){camp('tent_gear',4,1.5,-2.25,false);camp('camp_tent',4,1.5,-2.25)}camp('backpack',3.55,-1.55,-2.5)
  camp('log_seat',1.5,-2.1,.25);camp('chop_block',-1.95,1.5,.4);camp('log_stack',-3.6,.7,-.35)
  for(const [u,v,turn] of [[9.6,-6.4,-.95],[-11.5,-4,.9]])if(!mine&&distances(...inLot(l,u,v)).edge>3.4)camp('camp_tent',u,v,turn,true,SAND)
  camp('camp_chair',-1.5,-1.5,.8,false);camp('oil_lantern',-2.2,-1.35,0,false);camp('picnic_table',-5.6,5.4,.2)
  // Granite at the rim and tall spruces behind the tent, as in the design picture.
  for(const [u,v,h] of [[4.9,-3,.95],[2.6,-4.6,.6],[-2.9,3.5,.95],[-4.6,2.7,.6],[.9,5.4,.7],[6.9,1.3,.8]]){
   const [x,z]=inLot(l,u,v);if(dry(u,v)&&distances(x,z).edge>1.5&&api.clear(x,z,h*.6))add('mossy_rock',x,z,h*1.6,h,h*1.35,rng()*TAU,'rock',.3)
  }
  // Two bare-stemmed pines next to it, so no branch hangs in front of the canvas.
  for(const [u,v,h,id] of [[7.9,3.2,14,'scots_pine'],[4.7,5.4,15,'scots_pine'],[11.6,.4,13,'spruce'],[12.2,3.4,11,'spruce'],[9.2,7.2,12,'spruce']] as [number,number,number,'spruce'|'scots_pine'][]){
   const [x,z]=inLot(l,u,v),[tw,td]=TREES[id];if(dry(u,v)&&distances(x,z).edge>2&&api.clear(x,z,1))add(id,x,z,h*tw,h,h*td,rng()*TAU,'tree',.3)
  }
  if(camp('water_tank',-8.6,2.2,.3))serve(l,'water',-8.4,3)
  if(camp('wood_rack',-9,-1.6,Q))serve(l,'wood',-8.3,-1.6)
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
  if(r.kind==='cobble'||r.width<5)continue
  let last=-1e9
  for(let s=40;s<r.length-40;s+=6){
   const a=at(r,s-28),b=at(r,s+28)
   const turn=Math.acos(Math.max(-1,Math.min(1,a.tx*b.tx+a.tz*b.tz)))
   if(turn<.3||s-last<160)continue
   for(const dir of [-1,1]){
    const q=at(r,s-dir*55),side=dir,off=r.width/2+1.6
    const x=q.x+q.nx*off*side,z=q.z+q.nz*off*side
    if(distances(x,z).edge<1||townAt(x,z)>.2||!api.clear(x,z,.6))continue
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
  const near=(x:number,z:number)=>{
   let i0=0,best=1e9
   for(let i=0;i<r.x.length;i++){const dd=Math.hypot(r.x[i]-x,r.z[i]-z);if(dd<best){best=dd;i0=i}}
   return r.s[i0]
  }
  // A planned town's boards stand just inside the ends of its through road.
  const plan=townMaps.find(m=>m.name===t.name),mid=near(t.x,t.z)
  const ends=plan?[plan.main.pts[0],plan.main.pts[plan.main.pts.length-1]].map(([x,y])=>near(...frame(plan).at(x,y))).sort((a,b)=>a-b):[mid-t.span,mid+t.span]
  for(const dir of [-1,1]){
   // Slides along the road until both posts stand clear of side streets, fences and water.
   const s0=plan?ends[dir>0?1:0]-dir*7:ends[dir>0?1:0]
   const post=[0,4,-4,8,-8,13,18,24,31].map(k=>s0-dir*k).filter(s=>s>=5&&s<=r.length-5).map(s=>{
    const p=at(r,s),off=(r.width/2+2)*-dir
    return {p,x:p.x+p.nx*off,z:p.z+p.nz*off}
   }).find(({p,x,z})=>[-1.2,0,1.2].every(o=>distances(x+p.nx*o,z+p.nz*o).edge>.4&&!wet(x+p.nx*o,z+p.nz*o)&&api.clear(x+p.nx*o,z+p.nz*o,.3)))
   if(!post)continue
   const {p,x,z}=post
   signs.push({x,y:valleyHeight(x,z)-.1,z,yaw:alongZ(p.tx*dir,p.tz*dir),text:t.name})
   api.solid({kind:'sign',x,y:valleyHeight(x,z)+1,z,w:.3,h:2,d:.3})
  }
 }

 // --- Sawmill depots: timber delivery points. Three towns have their mill on the plan; for the
 // others one stands beside the road, a little way out.
 for(const l of lots){
  if(l.id!=='lumber_mill')continue
  const n=distances(l.x,l.z).road
  if(!n)continue
  const p=at(n.road,n.s)
  depots.push({id:'depot-'+({'Nehirköy':'nehirkoy','Güney Geçit':'guneygecit','Doğanlı':'doganli'} as Record<string,string>)[l.town],name:l.town+' Kereste',x:p.x,y:p.h,z:p.z,radius:15})
 }
 for(const [name,key,id] of [['Çamlıgöl','camligol','ana-yol'],['Kayalı','kayali','dogu-yolu'],['Ova','ova','ova-yolu'],['Çiftlikköy','ciftlikkoy','ciftlik']] as const){
  const t=towns.find(t=>t.name===name)!,r=road(id),spots:number[]=[]
  for(let s=20;s<r.length-20;s+=9){const p=at(r,s),d=Math.hypot(p.x-t.x,p.z-t.z);if(d>96&&d<330)spots.push(s)}
  spots.sort((a,b)=>{const d=(s:number)=>{const p=at(r,s);return Math.hypot(p.x-t.x,p.z-t.z)};return d(a)-d(b)})
  find:for(const s of spots){
   const p=at(r,s)
   for(const side of [1,-1]){
    const [w,h,d]=BUILDINGS.lumber_mill,off=r.width/2+4.5+d/2,x=p.x+p.nx*off*side,z=p.z+p.nz*off*side
    if(distances(x,z).edge<d/2+2||wet(x,z)||slopeAt(x,z,10)>.2||!api.clear(x,z,13))continue
    const mill={id:'lumber_mill',town:t.name,x,z,w,h,d,yaw:Math.atan2(-p.nx*side,-p.nz*side)} as Lot,y=valleyHeight(x,z)-.2
    const walls=PARTS.lumber_mill!.map(([x0,x1,z0,z1,hh])=>api.wall(mill,x0,x1,z0,z1,y,hh))
    api.site({id:'lumber_mill',x,y,z,w,h,d,yaw:mill.yaw,solid:walls[0]})
    // Logs come in on one side, pallets go out on the other.
    set(mill,'log_pile',w/2+3.4,2);set(mill,'log_pile',w/2+3.4,-1.4);set(mill,'log_pile',-w/2-3.2,-3)
    for(let i=0;i<3;i++)set(mill,'pallet',-w/2-1.4,3+i*1.5,rng()*.3,false)
    if(set(mill,'wood_rack',-w/2-.9,.6,-Q))serve(mill,'wood',-w/2-1.6,.6)
    depots.push({id:'depot-'+key,name:name+' Kereste',x:p.x,y:p.h,z:p.z,radius:15})
    break find
   }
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
 const look=highest(-40,470,120,'kuzey-cikis')
 if(look){
  put('lookout_tower',look.x,look.z,rng()*TAU,'station',.2)
 }
 // Radio mast on the mountain pass: visible from most of the valley; red light at night.
 const mast=highest(330,790,140,'dag-gecidi')
 if(mast){
  put('radio_mast',mast.x,mast.z,0,'station',.2)
  beacons.push({x:mast.x,y:valleyHeight(mast.x,mast.z)+PROP_SIZE.radio_mast[1]-.2,z:mast.z})
 }
 // Docks: from the village-side shore of Çamlıgöl and the mountain lake into the water.
 for(const [lx,lz,rx,rz,level,ang] of [[55,46,33,38,-1.35,Math.PI/2],[-70,655,72,48,0,-Math.PI/2]] as const){
  const sx=lx+Math.cos(ang)*rx*.98,sz=lz+Math.sin(ang)*rz*.98
  const dx=-Math.cos(ang),dz=-Math.sin(ang),[w,h,d]=PROP_SIZE.dock
  const x=sx+dx*(d/2-2),z=sz+dz*(d/2-2)
  const l={x,z,yaw:alongZ(dx,dz)};api.site({id:'dock',...l,y:level+.42-h,w,h,d,solid:api.wall(l,-w/2,w/2,-d/2,d/2,level+.42-h,h)})
  // One boat tied to the dock, one pulled up on the shore beside it.
  const [bw,bh,bd]=MODEL_SIZE.rowboat,along=alongX(dx,dz)
  api.site({id:'rowboat',x:x+dx*4-dz*2.7,y:level-.28,z:z+dz*4+dx*2.7,w:bw,h:bh,d:bd,yaw:along+.05})
  const ox=sx-dx*3.2+dz*5,oz=sz-dz*3.2-dx*5
  if(!wet(ox,oz)&&api.clear(ox,oz,1.6))put('rowboat',ox,oz,along+.35,'rock',.1)
 }
 return {lines,signs,beacons,yards,depots,services,missed,wild}
}
