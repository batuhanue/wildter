import type {Block,Surface} from './world.ts'

// Metres, north along +Z. Browser and tile worker explicitly opt into the same map.
export let valley=false
export function useValley(value:boolean){valley=value}
const clamp=(t:number)=>Math.min(1,Math.max(0,t))
function smooth(t:number){t=clamp(t);return t*t*(3-2*t)}
export const villageX=(z:number)=>z<0?0:7*Math.sin(z/23)**2
export function distances(x:number,z:number){
 const a=Math.abs(x)-76,b=Math.abs(z)-78
 const ring=Math.abs(Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(0,Math.max(a,b))-30)
 const spine=Math.hypot(x-villageX(z),Math.max(0,Math.abs(z)-108))
 const shore=Math.hypot(Math.max(0,-x,x-106),z+3+5*Math.sin(x/21))
 const farm=Math.hypot(Math.max(0,-106-x,x),z+44+3*Math.sin(x/16))
 return {ring,spine,shore,farm,min:Math.min(ring,spine,shore,farm)}
}
export const waterDist=(x:number,z:number)=>Math.hypot((x-55)/33,(z-46)/38)
function natural(x:number,z:number){
 const r=waterDist(x,z)
 const edge=28*smooth((Math.max(Math.abs(x),Math.abs(z))-117)/31)
 const west=smooth((-x-19)/57)
 const north=smooth((z-52)/65)
 const land=1.25+west*(6+3*Math.sin(z/26)+1.6*Math.cos(x/12))+
  north*(7+3*Math.sin(x/28))+edge+
  13*Math.exp(-(((x+62)/24)**2+((z-34)/27)**2))+
  5*smooth((x-85)/32)*Math.sin(z/38)**2
 return land-5.8*(1-smooth((r-.64)/.52))
}
// Level building lots, feather the perimeter back into the sampled terrain.
export function valleyHeight(x:number,z:number){
 const terrain=natural(x,z)
 for(const [id,cx,cz,w,,d,q] of lots){
  const outer=Math.max(Math.abs(x-cx)-(Math.abs(q)===1?d:w)/2,Math.abs(z-cz)-(Math.abs(q)===1?w:d)/2)
  if(outer>=4)continue
  const flat=natural(cx,cz)
  return flat+(terrain-flat)*smooth((outer-.8)/3.2)
 }
 return terrain
}
export function valleySurface(x:number,z:number):Surface{
 const d=distances(x,z)
 if(waterDist(x,z)<.915)return 'water'
 if(d.spine<4.4)return z<0?'asphalt':z<63?'gravel':'dirt'
 if(d.farm<3.2||d.shore<3.4)return 'gravel'
 if(d.ring<3.7)return z< -85?'asphalt':x< -70&&z>0&&z<38?'mud':z>80?'rock':'dirt'
 if(waterDist(x,z)<.95)return 'mud'
 if(Math.max(Math.abs(x),Math.abs(z))>128)return 'rock'
 return 'grass'
}
export type Site={id:string,x:number,y:number,z:number,yaw:number,w:number,h:number,d:number,solid?:Block}
const lots:[string,number,number,number,number,number,number][]=[
 ['gas_station',-15,-79,15,6,11,1],['garage',14,-72,11,6,10,-1],
 ['stone_house',-13,-60,9,7,9,1],['balcony_townhouse',13,-54,8,9,8,-1],
 ['bakery_shop',-12,-31,9,7,9,1],['two_story_house',13,-33,9,8,10,-1],
 ['cottage',-13,-14,9,7,9,1],['church',-17,7,10,13,13,1],
 ['stone_house',18,-19,9,7,9,-1],['barn',-39,-59,11,8,15,0],
 ['wooden_cabin',-56,-29,8,6,10,2],['cottage',-32,-30,8,6,9,2],
 ['wooden_cabin',50,5,8,6,8,2],['wooden_cabin',88,14,8,6,8,1],
 ['barn',-12,87,11,8,15,1],['wooden_cabin',-88,69,8,6,9,-1]
]
export function populate(rng:()=>number){
 const sites:Site[]=[],blocks:Block[]=[]
 function add(id:string,x:number,z:number,w:number,h:number,d:number,yaw:number,kind?:Block['kind'],sink=.06){
  const y=valleyHeight(x,z)-sink
  const s:Site={id,x,y,z,w,h,d,yaw}
  if(kind){
   const side=Math.abs(Math.sin(yaw))>.7,tree=kind==='tree'
   const width=tree?Math.max(.32,h*.047):(side?d:w)*.88
   const depth=tree?width:(side?w:d)*.88
   const bh=tree?h*.65:h*.91
   const b={x,z,y:y+bh/2,w:width,h:bh,d:depth,kind}
   blocks.push(b);s.solid=b
  }
  sites.push(s)
 }
 for(const [id,x,z,w,h,d,q] of lots)add(id,x,z,w,h,d,q*Math.PI/2,'station',.12)
 for(const [x,z] of [[8,-84],[-9,-69],[10,-43],[-9,-22],[-10,-4],[13,-9],[17,6],[-22,-47]]){
  if(distances(x,z).min>6)add('birch_tree',x,z,4.1,8.6,4.1,rng()*6.28,'tree',.25)
 }
 const species=['pine_tree','tall_pine','birch_tree','oak_tree']
 for(let i=0;i<1750&&blocks.length<400;i++){
  const x=rng()*254-127,z=rng()*254-127
  const road=distances(x,z).min,r=waterDist(x,z)
  if(r<1||road<6||Math.abs(x)<28&&z<10&&rng()<.84)continue
  const rock=rng()<.19
  const id=rock?(rng()<.45?'flat_rock':'mossy_rock'):species[(x<-38||z>68)?Math.floor(rng()*2):Math.floor(rng()*4)]
  const h=rock?.65+rng()*1.55:(id==='tall_pine'?13:7)+rng()*4
  const w=rock?h*1.7:id==='oak_tree'?h*.88:h*.45
  if(blocks.some(b=>Math.abs(x-b.x)<b.w/2+w*.52+1&&Math.abs(z-b.z)<b.d/2+w*.52+1))continue
  add(id,x,z,w,h,w,rng()*6.28,rock?'rock':'tree',rock?.28:.32)
 }
 for(let i=0;i<1150;i++){
  const x=rng()*235-117,z=rng()*235-117,r=waterDist(x,z)
  const road=distances(x,z).min
  if(r<.90||road<4.9||road>23&&r>1.1)continue
  if(blocks.some(b=>Math.abs(x-b.x)<b.w/2+1.8&&Math.abs(z-b.z)<b.d/2+1.8))continue
  const id=r<.94?'cattail_reeds':['fern_plant','flower_grass','berry_bush','tree_stump','fallen_log'][Math.floor(rng()*5)]
  const log=id==='fallen_log',stump=id==='tree_stump'
  const h=(id==='cattail_reeds'?1.55:id==='berry_bush'?1:.56)*(.7+.6*rng())
  if((log||stump)&&road<7)continue
  add(id,x,z,log?3:h*1.35,h,log?.55:h*1.35,log?0:rng()*6.28,log||stump?'rock':undefined)
 }
 for(let i=0;i<55;i++){
  const angle=6.283*i/55
  add('cattail_reeds',55+30.2*Math.sin(angle),46+34.8*Math.cos(angle),1,1.1+rng()*.65,1,angle)
 }
 // Meadow and forest-floor undergrowth away from the roads. Drawn only, no colliders.
 for(let i=0;i<900;i++){
  const x=rng()*250-125,z=rng()*250-125
  if(waterDist(x,z)<1.05||distances(x,z).min<6||valleySurface(x,z)!=='grass')continue
  if(blocks.some(b=>Math.abs(x-b.x)<b.w/2+1.2&&Math.abs(z-b.z)<b.d/2+1.2))continue
  const id=['fern_plant','fern_plant','flower_grass','berry_bush'][Math.floor(rng()*4)]
  const h=(id==='berry_bush'?.95:id==='fern_plant'?.7:.55)*(.7+.6*rng())
  add(id,x,z,h*1.35,h,h*1.35,rng()*6.28)
 }
 return {blocks,sites}
}
