import {block,fresh,pipe,put,shade,turned,type G,type P} from './craft.ts'

// The motor saw, in the flat facets of the camp. The bar runs out along +X from the origin, where it leaves the body;
// up is +Y, the clutch side with bar and chain is -Z. Metres.
const HOOD=0x9a5a34,COVER=0x8b8a7e,DARK=0x343536,RUBBER=0x272829,STEEL=0xa3a29a,CHAIN=0x55544f,CREAM=0xc9bd9d
const across=(g:G,x:number,y:number,z:number)=>g.rotateX(Math.PI/2).translate(x,y,z)
export const BAR={long:.43,high:.072,z:-.075} as const
/** Body, handles, bar. */
export function motorSaw():G[]{
 fresh()
 const g:G[]=[]
 // Crank case with the tanks, and the hood over the cylinder: two steps down towards the rear grip.
 g.push(block(.24,.075,.13,-.135,-.03,.005,DARK,{c:.014,vary:.05}),block(.2,.075,.125,-.14,.036,.008,HOOD,{c:.02,wear:.25,vary:.05}),block(.115,.036,.1,-.105,.086,.01,HOOD,{c:.014,rz:.05,wear:.3,vary:.05}))
 g.push(block(.075,.04,.105,-.205,.076,.008,CREAM,{c:.012,rz:.32,vary:.04}))
 // Air filter knob, spark lead, the muffler with its grille and a sooted mouth.
 g.push(turned([[.017,0],[.019,.006],[.015,.014],[0,.016]],8,RUBBER).translate(-.1,.105,.01),pipe([[-.055,.082,.03],[-.03,.082,.036],[-.02,.055,.034],[-.024,.03,.026]],.0055,RUBBER,6))
 g.push(block(.036,.062,.085,-.004,.03,.024,0x5f5c55,{c:.008,vary:.08}));for(let i=0;i<3;i++)g.push(block(.004,.005,.06,.016,.016+i*.014,.024,0x302d29,{c:.0008}))
 g.push(across(turned([[0,-.01],[.01,-.01],[.012,.01],[.006,.012],[.006,.002],[0,.002]],7,0x2a2523),.012,.052,.045))
 // Recoil starter on the far side: a dished cover with vents, the cord's handle on top.
 g.push(across(turned([[0,-.012],[.058,-.012],[.064,-.002],[.06,.01],[.03,.016],[0,.017]],14,(k)=>k>2?COVER:0x74736a,{vary:.04}),-.12,.002,.082))
 for(let i=0;i<7;i++){const a=i/7*Math.PI*2;g.push(block(.026,.006,.004,-.12+Math.cos(a)*.043,.002+Math.sin(a)*.043,.0955,0x3a3b3b,{rz:a,c:.0008}))}
 g.push(block(.05,.012,.014,-.072,.066,.083,RUBBER,{c:.004,rz:-.3}),pipe([[-.078,.06,.083],[-.092,.03,.084]],.0028,0xd0c7ae,5))
 // Fuel and oil caps low on the same side.
 for(const [x,c] of [[-.215,0x6d6a5f],[-.028,0x4a4b49]] as const)g.push(across(turned([[.014,-.004],[.016,0],[.016,.008],[.011,.012],[0,.012]],8,c),x,-.034,.074),block(.02,.004,.004,x,-.034,.087,0x2f302f,{rz:.6,c:.001}))
 // Clutch cover over the end of the bar, two nuts, the spikes that lean on the wood.
 g.push(block(.15,.082,.026,-.07,-.006,-.083,HOOD,{c:.012,wear:.3,vary:.05}),block(.05,.05,.01,-.112,-.004,-.098,0x874c2d,{c:.006}))
 for(const x of [-.052,-.024])g.push(across(turned([[.0085,-.006],[.0085,.003],[.0045,.004],[.0045,.008],[0,.008]],6,STEEL).rotateX(Math.PI),x,-.002,-.098))
 for(let i=0;i<4;i++)g.push(block(.022,.011,.007,.012,-.038+i*.018,-.054,STEEL,{rz:i%2?.12:-.12,c:.003,vary:.07}))
 // The front handle: a rubbed loop from the hood round to the far side; the hand guard ahead of it.
 const loop:P[]=[[-.075,-.045,.078],[-.066,.02,.108],[-.056,.098,.098],[-.05,.138,.05],[-.05,.142,-.02],[-.056,.11,-.066],[-.062,.05,-.07]]
 g.push(pipe(loop,.0115,RUBBER,8),pipe([loop[3],[-.05,.1405,.015] as P,loop[4]],.0145,0x1f2021,8))
 g.push(block(.008,.066,.128,.006,.12,-.005,DARK,{rz:-.2,c:.004,vary:.05}),block(.007,.02,.09,-.002,.076,-.008,DARK,{rz:-.1,c:.003}))
 // The rear grip with its trigger, and the plate a boot stands on.
 g.push(pipe([[-.225,.062,.004],[-.285,.066,.004],[-.335,.048,.004],[-.352,.006,.004],[-.33,-.036,.004],[-.24,-.05,.004]],.0145,DARK,8),pipe([[-.26,.067,.004],[-.318,.06,.004]],.0172,0x1f2021,8))
 g.push(block(.032,.011,.012,-.278,.044,.004,0x6b4a35,{rz:-.35,c:.003}),block(.05,.01,.012,-.285,.086,.004,0x2a2b2b,{rz:-.05,c:.004}),block(.085,.01,.07,-.298,-.055,.004,DARK,{c:.004}))
 // Guide bar: a plate with a rounded nose and a long slot.
 const H=BAR.high/2,z=BAR.z;g.push(block(BAR.long-.03,BAR.high-.012,.0052,BAR.long/2-.02,0,z,STEEL,{c:.0012,vary:.03}))
 g.push(across(turned([[H-.006,-.0026],[H-.006,.0026],[0,.0028]],16,STEEL,{vary:.03}),BAR.long-.036,0,z),across(turned([[0,-.0028],[H-.006,-.0026],[0,-.0025]],16,STEEL,{vary:.03}),BAR.long-.036,0,z))
 g.push(block(.15,.007,.0062,.1,.002,z,0x4c4b47,{c:.001}),block(.075,.02,.0062,.26,.002,z,0x7a4a33,{c:.004}),across(turned([[.0055,-.0036],[.0055,.0036],[0,.004]],8,0x5a5954),BAR.long-.036,0,z))
 shade(g);return g
}
/** The chain, one link's pitch of which the view slides along: `links` cutters round the bar. */
export const LINKS=46
export function chainPath(u:number):[x:number,y:number,turn:number]{
 // u 0..1 once round: out along the top, round the nose, back below, round the sprocket under the cover.
 const h=BAR.high/2-.002,a=BAR.long-.036,b=-.055,l=a-b,c=Math.PI*h,all=2*l+2*c;let d=((u%1)+1)%1*all
 if(d<l)return [b+d,h,0]
 d-=l;if(d<c){const t=d/h;return [a+Math.sin(t)*h,Math.cos(t)*h,-t]}
 d-=c;if(d<l)return [a-d,-h,Math.PI]
 d-=l;const t=d/h;return [b-Math.sin(t)*h,-Math.cos(t)*h,Math.PI-t]
}
/** One link: a tie strap, and on it a chrome cutter with its raker. */
export function chainLink():G[]{
 return [block(.0195,.0068,.0075,0,0,0,CHAIN,{c:.0014,vary:.1}),block(.0088,.0064,.0095,-.003,.0052,0,0xc2c0b6,{c:.0012,rz:.12,vary:.06}),block(.0032,.0048,.0036,.0068,.0044,0,CHAIN,{c:.0006})]
}
/** A bottle of two-stroke mix. */
export function mixBottle():G[]{
 fresh();const g:G[]=[block(.09,.15,.055,0,.075,0,0x7d8a4c,{c:.014,vary:.04}),block(.074,.07,.057,0,.078,0,CREAM,{c:.003,vary:.03}),put(turned([[.017,0],[.017,.012],[.021,.013],[.021,.034],[0,.036]],9,0xa2512f),-.02,.15,0,0)]
 shade(g);return g
}
