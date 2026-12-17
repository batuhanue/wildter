export const SIZE=300;
export const roadX=(z:number)=> 8*Math.sin(z/29)+4*Math.sin(z/12);
export function height(x:number,z:number) {
 const hill= 0.8*Math.sin(x/17)*Math.cos(z/21)+ 2*Math.sin(z/47)+ 1.2*Math.cos(x/26);
 const mountain= 17*Math.exp(-((x+99)**2/1900+(z-83)**2/3200)) + 25*Math.exp(-((x-117)**2/1550+(z+104)**2/2900)) + 11*Math.exp(-((x+115)**2/2000+(z+105)**2/1200));
 const lake= -4.8*Math.exp(-((x-65)**2/920+(z-55)**2/1530));
 const road=Math.exp(-(((x-roadX(z))/5.5)**4));
 return (hill+mountain+lake)*(1-.7*road)+.7*road*Math.sin(z/27);
}
export type Surface='asphalt'|'gravel'|'dirt'|'mud'|'rock'|'grass'|'water';
export function surfaceAt(x:number,z:number):Surface {
 if(height(x,z)<-1.8&&x>33&&z>15) return 'water';
 if(Math.abs(x-roadX(z))<4.3) return z<-23?'asphalt':z<16?'gravel':'dirt';
 if(x>15&&x<47&&z>-14&&z<28) return 'mud';
 if(x<-35&&z>30&&z<108) return 'rock';
 return 'grass';
}
export const surfaces={asphalt:{label:'Asfalt',grip:2.8,drag:0.012,color:0x646a70},gravel:{label:'Çakıl',grip:1.8,drag:0.04,color:0xbbbab2},dirt:{label:'Toprak yol',grip:1.6,drag:.06,color:0xa39c90},mud:{label:'Çamur',grip:.55,drag:.26,color:0x806d61},rock:{label:'Kayalık',grip:1.5,drag:.05,color:0x8d908c},grass:{label:'Çayır',grip:1.2,drag:.075,color:0x9ba69e},water:{label:'Sığ su',grip:.6,drag:.32,color:0x7994a1}};
export const seedRandom=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};

import {config} from './simulation/core.ts'
export type Block={kind:'tree'|'rock'|'station'|'sign',x:number,y:number,z:number,w:number,h:number,d:number}
export function buildWorld(){
 const n=config.grid,verts:number[]=[],idx:number[]=[],blocks:Block[]=[]
 for(let iz=0;iz<=n;iz++)for(let ix=0;ix<=n;ix++){
  const x=(ix/n-.5)*SIZE,z=(iz/n-.5)*SIZE
  verts.push(x,height(x,z),z)
 }
 for(let iz=0;iz<n;iz++)for(let ix=0;ix<n;ix++){
  const a=iz*(n+1)+ix,b=a+1,c=a+n+1,d=c+1
  idx.push(a,c,b,b,c,d)
 }
 const rng=seedRandom(config.seed)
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
  if(surfaceAt(x,z)!=='grass'||Math.abs(x-roadX(z))<10||Math.hypot(x-65,z-55)<44||Math.hypot(x+3,z+55)<20||x>13&&x<53&&z>-20&&z<35)continue
  const k=.7+rng()*1.25
  if(place('tree',x,z,.42*k,6*k,.42*k))count++
 }
 return {verts:new Float32Array(verts),idx:new Uint32Array(idx),blocks}
}

