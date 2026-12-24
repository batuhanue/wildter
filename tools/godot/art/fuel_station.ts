import {block,fresh,pipe,plank,put,shade,turned,type G,type P} from '../../../src/client/craft.ts'
import {Home} from '../../../src/client/village.ts'

// Filling station of the valley: a plastered shop and workshop on a field-stone foot, and its roof drawn seven metres
// forward over the pumps on two timber columns, as mountain barns shelter a cart. Same stones, beams and shingles as the
// village houses. Metres; the site frame is 13.3 x 8.2 x 14.5 with the road at +Z. Walls, columns and pump island stand
// exactly in the solid boxes of townPlans.ts.
const GREY=[0x8f8474,0x7d7467,0x9d917e,0x716a5f,0x897b66,0x948c80],SHINGLE=[0x6e5f50,0x5f5347,0x7a6a58,0x665a4e,0x54493f]
const LARCH=0x85603f,BEAM=0x684a35,DARK=0x3b2a20,CREAM=0xe3d5b4,OXIDE=0x9a3328,PINE=0x3f5a4a,IRON=0x33322f,STEEL=0x9a9a94,BRASS=0xa8874a,GLOW=0xf3dfae,RUBBER=0x29292a
const FLAT={kind:'shingle' as const,hex:SHINGLE}
const CX=-.5,HALF=5.6,EAVE=4.7,RISE=2.75,OUT=.55,LONG=7.2,POSTS=[-4.75,3.6],POST_Z=5.55

/** Lamps: `g` burns from dusk to dawn (scenery.gdshaderinc: above 3.45). */
const lit=(g:G,id=3.48)=>{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,id);return g}
/** A drop of fuel as a flat plate, facing +Z. */
function drop(b:Home,x:number,y:number,z:number,s:number,hex:number,face=1){
 const n=b.fine?12:7,ring=Array.from({length:n},(_,i):P=>{const a=i/n*6.2832,k=Math.max(0,Math.sin(a));return [x+Math.cos(a)*s*(1-k*k*.62)*face,y+(Math.sin(a)*(1+.75*k**3))*s,z]})
 for(let i=0;i<n;i++)b.m.face([ring[i],ring[(i+1)%n],[x,y,z]],[x,y,z-face],hex,.02)
}

function pump(cx:number,cz:number,fine:boolean,bare:number):G[]{
 const g:G[]=[],y0=.2,at=(p:G)=>g.push(p.translate(cx,0,cz))
 at(block(1.0,.12,.66,0,y0+.06,0,IRON,{c:.02}))
 at(block(.92,1.34,.54,0,y0+.79,0,OXIDE,{c:.055,wear:.1}))
 at(block(.84,.5,.5,0,y0+1.7,0,CREAM,{c:.09,wear:.08}))
 at(block(.98,.07,.6,0,y0+1.45,0,STEEL,{c:.02}))
 at(block(.5,.1,.36,0,y0+1.98,0,OXIDE,{c:.03}))
 // The glass crown: a lit globe, as every old pump wore.
 at(lit(turned([[.0,0],[.13,0],[.235,.1],[.25,.23],[.19,.37],[.08,.43],[0,.44]],fine?12:7,GLOW,{vary:.02})).translate(0,y0+2.03,0))
 for(const f of [1,-1]){
  const z=.27*f+.004*f
  if(!fine){at(block(.6,.3,.02,0,y0+1.72,.255*f,0x2b3036,{c:.004}));continue}
  // Dial: a dark face in a steel ring, numerals as two white drums, the needle.
  at(block(.62,.34,.03,0,y0+1.72,.255*f,STEEL,{c:.012}));at(lit(block(.55,.27,.012,0,y0+1.72,.272*f,0x323c46,{c:.004,wear:0}),2.3))
  for(const [y,n] of [[1.79,4],[1.67,3]] as const)for(let i=0;i<n;i++)at(block(.085,.08,.01,(-.5*(n-1)+i)*.105,y0+y,.281*f,CREAM,{c:.004}))
  at(block(.62,.72,.016,0,y0+.92,z,0xa93d30,{c:.03,wear:.2}));at(block(.44,.05,.02,0,y0+1.33,z,STEEL,{c:.006}))
  at(block(.3,.3,.012,0,y0+1.0,z+.01*f,CREAM,{c:.05,wear:.06}))
  for(let i=0;i<4;i++)at(block(.3,.018,.012,0,y0+.4+i*.05,z,0x5f211b,{c:.003}))
 }
 // Hose and nozzle on the side away from the diesel holster.
 const s=-bare,x=s*.46
 at(block(.05,.3,.18,s*.485,y0+1.16,.02,IRON,{c:.01}));at(pipe([[x,y0+1.42,-.12],[x+s*.12,y0+1.36,-.14],[x+s*.17,y0+.9,-.12],[x+s*.13,y0+.42,-.02],[x+s*.16,y0+.34,.08],[x+s*.18,y0+.62,.16],[x+s*.12,y0+1.0,.1],[x+s*.09,y0+1.17,.03]],.021,RUBBER,fine?7:4))
 if(fine){at(pipe([[x+s*.07,y0+1.08,.04],[x+s*.1,y0+1.22,.03],[x+s*.09,y0+1.34,.0],[x+s*.06,y0+1.4,-.05]],.02,STEEL,6));at(pipe([[x+s*.085,y0+1.1,.05],[x+s*.15,y0+1.16,.06],[x+s*.13,y0+1.28,.03]],.009,IRON,5))
  for(const a of [-1,1])for(const f of [-1,1])at(turned([[0,0],[.018,0],[.018,.02],[0,.024]],6,STEEL).translate(a*.44,y0+.12,f*.28))}
 return g
}

