import {block,pipe,turned,type G,type P} from './craft.ts'

// The oars of a rowing boat. The oar lies along +X from its rowlock at the origin: the blade outside,
// the grip inside. The blade stands upright, as it does in the water.
export function oar():G[]{
 const ash=0xb08a5c,g:G[]=[],n=8,out=1.8,inn=.62
 const loom=(a:number,b:number,r0:number,r1:number,hex:number)=>turned([[r0,0],[r1,b-a]],n,hex,{vary:.05}).rotateZ(-Math.PI/2).translate(a,0,0)
 g.push(loom(-inn+.13,-.12,.021,.027,ash),loom(-.12,.12,.031,.031,0x5a3d2a),loom(.12,out-.52,.026,.019,ash),loom(-inn,-inn+.13,.017,.018,0x8a6a49))
 // Leather button that keeps it from slipping out, and the round end of the grip.
 g.push(loom(-.145,-.115,.045,.045,0x3f2b1f),loom(-inn-.018,-inn,.004,.017,0x8a6a49))
 // The blade: widest near its end, thick along the middle, a copper band round the tip.
 const w=[[1.24,.021],[1.34,.05],[1.5,.076],[1.66,.082],[1.76,.078]] as const
 for(let i=0;i+1<w.length;i++){const [a,p]=w[i],[b,q]=w[i+1],m=(a+b)/2;g.push(block(b-a+.004,p+q,.018,m,0,0,i%2?0xb8956a:0xad885c,{c:.006,vary:.05}))}
 g.push(block(.045,.158,.022,1.775,0,0,0xa06a42,{c:.006,vary:.06}),pipe([[1.2,0,0],[1.5,0,0],[1.74,0,0]] as P[],.016,ash,6))
 return g
}
/** A rowlock: a bronze horn on its plate, the oar through it along X. */
export function rowlock():G[]{
 const horn:P[]=[[0,.052,-.05],[0,.02,-.053],[0,-.018,-.04],[0,-.042,0],[0,-.018,.04],[0,.02,.053],[0,.052,.05]]
 return [pipe(horn,.0095,0x8d7a4e,6),pipe([[0,-.04,0],[0,-.1,0]],.011,0x7d6b45,6),block(.09,.016,.15,0,-.1,0,0x6d5d3d,{c:.004,vary:.05})]
}
