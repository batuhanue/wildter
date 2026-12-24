import type {Block,Surface} from './world.ts'
import {placeProps,furnish,PROP_SIZE,PLANTED,sizeOf,type PropApi,type PropId} from './valleyProps.ts'
import {BUILDINGS,PARTS,PLOT_SPOTS,towns,type Building} from './townPlans.ts'
import {GATE,RUN,WALLS,BOX,leafSite,spot as onBarn} from './simulation/barn.ts'
import {SIGHTS,type Sight} from './sights.ts'
import {pastures} from './pastures.ts'
import {townMaps,grownMaps,era,areas,frame,mapOf,mapped,areaAt,inPolygon,spits,type TownMap,type XY,type RoadKind,type AreaKind} from './townMaps.ts'
export type {RoadKind} from './townMaps.ts'
import {grown,HILLS,RENEW,type Spit} from './villages.ts'

// Çamlıgöl region: a 2.88 × 2.88 km open map. Metres, north along +Z, origin at the old village.
// Browser, tile worker and tests opt into it with useValley(true); the physics lab keeps 300 m.
export let valley=false
export let SIZE=300,GRID=180
export function useValley(value:boolean){valley=value;SIZE=value?HALF*2:300;GRID=value?1152:180}
// Half the valley's side. Fixed, because roads and heights are built before useValley() runs.
const HALF=1440

const clamp=(t:number,a=0,b=1)=>t<a?a:t>b?b:t
function smooth(t:number){t=clamp(t);return t*t*(3-2*t)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

// --- Deterministic value noise -------------------------------------------------------------
function hash(i:number,j:number){
 let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0
 h=Math.imul(h^h>>>13,1274126177)
 return ((h^h>>>16)>>>0)/4294967296
}
function noise(x:number,z:number){
 const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz)
 const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1)
 return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v
}
export function fbm(x:number,z:number,octaves=4){
 let s=0,a=.5,t=0
 for(let o=0;o<octaves;o++){s+=a*noise(x,z);t+=a;x=x*2.03+17.1;z=z*2.03-9.7;a*=.5}
 return s/t
}
function ridged(x:number,z:number,octaves=4){
 let s=0,a=.5,t=0,w=1
 for(let o=0;o<octaves;o++){
  const r=1-Math.abs(2*noise(x,z)-1),k=r*r*w
  s+=a*k;t+=a;w=clamp(k*1.6);x=x*2.07+5.3;z=z*2.07+31.9;a*=.5
 }
 return s/t
}

// --- Water ----------------------------------------------------------------------------------
// Still water: ellipses with a fixed level. The river follows riverZ(x) and falls to the east.
export const lakes=[
 {name:'Çamlıgöl',x:55,z:46,rx:33,rz:38,level:-1.35,depth:3.2},
 {name:'Dağ gölü',x:-70,z:655,rx:72,rz:48,level:0,depth:3.5},
 {name:'Turna gölü',x:985,z:160,rx:78,rz:104,level:13,depth:3.4},
 {name:'Bataklık',x:-650,z:-760,rx:95,rz:62,level:0,depth:.9},
 {name:'Bataklık',x:-545,z:-835,rx:42,rz:30,level:0,depth:.7},
 {name:'Bataklık',x:-760,z:-690,rx:38,rz:26,level:0,depth:.7}
]
export const riverZ=(x:number)=>{
 const z=-545+70*Math.sin(x/190)+24*Math.sin(x/67+1.3)
 // A calm straight reach past Nehirköy.
 return x>240&&x<620?mix(z,-468,smooth((x-240)/70)*(1-smooth((x-480)/140))):z
}
export const riverLevel=(x:number)=>5.2-x*.0032
export const RIVER={half:9,depth:1.1}
export const waterDist=(x:number,z:number)=>Math.hypot((x-55)/33,(z-46)/38)

// Single dedicated alpine snow region on the high north-west mountain massif (~5% of the map).
// Everywhere outside this ellipse (r >= 1.05) snow is strictly 0.
export const SNOW={x:-360,z:680,rx:380,rz:265}
export function snowAt(x:number,z:number){
 if(!valley)return 0
 const r=Math.hypot((x-SNOW.x)/SNOW.rx,(z-SNOW.z)/SNOW.rz)
 if(r>=1.05)return 0
 const n=fbm(x/55+7.3,z/55-4.1,3)-.5
 const h=valleyHeight(x,z)
 const elev=smooth((h-16)/22)
 return clamp((1-smooth((r-.58+.18*n)/.44))*(.35+.65*elev))
}


// --- Roads ---------------------------------------------------------------------------------
export type Road={id:string,kind:RoadKind,width:number,x:Float32Array,z:Float32Array,s:Float32Array,h:Float32Array,length:number,/** How much of `h` the towns' hills have added since the first valley. */lift?:Float32Array}
type RoadDef=[string,RoadKind,number,XY[]]
// Through roads of the towns come from their plans; the country roads below tie into their ends.
const through=(name:string,back=false):XY[]=>{const m=mapOf(name),f=frame(m),p=m.main.pts.map(([x,y])=>f.at(x,y));return back?p.reverse():p}
// A bent spline needs even spacing: two points straight past the plan's edge lead each road out of town.
const past=([ax,az]:XY,[bx,bz]:XY):XY[]=>{const l=Math.hypot(bx-ax,bz-az);return [11,34].map(d=>[bx+(bx-ax)/l*d,bz+(bz-az)/l*d])}
const pass=(name:string,back=false):XY[]=>{const p=through(name,back),n=p.length;return [...past(p[1],p[0]).reverse(),...p,...past(p[n-2],p[n-1])]}
/** Start of a country road at one end of a town's street (0 first, 1 last point). */
const lead=(name:string,at:0|1):XY[]=>{const p=through(name,at===0),n=p.length;return [p[n-1],...past(p[n-2],p[n-1])]}
const spot=(name:string,x:number,y:number)=>frame(mapOf(name)).at(x,y)
const own=(name:string):RoadDef=>{const m=mapOf(name).main;return [m.id,m.kind,m.width,through(name)]}
const village=through('Çamlıgöl')
/** Centre line of the start town's main street. */
export const villageX=(z:number)=>{
 const p=[[-8,-190],[-17,-125],...village,[7,108]]
 let i=0;while(i<p.length-2&&p[i+1][1]<z)i++
 const [[ax,az],[bx,bz]]=[p[i],p[i+1]]
 return ax+(bx-ax)*clamp((z-az)/(bz-az))
}
const end=<T>(a:T[])=>a[a.length-1]
const defs:RoadDef[]=[
 // Main asphalt road: south edge → Güney Geçit → the start town → its north end.
 ['ana-yol','asphalt',8.4,[[-60,-1425],[-105,-1300],[-90,-1180],[-60,-985],[-40,-830],...pass('Güney Geçit',true),[14,-540],[18,-470],[8,-300],[-8,-190],[-17,-125],...village,[7,108]]],
 // East highway through Kayalı and Doğanlı.
 ['dogu-yolu','asphalt',8,[[villageX(-104),-104],[30,-108],[90,-106],[150,-100],[270,-120],[400,-170],...pass('Kayalı',true),[820,-420],[985,-452],...pass('Doğanlı',true),[1425,-370]]],
 own('Çiftlikköy'),own('Ova'),own('Nehirköy'),own('Gölbaşı'),own('Kuzey Yayla'),
 ['ciftlik','gravel',6.6,[[villageX(-44),-44],[-60,-48],[-150,-52],[-260,-35],...lead('Çiftlikköy',0).reverse()]],
 ['ciftlik-bati','gravel',6.6,[...lead('Çiftlikköy',1),[-590,55],[-640,110],[-720,190]]],
 ['cg-dogu','asphalt',8,[]],
 ['gol-kiyisi','gravel',6.6,[spot('Çamlıgöl',1254,592),[130,-14],[175,15],[215,80],[230,190],[190,290],[110,350],[40,372],[-20,350],[-52,318]]],
 ['kuzey-patika','dirt',6,[[7,108],[0,170],[-25,250],[-68,290],[-91,321],end(through('Kuzey Yayla'))]],
 ['kuzey-cikis','dirt',6,[through('Kuzey Yayla')[0],[-90,517],[-94,536],[-88,558],[-72,580],[-46,592],[-20,599],[-5,615]]],
 ['dag-gecidi','rock',5.4,[[-5,615],[60,690],[150,745],[280,790],[400,790],[500,740],[570,670],[600,600]]],
 ['ky-kuzey','asphalt',7.4,[]],
 ['tas-ocagi','gravel',6.4,[spot('Kayalı',1254,612),[625,-190],[660,-120],[670,-20],[650,110],[630,260],[615,420],[600,600]]],
 ['kizak-yolu','mud',5.6,[[-340,-4],[-420,-110],[-470,-210],[-560,-320],[-640,-450],[-690,-580],[-700,-650]]],
 ['gg-kuzeydogu','dirt',3.8,[]],['gg-halka','dirt',3.8,[]],
 ['orman-kestirme','mud',5.4,[[-470,-210],[-380,-330],[-300,-440],[-220,-560],[-140,-610],spot('Güney Geçit',1254,50)]],
 ['bataklik','mud',5.6,[[-700,-650],[-770,-740],[-740,-850],[-640,-905],[-500,-905],[-370,-860],[-240,-804],[-136,-744],spot('Güney Geçit',1140,935)]],
 ['ova-yolu','dirt',6,[[400,-170],[425,-95],[446,-60],...lead('Ova',0).reverse()]],
 ['ova-kuzey','dirt',6,[...lead('Ova',1),[425,230],[320,300],[230,190]]],
 ['ov-kuzeybati','asphalt',6,[]],['ov-guney','asphalt',6.4,[]],
 ['ova-dogu','dirt',5.2,[spot('Ova',0,262),[560,-6],[669,-20]]],
 ['ova-gol','dirt',5.2,[spot('Ova',1100,1254),[300,168],[230,190]]],
 ['nehir-yolu','dirt',6,[[18,-470],[120,-470],[200,-476],...lead('Nehirköy',1).reverse()]],
 ['nehir-dogu','dirt',6,[...lead('Nehirköy',0),[474,-326],[504,-318],[540,-345],[575,-420],[640,-500],[760,-545],[860,-520],[900,-441]]],
 ['bati-sirt','rock',5.4,[[-720,190],[-760,320],[-700,450],[-560,560],[-400,600],[-260,560],[-180,480],spot('Kuzey Yayla',640,0)]],
 ['nehir-gecidi','gravel',6.4,[[222,-523],[270,-520],spot('Nehirköy',1240,912),spot('Nehirköy',1175,1010),spot('Nehirköy',1120,1130),spot('Nehirköy',1092,1254),[347,-622],[338,-720],[345,-820],[360,-985],[430,-1110],[560,-1180],[740,-1190],[900,-1110],[1020,-980],[1085,-820],[1075,-640],[1062,-540],[1056,-440]]],
 // Outer ring: west plateau, southern link, highland basin and the eastern plain.
 ['bati-yolu','gravel',6.6,[[-720,190],[-885,149],[-936,109],[-1209,98],[-1092,-38],[-1230,-180]]],
 ['bati-patika','mud',5.6,[[-1230,-180],[-1177,-291],[-1117,-311],[-1070,-485],[-1145,-581],[-932,-819],[-770,-740]]],
 ['guney-bag','dirt',6,[[-90,-1180],[-230,-1170],[-380,-1130],[-510,-1070],[-600,-990],[-640,-905]]],
 ['kuzey-yolu','gravel',6.4,[[280,790],[320,900],[300,1010],[220,1090],[90,1140],[-60,1150],[-210,1120]]],
 ['yayla-inisi','rock',5.4,[[-210,1120],[-299,1103],[-551,1159],[-727,916],[-695,756],[-776,550],[-700,450]]],
 ['dogu-cevre','dirt',6,[[220,1090],[271,1046],[736,1028],[802,851],[863,851],[927,624],[1060,580]]],
 ['turna-kuzey','gravel',6.6,[[1060,580],[1024,491],[1207,359],[1218,285],...lead('Gölbaşı',0).reverse()]],
 ['dg-kuzey','gravel',5,[]],
 ['turna-yolu','gravel',6.6,[...lead('Gölbaşı',1),[1075,0],[1041,-107],[1085,-250],spot('Doğanlı',620,0)]],
 ['dg-dere','dirt',3.6,[]],
 ['dg-bag','dirt',4,[spot('Doğanlı',1254,925),[1120,-548],[1064,-556]]]
]
// Streets keep the place reserved for them above (a road pins its ends to earlier ones), or follow last.
export type Bridge={road:string,style:'stone'|'wood',s0:number,s1:number,x:number,z:number,yaw:number,y:number,bed:number,w:number,length:number}
const bridged=new Map<string,'stone'|'wood'>()
for(const m of townMaps)for(const st of m.streets){
 const pts=st.pts.map(([x,y])=>frame(m).at(x,y)),held=defs.find(d=>d[0]===st.id)
 if(held)held[3]=pts;else defs.push([st.id,st.kind,st.width,pts])
 if(st.bridge)bridged.set(st.id,st.bridge)
}

