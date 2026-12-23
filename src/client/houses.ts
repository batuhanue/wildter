import * as T from 'three'
import {seedRandom} from '../world.ts'
import {box,beam,V,paint} from './procedural.ts'
import {GATE} from '../simulation/barn.ts'
import {block,pipe,turned} from './craft.ts'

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
/** A doorway left open in a wall: half its width, and its head. */
type Gap={half:number,top:number}
/** Upright boards from y0 up to a top line; gable walls pass a sloping top. */
function boards(f:Face,turn:number,w:number,y0:number,top:(u:number)=>number,hex:number,step=.34,gap?:Gap):Part[]{
 const n=Math.max(1,Math.round(w/step)),s=w/n,out:Part[]=[]
 // A dark panel behind closes the gaps between the boards.
 const B=[f(-w/2,y0,-.03),f(w/2,y0,-.03),f(w/2,top(w/2),-.03),f(0,top(0),-.03),f(-w/2,top(-w/2),-.03)],back=new T.BufferGeometry()
 back.setAttribute('position',new T.Float32BufferAttribute([B[0],B[1],B[2],B[0],B[2],B[3],B[0],B[3],B[4]].flat(),3));back.computeVertexNormals()
 if(!gap)out.push(weather(back,new T.Color(hex).multiplyScalar(.55).getHex(),0))
 for(let i=0;i<n;i++){
  const a=-w/2+i*s,b=a+s,ha=top(a),hb=top(b),t=rng()*.025,lo=gap&&Math.abs(a+s/2)<gap.half?gap.top:y0
  const q=[[a,lo,t],[b,lo,t],[b,hb,t],[a,ha,t]].map(([u,y,o])=>f(u,y,o))
  if(gap){const e=[[a,lo],[b,lo],[b,hb],[a,ha]].map(([u,y])=>f(u,y,-.03)),k=new T.BufferGeometry();k.setAttribute('position',new T.Float32BufferAttribute([e[0],e[1],e[2],e[0],e[2],e[3]].flat(),3));k.computeVertexNormals();out.push(weather(k,new T.Color(hex).multiplyScalar(.55).getHex(),0))}
  // The ridge can fall inside a board: a fifth point keeps the gable's tip.
  const mid=a<0&&b>0&&top(0)>Math.max(ha,hb)?f(0,top(0),t):null
  const tri=mid?[q[0],q[1],q[2],q[0],q[2],mid,q[0],mid,q[3]]:[q[0],q[1],q[2],q[0],q[2],q[3]]
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tri.flat(),3));g.computeVertexNormals()
  out.push(weather(g,hex,.13))
 }
 return out
}
function footing(w:number,d:number,h:number,x=0,z=0,gap?:Gap):Part[]{
 const out:Part[]=[]
 for(let turn=0;turn<4;turn++){
  const f=face(turn,(turn%2?w:d)/2+.03,x,z),l=turn%2?d:w,n=Math.round(l/.62)
  for(let i=0;i<n;i++)if(!gap||turn!==1||Math.abs(-l/2+(i+.5)*l/n)>gap.half)out.push(slab(f,turn,-l/2+(i+.5)*l/n,h/2,0,l/n*.98,h*(.9+.16*rng()),.1+.06*rng(),STONE[Math.floor(rng()*4)],.1,.3))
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
function body(w:number,d:number,y0:number,eave:number,rise:number,hex:number,x=0,z=0,gap?:Gap):Part[]{
 const flat=()=>eave,slope=(u:number)=>eave+rise*(1-Math.abs(u)/(d/2))
 return [...boards(face(0,d/2,x,z),0,w,y0,flat,hex),...boards(face(2,d/2,x,z),2,w,y0,flat,hex),
  ...boards(face(1,w/2,x,z),1,d,y0,slope,hex,.34,gap),...boards(face(3,w/2,x,z),3,d,y0,slope,hex),...corners(w,d,y0,eave-y0,x,z)]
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
 // Red barn as on every farm here: stone base, white crosses on the doors, a lean-to at the side. The front doors hang on
 // a rail and slide (barn_door, simulation/barn.ts); what is behind them is barn_inside, drawn while they are open.
 barn(){
  const w=8.2,d=12.4,y0=.95,e=4.3,rise=3.1,p:Part[]=[]
  for(const g of [...footing(d,w,y0,0,0,GATE),...body(d,w,y0,e,rise,0x8d3a2c,0,0,GATE),...roof(d,w,e,rise,0x6b675f,.5,0,0,.62)])p.push(g.rotateY(-Math.PI/2))
  const f=face(0,d/2),b=face(2,d/2),cross=(g:Face,t:number,u:number,y:number,W:number,H:number,at=.07)=>{
   p.push(slab(g,t,u,y,.03,W,H,.07,0x7c3125,.06,.25))
   for(const s of [-1,1])p.push(slab(g,t,u+s*W/2,y,at,.17,H,.08,TRIM,.05,.2),slab(g,t,u,y+s*H/2,at,W+.17,.17,.08,TRIM,.05,.2),
    beam(V(...g(u-s*W/2,y-H/2,at)),V(...g(u+s*W/2,y+H/2,at)),.13,TRIM))
  }
  for(const s of [-1,1])cross(b,2,s*1.08,1.75,1.95,3.1)
  // The doorway: trimmed posts and head, the rail with its brackets, a board over it against the rain.
  for(const s of [-1,1])p.push(slab(f,0,s*(GATE.half+.07),GATE.top/2,.02,.16,GATE.top,.09,TRIM,.05,.2))
  p.push(slab(f,0,0,GATE.top+.07,.02,GATE.half*2+.3,.16,.09,TRIM,.05,0),slab(f,0,0,GATE.rail,.19,8.1,.07,.03,0x3a3c3d,.04,0),
   weather(new T.BoxGeometry(8.2,.04,.44).rotateX(.42).translate(0,GATE.rail+.26,d/2+.2),0x6b675f,.08,0))
  for(const u of [-3.7,-1.85,0,1.85,3.7])p.push(slab(f,0,u,GATE.rail-.02,.09,.07,.07,.18,0x3a3c3d,.05,0))
  cross(f,0,0,5,1.4,1.4);p.push(...win(b,2,0,5,.9,.9))
  const r=face(1,w/2);for(const u of [-4,-1.3,1.3,4])p.push(...win(r,1,u,2.7,.9,.8))
  // Lean-to for hay and tools.
  const lx=-w/2-1.506
  for(const z of [-5.2,-1.75,1.75,5.2])p.push(box(.2,2.5,.2,-w/2-2.75,1.25,z,0x6d5a45,.08),beam(V(-w/2-2.75,1.8,z),V(-w/2-1.9,2.75,z),.12,0x6d5a45))
  for(let i=0;i<16;i++)p.push(weather(new T.BoxGeometry(3.13,.09,12.2/16+.01).rotateZ(.31).translate(lx,3.05,-6.1+(i+.5)*12.2/16),0x6b675f,.13,0))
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

/** One leaf of the sliding door, hung on two rollers. Origin at its middle, 0 at the sill of the barn. */
function leaf():Part[]{
 const p:Part[]=[],w=GATE.leaf,h=3.1,y=1.75,n=7,f=face(0,0)
 for(let i=0;i<n;i++)p.push(slab(f,0,-w/2+(i+.5)*w/n,y,rng()*.008,w/n-.012,h,.05,0x7c3125,.09,.25))
 p.push(slab(f,0,0,y,-.02,w-.02,h-.02,.02,0x3f1c17,0,0))
 for(const s of [-1,1])p.push(slab(f,0,s*(w/2-.06),y,.045,.17,h,.05,TRIM,.05,.2),slab(f,0,0,y+s*(h/2-.07),.045,w-.02,.17,.05,TRIM,.05,.2))
 p.push(slab(f,0,0,y,.045,w-.3,.16,.05,TRIM,.05,0))
 for(const s of [-1,1])p.push(beam(V(-w/2+.12,y+s*(h/2-.14),.045),V(w/2-.12,y+s*.1,.045),.12,TRIM))
 // Straps up to the rollers, and a wrought handle.
 for(const s of [-1,1])p.push(slab(f,0,s*.62,3.38,.075,.07,.5,.018,0x33363a,.04,0),plain(turned([[0,-.03],[.085,-.03],[.06,0],[.085,.03],[0,.03]],10,0x54585a)).rotateX(Math.PI/2).translate(s*.62,GATE.rail+.1,.04))
 for(const s of [-1,1])p.push(plain(pipe([[s*.78,1.18,.07],[s*.78,1.2,.13],[s*.78,1.52,.13],[s*.78,1.54,.07]],.014,0x33363a,5)))
 return p
}
// The parts of craft.ts carry other attributes than these: only what a house has.
const plain=(g:Part):Part=>{
 const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(!['position','normal','color','uv'].includes(k))q.deleteAttribute(k)
 if(!q.attributes.uv)q.setAttribute('uv',new T.BufferAttribute(new Float32Array(q.attributes.position.count*2),2));return q
}
/** The barn from within: lined walls, frame, threshing floor, a hay loft at the back, and what a farm keeps under it. */
function inside():Part[]{
 const w=8.2,d=12.4,e=4.3,rise=3.1,p:Part[]=[],POST=0x7a5e42,PLANK=0x8a7053,HAY=[0xc2a35c,0xb7964f,0xcbb06a],IRON=0x3a3c3d,F=GATE.floor
 // Lining, seen from the inside: the same walls turned round.
 const slope=(u:number)=>e+rise*(1-Math.abs(u)/(w/2))-.1
 for(const t of [0,2])p.push(...boards(face((t+2)%4,-(w/2-.08)),(t+2)%4,d-.1,F,()=>e,0x86694c,.42))
 p.push(...boards(face(3,-(d/2-.08)),3,w-.1,F,slope,0x86694c,.42,GATE),...boards(face(1,-(d/2-.08)),1,w-.1,F,slope,0x86694c,.42))
 for(const g of p)g.rotateY(-Math.PI/2)
 // Floor of worn planks on the packed earth.
 p.push(box(w-.2,.04,d-.1,0,F-.05,0,0x33291f,0))
 for(let i=0;i<41;i++)for(const s of [-1,1])p.push(box(4,.05,.285,s*2.01,F-.012+rng()*.008,-6.05+i*.3025,PLANK,.13))
 // Frames: posts, tie beams with braces, rafters up to the ridge.
 for(let i=0;i<5;i++){
  const z=-6+i*3
  for(const s of [-1,1]){
   p.push(box(.2,e-F,.2,s*(w/2-.24),(e+F)/2,z,POST,.07),beam(V(s*(w/2-.24),3.15,z),V(s*(w/2-1.25),e-.12,z),.13,POST),beam(V(s*(w/2-.1),e-.02,z),V(0,e+rise-.14,z),.15,POST))
  }
  p.push(box(w-.3,.2,.18,0,e-.06,z,POST,.07),beam(V(0,e,z),V(0,e+rise-.2,z),.14,POST))
 }
 for(let i=0;i<4;i++)for(const s of [-1,1])p.push(beam(V(s*(w/2-.1),e-.02,-4.5+i*3),V(0,e+rise-.14,-4.5+i*3),.1,POST))
 for(const s of [-1,1])p.push(beam(V(s*w/4,e+rise/2-.09,-6.1),V(s*w/4,e+rise/2-.09,6.1),.13,POST))
 // Loft: joists on two posts, boards, hay up to the roof and hanging over the edge; the ladder.
 const L=2.78,z1=GATE.loft
 for(const s of [-1,1])p.push(box(.2,L-F,.2,s*1.5,(L+F)/2,z1+.12,POST,.07),beam(V(s*1.5,L-.6,z1+.12),V(s*2.3,L-.1,z1+.12),.12,POST))
 p.push(box(w-.3,.22,.2,0,L-.02,z1+.12,POST,.07))
 for(let i=0;i<6;i++)p.push(box(.11,.16,4.4,-3.6+i*1.44,L+.01,z1-2.2,POST,.07))
 for(let i=0;i<13;i++)p.push(box(w-.26,.05,.33,0,L+.12,z1+.16-i*.345,PLANK,.12))
 const hay=(x:number,y:number,z:number,r:number,h:number,i:number)=>{
  const g=plain(turned([[r,0],[r*.97,h*.3],[r*.74,h*.68],[r*.36,h*.93],[0,h]],11,()=>HAY[Math.floor(rng()*3)],{vary:.09,wobble:.3})).rotateY(i*2.1).translate(x,y,z),a=g.attributes.position
  // Pressed against the back wall and the slope of the roof.
  for(let j=0;j<a.count;j++){const u=Math.max(-3.95,Math.min(3.95,a.getX(j)));a.setXYZ(j,u,Math.min(a.getY(j),slope(u)-.22),Math.max(-6.05,a.getZ(j)))}
  g.computeVertexNormals();p.push(g)
 }
 for(const [i,[x,z,r,h]] of [[-2.5,-4.7,1.5,1.75],[-.5,-5.1,1.45,2.2],[1.7,-4.7,1.6,1.95],[3,-5.3,1,1.1],[-3.2,-3.1,.8,.75],[.5,-3.4,1.05,.95],[2.6,-3,.85,.6]].entries())hay(x,L+.13,z,r,h,i)
 // Wisps over the edge and on the floor under it.
 for(let i=0;i<54;i++){
  const low=i>20,x=(rng()-.5)*(low?5.5:7),z=low?z1+1.6*(rng()-.25):z1+.29,y=low?F+.02:L+.08-rng()*.2,a=rng()*3.14,q=low?.05+rng()*.25:1.1+rng()*.5,l=.22+rng()*.3
  p.push(beam(V(x,y,z),V(x+Math.cos(a)*l*Math.cos(q),y+(low?Math.sin(q)*.06:-Math.sin(q)*l),z+Math.sin(a)*l*(low?1:.15)),.016,HAY[i%3]))
 }
 for(const s of [-1,1])p.push(beam(V(2.6+s*.22,F,z1+1.05),V(2.6+s*.22,L+.95,z1+.2),.07,PLANK));for(let i=0;i<9;i++)p.push(beam(V(2.36,F+.35+i*.34,z1+.98-i*.079),V(2.84,F+.35+i*.34,z1+.98-i*.079),.045,PLANK))
 // Bales under the loft, two rows and one that slid off.
 const bale=(x:number,y:number,z:number,a:number)=>{for(const g of [block(1.06,.46,.52,0,0,0,HAY[Math.floor(rng()*3)],{c:.05,vary:.08}),...[-.28,.28].map(u=>block(.02,.475,.535,u,0,0,0x6d5f45,{c:.045}))])p.push(plain(g).rotateY(a).translate(x,y,z))}
 for(let k=0;k<3;k++)for(let i=0;i<3-(k===2?1:0);i++)for(let j=0;j<2;j++)bale(-3.35+i*1.1+(k%2)*.06,F+.24+k*.47,-5.75+j*.56+(k%2)*.05,(rng()-.5)*.09)
 bale(-1.5,F+.24,-4.3,.7)
 // Stall for the calf: a rail with two boards, trough and hay rack.
 for(const z of [-5.95,-4.2])p.push(box(.14,1.35,.14,1.55,F+.67,z,POST,.07));for(const y of [.45,.85,1.22])p.push(box(.05,.17,1.8,1.55,F+y,-5.07,PLANK,.12))
 for(const s of [-1,1])p.push(box(.05,.34,1.3,2.85+s*.24,F+.45,-5.2,PLANK,.1),box(.5,.34,.05,2.85,F+.45,-5.2+s*.63,PLANK,.1),box(.42,.3,.08,2.85,F+.15,-5.2+s*.45,POST,.08));p.push(box(.44,.05,1.24,2.85,F+.36,-5.2,PLANK,.1),box(.42,.12,1.2,2.85,F+.5,-5.2,HAY[1],.12))
 // Bench along the right wall: vice, drawer, saw, plane and a tin; tools on the wall over it.
 const bx=w/2-.62
 p.push(box(.72,.09,2.5,bx,F+.88,2.3,0x8a7152,.07),box(.6,.05,2.2,bx,F+.3,2.3,PLANK,.1));for(const z of [1.2,3.4])for(const s of [-1,1])p.push(box(.1,.84,.1,bx+s*.28,F+.42,z,POST,.07))
 p.push(plain(block(.2,.16,.13,bx-.24,F+1.01,1.45,0x4f6470,{c:.02})),plain(block(.07,.18,.17,bx-.4,F+1.03,1.45,0x4f6470,{c:.015})),plain(pipe([[bx-.44,F+.98,1.36],[bx-.44,F+.98,1.54]],.012,IRON,6)),
  plain(turned([[.09,0],[.09,.17],[.085,.19],[0,.19]],10,0x7e8a80)).translate(bx+.1,F+.93,3.1),plain(turned([[.06,0],[.06,.13],[.055,.14],[0,.14]],9,0x9c4a34)).translate(bx+.2,F+.93,2.85),plain(block(.09,.08,.26,bx-.05,F+.97,2.5,0x9b7a4d,{c:.015,ry:.4})),
  plain(block(.36,.4,.3,bx+.02,F+.53,2.9,0x8a7a5a,{c:.02})),plain(block(.3,.24,.4,bx,F+.45,1.9,0x5d6f63,{c:.02})))
 const wx=w/2-.13
 p.push(box(.05,.12,2.6,wx,2,2.3,PLANK,.08))
 // Shovel, fork, scythe and a coil of rope, each on its peg.
 const shaft=(z:number,y:number,l:number)=>plain(pipe([[wx-.05,y,z],[wx-.05,y-l,z]],.017,0xa48a62,6))
 p.push(shaft(1.3,2.1,1.05),plain(block(.02,.3,.22,wx-.05,.95,1.3,0x6f7677,{c:.03})),shaft(1.75,2.1,1.1),plain(pipe([[wx-.05,1.0,1.63],[wx-.05,1.0,1.87]],.01,IRON,5)))
 for(const k of [-.12,0,.12])p.push(plain(pipe([[wx-.05,1.02,1.75+k],[wx-.09,.72,1.75+k*.9]],.008,IRON,5)))
 p.push(shaft(2.3,2.12,1.15),plain(pipe([[wx-.05,2.06,2.3],[wx-.06,2.08,2.55],[wx-.07,2,2.85],[wx-.08,1.85,3.08]],.016,0x7d8486,5)))
 p.push(plain(turned([[.1,-.03],[.19,-.03],[.2,0],[.19,.03],[.1,.03],[.09,0],[.1,-.03]],12,0xb49b6c)).rotateZ(Math.PI/2).translate(wx-.07,1.75,3.35))
 // By the left wall: barrel, sacks of feed, churns, a cart wheel, a lantern on the beam.
 const lx=-w/2+.5
 p.push(plain(turned([[.27,0],[.33,.25],[.345,.45],[.33,.65],[.27,.88],[.25,.88],[.25,.84],[0,.84]],12,k=>k>5?0x4d3b29:0x7a5b3c,{vary:.07})).translate(lx,F,3.9));for(const y of [.2,.68])p.push(plain(turned([[.335,-.025],[.345,0],[.335,.025]],12,IRON)).translate(lx,F+y,3.9))
 for(const [i,[x,y,z,a]] of [[lx,0,2.8,.1],[lx+.05,0,2.15,-.2],[lx+.02,.27,2.5,.25]].entries())p.push(plain(turned([[0,-.36],[.16,-.35],[.24,-.2],[.25,0],[.24,.22],[.15,.36],[.06,.38],[0,.36]],9,[0xb3a27f,0xa8966f,0xbcae8d][i],{vary:.06,wobble:.12})).rotateX(Math.PI/2).scale(1,.62,1).rotateY(1.57+a).translate(x+.05,F+.15+y,z))
 for(const z of [.95,1.42])p.push(plain(turned([[.17,0],[.175,.42],[.1,.56],[.1,.66],[.125,.68],[.125,.72],[0,.74]],11,0x9aa09f,{vary:.05})).translate(lx-.05,F,z))
 p.push(plain(turned([[.52,-.035],[.6,-.035],[.6,.035],[.52,.035],[.52,-.035]],18,0x6b5237)).rotateZ(Math.PI/2).rotateZ(.16).translate(-w/2+.33,F+.62,-.55));for(let i=0;i<5;i++)p.push(beam(V(0,-.54,0),V(0,.54,0),.045,0x6b5237).rotateX(i*.628).rotateZ(.16).translate(-w/2+.33,F+.62,-.55))
 p.push(plain(turned([[0,0],[.075,0],[.08,.03],[.055,.05],[.06,.17],[.075,.2],[.04,.26],[0,.27]],9,k=>k===3||k===4?0xb9a77a:0x53463a)).translate(.6,e-.62,3),plain(pipe([[.6,e-.36,3],[.6,e-.12,3]],.006,IRON,4)))
 // Light comes in through the doorway and dies away toward the loft and the corners.
 for(const g of p){
  const a=g.attributes.position,c=g.attributes.color
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i),far=Math.min(1,Math.max(0,(6-z)/11)),k=(1.14-.52*far)*(1-.22*Math.max(0,(y-2.6)/4.6))*(1-.14*Math.max(0,(Math.abs(x)-2.4)/1.7))
   c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)
  }
 }
 return p
}

export const houses:Record<string,()=>Part[][]>={}
for(const [id,make] of Object.entries({...build,barn_door:leaf,barn_inside:inside}))houses[id]=()=>{rng=seedRandom(id.length*131+7);const p=make();if(GUTTERS[id])p.push(...gutters(id));return [p]}
/** Real size of each house in metres, so the plans and the solid boxes match the model. */
export function measure(id:keyof typeof build){
 const b=new T.Box3();for(const g of houses[id]()[0]){g.computeBoundingBox();b.union(g.boundingBox!)}
 return b.getSize(new T.Vector3()).toArray().map(v=>+v.toFixed(2))
}
