import * as T from 'three'
import {paint,box,cyl,beam,V} from './procedural.ts'
import {seedRandom} from '../world.ts'
import {boughFir,boughLeaf,felledBirch,felledTrunk} from './chopModels.ts'
import {Mold,block as chunk,plank,turned} from './craft.ts'

// The camp of the design picture, built in flat facets: the bed roll and the lantern of the open
// tent, a rucksack, a fire ring under a tripod pot, a log to sit on, a chopping
// block with the axe left in it and split-length logs in a stack. Metres; sizes in PROP_SIZE.
type G=T.BufferGeometry
type P=[number,number,number]
const c=new T.Color()
/** Triangles with one shade each. */
export class Facets{
 pos:number[]=[];col:number[]=[];rng:()=>number
 constructor(seed:number){this.rng=seedRandom(seed)}
 tri(a:P,b:P,d:P,hex:number,vary=.05){
  c.setHex(hex).multiplyScalar(1+(this.rng()-.5)*2*vary)
  this.pos.push(...a,...b,...d);for(let i=0;i<3;i++)this.col.push(c.r,c.g,c.b)
 }
 quad(a:P,b:P,d:P,e:P,hex:number,vary=.05){this.tri(a,b,d,hex,vary);this.tri(a,d,e,hex,vary)}
 /** Cloth: seen from both sides, darker within. */
 cloth(a:P,b:P,d:P,out:number,inner:number,vary=.035){this.tri(a,b,d,out,vary);this.tri(a,d,b,inner,vary)}
 done(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(this.pos.length/3*2),2));g.computeVertexNormals();return g
 }
}
export const flat=(g:G)=>{const q=g.index?g.toNonIndexed():g;q.computeVertexNormals();return q}
const BARK=[0x7a5d42,0x684e38,0x8a6b4c,0x725640],WOOD=0xc79f69,HEART=0xb1854f

/** A sawn log along X: plates of bark in two rings, pale ends with a darker heart. */
function log(r:number,len:number,seed:number,sides=10){
 const f=new Facets(seed),rng=f.rng,cuts=[0,.3,.62,1],R=cuts.map(()=>Array.from({length:sides},()=>r*(.93+.12*rng())))
 const at=(k:number,i:number):P=>{const j=i%sides,a=j/sides*Math.PI*2;return [(cuts[k]-.5)*len,Math.sin(a)*R[k][j],Math.cos(a)*R[k][j]]}
 for(let k=0;k<3;k++)for(let i=0;i<sides;i++)f.quad(at(k,i),at(k+1,i),at(k+1,i+1),at(k,i+1),BARK[Math.floor(rng()*4)],.07)
 for(const k of [0,3]){
  const x=(cuts[k]-.5)*len
  for(let i=0;i<sides;i++){
   const a=at(k,i),b=at(k,i+1),q=(p:P,s:number):P=>[x,p[1]*s,p[2]*s],o:P=[x,0,0],face=(u:P,v:P,w:P,hex:number)=>k?f.tri(u,v,w,hex,.04):f.tri(u,w,v,hex,.04)
   face(o,q(b,.5),q(a,.5),HEART)
   for(const [s,t,hex] of [[.5,.9,WOOD],[.9,1,0x6d543c]] as const){face(q(a,s),q(b,s),q(b,t),hex);face(q(a,s),q(b,t),q(a,t),hex)}
  }
 }
 return f.done()
}
const rockGrey=[0x8b8a86,0x979590,0x7e7e7c,0xa29f97]
export function rock(r:number,seed:number){
 const rng=seedRandom(seed),g=new T.IcosahedronGeometry(r,0),p=g.attributes.position,seen=new Map<string,number>()
 for(let i=0;i<p.count;i++){const id=[p.getX(i),p.getY(i),p.getZ(i)].map(q=>q.toFixed(3)).join();let k=seen.get(id);if(!k){k=.84+.3*rng();seen.set(id,k)};p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.85,p.getZ(i)*k)}
 g.computeVertexNormals()
 const col:number[]=[];for(let i=0;i<p.count;i+=3){c.setHex(rockGrey[Math.floor(rng()*4)]);for(let k=0;k<3;k++)col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g
}
/** A flat-shaded box with clipped top edges: packs, cushions, crates. */
function pack(w:number,h:number,d:number,cut:number,hex:number,seed:number){
 const f=new Facets(seed),lay=(y:number,s:number):P[]=>{const x=w/2-s,z=d/2-s;return [[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z]]}
 const L=[lay(0,cut*.6),lay(cut,0),lay(h-cut,0),lay(h,cut)]
 for(let k=0;k<3;k++)for(let i=0;i<4;i++){const j=(i+1)%4;f.quad(L[k][i],L[k+1][i],L[k+1][j],L[k][j],hex,.07)}
 f.quad(L[3][0],L[3][3],L[3][2],L[3][1],hex);return f.done()
}

