import {BEAM,both,CREAM,DARK,GREY,IRON,LARCH,OXIDE,PINE,SAND,SHINGLE,STEEL,TEAL,WOOD,type Hall} from './hall.ts'
import {tool} from './nature.ts'
import {plank,turned,type G,type P} from '../../../src/client/craft.ts'

// Things people leave about, in the wood, iron and paint of the houses they stand by. Metres.
const SPLIT=[0xc79d68,0xb98d58,0xd3ab78,0xa97e4c],BARK=[0x5b4636,0x4f3c2e,0x665040]
const iron=(o:Hall,a:P,b:P,w=.03)=>o.bar(a,b,Math.abs(b[1]-a[1])>.8*Math.hypot(b[0]-a[0],b[2]-a[2])?[1,0,0]:[0,1,0],w,w,IRON)

/** .85 x .85 x .8 */
export const wood_crate=both(fine=>{
 const o=tool(fine,301),x=.4,z=.375,T=.83
 if(!fine){o.box(-x,x,0,T,-z,z,WOOD[1],.06);return [o.m.done()]}
 o.box(-x+.03,x-.03,.03,T-.05,-z+.03,z-.03,0x5d452f,.03)
 for(let i=0;i<5;i++){const a=.04+i*.157,b=a+.143;for(const s of [-1,1]){o.box(-x+.05,x-.05,a,b,s*(z-.02)-.014,s*(z-.02)+.014,o.any(WOOD),.07,false);o.box(s*(x-.02)-.014,s*(x-.02)+.014,a,b,-z+.05,z-.05,o.any(WOOD),.07,false)}}
 for(let i=0;i<5;i++){const a=-x+.02+i*.155;o.box(a,a+.142,T-.05,T-.015+o.rng()*.01,-z+.01,z-.01,o.any(WOOD),.07)}
 for(const s of [-1,1])for(const e of [-1,1])o.box(s*x-.045*(s>0?1:0)-(s<0?0:.02),s*x+.045*(s<0?1:0)+(s>0?0:.02),0,T,e*z-(e>0?.06:0),e*z+(e<0?.06:0),0x8f6a42,.05)
 for(const s of [-1,1]){o.bar([-.33,.1,s*(z+.005)],[.33,.72,s*(z+.005)],[0,0,1],.02,.085,0x8f6a42);for(const y of [.07,.76])o.box(-x+.04,x-.04,y-.045,y+.045,s*z-.02,s*z+.02,0x997248,.05)}
 return [o.m.done()]
})
/** .62 x .88 x .62: the drum the farmer keeps his oil in. */
export const oil_drum=both(fine=>{
 const n=fine?16:9,c=0x3f6067,r=.285
 const l=[turned(fine?[[r+.012,0],[r+.012,.03],[r,.045],[r,.27],[r+.016,.29],[r+.016,.31],[r,.33],[r,.55],[r+.016,.57],[r+.016,.59],[r,.61],[r,.835],[r+.012,.85],[r+.012,.88],[r-.012,.88],[r-.02,.855],[0,.855]]:[[r+.008,0],[r+.008,.88],[0,.86]],n,c,{vary:.035})]
 if(fine)l.push(turned([[0,.89],[.035,.89],[.035,.85]],8,STEEL).translate(.17,0,.06),turned([[0,.88],[.02,.88],[.02,.85]],6,STEEL).translate(-.18,0,-.05),turned([[r+.0015,.36],[r+.0015,.52]],n,CREAM,{vary:.03}))
 return l
})
/** 1.05 x 1.25 x 1.1: rain butt of the farms on a footing of stones, coopered, with a lid and a tap. */
export const water_tank=both(fine=>{
 const o=tool(fine,305),n=fine?18:9,R=(y:number)=>.455+.05*Math.sin((y-.2)/.95*Math.PI),q=(i:number,y:number,k=0):P=>[Math.cos(i/n*6.2832)*(R(y)+k),y,Math.sin(i/n*6.2832)*(R(y)+k)],ys=fine?[.2,.5,.85,1.13]:[.2,.68,1.13]
 for(let i=0;i<(fine?9:5);i++){const N=fine?9:5,a=i/N*6.2832,b=(i+.93)/N*6.2832,c=(t:number,r:number,y:number):P=>[Math.cos(t)*r,y,Math.sin(t)*r],h=GREY[(i*2)%6];o.m.face([c(a,.52,0),c(b,.52,0),c(b,.5,.19),c(a,.5,.19)],[0,.1,0],h,.07);o.m.face([c(a,.5,.19),c(b,.5,.19),c(b,.3,.2),c(a,.3,.2)],[0,0,0],h,.05)}
 for(let i=0;i<n;i++){const h=[0x8a6541,0x7c5a39,0x966f49,0x83603d][(i*3)%4];for(let j=0;j+1<ys.length;j++)o.m.face([q(i+.02,ys[j]),q(i+.98,ys[j]),q(i+.98,ys[j+1]),q(i+.02,ys[j+1])],[0,.6,0],h,.03)
  for(const y of fine?[.3,.55,.86,1.05]:[.4,.95]){o.m.face([q(i,y-.022,.012),q(i+1,y-.022,.012),q(i+1,y+.022,.012),q(i,y+.022,.012)],[0,y,0],IRON,.03);if(fine)o.m.face([q(i,y+.022,.012),q(i+1,y+.022,.012),q(i+1,y+.022,0),q(i,y+.022,0)],[0,y-1,0],IRON,.03)}}
 if(fine){for(let i=0;i<5;i++){const z=-.44+i*.178,w=Math.sqrt(Math.max(.02,.235-(z+.085)**2));o.box(-w,w,1.13,1.165,z,z+.168,o.any(WOOD),.06)}o.box(-.05,.05,1.165,1.215,-.36,.36,LARCH);o.box(-.11,.11,1.215,1.24,-.03,.03,IRON);o.tube([[0,.34,.47],[0,.34,.55],[0,.3,.555]],.022,0xa8874a,6);o.box(-.045,.045,.375,.39,.5,.52,0xa8874a)}
 else o.box(-.4,.4,1.13,1.2,-.4,.4,WOOD[1],.05)
 return [o.m.done()]
})
/** The rack at the house wall: six posts' worth of larch, a shingled lean, and as much wood as is left. Unit box. */
function rack(fine:boolean,full:number){
 const o=tool(fine,310),W=2.1,H=1.8,D=1.02,x=W/2-.1,z=D/2-.13
 for(const s of [-1,1]){o.box(s*x-.045,s*x+.045,0,1.62,z-.045,z+.045,LARCH,.05);o.box(s*x-.045,s*x+.045,0,1.44,-z-.045,-z+.045,LARCH,.05);o.box(s*x-.04,s*x+.04,.12,.2,-z,z,BEAM,.05);if(fine){o.bar([s*x,.3,-z],[s*x,1.3,z],[1,0,0],.05,.08,LARCH);o.bar([s*x,1.44,-z-.1],[s*x,1.62,z+.13],[1,0,0],.08,.09,LARCH);o.bar([s*x,1.28,z],[s*(x-.27),1.56,z],[0,0,1],.055,.065,LARCH)}}
 for(const e of [-1,1]){o.box(-x,x,.12,.2,e*z*.8-.045,e*z*.8+.045,BEAM,.05);o.box(-x-.05,x+.05,e>0?1.56:1.38,e>0?1.66:1.48,e*z-.05,e*z+.05,LARCH,.05)}
 if(fine)o.bar([-x,.35,z+.03],[x,1.25,z+.03],[0,0,1],.04,.09,LARCH)
 o.lay((f,u,q)=>[u,1.77-.25*f+q,.5-1.0*f],1.03,W/2,W/2,'shingle',SHINGLE);o.m.face([[-W/2,1.755,.49],[W/2,1.755,.49],[W/2,1.505,-.5],[-W/2,1.505,-.5]],[0,3,0],0x8a6a4a,.03);o.box(-W/2,W/2,1.68,1.765,.47,.5,LARCH)
 // Split logs, bark down or up as they fell; the last rows thin out to the right.
 const r=.082,rows=7,cols=11,want=Math.round(rows*cols*full/10);let k=0
 for(let j=0;j<rows&&k<want;j++)for(let i=0;i<cols&&k<want;i++){
  k++;const cx=-x+.13+(i+(j%2)*.5)*((2*x-.26)/(cols-.5)),cy=.2+r*.92+j*r*1.86;if(cx>x-.1)continue
  const l=z*.92+o.rng()*.05,round=(i*3+j*5)%4===0,m=fine?(round?6:4):3,t=round?0:o.rng()*6.28,p=(a:number,Z:number):P=>[cx+Math.cos(t+a/m*6.2832)*r*(round?.98:1.08),cy+Math.sin(t+a/m*6.2832)*r*(round?.98:1.02),Z],h=o.any(SPLIT)
  if(!fine&&i%2)continue
  if(!fine){o.box(cx-r,cx+r*2.4,cy-r,cy+r,-l,l,h,.08);continue}
  for(let a=0;a<m;a++){o.m.face([p(a,l),p(a+1,l),p(a+1,-l),p(a,-l)],[cx,cy,0],round||a===0?o.any(BARK):h,.08);if(a>1)o.m.face([p(0,l),p(a-1,l),p(a,l)],[cx,cy,0],h,.05);if(a>1)o.m.face([p(0,-l),p(a-1,-l),p(a,-l)],[cx,cy,0],h,.05)}
 }
 // The low side looks away from the wall.
 void H;return [o.m.done().rotateY(Math.PI)]
}
const racked=(n:number)=>both(fine=>rack(fine,n))
export const wood_rack=racked(9.4),wood_rack_10=racked(10),wood_rack_8=racked(8),wood_rack_6=racked(6),wood_rack_4=racked(4),wood_rack_2=racked(2),wood_rack_0=racked(0)
/** .68 x .94 x .62: beech frame, sailcloth in the colour of the tents. */
export const camp_chair=both(fine=>{
 const o=tool(fine,320),C=0x9a4a32,w=.28
 for(const s of [-1,1]){const x=s*w;o.bar([x,.01,.27],[x,.47,-.2],[1,0,0],.03,.04,WOOD[1]);o.bar([x,.01,-.2],[x,.45,.27],[1,0,0],.03,.04,WOOD[1]);o.bar([x,.42,-.16],[x,.93,-.3],[1,0,0],.03,.04,WOOD[1]);o.bar([x+s*.02,.62,-.22],[x+s*.02,.62,.27],[1,0,0],.055,.03,WOOD[0]);o.bar([x,.43,.25],[x,.62,.25],[1,0,0],.03,.035,WOOD[1])}
 for(const [y,z] of [[.44,.26],[.43,-.17],[.06,-.17]] as const)o.bar([-w,y,z],[w,y,z],[0,1,0],.03,.03,WOOD[1])
 const n=fine?6:2,sag=(u:number)=>1-u*u;for(let i=0;i<n;i++){const a=-1+2*i/n,b=-1+2*(i+1)/n
  const seat=(u:number,v:number):P=>[u*w,.455-.055*sag(u)*(1-(v*2-1)**2*.6),-.17+.43*v],back=(u:number,v:number):P=>[u*w,.6+.31*v,-.21-.09*v-.05*sag(u)]
  for(const f of [seat,back])for(const s of [1,-1]){const p=[f(a,0),f(b,0),f(b,.5),f(a,.5)],q=[f(a,.5),f(b,.5),f(b,1),f(a,1)],away=(l:P[]):P=>f===seat?[l[0][0],l[0][1]-s,l[0][2]]:[l[0][0],l[0][1],l[0][2]-s];o.m.face(p,away(p),C,.03);o.m.face(q,away(q),C,.03)}}
 return [o.m.done()]
})
/** 2.4 x 1 x .76: a barrier of the road service, chipped, with its red bands. */
export const concrete_barrier=both(fine=>{
 const o=tool(fine,325),L=1.19,sec:[number,number][]=[[-.37,0],[-.37,.09],[-.2,.36],[-.13,.95],[.13,.95],[.2,.36],[.37,.09],[.37,0]],n=fine?8:1
 for(let i=0;i<n;i++)for(let j=0;j+1<sec.length;j++){const a=-L+2*L*i/n,b=-L+2*L*(i+1)/n,red=fine&&(j===2||j===4)&&i%2===1;o.m.face([[a,sec[j][1],sec[j][0]],[b,sec[j][1],sec[j][0]],[b,sec[j+1][1],sec[j+1][0]],[a,sec[j+1][1],sec[j+1][0]]],[(a+b)/2,.3,0],red?OXIDE:[0xa09a8e,0x989286,0xa8a296][(i+j)%3],.025)}
 for(const s of [-1,1]){o.m.face(sec.map(([z,y]):P=>[s*L,y,z]).slice(0,4).concat(sec.slice(4).map(([z,y]):P=>[s*L,y,z])),[0,.4,0],0x908a7e,.03);if(fine)o.box(s*L-.02,s*L+.02,.3,.7,-.03,.03,IRON)}
 return [o.m.done()]
})
/** 3.2 x 9.2 x .55. Larch pole; the insulators sit where the wires begin (infrastructure.ts, TIPS). */
export const utility_pole=both(fine=>{
 const o=tool(fine,330),n=fine?9:5,R=(y:number)=>.17-.055*y/9.2,cut=fine?[0,.5,3.1,6.2,8.95]:[0,8.95],q=(i:number,y:number):P=>[Math.cos(i/n*6.2832)*R(y),y,Math.sin(i/n*6.2832)*R(y)],T=[0x6f543c,0x654b35,0x7a5e45]
 for(let j=0;j+1<cut.length;j++)for(let i=0;i<n;i++)o.m.face([q(i,cut[j]),q(i+1,cut[j]),q(i+1,cut[j+1]),q(i,cut[j+1])],[0,(cut[j]+cut[j+1])/2,0],j===0&&fine?0x4a382a:T[(i*2+j)%3],.04)
 for(let i=0;i<n;i++)o.m.face([q(i,8.95),q(i+1,8.95),[0,9.03,0]],[0,8,0],0x5a5f5e,.04)
 o.bar([-1.25,8.72,.13],[1.25,8.66,.13],[0,0,1],.11,.14,LARCH);for(const s of [-1,1])o.bar([s*.62,8.66,.15],[s*.06,8.02,.14],[0,0,1],.03,.06,IRON)
 const g:G[]=[];for(const [x,y,z] of [[-1.06,9.08,.13],[1.06,9.0,.13],[.22,9.2,.05]] as const){if(fine){o.box(x-.015,x+.015,y-.34,y-.12,z-.015,z+.015,IRON);g.push(turned([[0,0],[.035,-.01],[.05,-.05],[.035,-.07],[.065,-.12],[.06,-.15],[.02,-.15]],8,0xd9d4c4,{vary:.02}).translate(x,y,z))}else o.box(x-.05,x+.05,y-.3,y,z-.05,z+.05,0xcfcabb)}
 if(fine){o.bar([.05,9.0,.05],[.22,8.93,.05],[0,0,1],.03,.04,IRON);for(let i=0;i<9;i++){const y=2.6+i*.62,s=i%2?1:-1;o.box(s>0?R(y)-.02:-R(y)-.16,s>0?R(y)+.16:-R(y)+.02,y-.014,y+.014,-.014,.014,IRON)}o.box(-.1,.1,1.75,1.93,R(1.8)-.005,R(1.8)+.012,CREAM);iron(o,[0,8.4,R(8.4)+.01],[0,8.75,.13],.05)}
 return [o.m.done(),...g]
})
/** .2 x .38 x .18: storm lantern. The glass is a lamp pane: lit in the evening. */
export const oil_lantern=both(fine=>{
 const o=tool(fine,340),n=fine?12:7,C=0x8a3a2c
 const g=[turned([[0,0],[.08,0],[.088,.012],[.088,.05],[.07,.075],[.045,.09],[.045,.105],[.055,.11]],n,C,{vary:.03}),turned([[.05,.255],[.058,.262],[.05,.285],[.034,.292],[.034,.315],[.052,.322],[.03,.345],[0,.35]],n,C,{vary:.03})]
 const glass=turned([[.045,.11],[.062,.15],[.06,.19],[.04,.255]],n,0xf3dfae,{vary:.02}),uv=glass.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,3.48);g.push(glass)
 for(const s of [-1,1])o.tube([[s*.072,.06,0],[s*.09,.09,0],[s*.09,.27,0],[s*.045,.3,0]],.009,C,5);if(fine){const h:P[]=[];for(let i=0;i<=8;i++){const a=i/8*Math.PI;h.push([Math.cos(a)*.09,.27+Math.sin(a)*.1,0])}o.tube(h,.004,IRON,4);for(const y of [.15,.2])o.tube(Array.from({length:9},(_,i):P=>[Math.cos(i*.7854)*.066,y,Math.sin(i*.7854)*.066]),.003,IRON,3)}
 return [...g,o.m.done()]
})
/** 4.2 x .97 x 1.87, bow at -X: clinker boat of the lake, five strakes a side, white above and tarred below. Seats and
 * thole pins where rowing.ts expects them. */
