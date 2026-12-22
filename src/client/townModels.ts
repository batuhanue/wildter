import * as T from 'three'
import {seedRandom} from '../world.ts'
import {box,cyl,beam,V,paint,loose} from './procedural.ts'

// Models of the planned towns, built in code like the other procedural props: no download, one
// draw call per kind. White paint takes the site's tint.
type Part=T.BufferGeometry
const WOOD=0x7d6248,DARK=0x54412f,PLANK=0x8f7252,SLATE=0x5f666b,STONE=0x8d8a82,TYRE=0x1f2021,GLASS=0x26333a

// Pitched roof along X with closed gables: ridge at y+rise.
function gable(w:number,d:number,y:number,rise:number,roof:number,wall:number,over=.25,x=0,z=0):Part[]{
 const half=d/2+over,l=Math.hypot(half,rise),a=Math.atan2(rise,half),out:Part[]=[]
 for(const s of [-1,1])out.push(paint(new T.BoxGeometry(w+over*2,.09,l+.04).rotateX(s*a).translate(x,y+rise/2,z+s*half/2),roof,.07,3+s))
 // Standing seams.
 for(let i=0;i<=Math.round(w/.6);i++)for(const s of [-1,1])out.push(paint(new T.BoxGeometry(.05,.05,l).rotateX(s*a).translate(x-w/2+i*w/Math.round(w/.6),y+rise/2+.06,z+s*half/2),roof,.1,i+7))
 const g=new T.BufferGeometry(),k=rise*(1-over/half),X=w/2
 const p=[x-X,y,z-d/2,x-X,y,z+d/2,x-X,y+k,z,x+X,y,z+d/2,x+X,y,z-d/2,x+X,y+k,z]
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()
 out.push(paint(g,wall,.05,5))
 return out
}
function posts(w:number,d:number,h:number,t:number,hex:number):Part[]{
 return [-1,1].flatMap(a=>[-1,1].map(b=>box(t,h,t,a*w/2,h/2,b*d/2,hex,.08)))
}
function wheel(r:number,w:number,x:number,z:number):Part[]{
 return [cyl(r,r,w,14,TYRE,.08).rotateZ(Math.PI/2).translate(x,r,z),cyl(r*.55,r*.55,w+.03,10,0x9a9c9c,.05).rotateZ(Math.PI/2).translate(x,r,z)]
}
// Side outline (z along the car, y up) pulled across the width, narrower at the top.
function shell(outline:[number,number][],w:number,hex:number,taper=0):Part{
 const s=new T.Shape(outline.map(([z,y])=>new T.Vector2(z,y)))
 const g=new T.ExtrudeGeometry(s,{depth:w-.12,bevelEnabled:true,bevelSize:.05,bevelThickness:.06,bevelSegments:2,steps:1}).translate(0,0,-(w-.12)/2).rotateY(-Math.PI/2)
 const p=g.attributes.position;g.computeBoundingBox();const b=g.boundingBox!
 for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1-taper*(p.getY(i)-b.min.y)/(b.max.y-b.min.y)))
 g.computeVertexNormals()
 return paint(g,hex,.015,9)
}
function stall(a:number,b:number):Part[][]{
 const p=posts(2.7,1.8,2.1,.09,WOOD)
 p.push(box(2.7,.08,.85,0,.92,.6,PLANK,.1),box(2.7,.8,.05,0,.48,.98,WOOD,.12),box(2.7,.05,.6,0,.5,-.5,PLANK,.1))
 for(let i=0;i<9;i++)p.push(paint(new T.BoxGeometry(.334,.04,2.35).rotateX(.3).translate(-1.336+i*.334,2.34,0),i%2?b:a,.03,i),loose(new T.PlaneGeometry(.334,.26).translate(-1.336+i*.334,1.9,1.13),i%2?b:a,(_,y)=>(2.03-y)*3,g=>paint(g,i%2?b:a,.03,i)))
 // Crates of produce on the counter.
 ;[0xc4552f,0xd9a13a,0x6f9a45,0x8a3b4a].forEach((c,i)=>{
  p.push(box(.56,.16,.6,-.96+i*.64,1.03,.6,0xa98658,.1))
  for(let k=0;k<6;k++)p.push(paint(new T.IcosahedronGeometry(.1,0).translate(-1.12+i*.64+(k%3)*.16,1.13,.47+Math.floor(k/3)*.24),c,.15,k))
 })
 return [p]
}
// A square of crop, two metres wide: tapered blades around their stems.
function crop(n:number,h:number,w:number,base:number,tip:number,lean:number,rows:number):Part[][]{
 const rng=seedRandom(n),pos:number[]=[],col:number[]=[],nor:number[]=[],a=new T.Color(base),b=new T.Color(tip)
 for(let i=0;i<n;i++){
  const row=(i%rows+.5)/rows*2-1,x=row+(rng()-.5)*(rows>8?.24:.12),z=rng()*2-1,f=rng()*Math.PI,H=h*(.82+rng()*.26),dx=Math.cos(f)*w,dz=Math.sin(f)*w,l=rng()*6.28
  pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x+Math.cos(l)*lean*H,H,z+Math.sin(l)*lean*H)
  const k=.85+rng()*.3
  col.push(a.r*k,a.g*k,a.b*k,a.r*k,a.g*k,a.b*k,b.r*k,b.g*k,b.b*k)
  for(let q=0;q<3;q++)nor.push(0,1,0)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*6),2))
 return [[g]]
}
const blob=(r:number,x:number,y:number,z:number,hex:number,s=1)=>paint(new T.IcosahedronGeometry(r,1).scale(1,.75,1).translate(x,y,z),hex,.14,s)