// The towns' later streets (villages.ts) come last: nothing before them knows of them.
const FIRST=defs.length
for(const m of grownMaps)for(const st of m.streets)defs.push([st.id,st.kind,st.width,st.pts.map(([x,y])=>frame(m).at(x,y))])
// Three tracks that used to stop a stone's throw from the next road now reach it, and close loops: the lake shore round to
// Kuzey Yayla, the southern river track to the bridge road and to the highway.
const LINKS:RoadDef[]=[
 ['bag-gol','gravel',6,[[-52,318],[-60,325],[-68,335],[-74,347]]],
 ['bag-nehir','gravel',6,[[222,-523],[212,-510],[207,-492],[209,-474]]],
 ['bag-dogu','gravel',6,[[1056,-440],[1050,-433],[1041,-424]]]
]
defs.push(...LINKS)

function catmull(points:[number,number][],step=2){
 const out:[number,number][]=[]
 const P=(i:number)=>points[clamp(i,0,points.length-1)]
 for(let i=0;i<points.length-1;i++){
  const [a,b,c,d]=[P(i-1),P(i),P(i+1),P(i+2)]
  const n=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step))
  for(let k=0;k<n;k++){
   const t=k/n,t2=t*t,t3=t2*t
   const f=(p:number,q:number,r:number,s:number)=>.5*(2*q+(-p+r)*t+(2*p-5*q+4*r-s)*t2+(-p+3*q-3*r+s)*t3)
   out.push([f(a[0],b[0],c[0],d[0]),f(a[1],b[1],c[1],d[1])])
  }
 }
 out.push(points[points.length-1])
 return out
}

// --- Natural terrain ------------------------------------------------------------------------
// The old valley floor around the village and lake, as it was on the 300 m map.
function center(x:number,z:number){
 const west=smooth((-x-19)/57),north=smooth((z-52)/65)
 return 1.25+west*(6+3*Math.sin(z/26)+1.6*Math.cos(x/12))+north*(7+3*Math.sin(x/28))+
  13*Math.exp(-(((x+62)/24)**2+((z-34)/27)**2))+5*smooth((x-85)/32)*Math.sin(z/38)**2
}
function wild(x:number,z:number){
 // Domain warp keeps the hills from lining up with the noise grid.
 const wx=x+(fbm(x/700+9,z/700,2)-.5)*260,wz=z+(fbm(x/700,z/700+4,2)-.5)*260
 const hills=(fbm(wx/420+3.1,wz/420-7.7,4)-.45)*72
 const knolls=(ridged(wx/170-2,wz/170+6,3)-.35)*26
 const detail=(fbm(x/45,z/45,3)-.5)*6
 const ridge=ridged(x/250+11,z/250+4,5)
 const north=smooth((z-260)/420),west=smooth((-x-260)/380)*(1-.5*north)
 const plain=smooth((x-240)/200)*(1-smooth((z-230)/220))*(1-smooth((-z-420)/120))
 const rim=smooth((Math.max(Math.abs(x),Math.abs(z))-HALF+160)/130)
 let h=10+hills*(1-.6*plain)+knolls*(1-.7*plain)+detail*(1-.5*plain)
 // Beyond the snow massif the ground falls to a highland basin with its own town.
 h+=north*(12+Math.pow(ridge,1.5)*78)*(1-.68*smooth((z-840)/210))+west*(6+ridge*30)+rim*(26+ridge*34)
 // Quarry bowl and the stepped rocky ground around it.
 const q=Math.hypot(x-600,z-600)*(1+.25*Math.sin(Math.atan2(z-600,x-600)*3))
 h-=9*Math.exp(-((q/70)**2))
 // Swamp basin in the south-west.
 const swamp=Math.exp(-(((x+640)/270)**2+((z+780)/190)**2))
 h=mix(h,1.2+detail*.12,clamp(swamp*1.3))
 // River valley: a broad trough; the channel itself is cut in natural().
 const dz=Math.abs(z-riverZ(x)),lv=riverLevel(x)
 return mix(h,lv+2.5+detail*.2,Math.exp(-((dz/150)**2))*.85)
}
function country(x:number,z:number){
 const c=1-smooth((Math.hypot(x,z-10)-150)/130)
 return c>=1?center(x,z):c<=0?wild(x,z):mix(wild(x,z),center(x,z),c)
}
// Town ground: the country's own fall, straightened to a gentle plane so streets and yards lie flat.
type Ground={x:number,z:number,h:number,a:number,b:number}
const grounds=new Map<string,Ground>()
for(const m of townMaps){
 let n=0,h=0,a=0,b=0,q=0
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const y=country(m.x+i*22,m.z+j*22);n++;h+=y;a+=y*i*22;b+=y*j*22;q+=(i*22)**2}
 const l=Math.max(1,Math.hypot(a/q,b/q)/m.slope)
 grounds.set(m.name,{x:m.x,z:m.z,h:m.level??h/n,a:a/q/l,b:b/q/l})
}
// Hills under the towns on a slope (villages.ts): added to the finished ground, so the first valley does not know of them.
const rises=Object.entries(HILLS).flatMap(([name,list])=>{const m=mapOf(name);return list.map(([px,py,r,h])=>{const [x,z]=frame(m).at(px,py);return {x,z,r:r*m.k,h}})})
export function relief(x:number,z:number){
 let h=0
 for(const q of rises){const dx=x-q.x,dz=z-q.z,d2=dx*dx+dz*dz;if(d2<q.r*q.r)h+=q.h*(1-smooth(Math.sqrt(d2)/q.r))}
 return h
}
function settled(x:number,z:number){
 let h=country(x,z)
 for(const g of grounds.values()){
  const dx=x-g.x,dz=z-g.z,d2=dx*dx+dz*dz
  if(d2>148*148)continue
  const plane=g.h+g.a*dx+g.b*dz
  h=mix(h,plane+(h-plane)*.1,1-smooth((Math.sqrt(d2)-84)/62))
 }
 return era.first?h:h+relief(x,z)
}
era.first=true
// The harbour lake of Kayalı lies two metres under its square.
lakes.push({name:'Kayalı gölü',...(([x,z])=>({x,z}))(spot('Kayalı',130,1130)),rx:52,rz:52,level:grounds.get('Kayalı')!.h-1.7,depth:3.2})
// Village streams: a bed that only ever falls, ending in a small reedy pool.
export type Stream={x:Float32Array,z:Float32Array,level:Float32Array,half:number}
export const streams:Stream[]=townMaps.filter(m=>m.stream).map(m=>{
 let p=catmull(m.stream!.pts.map(([x,y])=>frame(m).at(x,y)))
 if(settled(...p[0])<settled(...end(p)))p=p.reverse()
 const level=new Float32Array(p.length)
 p.forEach(([x,z],i)=>{level[i]=Math.min(settled(x,z)-.7,i?level[i-1]-.004:1e9)})
 const [x,z]=end(p)
 lakes.push({name:m.name+' göleti',x,z,rx:11,rz:9,level:level[p.length-1],depth:1})
 return {x:Float32Array.from(p,q=>q[0]),z:Float32Array.from(p,q=>q[1]),level,half:m.stream!.half}
})
// The brook that feeds Çamlıgöl: from a spring under the western heights down the hollow north of the camp. Its last metres
// lie level with the lake it runs into. It came to the map later: everything is planted as if it were not there (`undug`),
// then what stands in its way goes, so no tree elsewhere has moved.
let undug=false,late:Stream|undefined
{
 const bowl=(x:number,z:number)=>{const s=waterDist(x,z);return settled(x,z)-(s<1.16?5.8*(1-smooth((s-.64)/.52)):0)}
 const p=catmull([[153,233],[148,212],[141,193],[143,172],[133,155],[127,137],[114,124],[108,108],[98,98],[92,84],[83,75],[74,68]]),level=new Float32Array(p.length)
 const [ex,ez]=end(p)
 p.forEach(([x,z],i)=>{level[i]=Math.max(lakes[0].level,Math.min(bowl(x,z)-.45,lakes[0].level+.17*Math.hypot(x-ex,z-ez),i?level[i-1]-.004:1e9))})
 streams.push(late={x:Float32Array.from(p,q=>q[0]),z:Float32Array.from(p,q=>q[1]),level,half:2.2})
}
era.first=false
const SCELL=40,streamCells=new Map<number,[Stream,number][]>()
for(const st of streams)for(let i=0;i<st.x.length;i++)for(let a=Math.floor((st.x[i]-12)/SCELL);a<=Math.floor((st.x[i]+12)/SCELL);a++)for(let b=Math.floor((st.z[i]-12)/SCELL);b<=Math.floor((st.z[i]+12)/SCELL);b++){
 const k=(a+100)*1000+b+100;if(!streamCells.has(k))streamCells.set(k,[]);streamCells.get(k)!.push([st,i])
}
/** Nearest stream within twelve metres: distance to its middle, water level, half width. */
export function nearStream(x:number,z:number){
 const list=streamCells.get((Math.floor(x/SCELL)+100)*1000+Math.floor(z/SCELL)+100)
 if(!list)return
 let d2=144,hit:[Stream,number]|undefined
 for(const e of list){if(undug&&e[0]===late)continue;const dx=x-e[0].x[e[1]],dz=z-e[0].z[e[1]],q=dx*dx+dz*dz;if(q<d2){d2=q;hit=e}}
 return hit&&{d:Math.sqrt(d2),level:hit[0].level[hit[1]],half:hit[0].half}
}
/** How far inside a spit a point lies, in metres; negative outside its edge. */
export function onSpit(q:Spit,x:number,z:number){
 const dx=q.x-x,dz=q.z-z,along=dx*Math.sin(q.yaw)+dz*Math.cos(q.yaw),off=Math.abs(dx*Math.cos(q.yaw)-dz*Math.sin(q.yaw))
 // A rounded head, then sides that open towards the shore.
 return along<q.tip?q.tip-Math.hypot(along-q.tip,off):Math.min(spitHalf(q,along)-off,q.length+12-along)
}
export const spitHalf=(q:Spit,along:number)=>mix(q.tip,q.base,clamp((along-q.tip)/(q.length-q.tip)))
/** Metres between the edge of a spit and the outer face of its quay. */
export const QUAY=2.8
export function natural(x:number,z:number){
 let h=settled(x,z)
 const shore=waterDist(x,z)
 if(shore<1.16)h-=5.8*(1-smooth((shore-.64)/.52))
 const dz=Math.abs(z-riverZ(x)),lv=riverLevel(x)
 if(dz<34)h=dz<RIVER.half?Math.min(h,lv-RIVER.depth*(1-(dz/RIVER.half)**2)):mix(lv+.35,h,smooth((dz-RIVER.half)/(34-RIVER.half)))
 for(const l of lakes){
  if(l.name==='Çamlıgöl'||Math.abs(x-l.x)>l.rx*1.6||Math.abs(z-l.z)>l.rz*1.6)continue
  const r=Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz)
  if(r>1.6)continue
  h=r<1?Math.min(h,l.level-l.depth*(1-r*r)):mix(l.level+.4,h,smooth((r-1)/(l.rx>30?.6:.35)))
 }
 if(!era.first)for(const q of spits)if(Math.abs(q.x-x)<120&&Math.abs(q.z-z)<120){
  const d=onSpit(q,x,z),l=lakes.find(l=>l.name===q.lake)!
  // Level to the edge; under the quay it drops to the bed.
  if(d>-6)h=Math.max(h,d>0?l.level+q.rise:l.level+q.rise+(q.rise+1.2)*d/QUAY)
 }
 const st=nearStream(x,z)
 if(st&&st.d<st.half+5)h=st.d<st.half?Math.min(h,st.level-.55*(1-(st.d/st.half)**2)):Math.min(h,mix(st.level+.2,h,smooth((st.d-st.half)/5)))
 return Math.min(h,92)
}