export const rowboat=both(fine=>{
 const o=tool(fine,350),X=fine?[-2.1,-1.8,-1.45,-1.0,-.5,0,.5,1.0,1.5,1.85,2.06]:[-2.1,-1.6,-.8,.2,1.2,2.06],K=fine?5:2
 const half=(x:number)=>x<.1?.915*Math.sin(Math.min(1,(x+2.1)/2.1)**.62*Math.PI/2):.915-.37*((x-.1)/1.96)**2,sheer=(x:number)=>.79+.17*Math.max(0,-x/2.1)**2.2+.06*Math.max(0,x/2.1)**2,keel=(x:number)=>.02+(x<-1.4?.62*((-x-1.4)/.7)**2.2:0)+(x>1.5?.12*((x-1.5)/.56)**2:0)
 const at=(x:number,k:number,s:number,d=0):P=>{const f=k/K,z=half(x)*Math.min(1,f**.5*1.02)*(.97+.03*f),y=keel(x)+(sheer(x)-keel(x))*(f**1.55);return [x+(x<-2?d*.8:0),y+(k===0?d*.5:0),s*Math.max(0,z-d)]}
 const paint=[0x4a3a2c,0x4a3a2c,0xe2dccb,0xd9d2c0,0x4b6f74]
 for(const s of [-1,1])for(let j=0;j<K;j++)for(let i=0;i+1<X.length;i++){
  const a=X[i],b=X[i+1],lip=fine?.014:0,p=at(a,j,s,-lip),q=at(b,j,s,-lip),r=at(b,j+1,s),t=at(a,j+1,s),m:P=[(a+b)/2,.6,0],hex=fine?paint[j]:paint[j*2+1]
  o.m.face([p,q,r,t],m,hex,.03);if(fine&&j)o.m.face([p,q,at(b,j,s),at(a,j,s)],[(a+b)/2,3,0],0x55463a,.03)
  o.m.face([at(a,j,s,.022),at(b,j,s,.022),at(b,j+1,s,.022),at(a,j+1,s,.022)],[(a+b)/2,-1.5,s*3],0x9a7148,.05)
 }
 // Transom, gunwale, stem, keel.
 {const x=2.06,l:P[]=[];for(let k=0;k<=K;k++)l.push(at(x,k,1));for(let k=K;k>0;k--)l.push(at(x,k,-1));const c:P=[x,.5,0];for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length];o.m.face([a,b,c],[0,.5,0],0x4b6f74,.02);o.m.face([[a[0]-.03,a[1],a[2]],[b[0]-.03,b[1],b[2]],[x-.03,.5,0]],[4,.5,0],0x9a7148,.04)}}
 for(const s of [-1,1])for(let i=0;i+1<X.length;i++){const a=at(X[i],K,s),b=at(X[i+1],K,s);o.bar([a[0],a[1]+.012,a[2]],[b[0],b[1]+.012,b[2]],[0,1,0],.035,.055,LARCH)}
 o.bar([-2.1,.62,0],[-2.09,.99,0],[0,0,1],.05,.06,LARCH);o.box(-1.35,1.6,-.02,.04,-.03,.03,DARK)
 // Floor boards, ribs, three thwarts, thole pins.
 for(let i=0;i<(fine?5:1);i++){const z=fine?-.3+i*.15:0,w=fine?.066:.36;o.box(-1.35,1.6,.11,.13,z-w,z+w,o.any(WOOD),.07)}
 for(const [x,w,y] of [[-.45,.14,.56],[.75,.14,.56],[1.72,.17,.5],[-1.42,.13,.58]] as const){const f=((y-.03-keel(x))/(sheer(x)-keel(x)))**(1/1.55),h=Math.min(half(x-w),half(x+w))*Math.min(1,f**.5*1.02)*(.97+.03*f)-.03;o.box(x-w,x+w,y-.03,y,-h,h,fine?o.any(WOOD):WOOD[1],.05);if(fine)o.box(x-.02,x+.02,.12,y-.03,-.03,.03,LARCH)}
 if(fine){for(const x of [-1.0,-.05,.35,1.25])for(const s of [-1,1]){const l:P[]=[];for(let k=0;k<=K;k++)l.push(at(x,k,s,.035));o.tube(l,.016,0x7d5a3a,4)}for(const s of [-1,1])o.tube([[-2.06,.9,0],[-1.7,.6,s*.05],[-1.55,.15,.12]],.012,0xb9a27a,4)}
 return [o.m.done()]
})
void DARK;void PINE;void SAND;void TEAL;void plank
