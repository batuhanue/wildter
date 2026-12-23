import {areaAt} from './townMaps.ts'
import {campgrounds} from './townPlans.ts'
import {distances,fbm,forestAt,lots,onApron,snowAt,valleyHeight,valleySurface,waterDist,type Site} from './valley.ts'
import {seedRandom,SIZE} from './world.ts'

// Undergrowth: heather, flowers, ferns, berry bushes, grass clumps and loose stones. It is only
// looked at, never touched, so it is not part of the simulated map: each cell is planted when the
// camera first comes near, always the same way.
export const COVER_CELL=32
// Width and depth of each plant for a height of one, from the packed models (reports/valley.json).
// 'turf', 'boulder', 'bell_spikes', 'arnica' and 'sapling' are built in code (client/flora.ts), the rest are packed models.
const SHAPE:Record<string,readonly [number,number]>={
 heather:[1.48,1.05],daisies:[.65,.55],fern_plant:[1.45,1.38],berry_bush:[1.27,1.05],
 bell_spikes:[.95,.95],turf:[1.15,1.15],grass_clump:[2.2,2.2],tall_grass:[1,.88],pebble:[1.39,1.23],boulder:[1.5,1.3],
 arnica:[.8,.8],sapling:[.92,.92]
}
export const COVER=Object.keys(SHAPE)
const TINT=[0xffffff,0xf0f2e2,0xe2e8cf,0xf6eed8,0xdde4d0]
// The packed grasses are brighter than the painted meadow they stand in.
const GRASS=[0xc3c9a0,0xb4bd92,0xcfcda2,0xa9b48c,0xbcbf98]
// The last quarter of the tries belongs to the forest floor alone.
const TRIES=2000,OPEN=1500

// Slow noise fields: each plant keeps to its own patches, so the ground reads as places
// (a heather bank, a fern hollow, a flower meadow) instead of an even sprinkle.
const field=(x:number,z:number,size:number,seed:number)=>fbm(x/size+seed,z/size-seed*.7,2)

// Slow fields are read once on a 3.2 m net over the cell and blended between, not once a try.
const NET=10
function net(cx:number,cz:number,read:(x:number,z:number)=>number){
 const v=new Float64Array((NET+1)**2);for(let j=0;j<=NET;j++)for(let i=0;i<=NET;i++)v[j*(NET+1)+i]=read((cx+i/NET)*COVER_CELL,(cz+j/NET)*COVER_CELL)
 return (x:number,z:number)=>{
  const u=Math.min(NET-1e-9,Math.max(0,(x/COVER_CELL-cx)*NET)),w=Math.min(NET-1e-9,Math.max(0,(z/COVER_CELL-cz)*NET)),i=Math.floor(u),j=Math.floor(w),a=u-i,b=w-j,o=j*(NET+1)+i
  return (v[o]*(1-a)+v[o+1]*a)*(1-b)+(v[o+NET+1]*(1-a)+v[o+NET+2]*a)*b
 }
}

