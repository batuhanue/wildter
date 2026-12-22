import * as T from 'three'
import {block,plank,turned,pipe,put,twin,coat,Mold,type G,type P} from './craft.ts'
import {trunk} from './machines.ts'
import {loose,paint} from './procedural.ts'
import {rock} from './campModels.ts'
import {seedRandom} from '../world.ts'

// What stands about in the yards, fields and squares of the towns, made board by board and stone by
// stone with the tools of craft.ts. Metres. Pale paint takes the site's tint.
const OAK=0x8a6f52,OLD=0x7d7061,DARK=0x54443a,PINE=0xa5845c,END=0xc2a077,IRON=0x3f4345,STEEL=0x8f9494,TRIM=0xe0d9c8,PANE=0x3a4a51,SOIL=0x4a392b
const STONE=[0x969084,0x857f74,0xa59d8c,0x8b867c,0x9a9080]
const H=Math.PI/2
const upright=(l:number,w:number,t:number,x:number,y:number,z:number,hex:number,ry=0,end=END)=>plank(l,w,t,0,0,0,hex,{end}).rotateZ(H).rotateY(ry).translate(x,y+l/2,z)
/** Along any two points: rails, braces, rafters. */
function stick(a:P,b:P,w:number,t:number,hex:number,end?:number):G{
 const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u),l=d.length()
 const g=plank(l,w,t,0,0,0,hex,{end}),x=d.normalize(),z=new T.Vector3().crossVectors(x,Math.abs(x.y)>.98?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),y=new T.Vector3().crossVectors(z,x)
 return g.applyMatrix4(new T.Matrix4().makeBasis(x,y,z)).translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
}
/** A rough stone: a box with every corner pushed about. */
function stone(w:number,h:number,d:number,x:number,y:number,z:number,hex:number,rng:()=>number,ry=0,k=.2):G{
 const m=new Mold(),c:P[]=[],O:P=[0,0,0];m.rng=rng
 for(const a of [-1,1])for(const b of [-1,1])for(const e of [-1,1])c.push([a*w/2*(1-rng()*k),b*h/2*(1-rng()*k),e*d/2*(1-rng()*k)])
 for(const f of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]){const q=f.map(i=>c[i]),mid=[0,1,2].map(i=>q.reduce((s,v)=>s+v[i],0)/4*1.09) as P;for(let i=0;i<4;i++)m.face([q[i],q[(i+1)%4],mid],O,hex,.07)}
 const g=m.done();if(ry)g.rotateY(ry);return g.translate(x,y,z)
}
/** Upright boards along X at depth z, from y0 to the line top(x). */
function cladding(w:number,y0:number,top:(x:number)=>number,z:number,hex:number,n:number,skip?:(x:number)=>boolean):G[]{
 const out:G[]=[],s=w/n
 for(let i=0;i<n;i++){const x=-w/2+(i+.5)*s;if(skip?.(x))continue;const m=new Mold(),a=x-s*.485,b=x+s*.485,t=.02+m.rng()*.018,O:P=[x,1,z-1],ta=top(a),tb=top(b)
  m.face([[a,y0,z+t],[b,y0,z+t],[b,tb,z+t],[a,ta,z+t]],O,hex,.09);m.face([[a,y0,z+t],[a,ta,z+t],[a,ta,z],[a,y0,z]],[x,1,z],hex,.05);m.face([[b,y0,z+t],[b,tb,z+t],[b,tb,z],[b,y0,z]],[x,1,z],hex,.05);out.push(m.done())}
 const m=new Mold(),O:P=[0,1,z-1],dim=new T.Color(hex).multiplyScalar(.5).getHex(),M=top(0)
 m.face([[-w/2,y0,z],[w/2,y0,z],[w/2,top(w/2),z],[-w/2,top(-w/2),z]],O,dim);m.face([[-w/2,top(-w/2),z],[w/2,top(w/2),z],[0,M,z]],O,dim);out.push(m.done());return out
}
/** Two slopes along X laid in overlapping courses, with a ridge board. */
function roof(w:number,d:number,y:number,rise:number,hex:number,rows:number,cols:number,z0=0,over=.25):G[]{
 const out:G[]=[],half=d/2+over,a=Math.atan2(rise,half),l=Math.hypot(half,rise)/rows
 for(const s of [-1,1])for(let k=0;k<rows;k++)for(let i=0;i<cols;i++){
  const t=(k+.5)/rows,W=(w+over*2)/cols
  out.push(plank(W*.995,.035,l*1.16,-(w/2+over)+(i+.5)*W,y+rise*(1-t)+.03+(i%2)*.006,z0+s*half*t,hex,{rx:s*(a-.05),vary:.12,wear:.2,rough:.5}))
 }
 out.push(plank(w+over*2+.04,.05,.16,0,y+rise+.045,z0,DARK,{}));return out
}
const gab=(y:number,rise:number,half:number)=>(x:number)=>y+rise*(1-Math.abs(x)/half)
function frame(w:number,h:number,x:number,y:number,z:number,cols=2,rows=2):G[]{
 const p=[block(w,h,.03,x,y,z,PANE,{c:.004,wear:0})]
 for(const s of [-1,1])p.push(block(.07,h+.12,.06,x+s*(w/2+.02),y,z+.01,TRIM,{c:.012}),block(w+.18,.07,.07,x,y+s*(h/2+.03),z+.015,TRIM,{c:.012}))
 for(let i=1;i<cols;i++)p.push(block(.03,h,.04,x-w/2+i*w/cols,y,z+.012,TRIM,{c:.006}));for(let i=1;i<rows;i++)p.push(block(w,.03,.04,x,y-h/2+i*h/rows,z+.012,TRIM,{c:.006}))
 return p
}
const turn=(l:G[],a:number)=>l.map(g=>g.rotateY(a))
/** Leaves as folded blades round a stem. */
function tuft(n:number,h:number,r:number,w:number,lo:number,hi:number,x=0,y=0,z=0,lift=.6):G{
 const m=new Mold()
 for(let i=0;i<n;i++){const a=i*2.4+m.rng(),R=r*(.7+m.rng()*.5),H1=h*(.65+m.rng()*.5),c=Math.cos(a),s=Math.sin(a),px=-s*w,pz=c*w
  const b:P=[x,y,z],e:P=[x+c*R,y+H1*lift,z+s*R],mid:P=[x+c*R*.55,y+H1,z+s*R*.55],l:P=[mid[0]+px,mid[1]-w*.3,mid[2]+pz],q:P=[mid[0]-px,mid[1]-w*.3,mid[2]-pz],O:P=[x,y-9,z]
  m.face([b,l,mid],O,lo,.12);m.face([b,mid,q],O,lo,.12);m.face([l,e,mid],O,hi,.1);m.face([mid,e,q],O,hi,.1)
  m.face([b,l,mid],[x,y+99,z],lo,.1);m.face([b,mid,q],[x,y+99,z],lo,.1);m.face([l,e,mid],[x,y+99,z],lo,.1);m.face([mid,e,q],[x,y+99,z],lo,.1)}
 return m.done()
}
/** A clump of bush: a lump with every corner pulled about, light on top. */
function bush(r:number,x:number,y:number,z:number,lo:number,hi:number,flat=.8):G{
 const m=new Mold(),g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,k=new Map<string,number>(),at=(i:number):P=>{const v:P=[p.getX(i),p.getY(i),p.getZ(i)],id=v.map(q=>q.toFixed(2)).join();if(!k.has(id))k.set(id,.78+m.rng()*.44);const s=r*k.get(id)!;return [x+v[0]*s,y+v[1]*s*flat,z+v[2]*s]}
 for(let i=0;i<p.count;i+=3){const h=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;if(h<-.6)continue;m.tri(at(i),at(i+1),at(i+2),h>.25?hi:lo,.14)}
 g.dispose();return m.done()
}
/** Straw: a bale with bitten edges, two strings and stalks standing off it. */
function bale(l:number,h:number,d:number,x:number,y:number,z:number,ry=0):G[]{
 const hex=0xbfa262,g=[block(l,h,d,0,0,0,hex,{c:.035,vary:.13,wear:.22})]
 for(const s of [-1,1])g.push(block(.016,h+.012,d+.012,s*l*.24,0,0,0x8c6f3c,{c:.004,wear:0}))
 const m=new Mold();for(let i=0;i<16;i++){const e=i%2?1:-1,a=(m.rng()-.5)*l,b=(m.rng()-.5)*h,o=e*d/2,q:P=[a,b,o];m.face([q,[a+.02,b+.005,o],[a+.05*(m.rng()-.5),b+.03,o+e*.05]],[a,b,0],0xd8c07f,.1);m.face([q,[a+.02,b+.005,o],[a+.05*(m.rng()-.5),b+.03,o+e*.05]],[a,b,e*9],0xb09457,.1)}
 g.push(m.done());return g.map(q=>put(q,x,y,z,ry))
}
/** A round bale lying along Z, its end wound like a snail. */
function roll(r:number,l:number,x:number,y:number,n=16):G[]{
 const S=0xc2a562,D=0xa98a4b
 const g=turned([[0,-l/2+.02],[r*.32,-l/2+.02],[r*.34,-l/2-.005],[r*.62,-l/2-.005],[r*.64,-l/2+.02],[r*.9,-l/2+.01],[r,-l*.42],[r*1.01,-l*.2],[r*1.01,l*.2],[r,l*.42],[r*.9,l/2-.01],[r*.64,l/2-.02],[r*.62,l/2+.005],[r*.34,l/2+.005],[r*.32,l/2-.02],[0,l/2-.02]],n,(k,i)=>[D,0x94773f,S,0x94773f,S,0xd3b873,S,(i%3?S:0xb79a58),S,0xd3b873,S,0x94773f,S,0x94773f,D][k],{vary:.1,wobble:.03}).rotateX(H)
 const out=[g];for(const z of [-l*.3,0,l*.3])out.push(turned([[r*1.012,-.012],[r*1.022,0],[r*1.012,.012]],n,0x8c6f3c).rotateX(H).translate(0,0,z))
 const m=new Mold();for(let i=0;i<46;i++){const a=m.rng()*6.283,z=(m.rng()-.5)*l*.92,q=(A:number,R:number,Z:number):P=>[Math.cos(A)*R,Math.sin(A)*R,Z],w=.012+m.rng()*.012,d=(m.rng()-.5)*.5;m.face([q(a,r*1.005,z-w),q(a,r*1.005,z+w),q(a+.12+m.rng()*.14,r*(1.02+m.rng()*.03),z+d*.2)],[0,0,z],i%3?0xd6be7c:0x9b7c42,.1)}
 for(let i=0;i<14;i++){const a=m.rng()*6.283,R=r*(.3+m.rng()*.6),e=i%2?1:-1,z=e*(l/2+.008),u=a+.5;m.face([[Math.cos(a)*R,Math.sin(a)*R,z],[Math.cos(a)*(R+.02),Math.sin(a)*(R+.02),z],[Math.cos(u)*R*1.04,Math.sin(u)*R*1.04,z+e*.02]],[0,0,0],0xdac384,.1)}
 out.push(m.done())
 return out.map(q=>q.translate(x,y,0))
}
const tyre=(x:number,y:number,z:number,tilt=0)=>turned([[.2,-.09],[.27,-.115],[.36,-.105],[.39,-.07],[.395,0],[.39,.07],[.36,.105],[.27,.115],[.2,.09],[.19,0],[.2,-.09]],14,(k,i)=>k>7?0x141415:k===3||k===4?i%2?0x2c2c2d:0x1f1f20:0x29292b,{vary:.08}).rotateX(tilt).translate(x,y,z)