export const townModels:Record<string,()=>Part[][]>={
 // Two posts, a line that sags under the wash: sheets, shirts and trousers.
 clothesline(){
  const p:Part[]=[],sag=(x:number)=>1.78-.16*(1-(x/2.2)**2),hang=(x:number,w:number,h:number,hex:number,cut=0)=>{
   const g=new T.PlaneGeometry(w,h,3,3).translate(x,sag(x)-h/2,0),q=g.attributes.position
   for(let i=0;i<q.count;i++)if(cut&&q.getY(i)<sag(x)-h*.3)q.setX(i,x+(q.getX(i)-x)*(1-cut))
   p.push(loose(g,hex,(_,y)=>Math.max(0,sag(x)-y)*1.7,g=>paint(g,hex,.05,Math.round(x*9)+31)))
   for(const s of [-1,1])p.push(box(.02,.07,.03,x+s*w*.42,sag(x)+.01,0,0xb98f56))
  }
  for(const s of [-1,1])p.push(cyl(.045,.055,1.95,6,WOOD,.08).translate(s*2.25,.975,0),box(.07,.07,.95,s*2.25,1.8,0,WOOD,.08))
  for(let i=0;i<8;i++){const a=-2.2+i*.55,b=a+.55;p.push(beam(V(a,sag(a),0),V(b,sag(b),0),.014,0xcfc9ba),beam(V(a,sag(a),.4),V(b,sag(b),.4),.014,0xcfc9ba))}
  hang(-1.45,1.15,1.05,0xe6e0d2);hang(-.45,.62,.62,0x7f98a3,.28);hang(.3,.6,.6,0xb5684f,.28);hang(1.35,1.1,.95,0xd8cfae)
  return [p]
 },
 shed(){
  const p:Part[]=[box(3,2,2.4,0,1.02,0,0xe4d9c8,.06)]
  for(let i=0;i<13;i++)p.push(box(.05,2,.03,-1.45+i*.241,1.02,1.21,0xb9ab96,.08))
  p.push(box(.9,1.7,.05,.5,.9,1.23,0x8a7a66,.08),box(.6,.5,.05,-.8,1.35,1.23,GLASS,.05),box(.7,.06,.07,-.8,1.63,1.24,0xf2efe6),box(.7,.06,.07,-.8,1.07,1.24,0xf2efe6))
  p.push(...gable(3,2.4,2,.75,SLATE,0xe4d9c8))
  return [p]
 },
 greenhouse(){
  const p:Part[]=[box(5,.35,3,0,.17,0,0x8b8a83,.08)]
  const pane=0xb7cfd0,bar=0xf0f2ef
  for(const s of [-1,1]){
   p.push(box(4.9,1.3,.03,0,1,s*1.45,pane,.05),paint(new T.BoxGeometry(4.9,.03,1.72).rotateX(s*.55).translate(0,2.08,s*.73),0xc6dadb,.05,s+3))
   for(let i=0;i<=7;i++)p.push(box(.05,1.35,.06,-2.45+i*.7,1,s*1.47,bar,.02),paint(new T.BoxGeometry(.05,.06,1.72).rotateX(s*.55).translate(-2.45+i*.7,2.1,s*.73),bar,.02,i))
   p.push(box(.03,1.3,2.9,s*2.45,1,0,pane,.05),box(.06,1.35,.06,s*2.47,1,-.45,bar),box(.06,1.35,.06,s*2.47,1,.45,bar))
  }
  p.push(...gable(4.9,2.9,1.63,.9,pane,pane,0).slice(-1),box(4.95,.07,.07,0,2.55,0,bar),box(4.95,.07,.07,0,1.65,1.47,bar),box(4.95,.07,.07,0,1.65,-1.47,bar))
  return [p]
 },
 stall:()=>stall(0xb5382c,0xf1ebdf),
 stall_green:()=>stall(0x4e7f4c,0xf1ebdf),
 stall_yellow:()=>stall(0xd9b35c,0xf4ecd8),
 gazebo(){
  const p:Part[]=[cyl(2.6,2.65,.3,8,STONE,.08).translate(0,.15,0)]
  for(let i=0;i<8;i++){
   const a=(i+.5)*Math.PI/4,x=Math.cos(a)*2.2,z=Math.sin(a)*2.2,b=(i+1.5)*Math.PI/4
   p.push(box(.14,2.5,.14,x,1.55,z,0x6d523a,.06),beam(V(x,2.75,z),V(Math.cos(b)*2.2,2.75,Math.sin(b)*2.2),.12,0x6d523a))
   if(i%4)p.push(beam(V(x,1.05,z),V(Math.cos(b)*2.2,1.05,Math.sin(b)*2.2),.08,0x7d6248))
  }
  p.push(cyl(.35,2.9,1.35,8,0x7a5a42,.08).rotateY(Math.PI/8).translate(0,3.45,0),cyl(.05,.42,.5,8,0x7a5a42,.05).translate(0,4.3,0))
  return [p]
 },
 well(){
  const p:Part[]=[]
  for(let k=0;k<3;k++)for(let i=0;i<11;i++){const a=(i+k*.5)*.5712;p.push(paint(new T.BoxGeometry(.5,.28,.26).rotateY(-a+Math.PI/2).translate(Math.cos(a)*.82,.15+k*.29,Math.sin(a)*.82),STONE,.14,i+k))}
  p.push(cyl(.72,.72,.04,14,0x182024).translate(0,.5,0))
  for(const s of [-1,1])p.push(box(.12,1.9,.12,s*.85,1.4,0,DARK,.08))
  p.push(cyl(.07,.07,1.7,8,WOOD).rotateZ(Math.PI/2).translate(0,1.7,0),cyl(.13,.1,.26,8,PLANK).translate(0,1.25,0),box(.02,.35,.02,0,1.5,0,0xb8a98a),...gable(1.9,1.3,2.15,.5,0x6e4a38,WOOD,.12))
  return [p]
 },
 stone_wall(){
  const p:Part[]=[],rng=seedRandom(17)
  for(let k=0;k<4;k++)for(let x=-1.5;x<1.46;){
   const w=Math.min(1.5-x,.26+rng()*.32),h=.23,g=new T.BoxGeometry(w-.02,h,.52-k*.035,1,1,1),q=g.attributes.position
   for(let i=0;i<q.count;i++)q.setZ(i,q.getZ(i)+Math.sin(x*9+k*5)*.02)
   p.push(paint(g.translate(x+w/2,.11+k*.225,0),[0x97938a,0x858278,0xa39e92,0x7c7a72][Math.floor(rng()*4)],.1,k+1));x+=w
  }
  return [p]
 },
 hedge(){
  const rng=seedRandom(5),core=[box(2.9,.8,.5,0,.42,0,0x33431f,.15)],leaf:Part[]=[]
  for(let i=0;i<16;i++){
   const s=.85+rng()*.35,g=new T.PlaneGeometry(s,s).rotateX((rng()-.5)*1.2).rotateY(rng()*Math.PI).translate(-1.4+i*.187,.42+rng()*.42,(rng()-.5)*.5)
   const n=g.attributes.normal;for(let k=0;k<n.count;k++)n.setXYZ(k,0,.9,g.attributes.position.getZ(k)>0?.43:-.43)
   leaf.push(paint(g,0xdfe8c8,.08,i+1))
  }
  return [core,leaf]
 },
 garden_bed(){
  const p:Part[]=[box(3,.22,1.15,0,.11,0,WOOD,.1),box(2.86,.05,1.02,0,.22,0,0x4a3626,.12)]
  for(let i=0;i<8;i++)for(const z of [-.27,.27])p.push(blob(.15+(i%3)*.02,-1.25+i*.357,.32,z,[0x5f8a3a,0x7da04a,0x4d7836][(i+(z>0?1:0))%3],i+1))
  for(let i=0;i<5;i++)p.push(paint(new T.IcosahedronGeometry(.05,0).translate(-1.1+i*.55,.42,(i%2-.5)*.5),[0xc8402e,0xe0b23c][i%2],.05,i))
  return [p]
 },
 silo(){
  const p:Part[]=[cyl(1.7,1.7,7.6,20,0xc3c9cb,.03).translate(0,3.8,0),cyl(.2,1.78,1.2,20,0xaeb5b8,.04).translate(0,8.2,0)]
  for(let i=1;i<10;i++)p.push(cyl(1.73,1.73,.07,20,0x9aa1a4,.02).translate(0,i*.76,0))
  for(let i=0;i<20;i++)p.push(box(.4,.04,.05,0,.4+i*.38,1.82,0x6d7478))
  p.push(box(.05,7.6,.05,-.2,3.8,1.82,0x6d7478),box(.05,7.6,.05,.2,3.8,1.82,0x6d7478))
  return [p]
 },
 gas_tank(){
  const p:Part[]=[cyl(.62,.62,2.9,18,0xf0f1ee,.02).rotateX(Math.PI/2).translate(0,1.05,0)]
  for(const s of [-1,1])p.push(paint(new T.SphereGeometry(.62,16,8).scale(1,1,.6).translate(0,1.05,s*1.45),0xf0f1ee,.02,2),box(1,.5,.25,0,.25,s*.95,0x8d8f8c,.05))
  p.push(cyl(.16,.16,.2,10,0xb23a2c).translate(0,1.75,0))
  return [p]
 },
 kayak_rack(){
  const p=[...posts(4.6,2,2.1,.12,WOOD),...gable(4.8,2.2,2.1,.5,SLATE,WOOD,.2)]
  ;[[.55,.45,0xd8a22e],[.55,-.45,0xc8462f],[1.3,.45,0x2f7f8c],[1.3,-.45,0xd8a22e]].forEach(([y,z,c],i)=>p.push(paint(new T.SphereGeometry(1,14,8).scale(1.95,.17,.31).translate(0,y,z),c,.03,i+1)))
  for(const x of [-1.5,1.5])for(const y of [.35,1.1])p.push(box(.08,.08,2,x,y,0,WOOD,.08))
  return [p]
 },
 parasol(){
  const p:Part[]=[cyl(.03,.03,2.3,8,0xd9d2c2).translate(0,1.15,0),cyl(.08,1.3,.42,8,0xe7dcc0,.04).translate(0,2.25,0),loose(new T.CylinderGeometry(1.3,1.3,.17,16,1,true).translate(0,1.96,0),0xd9c9a4,(_,y)=>(2.04-y)*3),cyl(.55,.55,.05,14,PLANK,.08).translate(0,.74,0),cyl(.25,.3,.06,12,0x55585a).translate(0,.03,0)]
  for(let i=0;i<3;i++){const a=i*2.09;p.push(box(.4,.04,.4,Math.cos(a)*.95,.45,Math.sin(a)*.95,WOOD,.1),box(.3,.44,.3,Math.cos(a)*.95,.22,Math.sin(a)*.95,DARK,.08))}
  return [p]
 },
 planter(){
  const p:Part[]=[box(1.5,.42,.5,0,.21,0,0x75604a,.1)]
  for(let i=0;i<7;i++)p.push(blob(.17,-.6+i*.2,.5,(i%2-.5)*.18,0x5d8238,i+1),paint(new T.IcosahedronGeometry(.065,0).translate(-.6+i*.2,.64,(i%2-.5)*.24),[0xd8576a,0xf0d8e0,0xe2a33a][i%3],.05,i))
  return [p]
 },
 hay_rows(){
  const p:Part[]=[]
  for(let k=0;k<2;k++)for(let i=0;i<3-k;i++){const x=(i-(2-k)/2)*1.32,y=.66+k*1.14;p.push(cyl(.65,.65,1.2,16,0xc9ad62,.08,undefined).rotateX(Math.PI/2).translate(x,y,0),cyl(.4,.4,1.22,12,0xb99b52,.06).rotateX(Math.PI/2).translate(x,y,0))}
  return [p]
 },
 crop_wheat:()=>crop(150,.95,.02,0xa9873e,0xe2c06c,.16,12),
 crop_corn(){
  const rng=seedRandom(3),leaves=crop(110,2,.05,0x47662b,0x7c9a44,.3,3)
  for(let i=0;i<12;i++)leaves[0].push(cyl(.015,.025,2.1,4,0x6f7f3a,.1).translate((i%3+.5)/3*2-1,1.05,-.85+Math.floor(i/3)*.55+rng()*.1),cyl(.05,.02,.24,5,0xd6b75a,.1).translate((i%3+.5)/3*2-1,2.15,-.85+Math.floor(i/3)*.55))
  return leaves
 },
 crop_veg(){
  const p:Part[]=[]
  for(let i=0;i<3;i++){p.push(box(.38,.12,2,(i-1)*.667,.03,0,0x4d3827,.12));for(let k=0;k<4;k++)p.push(blob(.19+(k%2)*.03,(i-1)*.667,.2,-.75+k*.5,[0x5b8638,0x6f9845][(i+k)%2],i*4+k))}
  return [p]
 },
 parked_car(){
  const body=0xf4f4f2,p:Part[]=[shell([[-2.02,.34],[2.0,.34],[2.06,.62],[1.98,.84],[1.02,.95],[-1.9,.98],[-2.06,.8]],1.72,body),shell([[-1.82,.93],[1.0,.93],[.34,1.42],[-1.3,1.44],[-1.72,1.3]],1.5,GLASS,.1)]
  p.push(paint(new T.BoxGeometry(1.24,.05,1.6).translate(0,1.47,-.5),body,.01,2))
  for(const s of [-1,1])for(const z of [.34,-.62])p.push(beam(V(s*.74,.95,z===.34?.95:z),V(s*.66,1.45,z===.34?.32:z),.07,body))
  for(const s of [-1,1])p.push(beam(V(s*.74,.95,-1.86),V(s*.66,1.45,-1.36),.09,body),box(.34,.13,.06,s*.62,.72,2.05,0xf6f1d8),box(.2,.2,.06,s*.72,.76,-2.05,0x8f1f18),box(.16,.1,.1,s*.92,1.0,.72,body))
  for(const z of [-1.3,1.28])for(const x of [-.78,.78])p.push(...wheel(.33,.22,x,z))
  p.push(box(1.7,.14,.1,0,.42,2.07,0x2c2e30),box(1.7,.14,.1,0,.42,-2.07,0x2c2e30))
  return [p]
 },
 tractor(){
  const body=0xf4f4f2,p:Part[]=[box(.62,.55,1.5,0,1.02,.85,body,.03),box(.5,.4,.08,0,1.02,1.62,0x2a2c2e),box(1.1,.12,1.3,0,.86,-.6,0x2f3234)]
  for(const x of [-.8,.8]){p.push(...wheel(.78,.36,x,-.62),...wheel(.42,.26,x*.85,1.18),box(.38,.07,1.1,x,1.62,-.62,body,.03))}
  for(const x of [-.5,.5])for(const z of [-1.1,.1])p.push(box(.06,1.15,.06,x,2,z,0x2a2c2e))
  p.push(box(1.2,.08,1.45,0,2.58,-.5,body,.03),box(1.02,.7,.02,0,2.15,.12,GLASS),box(1.02,.7,.02,0,2.15,-1.12,GLASS),box(.45,.5,.4,0,1.35,-.75,0x26282a),cyl(.05,.05,.9,8,0x3a3c3e).translate(.24,1.7,1.1),cyl(.17,.17,.04,12,0x202224).rotateX(1).translate(0,1.6,-.12))
  return [p]
 },
 log_truck(){
  const p:Part[]=[box(.9,.2,8,0,.85,-.2,0x2f3234,.05),shell([[2.2,.75],[3.95,.75],[4.0,1.5],[3.75,1.7],[3.5,2.55],[2.2,2.6]],2.25,0xa8372a),box(2.0,.62,.05,0,2.05,3.66,GLASS).rotateX(0),box(2.2,.3,.12,0,.75,4.02,0x33363a)]
  for(const s of [-1,1])p.push(box(.05,.6,.8,s*1.13,2.05,2.95,GLASS),box(.4,.18,.08,s*.8,1.2,4.02,0xf6f1d8))
  for(const z of [3.1,-1.9,-3.1])for(const x of [-.95,.95])p.push(...wheel(.48,.36,x,z))
  for(const z of [-3.6,-1.2,1.3])for(const x of [-1.12,1.12])p.push(box(.1,1.7,.1,x,1.8,z,0x33363a))
  for(let k=0;k<4;k++)for(let i=0;i<5-(k%2);i++){const g=cyl(.2,.22,5.8+(i*3+k)%4*.12,9,0x5b4532,.12).rotateX(Math.PI/2);p.push(g.translate((i-(4-(k%2))/2)*.43,1.2+k*.37,-1.2),cyl(.19,.19,6.3,9,0xcfae7f,.06).rotateX(Math.PI/2).translate((i-(4-(k%2))/2)*.43,1.2+k*.37,-1.2))}
  return [p]
 },
 boathouse(){
  const p:Part[]=[box(5,2.6,6,0,2.6,0,0x9a3b2e,.07),box(5.6,.16,6.8,0,1.22,0,PLANK,.1)]
  for(const x of [-2.4,0,2.4])for(const z of [-2.9,0,2.9])p.push(cyl(.13,.15,1.3,8,DARK,.08).translate(x,.6,z))
  for(const s of [-1,1]){for(let i=0;i<20;i++)p.push(box(.03,2.6,.05,s*2.52,2.6,-2.85+i*.3,0x82301f,.1));p.push(box(.05,.75,.75,s*2.54,2.75,-1.2,GLASS),box(.05,.75,.75,s*2.54,2.75,1.2,GLASS),box(.07,.08,.9,s*2.55,3.16,1.2,0xf2efe6),box(.07,.08,.9,s*2.55,3.16,-1.2,0xf2efe6))}
  p.push(box(2.6,2.1,.06,0,2.35,3.03,0x6d3024,.1),box(2.8,.1,.1,0,3.45,3.04,0xf2efe6),box(.1,2.1,.1,0,2.35,3.05,0xf2efe6))
  p.push(...gable(6,5,3.9,1.7,SLATE,0x9a3b2e,.35).map(g=>g.rotateY(Math.PI/2)))
  return [p]
 },
 // Deck and parapets fill the site box: y runs from the stream bed to the top of the parapet.
 stone_bridge(){
  const p:Part[]=[],arch=new T.Shape([new T.Vector2(-.5,0),new T.Vector2(-.38,0)])
  arch.absellipse(0,0,.38,.62,Math.PI,0,true,0);arch.lineTo(.5,0);arch.lineTo(.5,1);arch.lineTo(-.5,1);arch.closePath()
  for(const s of [-1,1])p.push(paint(new T.ExtrudeGeometry(arch,{depth:.09,bevelEnabled:false,curveSegments:16}).rotateY(-Math.PI/2).translate(s*.455+.045,0,0),0x8f8b81,.1,s+3))
  p.push(box(.84,.05,1,0,.72,0,0x7d7a72,.08))
  // Coursed masonry on the long faces, left open over the arch, and capping stones on the parapet.
  const rng=seedRandom(8),tone=[0xa9a497,0x969185,0xb5afa1,0x87837a]
  for(const s of [-1,1]){
   for(let k=0;k<8;k++)for(let i=0;i<24;i++){
    const y=.06+k*.12,z=-.5+(i+(k%2?.5:0)+.5)/24
    if(z>.49||(z/.4)**2+(y/.67)**2<1)continue
    p.push(box(.014,.112,1/24-.0025,s*.503,y,z,tone[Math.floor(rng()*4)],.06))
   }
   for(let i=0;i<16;i++)p.push(box(.13,.06,1/16-.0015,s*.455,1.02,-.5+(i+.5)/16,tone[Math.floor(rng()*3)],.05))
  }
  for(const s of [-1,1])for(let i=0;i<=18;i++){const a=i*Math.PI/18;p.push(paint(new T.BoxGeometry(.012,.09,.035).rotateX(-(a-Math.PI/2)).translate(s*.505,Math.sin(a)*.66,-Math.cos(a)*.4),i%2?0xaaa599:0x827e74,.06,i))}
  return [p]
 },
 wood_bridge(){
  const p:Part[]=[]
  for(let i=0;i<26;i++)p.push(box(.96,.04,1/26-.005,0,.56,-.5+(i+.5)/26,PLANK,.16))
  for(const s of [-1,1]){
   p.push(box(.07,.08,1,s*.4,.49,0,DARK,.08),box(.035,.035,1,s*.47,.97,0,WOOD,.08),box(.03,.03,1,s*.47,.78,0,WOOD,.08))
   for(let i=0;i<=6;i++)p.push(box(.045,.46,.018,s*.47,.77,-.49+i*.98/6,DARK,.08))
   for(const z of [-.34,.34])p.push(box(.08,.48,.03,s*.38,.24,z,DARK,.1))
  }
  return [p]
 }
}
