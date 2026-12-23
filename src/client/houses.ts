import * as T from 'three'
import {seedRandom} from '../world.ts'
import {box,beam,V,paint} from './procedural.ts'

// Houses built in code to stand beside the painted models: board by board, each with its own
// shade, rot and sun marks painted into the vertices. No texture, one draw call per kind.
type Part=T.BufferGeometry
const TRIM=0xe3dccb,STONE=[0x8f897c,0x7e786c,0xa49b86,0x959080],ROOF=0x3f4245,GLASS=0x27343b,DOOR=0x5f6f5e
let rng=seedRandom(1)

/** Paints from the ground up: damp and dark at the foot, sun-bleached above. */
function weather(g:Part,hex:number,vary:number,foot=.35){
 g=g.index?g.toNonIndexed():g
 const p=g.attributes.position,c=new Float32Array(p.count*3),col=new T.Color(hex),own=1+(rng()-.5)*2*vary
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),k=own*(1-foot*Math.max(0,1-y/1.1))
  c[i*3]=col.r*k;c[i*3+1]=col.g*k;c[i*3+2]=col.b*k
 }
 g.setAttribute('color',new T.BufferAttribute(c,3))
 if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2))
 return g
}
type Face=(u:number,y:number,out:number)=>[number,number,number]
// A wall as a frame of reference: u along it, out away from the house. turn: 0 front (+Z), 1 right, 2 back, 3 left.
const face=(turn:number,off:number,x=0,z=0):Face=>(u,y,out)=>{
 const o=off+out
 return turn===0?[x+u,y,z+o]:turn===1?[x+o,y,z-u]:turn===2?[x-u,y,z-o]:[x-o,y,z+u]
}
function slab(f:Face,turn:number,u:number,y:number,out:number,w:number,h:number,t:number,hex:number,vary=.05,foot=.35){
 const side=turn%2===1
 return weather(new T.BoxGeometry(side?t:w,h,side?w:t).translate(...f(u,y,out)),hex,vary,foot)
}
/** Upright boards from y0 up to a top line; gable walls pass a sloping top. */
function boards(f:Face,turn:number,w:number,y0:number,top:(u:number)=>number,hex:number,step=.34):Part[]{
 const n=Math.max(1,Math.round(w/step)),s=w/n,out:Part[]=[]
 // A dark panel behind closes the gaps between the boards.
 const B=[f(-w/2,y0,-.03),f(w/2,y0,-.03),f(w/2,top(w/2),-.03),f(0,top(0),-.03),f(-w/2,top(-w/2),-.03)],back=new T.BufferGeometry()
 back.setAttribute('position',new T.Float32BufferAttribute([B[0],B[1],B[2],B[0],B[2],B[3],B[0],B[3],B[4]].flat(),3));back.computeVertexNormals()
 out.push(weather(back,new T.Color(hex).multiplyScalar(.55).getHex(),0))
 for(let i=0;i<n;i++){
  const a=-w/2+i*s,b=a+s,ha=top(a),hb=top(b),t=rng()*.025
  const q=[[a,y0,t],[b,y0,t],[b,hb,t],[a,ha,t]].map(([u,y,o])=>f(u,y,o))
  // The ridge can fall inside a board: a fifth point keeps the gable's tip.
  const mid=a<0&&b>0&&top(0)>Math.max(ha,hb)?f(0,top(0),t):null
  const tri=mid?[q[0],q[1],q[2],q[0],q[2],mid,q[0],mid,q[3]]:[q[0],q[1],q[2],q[0],q[2],q[3]]
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tri.flat(),3));g.computeVertexNormals()
  out.push(weather(g,hex,.13))
 }
 return out
}
function footing(w:number,d:number,h:number,x=0,z=0):Part[]{
 const out:Part[]=[]
 for(let turn=0;turn<4;turn++){
  const f=face(turn,(turn%2?w:d)/2+.03,x,z),l=turn%2?d:w,n=Math.round(l/.62)
  for(let i=0;i<n;i++)out.push(slab(f,turn,-l/2+(i+.5)*l/n,h/2,0,l/n*.98,h*(.9+.16*rng()),.1+.06*rng(),STONE[Math.floor(rng()*4)],.1,.3))
 }
 return out
}
// A pane that can light up: 2 and its own number in the uv channel (fade.ts).
const pane=(g:Part)=>{const n=g.attributes.position.count,k=2+rng()*.99,uv=new Float32Array(n*2);for(let i=0;i<n;i++)uv[i*2]=k;g.setAttribute('uv',new T.BufferAttribute(uv,2));return g}
function win(f:Face,turn:number,u:number,y:number,w=1,h=1.25):Part[]{
 const o:Part[]=[pane(slab(f,turn,u,y,.02,w,h,.05,GLASS,.12,0)),slab(f,turn,u,y+h/2+.06,.06,w+.3,.13,.1,TRIM,.05,0),slab(f,turn,u,y-h/2-.06,.08,w+.34,.12,.14,TRIM,.05,0)]
 for(const s of [-1,1])o.push(slab(f,turn,u+s*(w/2+.05),y,.05,.12,h,.08,TRIM,.05,0))
 o.push(slab(f,turn,u,y,.045,.05,h,.05,TRIM,.05,0),slab(f,turn,u,y+h*.12,.045,w,.05,.05,TRIM,.05,0))
 return o
}
function door(f:Face,turn:number,u:number,y0:number,w=1,h=2.1,hex=DOOR):Part[]{
 return [slab(f,turn,u,y0+h/2,.02,w,h,.06,hex,.05,.1),slab(f,turn,u,y0+h+.07,.06,w+.3,.14,.1,TRIM,.05,0),
  ...[-1,1].map(s=>slab(f,turn,u+s*(w/2+.06),y0+h/2,.05,.13,h,.09,TRIM,.05,.1)),slab(f,turn,u+w*.36,y0+1,.07,.06,.14,.06,0x2b2b2a,.05,0)]
}
/** A pitched roof with its ridge along X: long sheets, each a little different, seams and barge boards. */
function roof(w:number,d:number,y:number,rise:number,hex:number,over=.45,x=0,z=0,sheet=.8):Part[]{
 const half=d/2+over,l=Math.hypot(half,rise*(half/(d/2))),drop=rise*(over/(d/2)),a=Math.atan2(rise,d/2),W=w+over*2,n=Math.round(W/sheet),out:Part[]=[]
 const cy=y+(rise-drop)/2
 for(const s of [-1,1]){
  for(let i=0;i<n;i++){
   const u=x-W/2+(i+.5)*W/n
   out.push(weather(new T.BoxGeometry(W/n+.01,.08+.03*rng(),l).rotateX(s*a).translate(u,cy+.05,z+s*half/2),hex,.13,0))
   if(i)out.push(weather(new T.BoxGeometry(.05,.07,l).rotateX(s*a).translate(u-W/n/2,cy+.11,z+s*half/2),hex,.1,0))
  }
  for(const e of [-1,1])out.push(weather(new T.BoxGeometry(.09,.24,l+.05).rotateX(s*a).translate(x+e*W/2,cy-.02,z+s*half/2),TRIM,.05,0))
 }
 out.push(weather(new T.BoxGeometry(W,.12,.3).translate(x,y+rise+.1,z),hex,.1,0))
 return out
}
// Gutters under both eaves and a downpipe at one end of each, all inside the roof's own outline.
const ZINC=0x5a5f60
const GUTTERS:Record<string,{w:number,d:number,eave:number,rise:number,over:number,turned?:boolean,z?:number}>={
 two_story_house:{w:8.4,d:6.4,eave:5.5,rise:2.1,over:.45},balcony_townhouse:{w:7.6,d:6.6,eave:5.6,rise:2.4,over:.45,turned:true},
 barn:{w:12.4,d:8.2,eave:4.3,rise:3.1,over:.5,turned:true},church:{w:9.2,d:6.6,eave:4.2,rise:3.1,over:.4,turned:true,z:-1.4}}
