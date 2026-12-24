import {valley,valleyHeight,valleySurface,villageX,populate,SIZE,GRID,type Site} from './valley.ts'
import type {Sight} from './sights.ts'
import type {Pole,TownSign,Beacon,Stop} from './valleyProps.ts'
import type {Home} from './simulation/herds.ts'
import type {Service} from './townPlans.ts'
export {SIZE,GRID}
export const roadX=(z:number)=> valley?villageX(z):8*Math.sin(z/29)+4*Math.sin(z/12);
export const lanes=['Asfalt','Çakıl','Toprak','Çamur','10°','20°','30°','Sol teker','Sağ teker','Yanal','Hendek','Kaya','Duvar','Kutu','Devrilme']
export const laneX=(i:number)=>30+i*7.5
const lane=(x:number)=>Math.round((x-30)/7.5)
function course(x:number,z:number){
 const i=lane(x),dx=x-laneX(i)
 if(i>=4&&i<=6){
  const rise=Math.max(0,Math.min(z+110,20,-55-z))
  return rise*Math.tan((i-3)*Math.PI/18)*Math.min(1,3.75-Math.abs(dx))
 }
 if(i===9){
  const k=Math.max(0,Math.min(1,(z+118)/12,(-55-z)/12))
  return (3.75-Math.abs(dx-1.9))*Math.min(1,3.75-Math.abs(dx))*k*Math.tan(17*Math.PI/180)
 }
 if(i===10&&Math.abs(z+100)<5)return -Math.min(1,(5-Math.abs(z+100))*.4)
 return 0
}
export function height(x:number,z:number) {
 if(valley)return valleyHeight(x,z)
 const hill= 0.8*Math.sin(x/17)*Math.cos(z/21)+ 2*Math.sin(z/47)+ 1.2*Math.cos(x/26);
 const mountain= 17*Math.exp(-((x+99)**2/1900+(z-83)**2/3200)) + 25*Math.exp(-((x-117)**2/1550+(z+104)**2/2900)) + 11*Math.exp(-((x+115)**2/2000+(z+105)**2/1200));
 const lake= -4.8*Math.exp(-((x-65)**2/920+(z-55)**2/1530));
 const road=Math.exp(-(((x-roadX(z))/5.5)**4));
 const natural=(hill+mountain+lake)*(1-.7*road)+.7*road*Math.sin(z/27)
 const t=Math.min(1,Math.max(0,Math.min(x-14,-30-z,150-x)/10))
 return natural*(1-t)+course(x,z)*t
}
export type Surface='asphalt'|'gravel'|'dirt'|'mud'|'rock'|'grass'|'water';
export function surfaceAt(x:number,z:number):Surface {
 if(valley)return valleySurface(x,z)
 if(x>=25&&x<=140&&z<=-45){
  const i=lane(x)
  return i===1?'gravel':i===2?'dirt':i===3?'mud':i===11?'rock':'asphalt'
 }
 if(height(x,z)<-1.8&&x>33&&z>15) return 'water';
 if(Math.abs(x-roadX(z))<4.3) return z<-23?'asphalt':z<16?'gravel':'dirt';
 if(x>15&&x<47&&z>-14&&z<28) return 'mud';
 if(x<-35&&z>30&&z<108) return 'rock';
 return 'grass';
}
export const surfaces={asphalt:{label:'Asfalt',grip:2.8,drag:0.012,soil:0,color:0x646a70},gravel:{label:'Çakıl',grip:1.8,drag:0.04,soil:0.35,color:0xbbbab2},dirt:{label:'Toprak yol',grip:1.75,drag:.06,soil:0.5,color:0xa39c90},mud:{label:'Çamur',grip:.68,drag:.18,soil:1,color:0x806d61},rock:{label:'Kayalık',grip:1.65,drag:.05,soil:0.1,color:0x8d908c},grass:{label:'Çayır',grip:1.5,drag:.075,soil:0.6,color:0x9ba69e},water:{label:'Sığ su',grip:.6,drag:.32,soil:0.8,color:0x7994a1}};
export const seedRandom=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};