// Road centre lines with a smoothed height profile (cut and fill), indexed in a coarse grid.
export const roads:Road[]=[]
era.first=true
for(const [id,kind,width,pts] of defs)roads.push((()=>{
 if(roads.length===FIRST)era.first=false
 const p=catmull(pts),n=p.length
 const x=new Float32Array(n),z=new Float32Array(n),s=new Float32Array(n),raw=new Float32Array(n)
 for(let i=0;i<n;i++){x[i]=p[i][0];z[i]=p[i][1];s[i]=i?s[i-1]+Math.hypot(x[i]-x[i-1],z[i]-z[i-1]):0;raw[i]=natural(x[i],z[i])}
 // Moving average over ±24 m, twice: gentle grades, crests and dips stay.
 let h=raw
 for(let pass=0;pass<2;pass++){
  const out=new Float32Array(n)
  for(let i=0;i<n;i++){let t=0,c=0;for(let k=Math.max(0,i-12);k<=Math.min(n-1,i+12);k++){t+=h[k];c++}out[i]=t/c}
  h=out
 }
 // Junctions: an end that meets an earlier road takes that road's height, so the two
 // profiles agree where their carriageways overlap.
 const pin=new Map<number,number>()
 for(const i of [0,n-1])for(const o of roads){
  let best=1e9,bh=0
  for(let k=0;k<o.x.length;k++){const d=Math.hypot(o.x[k]-x[i],o.z[k]-z[i]);if(d<best){best=d;bh=o.h[k]+(!era.first&&roads.indexOf(o)<FIRST?relief(o.x[k],o.z[k]):0)}}
  if(best<o.width){pin.set(i,bh);break}
 }
 for(const [i,v] of pin){
  // Ease the pinned height in over the first/last 60 m.
  const delta=v-h[i]
  for(let k=0;k<n;k++){const d=Math.abs(s[k]-s[i]);if(d<60)h[k]+=delta*(1-smooth(d/60))}
 }
 // Grade limit, both directions: paved roads 14 %, tracks 24 %. Deeper cuts become banks.
 const g=kind==='asphalt'||kind==='cobble'?.14:kind==='gravel'?.18:.24
 // Never sit deep under water: fords stay shallow. The same grade then eases out of them.
 for(let i=0;i<n;i++)if(!pin.has(i)&&waterLevel(x[i],z[i])>-1e8)h[i]=Math.max(h[i],raw[i])
 // Averaging the highest and lowest profile that keep the grade shares cut and fill.
 const up=h.slice(),low=h.slice()
 for(let i=1;i<n;i++){const e=g*(s[i]-s[i-1]);up[i]=Math.max(up[i],up[i-1]-e);low[i]=Math.min(low[i],low[i-1]+e)}
 for(let i=n-2;i>=0;i--){const e=g*(s[i+1]-s[i]);up[i]=Math.max(up[i],up[i+1]-e);low[i]=Math.min(low[i],low[i+1]+e)}
 for(let i=0;i<n;i++)h[i]=(up[i]+low[i])/2
 // Pinned ends may have moved: ease the junction height back in over a length that keeps the grade.
 for(const [i,v] of pin){
  const delta=v-h[i],span=Math.max(40,Math.abs(delta)/.06)
  for(let k=0;k<n;k++){const d=Math.abs(s[k]-s[i]);if(d<span)h[k]+=delta*(1-smooth(d/span))}
 }
 return {id,kind,width,x,z,s,h,length:s[n-1]}
})())
era.first=false
/** The roads as they were before the towns grew. */
export const firstRoads=roads.slice(0,FIRST)
export const bridges:Bridge[]=[]
for(const r of roads){
 const style=bridged.get(r.id)
 if(!style)continue
 const over=[...r.x.keys()].filter(i=>waterLevel(r.x[i],r.z[i])>-1e8)
 if(!over.length)continue
 // One ground cell and a bit rests on the bank at each end, so no corner sags towards the bed.
 const pad=2.9,s0=r.s[over[0]]-pad,s1=r.s[end(over)]+pad
 let level=-1e9,bed=1e9
 for(const i of over){level=Math.max(level,waterLevel(r.x[i],r.z[i]));bed=Math.min(bed,natural(r.x[i],r.z[i]))}
 const y=Math.max(level+(style==='stone'?1.9:1),r.h[Math.max(0,over[0]-2)]-.4)
 for(let i=0;i<r.h.length;i++){
  // Level with the deck for a few metres, so the 2.5 m ground grid meets it without a step.
  const out=Math.max(s0-r.s[i],r.s[i]-s1)-3.6
  r.h[i]=out<=0?y:Math.max(Math.min(r.h[i],y+out*.14),y-out*.14)
 }
 // Streets that start or end at the bridgehead follow it up.
 for(const q of roads){
  if(q===r)continue
  for(const e of [0,q.x.length-1]){
   let i=0,best=25
   for(let k=0;k<r.x.length;k++){const d=(r.x[k]-q.x[e])**2+(r.z[k]-q.z[e])**2;if(d<best){best=d;i=k}}
   const lift=best<25?r.h[i]-q.h[e]:0,run=Math.abs(lift)/.1+4
   if(Math.abs(lift)>.02)for(let k=0;k<q.h.length;k++)q.h[k]+=lift*(1-smooth(Math.abs(q.s[k]-q.s[e])/run))
  }
 }
 const at=(s:number)=>{let i=0;while(i<r.s.length-2&&r.s[i+1]<s)i++;const t=clamp((s-r.s[i])/(r.s[i+1]-r.s[i]));return [mix(r.x[i],r.x[i+1],t),mix(r.z[i],r.z[i+1],t)]}
 const [ax,az]=at(s0),[bx,bz]=at(s1)
 // The carved road surface lies ten centimetres under its profile; the deck meets that.
 bridges.push({road:r.id,style,s0,s1,x:(ax+bx)/2,z:(az+bz)/2,yaw:Math.atan2(bx-ax,bz-az),y:y-.1,bed,w:r.width+(style==='stone'?1.5:.7),length:Math.hypot(bx-ax,bz-az)})
}
/** Bridge deck over a point, if there is one. */
export const bridgeAt=(x:number,z:number,ends=0)=>bridges.find(b=>{
 const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw)
 return Math.abs(dx*c-dz*s)<b.w/2&&Math.abs(dx*s+dz*c)<b.length/2+ends
})
const CELL=40,REACH=16,cells=new Map<number,[number,number][]>()
const key=(i:number,j:number)=>(i+100)*1000+(j+100)
roads.forEach((r,ri)=>{
 for(let i=0;i<r.x.length-1;i++){
  const pad=r.width/2+REACH
  const i0=Math.floor((Math.min(r.x[i],r.x[i+1])-pad)/CELL),i1=Math.floor((Math.max(r.x[i],r.x[i+1])+pad)/CELL)
  const j0=Math.floor((Math.min(r.z[i],r.z[i+1])-pad)/CELL),j1=Math.floor((Math.max(r.z[i],r.z[i+1])+pad)/CELL)
  for(let a=i0;a<=i1;a++)for(let b=j0;b<=j1;b++){const k=key(a,b);if(!cells.has(k))cells.set(k,[]);cells.get(k)!.push([ri,i])}
 }
})
export type Near={road:Road,d:number,u:number,s:number,h:number,tx:number,tz:number}
// Nearest point of every road within reach: lateral offset u (+ to the right), arc length s, profile height h.
// Runs for every terrain vertex and every placement check. A cell's list is ordered by road, so one
// pass keeps the best squared distance and builds a result only when the road changes.
const NONE=new Map<number,Near>()
// One question about a place asks for its roads and its height several times over: the last answer is kept.
// Not while this file is still laying the roads.
let laid=false,roadX=NaN,roadZ=NaN,roadsHere:ReadonlyMap<number,Near>=NONE,groundX=NaN,groundZ=NaN,groundHere=0
export function nearRoads(x:number,z:number):ReadonlyMap<number,Near>{
 if(x===roadX&&z===roadZ)return roadsHere
 const best=roadsBy(x,z)
 if(laid){roadX=x;roadZ=z;roadsHere=best}
 return best
}
function roadsBy(x:number,z:number){
 const list=cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))
 if(!list)return NONE
 let many=list.length
 if(era.first)while(many&&list[many-1][0]>=FIRST)many--
 if(!many)return NONE
 const best=new Map<number,Near>()
 let road=list[0][0],bi=-1,bt=0,bd=Infinity
 const close=()=>{
  const r=roads[road],lift=era.first?r.lift:undefined,ax=r.x[bi],az=r.z[bi],dx=r.x[bi+1]-ax,dz=r.z[bi+1]-az,l=Math.sqrt(dx*dx+dz*dz||1),tx=dx/l,tz=dz/l
  const px=ax+dx*bt,pz=az+dz*bt
  best.set(road,{road:r,d:Math.hypot(x-px,z-pz),u:(x-px)*tz-(z-pz)*tx,s:r.s[bi]+bt*l,h:r.h[bi]+(r.h[bi+1]-r.h[bi])*bt-(lift?lift[bi]+(lift[bi+1]-lift[bi])*bt:0),tx,tz})
 }
 let X=roads[road].x,Z=roads[road].z
 for(let k=0;k<many;k++){
  const ri=list[k][0],i=list[k][1]
  if(ri!==road){close();road=ri;bd=Infinity;X=roads[ri].x;Z=roads[ri].z}
  const ax=X[i],az=Z[i],dx=X[i+1]-ax,dz=Z[i+1]-az,l2=dx*dx+dz*dz||1
  let t=((x-ax)*dx+(z-az)*dz)/l2
  t=t<0?0:t>1?1:t
  const ex=x-ax-dx*t,ez=z-az-dz*t,d2=ex*ex+ez*ez
  if(d2<bd){bd=d2;bi=i;bt=t}
 }
 close()
 return best
}
export function distances(x:number,z:number){
 let min=1e9,road:Near|undefined
 for(const n of nearRoads(x,z).values()){const e=n.d-n.road.width/2;if(e<min){min=e;road=n}}
 // Edge distance plus 4 m keeps the old meaning: centre-line distance of a 8 m road.
 return {min:min+4,edge:min,road}
}