const rail=(a:number,b:number,y:number,z:number,hex:number)=>stick([a,y+.012,z],[b,y-.014,z],.12,.045,hex,END)
function stallOf(a:number,b:number):G[][]{
 const p:G[]=[],rng=seedRandom(a&255)
 for(const x of [-1.3,1.3]){p.push(upright(2.08,.08,.08,x,0,.85,OAK),upright(2.62,.08,.08,x,0,-.85,OAK),stick([x,2.62,-.85],[x,2.08,.95],.07,.06,OAK),stick([x,1.5,-.85],[x,.95,-.2],.05,.04,DARK))}
 p.push(plank(2.74,.07,.06,0,2.08,.85,OAK),plank(2.74,.07,.06,0,2.6,-.85,OAK))
 for(let i=0;i<4;i++)p.push(plank(2.78,.045,.2,0,.92,.3+i*.21,PINE,{end:END}),plank(2.66,.17,.035,0,.2+i*.185,.98,i%2?OAK:0x957a5b,{end:END}))
 p.push(plank(2.6,.04,.5,0,.48,-.5,OAK),plank(2.6,.04,.4,0,1.35,-.8,OAK))
 // Awning in nine sagging strips with a scalloped edge.
 for(let i=0;i<9;i++){const w=.316,x=-1.264+i*w,h=i%2?b:a,m=new Mold(),z=[-1,-.33,.33,1.12],y=[2.73,2.5,2.27,2.05]
  for(let k=0;k<3;k++){const q:P[]=[[x-w/2,y[k],z[k]],[x+w/2,y[k],z[k]],[x+w/2,y[k+1],z[k+1]],[x-w/2,y[k+1],z[k+1]]];m.face(q,[0,0,0],h,.05);m.face(q,[0,9,0],h,.05)}
  p.push(m.done());const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,-.14);s.quadraticCurveTo(0,-.3,w/2,-.14);s.lineTo(w/2,0);p.push(loose(new T.ShapeGeometry(s,3).translate(x,2.05,1.125),h,(_,Y)=>(2.05-Y)*3,g=>paint(g,h,.03,i)))}
 // Crates tipped to the buyer, scales, sacks beneath.
 ;[[0xb04f33,0x8f3b28],[0xc78f3a,0xa8732b],[0x72893f,0x586d33],[0x7d4450,0x5f3440]].forEach(([c,d],i)=>{
  const x=-.98+i*.62;for(const s of [-1,1])p.push(plank(.54,.12,.018,x,1.02+(s<0?.09:0),.58+s*.27,PINE,{rx:.18,end:END}),block(.02,.12,.54,x+s*.26,1.06,.58,PINE,{rx:.18,c:.005}))
  for(let k=0;k<10;k++){const r=.075+rng()*.018;p.push(paint(new T.IcosahedronGeometry(r,0).rotateY(k).translate(x-.18+(k%4)*.12+(k>7?.12:0),1.07+(k>7?.07:0)+(.58-(.42+Math.floor(k%8/4)*.2))*.18,k>7?.56:.45+Math.floor(k/4)*.2),k%3?c:d,.12,k+1))}
 })
 for(const [x,z] of [[-.85,-.1],[-.3,-.05],[.8,-.1]])p.push(turned([[.16,0],[.2,.08],[.19,.26],[.1,.36],[.07,.38],[.1,.42],[0,.4]],8,0x9c8a66,{vary:.09,wobble:.12}).translate(x,0,z))
 p.push(block(.2,.09,.16,1.18,.99,.35,0x5c6b66,{c:.02}),turned([[.13,0],[.14,.015],[0,.02]],10,STEEL).translate(1.18,1.06,.35),turned([[.09,-.012],[.095,0],[.09,.012],[0,.012]],12,TRIM).rotateX(H).translate(1.18,1.2,.3))
 return [p]
}

