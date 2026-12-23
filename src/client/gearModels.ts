import {Mold,block,fresh,pipe,plank,put,shade,turned,type G,type P} from './craft.ts'

// The recovery kit of the truck, in the flat facets of the camp: a twin compressor on its plate, the
// ribbed recovery boards and the tyre plug set. Metres.
const OCHRE=0x9f814a,RUBBER=0x2b2b2c,STEEL=0x8f908c,CAST=0xa9a89f,DARK=0x3d3e3f,PAINT=0x5c6a45,CANVAS=0x8d7f5c
const lie=(g:G,x:number,y:number,z:number)=>g.rotateZ(Math.PI/2).translate(x,y,z)

/** Stands on y=0, long side along X; the hose leaves at the +X end. */
export function compressor():G[]{
 fresh()
 const g:G[]=[block(.36,.016,.2,0,.034,0,PAINT,{c:.005})]
 for(const x of [-.15,.15])for(const z of [-.08,.08])g.push(put(turned([[.017,0],[.02,.008],[.013,.028],[0,.028]],7,RUBBER),x,0,z))
 // The motor: a ribbed can with a cap at each end.
 g.push(lie(turned([[0,-.105],[.038,-.105],[.05,-.092],[.05,-.07],[.047,-.068],[.047,.05],[.05,.052],[.05,.07],[.03,.078],[0,.078]],12,(k)=>k<3||k>5?0x4b4c4d:PAINT,{vary:.05}),-.07,.098,0))
 for(let i=0;i<5;i++){const a=-1.1+i*.55;g.push(block(.1,.005,.008,-.07,.098+Math.cos(a)*.049,Math.sin(a)*.049,0x6d7b54,{rx:a,c:.001}))}
 // Crank case, then two finned cylinders in a V.
 g.push(block(.09,.09,.1,.07,.088,0,CAST,{c:.012}))
 for(const s of [-1,1]){
  const l:[number,number][]=[[.03,0]];for(let i=0;i<5;i++){const y=.012+i*.013;l.push([.03,y],[.044,y+.001],[.044,y+.006],[.03,y+.007])}
  l.push([.034,.08],[.034,.098],[.022,.108],[0,.108])
  g.push(turned(l,10,(k)=>k>20?DARK:k%4===2?0xc2c1b8:STEEL,{vary:.07}).rotateX(s*.62).translate(.07,.118,s*.022))
  g.push(pipe([[.07,.205,s*.085],[.1,.215,s*.07],[.13,.19,s*.03],[.145,.15,0]],.006,0xa58055,6))
 }
 // Air chamber, gauge looking up at whoever kneels there, brass coupling.
 g.push(lie(turned([[0,-.03],[.018,-.03],[.024,-.022],[.024,.022],[.018,.03],[0,.03]],9,0x77787a),.148,.128,0))
 const face=turned([[0,-.012],[.026,-.012],[.028,0],[.028,.012],[.024,.012],[.024,.008],[0,.008]],12,(k)=>k>4?0xe2dcc6:DARK,{vary:.02}).rotateX(.5).translate(.148,.178,.02);g.push(face)
 g.push(block(.003,.003,.02,.144,.1875,.0265,0xa2402c,{rx:.5,ry:.7,c:.0005}))
 g.push(lie(turned([[0,-.025],[.009,-.025],[.009,-.004],[.013,-.002],[.013,.012],[.008,.014],[0,.014]],6,0xb08d4e),.182,.108,0))
 // Handle: two uprights and a rubbed grip.
 g.push(pipe([[-.155,.042,0],[-.158,.2,0],[-.135,.232,0]],.007,DARK,6),pipe([[.12,.042,-.075],[.115,.2,-.03],[.085,.232,0]],.007,DARK,6))
 g.push(lie(turned([[0,-.11],[.009,-.11],[.013,-.098],[.0115,-.03],[.0125,.03],[.013,.098],[.009,.11],[0,.11]],8,RUBBER,{wobble:.05}),-.025,.236,0))
 // Battery leads coiled at the back, one red and one black clamp.
 const coil:P[]=[];for(let i=0;i<=22;i++){const a=i*.8;coil.push([-.12+Math.cos(a)*.052,.046+i*.0009,-.14+Math.sin(a)*.045])}
 g.push(pipe(coil,.005,0x3a2f2c,5))
 for(const [x,c] of [[-.19,0x7f4133],[-.055,0x333334]] as const)g.push(block(.02,.012,.07,x,.012,-.17,c,{ry:x*3,rx:.12,c:.003}),block(.02,.01,.075,x,.026,-.17,c,{ry:x*3,rx:-.12,c:.003}),block(.012,.006,.024,x*1.02,.018,-.212,STEEL,{ry:x*3,c:.001}))
 shade(g);return g
}
/** One recovery board lying flat on y=0, 1.16 m along Z: hand holes at both ends, a studded bed between ribs. */
export function recoveryBoard():G[]{
 fresh()
 const g:G[]=[],m=new Mold(),v=.05,D=0x836b3f
 for(const s of [-1,1]){
  g.push(plank(1.1,.034,.03,s*.148,.018,0,OCHRE,{ry:Math.PI/2,c:.007,rough:.1}))
  // The ends rise like a shovel's lip so the tyre climbs on.
  g.push(block(.33,.024,.05,0,.021,s*.555,OCHRE,{c:.008,rx:s*-.12}),block(.27,.02,.035,0,.016,s*.452,OCHRE,{c:.006}))
  g.push(block(.04,.02,.09,0,.016,s*.5,OCHRE,{c:.005}))
 }
 g.push(block(.272,.012,.87,0,.01,0,D,{c:.003}))
 for(const x of [-.075,0,.075])g.push(plank(.84,.016,.012,x,.02,0,OCHRE,{ry:Math.PI/2,c:.003,rough:.1}))
 // Studs with their tops worn bright.
 for(let j=0;j<13;j++)for(let i=0;i<4;i++){
  const x=-.1125+i*.075,z=-.396+j*.066,w=.017,t=.007,h=.036,O:P=[x,.015,z]
  const A:P[]=[[x-w,.015,z-w],[x+w,.015,z-w],[x+w,.015,z+w],[x-w,.015,z+w]],B:P[]=[[x-t,h,z-t],[x+t,h,z-t],[x+t,h,z+t],[x-t,h,z+t]]
  for(let k=0;k<4;k++){const n=(k+1)%4;m.face([A[k],A[n],B[n],B[k]],O,OCHRE,v)}
  m.face(B,O,0xbda777,v)
 }
 g.push(m.done());shade(g);return g
}
/** The plug tool as it goes into the tread: tip at the origin, handle up along +Y. */
export function plugTool():G[]{
 fresh()
 const g=[turned([[0,-.03],[.0035,-.012],[.0045,.09],[.008,.092],[.008,.112],[0,.112]],6,(k)=>k<2?STEEL:DARK),
  turned([[0,-.055],[.011,-.055],[.015,-.044],[.0125,0],[.015,.044],[.011,.055],[0,.055]],8,0x7f4133).rotateZ(Math.PI/2).translate(0,.118,0)]
 shade(g);return g
}
/** The open roll the plugs come in, beside the wheel. */
export function plugKit():G[]{
 fresh()
 const g:G[]=[block(.3,.008,.19,0,.006,0,CANVAS,{c:.002}),block(.3,.007,.07,0,.014,.055,0x7c6f4f,{c:.002}),lie(turned([[0,-.15],[.018,-.15],[.022,-.1],[.022,.1],[.018,.15],[0,.15]],8,CANVAS,{wobble:.12}),0,.02,-.1)]
 for(let i=0;i<5;i++)g.push(block(.007,.006,.1,-.11+i*.026,.02,.01,0x4a3226,{c:.0015,ry:(i%2)*.06}))
 g.push(pipe([[.05,.02,.06],[.05,.022,-.05]],.0045,STEEL,5),block(.05,.02,.02,.05,.026,.075,0x7f4133,{c:.005}))
 g.push(put(turned([[.017,0],[.019,.004],[.019,.05],[.012,.058],[.012,.068],[0,.068]],8,(k)=>k>2?DARK:0xb9a566),.112,.012,.02))
 shade(g);return g
}
const JACKRED=0x86402f
/** The farm jack's bar on its foot, 1.24 m tall, standing on y=0; the truck is towards +Z. */
export function jackBar():G[]{
 fresh()
 const g:G[]=[block(.13,.014,.19,0,.009,0,CAST,{c:.004}),block(.07,.03,.09,0,.028,0,CAST,{c:.008}),block(.017,1.2,.042,0,.64,0,DARK,{c:.004,wear:.4})]
 for(let i=0;i<18;i++)g.push(block(.019,.018,.018,0,.12+i*.061,0,0x17181a,{c:.004,wear:0}))
 // The clamp on top and its bolt.
 g.push(block(.05,.075,.06,0,1.215,.004,JACKRED,{c:.01}),lie(turned([[0,-.045],[.009,-.045],[.009,.045],[0,.045]],6,STEEL),0,1.215,.02))
 shade(g);return g
}
/** What climbs the bar: two linked castings, the nose that takes the bumper (its top at y=0) and the pins. */
export function jackRunner():G[]{
 fresh()
 const g:G[]=[block(.062,.13,.082,0,-.05,.002,JACKRED,{c:.014}),block(.058,.07,.076,0,-.19,.002,JACKRED,{c:.012}),
  block(.05,.026,.12,0,-.014,.088,JACKRED,{c:.007}),block(.044,.05,.05,0,-.045,.058,JACKRED,{c:.01,rx:.5}),
  block(.014,.13,.02,.034,-.125,-.03,STEEL,{c:.004}),block(.014,.13,.02,-.034,-.125,-.03,STEEL,{c:.004})]
 for(const y of [-.03,-.09,-.19])g.push(lie(turned([[0,-.043],[.008,-.043],[.008,.043],[0,.043]],6,STEEL),0,y,.012))
 // The lever that turns it round to go down, and the spring behind.
 g.push(block(.012,.012,.055,.036,-.075,-.055,DARK,{c:.003,rx:-.5}),pipe([[-.02,-.02,-.05],[-.02,-.1,-.062],[-.02,-.17,-.05]],.007,STEEL,6))
 shade(g);return g
}
/** The handle: pivot at the origin, out along −Z. */
export function jackHandle():G[]{
 fresh()
 const g:G[]=[block(.05,.05,.07,0,0,-.03,JACKRED,{c:.012}),pipe([[0,0,-.05],[0,0,-.4],[0,.002,-.76]],.0145,DARK,8),turned([[0,-.075],[.014,-.075],[.0185,-.066],[.0175,0],[.0185,.062],[.013,.072],[0,.072]],8,RUBBER,{wobble:.05}).rotateX(Math.PI/2).translate(0,.002,-.71)]
 shade(g);return g
}
/** A cross wrench: the socket in use points along −X from the origin, the cross stands .3 m out. */
export function crossWrench():G[]{
 fresh()
 const g:G[]=[pipe([[0,0,0],[.3,0,0],[.47,0,0]],.009,STEEL,7),pipe([[.24,-.21,0],[.24,0,0],[.24,.21,0]],.009,STEEL,7),block(.036,.036,.036,.24,0,0,CAST,{c:.01})]
 const socket=()=>turned([[.011,-.03],[.0165,-.03],[.0165,.012],[.01,.022],[.01,.03]],6,DARK)
 g.push(socket().rotateZ(-Math.PI/2).translate(.012,0,0),socket().rotateZ(Math.PI/2).translate(.46,0,0),socket().translate(.24,-.2,0),socket().rotateX(Math.PI).translate(.24,.2,0))
 shade(g);return g
}