// --- Final height --------------------------------------------------------------------------
type Flat={cx:number,cz:number,hw:number,hd:number,h:number,/** In the first valley. */h0:number,c:number,s:number,/** Only in the first valley, or only after it. */only?:'first'|'late'}
const flatCells=new Map<number,Flat[]>()
// Worn track surface: long bumps, washouts and mud holes along unpaved roads, fading out
// at the carriageway edge. Wavelengths stay above the 2.5 m grid so physics feels them.
const wearAmp:Record<RoadKind,[number,number]>={asphalt:[0,0],cobble:[0,0],gravel:[.12,0],dirt:[.22,.12],mud:[.2,.42],rock:[.38,0]}
function wear(n:Near,x:number,z:number){
 const [bump,hole]=wearAmp[n.road.kind]
 if(!bump&&!hole)return 0
 const inside=1-smooth((Math.abs(n.u)-n.road.width/2+1.2)/1.6)
 if(inside<=0)return 0
 const b=(fbm(x*.11+3.1,z*.11-7.7,3)-.5)*2*bump
 const pit=Math.max(0,fbm(x*.07-11,z*.07+5,2)-.48)*4*hole
 return (b-pit)*inside
}
// Villages along a single road stand on its level: the land beside it is filled or cut to the
// carriageway as deep as the yards reach, then falls back to the hillside.
const SHELF=27,rows=towns.filter(t=>!mapped.has(t.name)).map(t=>{
 const r=roads.find(r=>r.id===t.road)!,along=t.plan.map(p=>p[1]);let m=0,best=1e9
 for(let i=0;i<r.x.length;i++){const d=Math.hypot(r.x[i]-t.x,r.z[i]-t.z);if(d<best){best=d;m=i}}
 let a=m,b=m;while(a>0&&r.s[a]>r.s[m]+Math.min(...along)-9)a--;while(b<r.x.length-1&&r.s[b]<r.s[m]+Math.max(...along)+9)b++
 return {x:t.x,z:t.z,r,a,b,reach:Math.max(r.s[m]-r.s[a],r.s[b]-r.s[m])+SHELF+34}
})
/** Distance to the village's stretch of road, and the road's height there. */
function beside(t:typeof rows[number],x:number,z:number):[number,number]|undefined{
 const ex=x-t.x,ez=z-t.z;if(ex*ex+ez*ez>t.reach*t.reach)return
 const {x:X,z:Z,h:H}=t.r;let d2=1e9,h=0
 for(let i=t.a;i<t.b;i++){
  const dx=X[i+1]-X[i],dz=Z[i+1]-Z[i],k=clamp(((x-X[i])*dx+(z-Z[i])*dz)/(dx*dx+dz*dz||1)),q=(x-X[i]-dx*k)**2+(z-Z[i]-dz*k)**2
  if(q<d2){d2=q;h=H[i]+(H[i+1]-H[i])*k}
 }
 return [Math.sqrt(d2),h]
}
// Side roads leave the village on its level and ramp down, or up, from its edge.
for(const t of rows)for(const q of roads){
 if(q===t.r||bridged.has(q.id))continue
 const on=[...q.x.keys()].filter(i=>(beside(t,q.x[i],q.z[i])?.[0]??1e9)<SHELF);if(!on.length)continue
 for(const i of on)q.h[i]=beside(t,q.x[i],q.z[i])![1]
 for(const [from,step] of [[on[0],-1],[end(on),1]])for(let i=from+step;i>=0&&i<q.h.length;i+=step){
  const g=.17*Math.abs(q.s[i]-q.s[i-step]),h=clamp(q.h[i],q.h[i-step]-g,q.h[i-step]+g)
  if(h===q.h[i])break
  q.h[i]=h
 }
}
// The first roads climb the towns' hills with the ground under them.
for(const r of roads.slice(0,FIRST)){const lift=r.x.map((x,i)=>relief(x,r.z[i]));if(lift.some(v=>v>0)){r.lift=lift;for(let i=0;i<lift.length;i++)r.h[i]+=lift[i]}}
function shelf(x:number,z:number,ground:number){
 for(const t of rows){
  const at=beside(t,x,z);if(!at)continue
  const [d,h]=at,w=1-smooth((d-SHELF)/clamp(Math.abs(h-ground)*2.6,12,30))
  if(w>0&&waterLevel(x,z)<-1e8)ground=mix(ground,h-.12,w)
 }
 return ground
}
export function valleyHeight(x:number,z:number){
 if(x===groundX&&z===groundZ)return groundHere
 const h=heightBy(x,z)
 if(laid){groundX=x;groundZ=z;groundHere=h}
 return h
}
function heightBy(x:number,z:number){
 const ground=shelf(x,z,natural(x,z))
 let h=ground
 // Roads: cut and fill to the smoothed profile; banks ease back over 9 m, more where the cut is deep.
 let wsum=0,hsum=0,wmax=0
 for(const n of nearRoads(x,z).values()){
  const w=1-smooth((n.d-n.road.width/2-.6)/clamp(Math.abs(n.h-ground)*1.4,9,15))
  if(w<=0||bridged.has(n.road.id)&&bridges.some(b=>b.road===n.road.id&&n.s>b.s0+2.7&&n.s<b.s1-2.7))continue
  wsum+=w;hsum+=w*(n.h+wear(n,x,z));wmax=Math.max(wmax,w)
 }
 if(wmax>0)h=mix(h,hsum/wsum,wmax)
 for(const f of flatCells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))??[]){
  if(f.only&&(f.only==='first')!==era.first)continue
  const dx=x-f.cx,dz=z-f.cz
  if(dx*dx+dz*dz>900)continue
  const outer=Math.max(Math.abs(dx*f.c-dz*f.s)-f.hw,Math.abs(dx*f.s+dz*f.c)-f.hd)
  if(outer>=4)continue
  const floor=era.first?f.h0:f.h
  return floor+(h-floor)*smooth((outer-.8)/3.2)
 }
 return h
}

export function waterLevel(x:number,z:number){
 let level=-1e9
 if(waterDist(x,z)<1.05)level=-1.35
 if(!era.first)for(const q of spits)if(Math.abs(q.x-x)<90&&Math.abs(q.z-z)<90&&onSpit(q,x,z)>-QUAY)return level
 for(const l of lakes)if(Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz)<1.05)level=Math.max(level,l.level)
 if(Math.abs(z-riverZ(x))<RIVER.half+1)level=Math.max(level,riverLevel(x))
 const st=nearStream(x,z)
 if(st&&st.d<st.half+.4)level=Math.max(level,st.level)
 return level
}
const roadSurface:Record<RoadKind,Surface>={asphalt:'asphalt',cobble:'asphalt',gravel:'gravel',dirt:'dirt',mud:'mud',rock:'rock'}
const areaSurface:Record<AreaKind,Surface>={cobble:'asphalt',paved:'asphalt',asphalt:'asphalt',paint:'asphalt',gravel:'gravel',earth:'dirt',veg:'dirt',soil:'dirt',wheat:'dirt',corn:'dirt',lawn:'grass',hay:'grass'}
export function valleySurface(x:number,z:number):Surface{
 // Planks, and the packed ground at the bridgehead, do not give way under a wheel.
 if(bridgeAt(x,z,2.4))return 'asphalt'
 const level=waterLevel(x,z)
 if(level>-1e8&&level-valleyHeight(x,z)>.22)return 'water'
 const d=distances(x,z)
 if(d.road&&d.edge<.3)return roadSurface[d.road.road.kind]
 if(level>-1e8)return 'mud'
 const area=areaAt(x,z)
 if(area)return areaSurface[area.kind]
 if(onApron(x,z))return 'gravel'
 if(Math.hypot((x+650)/300,(z+780)/210)<1&&fbm(x/40,z/40,2)>.42)return 'mud'
 const e=1.2,slope=Math.hypot(valleyHeight(x+e,z)-valleyHeight(x-e,z),valleyHeight(x,z+e)-valleyHeight(x,z-e))/(2*e)
 // Last, so that whoever asks for the height of the same place next has it at once.
 const h=valleyHeight(x,z)
 if(slope>.62||h>64||Math.hypot(x-600,z-600)<95)return 'rock'
 if(Math.max(Math.abs(x),Math.abs(z))>HALF-40)return 'rock'
 return 'grass'
}