/** Where the water leaves the pipes, in metres on the model: x, y, z and the way it runs (SPOUTS in rainView.ts). */
export const mouth=(id:string)=>{
 const g=GUTTERS[id];return [1,-1].map(s=>{const x=s*(g.w/2-.16),z=s*(g.d/2+.27),a=s>0?0:Math.PI;return g.turned?[-z,.3,x+(g.z??0),a-Math.PI/2]:[x,.3,z,a]})
}
function gutters(id:string):Part[]{
 const {w,d,eave,rise,over,turned,z=0}=GUTTERS[id],out:Part[]=[],drop=rise*(over/(d/2)),y=eave-drop-.03,b=d/2+over-.09
 for(const s of [1,-1]){
  const x=s*(w/2-.16),wall=s*(d/2+.1)
  out.push(weather(new T.BoxGeometry(w+over*1.7,.1,.13).translate(0,y,s*b),ZINC,.08,0),
   beam(V(x,y-.04,s*b),V(x,y-.38,wall),.085,ZINC),beam(V(x,y-.36,wall),V(x,.42,wall),.085,ZINC),beam(V(x,.44,wall),V(x,.32,s*(d/2+.27)),.085,ZINC))
 }
 return turned?out.map(g=>g.rotateY(-Math.PI/2).translate(0,0,z)):out
}
function chimney(x:number,z:number,y0:number,y1:number,t=.72):Part[]{
 const out:Part[]=[],n=Math.max(2,Math.round((y1-y0)/.34))
 for(let i=0;i<n;i++)out.push(weather(new T.BoxGeometry(t*(1+.05*rng()),(y1-y0)/n*.98,t*(1+.05*rng())).translate(x,y0+(i+.5)*(y1-y0)/n,z),STONE[i%4],.1,0))
 out.push(weather(new T.BoxGeometry(t+.18,.14,t+.18).translate(x,y1+.05,z),0x5d5a54,.06,0))
 return out
}
const corners=(w:number,d:number,y0:number,h:number,x=0,z=0)=>[-1,1].flatMap(a=>[-1,1].map(b=>weather(new T.BoxGeometry(.2,h,.2).translate(x+a*w/2,y0+h/2,z+b*d/2),TRIM,.05)))