function station(fine:boolean):G[]{
 fresh()
 const g:G[]=[]
 const sub=(b:Home,x=0,z=0)=>{const m=b.m.done();g.push(m.translate(x,0,z));return b}
 // ---- The house: workshop on the left, shop on the right.
 const h=new Home({w:11.2,d:6.8,foot:.55,eave:EAVE,trim:LARCH,quoin:GREY,bands:[{to:3.95,skin:'plaster',hex:CREAM},{to:99,skin:'board',hex:0x7a5032}],roof:{rise:RISE,eave:OUT,gable:.3,...FLAT}},fine,71)
 h.gate(0,-3.35,.06,2.75,2.85,{hex:PINE,panels:true,post:true,stone:[LARCH,LARCH],glass:[1.7,.42]})
 h.look(0,-.85,2.0,1.0,1.25,{frame:CREAM,panes:[2,3],trim:LARCH,box:true})
 h.gate(0,.75,.16,1.12,2.3,{hex:OXIDE,glass:[.66,.95],wood:LARCH})
 h.look(0,3.3,1.95,2.5,1.55,{frame:CREAM,panes:[5,2],trim:LARCH,curtain:false})
 for(const [u,w] of [[-2.1,1.1],[.6,1.1]] as const)h.look(1,u,2.05,w,1.15,{frame:CREAM,panes:[2,3],trim:LARCH,shut:PINE})
 h.look(3,1.6,2.05,1.1,1.15,{frame:CREAM,panes:[2,3],trim:LARCH,shut:PINE});h.look(3,-1.5,2.05,1.1,1.15,{frame:CREAM,panes:[2,3],trim:LARCH,shut:PINE})
 h.look(2,-3,2.3,1.4,.75,{frame:CREAM,panes:[3,2],trim:LARCH});h.look(2,.6,2.3,1.4,.75,{frame:CREAM,panes:[3,2],trim:LARCH});h.gate(2,3.4,.1,1,2.1,{hex:PINE,wood:LARCH})
 h.look(2,0,5.55,.95,.95,{frame:CREAM,panes:[2,2],trim:LARCH,shut:OXIDE,cut:true});h.look(0,0,5.35,1.25,.95,{frame:CREAM,panes:[3,2],trim:LARCH})
 h.shell()
 // Sill beam where plaster meets boards.
 for(let t=0;t<4;t++){h.rect(t,0,3.95,2*h.half(t)+.16,.2,0,.12,BEAM);if(fine)h.rect(t,0,4.07,2*h.half(t)+.2,.05,0,.15,LARCH)}
 for(const u of [-5.05,-1.62,1.62])h.lamp(0,u,2.75)
 h.lamp(3,0,2.7)
 // Kerb along the front: worn slabs, so nobody drives into the shop window.
 {let u=-1.75;while(u<5.55){const w=Math.min(5.6-u,fine?.75+h.rng()*.5:2.6);h.rect(0,u+w/2,.075,w-.02,.15,.05,1.12+h.jog(.02),h.any(GREY),.05);u+=w}}
 // By the door: a bench, cans of oil on a shelf, the air hose on its reel, a broom.
 h.bench(0,-.85,1.5)
 h.rect(0,1.95,1.55,.8,.05,.02,.3,LARCH);h.rect(0,1.95,1.05,.8,.05,.02,.3,LARCH)
 if(fine)for(const y of [1.075,1.575])for(let i=0;i<5;i++){const c=[0xb0862f,OXIDE,PINE,0xb0862f,0x55606a][(i+(y>1.3?2:0))%5];h.rect(0,1.63+i*.16,y+.1,.115,.2+(i%2)*.03,.1,.215,c,.05)}
 sub(h,CX,-3.45)

 // ---- Everything that is not on a wall.
 const b=new Home({w:2*HALF,d:14.2,foot:0,eave:EAVE,trim:LARCH,bands:[{to:0,skin:'plaster',hex:CREAM}],roof:{rise:RISE,eave:OUT,gable:0,...FLAT}},fine,72)
 const k=RISE/HALF,yr=EAVE+RISE+.12,W=HALF+OUT,ye=yr-k*W,n=Math.hypot(W,yr-ye),nx=(yr-ye)/n,ny=W/n,under=(x:number,d=0)=>yr-k*Math.abs(x-CX)-d
 for(const s of [-1,1]){
  const at=(f:number,u:number,up:number):P=>[CX+s*(W*f+up*nx),yr-(yr-ye)*f+up*ny,.02+u]
  b.lay(at,n,LONG,LONG,'shingle',SHINGLE)
  b.m.face([at(0,-LONG,-.05),at(0,LONG,-.05),at(1,LONG,-.05),at(1,-LONG,-.05)],at(.5,0,4),DARK,.02)
  // Boarded underside, board by board where one stands beneath it.
  const N=fine?17:1;for(let i=0;i<N;i++){const f0=i/N,f1=(i+1)/N-(fine?.004:0);b.m.face([at(f0,-LONG,-.07),at(f0,LONG,-.07),at(f1,LONG,-.07),at(f1,-LONG,-.07)],at((f0+f1)/2,0,4),0x8d6440,.07)}
  b.m.face([at(1,-LONG,.02),at(1,LONG,.02),at(1,LONG,-.14),at(1,-LONG,-.14)],at(.3,0,0),BEAM,.05)
  // Rafters over the pumps, purlins under them.
  if(fine)for(let i=0;i<8;i++){const z=.55+i*.9;b.bar([CX+s*.12,under(CX+.12,.2),z],[CX+s*(W-.12),under(CX+W-.12,.2),z],[0,0,1],.11,.17,LARCH,.08)}
  for(const f of [.5,.965])b.bar([CX+s*HALF*f,under(CX+HALF*f,.4),-.1],[CX+s*HALF*f,under(CX+HALF*f,.4),LONG-.16],[1,0,0],.2,.24,BEAM,.06)
  // Barge boards, a lighter fillet on top.
  for(const z of [LONG,-LONG+.04]){b.bar([CX,yr-.08,z],[CX+s*(W+.02),ye-.08,z],[0,0,1],.09,.32,BEAM);b.bar([CX,yr+.06,z+.02*Math.sign(z)],[CX+s*(W+.04),ye+.06,z+.02*Math.sign(z)],[0,0,1],.11,.1,LARCH)}
  // Gutter and its pipe down the back corner.
  b.tube([[CX+s*(W+.05),ye-.04,-LONG],[CX+s*(W+.05),ye-.04,LONG]],.07,0x5a5f5e,6)
  if(fine){const X=CX+s*(HALF+.16);b.tube([[CX+s*(W+.05),ye-.1,-.5],[CX+s*(W+.02),ye-.25,-.5],[X,ye-.55,-.5],[X,.5,-.5],[X+s*.02,.16,-.5],[X+s*.16,.1,-.5]],.05,0x5a5f5e,6)}
 }
 b.bar([CX,yr-.36,-.1],[CX,yr-.36,LONG-.12],[1,0,0],.22,.28,BEAM);b.ridge([CX,yr+.06,LONG+.03],[CX,yr+.06,-LONG-.03],.13,SHINGLE)
 // Two trusses: one on the columns, one against the shop.
 const tie=4.25
 for(const [z,full] of [[POST_Z,true],[6.95,false]] as const){
  const e=full?HALF-.1:HALF*.52,y=full?tie:under(CX+e,.42)
  b.bar([CX-e,y,z],[CX+e,y,z],[0,0,1],full?.26:.16,full?.34:.22,BEAM);b.bar([CX,y,z],[CX,yr-.3,z],[0,0,1],.2,.22,BEAM)
  for(const s of [-1,1]){b.bar([CX+s*(e-.05),y+.06,z],[CX,yr-.42,z],[0,0,1],.18,.24,BEAM);if(full){b.bar([CX+s*.12,tie+.25,z],[CX+s*HALF*.5,under(CX+HALF*.5,.5),z],[0,0,1],.14,.16,LARCH)}}
 }
 // Columns: larch on a stone foot, with knees that carry the beams.
 for(const x of POSTS){
  const f=new Home({w:.78,d:.78,foot:1.05,eave:9,trim:LARCH,bands:[],roof:{rise:0,eave:0,gable:0,...FLAT}},fine,73+x)
  for(let t=0;t<4;t++)f.masonry(t,0,1.05,.07,.0,.24,.36,GREY);f.box(-.47,.47,1.05,1.17,-.47,.47,GREY[2],.05);sub(f,x,POST_Z)
  if(fine)g.push(block(.36,tie-1.3,.36,x,(tie+1.17)/2-.02,POST_Z,LARCH,{c:.045,wear:.18}));else b.box(x-.18,x+.18,1.17,tie-.1,POST_Z-.18,POST_Z+.18,LARCH)
  if(fine)g.push(block(.46,.16,.46,x,1.25,POST_Z,IRON,{c:.02}),block(.52,.14,.52,x,tie-.23,POST_Z,BEAM,{c:.03}))
  for(const s of [-1,1])b.bar([x+s*.1,tie-1.25,POST_Z],[x+s*1.05,tie-.14,POST_Z],[0,0,1],.16,.18,LARCH)
  b.bar([x,tie-1.25,POST_Z-.1],[x,tie-.14,POST_Z-1.05],[1,0,0],.16,.18,LARCH)
  b.bar([x,tie+.02,-.05],[x,tie+.02,POST_Z],[1,0,0],.22,.28,BEAM)
 }
 // The sign hangs before the front truss: a cream drop on oxide red, framed in larch.
 {const y=5.85,z=7.08,N=fine?20:10,R=(r:number,i:number):P=>[CX+Math.cos(i/N*6.2832)*r,y+Math.sin(i/N*6.2832)*r,z]
  for(let i=0;i<N;i++){const p=(r:number,o:number,j:number):P=>{const q=R(r,j);return [q[0],q[1],q[2]+o]};b.m.face([p(.78,.05,i),p(.78,.05,i+1),[CX,y,z+.05]],[CX,y,z-1],OXIDE,.03);b.m.face([p(.78,.05,i),p(.78,.05,i+1),p(.88,.09,i+1),p(.88,.09,i)],[CX,y,z-1],CREAM,.03);b.m.face([p(.88,.09,i),p(.88,.09,i+1),p(.88,-.05,i+1),p(.88,-.05,i)],[CX,y,z],LARCH,.05);b.m.face([p(.88,-.05,i),p(.88,-.05,i+1),[CX,y,z-.05]],[CX,y,z+1],BEAM,.04)}
  drop(b,CX,y-.1,z+.075,.36,CREAM)}
 // Lamps on their rods over the pumps.
 for(const x of [-1.3,.95]){b.tube([[x,tie+.1,POST_Z-1.4],[x,3.62,POST_Z-1.4]],.018,IRON,5);g.push(turned([[.05,.2],[.3,0],[.29,-.02],[.05,.12]],fine?12:7,PINE).translate(x,3.5,POST_Z-1.4),lit(turned([[0,-.1],[.09,-.07],[.11,.02],[.05,.1]],fine?8:5,GLOW,{vary:.02}),2.05).translate(x,3.52,POST_Z-1.4));b.bar([x,tie+.1,POST_Z-2.9],[x,tie+.1,POST_Z],[1,0,0],.12,.14,LARCH)}
 // Island of dressed stone, rounded at the ends, iron hoops to keep bumpers off.
 {const z0=5.42,z1=6.38,y=.2;let x=-2.72;while(x<1.98){const w=Math.min(2-x,fine?.62+b.rng()*.4:2.4);b.box(x+.008,x+w-.008,0,y+b.jog(.006),z0,z1,b.any(GREY),.05);x+=w}
  for(const s of [-1,1]){const cx=s<0?-2.72:2,N=fine?7:4,q=(i:number,Y:number,r=.48):P=>{const a=-1.5708+i/N*3.1416;return [cx+s*Math.cos(a)*r,Y,(z0+z1)/2+Math.sin(a)*r]};for(let i=0;i<N;i++){b.m.face([q(i,0),q(i+1,0),q(i+1,y),q(i,y)],[cx,.1,5.9],GREY[i%5],.05,.04);b.m.face([q(i,y),q(i+1,y),[cx,y,5.9]],[cx,0,5.9],GREY[2],.03)}
   const X=cx+s*.1;b.tube([[X,.15,5.6],[X,.78,5.6],[X,.92,5.7],[X,.92,6.1],[X,.78,6.2],[X,.15,6.2]],.045,0xd9c9a0,7);if(fine)for(const zz of [5.6,6.2])b.tube([[X,.42,zz],[X,.56,zz]],.052,OXIDE,7)}}
 g.push(...pump(-1.3,5.9,fine,1),...pump(.95,5.9,fine,1))
 if(fine){
  // Between the pumps' feet: a bucket with a squeegee. On the wall: hose reel, a ladder by the lean-to, spare tyres.
  g.push(turned([[.1,0],[.135,.26],[.145,.27],[.125,.265],[.11,.2],[0,.2]],10,0x6d7a80).translate(1.78,.2,5.75),plank(.55,.025,.025,1.82,.58,5.78,LARCH,{rz:1.32}))
  g.push(turned([[0,-.06],[.2,-.06],[.2,-.045],[.12,-.04],[.12,.04],[.2,.045],[.2,.06],[0,.06]],14,k=>k===3?RUBBER:OXIDE).rotateX(Math.PI/2).translate(CX-1.72,1.45,.13),pipe([[CX-1.6,1.4,.16],[CX-1.56,.8,.2],[CX-1.66,.42,.2],[CX-1.76,.8,.2],[CX-1.74,1.1,.18]],.016,RUBBER,6))
  for(const [x,z,r] of [[CX-5.05,.42,.1],[CX-4.98,.36,-.04]] as const)g.push(put(turned([[.2,-.1],[.36,-.11],[.4,-.05],[.4,.05],[.36,.11],[.2,.1],[.2,-.1]],16,RUBBER),0,0,0).rotateX(Math.PI/2-.2+r).translate(x,.42,z-.1))
 }
 // Lean-to on the shaded side over the ladder and the bottles.
 {const l=new Home({w:11.2,d:6.8,foot:0,eave:EAVE,trim:LARCH,bands:[],roof:{rise:RISE,eave:OUT,gable:.3,...FLAT}},fine,75)
  l.lean(1,-3.2,-.9,[.02,3.35],[1.4,2.75],'shingle',SHINGLE);for(const u of [-3,-1.1])l.console(1,u,2.95,1.2,LARCH,.16,true,.9)
  l.stack(2.6,-1.2,EAVE+.6,7.62,.86,GREY,'slate',SHINGLE)
  if(fine){for(const y of [1.0,1.45])l.beam(l.at(1,2.0,y,.1),l.at(1,2.0,y+.02,.12),.05,IRON);for(const y of [1.35,1.62])l.beam(l.at(1,1.55,y,.13),l.at(1,2.95,y,.13),.055,LARCH);for(let i=0;i<5;i++)l.beam(l.at(1,1.68+i*.28,1.35,.13),l.at(1,1.68+i*.28,1.62,.13),.04,LARCH)}
  // Wild vine up the west wall and under the eaves.
  const V=[0x4f6a2c,0x5f7d35,0x446028,0x7a4a2c];for(let i=0;i<(fine?150:26);i++){const f=l.rng(),u=2.95+l.jog(.32+f*.55)-f*f*1.0,q=l.at(3,u,.25+f*3.5,.06+l.rng()*.1);l.tuft(q[0],q[1],q[2],(fine?.13:.34)*(1.1-.4*f),V[Math.floor(l.rng()*3.12)])}
  sub(l,CX,-3.45)}
 // Half barrels of flowers at the foot of the columns.
 for(const x of [POSTS[0],POSTS[1]]){const s=x<0?-1:1,X=x-s*.78
  g.push(turned([[.26,0],[.33,.2],[.34,.4],[.29,.4],[.28,.33],[0,.33]],fine?12:7,(k)=>k>3?0x3a2a1f:LARCH,{vary:.1}).translate(X,0,5.2));for(let i=0;i<(fine?22:6);i++){const a=b.rng()*6.28,r=.26*Math.sqrt(b.rng());b.tuft(X+Math.cos(a)*r,.45+b.rng()*.14,5.2+Math.sin(a)*r,fine?.085:.17,i%2?[0xd8412f,0xe05840,0xefe2cf][i%3]:[0x4f7a2c,0x608c36,0x44692a][i%3])}}
 sub(b)
 return g
}
/** The model near and far, in its unit box. */
export const fuel_station=()=>[true,false].map(fine=>{const g=station(fine);shade(g);return g})
export const frame:[number,number,number]=[13.3,8.2,14.5]
