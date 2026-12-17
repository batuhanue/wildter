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
export const surfaces={asphalt:{label:'Asfalt',grip:2.8,drag:0.012,color:0x777b73},gravel:{label:'Çakıl',grip:1.8,drag:0.04,color:0xc4b490},dirt:{label:'Toprak yol',grip:1.6,drag:.06,color:0xb6a17a},mud:{label:'Çamur',grip:.55,drag:.26,color:0x735943},rock:{label:'Kayalık',grip:1.5,drag:.05,color:0x8d9081},grass:{label:'Çayır',grip:1.2,drag:.075,color:0x859b65},water:{label:'Sığ su',grip:.6,drag:.32,color:0x628d87}};
export const seedRandom=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