const made:Record<string,()=>G[][]>={
 fence(){
  const p:G[]=[]
  for(const x of [-1.44,1.44]){p.push(upright(1.12,.13,.13,x,0,0,OLD,.06*x,0xa39480))}
  p.push(rail(-1.5,1.5,.42,.075,OLD),rail(-1.5,1.5,.84,.075,0x86796a))
  for(const x of [-1.44,1.44])for(const y of [.42,.84])p.push(turned([[.012,0],[0,.008]],5,0x3b3a37).rotateX(H).translate(x,y,.1))
  return [p]
 },
 wire_fence(){
  const p:G[]=[turned([[.09,0],[.082,.5],[.078,1.1],[.05,1.24],[0,1.25]],7,k=>k<3?0x6f5a45:0xa48a68,{vary:.13,wobble:.16}).rotateZ(.035).translate(-1.5,0,0)]
  for(const y of [.32,.62,.98]){p.push(pipe([[-1.52,y,.08],[-.7,y-.05,.08],[.5,y-.055,.08],[1.5,y,.08]],.009,0x77756d,3),block(.03,.035,.02,-1.51,y,.085,0x5a5852,{c:.005}))}
  return [p]
 },
 // Rolled steel wave on posts, bolted, with a reflector.
 guardrail(){
  const p:G[]=[],m=new Mold(),prof:[number,number][]=[[.44,.03],[.47,.085],[.53,.085],[.575,.025],[.625,.025],[.67,.085],[.73,.085],[.76,.03]],O:P=[0,.6,-3]
  for(let k=0;k<7;k++)for(let i=0;i<4;i++){const a=-2+i,b=a+1,[y,z]=prof[k],[Y,Z]=prof[k+1];m.face([[a,y,z],[b,y,z],[b,Y,Z],[a,Y,Z]],O,0xa9adab,.035,k%3===1?.12:0);m.face([[a,y,z],[b,y,z],[b,Y,Z],[a,Y,Z]],[0,.6,3],0x7b7f7e,.04)}
  p.push(m.done())
  for(const x of [-1.9,0,1.9]){p.push(block(.13,.84,.05,x,.42,-.1,0x85898a,{c:.01}),block(.05,.84,.12,x,.42,-.1,0x7a7e7f,{c:.01}),block(.1,.2,.13,x,.6,-.02,0x85898a,{c:.015}));for(const y of [.5,.7])p.push(turned([[.022,0],[.016,.014],[0,.016]],6,0x676b6b).rotateX(H).translate(x,y,.083))}
  p.push(block(.09,.06,.03,0,.6,.045,0xb8742e,{c:.01}),block(.016,.31,.012,.97,.6,.088,0x8d9190,{c:.004}))
  return [p]
 },
 hay_bale:()=>[roll(.7,1.25,0,.7,18)],
 hay_stack(){
  const p:G[]=[],rng=seedRandom(12);[[-.83,0,.83],[-.83,0,.83],[-.42,.42],[0]].forEach((xs,k)=>xs.forEach(x=>p.push(...bale(.8,.42,1.2,x+(rng()-.5)*.03,.22+k*.43,(rng()-.5)*.08,(rng()-.5)*.1))))
  for(let i=0;i<5;i++)p.push(tuft(5,.05,.16,.02,0xa98b4c,0xcdb26c,-1.1+i*.55,.01,.66,.4));return [p]
 },
 hay_rows(){
  const p:G[]=[];for(let k=0;k<2;k++)for(let i=0;i<3-k;i++)p.push(...roll(.655,1.2,(i-(2-k)/2)*1.32,.66+k*1.14,15).map((g,j)=>j?g:g));return [p]
 },
 log_pile(){
  const p:G[]=[];[4,3,2].forEach((n,k)=>{for(let i=0;i<n;i++)p.push(trunk(.225*(.92+((i*3+k)%4)*.05),4.35+((i*7+k*3)%5)*.06,(i-(n-1)/2)*.465,.23+k*.4,((i+k)%2-.5)*.14,10).rotateY(H))})
  for(const x of [-1.9,1.9]){for(const z of [-1.08,1.08])p.push(upright(1.34,.1,.1,x,0,z,0x6a543e));p.push(plank(2.3,.1,.12,x,.03,0,0x5d4a38,{ry:H}))}
  const m=new Mold();for(let i=0;i<22;i++){const x=(m.rng()-.5)*4.2,z=(m.rng()<.5?-1:1)*(1+m.rng()*.12),a=m.rng()*6,s=.05+m.rng()*.05;m.face([[x,.012,z],[x+Math.cos(a)*s,.012,z+Math.sin(a)*s],[x+Math.cos(a+1)*s,.03,z+Math.sin(a+1)*s]],[x,-1,z],i%2?0x7a5f47:0xc7a26e,.1)}
  p.push(m.done());return [p]
 },
 pallet(){
  const p:G[]=[];for(const x of [-.55,0,.55]){for(const z of [-.44,0,.44])p.push(block(.12,.085,.13,x,.058,z,0x93775a,{vary:.12}));p.push(plank(1.05,.018,.11,x,.01,0,OLD,{ry:H}))}
  for(let i=0;i<7;i++)p.push(plank(1.25,.024,.115,0,.115,-.46+i*.153,i===4?0x7c6a56:0x9f8362,{end:END,vary:.12,ry:(i%3-1)*.008}));for(const x of [-.55,0,.55])p.push(plank(1.05,.022,.1,x,.142-.05,0,0x8d7355,{ry:H}));return [p]
 },
 road_sign(){
  const p:G[]=[pipe([[0,0,-.03],[0,2.42,-.03]],.032,0x8f9494,8),turned([[.034,2.41],[.036,2.44],[0,2.46]],8,0x6f7474).translate(0,0,-.03)]
  const tri=(r:number,z:number,t:number,hex:number)=>turned([[r,0],[r,t],[0,t]],3,hex,{vary:.01}).rotateX(H).rotateZ(H-Math.PI/3).translate(0,2.02,z)
  // Rounded plate: a red rim, a pale face, a dark bend.
  p.push(tri(.56,0,.016,0xa5362a),tri(.42,.014,.006,0xe4dfcf),pipe([[-.02,1.83,.026],[-.02,1.98,.026],[.06,2.07,.026],[.05,2.17,.026]],.02,0x26282a,4),block(.1,.012,.03,.05,2.17,.026,0x26282a,{c:.002}))
  for(const y of [1.9,2.12])p.push(block(.12,.05,.06,0,y,-.025,STEEL,{c:.01}));p.push(block(.95,.002,.12,0,.001,0,0x7d7a70,{c:.0004}),turned([[.13,0],[.1,.06],[0,.07]],8,STONE[1],{wobble:.2}).translate(0,0,-.03));return [p]
 },
 tyre_stack(){
  const p:G[]=[];for(let i=0;i<4;i++)p.push(tyre((i%2-.5)*.06,.115+i*.228,(i%3-1)*.03,(i%2-.5)*.04));return [p]
 },
 bench(){
  const p:G[]=[],K=0x34393a
  for(const z of [-.17,-.035,.1,.235])p.push(plank(1.7,.045,.118,0,.455-(z<-.1?.012:0),z,0x8c6c4a,{end:END}));for(const y of [.63,.76,.89])p.push(plank(1.7,.1,.035,0,y,-.27-(y-.6)*.16,0x8c6c4a,{end:END,rx:-.16}))
  for(const x of [-.66,.66]){p.push(pipe([[x,.02,.25],[x,.42,.22],[x,.42,-.2],[x,.62,-.27],[x,.94,-.33]],.024,K,6),pipe([[x,.42,-.2],[x,.02,-.28]],.024,K,6),pipe([[x,.03,.29],[x,.03,-.3]],.02,K,5),pipe([[x,.45,.22],[x,.64,.2],[x,.66,.02],[x,.64,-.27]],.018,K,5));for(const z of [-.17,-.035,.1,.235])p.push(turned([[.01,0],[0,.006]],5,STEEL).translate(x,.478,z))}
  return [p]
 },
 notice_board(){
  const p:G[]=[];for(const x of [-.86,.86])p.push(upright(2.05,.11,.11,x,0,0,DARK),stick([x,1.85,.02],[x+Math.sign(-x)*.25,2.03,.02],.05,.05,DARK))
  for(let i=0;i<4;i++)p.push(plank(1.66,.26,.035,0,.96+i*.262,-.01,i%2?0x9a7c5a:0x917352,{}));for(const y of [.8,1.92])p.push(plank(1.72,.07,.08,0,y,.015,DARK))
  p.push(...roof(2,.3,2.02,.16,0x5a4636,2,3,0,.06))
  ;([[-.55,1.52,.32,.42,0xe2dac4,.04],[-.13,1.45,.28,.38,0xd9c88c,-.05],[.28,1.56,.34,.28,0xe2dac4,.02],[.61,1.36,.24,.34,0xb9c4c4,-.03],[.2,1.12,.32,.24,0xd3b8a2,.06],[-.38,1.08,.28,.22,0xe2dac4,-.04]] as const).forEach(([x,y,w,h,c,a])=>{
   p.push(block(w,h,.006,x,y,.02,c,{c:.001,rz:a,vary:.02,wear:0}),turned([[.014,0],[.01,.016],[0,.018]],6,0xa04030).rotateX(H).translate(x,y+h*.42,.022));for(let k=0;k<4;k++)p.push(block(w*(k%2?.55:.72),.012,.003,x-(k%2?w*.08:0),y+h*(.22-k*.15),.0245,0x6d6a60,{c:.0006,rz:a,wear:0}))})
  return [p]
 },
 mailbox(){
  const p:G[]=[upright(1.03,.09,.09,0,0,0,0x6a543e),plank(.4,.03,.16,0,1.04,0,0x7a624a,{ry:H}),stick([0,.78,.02],[0,1.02,.17],.04,.04,0x6a543e)],m=new Mold(),n=8,ring=(z:number,r=1):P[]=>[[-.11*r,1.055,z],...Array.from({length:n+1},(_,i)=>{const a=Math.PI*(1-i/n);return [Math.cos(a)*.11*r,1.18+Math.sin(a)*.1*r,z] as P}),[.11*r,1.055,z]]
  const a=ring(-.22),b=ring(.22),O:P=[0,1.15,0];for(let i=0;i<a.length;i++){const j=(i+1)%a.length;m.face([a[i],a[j],b[j],b[i]],O,0xd8d6ca,.03)}for(const q of [a,b])for(let i=1;i<q.length-1;i++)m.face([q[0],q[i],q[i+1]],O,0xc6c4b8,.02)
  p.push(m.done(),block(.18,.17,.012,0,1.15,.226,0xd8d6ca,{c:.004}),turned([[.014,0],[.012,.02],[0,.022]],6,STEEL).rotateX(H).translate(0,1.24,.232),block(.012,.13,.02,.118,1.23,-.06,0xa8392b,{c:.003}),block(.012,.06,.09,.118,1.31,-.025,0xa8392b,{c:.003}),block(.16,.05,.003,0,1.15,.234,0x4a4d4e,{c:.0006,wear:0}));return [p]
 },
 picnic_table(){
  const p:G[]=[],W=0x94754f;for(let i=0;i<5;i++)p.push(plank(1.8,.042,.142,0,.752,-.3+i*.15,i===3?0x86694a:W,{end:END,vary:.09}))
  for(const z of [-.7,.7])for(const d of [-.075,.075])p.push(plank(1.8,.042,.142,0,.45,z+d,W,{end:END,vary:.09}))
  for(const x of [-.62,.62]){for(const s of [-1,1])p.push(stick([x,0,s*.62],[x,.73,s*.2],.095,.045,0x76593c,END));p.push(plank(1.5,.095,.045,x+.045,.385,0,0x76593c,{ry:H,end:END}),plank(.7,.08,.045,x+.045,.69,0,0x76593c,{ry:H,end:END}),stick([x*.95,.4,0],[x*.3,.72,0],.07,.04,0x76593c));for(const z of [-.44,.44])p.push(turned([[.018,0],[.012,.014],[0,.016]],6,STEEL).rotateZ(-H).translate(x+.07,.385,z))}
  return [p]
 },
 cone(){
  const C=0xb9522c,Wt=0xded8c8;return [[block(.4,.045,.4,0,.024,0,0x2b2c2d,{c:.018}),turned([[.165,.045],[.15,.07],[.122,.24],[.097,.37],[.066,.52],[.045,.62],[.04,.68],[.03,.7],[.022,.69]],12,k=>k===2||k===4?Wt:C,{vary:.05})]]
 },
 fire_pit(){
  const p:G[]=[turned([[.6,0],[.55,.035],[.2,.05],[0,.05]],12,k=>k?0x2a2623:0x3c352e,{vary:.18})],rng=seedRandom(31)
  for(let i=0;i<13;i++){const a=i/13*6.283;p.push(rock(.15+rng()*.035,70+i).rotateY(a).translate(Math.cos(a)*.62,.1,Math.sin(a)*.62))}
  for(let i=0;i<5;i++)p.push(turned([[0,-.3],[.04,-.29],[.05,0],[.042,.28],[0,.3]],7,k=>k===0||k===3?0x8a6a48:i%2?0x2e2622:0x4a382b,{vary:.15,wobble:.2}).rotateZ(1.18).rotateY(i*1.26).translate(Math.cos(i*1.26)*.1,.17,-Math.sin(i*1.26)*.1))
  for(let i=0;i<5;i++)p.push(stone(.07,.05,.07,Math.cos(i*2.3)*.2,.06,Math.sin(i*2.3)*.2,0x4f4a45,rng));return [p]
 },
 shed(){
  const p:G[]=[],w=3,d=2.3,y=2.02,rise=.72,C=0xddd3c0,rng=seedRandom(3)
  for(let i=0;i<5;i++)for(const z of [-1,1])p.push(stone(.42,.2,.36,-1.35+i*.675,.08,z*1.05,STONE[i%5],rng))
  p.push(...cladding(w,.14,()=>y,d/2,C,14,x=>x>.28&&x<1.08),...turn(cladding(w,.14,()=>y,d/2,C,14),Math.PI));for(const s of [-1,1])p.push(...turn(cladding(d,.14,gab(y,rise*.86,d/2),w/2,C,11),s*H))
  for(const x of [-1.5,1.5])for(const z of [-1.15,1.15])p.push(upright(1.92,.11,.11,x,.12,z,TRIM,0,TRIM))
  // Ledged door with strap hinges, a small window, a spade against the wall.
  for(let i=0;i<4;i++)p.push(upright(1.66,.19,.035,.39+i*.196,.16,1.17,0x75695a));for(const yy of [.42,1.5])p.push(plank(.76,.11,.03,.68,yy,1.2,0x675c4e));p.push(stick([.36,.5,1.2],[1,1.42,1.2],.1,.028,0x675c4e))
  for(const yy of [.42,1.5])p.push(block(.34,.035,.012,.5,yy,1.222,IRON,{c:.004}));p.push(block(.03,.1,.03,1.0,.98,1.21,IRON,{c:.008}));for(const s of [-1,1])p.push(upright(1.82,.08,.05,.68+s*.44,.14,1.19,TRIM,0,TRIM));p.push(plank(1.02,.09,.06,.68,1.94,1.19,TRIM),...frame(.6,.5,-.75,1.32,1.18))
  p.push(...roof(w,d,y,rise,0x565b5e,5,4))
  for(const s of [-1,1])for(const e of [-1,1])p.push(stick([s*1.76,y+rise+.02,0],[s*1.76,y-.02,e*1.4],.13,.03,TRIM))
  p.push(pipe([[1.62,.12,1.42],[1.56,1.05,1.24]],.018,PINE,5),block(.2,.28,.02,1.625,.16,1.44,STEEL,{c:.006,rx:-.2}),pipe([[1.48,1.06,1.23],[1.64,1.06,1.23]],.018,PINE,5));return [p]
 },
 greenhouse(){
  const p:G[]=[],B=0xdedfd6,rng=seedRandom(9),L=4.9,D=2.9
  for(let i=0;i<9;i++)for(const s of [-1,1])p.push(stone(.56,.36,.2,-2.2+i*.55,.17,s*1.43,STONE[(i+(s>0?2:0))%5],rng,0,.1));for(let i=0;i<5;i++)for(const s of [-1,1])p.push(stone(.2,.36,.56,s*2.43,.17,-1.1+i*.55,STONE[i%5],rng,0,.1))
  const m=new Mold(),O:P=[0,1.1,0],g=(i:number)=>[0x9fb6b2,0x8aa5a3,0xaabfb8,0x93acac][i%4],bays=7,W=L/bays
  for(let i=0;i<bays;i++){const a=-L/2+i*W,b=a+W;for(const s of [-1,1]){const z=s*1.45;m.face([[a,.35,z],[b,.35,z],[b,1.02,z],[a,1.02,z]],O,g(i),.06);m.face([[a,1.02,z],[b,1.02,z],[b,1.66,z],[a,1.66,z]],O,g(i+2),.06)
    const open=i===4&&s>0?.28:0;m.face([[a,1.66,z],[b,1.66,z],[b,2.12,s*.72],[a,2.12,s*.72]],O,g(i+1),.06,.12);m.face([[a,2.12+open*.3,s*(.72+open)],[b,2.12+open*.3,s*(.72+open)],[b,2.58,0],[a,2.58,0]],O,g(i+3),.06,.12)}}
  for(const s of [-1,1])for(let i=0;i<4;i++){const a=-1.45+i*.725,b=a+.725,t=(z:number)=>1.66+.92*(1-Math.abs(z)/1.45),x=s*L/2;m.face([[x,.35,a],[x,.35,b],[x,t(b),b],[x,t(a),a]],O,g(i+(s>0?1:0)),.06)}
  // Plants behind the glass show as green shades low down.
  for(let i=0;i<12;i++)for(const s of [-1,1]){const x=-2.2+i*.4,h=.75+rng()*.45;m.face([[x-.17,.37,s*1.456],[x+.17,.37,s*1.456],[x+.02,h,s*1.456]],O,0x6f8a63,.14)}
  p.push(m.done());for(let i=0;i<=bays;i++){const x=-L/2+i*W;for(const s of [-1,1])p.push(block(.045,1.32,.05,x,1,s*1.47,B,{c:.01}),stick([x,1.67,s*1.47],[x,2.6,0],.045,.045,B))}
  for(const s of [-1,1]){for(const y of [.38,1.03,1.67])p.push(block(L+.08,.05,.06,0,y,s*1.475,B,{c:.012}));p.push(block(.06,.05,2.96,s*2.475,1.67,0,B,{c:.012}),block(.05,.9,.05,s*2.475,2.1,0,B,{c:.01}));for(const z of [-.45,.45])p.push(block(.055,1.6,.06,s*2.48,1.15,z,B,{c:.012}))}
  p.push(block(L+.12,.06,.09,0,2.61,0,B,{c:.015}),block(.05,.06,.86,2.5,1.94,0,B,{c:.012}),block(.05,.05,.86,2.5,.95,0,B,{c:.012}),block(.05,.12,.03,2.53,1.1,.34,IRON,{c:.008}));return [p]
 },
 stall:()=>stallOf(0xa04334,0xe2d8c0),
 stall_green:()=>stallOf(0x5d7852,0xe2d8c0),
 stall_yellow:()=>stallOf(0xc09a50,0xe8dcc0),
 gazebo(){
  const p:G[]=[],rng=seedRandom(14),W=0x6d5644,n=8,R=2.2,c=(i:number,r=R)=>{const a=(i+.5)*Math.PI/4;return [Math.cos(a)*r,Math.sin(a)*r]}
  for(let i=0;i<20;i++){const a=i/20*6.283;p.push(stone(.8,.3,.34,Math.cos(a)*2.44,.14,Math.sin(a)*2.44,STONE[i%5],rng,-a+H,.12))}
  for(let i=0;i<14;i++){const z=-2.2+i*.338,l=2*Math.sqrt(Math.max(.2,2.42*2.42-z*z));p.push(plank(l,.05,.325,0,.3,z,0x86705a,{end:END}))}
  for(let i=0;i<n;i++){const [x,z]=c(i),[X,Z]=c(i+1),a=-(i+.5)*Math.PI/4;p.push(upright(2.42,.14,.14,x,.32,z,W,a),block(.2,.12,.2,x,.39,z,W,{ry:a}),stick([x,2.74,z],[X,2.74,Z],.14,.1,W))
   for(const [e,f] of [[0,1],[1,0]]){const q=e?[X,Z]:[x,z],o=f?[X,Z]:[x,z],k=.2;p.push(stick([q[0],2.32,q[1]],[q[0]+(o[0]-q[0])*k,2.68,q[1]+(o[1]-q[1])*k],.07,.06,W))}
   if(i%4!==1){p.push(stick([x,1.18,z],[X,1.18,Z],.07,.09,W),stick([x,.52,z],[X,.52,Z],.06,.06,W));for(let k=1;k<6;k++){const t=k/6;p.push(block(.045,.62,.045,x+(X-x)*t,.85,z+(Z-z)*t,0x7d6651,{c:.01,ry:a}))}}
   // Shingles in five courses on each of the eight sides.
   for(let k=0;k<5;k++){const r0=2.85-k*.55,r1=r0-.62,y0=2.82+k*.27,y1=y0+.31,q=(j:number,r:number,y:number):P=>{const [u,v]=c(j,Math.max(.04,r));return [u,y,v]},m=new Mold(),A=q(i,r0,y0),B=q(i+1,r0,y0),C=q(i+1,r1,y1),D=q(i,r1,y1),mix=(s:P,t:P,f:number):P=>[s[0]+(t[0]-s[0])*f,s[1]+(t[1]-s[1])*f,s[2]+(t[2]-s[2])*f],N=5-k
    for(let j=0;j<N;j++){const f=j/N,g=(j+1)/N;m.face([mix(A,B,f),mix(A,B,g),mix(D,C,g),mix(D,C,f)],[0,2,0],0x6d5243,.14)}m.face([A,B,[B[0],B[1]-.05,B[2]],[A[0],A[1]-.05,A[2]]],[0,2.6,0],0x4d3a30,.06);p.push(m.done())}}
  p.push(turned([[.16,4.12],[.18,4.2],[.07,4.28],[.1,4.36],[.03,4.5],[0,4.52]],8,DARK));for(let i=1;i<4;i++)if(i!==5){const [x,z]=c(i+3,1.9),[X,Z]=c(i+4,1.9);p.push(stick([x,.76,z],[X,.76,Z],.05,.3,0x86705a))}return [p]
 },
 well(){
  const p:G[]=[],rng=seedRandom(6);for(let k=0;k<4;k++)for(let i=0;i<11;i++){const a=(i+k*.5)*.5712;p.push(stone(.49,.235,.27,Math.cos(a)*.82,.11+k*.215,Math.sin(a)*.82,STONE[Math.floor(rng()*5)],rng,-a+H,.16))}
  for(let i=0;i<9;i++){const a=i*.698;p.push(stone(.62,.1,.36,Math.cos(a)*.82,.9,Math.sin(a)*.82,0xa59d8c,rng,-a+H,.08))}p.push(turned([[.72,.44],[.72,.45],[0,.45]],14,0x1b2a30))
  for(const s of [-1,1])p.push(upright(1.5,.12,.12,s*.86,.85,0,DARK),stick([s*.86,1.95,0],[s*.86,2.2,.4],.07,.06,DARK),stick([s*.86,1.95,0],[s*.86,2.2,-.4],.07,.06,DARK))
  p.push(turned([[.03,-.95],[.03,-.8],[.085,-.78],[.085,.78],[.03,.8],[.03,1]],9,k=>k===2?0x7d6248:IRON,{vary:.08}).rotateZ(H).translate(0,1.72,0));for(let i=0;i<6;i++)p.push(turned([[.09,-.015],[.105,0],[.09,.015]],9,0xa39068).rotateZ(H).translate(-.1+i*.034,1.72,0))
  p.push(pipe([[-1,1.72,0],[-1.06,1.72,0],[-1.06,1.5,.1],[-1.2,1.5,.1]],.016,IRON,5),pipe([[0,1.65,.09],[0,1.3,.09]],.01,0xa39068,4),turned([[.1,1],[.13,1.22],[.135,1.23],[.12,1.23],[.11,1.12],[0,1.12]],9,(k,i)=>k?0x3a2f27:i%2?0x8a6f52:0x7b6249).translate(0,0,.09),turned([[.122,1.06],[.126,1.075],[.126,1.09]],9,IRON).translate(0,0,.09),pipe([[-.12,1.22,.09],[-.05,1.33,.09],[.05,1.33,.09],[.12,1.22,.09]],.008,IRON,4))
  p.push(...roof(1.7,1.1,2.2,.5,0x6a4c3d,4,4,0,.12));return [p]
 },
 // Dry stone: courses that wander, wedge stones in the gaps, a coping on edge, moss.
 stone_wall(){
  const rng=seedRandom(17),near:G[]=[block(2.9,.72,.3,0,.37,0,0x5f5a50,{c:.02,wear:0})],m=new Mold()
  for(let k=0;k<3;k++)for(let x=-1.5;x<1.45;){const w=Math.min(1.52-x,.24+rng()*.36),h=.25+rng()*.03;near.push(stone(w,h,.5-k*.05,x+w/2,.115+k*.23,(rng()-.5)*.03,STONE[Math.floor(rng()*5)],rng,(rng()-.5)*.06,.17));x+=w-.012}
  for(let x=-1.48;x<1.44;){const w=.13+rng()*.1;near.push(stone(w,.2+rng()*.07,.4,x+w/2,.775,0,STONE[Math.floor(rng()*5)],rng,(rng()-.5)*.14,.24));x+=w-.01}
  for(let i=0;i<9;i++){const x=(rng()-.5)*2.7,s=.05+rng()*.08;m.face([[x-s,.885,-.05],[x+s,.885,-.03],[x,.895,.1]],[x,0,0],0x6c7148,.12)}
  near.push(m.done());return [near]
 },
 garden_bed(){
  const p:G[]=[],W=0x77604a;for(const s of [-1,1]){p.push(plank(3,.11,.05,0,.06,s*.55,W,{end:END}),plank(2.98,.11,.05,0,.17,s*.555,0x836b53,{end:END}),plank(1.1,.11,.05,s*1.47,.06,0,W,{ry:H}),plank(1.1,.11,.05,s*1.47,.17,0,0x836b53,{ry:H}));for(const x of [-1.42,0,1.42])p.push(block(.07,.25,.07,x,.125,s*.51,DARK,{c:.012}))}
  const m=new Mold(),h=(i:number,j:number)=>.17+((i*7+j*13)%5)*.012+(j===1||j===3?.045:0),q=(i:number,j:number):P=>[-1.45+i*.29,h(i,j),-.52+j*.26];for(let i=0;i<10;i++)for(let j=0;j<4;j++)m.face([q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)],[0,-9,0],SOIL,.16);p.push(m.done())
  for(let i=0;i<8;i++){const x=-1.25+i*.357;p.push(tuft(i%4===3?9:7,.17,.17,.055,0x55703a,0x7f9650,x,.2,-.26,.55),i%2?tuft(6,.24,.1,.035,0x5f7a3c,0x8aa058,x,.2,.26,1.15):bush(.12,x,.29,.26,0x5a7440,0x8fa062,.8));if(i%2)p.push(turned([[0,-.03],[.035,-.02],[.04,.01],[0,.035]],6,i%4===1?0xa8432f:0xc0903a).translate(x+.05,.33,.3))}
  p.push(pipe([[1.2,.18,-.05],[1.2,.44,-.05]],.012,PINE,4),block(.16,.1,.01,1.2,.4,-.04,0xd8d0b8,{c:.002}));return [p]
 },
 planter(){
  const p:G[]=[];for(let k=0;k<3;k++)for(const s of [-1,1])p.push(plank(1.5,.13,.04,0,.075+k*.135,s*.22,k===1?0x7c6650:0x715b46,{end:END}),plank(.42,.13,.04,s*.72,.075+k*.135,0,0x715b46,{ry:H}))
  for(const x of [-.72,.72])for(const z of [-.22,.22])p.push(block(.07,.43,.07,x,.215,z,DARK,{c:.012}));p.push(block(1.4,.03,.4,0,.38,0,SOIL,{vary:.12}))
  for(let i=0;i<6;i++){const x=-.58+i*.232,z=(i%2-.5)*.14;p.push(tuft(8,.17,.16,.045,0x55703a,0x7a9150,x,.38,z,.5));for(let k=0;k<3;k++){const a=k*2.1+i,X=x+Math.cos(a)*.07,Z=z+Math.sin(a)*.09,y=.56+k*.04;p.push(turned([[.012,-.02],[.05,.012],[.02,.02],[0,.012]],5,q=>q>1?0xc9a040:[0xa85262,0xd6c3bb,0xb98238][i%3],{vary:.12,wobble:.3}).rotateZ(.4*Math.cos(a)).translate(X,y,Z))}}return [p]
 },
 silo(){
  const p:G[]=[],R=1.7,n=20,line:[number,number][]=[[R+.06,0],[R+.06,.22],[R,.24]];for(let i=1;i<=10;i++)line.push([R,.24+i*.735-.05],[R+.045,.24+i*.735-.025],[R,.24+i*.735]);line.push([R+.09,7.62],[R*.62,8.2],[.34,8.55],[.34,8.68],[.4,8.7],[0,8.84])
  p.push(turned(line,n,(k,i)=>k<2?0x8d897d:k>32?k>34?0x8b9092:i%2?0xa3a8a7:0x959b9b:(k%3===0||k%3===1)?0x9da2a1:i%5===2?0xb2b0a5:0xb9bcb8,{vary:.045}))
  for(const s of [-1,1])p.push(pipe([[s*.2,.3,1.86],[s*.2,7.75,1.86],[s*.2,8.1,1.3]],.022,0x63696b,5));for(let i=0;i<22;i++)p.push(pipe([[-.2,.45+i*.33,1.86],[.2,.45+i*.33,1.86]],.013,0x63696b,4));for(let k=0;k<7;k++){const y=2.4+k*.78,q:P[]=Array.from({length:6},(_,i)=>{const a=i/5*Math.PI;return [Math.cos(a)*.34,y,1.86+Math.sin(a)*.42]});p.push(pipe(q,.012,0x63696b,4))}
  p.push(block(.06,1.5,.8,1.72,1.05,0,0x7b8284,{c:.02}),block(.08,.12,.2,1.77,1.05,.25,IRON),pipe([[-1.2,.5,-1.36],[-1.25,7.4,-1.42],[-.9,8.05,-1]],.07,0x8b9092,7),turned([[.12,-.1],[.2,.1],[.14,.24],[0,.26]],8,0x8b9092).translate(-1.2,.35,-1.36));return [p]
 },
 kayak_rack(){
  const p:G[]=[],W=OAK;for(const x of [-2.2,0,2.2]){for(const z of [-.95,.95])p.push(upright(2.12,.12,.12,x,0,z,W),stick([x,1.7,z],[x+(x>1?-.4:.4),2.1,z],.07,.06,W));for(const y of [.32,1.12])p.push(plank(2.05,.08,.09,x,y,0,W,{ry:H,end:END}));p.push(plank(2.2,.1,.09,x,2.08,0,W,{ry:H}))}
  for(const z of [-.95,.95])p.push(plank(4.7,.11,.09,0,2.12,z,W,{end:END}));p.push(...roof(4.6,2.1,2.15,.45,0x5f5348,4,5,0,.22))
  const boat=(y:number,z:number,hex:number,rim:number)=>{const m=new Mold(),K=11,S=(i:number)=>{const t=i/(K-1)*2-1,w=.29*Math.max(0,1-Math.abs(t)**2.3)+.012,rise=.09*t*t*t*t;return {x:t*1.95,p:[[0,-.13+rise*1.2],[w*.72,-.1+rise],[w,0+rise],[w*.72,.075+rise],[0,.12+rise]] as [number,number][]}}
   for(let i=0;i<K-1;i++){const a=S(i),b=S(i+1);for(let j=0;j<4;j++)for(const s of [-1,1]){const seat=j===3&&(i===4||i===5);m.face([[a.x,a.p[j][0]*0+a.p[j][1],a.p[j][0]*s],[a.x,a.p[j+1][1],a.p[j+1][0]*s],[b.x,b.p[j+1][1],b.p[j+1][0]*s],[b.x,b.p[j][1],b.p[j][0]*s]],[0,0,0],seat?0x26282a:j===2?rim:hex,.05)}}
   const g=[m.done(),pipe(Array.from({length:11},(_,i)=>{const a=i/10*6.283;return [Math.cos(a)*.4,.125,Math.sin(a)*.17] as P}),.018,0x2b2d2e,4)];for(const s of [-1,1])g.push(pipe([[s*1.6,.12,0],[s*1.75,.2,0],[s*1.86,.16,0]],.01,0x2b2d2e,4));return g.map(q=>q.translate((z>0?.1:-.12),y,z))}
  p.push(...boat(.5,.48,0xb78a3c,0xd9cfb4),...boat(.5,-.48,0x9d4433,0xd9cfb4),...boat(1.3,.48,0x4a6f76,0xc9c2a8),...boat(1.3,-.48,0x7d8a4a,0xd9cfb4))
  for(const [x,z] of [[2.32,.7],[2.32,.45]] as const)p.push(pipe([[x,.2,z],[x+.04,1.95,z]],.016,PINE,5),block(.02,.4,.16,x+.005,.35,z,0xa04334,{c:.008}));return [p]
 },
 parasol(){
  const p:G[]=[turned([[.3,0],[.28,.07],[.08,.09],[.035,.1],[.03,2.38],[.05,2.42],[0,2.5]],10,k=>k<3?STONE[1]:0xb99c74)],m=new Mold(),n=8,A=0xd9cdb0,B=0xb2654a
  for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,q=(t:number,r:number,y:number):P=>[Math.cos(t)*r,y,Math.sin(t)*r],h=(a+b)/2;for(const [r0,y0,r1,y1] of [[.05,2.42,.68,2.26],[.68,2.26,1.3,2.0]]){const f:P[][]=[[q(a,r0,y0),q(h,r0*.94,y0-.012),q(h,r1*.95,y1-.02),q(a,r1,y1)],[q(h,r0*.94,y0-.012),q(b,r0,y0),q(b,r1,y1),q(h,r1*.95,y1-.02)]];for(const g of f){m.face(g,[0,0,0],i%2?A:B,.05);m.face(g,[0,9,0],i%2?0x9a9078:0x7e4836,.05)}}
   p.push(pipe([q(a,.04,1.75),q(a,.68,2.23)],.008,0x8a7455,4))}
  p.push(m.done(),loose(new T.CylinderGeometry(1.3,1.3,.17,16,1,true).translate(0,1.915,0),0xc9bc9c,(_,y)=>(2-y)*3))
  for(let i=0;i<6;i++){const z=-.42+i*.168,l=2*Math.sqrt(.55*.55-z*z);p.push(plank(l,.035,.16,0,.74,z,0x94754f,{end:END}))}for(let i=0;i<4;i++){const a=i*H+.78;p.push(stick([Math.cos(a)*.42,0,Math.sin(a)*.42],[Math.cos(a)*.2,.72,Math.sin(a)*.2],.05,.04,OAK))}
  for(let i=0;i<3;i++){const a=i*2.09+.5,x=Math.cos(a)*1.0,z=Math.sin(a)*1.0;for(let k=0;k<3;k++)p.push(plank(.36,.03,.11,x,.45,z-.12+k*.12,0x94754f,{end:END}));for(const s of [-1,1])for(const e of [-1,1])p.push(stick([x+s*.17,0,z+e*.15],[x+s*.12,.44,z+e*.12],.04,.035,OAK));p.push(plank(.3,.03,.03,x,.2,z,OAK))}
  return [p]
 },
 crop_veg(){
  const p:G[]=[],m=new Mold();for(let i=0;i<3;i++){const x=(i-1)*.667,q=(j:number,k:number):P=>[x+[-.26,-.1,.1,.26][k],[0,.1,.1,0][k]+((j*5+k*3)%4)*.009*(k%3?1:0),-1+j*.4];for(let j=0;j<5;j++)for(let k=0;k<3;k++)m.face([q(j,k),q(j+1,k),q(j+1,k+1),q(j,k+1)],[x,-9,0],SOIL,.14)
   for(let k=0;k<4;k++)p.push(tuft(i===1?6:7,i===1?.24:.16,i===1?.13:.19,i===1?.04:.07,i===1?0x59733a:0x50693a,i===1?0x8aa054:0x7d9350,x,.09,-.75+k*.5,i===1?1.1:.6))}
  p.push(m.done());return [p]
 },
 boathouse(){
  const p:G[]=[],RED=0x8f4033,w=5,d=6,y=3.9,rng=seedRandom(21)
  for(const x of [-2.35,0,2.35])for(const z of [-2.9,-1,1,2.9])p.push(turned([[.16,0],[.14,.6],[.15,1.25]],8,0x5c4b3d,{vary:.12,wobble:.12}).translate(x,0,z));for(const x of [-2.35,2.35])p.push(stick([x,.25,-2.9],[x,1.05,-1],.09,.06,DARK),stick([x,.25,2.9],[x,1.05,1],.09,.06,DARK))
  for(let i=0;i<26;i++)p.push(plank(5.6,.06,.25,0,1.24,-3.27+i*.2616,0x7f705d,{end:END,vary:.1}));for(const x of [-2.4,0,2.4])p.push(plank(6.7,.16,.14,x,1.12,0,DARK,{ry:H}))
  p.push(...cladding(w,1.27,gab(y,1.55,2.55),d/2,RED,18,x=>Math.abs(x)<1.25),...turn(cladding(w,1.27,gab(y,1.55,2.55),d/2,RED,18),Math.PI));for(const s of [-1,1])p.push(...turn(cladding(d,1.27,()=>y,w/2,RED,20),s*H))
  for(const s of [-1,1]){for(const e of [-1,1])p.push(upright(2.62,.16,.16,s*2.5,1.27,e*3,TRIM,0,TRIM));for(const z of [-1.6,1.4])p.push(...turn(frame(.8,.75,0,2.75,2.54),s*H).map(g=>g.translate(0,0,z)))
   // Two leaves of the boat door, boarded and braced.
   for(let i=0;i<5;i++)p.push(upright(2.12,.245,.04,s*(.125+i*.25),1.3,3.03,0x6f3a2f));for(const yy of [1.55,2.36,3.18])p.push(plank(1.2,.12,.035,s*.625,yy,3.07,TRIM));p.push(stick([s*.1,1.6,3.07],[s*1.15,2.32,3.07],.1,.03,TRIM),stick([s*.1,2.42,3.07],[s*1.15,3.12,3.07],.1,.03,TRIM),block(.4,.05,.02,s*1.05,1.55,3.1,IRON,{c:.006}),block(.4,.05,.02,s*1.05,3.18,3.1,IRON,{c:.006}),upright(2.25,.12,.07,s*1.33,1.27,3.05,TRIM,0,TRIM))
   p.push(stick([-.0,y+1.72,s*3.3],[-2.95,y-.08,s*3.3],.18,.04,TRIM),stick([0,y+1.72,s*3.3],[2.95,y-.08,s*3.3],.18,.04,TRIM))}
  p.push(plank(2.9,.14,.08,0,3.52,3.06,TRIM),...frame(.6,.55,0,4.55,3.04));p.push(...turn(roof(d,w,y,1.62,0x555b5e,8,5,0,.3),H))
  // Rope coil, ladder down to the water, a lifebuoy.
  p.push(turned([[.13,-.05],[.25,-.05],[.27,0],[.25,.05],[.13,.05],[.11,0],[.13,-.05]],12,(_,i)=>i%3?0xd9d2c0:0xa04334).rotateX(H).translate(1.85,2.5,3.1),turned([[.1,0],[.2,.03],[.2,.09],[.1,.12],[.09,.05]],10,0xa39068).translate(-1.9,1.27,3.16));for(const x of [-.25,.25])p.push(upright(1.4,.06,.06,x-1.6,.1,3.42,OAK));for(let i=0;i<4;i++)p.push(plank(.5,.05,.05,-1.6,.3+i*.28,3.42,OAK));void rng;return [p]
 },
 wood_bridge(){
  const p:G[]=[],L=9;for(let i=0;i<34;i++)p.push(plank(3.84,.08,L/34*.96,(i%3-1)*.015,1.12,-L/2+(i+.5)*L/34,i%7===3?0x776552:0x8a745c,{end:END,vary:.11}))
  for(const s of [-1,1]){p.push(turned([[.17,-4.5],[.19,0],[.17,4.5]],8,0x5e4b3b,{vary:.1,wobble:.1}).rotateX(H).translate(s*1.55,.92,0),turned([[.15,-4.5],[.16,0],[.15,4.5]],8,0x5e4b3b,{vary:.1}).rotateX(H).translate(s*.5,.94,0),plank(L,.09,.13,s*1.87,1.97,0,0x8a745c,{ry:H,end:END}),plank(L,.1,.05,s*1.87,1.56,0,0x7d6954,{ry:H}))
   for(let i=0;i<7;i++){const z=-4.35+i*1.45;p.push(upright(1.0,.12,.12,s*1.88,1,z,0x6a5745));if(i%2)p.push(stick([s*2.0,1.0,z],[s*1.93,1.7,z],.07,.05,0x6a5745))}
   for(const z of [-3,3])p.push(turned([[.17,0],[.14,.95]],8,0x5a4838,{vary:.12,wobble:.14}).translate(s*1.5,0,z))}
  for(const z of [-3,3])p.push(plank(3.6,.18,.16,0,.78,z,0x5e4b3b),stick([-1.4,.15,z],[1.4,.7,z],.09,.06,0x5e4b3b));return [p]
 },
 dock(){
  const p:G[]=[];for(let i=0;i<50;i++)p.push(plank(3.1,.05,.285,((i*7)%5-2)*.016,.5,-7.35+i*.3,i%9===4?0x74685a:0x86765f,{end:0xa8957a,vary:.12}));for(const x of [-1.25,1.25])p.push(plank(15,.15,.13,x,.4,0,0x64533f,{ry:H}))
  for(let i=0;i<5;i++)for(const s of [-1,1])p.push(turned([[.13,0],[.12,.5],[.12,i%2?.52:.55]],8,k=>k>1?0x9b8a72:0x574737,{vary:.12,wobble:.14}).translate(s*1.47,0,-7+i*3.5));return [p]
 },
 water_tower(){
  const p:G[]=[],top=11,R=2.25,legs=[[-1,-1],[1,-1],[1,1],[-1,1]],at=(k:number,y:number):P=>{const s=R*(1.15-.15*y/top);return [legs[k%4][0]*s,y,legs[k%4][1]*s]},C=0x6b7172,n=24
  for(let k=0;k<4;k++){p.push(pipe([at(k,0),at(k,top)],.13,C,8),block(.7,.3,.7,at(k,0)[0],.14,at(k,0)[2],STONE[1],{c:.05}));for(let j=0;j<3;j++){const a=.3+j*3.55,b=a+3.55;p.push(pipe([at(k,a),at(k+1,b)],.035,C,5),pipe([at(k+1,a),at(k,b)],.035,C,5),pipe([at(k,b),at(k+1,b)],.06,C,6))}}
  // Staved tank with hoops, a walkway with a rail, conical shingled hat.
  p.push(turned([[2.9,top-.25],[3.9,top-.2],[3.9,top-.08],[3.2,top-.06]],n,OLD),turned([[3.12,top-.06],[3.2,top],[3.2,top+4.3],[3.45,top+4.3]],n,(k,i)=>[0x9b8468,0x927b60,0x9b8468,0x8a745a][(i+k)%4],{vary:.08}))
  for(let i=0;i<6;i++)p.push(turned([[3.21,-.04],[3.25,0],[3.21,.04]],n,0x55595a).translate(0,top+.35+i*.72,0));for(let k=0;k<5;k++)p.push(turned([[3.55-k*.68,top+4.24+k*.36],[3.57-k*.68,top+4.3+k*.36],[2.8-k*.68<.1?.08:2.8-k*.68,top+4.72+k*.36]],n,(q,i)=>q?(i+k)%3?0x6d5243:0x7a5d4c:0x4d3a30,{vary:.1}));p.push(turned([[.1,16.1],[.2,16.2],[.1,16.45],[0,16.5]],8,IRON))
  const ring=(y:number,r:number):P[]=>Array.from({length:25},(_,i)=>{const a=i/24*6.283;return [Math.cos(a)*r,y,Math.sin(a)*r]});p.push(pipe(ring(top+.95,3.84),.025,C,4),pipe(ring(top+.45,3.84),.018,C,4));for(let i=0;i<16;i++){const a=i/16*6.283;p.push(pipe([[Math.cos(a)*3.84,top-.1,Math.sin(a)*3.84],[Math.cos(a)*3.84,top+.95,Math.sin(a)*3.84]],.02,C,4))}
  p.push(pipe([[0,.2,0],[0,top,0]],.17,0x7d8283,9));for(const s of [-1,1])p.push(pipe([[s*.22,.1,2.75],[s*.22,top+.9,3.95]],.022,C,4));for(let i=0;i<30;i++){const y=.4+i*.37;p.push(pipe([[-.22,y,2.75+1.2*(y-.1)/(top+.8)],[.22,y,2.75+1.2*(y-.1)/(top+.8)]],.014,C,3))}return [p]
 },
 lookout_tower(){
  const p:G[]=[],top=12,c=[[-1,-1],[1,-1],[1,1],[-1,1]],r=(y:number)=>2.1-.55*y/top,at=(k:number,y:number):P=>[c[k%4][0]*r(y),y,c[k%4][1]*r(y)],W=0x6f5a47,B=0x7c6753
  for(let k=0;k<4;k++){p.push(stick(at(k,0),at(k,top),.24,.24,W,END),block(.62,.24,.62,at(k,0)[0],.11,at(k,0)[2],STONE[1],{c:.05}));for(let j=0;j<4;j++){p.push(stick(at(k,j*3+.25),at(k+1,j*3+3),.13,.06,B),stick(at(k+1,j*3+.25),at(k,j*3+3),.13,.06,B),stick(at(k,j*3+3),at(k+1,j*3+3),.17,.12,W))}}
  // Flights that turn at every landing, with treads and a rail.
  for(let k=0;k<6;k++){const y=k*2,s=k%2?1:-1,z=s*.42;for(const e of [-1,1])p.push(stick([-.95*s,y+.1,z+e*.33],[.75*s,y+2,z+e*.33],.15,.05,W));for(let i=0;i<8;i++)p.push(plank(.62,.04,.21,-.85*s+i*.215*s,y+.28+i*.235,z,B,{ry:H}));p.push(stick([-.95*s,y+1,z+s*.33],[.75*s,y+2.9,z+s*.33],.07,.05,B),plank(1.7,.06,.6,.95*s,y+2.02,0,B,{ry:H}))}
  for(let i=0;i<14;i++)p.push(plank(4.3,.06,.3,0,top+.2,-2+i*.308,B,{end:END}));for(const x of [-1.6,0,1.6])p.push(plank(4.3,.2,.14,x,top+.06,0,W,{ry:H}))
  for(const [x,z] of c)p.push(upright(2.25,.16,.16,x*1.95,top+.22,z*1.95,W),stick([x*1.95,top+1.9,z*1.95],[x*1.4,top+2.4,z*1.95],.09,.07,W),stick([x*1.95,top+1.9,z*1.95],[x*1.95,top+2.4,z*1.4],.09,.07,W))
  for(let q=0;q<4;q++){const g:G[]=[];for(let i=0;i<13;i++)g.push(upright(.82,.24,.035,-1.75+i*.292,top+.26,1.98,i%4===2?0x7c6753:0x8a745d));g.push(plank(4.1,.07,.16,0,top+1.14,1.98,W),plank(4.2,.15,.1,0,top+2.44,1.95,W));p.push(...turn(g,q*H))
   for(let k=0;k<5;k++){const f=(j:number):[number,number]=>[2.75-j*.55,top+2.42+j*.27],[a,ya]=f(k),b=Math.max(.05,a-.62),yb=ya+.31,m=new Mold(),N=6-k;for(let j=0;j<N;j++){const u=-1+2*j/N,v=-1+2*(j+1)/N;m.face([[u*a,ya,a],[v*a,ya,a],[v*b,yb,b],[u*b,yb,b]],[0,top,0],0x65493b,.14)}m.face([[-a,ya,a],[a,ya,a],[a,ya-.05,a],[-a,ya-.05,a]],[0,ya,0],0x46342b);p.push(...turn([m.done()],q*H))}}
  p.push(turned([[.12,15.1],[.14,15.2],[.05,15.3],[.02,15.55],[0,15.56]],7,IRON));return [p]
 },
 hedge(){
  const rng=seedRandom(5),p:G[]=[];for(let i=0;i<9;i++)p.push(bush(.4+rng()*.1,-1.28+i*.32,.42+rng()*.06,(rng()-.5)*.1,0x46562f,0x5f7040,1.05));for(let i=0;i<8;i++)p.push(bush(.26+rng()*.08,-1.3+i*.37,.82+rng()*.08,(rng()-.5)*.16,0x52643a,0x73844c,.85));return [p]
 },
 crop_corn(){
  const rng=seedRandom(3),p:G[]=[],m=new Mold();for(let i=0;i<12;i++){const x=(i%3+.5)/3*2-1+(rng()-.5)*.1,z=-.85+Math.floor(i/3)*.55+(rng()-.5)*.12,h=1.75+rng()*.35;m.face([[x-.022,0,z],[x+.022,0,z],[x,h,z]],[x,1,z-1],0x718045,.1);m.face([[x-.022,0,z],[x+.022,0,z],[x,h,z]],[x,1,z+1],0x718045,.1)
   for(let k=0;k<6;k++){const a=k*2.6+i,c=Math.cos(a),s=Math.sin(a),y=.25+k*.27,l=.42+rng()*.14,b:P=[x,y,z],o:P=[x+c*l*.5,y+.24,z+s*l*.5],e:P=[x+c*l,y+.05,z+s*l],u:P=[o[0]-s*.045,o[1]-.02,o[2]+c*.045],v:P=[o[0]+s*.045,o[1]-.02,o[2]-c*.045];for(const f of [-99,99]){m.face([b,u,v],[x,f,z],f<0?0x7f9350:0x57693a,.12);m.face([u,e,v],[x,f,z],f<0?0x91a35e:0x57693a,.12)}}
   if(i%2)p.push(turned([[0,0],[.04,.05],[.035,.17],[0,.24]],5,k=>k?0xc49f4c:0x7f9350,{vary:.1}).rotateZ(-.35).translate(x+.03,1.05,z));for(let k=0;k<3;k++){const a=k*2.1+i;m.face([[x,h-.03,z],[x+Math.cos(a)*.05,h+.1,z+Math.sin(a)*.05],[x+Math.cos(a)*.1,h+.17,z+Math.sin(a)*.1]],[x,0,z],0xb89a5a,.1)}}
  p.push(m.done());return [p]
 },
 // Standing wheat: a stalk, a flag leaf here and there, a plump ear leaning with the wind. Every
 // blade has both its sides, so none vanishes from one direction; lit from above like grass.
 crop_wheat(){
  const m=new Mold(),rng=seedRandom(150);for(let i=0;i<96;i++){const x=(i%12+.5)/6-1+(rng()-.5)*.2,z=rng()*2-1,h=.7+rng()*.24,f=rng()*3.14,a=Math.cos(f),b=Math.sin(f),l=rng()*.9-.45,tx=x+Math.cos(l)*.12,tz=z+Math.sin(l)*.12,w=.013,ex=Math.cos(l)*.05,ez=Math.sin(l)*.05,u=.024
   for(const s of [-9,9]){const O:P=[x+b*s,0,z-a*s];m.face([[x-a*w,0,z-b*w],[x+a*w,0,z+b*w],[tx,h,tz]],O,0xb0924c,.16)
    m.face([[tx-ex*.2,h-.05,tz-ez*.2],[tx+a*u,h+.03,tz+b*u],[tx+ex,h+.14,tz+ez],[tx-a*u,h+.04,tz-b*u]],O,i%4?0xd6b262:0xe0c47e,.12)}
   if(i%3===0)m.face([[x,h*.45,z],[x+b*.16,h*.62,z-a*.16],[x+b*.02+a*.02,h*.52,z]],[x,-9,z],0x9c9150,.14)}
  const g=m.done(),n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);return [[g]]
 },
 flagpole(){
  const p:G[]=[loose(new T.PlaneGeometry(1.5,.95,8,3).translate(.79,6.75,0),0xb8463a,x=>x/1.5*3.2,g=>paint(g,0xb8463a,.05,3)),turned([[.17,.3],[.17,.36],[.1,.42],[.07,.46],[.062,2.4],[.075,2.42],[.055,2.46],[.04,7.34],[.06,7.36],[.06,7.38],[.03,7.39]],10,0xdedfda,{vary:.03}),turned([[0,7.38],[.06,7.4],[.08,7.45],[.055,7.49],[0,7.5]],8,0xc9a950)]
  p.push(block(.62,.16,.6,0,.08,0,STONE[1],{c:.03}),block(.46,.16,.46,0,.23,0,STONE[2],{c:.03}),block(.03,.16,.03,.075,1.25,0,IRON,{c:.008}),pipe([[.09,1.25,0],[.085,4,.02],[.05,7.3,0]],.006,0xcfc7b2,3),pipe([[.09,1.32,0],[.13,1.25,.01],[.09,1.16,0],[.06,1.25,.03],[.09,1.32,0]],.01,0xcfc7b2,3));for(const y of [6.3,7.2])p.push(turned([[.05,-.012],[.062,0],[.05,.012]],8,IRON).translate(0,y,0))
  return [p]
 },
 clothesline(){
  const p:G[]=[],sag=(x:number)=>1.78-.16*(1-(x/2.2)**2);for(const s of [-1,1])p.push(upright(1.93,.095,.095,s*2.25,0,0,OAK),plank(.95,.07,.07,s*2.25,1.8,0,OAK,{ry:H,end:END}),stick([s*2.25,1.5,0],[s*2.25,1.78,.32],.05,.04,OAK),stick([s*2.25,1.5,0],[s*2.25,1.78,-.32],.05,.04,OAK))
  for(const z of [0,.4])p.push(pipe(Array.from({length:9},(_,i)=>[-2.25+i*.5625,i&&i<8?sag(-2.25+i*.5625):1.83,z] as P),.007,0xbdb5a0,3))
  // Each piece is cut from cloth: hanging folds, sleeves, legs, a stripe.
  const cloth=(shape:[number,number][],x:number,z:number,hex:number,seed:number,band?:number)=>{const s=new T.Shape(shape.map(([u,v])=>new T.Vector2(u,v)));let g:G=new T.ShapeGeometry(s);const q=new T.PlaneGeometry(1,1,6,4);void q
   // Cut across so that folds have corners to hang on.
   const P0=g.index?g.toNonIndexed():g,pos=P0.attributes.position,out:number[]=[];const split=(a:P,b:P,c:P,d:number)=>{if(!d){out.push(...a,...b,...c);return}const m=(u:P,v:P):P=>[(u[0]+v[0])/2,(u[1]+v[1])/2,0],e=m(a,b),f=m(b,c),h=m(c,a);split(a,e,h,d-1);split(e,b,f,d-1);split(h,f,c,d-1);split(e,f,h,d-1)};for(let i=0;i<pos.count;i+=3)split([pos.getX(i),pos.getY(i),0],[pos.getX(i+1),pos.getY(i+1),0],[pos.getX(i+2),pos.getY(i+2),0],shape.length>5?1:2)
   for(let i=0;i<out.length;i+=3){const u=out[i],v=out[i+1];out[i+2]=Math.sin(u*13+seed)*.035*Math.min(1,-v*2.5);out[i]+=x;out[i+1]+=sag(x+u)}
   g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(out,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(out.length/3*2),2));g.computeVertexNormals();g.translate(0,0,z)
   p.push(loose(g,hex,(_,y)=>Math.max(0,sag(x)-y)*1.7,h=>{paint(h,hex,.05,seed);if(band!==undefined){const c=h.attributes.color,y=h.attributes.position,k=new T.Color(band);for(let i=0;i<c.count;i+=3){const v=(y.getY(i)+y.getY(i+1)+y.getY(i+2))/3-sag(x);if(v<-.62&&v>-.86)for(let j=0;j<3;j++)c.setXYZ(i+j,k.r,k.g,k.b)}}return h}))
   for(const u of [shape[0][0]*.85,-shape[0][0]*.85])p.push(block(.018,.075,.03,x+u,sag(x+u)+.005,z,0xb38f5c,{c:.004}))}
  const sheet=(w:number,h:number):[number,number][]=>[[-w/2,0],[w/2,0],[w/2,-h],[-w/2,-h]],shirt:[number,number][]=[[-.2,0],[.2,0],[.38,-.24],[.29,-.31],[.21,-.2],[.21,-.6],[-.21,-.6],[-.21,-.2],[-.29,-.31],[-.38,-.24]],legs:[number,number][]=[[-.17,0],[.17,0],[.2,-.72],[.06,-.72],[0,-.22],[-.06,-.72],[-.2,-.72]]
  cloth(sheet(1.1,1.02),-1.5,0,0xd8d0bc,1,0x9aa79a);cloth(shirt,-.5,0,0x71858c,2);cloth(shirt,.28,0,0xa3614c,3);cloth(legs,.92,0,0x4c5a63,4);cloth(sheet(.75,.9),1.62,0,0xc9bb94,5);cloth(sheet(.5,.6),-.9,.4,0xb59a6a,6);cloth(shirt,.55,.4,0xd0c8b4,7)
  return [p]
 }
}
/** Small or loose things have one shape; the rest get a lighter twin for a distance. */
const ONE=new Set(['fence','wire_fence','cone','crop_corn','crop_veg','crop_wheat','flagpole','pallet','road_sign','mailbox','hay_bale','hay_rows','tyre_stack'])
export const yard:Record<string,()=>G[][]>=Object.fromEntries(Object.entries(made).map(([id,f])=>[id,ONE.has(id)?f:()=>{coat.of=id==='shed'?new Set([0xddd3c0]):null;try{return twin(f()[0])}finally{coat.of=null}}]))