/** One cell, a slice at a time, so planting never holds up a frame. */
export function* plantCell(cx:number,cz:number,trace?:number[]):Generator<void,Site[]>{
 const rng=seedRandom((cx*83492791^cz*29765729)>>>0),out:Site[]=[],half=SIZE/2-28
 // What has taken root, by square metre: no two plants reach further than that together.
 const ground:([number,number,number][]|undefined)[]=[],SIDE=COVER_CELL+2,spot=(x:number,z:number)=>(Math.floor(z-cz*COVER_CELL)+1)*SIDE+Math.floor(x-cx*COVER_CELL)+1
 const taken=(x:number,z:number,R:number)=>{
  const k=spot(x,z)
  for(const o of [k,k-1,k+1,k-SIDE,k+SIDE,k-SIDE-1,k-SIDE+1,k+SIDE-1,k+SIDE+1])for(const t of ground[o]??[])if((t[0]-x)**2+(t[1]-z)**2<(t[2]+R)**2)return true
  return false
 }
 const near=lots.filter(l=>Math.abs(l.x-(cx+.5)*COVER_CELL)<COVER_CELL+16&&Math.abs(l.z-(cz+.5)*COVER_CELL)<COVER_CELL+16)
 const camps=campgrounds.filter(c=>Math.abs(c[1]-(cx+.5)*COVER_CELL)<COVER_CELL&&Math.abs(c[2]-(cz+.5)*COVER_CELL)<COVER_CELL)
 const at=(size:number,seed:number)=>net(cx,cz,(x,z)=>field(x,z,size,seed))
 const heather=at(21,31),flowers=at(17,7),damp=at(24,53);yield
 const rocks=at(13,83),gold=at(44,19);yield
 const trees=net(cx,cz,forestAt);yield
 const roads=net(cx,cz,(x,z)=>Math.min(999,distances(x,z).edge));yield
 for(let i=0;i<TRIES;i++){
  if(i%24===23)yield
  const x=(cx+rng())*COVER_CELL,z=(cz+rng())*COVER_CELL,r=rng(),pick=rng(),grow=rng(),turn=rng()*6.283,tone=rng()
  if(Math.abs(x)>half||Math.abs(z)>half)continue
  // A camp is trodden short in the middle, with heather round its rim.
  let rim=99;for(const c of camps)rim=Math.min(rim,Math.hypot(c[1]-x,c[2]-z))
  const heath=heather(x,z)+(rim>5.8&&rim<12?.13:0),bloom=flowers(x,z),lush=damp(x,z)
  // Most spots are thrown out here, before the costly map lookups.
  const stony=rocks(x,z),patch=Math.max(heath-.52,bloom-.6,lush-.6,stony-.56)
  const thinned=r>.62+Math.max(0,patch)*8
  const far=roads(x,z),road=far>14?far:distances(x,z).edge
  // The verge is never mown: everything grows there, thickest a step from the gravel.
  const verge=road<7
  // Neither is the forest floor ever bare.
  const f=trees(x,z),wood=f>.5
  if(thinned&&!verge&&!(wood&&r<.9)||i>=OPEN&&!wood)continue
  if(road<.55)continue
  // On top of another plant whatever would grow here: no need to ask the map.
  if(taken(x,z,0))continue
  const surface=valleySurface(x,z),stone=surface==='rock'
  if(surface!=='grass'&&surface!=='mud'&&!stone||areaAt(x,z)||onApron(x,z,.5))continue
  const w=waterDist(x,z)
  if(w<1.03||snowAt(x,z)>.35)continue
  if(near.some(l=>{const dx=x-l.x,dz=z-l.z,c=Math.cos(l.yaw),s=Math.sin(l.yaw);return Math.abs(dx*c-dz*s)<l.w/2+.7&&Math.abs(dx*s+dz*c)<l.d/2+.7}))continue
  const golden=bloom>.58&&gold(x,z)>.5
  let id:string,h:number,open=false
  if(pick>(wood?.975:.93)||stone&&pick>.35){id='pebble';h=.1+.3*grow*grow}
  else if(stone||pick>(wood?stony>.62?.8:.965:stony>.56?.68:.92)){id='boulder';h=.14+.3*grow*grow}
  else if(heath>.52&&f<.85&&pick<.85){id=pick<.42?'bell_spikes':'heather';h=id==='heather'?.42+.3*grow:.4+.4*grow}
  else if(w<1.35&&pick<.6){id=pick<.16?'tall_grass':pick<.36?'boulder':'turf';h=id==='tall_grass'?.34+.26*grow:id==='boulder'?.14+.3*grow*grow:.13+.17*grow*grow}
  else if(lush>.58&&f>.3||wood&&lush>.44){id=pick<.7?'fern_plant':pick<.73?'sapling':pick<.8?'tall_grass':'berry_bush';h=id==='fern_plant'?.5+.45*grow:id==='sapling'?.45+.65*grow*grow:id==='tall_grass'?.34+.26*grow:.45+.35*grow}
  else if(bloom>.58&&f<.6){id=golden?'arnica':'daisies';h=.34+.24*grow}
  else if(verge&&road>1&&pick>.3){id=pick<.42?'fern_plant':pick<.5?'bell_spikes':pick<.58?'arnica':pick<.67?'daisies':pick<.72?'berry_bush':pick<.8?'boulder':'tall_grass'
   h=id==='fern_plant'?.5+.45*grow:id==='bell_spikes'?.4+.4*grow:id==='daisies'||id==='arnica'?.34+.24*grow:id==='berry_bush'?.45+.35*grow:id==='boulder'?.14+.3*grow*grow:.34+.26*grow}
  else if(wood){open=true;id=pick<.16?'turf':pick<.24?'grass_clump':pick<.4?'tall_grass':pick<.86?'fern_plant':pick<.89?'sapling':'turf'
   h=id==='turf'?.13+.17*grow*grow:id==='grass_clump'?.2+.16*grow:id==='tall_grass'?.3+.22*grow:id==='sapling'?.45+.65*grow*grow:.4+.3*grow}
  else{open=true;id=pick<.6?'turf':pick<.72?'grass_clump':pick<.76?'tall_grass':f>.6&&pick<.8?'fern_plant':'turf';h=id==='turf'?.13+.17*grow*grow:id==='grass_clump'?.2+.16*grow:id==='tall_grass'?.3+.22*grow:.4+.3*grow}
  if(rim<5.8&&id!=='pebble'&&(id!=='turf'||h>.24||rim<2.4))continue
  const low=id!=='pebble'&&id!=='boulder'&&road<2.2&&h>.45
  if(low)h=.45
  const [sw,sd]=SHAPE[id],R=h*sw*(id==='heather'||id==='bell_spikes'?.27:id==='fern_plant'&&wood?.17:.24)
  if(taken(x,z,R))continue
  ;(ground[spot(x,z)]??=[]).push([x,z,R])
  // The phone build stores only which tries took root; the rest follows from the same random row.
  // Codes past the list are the shorter fern and grass of open ground.
  trace?.push(i|(open&&id==='fern_plant'?COVER.length:open&&id==='tall_grass'?COVER.length+1:COVER.indexOf(id))<<11|(low?1:0)<<15)
  out.push({id,x,y:valleyHeight(x,z)-(id==='pebble'?h*.3:id==='boulder'?h*.26:.04),z,w:h*sw*(.9+.2*tone),h,d:h*sd*(1.1-.2*tone),yaw:turn,tint:id==='pebble'||id==='boulder'?0xffffff:(id==='grass_clump'||id==='tall_grass'?GRASS:TINT)[Math.floor(tone*5)]})
 }
 return out
}
export function coverCell(cx:number,cz:number){const it=plantCell(cx,cz);let s=it.next();while(!s.done)s=it.next();return s.value}
