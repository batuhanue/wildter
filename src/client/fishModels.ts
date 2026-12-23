import {Mold,pipe,turned,type G,type P} from './craft.ts'

// Everything the angler looks at: the rod in pieces that can bend, its cork grip with the reel, the
// float, and four fish. One draw call each; a fish is only built once one of its kind is caught.

/** One piece of the blank, a metre long along +Y and one unit thick, with a ring standing off to -Z. */
export function rodPiece():G[]{
 const m=new Mold(),n=6,at=(y:number,r:number,i:number):P=>{const a=i/n*Math.PI*2;return [Math.cos(a)*r,y,Math.sin(a)*r]}
 for(let i=0;i<n;i++){m.quad(at(0,1.09,i+1),at(0,1.09,i),at(.86,1.02,i),at(.86,1.02,i+1),0xffffff,.05);m.quad(at(.86,1.25,i+1),at(.86,1.25,i),at(1,1.2,i),at(1,1.2,i+1),0xffb765,.05)}
 return [m.done()]
}
/** The guide rings, one per piece: an eye on two short feet. */
export function rodRing():G[]{
 const eye:P[]=Array.from({length:9},(_,i)=>{const a=i/8*Math.PI*2;return [Math.sin(a),0,-1.25-Math.cos(a)]})
 return [pipe(eye,.16,0x565b5e,4,.05),pipe([[0,.5,-.1],[0,0,-.3]],.12,0x3d4143,4,.05)]
}
/** Grip along +Y from its butt at the origin, reel hanging to -Z. */
export function rodGrip():G[]{
 const cork=[0xb98f5f,0xa87f52,0xc59b6a,0xb0875a],g:G[]=[
  turned([[0,-.02],[.017,-.018],[.019,0],[.017,.012],[.0155,.016],[.0165,.1],[.0145,.17],[.0135,.19]],9,(k,i)=>k<4?0x2a2c2d:cork[(i*3+k)%4],{vary:.07}),
  turned([[.0135,.19],[.0125,.2],[.0125,.3],[.014,.31]],8,k=>k===1?0x26292b:0xb98a45,{vary:.05}),
  turned([[.014,.31],[.0165,.33],[.0155,.41],[.0125,.44],[.009,.455],[.0085,.56]],9,(k,i)=>k<3?cork[(i*5+k)%4]:0x303335,{vary:.07})]
 // The reel: foot, stem, body, spool with its line, the bail and the crank.
 g.push(pipe([[0,.2,-.014],[0,.3,-.014]],.005,0x3a3d3f,5),pipe([[0,.25,-.014],[0,.245,-.05],[0,.24,-.075]],.007,0x3a3d3f,6))
 g.push(turned([[0,-.038],[.022,-.036],[.027,-.018],[.025,.004],[.012,.008]],9,(k,i)=>(i+k)%3?0x33373a:0x3d4245,{vary:.06}).translate(0,.24,-.098))
 g.push(turned([[.012,.006],[.03,.008],[.031,.015],[.0235,.018],[.025,.034],[.0235,.049],[.029,.052],[.028,.06],[.01,.063],[0,.063]],12,(k,i)=>k===3||k===4?(i%2?0xc49a4a:0xb58a3c):k===2||k===5?0x9d7730:0x3b3f42,{vary:.06}).translate(0,.24,-.098))
 g.push(pipe([[-.034,.246,-.098],[-.038,.29,-.112],[-.02,.306,-.136],[.012,.306,-.138],[.036,.288,-.114],[.034,.246,-.098]],.0024,0x9da2a4,4))
 g.push(pipe([[.02,.23,-.098],[.052,.23,-.098],[.058,.208,-.09],[.06,.18,-.082]],.0038,0x8d9294,5),turned([[0,-.012],[.008,-.01],[.0095,.002],[.007,.014],[0,.016]],7,0x2b2d2e).rotateZ(-Math.PI/2).translate(.076,.178,-.081))
 return g
}
/** The float: red above, white below, a stem through both. Water line at the origin. */
export function floatModel():G[]{
 return [turned([[0,-.62],[.1,-.6],[.12,-.5],[.42,-.38],[.72,-.12],[.76,.0]],10,(k,i)=>k<2?0x6b5a44:i%2?0xe9e2cf:0xf2ecdc,{vary:.03}),
  turned([[.76,0],[.68,.24],[.42,.46],[.14,.56],[.11,.62],[.09,1.15],[0,1.18]],10,(k,i)=>k>3?0xe9d9a4:i%2?0xb8402e:0xc84a34,{vary:.04})]
}