export const campModels:Record<string,()=>G[][]>={
 // What lies in the open tent (the tent itself is the packed model camp_tent).
 tent_gear(){
  const p:G[]=[chunk(2,.03,2.7,0,.015,0,0x7a644a,{vary:.06})],H=2.12
  // A quilted sleeping bag on its mat, the top turned back, a pillow; a slatted box with a mug and a book.
  p.push(chunk(.72,.05,1.72,-.56,.055,-.2,0x5d6b5a,{c:.015}))
  for(let i=0;i<8;i++)p.push(chunk(.62-(i>5?(i-5)*.05:0),.15,.2,-.56,.15,.42-i*.183,i%2?0x8f4a35:0x99523b,{c:.05,vary:.06}))
  p.push(chunk(.6,.05,.3,-.56,.245,.36,0xd0b98e,{c:.02,rx:.12}),chunk(.5,.13,.28,-.56,.15,.55,0xd4c7ab,{c:.05,vary:.05}))
  for(let i=0;i<3;i++){for(const e of [-1,1])p.push(plank(.48,.09,.018,.6,.09+i*.105,.45+e*.18,0x8c6a42,{vary:.1}),plank(.36,.09,.018,.6+e*.23,.09+i*.105,.45,0x8c6a42,{vary:.1,ry:Math.PI/2}));p.push(plank(.48,.02,.115,.6,.35,.33+i*.12,0x9a774c,{vary:.1}))}
  p.push(turned([[.035,0],[.04,.08],[.036,.085],[.032,.02],[0,.02]],8,0x5d7480).translate(.72,.36,.5),chunk(.17,.03,.12,.5,.376,.42,0x7c3f33,{c:.004,ry:.4}),chunk(.16,.022,.112,.503,.376,.422,0xd8ccb0,{c:.002,ry:.4}))
  // Lantern hanging from the ridge pole.
  const y=H-.62,z=1.22
  p.push(beam(V(0,H,z),V(0,y+.33,z),.012,0x2e2a24),flat(cyl(.03,.085,.08,8,0x2c2925)).translate(0,y+.29,z),flat(cyl(.066,.066,.17,8,0xffdf94,.02)).translate(0,y+.165,z),flat(cyl(.085,.095,.06,8,0x2c2925)).translate(0,y+.05,z))
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;p.push(box(.012,.2,.012,Math.cos(a)*.078,y+.17,z+Math.sin(a)*.078,0x2c2925))}
  return [p]
 },
 backpack(){
  const G1=0x59603c,G2=0x676e46,B=0x3c3a2c,p:G[]=[pack(.46,.56,.27,.06,G1,11),pack(.48,.17,.31,.06,G2,12).translate(0,.52,.01),pack(.3,.25,.12,.04,G2,13).translate(0,.07,.18)]
  for(const s of [-1,1]){p.push(pack(.11,.28,.2,.03,G2,14+s).translate(s*.27,.05,.01),box(.03,.44,.014,s*.12,.36,.175,B),box(.045,.04,.02,s*.12,.42,.185,0x9a8a62))}
  p.push(flat(cyl(.075,.075,.5,8,0x77704f,.05)).rotateZ(Math.PI/2).translate(0,.71,-.03))
  return [p.map(g=>g.rotateX(-.09))]
 },
 camp_fire(){
  const p:G[]=[flat(cyl(.56,.62,.05,12,0x2d2823,.12)).translate(0,.02,0)]
  for(let i=0;i<13;i++){const a=i/13*Math.PI*2,r=.17+.04*((i*7)%3);p.push(rock(r,20+i).translate(Math.cos(a)*.7,.13,Math.sin(a)*.7))}
  for(let i=0;i<8;i++){const a=(i+.4)/8*Math.PI*2;p.push(rock(.11,50+i).translate(Math.cos(a)*.64,.3,Math.sin(a)*.64))}
  // Charred sticks leaning in over the embers.
  for(let i=0;i<7;i++){const a=i*.9,l=.46;p.push(flat(cyl(.03,.042,l,6,i%3?0x3a2c22:0x5e432c,.15)).rotateZ(1.05).rotateY(a).translate(Math.cos(a)*.13,.18,-Math.sin(a)*.13))}
  for(let i=0;i<6;i++){const a=i*2.4;p.push(paint(new T.TetrahedronGeometry(.06),i%2?0xe0692a:0xb8431f,.1,i+1).translate(Math.cos(a)*.14,.1,Math.sin(a)*.14))}
  // Tripod of green poles, chain and pot.
  const top=V(0,1.5,0),iron=0x34332f
  for(let i=0;i<3;i++){const a=i*2.094+.5,d=V(Math.cos(a),0,Math.sin(a));p.push(beam(V(d.x*.8,0,d.z*.8),V(-d.x*.07,1.62,-d.z*.07),.045,0x3b342b))}
  p.push(flat(cyl(.05,.05,.09,6,0x2a2722)).translate(top.x,top.y-.01,0))
  for(let i=0;i<6;i++)p.push(box(i%2?.012:.04,.075,i%2?.04:.012,0,1.41-i*.066,0,0x57554f))
  p.push(beam(V(-.17,.86,0),V(0,1.05,0),.014,iron),beam(V(.17,.86,0),V(0,1.05,0),.014,iron))
  p.push(flat(cyl(.18,.13,.2,10,iron,.06)).translate(0,.76,0),flat(cyl(.2,.2,.03,10,0x45443f,.04)).translate(0,.87,0))
  return [p]
 },
 log_seat:()=>[[log(.3,1.95,31,11).translate(0,.28,0)]],
 log_stack(){
  const p:G[]=[],r=.17;let s=60
  ;[3,2].forEach((n,k)=>{for(let i=0;i<n;i++)p.push(log(r*(1+(s%3)*.04),1.35+.09*(s%2),s++,9).rotateX(s).translate((s%3-1)*.05,r+k*r*1.76,(i-(n-1)/2)*r*2.08))})
  return [p]
 },
 chop_block:()=>[block(true)],
 chop_block_bare:()=>[block(false)],
 felled_trunk:()=>[felledTrunk()],
 felled_birch:()=>[felledBirch()],
 bough_fir:()=>[boughFir()],
 bough_leaf:()=>[boughLeaf()]
}
/** The axe: head at the origin, haft along +X, bit down. A curved ash haft worn dark at the grip, a forged head with a ground edge. */
export function axeModel():G[]{
 const m=new Mold(),n=8,cut:[x:number,y:number,h:number,w:number][]=[[-.045,.004,.021,.012],[.02,.004,.022,.013],[.12,0,.0175,.0115],[.26,-.008,.0165,.011],[.4,-.004,.017,.0115],[.5,.006,.0175,.012],[.575,.004,.02,.0135],[.615,-.008,.027,.0155],[.632,-.012,.02,.012]]
 const ring=cut.map(([x,y,h,w])=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*Math.PI*2;return [x,y+Math.sin(a)*h,Math.cos(a)*w] as P}))
 for(let k=0;k+1<ring.length;k++)for(let i=0;i<n;i++){const j=(i+1)%n;m.face([ring[k][i],ring[k][j],ring[k+1][j],ring[k+1][i]],[(cut[k][0]+cut[k+1][0])/2,(cut[k][1]+cut[k+1][1])/2,0],k<2?0x8d7657:k<4?0xa48c69:k<6?0x7f6a4e:0x6d5a43,.07)}
 for(const [r,o] of [[ring[0],.1],[ring.at(-1)!,.5]] as const)for(let i=1;i<n-1;i++)m.face([r[0],r[i],r[i+1]],[o,0,0],0xb59b74,.05)
 // Head: slices from the poll down to the edge. Each: height, from and to along the haft, half thickness.
 const cutH:[y:number,a:number,b:number,t:number][]=[[.052,-.034,.034,.0145],[.046,-.037,.037,.0165],[.01,-.034,.034,.0205],[-.03,-.031,.031,.0165],[-.07,-.035,.043,.0105],[-.108,-.045,.062,.0055],[-.128,-.05,.072,.0008]]
 const tone=[0x54585a,0x4c5053,0x565a5c,0x5f6466,0x6c7173,0xa9adab]
 const Q=(k:number):P[]=>{const [y,a,b,t]=cutH[k];return [[a,y+(k===6?.012:0),-t],[b,y+(k===6?.014:0),-t],[b,y+(k===6?.014:0),t],[a,y+(k===6?.012:0),t]]}
 for(let k=0;k+1<cutH.length;k++){const A=Q(k),B=Q(k+1),c:P=[0,(cutH[k][0]+cutH[k+1][0])/2,0];for(let i=0;i<4;i++){const j=(i+1)%4;m.face([A[i],A[j],B[j],B[i]],c,tone[k],.05,i%2?.12:0)}}
 m.face(Q(0),[0,0,0],0x6a6e70,.04)
 return [m.done()]
}
/** A split log for the roof rack, along X. */
export const firewood=()=>log(.062,.98,77,7)
function block(withAxe:boolean):G[]{
 const p:G[]=[log(.3,.58,41,11).rotateZ(Math.PI/2).translate(0,.29,0)]
 // The axe, its bit sunk in the block.
 if(withAxe)p.push(...axeModel().map(g=>g.rotateZ(.3).rotateY(-.5).translate(-.03,.72,.02)))
 for(let i=0;i<5;i++){const t=i*1.7;p.push(box(.1,.02,.05,Math.cos(t)*.37,.012,Math.sin(t)*.36,0xb58c57,.12))}
 return p
}