/** House with its gables left and right. */
function body(w:number,d:number,y0:number,eave:number,rise:number,hex:number,x=0,z=0):Part[]{
 const flat=()=>eave,slope=(u:number)=>eave+rise*(1-Math.abs(u)/(d/2))
 return [...boards(face(0,d/2,x,z),0,w,y0,flat,hex),...boards(face(2,d/2,x,z),2,w,y0,flat,hex),
  ...boards(face(1,w/2,x,z),1,d,y0,slope,hex),...boards(face(3,w/2,x,z),3,d,y0,slope,hex),...corners(w,d,y0,eave-y0,x,z)]
}
function steps(x:number,z:number,h:number,w:number):Part[]{
 return [0,1].map(i=>weather(new T.BoxGeometry(w+.3*i,h*(1-i*.5),.38).translate(x,h*(1-i*.5)/2,z+.19+i*.38),STONE[i],.08,.2))
}

/** Living roof: thick sod on birch bark, humped and patchy, grass standing along ridge and eaves. */
function turfRoof(w:number,d:number,y:number,rise:number,over=.5):Part[]{
 const out:Part[]=[],half=d/2+over,slope=rise/(d/2),W=w+over*2,nx=16,nz=5,GREEN=[0x7f8b42,0x8d9649,0x74803d,0x99994f,0x6d7a3a],pos:number[]=[],col:number[]=[],c=new T.Color()
 const put=(a:number[],b:number[],q:number[],hex:number,k=1)=>{pos.push(...a,...b,...q);c.setHex(hex).multiplyScalar(k*(.93+.14*rng()));for(let i=0;i<3;i++)col.push(c.r,c.g,c.b)}
 const y0=(z:number)=>y+rise-Math.abs(z)*slope
 for(const s of [-1,1]){
  const at=Array.from({length:nz+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{const z=s*half*j/nz+(j&&j<nz?(rng()-.5)*.16:0),x=-W/2+W*i/nx+(i&&i<nx?(rng()-.5)*.2:0);return [x,y0(z)+.26+(i&&i<nx&&j<nz?(rng()-.5)*.1:-.03),z]}))
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const a=at[j][i],b=at[j][i+1],q=at[j+1][i+1],e=at[j+1][i],h=GREEN[Math.floor(rng()*5)],h2=GREEN[Math.floor(rng()*5)]
   if(s>0){put(a,e,q,h);put(a,q,b,h2)}else{put(a,q,e,h);put(a,b,q,h2)}
  }
  // Cut sod at the eaves, a log holding it.
  for(let i=0;i<nx;i++){const a=at[nz][i],b=at[nz][i+1],a1=[a[0],a[1]-.24,a[2]],b1=[b[0],b[1]-.24,b[2]];if(s>0){put(a,a1,b1,0x5f5b33);put(a,b1,b,0x5f5b33)}else{put(a,b1,a1,0x5f5b33);put(a,b,b1,0x5f5b33)}}
  const l=Math.hypot(half,half*slope),ang=Math.atan(slope)
  out.push(weather(new T.CylinderGeometry(.08,.08,W+.1,6).rotateZ(Math.PI/2).translate(0,y0(half)+.1,s*(half+.07)),0x5a4634,.08,0))
  out.push(weather(new T.BoxGeometry(W-.06,.1,l).rotateX(s*ang).translate(0,y+rise-half*slope/2-.03,s*half/2),0x4d3b2c,.1,0))
  for(const e of [-1,1])out.push(weather(new T.BoxGeometry(.08,.36,l+.08).rotateX(s*ang).translate(e*(W/2+.03),y+rise-half*slope/2+.08,s*half/2),TRIM,.05,0))
 }
 for(let i=0;i<210;i++){
  const edge=rng(),s=rng()<.5?-1:1,z=s*(edge<.3?rng()*.25:edge<.6?half*(.9+.09*rng()):half*rng()),x=(rng()-.5)*W*.97,b=y0(z)+.2,h=.16+.26*rng(),t=rng()*3.14,dx=Math.cos(t)*.07,dz=Math.sin(t)*.07,lean=(rng()-.5)*.16,g=GREEN[Math.floor(rng()*5)]
  put([x-dx,b,z-dz],[x+dx,b,z+dz],[x+lean,b+h,z+lean*.6],g,1.06);put([x+dx,b,z+dz],[x-dx,b,z-dz],[x+lean,b+h,z+lean*.6],g,.94)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));g.computeVertexNormals()
 return [...out,g]
}

