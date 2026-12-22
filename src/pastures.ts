import {lots,distances,waterLevel,valleyHeight,valleySurface,inLot,SIZE,type Site} from './valley.ts'
import {areas,areaAt} from './townMaps.ts'
import {campgrounds,PLOT_SPOTS} from './townPlans.ts'
import type {Home,Kind} from './simulation/herds.ts'

// Where animals graze: cows and sheep on the hay meadows and round the barns, reindeer in the open
// beside quiet roads. Laid out last, on ground that nothing else took.
export type Meadow={kind:Kind,x:number,z:number}
const wet=(x:number,z:number)=>waterLevel(x,z)>-1e8
const steep=(x:number,z:number)=>Math.hypot(valleyHeight(x+2,z)-valleyHeight(x-2,z),valleyHeight(x,z+2)-valleyHeight(x,z-2))/4>.42

export function pastures(sites:Site[],wild:Meadow[],clear:(x:number,z:number,r:number)=>boolean){
 // Fences, walls and hedges, a metre at a time: no path crosses one.
 const bar=new Set<string>(),cell=(x:number,z:number)=>Math.round(x)+','+Math.round(z)
 for(const s of sites)if(/fence|wall|hedge|guardrail|crop_|garden_bed|clothesline/.test(s.id))for(let u=-s.w/2;u<=s.w/2;u+=.5)for(const v of s.d>1?[-.8,0,.8]:[0]){
  const x=s.x+Math.cos(s.yaw)*u+Math.sin(s.yaw)*v,z=s.z-Math.sin(s.yaw)*u+Math.cos(s.yaw)*v;for(const [i,j] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])bar.add(cell(x+i,z+j))
 }
 const free=(x:number,z:number)=>{
  if(Math.abs(x)>SIZE/2-20||Math.abs(z)>SIZE/2-20||bar.has(cell(x,z))||distances(x,z).edge<3||wet(x,z)||steep(x,z)||!clear(x,z,1.15))return false
  const a=areaAt(x,z);return a?a.kind==='hay'||a.kind==='lawn':valleySurface(x,z)==='grass'
 }
 const way=(a:[number,number],b:[number,number])=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let i=1;i<n;i++)if(!free(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true}
 const homes:Home[]=[],taken:[number,number][]=[]
 const herd=({kind,x,z}:Meadow,want:number,reach:number)=>{
  const list:[number,number][]=[],gap=kind==='sheep'?2.2:3.4
  // Spots spiral out from the middle; every animal then takes a handful that are open to each other.
  for(let i=0;i<260&&list.length<want*4;i++){const r=reach*Math.sqrt(i/260),a=i*2.39996,p:[number,number]=[x+Math.cos(a)*r,z+Math.sin(a)*r];if(free(...p)&&list.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>gap))list.push(p)}
  let made=0
  for(let i=0;i<list.length&&made<want;i++){
   const at=list[i];if(taken.some(q=>Math.hypot(q[0]-at[0],q[1]-at[1])<gap))continue
   const spots=[at];for(let j=1;j<list.length&&spots.length<5;j++){const p=list[(i+j*3)%list.length];if(!spots.includes(p)&&spots.every(q=>way(q,p)))spots.push(p)}
   if(spots.length<2)continue
   const seed=((homes.length*.61803)%1);taken.push(at);made++
   const young=kind!=='reindeer'&&made%5===4
   homes.push({kind,seed,size:(young?.62:.94)+seed*.12,tint:kind==='cow'?[0xffffff,0xe9d3b8,0xfff3e4,0xcdb7a4][made%4]:kind==='sheep'?[0xffffff,0xf4ead8,0xffffff,0xa89c8e][made%4]:[0xffffff,0xeee2d2,0xd9cdbf][made%3],spots:spots.map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)])})
  }
  return made
 }
 let n=0
 const farm:Meadow[]=areas.filter(a=>a.kind==='hay').map(a=>({kind:'cow',x:(a.x0+a.x1)/2,z:(a.z0+a.z1)/2}))
 for(const l of lots)if(l.id==='barn')farm.push({kind:'cow',x:inLot(l,0,-l.d/2-17)[0],z:inLot(l,0,-l.d/2-17)[1]})
 for(const f of farm){
  if(campgrounds.some(c=>Math.hypot(c[1]-f.x,c[2]-f.z)<45)||PLOT_SPOTS.some(p=>Math.hypot(p[0]-f.x,p[1]-f.z)<30)||homes.some(h=>Math.hypot(h.spots[0][0]-f.x,h.spots[0][1]-f.z)<28))continue
  const kind:Kind=n%3===1?'sheep':'cow';if(herd({...f,kind},kind==='sheep'?9:6,kind==='sheep'?17:21))n++
 }
 for(const w of wild)herd(w,4,14)
 return homes
}