// --- Population ---------------------------------------------------------------------------
export type Site={id:string,x:number,y:number,z:number,yaw:number,w:number,h:number,d:number,tint?:number,/** Leans along its length, radians. */tilt?:number,solid?:Block,/** What shuts a doorway (simulation/barn.ts). */gate?:Block}
// Buildings of the hand-made town plans, each turned square to its own piece of road.
export type Lot={id:Building,town:string,x:number,z:number,w:number,h:number,d:number,yaw:number}
export const lots:Lot[]=[]
// The drawings are not to scale house by house: a building that would reach into a street or a
// neighbour moves to the nearest place where it stands free.
function settle(x:number,z:number,w:number,d:number,yaw:number):[number,number,number]{
 const c=Math.cos(yaw),s=Math.sin(yaw),r=(a:number,b:number)=>Math.hypot(a,b)/2
 const cost=(px:number,pz:number)=>{
  let bad=0
  for(const u of [-1,-.5,0,.5,1])for(const v of [-1,-.5,0,.5,1]){
   const X=px+u*w/2*c+v*d/2*s,Z=pz-u*w/2*s+v*d/2*c
   bad+=Math.max(0,.9-distances(X,Z).edge)
   if(waterLevel(X,Z)>-1e8)bad+=5
  }
  for(const l of lots){
   if(Math.hypot(l.x-px,l.z-pz)>r(l.w,l.d)+r(w,d)+1)continue
   const lc=Math.cos(l.yaw),ls=Math.sin(l.yaw)
   for(const u of [-1,-.5,0,.5,1])for(const v of [-1,-.5,0,.5,1]){
    const X=px+u*(w/2+.6)*c+v*(d/2+.6)*s-l.x,Z=pz-u*(w/2+.6)*s+v*(d/2+.6)*c-l.z
    if(Math.abs(X*lc-Z*ls)<l.w/2&&Math.abs(X*ls+Z*lc)<l.d/2)bad+=1
   }
  }
  return bad
 }
 let best:[number,number]=[x,z],least=cost(x,z)
 for(let q=.75;q<=11&&least>0;q+=.75)for(let a=0;a<16;a++){
  const px=x+Math.sin(a*Math.PI/8)*q,pz=z+Math.cos(a*Math.PI/8)*q,k=cost(px,pz)
  if(k<least-.01){least=k;best=[px,pz];if(!k)break}
 }
 return [...best,least]
}
const place=(m:TownMap)=>{const f=frame(m);for(const [id,px,py,face] of m.lots){const [w,h,d]=BUILDINGS[id],[x,z]=f.at(px,py),yaw=f.yaw(face),p=settle(x,z,w,d,yaw);lots.push({id,town:m.name,x:p[0],z:p[1],w,h,d,yaw})}}
era.first=true
townMaps.forEach(place)
for(const t of towns){
 if(mapped.has(t.name))continue
 const r=roads.find(r=>r.id===t.road)!
 let i0=0,best=1e9
 for(let i=0;i<r.x.length;i++){const d=Math.hypot(r.x[i]-t.x,r.z[i]-t.z);if(d<best){best=d;i0=i}}
 for(const [id,along,side,back=0] of t.plan){
  const s=r.s[i0]+along,[w,h,d]=BUILDINGS[id]
  let i=i0;while(i<r.x.length-2&&r.s[i+1]<s)i++;while(i>0&&r.s[i]>s)i--
  // The direction over the whole frontage, so a bend does not tilt the house.
  const a=Math.max(0,i-3),b=Math.min(r.x.length-1,i+4)
  const tx=r.x[b]-r.x[a],tz=r.z[b]-r.z[a],l=Math.hypot(tx,tz),nx=tz/l*side,nz=-tx/l*side
  const off=r.width/2+3.4+back+d/2
  lots.push({id,town:t.name,x:r.x[i]+nx*off,z:r.z[i]+nz*off,w,h,d,yaw:Math.atan2(-nx,-nz)})
 }
 for(const [id,x,z,yaw] of t.extra??[]){const [w,h,d]=BUILDINGS[id];lots.push({id,town:t.name,x,z,w,h,d,yaw})}
}
/** The buildings of the first valley, the ones since rebuilt among them. */
export const firstLots=lots.slice()
era.first=false
/** Houses that a newer one has replaced. */
const razed=new Set(firstLots.filter(l=>{const g=grown[l.town],m=g&&townMaps.find(m=>m.name===l.town)!;return g?.razed.some(([x,y])=>{const p=frame(m!).at(x,y);return Math.hypot(p[0]-l.x,p[1]-l.z)<9})}))
{const kept=lots.filter(l=>!razed.has(l));lots.length=0;lots.push(...kept)}
grownMaps.forEach(place)
// Everywhere else the plain houses of the first valley give way to the ones of villages.ts, each with its front where it was.
{
 const turn=new Map<string,number>()
 for(const l of firstLots){
  const by=RENEW[l.town],kind=/cabin/.test(l.id)?'small':l.id==='stone_house'?'stone':/two_story|townhouse/.test(l.id)?'tall':undefined
  if(!by||!kind||razed.has(l))continue
  const n=turn.get(l.town+kind)??0,wish=[...by[kind].slice(n%by[kind].length),...by[kind].slice(0,n%by[kind].length),'porch_house','town_house','blue_house'] as Building[]
  turn.set(l.town+kind,n+1);razed.add(l);lots.splice(lots.indexOf(l),1)
  // The next house on the list where the first does not fit; the ground stays free where none does.
  for(const id of wish){
   const [w,h,d]=BUILDINGS[id],back=(d-l.d)/2,[x,z,bad]=settle(l.x-Math.sin(l.yaw)*back,l.z-Math.cos(l.yaw)*back,w,d,l.yaw)
   if(bad<.3){lots.push({id,town:l.town,x,z,w,h,d,yaw:l.yaw});break}
  }
 }
}
// Local building frame (u along the front to the right of its own +X, v toward the front) to world.
export const inLot=(l:{x:number,z:number,yaw:number},u:number,v:number):[number,number]=>
 [l.x+u*Math.cos(l.yaw)+v*Math.sin(l.yaw),l.z-u*Math.sin(l.yaw)+v*Math.cos(l.yaw)]
// Worn ground: the forecourt of a working building from its front to the road, a path at a home.
// Grass, ferns and trees keep off it; the ground material draws it as compacted gravel.
const WORK=new Set<Building>(['fuel_station','market','repair_shop','workshop','lumber_mill','barn'])
export const aprons=lots.flatMap(l=>{
 // The planned towns draw their own yards.
 if(mapped.has(l.town))return []
 const near=distances(l.x,l.z),reach=Math.max(2,near.edge-l.d/2+.6),work=WORK.has(l.id)
 // Houses away from any road (the church on its hill) have none.
 if(reach>14)return []
 // Under the canopy and round the pumps too.
 const back=l.id==='fuel_station'?l.d/2+.5:.8
 const [x,z]=inLot(l,0,l.d/2+(reach-back)/2)
 return [{x,z,yaw:l.yaw,w:work?l.w+3:2.6,d:reach+back,work}]
})
export const onApron=(x:number,z:number,pad=0)=>aprons.some(a=>{
 const dx=x-a.x,dz=z-a.z
 return dx*dx+dz*dz<700&&Math.abs(dx*Math.cos(a.yaw)-dz*Math.sin(a.yaw))<a.w/2+pad&&Math.abs(dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw))<a.d/2+pad
})
// Building ground, level with the natural and road height at its middle; found by 40 m cell.
/** Every building there has been. */
const all=[...new Set([...firstLots,...lots])]
{
 const flats:Flat[]=all.map(l=>{
  const late=!firstLots.includes(l),height=(first:boolean)=>{era.first=first;groundX=roadX=NaN;return valleyHeight(l.x,l.z)},h0=late?0:height(true)
  const f:Flat={cx:l.x,cz:l.z,hw:l.w/2,hd:l.d/2,h0,h:razed.has(l)?h0:height(false),c:Math.cos(l.yaw),s:Math.sin(l.yaw)}
  if(late)f.only='late';else if(razed.has(l))f.only='first'
  return f
 })
 era.first=false;groundX=roadX=NaN
 for(const f of flats)for(let i=Math.floor((f.cx-30)/CELL);i<=Math.floor((f.cx+30)/CELL);i++)for(let j=Math.floor((f.cz-30)/CELL);j<=Math.floor((f.cz+30)/CELL);j++){
  const k=key(i,j);if(!flatCells.has(k))flatCells.set(k,[]);flatCells.get(k)!.push(f)
 }
}