import {config} from './simulation/core.ts'
export type Block={kind:'tree'|'rock'|'fixture'|'station'|'sign'|'bridge',x:number,y:number,z:number,w:number,h:number,d:number,
 // Turned walls: the real box. w and d above are then the box round it, square to the world.
 turn?:{w:number,d:number,yaw:number,tilt?:number},
 // One wall of a building one can enter; the first of them stands for the whole of it (`plot`) where only its outline counts.
 part?:true,plot?:Block}
export function buildWorld(){
 const n=GRID,verts=new Float32Array((n+1)**2*3),idx=new Uint32Array(n*n*6),blocks:Block[]=[]
 let v=0,q=0
 for(let iz=0;iz<=n;iz++)for(let ix=0;ix<=n;ix++){
  const x=(ix/n-.5)*SIZE,z=(iz/n-.5)*SIZE
  verts[v++]=x;verts[v++]=height(x,z);verts[v++]=z
 }
 for(let iz=0;iz<n;iz++)for(let ix=0;ix<n;ix++){
  const a=iz*(n+1)+ix,b=a+1,c=a+n+1,d=c+1
  idx[q++]=a;idx[q++]=c;idx[q++]=b;idx[q++]=b;idx[q++]=c;idx[q++]=d
 }
 const rng=seedRandom(config.seed)
 if(valley)return {verts,idx,...populate(rng)}
 function place(kind:Block['kind'],x:number,z:number,w:number,h:number,d:number){
  if(blocks.some(b=>Math.abs(b.x-x)<(b.w+w)/2+.5&&Math.abs(b.z-z)<(b.d+d)/2+.5))return false
  blocks.push({kind,x,z,w,h,d,y:height(x,z)+h/2-.15})
  return true
 }
 place('station',-15,-54,5,3.4,4.2)
 for(const z of [-40,5,37])place('sign',roadX(z)+(z===37?-7:6),z,.2,2,.2)
 for(let i=0,count=0;i<500&&count<49;i++){
  const x=-39-rng()*48,z=29+rng()*81,r=.35+rng()*1.55
  if(place('rock',x,z,r*1.6,r*1.2,r*1.8))count++
 }
 for(let i=0,count=0;i<2800&&count<540;i++){
  const x=(rng()-.5)*290,z=(rng()-.5)*290
  if((x>20&&z< -40)||surfaceAt(x,z)!=='grass'||Math.abs(x-roadX(z))<10||Math.hypot(x-65,z-55)<44||Math.hypot(x+3,z+55)<20||x>13&&x<53&&z>-20&&z<35)continue
  const k=.7+rng()*1.25
  if(place('tree',x,z,.42*k,6*k,.42*k))count++
 }
 // Approach deck ends under the right wheels. A 6 m drop allows a natural overturn.
 blocks.push({kind:'fixture',x:135,y:3,z:-121,w:6,h:6,d:42})
 blocks.push({kind:'fixture',x:136.65,y:3,z:-80,w:2.7,h:6,d:40})
 for(const i of [7,8]){
  const x=laneX(i)+(i===7?.81:-.81)
  for(let j=0;j<6;j++){
   const h=.055*(j+1)
   blocks.push({kind:'fixture',x,y:h/2,z:-121+j*.35,w:.78,h,d:.35})
  }
  blocks.push({kind:'fixture',x,y:.165,z:-118.2,w:.78,h:.33,d:1.75})
 }
 for(let j=0;j<5;j++){
  const h=.1+j*.054
  blocks.push({kind:'fixture',x:laneX(11)+Math.sin(j),y:h/2,z:-117+3*j,w:1.5,h,d:1.4})
 }
 blocks.push({kind:'fixture',x:laneX(12),y:1,z:-116,w:5,h:2,d:.5})
 return {verts,idx,blocks,sites:[] as Site[],lines:[] as Pole[][],signs:[] as TownSign[],beacons:[] as Beacon[],yards:[] as Stop[],depots:[] as Stop[],services:[] as Service[],missed:[] as string[],herds:[] as Home[],sights:[] as Sight[],shops:[] as Stop[]}
}