const build={
 // Falun-red cabin: low eaves, white trim, a living roof and a stone chimney.
 red_cabin(){
  const w=7.6,d=5.2,y0=.5,e=2.85,rise=1.75,p:Part[]=[...footing(w,d,y0),...body(w,d,y0,e,rise,0x8a2f24),...turfRoof(w,d,e,rise),...chimney(-1.5,-.35,3.6,5.7,.8)]
  const f=face(0,d/2),b=face(2,d/2),r=face(1,w/2),l=face(3,w/2)
  p.push(...door(f,0,.2,y0,1,2.02,0xd8cfbb),...steps(.2,d/2,y0,1.4))
  for(const u of [-2.5,2.4])p.push(...win(f,0,u,1.75,1.15,1.1));for(const u of [-2.1,1.9])p.push(...win(b,2,u,1.75,1,1.05))
  for(const [g,t] of [[r,1],[l,3]] as const)p.push(...win(g,t,-.95,1.75,.85,1.05),...win(g,t,.95,1.75,.85,1.05),...win(g,t,0,3.5,.6,.6))
  p.push(box(1.7,.09,.5,-2.5,.62,d/2+.55,0x7a6248,.07),box(.09,.6,.45,-3.2,.3,d/2+.55,0x6a543e,.06),box(.09,.6,.45,-1.8,.3,d/2+.55,0x6a543e,.06))
  return p
 },
 // Garden shed: grey, unpainted boards gone silver, plank door on strap hinges.
 shed(){
  const w=3,d=2.4,y0=.12,e=1.95,p:Part[]=[...body(w,d,y0,e,.78,0x85796a),...roof(w,d,e,.78,0x5b5650,.24,0,0,.5)],f=face(0,d/2),r=face(1,w/2)
  for(const [x,z] of [[-1.3,-1],[1.3,-1],[-1.3,1],[1.3,1]])p.push(box(.34,.16,.34,x,.08,z,STONE[1],.08))
  p.push(slab(f,0,.55,1,.03,.92,1.72,.06,0x5e5346,.08,.2),slab(f,0,.55,1.92,.05,1.08,.1,.07,0x9a8d79,.05,0))
  for(const y of [.55,1.5])p.push(slab(f,0,.5,y,.07,.74,.07,.03,0x37332e,.05,0))
  p.push(slab(f,0,-.8,1.3,.02,.62,.52,.05,GLASS,.1,0),slab(f,0,-.8,1.6,.05,.78,.08,.07,0x9a8d79,.05,0),slab(f,0,-.8,1,.05,.78,.08,.07,0x9a8d79,.05,0),slab(f,0,-.8,1.3,.05,.05,.52,.05,0x9a8d79,.05,0))
  p.push(beam(V(...r(-.5,.1,.35)),V(...r(-.42,1.7,.04)),.05,0x7a6248),box(.5,.5,.4,1.78,.27,.55,0x77654e,.08))
  return p
 },
 // Two floors, ochre boards, a porch over the door.
 two_story_house(){
  const w=8.4,d=6.4,y0=.55,e=5.5,p:Part[]=[...footing(w,d,y0),...body(w,d,y0,e,2.1,0xbf9f6a),...roof(w,d,e,2.1,ROOF),...chimney(1.7,-.7,6.4,8.6)]
  const f=face(0,d/2),b=face(2,d/2),r=face(1,w/2),l=face(3,w/2)
  for(const u of [-2.9,2.9])p.push(...win(f,0,u,2,1.05,1.35))
  for(const u of [-2.9,0,2.9])p.push(...win(f,0,u,4.4),...win(b,2,u,4.4),...win(b,2,u,2))
  for(const u of [-1.5,1.5])p.push(...win(r,1,u,2),...win(r,1,u,4.4),...win(l,3,u,2),...win(l,3,u,4.4))
  p.push(...door(f,0,0,y0),box(2.7,.16,1.5,0,y0-.08,d/2+.75,0x87735a,.06),...steps(0,d/2+1.5,y0,1.5))
  for(const s of [-1,1])p.push(box(.15,2.35,.15,s*1.2,y0+1.17,d/2+1.4,TRIM,.04),box(.07,.09,1.35,s*1.2,y0+.85,d/2+.7,TRIM,.04))
  p.push(...roof(2.5,2,y0+2.35,.55,ROOF,.22,0,d/2+.6,.7))
  return p
 },
 // Grey-blue house, gable to the street, with a wooden balcony on the upper floor.
 balcony_townhouse(){
  const w=6.6,d=7.6,y0=.5,e=5.6,p:Part[]=[]
  for(const g of [...footing(d,w,y0),...body(d,w,y0,e,2.4,0x6f8490),...roof(d,w,e,2.4,0x6d3c2f,.45,0,0,.7),...chimney(-1.8,.9,6.6,9)])p.push(g.rotateY(-Math.PI/2))
  const f=face(0,d/2),b=face(2,d/2),r=face(1,w/2),l=face(3,w/2)
  p.push(...door(f,0,-1.6,y0,1.05,2.15,0x8a5a3a),...win(f,0,1.3,1.95,1.7,1.35),...door(f,0,0,3.35,1.1,2),...win(f,0,-2.1,4.5,.85,1.15),...win(f,0,2.1,4.5,.85,1.15),...win(f,0,0,6.7,.8,.8))
  for(const u of [-1.7,1.7])p.push(...win(b,2,u,2),...win(b,2,u,4.5))
  for(const u of [-2.2,0,2.2])p.push(...win(r,1,u,2),...win(r,1,u,4.5),...win(l,3,u,4.5))
  p.push(box(6.2,.16,1.35,0,3.25,d/2+.68,0x7d6248,.07),box(6.2,.1,.1,0,4.25,d/2+1.3,TRIM,.04))
  for(let i=0;i<=20;i++)p.push(box(.06,.95,.05,-3.05+i*.305,3.78,d/2+1.3,TRIM,.05))
  for(const s of [-1,1])p.push(box(.16,3.2,.16,s*2.95,1.6,d/2+1.22,TRIM,.04),box(.08,.1,1.3,s*3.05,4.25,d/2+.68,TRIM,.04),beam(V(s*2.95,2.5,d/2+1.22),V(s*2.2,3.2,d/2+1.22),.11,TRIM))
  p.push(...steps(-1.6,d/2,y0,1.4))
  return p
 },
 // Red barn as on every farm here: stone base, white crosses on the doors, a lean-to at the side.
 barn(){
  const w=8.2,d=12.4,y0=.95,e=4.3,rise=3.1,p:Part[]=[]
  for(const g of [...footing(d,w,y0),...body(d,w,y0,e,rise,0x8d3a2c),...roof(d,w,e,rise,0x6b675f,.5,0,0,.62)])p.push(g.rotateY(-Math.PI/2))
  const f=face(0,d/2),b=face(2,d/2),cross=(g:Face,t:number,u:number,y:number,W:number,H:number,at=.07)=>{
   p.push(slab(g,t,u,y,.03,W,H,.07,0x7c3125,.06,.25))
   for(const s of [-1,1])p.push(slab(g,t,u+s*W/2,y,at,.17,H,.08,TRIM,.05,.2),slab(g,t,u,y+s*H/2,at,W+.17,.17,.08,TRIM,.05,.2),
    beam(V(...g(u-s*W/2,y-H/2,at)),V(...g(u+s*W/2,y+H/2,at)),.13,TRIM))
  }
  for(const s of [-1,1]){cross(f,0,s*1.08,1.75,1.95,3.1);cross(b,2,s*1.08,1.75,1.95,3.1)}
  cross(f,0,0,5,1.4,1.4);p.push(...win(b,2,0,5,.9,.9))
  const r=face(1,w/2);for(const u of [-4,-1.3,1.3,4])p.push(...win(r,1,u,2.7,.9,.8))
  // Lean-to for hay and tools.
  const lx=-w/2-1.45
  for(const z of [-5.2,-1.75,1.75,5.2])p.push(box(.2,2.5,.2,-w/2-2.75,1.25,z,0x6d5a45,.08),beam(V(-w/2-2.75,1.8,z),V(-w/2-1.9,2.75,z),.12,0x6d5a45))
  for(let i=0;i<16;i++)p.push(weather(new T.BoxGeometry(3.25,.09,12.2/16+.01).rotateZ(.31).translate(lx,3.05,-6.1+(i+.5)*12.2/16),0x6b675f,.13,0))
  for(const [z,y] of [[-4.2,.45],[-3,.45],[-3.6,1.3]])p.push(box(1.1,.8,1.1,-w/2-1.2,y,z,0xbf9f58,.1))
  return p
 },
 // Village church: white boards, dark roof, square tower with a shingled spire.
 church(){
  const w=6.6,d=9.2,y0=.6,e=4.2,rise=3.1,WALL=0xddd5c3,p:Part[]=[],zc=-1.4
  for(const g of [...footing(d,w,y0),...body(d,w,y0,e,rise,WALL),...roof(d,w,e,rise,ROOF,.4,0,0,.7)])p.push(g.rotateY(-Math.PI/2).translate(0,0,zc))
  const tz=d/2+zc+1.1,tw=2.9,top=8.2
  p.push(...footing(tw,tw,y0,0,tz))
  for(let t=0;t<4;t++)p.push(...boards(face(t,tw/2,0,tz),t,tw,y0,()=>top,WALL))
  p.push(...corners(tw,tw,y0,top-y0,0,tz),box(tw+.5,.2,tw+.5,0,top+.05,tz,TRIM,.04))
  // Spire: rings of shingles, each facet its own shade.
  for(let i=0;i<5;i++){
   const r0=(1-i/5)*2.15,r1=(1-(i+1)/5)*2.15,h=4/5
   p.push(paint(new T.CylinderGeometry(Math.max(.02,r1*1.06),r0,h,4,1,true).rotateY(Math.PI/4).translate(0,top+.15+(i+.5)*h,tz),[0x3f4245,0x474a4d,0x393c40][i%3],.09,i+31))
  }
  p.push(box(.09,1.1,.09,0,top+4.6,tz,0x2f3133,.02),box(.55,.09,.09,0,top+4.75,tz,0x2f3133,.02))
  const f=face(0,tw/2,0,tz)
  p.push(...door(f,0,0,y0,1.3,2.4,0x6a4a35),...win(f,0,0,4.6,.7,1.3),...steps(0,tz+tw/2,y0,1.7))
  for(let t=0;t<4;t++){const g=face(t,tw/2,0,tz);p.push(slab(g,t,0,7.1,.03,1,1.3,.06,0x3a3a36,.05,0),...[-.4,-.13,.13,.4].map(k=>slab(g,t,0,7.1+k,.07,1,.13,.06,TRIM,.05,0)))}
  for(const [t,g] of [[1,face(1,w/2,0,zc)],[3,face(3,w/2,0,zc)]] as const)for(const u of [-3,0,3])p.push(...win(g,t,u,2.7,.8,1.9))
  return p
 }
} satisfies Record<string,()=>Part[]>

export const houses:Record<string,()=>Part[][]>={}
for(const [id,make] of Object.entries(build))houses[id]=()=>{rng=seedRandom(id.length*131+7);const p=make();if(GUTTERS[id])p.push(...gutters(id));return [p]}
/** Real size of each house in metres, so the plans and the solid boxes match the model. */
export function measure(id:keyof typeof build){
 const b=new T.Box3();for(const g of houses[id]()[0]){g.computeBoundingBox();b.union(g.boundingBox!)}
 return b.getSize(new T.Vector3()).toArray().map(v=>+v.toFixed(2))
}
