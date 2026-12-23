import {Mold,block,fresh,pipe,plank,put,turned,type G,type P} from './craft.ts'

// What the first missions are done with: steel pipe, brushwood, the mallet, the pot, the bed roll under
// the canvas. Flat facets, metres; the Android game bakes the same models.
const STEEL=0x8f948f,RUST=0x7f6a57,SOOT=0x3b3936,WOOD=0x8a6d49
const rusty=(k:number,i:number)=>(k*7+i*3)%11<2||k===8?RUST:(k+i)%4?STEEL:0x9ea39d
/** A steel pipe standing on y=0, one metre tall above ground: scaled to its height. */
export function pole():G[]{
 fresh()
 const l:[number,number][]=[[0,-.3],[.024,-.3]];for(let i=0;i<=9;i++)l.push([.0245+(i===6?.004:0),i/9*.97]);l.push([.021,1],[0,1])
 return [turned(l,8,rusty,{vary:.06})]
}
/** The same pipe where it was left: one end on a stone, half in the grass. */
export function pipeLying():G[]{
 fresh()
 const l:[number,number][]=[[0,-.9],[.03,-.9]];for(let i=0;i<=8;i++)l.push([.031,-.88+i*.215],[.031,-.78+i*.215]);l.push([.038,.86],[.038,.96],[.026,.97],[0,.97])
 const m=new Mold(),s:P[]=[[-.13,0,-.1],[.12,0,-.12],[.15,0,.09],[-.1,0,.12]],t:P[]=[[-.08,.13,-.06],[.07,.15,-.07],[.09,.13,.05],[-.06,.14,.07]]
 for(let i=0;i<4;i++){const j=(i+1)%4;m.face([s[i],s[j],t[j],t[i]],[0,.05,0],0x8b8a83,.1)}m.face(t,[0,.05,0],0x9c9a90,.05)
 return [turned(l,8,rusty,{vary:.08}).rotateZ(Math.PI/2-.2).translate(0,.19,0),put(m.done(),-.62,0,0)]
}
/** An armful of dry sticks, some of them forked. */
export function brushwood():G[]{
 fresh()
 const g:G[]=[],r=new Mold().rng,hues=[0x7b6145,0x6a523b,0x8a7354,0x5d4a37]
 for(let i=0;i<13;i++){
  const a=(r()-.5)*.9+(i%4===0?1.2:0),x=(r()-.5)*.24,z=(r()-.5)*.26,y=.03+i*.013,l=.34+r()*.18,c=Math.cos(a),s=Math.sin(a),k=.012+r()*.008,b=(r()-.5)*.09
  const at=(t:number,o=0,h=0):P=>[x+c*l*t-s*o,y+h+Math.abs(t)*.03,z+s*l*t+c*o]
  g.push(pipe([at(-1),at(-.3,b),at(.35,b*.6,.02),at(1,-b,.05)],k,hues[i%4],5,.1))
  if(i%2)g.push(pipe([at(.35,b*.6,.02),at(.62,.09,.08),at(.86,.15,.13)],k*.62,hues[(i+1)%4],4,.1))
 }
 return g
}
/** The mallet: grip at the origin, head up, striking face ahead (-Z). */
export function mallet():G[]{
 fresh()
 return [plank(.36,.034,.028,0,.18,0,0x94754f,{rz:Math.PI/2,vary:.05}),block(.1,.1,.2,0,.37,0,WOOD,{c:.018,vary:.07}),block(.106,.106,.018,0,.37,-.07,0x5b5a55,{c:.004}),block(.106,.106,.018,0,.37,.07,0x5b5a55,{c:.004})]
}
/** The pot, standing on y=0, with water in it. */
export function pot():G[]{
 fresh()
 const g:G[]=[turned([[0,0],[.12,0],[.142,.02],[.147,.07],[.147,.19],[.156,.196],[.156,.204],[.141,.204],[.139,.165],[0,.165]],14,k=>k<3?SOOT:k>7?0x5d7f84:k===3?0x74746f:0x9b9d98,{vary:.045})]
 for(const s of [-1,1])g.push(pipe([[s*.146,.16,-.04],[s*.186,.168,-.03],[s*.186,.168,.03],[s*.146,.16,.04]],.007,0x5f5f5b,5))
 return g
}
/** Mat, sleeping bag and a rolled jacket for a pillow, along Z. */
export function bedroll():G[]{
 fresh()
 const g:G[]=[block(.74,.04,1.86,0,.02,0,0x5d6b5a,{c:.012})]
 for(let i=0;i<8;i++)g.push(block(.64-(i>5?(i-5)*.05:0),.14,.2,0,.11,-.56+i*.183,i%2?0x8f7a4e:0x9a8456,{c:.05,vary:.06}))
 g.push(block(.62,.05,.28,0,.2,-.5,0xd0b98e,{c:.02,rx:-.12}),turned([[0,-.24],[.075,-.24],[.09,-.2],[.09,.2],[.075,.24],[0,.24]],9,0x59603c,{vary:.08}).rotateZ(Math.PI/2).translate(0,.12,-.79))
 return g
}