// Spatial index for placement checks.
class Spots{
 cells=new Map<number,Block[]>()
 add(b:Block){const k=key(Math.floor(b.x/CELL),Math.floor(b.z/CELL));if(!this.cells.has(k))this.cells.set(k,[]);this.cells.get(k)!.push(b)}
 near(x:number,z:number,pad:number,fn:(b:Block)=>boolean){
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL)
  for(let a=i-1;a<=i+1;a++)for(let c=j-1;c<=j+1;c++)for(const b of this.cells.get(key(a,c))??[])if(Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad&&fn(b))return true
  return false
 }
}
/** 0 in open country, rising to 1 in the middle of a planned town. */
export function townAt(x:number,z:number){
 let k=0
 for(const m of townMaps){const d=Math.hypot(x-m.x,z-m.z);if(d<105)k=Math.max(k,1-smooth((d-62)/42))}
 return k
}
export function forestAt(x:number,z:number){
 const h=valleyHeight(x,z)
 const n=fbm(x/260+40,z/260-12,4)
 const west=smooth((-x-150)/250),north=smooth((z-200)/200)*(1-smooth((h-58)/12))
 const plain=smooth((x-240)/200)*(1-smooth((z-230)/220))*(1-smooth((-z-420)/120))
 return clamp((n-.42)*2.6+west*.55+north*.45-plain*.8)
}
// Width and depth of each tree for a height of one, from the packed models.
export const TREES={spruce:[.59,.57],fir:[.48,.49],scots_pine:[.81,.55],larch:[.6,.57],birch:[.61,.46],birch_bent:[.8,.64],oak:[1.06,1.03]} as const
export type TreeId=keyof typeof TREES
export function populate(rng:()=>number){
 const sites:Site[]=[],blocks:Block[]=[],lots=firstLots,roads=firstRoads;let spots=new Spots()
 undug=era.first=true;groundX=roadX=NaN
 function add(id:string,x:number,z:number,w:number,h:number,d:number,yaw:number,kind?:Block['kind'],sink=.06,tint?:number){
  const y=valleyHeight(x,z)-sink
  const s:Site=tint!==undefined?{id,x,y,z,w,h,d,yaw,tint}:{id,x,y,z,w,h,d,yaw}
  if(kind){
   const side=Math.abs(Math.sin(yaw))>.7,tree=kind==='tree'
   const width=tree?Math.max(.32,h*.047):(side?d:w)*.88
   const depth=tree?width:(side?w:d)*.88
   const bh=tree?h*.65:h*.91
   const b={x,z,y:y+bh/2,w:width,h:bh,d:depth,kind}
   blocks.push(b);spots.add(b);s.solid=b
  }
  sites.push(s)
 }
 // A solid box turned with its building; w and d hold the world-square box around it.
 const wall=(l:{x:number,z:number,yaw:number},x0:number,x1:number,z0:number,z1:number,y:number,h:number)=>{
  const [x,z]=inLot(l,(x0+x1)/2,(z0+z1)/2),w=x1-x0,d=z1-z0,c=Math.abs(Math.cos(l.yaw)),s=Math.abs(Math.sin(l.yaw))
  const b:Block={kind:'station',x,z,y:y+h/2,w:w*c+d*s,h,d:w*s+d*c,turn:{w,d,yaw:l.yaw}}
  blocks.push(b);spots.add(b)
  return b
 }
 for(const l of lots){
  const y=valleyHeight(l.x,l.z)-.12,parts=PARTS[l.id]
  const s:Site={id:l.id,x:l.x,y,z:l.z,w:l.w,h:l.h,d:l.d,yaw:l.yaw}
  if(parts)for(const [x0,x1,z0,z1,h] of parts){const b=wall(l,x0,x1,z0,z1,y,h);s.solid??=b}
  else s.solid=wall(l,-l.w*.44,l.w*.44,-l.d*.44,l.d*.44,y,l.h*.91)
  sites.push(s)
 }
 // Yards and drives in front of and around the buildings stay free of trees.
 const yard=(x:number,z:number,pad:number)=>lots.some(l=>{
  const dx=x-l.x,dz=z-l.z
  return dx*dx+dz*dz<900&&Math.abs(dx*Math.cos(l.yaw)-dz*Math.sin(l.yaw))<l.w/2+pad&&Math.abs(dx*Math.sin(l.yaw)+dz*Math.cos(l.yaw))<l.d/2+pad
 })
 const wet=(x:number,z:number)=>waterLevel(x,z)>-1e8||Math.abs(z-riverZ(x))<RIVER.half+4
 const clear=(x:number,z:number,w:number)=>!spots.near(x,z,w*.34+.65,()=>true)
 // Man-made props go in before the forest, so trees grow round them.
 const api:PropApi={
  rng,add,wall,
  site:s=>sites.push(s),
  keep:(x,z,r)=>spots.add({x,z,y:0,w:r,h:1,d:r,kind:'rock'}),
  solid:b=>{blocks.push(b);spots.add(b)},
  clear:(x,z,r)=>!spots.near(x,z,r,()=>true)
 }
 const props=placeProps(api)
 const half=SIZE/2-30
 // Seven trees, each where it grows: spruce and fir on the heights and in the snow, Scots pine on
 // dry ground, larch at the tree line, birch by the water and on open land, oak alone in the meadows.
 const pickTree=(x:number,z:number,h0:number,snow:number):[string,number,number,number,number]=>{
  const grown=(id:TreeId,lo:number,span:number,tints:number[]):[string,number,number,number,number]=>{
   // Many middle-aged trees, a few old giants and some young ones.
   const age=rng(),h=lo+span*(age<.2?age*.9:.35+age*.65),s=h*(.92+rng()*.18),[w,d]=TREES[id]
   return [id,s*w,h,s*d,tints[Math.floor(rng()*tints.length)]]
  }
  const green=[0xffffff,0xeef0e0,0xdfe6d2,0xf3ead2]
  if(snow>.22)return rng()<.75?grown('spruce',6,11,[0xe4ecee,0xd6e2e4]):grown('fir',5,9,[0xe4ecee,0xd6e2e4])
  const water=Math.abs(z-riverZ(x))<RIVER.half+38||waterDist(x,z)<1.6
  if(water&&rng()<.4)return grown(rng()<.72?'birch':'birch_bent',7,7,green)
  // Stands: one kind leads in each part of the forest.
  const stand=fbm(x/95+9,z/95-4,2)
  if(h0>28||x<-280||rng()<.62){
   const r=rng()
   if(h0>46&&r<.4)return grown('larch',7,8,[0xffffff,0xf6e9c0,0xeef0e0])
   if(stand>.52)return r<.62?grown('scots_pine',9,9,green):grown(r<.85?'spruce':'larch',7,10,green)
   return r<.7?grown('spruce',7,13,green):r<.93?grown('fir',5,9,green):grown('scots_pine',9,9,green)
  }
  const r=rng()
  if(r<.5)return grown('birch',7,7,green)
  if(r<.66)return grown('birch_bent',6,5,[0xffffff,0xf6eccd])
  if(r<.8)return grown('oak',7,6.5,green)
  return grown(r<.93?'spruce':'fir',5,9,green)
 }
 // Blocks of granite rolled aside when the roads were cut: they lie in the verge, singly and in heaps.
 for(const r of roads){
  for(let i=6,next=6;i<r.x.length-6;i++){
   if(i<next)continue
   const step=Math.hypot(r.x[i+1]-r.x[i],r.z[i+1]-r.z[i])||1;next=i+Math.max(1,Math.round((9+rng()*16)/step))
   const side=rng()<.5?-1:1,tx=(r.x[i+1]-r.x[i])/step,tz=(r.z[i+1]-r.z[i])/step
   for(let k=0,n=1+Math.floor(rng()*rng()*4);k<n;k++){
    const h=(k?.4:.7)+rng()*rng()*(k?.7:1.5),w=h*(1.3+rng()*.4),off=9+rng()*9
    let x=r.x[i]-tz*side*off+tx*k*1.9,z=r.z[i]+tx*side*off+tz*k*1.9
    const e=distances(x,z).edge;if(e<w*.6+.9||e>9||wet(x,z)||yard(x,z,3)||townAt(x,z)>.2||areaAt(x,z)||PLOT_SPOTS.some(p=>Math.abs(p[0]-x)<13&&Math.abs(p[1]-z)<13)||!clear(x,z,w))continue
    add('mossy_rock',x,z,w,h,w*(.8+rng()*.3),rng()*6.28,'rock',.3)
   }
  }
 }
 let strew=()=>{}
 // Stones in the streams and along the river where a road can see them: worn blocks at the edges,
 // the odd one breaking the water. Their own dice, so the rest of the map keeps its places.
 {
  let seed=9071
  const dice=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},stone=(x:number,z:number,h:number)=>{
   const w=h*(1.25+dice()*.5);if(distances(x,z).edge<w*.6+1.2||yard(x,z,2)||!clear(x,z,w*.45))return
   add('mossy_rock',x,z,w,h,w*(.8+dice()*.35),dice()*6.28,'rock',.12)
  }
  const pebbles=(st:Stream)=>{for(let i=2;i<st.x.length-2;i++){
   const dx=st.x[i+1]-st.x[i-1],dz=st.z[i+1]-st.z[i-1],l=Math.hypot(dx,dz)||1
   for(let k=0;k<3;k++){
    const o=(k<2?(k?1:-1)*(.72+dice()*.5):(dice()-.5)*.9)*st.half,q=dice()-.5
    if(k===2&&dice()<.55)continue
    stone(st.x[i]-dz/l*o+dx*q,st.z[i]+dx/l*o+dz*q,(k<2?.45:.7)+dice()*dice()*(k<2?1.1:.5))
   }
  }}
  for(const st of streams)if(st!==late)pebbles(st)
  strew=()=>{seed=1207;pebbles(late!)}
  for(let x=-SIZE/2+40;x<SIZE/2-40;x+=1.9)for(const side of [-1,1]){
   const f=.74+dice()*.4,z=riverZ(x)+side*f*RIVER.half
   if(distances(x,z).edge>46||dice()<.25)continue
   stone(x,z,Math.max(0,RIVER.depth*(1-f*f))+.35+dice()*dice()*1.3)
  }
 }
 // Dense multi-species forests across hills, valleys, and meadow clusters.
 for(let i=0;i<455000&&blocks.length<62000;i++){
  const x=(rng()*2-1)*half,z=(rng()*2-1)*half
  const f=forestAt(x,z)
  // The woods come down to the road in most places; a drive is a run through trees.
  const verge=distances(x,z).edge
  if(rng()>f*.98+(verge>3&&verge<30?.42:.16))continue
  // Inside a planned town only its own trees grow; its woods close in again at the edge.
  const town=townAt(x,z)
  if(town>0&&(town>.75||rng()<town||areaAt(x,z)))continue
  if(PLOT_SPOTS.some(p=>Math.abs(p[0]-x)<12&&Math.abs(p[1]-z)<12))continue
  const rock=rng()<.16
  if(distances(x,z).edge<(rock?2.4:5)||wet(x,z)||yard(x,z,4)||Math.hypot(x,z+20)<88&&rng()<.45)continue
  const h0=valleyHeight(x,z)
  if(h0>78)continue
  if(rock){
   const id='mossy_rock',h=Math.min(.5+rng()*rng()*2.1,distances(x,z).edge*.5),w=h*(1.3+rng()*.5)
   if(!clear(x,z,w))continue
   add(id,x,z,w,h,w,rng()*6.28,'rock',.28)
  }else{
   const [id,w,h,d,tint]=pickTree(x,z,h0,snowAt(x,z))
   if(!clear(x,z,w))continue
   add(id,x,z,w,h,d,rng()*6.28,'tree',.32,tint)
  }
 }
 // Boulder fields on the ridges and in the quarry.
 for(let i=0;i<31000;i++){
  const x=(rng()*2-1)*half,z=(rng()*2-1)*half
  if(valleySurface(x,z)!=='rock'||distances(x,z).edge<3.5||rng()<.4||townAt(x,z)>.2)continue
  const big=rng()<.25,h=big?1.6+rng()*2:.5+rng()*1.1,w=h*1.7
  if(!clear(x,z,w))continue
  add('mossy_rock',x,z,w,h,w*.9,rng()*6.28,'rock',.3)
 }
 // Big angular blocks close to the gravel, in twos and threes, as in the design picture. Own dice.
 {
  let seed=40127
  const dice=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(const r of roads)for(let i=5,next=5;i<r.x.length-5;i++){
   if(i<next)continue
   const dx=r.x[i+1]-r.x[i],dz=r.z[i+1]-r.z[i],l=Math.hypot(dx,dz)||1;next=i+Math.max(1,Math.round((7+dice()*15)/l))
   const side=dice()<.5?-1:1,first=dice()
   for(let k=0,n=1+Math.floor(dice()*2.6);k<n;k++){
    const h=(k?.45:.75)+dice()*dice()*(k?.6:1.3),w=h*(1.25+dice()*.4),off=5.5+first*4+k*1.2+dice()
    const x=r.x[i]-dz/l*side*off+dx/l*k*1.7,z=r.z[i]+dx/l*side*off+dz/l*k*1.7,e=distances(x,z).edge
    if(e<w*.6+1||e>7||wet(x,z)||yard(x,z,3)||townAt(x,z)>.2||areaAt(x,z)||PLOT_SPOTS.some(p=>Math.abs(p[0]-x)<13&&Math.abs(p[1]-z)<13)||!clear(x,z,w))continue
    add('mossy_rock',x,z,w,h,w*(.8+dice()*.3),dice()*6.28,'rock',.3)
   }
  }
 }
 // Reeds round every still water and along the river.
 for(const l of [{name:'',x:55,z:46,rx:33,rz:38},...lakes.filter(l=>l.name!=='Çamlıgöl')]){
  const n=Math.round((l.rx+l.rz)*(l.name==='Kayalı gölü'?.5:1.45))
  for(let i=0;i<n;i++){
   const a=6.283*i/n+rng()*.05,r=.92+rng()*.13
   const x=l.x+l.rx*r*Math.sin(a),z=l.z+l.rz*r*Math.cos(a)
   if(distances(x,z).edge<1.5||spots.near(x,z,1.2,()=>true))continue
   const h=1.1+rng()*.65;add('cattail_reeds',x,z,h*.42,h,h*.7,rng()*6.28)
  }
 }
 for(let x=20-HALF;x<HALF-20;x+=4.5+rng()*5.5){
  const side=rng()<.5?-1:1,z=riverZ(x)+side*(RIVER.half+.5+rng()*2.2)
  if(distances(x,z).edge<3)continue
  const h=1.1+rng()*.6;add('cattail_reeds',x,z,h*.42,h,h*.7,rng()*6.28)
 }
 // Windfall and stumps on the forest floor. The plants round them come from cover.ts.
 for(let i=0;i<30000;i++){
  const x=(rng()*2-1)*half,z=(rng()*2-1)*half
  const d=distances(x,z).edge
  if(d<5||d>65&&rng()<.65||areaAt(x,z)||wet(x,z)||yard(x,z,.8)||onApron(x,z,.5)||valleySurface(x,z)!=='grass'||forestAt(x,z)<.45)continue
  if(spots.near(x,z,1.3,()=>true))continue
  if(rng()<.5){const h=.4+rng()*.25;add('fallen_log',x,z,h*3.6,h,h*1.02,0,'rock')}
  else{const h=.45+rng()*.4;add('tree_stump',x,z,h*1.35,h,h*1.35,rng()*6.28,'rock')}
 }
 // Washing behind every third home, where nothing else stands.
 lots.forEach((l,i)=>{
  if(i%3!==1||!/cabin|house/.test(l.id))return
  const [w,h,d]=PROP_SIZE.clothesline
  for(const [u,v,t] of [[0,-l.d/2-3,0],[l.w/2+3.2,-1,Math.PI/2],[-l.w/2-3.2,-1,Math.PI/2],[0,-l.d/2-5.5,0]]){
   const [x,z]=inLot(l,u,v),yaw=l.yaw+t,ok=[-2.2,-1.1,0,1.1,2.2].every(o=>{const a=x+Math.cos(yaw)*o,b=z-Math.sin(yaw)*o;return !wet(a,b)&&distances(a,b).edge>2&&!spots.near(a,b,.9,()=>true)&&!onApron(a,b,.3)&&Math.abs(valleyHeight(a,b)-valleyHeight(x,z))<.35})
   if(ok){add('clothesline',x,z,w,h,d,yaw);break}
  }
 })
 const {wild,...rest}=props
 const herds=pastures(sites,wild,(x,z,r)=>!spots.near(x,z,r,()=>true))
 // The late brook: what stood in its bed goes, what stands on its banks comes down with them.
 {
  const st=late!,bank=sites.flatMap(s=>{
   if(s.x<60||s.x>170||s.z<55||s.z>250)return []
   let d=1e9;for(let i=0;i<st.x.length;i++)d=Math.min(d,Math.hypot(s.x-st.x[i],s.z-st.z[i]))
   return d<st.half+5.5?[{s,d:d-st.half,y:valleyHeight(s.x,s.z)}]:[]
  })
  undug=false;groundX=roadX=NaN
  const gone=new Set<unknown>()
  for(const {s,d,y} of bank){
   if(d<(s.solid?.9+s.solid.w*.5:.3)){gone.add(s);gone.add(s.solid);continue}
   const down=valleyHeight(s.x,s.z)-y;s.y+=down;if(s.solid)s.solid.y+=down
  }
  if(gone.size)for(const l of [sites,blocks] as unknown[][]){let n=0;for(const e of l)if(!gone.has(e))l[n++]=e;l.length=n}
  strew()
 }
 // Then the towns grow (villages.ts): what stands where a street, a house or a square comes goes, the rest settles onto
 // the ground as it is now, and the new parts are furnished. Everything outside them keeps its place.
 {
  const near=(x:number,z:number)=>towns.some(m=>Math.hypot(x-m.x,z-m.z)<(mapped.has(m.name)?240:150))||LINKS.some(r=>r[3].some(p=>Math.hypot(x-p[0],z-p[1])<26)),y0=new Map<object,number>(),poles=[...props.lines.flat(),...props.signs,...props.beacons,...props.yards,...props.depots],base=(s:{x:number,z:number})=>{if(near(s.x,s.z)&&waterLevel(s.x,s.z)<-1e8)y0.set(s,valleyHeight(s.x,s.z))}
  sites.forEach(base);blocks.forEach(base);poles.forEach(base)
  era.first=false;groundX=roadX=NaN
  const fresh=all.filter(l=>!firstLots.includes(l)),yards=areas.filter(a=>a.late&&a.kind!=='paint'),clears=grownMaps.flatMap(m=>grown[m.name].clear.map(p=>p.map(([x,y])=>frame(m).at(x,y))))
  const growth=(x:number,z:number)=>{let d=1e9;for(const [i,n] of nearRoads(x,z))if(i>=FIRST)d=Math.min(d,n.d-n.road.width/2);return d}
  const inside=(l:Lot,x:number,z:number,pad:number)=>{const dx=x-l.x,dz=z-l.z;return Math.abs(dx*Math.cos(l.yaw)-dz*Math.sin(l.yaw))<l.w/2+pad&&Math.abs(dx*Math.sin(l.yaw)+dz*Math.cos(l.yaw))<l.d/2+pad}
  const stay=new Set(['utility_pole','fuel_station','market','repair_shop','barn','barn_door','lumber_mill','workshop','church']),gone=new Set<unknown>()
  for(const s of sites){
   if(!near(s.x,s.z)||stay.has(s.id))continue
   const tree=s.id in TREES,r=tree?.7:Math.min(s.w,s.d)*.45,c=Math.cos(s.yaw)*(s.w-Math.min(s.w,s.d))*.5,k=Math.sin(s.yaw)*(s.w-Math.min(s.w,s.d))*.5,ends:[number,number][]=tree||s.w<=s.d?[[s.x,s.z]]:[[s.x,s.z],[s.x+c,s.z-k],[s.x-c,s.z+k]]
   if(spits.some(q=>onSpit(q,s.x,s.z)>-5&&/reeds|rock|dock|rowboat|spruce|birch/.test(s.id))||[...razed].some(l=>Math.hypot(l.x-s.x,l.z-s.z)<.1)||clears.some(p=>inPolygon(s.x,s.z,p))||ends.some(([x,z])=>growth(x,z)<r+(tree?1:.3)||fresh.some(l=>inside(l,x,z,r+(tree?1.7:.4)))||yards.some(a=>inPolygon(x,z,a.pts)))){gone.add(s);gone.add(s.solid)}
  }
  // What a household keeps by its door finds a new place there once the new walls stand.
  const moved=sites.filter(s=>gone.has(s)&&/^(water_tank|well|wood_rack|notice_board|shed|garden_bed|mailbox|clothesline|parked_car|greenhouse|picnic_table)$/.test(s.id))
  for(let i=props.services.length-1;i>=0;i--){const q=props.services[i];if(sites.some(s=>gone.has(s)&&/water_tank|well|wood_rack|notice_board|oak/.test(s.id)&&Math.hypot(s.x-q.x,s.z-q.z)<2.4))props.services.splice(i,1)}
  for(const s of sites){if(s.solid&&y0.has(s))y0.delete(s.solid);if(PLANTED[s.id])[s.w,s.h,s.d]=sizeOf(s.id as PropId)}
  for(const [s,y] of y0){const e=s as Site,down=valleyHeight(e.x,e.z)-y;e.y+=down;if(e.solid)e.solid.y+=down}
  for(const l of [sites,blocks] as unknown[][]){let n=0;for(const e of l)if(!gone.has(e))l[n++]=e;l.length=n}
  spots=new Spots();for(const b of blocks)if(near(b.x,b.z))spots.add(b)
  let seed=52361
  const dice=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},LIGHT=[0xffffff,0xf6ecdf,0xfff8ee,0xeee2d4]
  for(const l of fresh){
   const y=valleyHeight(l.x,l.z)-.12
   for(const b of blocks)if(near(b.x,b.z)&&inside(l,b.x,b.z,.2))props.missed.push(`${l.town} ${l.id} ${l.x|0},${l.z|0} on ${b.kind} ${b.x|0},${b.z|0}`)
   sites.push({id:l.id,x:l.x,y,z:l.z,w:l.w,h:l.h,d:l.d,yaw:l.yaw,tint:LIGHT[Math.floor(dice()*4)],solid:wall(l,-l.w*.4,l.w*.4,-l.d*.4,l.d*.4,y,l.h*.9)})
  }
  // Quays: dressed stone round every spit, a railing on it.
  for(const q of spits){
   const level=lakes.find(l=>l.name===q.lake)!.level,out=QUAY/2,line:[number,number][]=[],at=(along:number,off:number):[number,number]=>[q.x-Math.sin(q.yaw)*along-Math.cos(q.yaw)*off,q.z-Math.cos(q.yaw)*along+Math.sin(q.yaw)*off]
   const side=(s:number)=>{const l:[number,number][]=[];for(let a=q.length+6;a>q.tip;a-=.5)l.push(at(a,s*(spitHalf(q,a)+out)));return l}
   line.push(...side(-1));for(let a=-90;a<=90;a+=2){const r=(q.tip+out),t=a*Math.PI/180;line.push(at(q.tip-Math.cos(t)*r,Math.sin(t)*r))}line.push(...side(1).reverse())
   let run=0,total=0;for(let i=1;i<line.length;i++)total+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])
   const n=Math.round(total/2.9),step=total/n,pick=(s:number):[number,number]=>{run=0;for(let i=1;i<line.length;i++){const l=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);if(run+l>=s){const t=(s-run)/l;return [mix(line[i-1][0],line[i][0],t),mix(line[i-1][1],line[i][1],t)]}run+=l}return line[line.length-1]}
   for(let i=0;i<n;i++){
    const [ax,az]=pick(i*step),[bx,bz]=pick((i+1)*step),x=(ax+bx)/2,z=(az+bz)/2;let yaw=Math.atan2(-(bz-az),bx-ax)
    // +Z looks out over the water.
    if(onSpit(q,x+Math.sin(yaw),z+Math.cos(yaw))>onSpit(q,x,z))yaw+=Math.PI
    const ox=x+Math.sin(yaw)*(out+.6),oz=z+Math.cos(yaw)*(out+.6),wetOut=waterLevel(ox,oz)>-1e8&&waterLevel(ox,oz)-valleyHeight(ox,oz)>.1
    if(!wetOut)continue
    const [,h,d]=PROP_SIZE.quay,w=step*1.17,top=level+q.rise+.05+(i%2)*.012,quay={id:'quay',x,z,y:top-h,w,h,d,yaw,solid:wall({x,z,yaw},-w/2,w/2,-d/2,d/2,top-h,h)}
    sites.push(quay)
    if(q.open&&Math.abs(i-(n-1)/2)<1)continue
    const [rw,rh,rd]=PROP_SIZE.lake_rail,rx=x+Math.sin(yaw)*(out-.42),rz=z+Math.cos(yaw)*(out-.42)
    sites.push({id:'lake_rail',x:rx,z:rz,y:top-.02,w:Math.min(rw*1.12,step*(1+out/40)),h:rh,d:rd,yaw,solid:wall({x:rx,z:rz,yaw},-step/2,step/2,-.2,.2,top,1.1)})
   }
  }
  const rng0=api.rng;api.rng=dice;for(const m of grownMaps)furnish(api,m,props.services,props.missed);api.rng=rng0
  const KIND={water_tank:'water',well:'water',wood_rack:'wood',notice_board:'board'} as const
  for(const s of moved){
   const [w,h,d]=sizeOf(s.id as PropId),c=Math.cos(s.yaw),k=Math.sin(s.yaw),kind=KIND[s.id as keyof typeof KIND]
   const free=(x:number,z:number)=>[-.5,0,.5].every(u=>[-.5,0,.5,...kind?[.5+.9/d]:[]].every(v=>{const a=x+u*w*c+v*d*k,b=z-u*w*k+v*d*c;return distances(a,b).edge>.4&&waterLevel(a,b)<-1e8&&!spots.near(a,b,.2,()=>true)}))&&!yards.some(a=>inPolygon(x,z,a.pts))
   let to:[number,number]|undefined
   for(let q=0;q<11&&!to;q+=.8)for(let a=0;a<14&&!to;a++){const x=s.x+Math.sin(a*.449)*q,z=s.z+Math.cos(a*.449)*q;if(free(x,z))to=[x,z]}
   if(!to)continue
   add(s.id,...to,w,h,d,s.yaw,'rock',.05,s.tint)
   if(kind)props.services.push({kind,x:to[0]+k*(d/2+.8),z:to[1]+c*(d/2+.8)})
  }
 }
 // A board that a new street now runs through slides along its own road until both posts are clear.
 for(const s of props.signs){
  const c=Math.cos(s.yaw),k=Math.sin(s.yaw),b=blocks.find(b=>b.kind==='sign'&&Math.hypot(b.x-s.x,b.z-s.z)<.05)
  const ok=(x:number,z:number)=>[-1.2,0,1.2].every(o=>{const u=x+c*o,v=z-k*o;return distances(u,v).edge>.4&&waterLevel(u,v)<-1e8&&!spots.near(u,v,.3,q=>q!==b)})
  if([-1.2,0,1.2].every(o=>distances(s.x+c*o,s.z-k*o).edge>.2))continue
  for(let q=1;q<45;q++){const d=[q,-q].find(d=>[0,.8,1.6,2.4].some(o=>ok(s.x+k*d+c*o,s.z+c*d-k*o)));if(d===undefined)continue
   const o=[0,.8,1.6,2.4].find(o=>ok(s.x+k*d+c*o,s.z+c*d-k*o))!;s.x+=k*d+c*o;s.z+=c*d-k*o;s.y=valleyHeight(s.x,s.z)-.1;if(b){b.x=s.x;b.z=s.z;b.y=s.y+1.1}
   break}
 }
 // What a village lives with: a pickup where there is work, a small car or an estate at the houses; firewood under its own
 // roof against a side wall; a hay cart beside the hay.
 {
  const farm=/^(red_farm|hay_store|barn|workshop|lumber_mill|repair_shop|shed)$/,homes=all.filter(l=>!/^(barn|workshop|lumber_mill|repair_shop|market|fuel_station|church|chapel|manor)$/.test(l.id)&&sites.some(s=>s.id===l.id&&Math.hypot(s.x-l.x,s.z-l.z)<.1))
  const works=sites.filter(s=>farm.test(s.id))
  const solid=(s:Site)=>{s.solid=wall(s,-s.w*.46,s.w*.46,-s.d*.46,s.d*.46,s.y,s.h*.9);s.solid.kind='rock'}
  // `lean` is the wall it stands against.
  const fits=(id:PropId,x:number,z:number,yaw:number,lean?:Block)=>{
   const [w,,d]=sizeOf(id),c=Math.cos(yaw),k=Math.sin(yaw),h:number[]=[]
   for(const u of [-.5,0,.5])for(const v of [-.5,0,.5,.5+.8/d]){
    const a=x+u*w*c+v*d*k,b=z-u*w*k+v*d*c
    if(distances(a,b).edge<.5||waterLevel(a,b)>-1e8||spots.near(a,b,.2,q=>q!==lean))return false
    h.push(valleyHeight(a,b))
   }
   return Math.max(...h)-Math.min(...h)<.6
  }
  let n=0
  for(const s of sites){
   if(s.id!=='parked_car')continue
   const id:PropId=n++%3!==2&&works.some(b=>Math.hypot(b.x-s.x,b.z-s.z)<14)&&!sites.some(b=>b.id==='car_pickup'&&Math.hypot(b.x-s.x,b.z-s.z)<6)?'car_pickup':n%2?'car_hatch':'parked_car'
   if(id==='parked_car')continue
   s.id=id;[s.w,s.h,s.d]=sizeOf(id);const i=blocks.indexOf(s.solid!);if(i>=0)blocks.splice(i,1);solid(s)
  }
  const put=(id:PropId,x:number,z:number,yaw:number)=>{const [w,h,d]=sizeOf(id),s:Site={id,x,y:valleyHeight(x,z)-.06,z,w,h,d,yaw};solid(s);sites.push(s)}
  const count=new Map<string,number>(),room=(k:string,most:number)=>{const c=count.get(k)??0;if(c>=most)return false;count.set(k,c+1);return true}
  for(const l of homes){
   const own=blocks.find(b=>Math.hypot(b.x-l.x,b.z-l.z)<1.2&&b.w>3)
   if(/chalet|gallery_house|porch_house|garage_house|red_farm|wooden_cabin/.test(l.id)&&own){
    const [,,d]=sizeOf('wood_shelter'),turn=own.turn?.w??l.w*.88
    side:for(const sd of [-1,1])for(const v of [-.1,-.25,.1,.25]){
     const [x,z]=inLot(l,sd*(turn/2+d/2+.12),v*l.d),yaw=l.yaw+sd*Math.PI/2
     if(!fits('wood_shelter',x,z,yaw,own)||!room('w'+l.town,3))continue
     put('wood_shelter',x,z,yaw);break side
    }
   }
   if(/red_farm|hay_store/.test(l.id)){
    const [w]=sizeOf('hay_cart')
    side:for(const sd of [1,-1])for(const v of [.1,-.1,.3]){
     const [x,z]=inLot(l,sd*(l.w/2+w/2+.9),v*l.d),yaw=l.yaw+sd*.12
     if(!fits('hay_cart',x,z,yaw)||!room('h'+l.town,2))continue
     put('hay_cart',x,z,yaw);break side
    }
   }
  }
 }
 // Viewpoints: the best dry, level place by the road near each, a bench that looks the right way and a cairn beside it.
 const sights:Sight[]=[],cut=new Set<unknown>(),wood=/pine|fir|birch|oak|larch|spruce|maple|dead_tree|tree/,tall=sites.filter(s=>s.h>2.6&&s.id!=='lake_rail')
 for(const [id,name,[nx,nz],[lx,lz]] of SIGHTS){
  let best:[number,number]|undefined,least=1e9
  const round=tall.filter(s=>Math.abs(s.x-nx)<115&&Math.abs(s.z-nz)<115),walls=round.filter(s=>!wood.test(s.id))
  for(let q=0;q<46;q+=1.5)for(let a=0;a<20;a++){
   const x=nx+Math.sin(a*Math.PI/10)*q,z=nz+Math.cos(a*Math.PI/10)*q,e=distances(x,z).edge
   if(e<1.6||e>9||waterLevel(x,z)>-1e8||spots.near(x,z,1.3,()=>true))continue
   const h=valleyHeight(x,z),l=Math.hypot(lx-x,lz-z)||1,ux=(lx-x)/l,uz=(lz-z)/l
   if(distances(x+uz*1.55,z-ux*1.55).edge<1)continue // the cairn
   const tip=Math.hypot(valleyHeight(x+1.5,z)-valleyHeight(x-1.5,z),valleyHeight(x,z+1.5)-valleyHeight(x,z-1.5))/3
   // Ground that falls away in front opens the view; a wood right before the bench shuts it.
   // A house in the way shuts it for good.
   let shut=0;for(let s=4;s<26;s+=3)if(spots.near(x+ux*s,z+uz*s,.8,b=>b.kind==='tree'||b.kind==='station'))shut++
   for(const b of walls){const o=(b.x-x)*ux+(b.z-z)*uz,r=Math.max(b.w,b.d)/2;if(o>-r&&o<Math.min(l,70)&&Math.abs((b.x-x)*uz-(b.z-z)*ux)<r+1+Math.max(0,o)*.16)shut+=20}
   const cost=q*.12+tip*14+shut*2.2+Math.max(-4,valleyHeight(x+ux*14,z+uz*14)-h)*.8+(e<3?1:0)
   if(cost<least){least=cost;best=[x,z]}
  }
  if(!best){props.missed.push('seyir '+id);continue}
  const [x,z]=best,yaw=Math.atan2(lx-x,lz-z),[bw,bh,bd]=PROP_SIZE.bench,[cw,ch,cd]=PROP_SIZE.cairn
  add('bench',x,z,bw,bh,bd,yaw,'rock',.03);add('cairn',x+Math.cos(yaw)*1.55,z-Math.sin(yaw)*1.55,cw,ch,cd,yaw,'rock',.05)
  sights.push({id,name,x,y:valleyHeight(x,z),z,yaw})
  // The view is kept open: no trunk by the bench, none in the wedge it looks into.
  for(const b of round){if(!wood.test(b.id))continue
   const dx=b.x-x,dz=b.z-z,o=dx*Math.sin(yaw)+dz*Math.cos(yaw),q=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw));if(Math.hypot(dx,dz)<6.5||o>0&&o<48&&q<3+o*.36){cut.add(b);if(b.solid)cut.add(b.solid)}}
 }
 for(const l of [sites,blocks] as unknown[][]){let n=0;for(const e of l)if(!cut.has(e))l[n++]=e;l.length=n}
 // Where goods are handed over at a market: the road before its door.
 const shops=props.services.filter(s=>s.kind==='market').map(s=>{
  const t=towns.reduce((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)<Math.hypot(b.x-s.x,b.z-s.z)?a:b)
  let near:Near|undefined;for(const n of nearRoads(s.x,s.z).values())if(!near||n.d<near.d)near=n
  const x=near?s.x-near.u*near.tz:s.x,z=near?s.z+near.u*near.tx:s.z
  return {id:'shop-'+t.name.toLocaleLowerCase('tr'),name:t.name+' Marketi',x,y:valleyHeight(x,z),z,radius:12}
 })
 // Barns are planted round as closed boxes; then they get their walls, their doors and what stands in them.
 for(const s of sites.filter(s=>s.id==='barn')){
  const i=blocks.indexOf(s.solid!),made=WALLS.map(([x0,x1,z0,z1,h])=>wall(s,x0,x1,z0,z1,s.y,h)),at=onBarn(s,0,RUN.out)
  const gate=wall(s,-GATE.half-BOX.x,GATE.half-BOX.x,RUN.out-.12,RUN.out+.08,s.y,GATE.top);gate.x=at.x;gate.z=at.z
  for(const b of [...made.slice(1),gate])b.part=true
  blocks.splice(blocks.indexOf(made[0]),1);made[0].plot=s.solid;blocks[i]=made[0]
  sites.push({...leafSite(s,0),gate},leafSite(s,1))
 }
 return {blocks,sites,...rest,herds,sights,shops}
}
laid=true
