import {Mold,pipe,turned,type G,type P} from './craft.ts'

// What a felled tree turns into: the bare trunk with its stubs, and the boughs that still have to come off.
const BARK=[0x6b5540,0x5d4936,0x75604a,0x655039],BIRCH=[0xcfc8b8,0xc2baa8,0xd8d2c4,0x6d655a,0xcbc3b2],PALE=0xd8b888
/** The trunk along X, butt end at -X: the pale faces are where it was cut. */
export function felledTrunk(bark=BARK):G[]{
 const l:[number,number][]=[[0,-3.04],[.3,-3.12],[.47,-3.0],[.5,-2.9]]
 for(let i=0;i<=8;i++)l.push([.49-i*.017+(i%3===1?.012:0),-2.7+i*.68])
 l.push([.35,2.96],[.33,3.0],[0,3.03])
 const g:G[]=[turned(l,11,(k,i)=>k<2?(k?0xc7a472:PALE):k>=l.length-3?0xcfae7c:bark[(i*7+(k>>1)*3)%bark.length],{vary:.07,wobble:.07}).rotateZ(-Math.PI/2)]
 // Knots where boughs broke off on the way down.
 for(let i=0;i<7;i++){const a=.5+i*1.9,x=-2+i*.72,r=.43-i*.012,c=Math.cos(a),s=Math.sin(a);g.push(pipe([[x,c*r*.9,s*r*.9],[x+.07,c*(r+.09),s*(r+.09)]],.045,i%2?0x7a624a:PALE,5,.06))}
 return g
}
export const felledBirch=()=>felledTrunk(BIRCH)
/** One flat spray, seen from both sides. */
function spray(m:Mold,a:P,b:P,wide:number,drop:number,hex:number){
 const d=[b[0]-a[0],b[2]-a[2]],l=Math.hypot(d[0],d[1])||1,nx=-d[1]/l*wide,nz=d[0]/l*wide,q:P=[a[0]*.55+b[0]*.45,a[1]*.5+b[1]*.5+drop*.5,a[2]*.55+b[2]*.45]
 const L:P=[q[0]+nx,q[1]-drop,q[2]+nz],R:P=[q[0]-nx,q[1]-drop,q[2]-nz]
 for(const [x,y,z,h] of [[a,L,q,0],[L,b,q,.05],[b,R,q,.05],[R,a,q,0]] as [P,P,P,number][]){m.tri(x,y,z,hex,.09,h);m.tri(z,y,x,hex,.09,0)}
}
/** A bough along X, stub at the left end, rising and nodding at the tip. */
export function boughFir():G[]{
 const at=(t:number):P=>[t*1.5,.12+.52*t-.2*t*t,.05*Math.sin(t*5)],m=new Mold(),tones=[0x44533a,0x4f5e3b,0x5a6941,0x3b4a34]
 for(let i=0;i<9;i++){
  const t=.24+i*.085,p=at(t),long=(.42-.3*Math.abs(t-.45))*(1-t*.35)
  for(const s of [-1,1])spray(m,p,[p[0]+long*.75,p[1]-.02-.05*(i%3),p[2]+s*long],.1,.055,tones[(i*3+(s>0?1:0))%4])
 }
 spray(m,at(.86),[1.68,.36,.03],.06,.04,tones[2])
 for(let i=0;i<4;i++){const p=at(.35+i*.14);spray(m,p,[p[0]+.26,p[1]+.1-.02*i,p[2]+(i%2?-.08:.08)],.05,.03,tones[(i*2+1)%4])}
 return [pipe([at(0),at(.3),at(.65),at(1)],.036,0x64503c,5,.08),m.done()]
}
export function boughLeaf():G[]{
 const at=(t:number):P=>[t*1.35,.1+.6*t-.2*t*t,0],m=new Mold(),tones=[0x6a773f,0x788348,0x5c6a3b,0x828a4d]
 // Leafy twigs: small sprays round a few forks, each nodding outwards.
 for(const [c,r,n] of [[[.62,.42,.22],.3,8],[[.74,.47,-.24],.3,8],[[1.02,.52,.08],.32,10],[[1.28,.48,-.06],.28,8],[[.98,.42,-.3],.24,5],[[1.05,.41,.34],.24,5]] as [P,number,number][])for(let i=0;i<n;i++){
  const a=i*2.4+c[0]*7,e=.75-1.25*(i+.5)/n,k=Math.sqrt(1-e*e),d:P=[Math.cos(a)*k,e,Math.sin(a)*k],l=r*(.75+m.rng()*.5)
  spray(m,[c[0]+d[0]*r*.2,c[1]+d[1]*r*.3,c[2]+d[2]*r*.2],[c[0]+d[0]*l,c[1]+d[1]*l*.75-.05,c[2]+d[2]*l],l*.36,.04,tones[(i*3+n)%4])
 }
 return [pipe([at(0),at(.35),at(.7),at(.95)],.036,0x6c5a45,5,.08),pipe([at(.35),[.66,.4,.24],[.9,.44,.36]],.022,0x6c5a45,4,.08),pipe([at(.42),[.76,.46,-.25],[1,.46,-.32]],.022,0x6c5a45,4,.08),m.done()]
}