type Coat={back:number,side:number[],belly:number,fin:number,bar?:number,dot?:number,slim:number,tall:number,snout:number,dorsal:[number,number,number][]}
/** Proportions and colours: height over length, how long the snout is, where the back fins stand [from, to, height]. */
const COATS:Record<string,Coat>={
 perch:{back:0x4f5a35,side:[0x8a8a4c,0x9a9656],belly:0xd9cfae,fin:0x9a5a40,bar:0x3f4a2e,slim:.095,tall:.245,snout:.1,dorsal:[[.3,.52,.085],[.55,.7,.055]]},
 trout:{back:0x56604a,side:[0x9d9a78,0xb38f78],belly:0xe0d6bd,fin:0x8d7a55,dot:0x3a3f33,slim:.09,tall:.2,snout:.13,dorsal:[[.42,.56,.06],[.74,.78,.022]]},
 carp:{back:0x5d5230,side:[0xa38a4c,0xb2995a],belly:0xdcc896,fin:0x7d5a37,slim:.13,tall:.285,snout:.1,dorsal:[[.36,.68,.06]]},
 pike:{back:0x46522f,side:[0x76804a,0x858d55],belly:0xddd6b4,fin:0x8a6a3e,dot:0xb7b47c,slim:.075,tall:.142,snout:.22,dorsal:[[.7,.82,.055]]}
}
/** A fish a metre long along +X, nose forward, hung by the lip at the origin. */
export function fishModel(id:string):G[]{
 const c=COATS[id]??COATS.trout,m=new Mold(),n=10,cuts=13
 const half=(t:number)=>{const nose=Math.min(1,t/c.snout)**.6,tail=t<.42?1:1-.80*((t-.42)/.46)**1.35;return Math.max(.1,nose*Math.max(.2,tail)*(t<c.snout?.42+.58*t/c.snout:1))}
 const at=(k:number,i:number):P=>{
  const t=k/(cuts-1)*.88,h=half(t),a=i/n*Math.PI*2,s=Math.sin(a),y=s*c.tall/2*h*(s<0?1.08:.95)
  return [-t,y-.004*Math.sin(t*3),Math.cos(a)*c.slim/2*h*(t>.6?1-(t-.6)*1.4:1)]
 }
 const tone=(k:number,i:number)=>{
  const s=Math.sin((i+.5)/n*Math.PI*2),t=(k+.5)/(cuts-1)
  if(s>.72)return c.back;if(s<-.72)return c.belly
  if(c.bar!==undefined&&s>-.4&&k>2&&k%2===1)return c.bar
  if(s>.2)return s>.5?c.back:c.side[0];return s<-.3?c.belly:c.side[t<.2?0:1]
 }
 for(let k=0;k+1<cuts;k++)for(let i=0;i<n;i++)m.face([at(k,i),at(k,(i+1)%n),at(k+1,(i+1)%n),at(k+1,i)],[-(k+.5)/(cuts-1)*.88,0,0],tone(k,i),.06)
 for(let i=1;i<n-1;i++)m.face([at(0,0),at(0,i),at(0,i+1)],[-.2,0,0],0x4a4638,.04)
 const fin=(p:P[],hex:number)=>{for(let i=1;i+1<p.length;i++){m.tri(p[0],p[i],p[i+1],hex,.1);m.tri(p[i+1],p[i],p[0],hex,.1)}}
 for(const [a,b,h] of c.dorsal){const y=(t:number)=>half(t)*c.tall*.46;fin([[-a,y(a),0],[-a-.03,y(a)+h,0],[-(a+b)/2,y(b)+h*.85,0],[-b-.02,y(b)+h*.35,0],[-b,y(b),0]],c.fin)}
 const w=.5*c.tall*.46*half(.88)/.5
 fin([[-.86,0,0],[-.9,w,0],[-1.02,c.tall*.62,0],[-.955,.012,0]],c.fin);fin([[-.86,0,0],[-.955,.012,0],[-1.02,-c.tall*.6,0],[-.9,-w,0]],c.fin)
 fin([[-.66,-half(.66)*c.tall*.5,0],[-.72,-half(.7)*c.tall*.5-.06,0],[-.76,-half(.76)*c.tall*.5,0]],c.fin)
 for(const s of [-1,1]){
  fin([[-.23,-.02,s*c.slim*.46],[-.31,-.055,s*(c.slim*.5+.05)],[-.33,-.02,s*(c.slim*.5+.035)]],c.fin)
  fin([[-.42,-half(.42)*c.tall*.48,s*.012],[-.5,-half(.5)*c.tall*.5-.045,s*.045],[-.5,-half(.5)*c.tall*.48,s*.012]],c.fin)
  // Eye and gill, and the spots of those that wear them.
  const eye=c.snout*.72,z=s*c.slim*.5*half(eye)*.97,e=.017
  for(const [r,hex,o] of [[1,0xd8c27a,.004],[.55,0x17160f,.0055]] as const){const p:P[]=Array.from({length:6},(_,i)=>{const a=i/6*Math.PI*2;return [-eye+Math.cos(a)*e*r,c.tall*.13*half(eye)+Math.sin(a)*e*r,z+s*o]});for(let i=1;i<5;i++)s>0?m.tri(p[0],p[i],p[i+1],hex,.02):m.tri(p[i+1],p[i],p[0],hex,.02)}
  if(c.dot!==undefined)for(let i=0;i<13;i++){
   const t=.24+i*.045,y=c.tall*half(t)*(.1+.24*((i*7%5)/5)),q=.0075+.004*(i%3),zz=s*(c.slim/2*half(t)*Math.sqrt(Math.max(.1,1-(y/(c.tall*half(t)*.5))**2))*(t>.6?1-(t-.6)*1.4:1)+.0022)
   const p:P[]=[[-t+q,y,zz],[-t,y+q,zz],[-t-q,y,zz],[-t,y-q,zz]];if(s<0)p.reverse();m.tri(p[0],p[1],p[2],c.dot,.05);m.tri(p[0],p[2],p[3],c.dot,.05)
  }
 }
 return [m.done()]
}
/** Metres from nose to tail for a weight: a fish grows in every direction at once. */
export const fishLength=(id:string,kg:number)=>(({perch:.38,trout:.45,carp:.40,pike:.56} as Record<string,number>)[id]??.45)*Math.cbrt(Math.max(.05,kg))
