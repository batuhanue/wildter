import * as T from 'three'
import {Mold,block,fresh,pipe,plank,put,shade,turned,type G,type P} from './craft.ts'

// Diesel by hand: the can with its cross-pressed sides, the shelf and filler on the truck's panel, the
// nozzle and its holster on the pump. Metres, flat facets, one shade each.
const RED=0x7c4334,DARK=0x343536,RUBBER=0x29292a,STEEL=0x8f908c,BRASS=0xa58a52,OCHRE=0x9f814a,FRAME=0x45463f

/** Stands on y=0, broad side along X, spout at the +X top corner. */
export function jerrycan():G[]{
 fresh()
 const g:G[]=[],m=new Mold(),O:P=[0,.2,0],v=.05
 // The two pressed halves: outline of the broad side, stepped in towards the face.
 const line=(k:number):[number,number][]=>{const X=.172-k,a=.012+k,b=.418-k,c=.04;return [[-X+c,a],[X-c,a],[X,a+c],[X,b-c*1.6],[X-c*1.5,b],[-X+c,b],[-X,b-c],[-X,a+c]]}
 const rings=[[0,.006],[0,.05],[.012,.074],[.04,.079]] as const
 for(const s of [-1,1]){
  for(let r=0;r+1<rings.length;r++){
   const A=line(rings[r][0]),B=line(rings[r+1][0]),z=rings[r][1]*s,w=rings[r+1][1]*s
   for(let i=0;i<8;i++){const j=(i+1)%8;m.face([[...A[i],z],[...A[j],z],[...B[j],w],[...B[i],w]],O,RED,v,r===1?.12:0)}
  }
  // The sunk panel, and the cross pressed into it that keeps the side stiff.
  const L=line(.04),M=line(.052),z=.079*s,w=.071*s,C:P=[0,.213,w]
  for(let i=0;i<8;i++){const j=(i+1)%8;m.face([[...L[i],z],[...L[j],z],[...M[j],w],[...M[i],w]],[0,.213,-s],RED,v);m.face([[...M[i],w],[...M[j],w],C],O,0x733d2f,v)}
  const e=Math.atan2(.26,.21)
  for(const r of [-e,e])g.push(plank(.33,.034,.013,0,.213,.072*s,RED,{rz:r,c:.005,rough:.08,wear:.2}))
  g.push(block(.07,.07,.016,0,.213,.073*s,RED,{rz:Math.PI/4,c:.006}))
 }
 g.unshift(m.done())
 // The weld between the halves, the feet, three grips, the spout with its cam lid.
 g.push(block(.352,.33,.012,0,.21,0,0x6d3a2e,{c:.004}),block(.27,.422,.012,0,.211,0,0x6d3a2e,{c:.004}),block(.25,.014,.1,0,.008,0,0x6d3a2e,{c:.004}))
 for(const z of [-.046,0,.046])g.push(pipe([[-.118,.412,z],[-.112,.452,z],[-.09,.462,z],[.022,.462,z],[.044,.452,z],[.05,.412,z]],.0085,RED,6))
 g.push(turned([[.03,0],[.03,.022],[.034,.024],[.034,.042],[.026,.05],[0,.05]],9,(k)=>k<1?STEEL:DARK,{vary:.06}).rotateZ(-.62).translate(.116,.396,0))
 g.push(block(.062,.009,.026,.112,.449,0,STEEL,{rz:-.62,c:.002}),pipe([[.12,.425,-.03],[.075,.452,-.03],[.075,.452,.03],[.12,.425,.03]],.0045,STEEL,5))
 shade(g);return g
}
/** The shelf for the can and the filler neck, in the truck's own metres; `open` with the cap off and hanging. */
export function truckSide(open:boolean):G[]{
 fresh()
 const g:G[]=[],z=-1.28
 g.push(block(.2,.014,.385,.8,.503,z,FRAME,{c:.004}),block(.012,.05,.385,.894,.522,z,FRAME,{c:.004}))
 for(const s of [-1,1]){
  g.push(block(.012,.05,.012,.8,.522,z+s*.187,FRAME,{c:.003}),plank(.47,.03,.012,.697,.735,z+s*.13,FRAME,{rz:Math.PI/2,c:.003,rough:.06}))
  g.push(block(.075,.03,.034,.712,.53,z+s*.13,FRAME,{c:.004}),block(.055,.026,.034,.672,.945,z+s*.13,FRAME,{c:.004}))
  for(const y of [.53,.945])g.push(turned([[.009,0],[.008,.006],[0,.007]],6,STEEL).rotateX(s*Math.PI/2).translate(.735,y,z+s*.147))
 }
 g.push(pipe([[.695,.76,z-.147],[.72,.76,z-.192],[.88,.76,z-.198],[.897,.76,z-.18],[.897,.76,z+.18],[.88,.76,z+.198],[.72,.76,z+.192],[.695,.76,z+.147]],.0075,FRAME,6))
 g.push(block(.02,.034,.06,.9,.76,z,DARK,{c:.005}))
 // The filler: a rubber seat, a steel neck, a cap with a grip across it.
 const out=(p:G,y=.385,q=z)=>p.rotateZ(-Math.PI/2).translate(.775,y,q)
 g.push(out(turned([[.066,0],[.064,.014],[.05,.018],[.048,.006],[0,.006]],12,(k)=>k>2?0x0d0d0e:RUBBER)))
 g.push(out(turned([[.042,.004],[.042,.026],[.036,.026],[.036,.008]],12,(k)=>k>1?0x101011:STEEL)))
 const cap=[turned([[.043,.02],[.046,.026],[.046,.042],[.04,.048],[0,.048]],10,DARK,{vary:.06}),block(.074,.016,.016,0,.054,0,DARK,{c:.004}),block(.006,.003,.018,0,.063,0,0x9a9b95,{c:.0008})]
 if(open)for(const c of cap)g.push(c.rotateZ(-Math.PI/2).rotateX(.5).translate(.772,.29,z+.055))
 else for(const c of cap)g.push(out(c))
 g.push(pipe(open?[[.785,.345,z+.03],[.8,.32,z+.05],[.81,.3,z+.055]]:[[.785,.335,z+.03],[.8,.31,z+.01],[.815,.352,z-.012]],.003,RUBBER,5))
 shade(g);return g
}
/** Held by its grip at the origin: the spout runs forward along +Z, the hose comes in at TAIL. */
export const TAIL:P=[0,-.15,-.15]
export function nozzle():G[]{
 fresh()
 const lie=(p:G,rx=Math.PI/2)=>p.rotateX(rx)
 const g:G[]=[pipe([[0,.005,.06],[0,.008,.14],[0,-.004,.2],[0,-.03,.255],[0,-.045,.275]],.0105,STEEL,8),block(.036,.05,.13,0,.004,.015,DARK,{c:.012}),
  lie(turned([[0,-.012],[.03,-.012],[.036,0],[.03,.012],[0,.012]],10,RUBBER)).translate(0,.007,.095),
  pipe([[0,-.004,-.03],[0,-.03,-.075],[0,-.075,-.11],[0,-.115,-.13]],.0175,RUBBER,8),
  lie(turned([[0,-.02],[.015,-.02],[.019,-.012],[.019,.012],[.014,.02],[0,.02]],7,BRASS),2.7).translate(0,-.132,-.139),
  pipe([[0,-.018,.062],[0,-.075,.052],[0,-.118,.005],[0,-.126,-.07],[0,-.108,-.118]],.006,DARK,6),
  pipe([[0,-.02,.045],[0,-.052,.02],[0,-.066,-.04],[0,-.07,-.072]],.0065,OCHRE,6),
  block(.03,.01,.05,0,.033,.005,OCHRE,{c:.003})]
 shade(g);return g
}
/** On the pump's bare side: X out from it, Y up from the road, Z along the lot. With the nozzle in its holster, or taken. */
export const HOSE=.0125
export function holster(taken:boolean):G[]{
 fresh()
 const g:G[]=[block(.02,.36,.2,.008,1.2,0,DARK,{c:.005}),block(.016,.075,.19,.012,1.44,0,OCHRE,{c:.004}),block(.006,.012,.13,.021,1.45,0,DARK,{c:.001}),block(.006,.008,.09,.021,1.428,0,DARK,{c:.001})]
 for(const s of [-1,1])g.push(block(.075,.15,.012,.05,1.27,s*.036,FRAME,{c:.004}))
 g.push(block(.012,.15,.082,.09,1.27,0,FRAME,{c:.004}),block(.07,.014,.075,.05,1.1,0,FRAME,{c:.003}))
 g.push(put(turned([[0,-.03],[.026,-.03],[.03,-.02],[.03,.02],[.02,.03],[0,.03]],8,BRASS).rotateZ(-Math.PI/2),.02,.7,-.24))
 if(!taken){
  const m=new T.Matrix4().makeRotationX(-1.35).setPosition(.05,1.17,.02)
  for(const p of nozzle()){p.applyMatrix4(m);g.push(p)}
  const e=new T.Vector3(...TAIL).applyMatrix4(m)
  g.push(pipe([[e.x,e.y,e.z],[.07,e.y-.12,e.z+.02],[.1,.78,.17],[.11,.56,.09],[.11,.5,-.06],[.09,.56,-.2],[.05,.69,-.245]],HOSE,RUBBER,7))
 }
 shade(g);return g
}
