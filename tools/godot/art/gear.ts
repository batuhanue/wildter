import {both,BRASS,CREAM,IRON,OXIDE,STEEL,TEAL,WOOD} from './hall.ts'
import {tool} from './nature.ts'
import {turned,type P} from '../../../src/client/craft.ts'

// Camp gear the player sets out by hand: beech, sailcloth in the colour of the tents, enamelled steel. Metres.
// A thing put down with the player's heading looks away from them: its front is at -Z.
const CLOTH=0x9a4a32,STRIPE=0xd9c9a3,ENAMEL=0x4e6b52,ROPE=0xb9a074

/** 1.1 x .72 x .62: roll-top table, beech slats over two rails on crossed legs. */
export const fold_table=both(fine=>{
 const o=tool(fine,351),L=.53,Z=.29,T=.7,n=fine?8:1
 for(let i=0;i<n;i++){const g=fine?.004:0,a=-Z+2*Z*i/n+g,b=-Z+2*Z*(i+1)/n-g;o.box(-L,L,T,T+.02,a,b,o.any(WOOD),.06)}
 for(const s of [-1,1]){
  const x=s*.43;o.bar([x,.01,Z-.03],[x,T-.03,-Z+.06],[1,0,0],.028,.042,WOOD[1]);o.bar([x+s*.032,.01,-Z+.03],[x+s*.032,T-.03,Z-.06],[1,0,0],.028,.042,WOOD[1])
  o.box(-L+.03,L-.03,T-.035,T,s*(Z-.07)-.016,s*(Z-.07)+.016,WOOD[3],.05)
  if(fine)o.bar([-.43,.07,s*(Z-.07)],[.43,.07,s*(Z-.07)],[0,1,0],.022,.022,WOOD[1])
 }
 if(fine)for(const s of [-1,1])o.box(s*.445-.012,s*.445+.012,.335,.365,-.012,.012,IRON)
 return [o.m.done()]
})
/** .46 x .28 x .32: one-ring stove in its steel case, the lid stood up against the wind, side wings out. */
export const camp_stove=both(fine=>{
 const o=tool(fine,352),X=.22,Z=.14,B=.075,n=fine?10:6
 o.box(-X,X,.012,B,-Z,Z,ENAMEL,.04);if(fine){o.box(-X+.02,X-.02,B,B+.006,-Z+.02,Z-.02,IRON,.03);for(const s of [-1,1])for(const e of [-1,1])o.box(s*(X-.04)-.02,s*(X-.04)+.02,0,.012,e*(Z-.03)-.02,e*(Z-.03)+.02,IRON)}
 o.box(-X,X,B,.27,Z-.012,Z,ENAMEL,.04)
 for(const s of [-1,1])o.m.face([[s*X,B,Z-.012],[s*(X+.01),B,-.02],[s*(X+.01),.22,-.02],[s*X,.27,Z-.012]],[s*9,.1,0],ENAMEL,.04),o.m.face([[s*X,B,Z-.012],[s*(X+.01),B,-.02],[s*(X+.01),.22,-.02],[s*X,.27,Z-.012]],[0,.1,0],0x3f5846,.04)
 const g=[turned([[0,B],[.062,B],[.066,B+.014],[.05,B+.026],[.022,B+.03],[0,B+.03]],n,STEEL,{vary:.03}).translate(0,0,-.01)]
 // The grate a pot stands on.
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.7854,c=Math.cos(a),d=Math.sin(a);o.bar([c*.03,B+.04,d*.03-.01],[c*.125,B+.04,d*.125-.01],[0,1,0],.008,.014,IRON)}
 if(fine){o.box(.1,.135,.03,.06,-Z-.012,-Z,BRASS,.03);o.box(-.16,-.06,.032,.05,-Z-.004,-Z,CREAM,.03)}
 return [...g,o.m.done()]
})
/** .8 x .44 x .46: board chest with a low arched lid, two iron bands, a brass hasp and rope handles. */
export const camp_chest=both(fine=>{
 const o=tool(fine,353),X=.37,Z=.2,H=.3
 if(!fine){o.box(-X,X,0,H,-Z,Z,WOOD[1],.06);o.box(-X-.01,X+.01,H,.41,-Z-.01,Z+.01,WOOD[3],.06);return [o.m.done()]}
 o.box(-X+.02,X-.02,.02,H,-Z+.02,Z-.02,0x5d452f,.03)
 for(let i=0;i<3;i++){const a=.02+i*.094,b=a+.088;for(const s of [-1,1]){o.box(-X,X,a,b,s*Z-.012,s*Z+.012,o.any(WOOD),.07,false);o.box(s*X-.012,s*X+.012,a,b,-Z,Z,o.any(WOOD),.07,false)}}
 for(const s of [-1,1])for(const e of [-1,1])o.box(s*X-.02,s*X+.02,0,H,e*Z-.02,e*Z+.02,WOOD[3],.05)
 // The lid: five slats over the arch of its ends.
 const N=5,arc=(f:number):[number,number]=>[-Z-.015+(2*Z+.03)*f,H+.012+.075*Math.sin(Math.PI*f)]
 for(let i=0;i<N;i++){const [a,p]=arc(i/N),[b,q]=arc((i+1)/N),h=o.any(WOOD);o.m.face([[-X-.015,p+.022,a],[X+.015,p+.022,a],[X+.015,q+.022,b],[-X-.015,q+.022,b]],[0,-9,0],h,.07)
  for(const s of [-1,1])o.m.face([[s*(X+.015),H,a],[s*(X+.015),p+.022,a],[s*(X+.015),q+.022,b],[s*(X+.015),H,b]],[0,H,(a+b)/2],WOOD[3],.05)}
 for(const s of [-1,1]){o.m.face([[-X-.015,H,s*(Z+.015)],[X+.015,H,s*(Z+.015)],[X+.015,H+.034,s*(Z+.015)],[-X-.015,H+.034,s*(Z+.015)]],[0,H,0],WOOD[3],.05)
  // Iron bands, up the front, over the lid and down the back.
  const x=s*.23;for(const e of [-1,1])o.box(x-.022,x+.022,.01,H+.03,e*(Z+.014)-.004,e*(Z+.014)+.004,IRON,.03)
  for(let i=0;i<N;i++){const [a,p]=arc(i/N),[b,q]=arc((i+1)/N);o.m.face([[x-.022,p+.027,a],[x+.022,p+.027,a],[x+.022,q+.027,b],[x-.022,q+.027,b]],[0,-9,0],IRON,.03)}
  const r:P[]=[];for(let i=0;i<=6;i++){const t=i/6*Math.PI;r.push([s*(X+.014+Math.sin(t)*.045),.2-Math.sin(t)*.035,-.09+.18*i/6])}o.tube(r,.011,ROPE,5)}
 o.box(-.03,.03,H-.06,H+.03,-Z-.024,-Z-.014,BRASS,.03)
 return [o.m.done()]
})
/** 2 x .03 x 1.3: flat-woven kilim, bands across and a row of lozenges down the middle, fringed at both ends. */
export const camp_rug=both(fine=>{
 const o=tool(fine,354),X=.95,Z=.65,Y=.012,DARK=0x3d3a3c
 const bands:[number,number][]=[[.05,DARK],[.03,STRIPE],[.13,OXIDE],[.04,TEAL],[.03,STRIPE],[.06,DARK],[.03,STRIPE]]
 let x=X;const strip=(a:number,b:number,h:number,y=Y)=>o.m.face([[a,y,-Z],[b,y,-Z],[b,y,Z],[a,y,Z]],[0,-9,0],h,.05)
 for(const [w,h] of bands){strip(x-w,x,h);strip(-x,-x+w,h);x-=w}
 strip(-x,x,CLOTH)
 if(fine){
  const loz=(cx:number,cz:number,rx:number,rz:number,h:number,y:number)=>o.m.face([[cx-rx,y,cz],[cx,y,cz-rz],[cx+rx,y,cz],[cx,y,cz+rz]],[cx,-9,cz],h,.04)
  for(let i=-2;i<=2;i++){const cx=i*x*.4;loz(cx,0,x*.19,.36,STRIPE,Y+.003);loz(cx,0,x*.12,.23,TEAL,Y+.006);loz(cx,0,x*.05,.1,DARK,Y+.009)}
  for(let i=-2;i<2;i++)for(const s of [-1,1])loz((i+.5)*x*.4,s*.47,x*.07,.12,STRIPE,Y+.003)
  // Fringe: the warp ends, knotted in bunches.
  for(const s of [-1,1])for(let i=0;i<26;i++){const z=-Z+(i+.5)*2*Z/26,l=.05+o.rng()*.02;o.m.face([[s*X,Y,z-.018],[s*(X+l),Y*.4,z+(o.rng()-.5)*.02],[s*X,Y,z+.018]],[s*X,-9,z],STRIPE,.08)}
 }
 return [o.m.done()]
})
/** 3.1 x 1.25 x .9: hammock on its own beech stand, sailcloth slung between two spreader bars. One lies along X. */
export const hammock=both(fine=>{
 const o=tool(fine,355),A=1.5,T=1.2,E=1.12
 for(const s of [-1,1]){
  o.box(s*1.0-.045,s*1.0+.045,0,.07,-.42,.42,WOOD[3],.05)
  o.bar([s*.98,.1,0],[s*A,T,0],[0,0,1],.07,.085,WOOD[1]);o.bar([s*.5,.13,0],[s*1.24,.66,0],[0,0,1],.05,.06,WOOD[3])
  if(fine)o.box(s*A-.02,s*A+.02,T-.03,T+.03,-.02,.02,IRON)
 }
 o.box(-1.05,1.05,.07,.14,-.045,.045,WOOD[1],.05)
 // The cloth: it sags along its length and cups across it; both faces show.
 const nu=fine?12:4,nv=fine?6:2,at=(u:number,v:number):P=>{const c=1-.55*u*u;return [u*E,.5+.55*u*u+.17*v*v*c,v*.4*c]}
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const a=-1+2*i/nu,b=-1+2*(i+1)/nu,c=-1+2*j/nv,d=-1+2*(j+1)/nv,h=fine&&(j===1||j===nv-2)?STRIPE:CLOTH,q=[at(a,c),at(b,c),at(b,d),at(a,d)]
  for(const s of [1,-1])o.m.face(q,[q[0][0],q[0][1]-s*9,q[0][2]],s>0?h:(h===STRIPE?0xc4b592:0x8a4230),.04)
 }
 for(const s of [-1,1]){
  const x=s*E,y=1.05;o.tube([[x,y+.17*.45,-.19],[x,y,0],[x,y+.17*.45,.19]],.016,WOOD[2],5)
  const n=fine?5:2;for(let i=0;i<n;i++){const v=n>1?-1+2*i/(n-1):0;o.tube([[x,y+.17*v*v*.45,v*.18],[s*(A-.02),T-.01,0]],.006,ROPE,3)}
 }
 return [o.m.done()]
})
/** .36 x .46 x .32: twenty-litre water can, blue-grey, ribbed, a screw cap behind the grip and a tap low at the front. */
export const water_keg=both(fine=>{
 const o=tool(fine,356),X=.17,Z=.115,B=.36,BLUE=0x8fb0c2,DEEP=0x7697ab
 o.box(-X,X,.012,B,-Z,Z,BLUE,.04)
 if(!fine){o.box(-.13,.13,B,.42,-.09,.09,DEEP,.04);return [o.m.done()]}
 o.box(-X+.02,X-.02,B,B+.035,-Z+.02,Z-.02,BLUE,.04)
 // Ribs pressed into both broad sides, and the seam round the middle.
 for(const s of [-1,1])for(let i=0;i<3;i++){const x=-.1+i*.1;o.box(x-.03,x+.03,.07,.3,s*Z-.004,s*Z+.004,DEEP,.03)}
 o.box(-X-.004,X+.004,.185,.2,-Z-.004,Z+.004,DEEP,.03)
 for(const s of [-1,1])for(const e of [-1,1])o.box(s*(X-.03)-.022,s*(X-.03)+.022,0,.012,e*(Z-.03)-.022,e*(Z-.03)+.022,DEEP)
 o.tube([[-.09,B+.035,.02],[-.075,B+.085,.02],[.02,B+.092,.02],[.045,B+.035,.02]],.013,DEEP,6)
 const g=[turned([[0,B+.035],[.04,B+.035],[.04,B+.07],[.03,B+.078],[0,B+.078]],10,OXIDE,{vary:.03}).translate(.105,0,-.03)]
 // The tap: a short spout, and its lever standing up.
 o.tube([[0,.075,-Z],[0,.075,-Z-.026],[0,.055,-Z-.03]],.012,OXIDE,6);o.box(-.006,.006,.085,.12,-Z-.03,-Z-.018,OXIDE,.03)
 return [...g,o.m.done()]
})
/** .7 x .4 x .4: ice chest in the stove's green enamel, a cream lid, a steel catch at the front and a bail at either end. */
export const cooler=both(fine=>{
 const o=tool(fine,357),X=.3,Z=.175,B=.3,T=.385
 o.box(-X,X,.025,B,-Z,Z,ENAMEL,.04);o.box(-X-.012,X+.012,B,T,-Z-.012,Z+.012,CREAM,.03)
 if(!fine)return [o.m.done()]
 for(const s of [-1,1])for(const e of [-1,1])o.box(s*(X-.05)-.03,s*(X-.05)+.03,0,.025,e*(Z-.04)-.03,e*(Z-.04)+.03,IRON)
 // A cream band round the body, and the panel pressed into the lid.
 for(const s of [-1,1]){o.box(-X-.003,X+.003,.2,.225,s*Z-.003,s*Z+.003,CREAM,.03);o.box(s*X-.003,s*X+.003,.2,.225,-Z,Z,CREAM,.03)}
 o.box(-X+.05,X-.05,T,T+.008,-Z+.045,Z-.045,STRIPE,.03)
 o.box(-.035,.035,B-.06,B+.04,-Z-.022,-Z-.012,STEEL,.03);o.box(-.022,.022,B-.075,B-.06,-Z-.026,-Z-.012,IRON)
 for(const s of [-1,1]){
  o.box(s*X-.004,s*X+.004,.205,.275,-.12,.12,IRON,.03)
  o.tube([[s*(X+.004),.26,-.1],[s*(X+.045),.215,-.1],[s*(X+.045),.215,.1],[s*(X+.004),.26,.1]],.009,STEEL,5)
 }
 return [o.m.done()]
})
