import * as T from 'three'
import {paint,box,cyl,beam,V} from './procedural.ts'
import {seedRandom} from '../world.ts'

// The camp of the design picture, built in flat facets: a canvas ridge tent standing open with a
// lantern at the door, a rucksack, a fire ring under a tripod pot, a log to sit on, a chopping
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
const BARK=[0x5a4634,0x4c3b2d,0x67513b,0x544030],WOOD=0xc79f69,HEART=0xb1854f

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
function rock(r:number,seed:number){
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
const CANVAS=0xc6b894,SHADE=0x8b7d5c,HEM=0x6f7152,POLE=0x5d4836,ROPE=0xb9a67e

/** Reindeer: planes for flank, neck and head, thin legs, branching antlers. */
function reindeer(graze:boolean):G[]{
 const f=new Facets(graze?77:78),COAT=0x8d7c68,PALE=0xcdc3b0,DARK=0x54473b,HORN=0xa08a6c
 // A body part as six-sided rings; the underside is pale.
 const tube=(r:[number,number,number,number,number][],top:number,under:number)=>{
  const at=(k:number,i:number):P=>{const a=(i%6)/6*Math.PI*2+.52,[x,y,z,w,h]=r[k];return [x+Math.cos(a)*w,y+Math.sin(a)*h,z]}
  for(let k=0;k+1<r.length;k++)for(let i=0;i<6;i++)f.quad(at(k,i),at(k,i+1),at(k+1,i+1),at(k+1,i),i>=3&&i<5?under:top,.09)
  for(const [k,o] of [[0,1],[r.length-1,0]] as const)for(let i=1;i<5;i++)o?f.tri(at(k,0),at(k,i+1),at(k,i),top,.06):f.tri(at(k,0),at(k,i),at(k,i+1),top,.06)
 }
 tube([[0,1.02,-.78,.1,.13],[0,1,-.66,.21,.25],[0,.98,-.25,.25,.29],[0,.98,.2,.24,.3],[0,1.05,.52,.17,.24]],COAT,PALE)
 const n:[number,number,number]=graze?[0,.3,1.16]:[0,1.5,.92]
 tube(graze?[[0,1.06,.42,.13,.2],[0,.8,.8,.1,.15],[0,.46,1.02,.085,.12]]:[[0,1.08,.4,.14,.2],[0,1.3,.68,.11,.16],[0,1.48,.84,.09,.12]],PALE,PALE)
 tube(graze?[[0,.5,.98,.085,.1],[0,.3,1.14,.075,.08],[0,.1,1.24,.045,.05]]:[[0,1.53,.78,.085,.1],[0,1.5,.98,.075,.08],[0,1.4,1.2,.045,.05]],DARK,DARK)
 const g:G[]=[]
 for(const [x,z] of [[-.13,.42],[.13,.36],[-.13,-.56],[.13,-.62]])g.push(beam(V(x,.86,z),V(x*1.05,.42,z-(z<0?.09:0)),.1,COAT),beam(V(x*1.05,.42,z-(z<0?.09:0)),V(x*1.05,0,z),.055,DARK))
 g.push(beam(V(0,1.12,-.76),V(0,.98,-.86),.09,PALE))
 for(const s of [-1,1]){
  const o=V(s*.05,n[1]+.1,n[2]-.12),turn=(x:number,y:number,z:number)=>graze?V(o.x+s*x,o.y+y*.55+z*.2,o.z+y*.65-z*.5):V(o.x+s*x,o.y+y,o.z+z)
  const a=turn(.16,.22,-.16),b=turn(.27,.5,-.12),c1=turn(.2,.76,.05)
  g.push(beam(o,a,.035,HORN),beam(a,b,.03,HORN),beam(b,c1,.026,HORN),beam(a,turn(.1,.3,.12),.024,HORN),beam(b,turn(.32,.66,-.26),.022,HORN),beam(b,turn(.34,.6,.06),.02,HORN),beam(turn(.02,.04,-.02),turn(.03,.12,.22),.026,HORN),beam(turn(.04,-.02,-.02),turn(.16,.03,-.05),.04,COAT))
 }
 return [f.done(),...g]
}
export const campModels:Record<string,()=>G[][]>={
 reindeer:()=>[reindeer(false)],
 reindeer_graze:()=>[reindeer(true)],
 ridge_tent(){
  const f=new Facets(77),W=1.35,H=2.05,L=1.5,E=.34,n=5,p:G[]=[]
  // Roof: from the ridge to low side walls, the cloth sagging between ridge and eaves.
  const roof=(s:number,t:number,k:number):P=>{const z=-L+2*L*k/n,sag=Math.sin(Math.PI*t)*(.07+.05*Math.sin(Math.PI*k/n));return [s*(W*t-sag*.5),H-(H-E)*t-sag-.05*Math.sin(Math.PI*k/n)*(1-t),z]}
  const wall=(s:number,k:number):P=>[s*(W+.05),0,-L+2*L*k/n]
  const both=(s:number,a:P,b:P,d:P,e:P,out=CANVAS)=>{const [q,r]=s>0?[b,e]:[e,b];f.cloth(a,q,d,out,SHADE);f.cloth(a,d,r,out,SHADE)}
  for(const s of [-1,1])for(let k=0;k<n;k++){
   for(let j=0;j<3;j++)both(s,roof(s,j/3,k),roof(s,j/3,k+1),roof(s,(j+1)/3,k+1),roof(s,(j+1)/3,k))
   both(s,roof(s,1,k),roof(s,1,k+1),wall(s,k+1),wall(s,k),k%2?HEM:0x67694c)
  }
  // Back gable, closed.
  const top:P=[0,H,-L];f.cloth(top,[W,E,-L],[-W,E,-L],CANVAS,SHADE);f.cloth([W,E,-L],[W+.05,0,-L],[-W-.05,0,-L],HEM,SHADE);f.cloth([W,E,-L],[-W-.05,0,-L],[-W,E,-L],HEM,SHADE)
  // Door flaps: tied back to both sides, folded once.
  for(const s of [-1,1]){
   const a:P=[0,H,L],e:P=[s*W,E,L],g:P=[s*(W+.05),0,L],m:P=[s*.62,.86,L+.16],o:P=[s*.8,0,L+.2],put=(u:P,v:P,w:P,h=CANVAS)=>s>0?f.cloth(u,v,w,h,SHADE):f.cloth(u,w,v,h,SHADE)
   put(a,m,e);put(m,o,e,0xbaab86);put(o,g,e,0xb3a47f)
  }
  p.push(f.done(),box(2.5,.04,2.9,0,.02,.02,0x7a644a,.06))
  for(const z of [-L,L])p.push(cyl(.03,.035,H+.12,6,POLE).translate(0,(H+.12)/2,z))
  p.push(cyl(.025,.025,2*L,6,POLE).rotateX(Math.PI/2).translate(0,H-.02,0))
  for(const s of [-1,1])for(const z of [-L,L]){const q=V(s*W,E,z),e=V(s*(W+.62),.04,z*1.28);p.push(beam(q,e,.018,ROPE),beam(V(e.x-.02*s,0,e.z),V(e.x+.03*s,.14,e.z),.03,POLE))}
  // Within: a bed roll, a folded blanket, a small crate.
  p.push(pack(.78,.2,1.5,.05,0x8f4a35,5).translate(-.72,.05,-.2),pack(.62,.14,.42,.04,0xa2573d,6).translate(-.72,.24,.42),pack(.5,.34,.4,.03,0x8c6a42,7).translate(.72,.04,.62))
  // Lantern hanging from the ridge pole.
  const y=H-.62,z=L-.14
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
 chop_block(){
  const p:G[]=[log(.3,.58,41,11).rotateZ(Math.PI/2).translate(0,.29,0)]
  // The axe, its bit sunk in the block.
  const axe=[beam(V(0,0,0),V(.34,.05,0),.036,0x8d6238),beam(V(.34,.05,0),V(.62,.02,0),.034,0x9a6d40)]
  const f=new Facets(9),h=.055,S=0x4b4d4c,E=0xa7aaa7
  const a:P[]=[[-.05,.06,-.026],[.06,.06,-.026],[.06,.06,.026],[-.05,.06,.026]],b:P[]=[[-.05,-.05,-.022],[.05,-.05,-.022],[.05,-.05,.022],[-.05,-.05,.022]],e:P[]=[[-.085,-.2,-h*.06],[.075,-.2,-h*.06],[.075,-.2,h*.06],[-.085,-.2,h*.06]]
  f.quad(a[3],a[2],a[1],a[0],S)
  for(let i=0;i<4;i++){const j=(i+1)%4;f.quad(a[i],a[j],b[j],b[i],S);f.quad(b[i],b[j],e[j],e[i],i%2?S:E)}
  axe.push(f.done());p.push(...axe.map(g=>g.rotateZ(.3).rotateY(-.5).translate(-.03,.72,.02)))
  for(let i=0;i<5;i++){const t=i*1.7;p.push(box(.1,.02,.05,Math.cos(t)*.37,.012,Math.sin(t)*.36,0xb58c57,.12))}
  return [p]
 }
}
