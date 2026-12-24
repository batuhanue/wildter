import {across,BARN,BEAM,BRASS,both,CREAM,DARK,GLOW,GREY,Hall,HAY,IRON,LARCH,LEAF,LIME,OXIDE,PINE,RUBBER,SAND,SHINGLE,SLATE,STEEL,TEAL,WOOD} from './hall.ts'
import {block,pipe,turned,type G,type P} from '../../../src/client/craft.ts'

// Where the valley works: barn, shop, repair shop, workshop and sawmill. Metres in the frame of the site, road at +Z.
// Walls and posts stand in the solid boxes of townPlans.ts, simulation/barn.ts and SOLIDS below.
const FLAT={kind:'shingle' as const,hex:SHINGLE}
const move=(g:G,x:number,z=0)=>g.translate(x,0,z)
const TOOLS=[0x6b4a32,0x55606a,OXIDE]

/** 11.8 x 7.6 x 13.5. The doors are models of their own (barn_door), the inside too (barn_inside). */
export const barn=both(fine=>{
 const b=new Hall({w:8.4,d:12.4,foot:.5,eave:4.3,trim:0xcfc0a0,bands:[{to:99,skin:'board',hex:BARN}],roof:{rise:3.1,eave:.45,gable:.5,...FLAT}},fine,81),W=0xcfc0a0
 b.slim=[0];b.cut(0,-2.07,2.07,3.32)
 // Doorway in cream boards, the iron rail its two leaves hang on, a board that keeps the rain off it.
 for(const s of [-1,1])b.rect(0,s*2.16,1.72,.18,3.4,-.2,.055,W)
 b.rect(0,0,3.42,4.5,.2,-.2,.055,W);b.rect(0,0,3.6,8.3,.05,.075,.13,IRON);b.rect(0,0,3.8,8.36,.05,.03,.34,LARCH);if(fine)for(const u of [-4,-2.7,-1.35,0,1.35,2.7,4])b.rect(0,u,3.64,.05,.24,.05,.12,IRON)
 // The hatch the hay goes in by, and the beam with its pulley.
 b.gate(0,0,4.75,1.3,1.35,{hex:BARN,wood:W});if(fine)for(const s of [-1,1])b.bar(b.at(0,-.6*s,4.85,.125),b.at(0,.6*s,6.0,.125),[0,0,1],.1,.03,W)
 b.bar([0,6.62,6.1],[0,6.62,7.05],[1,0,0],.16,.2,LARCH);if(fine){b.tube([[0,6.5,6.92],[0,5.3,6.9]],.014,0xb9a27a,4);b.box(-.06,.06,6.34,6.52,6.86,6.98,IRON)}
 b.lamp(0,-1.0,4.25)
 for(const u of [-4.2,-1.4,1.4,4.2])b.look(1,u,2.35,.8,.8,{frame:W,trim:W,panes:[2,2],shut:u===1.4?undefined:0x6d3227,cross:true})
 b.gate(2,-1.9,.3,1.15,2.15,{hex:0x6d3227,wood:W});b.steps(2,-1.9,.3,1.3,1);b.look(2,1.7,2.3,.8,.8,{frame:W,trim:W,panes:[2,2]});b.gate(2,0,4.7,1.2,1.25,{hex:BARN,wood:W})
 b.shell();b.edges(W,.5);b.hat()
 b.gutter(1,1,0x5a5f5e);b.gutter(3,1,0x5a5f5e)
 // The lean-to on its posts, straw under it, and what hangs on the wall.
 b.lean(3,-5.75,5.75,[.03,3.42],[2.9,2.56],'shingle',SHINGLE)
 for(const u of [-5.2,-1.75,1.75,5.2]){b.box(-4.2-2.76,-4.2-2.54,.16,2.42,u-.11,u+.11,LARCH,.07);b.box(-4.2-2.84,-4.2-2.46,0,.17,u-.19,u+.19,GREY[2],.07);for(const s of [-1,1])if(Math.abs(u+s*.7)<5.3)b.bar([-6.85,1.78,u+s*.06],[-6.85,2.36,u+s*.64],[1,0,0],.1,.12,LARCH);if(fine)b.bar([-4.2,3.18,u],[-6.85,2.44,u],[0,0,1],.12,.15,LARCH)}
 b.bar([-6.85,2.42,-5.6],[-6.85,2.42,5.6],[1,0,0],.17,.2,LARCH)
 for(const [z,y,n] of [[-4.55,0,3],[-3.6,0,3],[-2.65,0,3],[-4.1,1,2],[-3.1,1,2]] as const)for(let i=0;i<n-1;i++)b.bale(-5.87+i*.57,-5.87+(i+1)*.57,y*.57+.02,y*.57+.58,z-.46,z+.46)
 for(const z of [-3.9,-3.2])b.bale(-5.6,-5.05,1.16,1.72,z-.35,z+.35)
 if(fine){
  for(const y of [.5,.9,1.3,1.7,2.1])b.bar([-4.36,y,2.4],[-4.36,y,2.85],[0,1,0],.04,.04,LARCH);for(const z of [2.4,2.85])b.bar([-4.36,.05,z],[-4.36,2.4,z],[1,0,0],.05,.07,LARCH)
  // Fork, rake, a cart wheel that waits for its cart.
  for(const [z,h] of [[3.5,0],[3.8,1]] as const){b.tube([[-4.4,.1,z],[-4.33,1.75,z]],.018,WOOD[1],5);h?b.box(-4.36,-4.32,1.72,1.78,z-.2,z+.2,WOOD[2]):[-1,0,1].forEach(k=>b.tube([[-4.33,1.72,z],[-4.33,1.85,z+k*.07],[-4.31,2.1,z+k*.08]],.009,IRON,4))}
  const R=(i:number,r:number,x:number):P=>[x+.12*(1-r),.62+Math.sin(i*.5236)*r*.6,4.5+Math.cos(i*.5236)*r*.6];for(let i=0;i<12;i++){b.bar(R(i,1,-4.55),R(i+1,1,-4.55),[1,0,0],.07,.07,LARCH);if(i%2)b.bar(R(i,.12,-4.55),R(i,.95,-4.55),[1,0,0],.04,.05,WOOD[3])}
  b.rect(1,-5.2,.32,.5,.5,.14,.6,WOOD[1]);b.bench(1,2.8,1.4)
 }
 return [move(b.m.done(),1.21)]
})

/** 11.4 x 8.3 x 10.8. The village shop: plaster below, larch above, a porch full of crates. */
export const market=both(fine=>{
 const b=new Hall({w:9.2,d:7.7,foot:.5,eave:4.95,trim:LARCH,quoin:GREY,bands:[{to:3.3,skin:'plaster',hex:CREAM},{to:99,skin:'log',hex:0x6b4830}],roof:{rise:2.75,eave:1.0,gable:.8,...FLAT}},fine,82),W=0xe9dfc6
 b.gate(0,0,.3,1.5,2.35,{hex:TEAL,glass:[1.0,1.25],wood:LARCH})
 for(const s of [-1,1])b.look(0,s*2.65,1.88,2.3,1.5,{frame:TEAL,trim:LARCH,panes:[4,2],lintel:'wood'})
 for(const u of [-2.75,2.75])b.look(0,u,4.42,.85,1.0,{shut:TEAL,cut:true,curtain:true,frame:W});b.look(0,0,4.45,1.3,1.05,{shut:TEAL,cut:true,curtain:true,panes:[4,2],frame:W,box:true});b.look(0,0,6.15,.7,.75,{frame:W,panes:[2,2]})
 b.gate(1,1.9,.3,1.3,2.2,{hex:TEAL,wood:LARCH,panels:true});for(const u of [-2.4,-.5])b.look(1,u,2.0,.9,1.1,{frame:W,shut:TEAL,cut:true})
 for(const u of [-2.5,0,2.5]){b.look(3,u,2.0,.9,1.1,{frame:W,shut:TEAL,cut:true,box:true})}
 for(const u of [-2.6,2.6]){b.look(2,u,2.0,.9,1.1,{frame:W,shut:TEAL});b.look(2,u,4.3,.8,.95,{frame:W,shut:TEAL,cut:true})}b.gate(2,0,.3,1.1,2.15,{hex:TEAL,wood:LARCH});b.steps(2,0,.3,1.3,1);b.steps(1,1.9,.3,1.5,1)
 b.shell();b.hat()
 for(let t=0;t<4;t++){b.rect(t,0,3.3,2*b.half(t)+.3,.22,0,.13,BEAM);if(fine)b.rect(t,0,3.43,2*b.half(t)+.34,.05,0,.16,LARCH)}
 // Porch: worn flags, five posts, a roof of the same shingles.
 {const N=fine?9:3,K=fine?3:1;for(let i=0;i<N;i++)for(let k=0;k<K;k++){const w=9.1/N,d=1.95/K;b.rect(0,-4.55+w*(i+.5),.13,w-.02,.26+b.jog(.006),d*k+.005,d*(k+1)-.012,b.any(SAND),.05)}b.rect(0,0,.06,9.12,.13,0,1.94,0x6b6255,.02)}
 if(fine)b.rect(0,0,.07,2.2,.13,1.94,2.25,GREY[2],.06)
 b.lean(0,-4.75,4.75,[.05,3.28],[2.12,2.62],'shingle',SHINGLE);b.rect(0,0,2.56,9.2,.2,1.66,1.86,BEAM)
 for(const u of [-4.35,-1.35,1.35,4.35]){b.rect(0,u,1.36,.17,2.24,1.67,1.85,LARCH);b.rect(0,u,.33,.26,.16,1.62,1.9,BEAM);for(const s of [-1,1])if(Math.abs(u+s*.5)<4.4)b.bar(b.at(0,u+s*.05,1.98,1.76),b.at(0,u+s*.5,2.46,1.76),[0,0,1],.1,.11,LARCH);if(fine)b.bar(b.at(0,u,3.1,.05),b.at(0,u,2.6,1.9),[1,0,0],.1,.13,LARCH)}
 b.lamp(0,-1.12,2.4);b.lamp(0,1.12,2.4)
 // Fruit and vegetables under the windows, in crates on two slanting shelves.
 const F=[[0xc0392b,0xcf4a30,0xb7352a],[0xe0902f,0xe8a33c],[0x7da23a,0x6c9232],[0xd8b638,0xe3c650],[0x8a4a6a,0x7a3f5e],[0xb5602c,0xc77138]]
 for(const s of [-1,1]){
  for(const [k,y,a] of [[0,.98,.34],[1,.66,.84]] as const){for(let i=0;i<4;i++){const u=s*2.65-1.0+i*.665,q=b.at(0,u,0,a);b.crate(q[0],y-.12,q[2],.6,.42,.24,F[(i*2+k*3+(s>0?1:0))%6])}b.rect(0,s*2.65,y-.15,2.8,.05,a-.23,a+.23,LARCH)}
  for(const e of [-1,1]){b.rect(0,s*2.65+e*1.34,.55,.07,.6,.14,.2,LARCH);b.rect(0,s*2.65+e*1.34,.38,.07,.26,.95,1.02,LARCH)}
 }
 if(fine){ // A chalk board, milk churns, brooms, string bags from the beam.
  b.bar([-.98,.27,3.85+1.35],[-.98,1.15,3.85+1.12],[1,0,0],.05,.05,LARCH);b.rect(0,1.05,.85,.56,.8,1.28,1.31,0x2f3733,.02);for(const e of [-1,1])b.rect(0,1.05+e*.3,.8,.05,.98,1.26,1.33,LARCH);b.rect(0,1.05,1.27,.62,.05,1.26,1.33,LARCH);for(let i=0;i<4;i++)b.flat(0,1.02+b.jog(.03),1.1-i*.15,.34+b.jog(.08),.03,1.318,0xd8d6cc)
 }
 // The sign: an apple.
 const g:G[]=[]
 b.bar(b.at(0,0,3.5,1.0),b.at(0,0,3.5,2.05),[1,0,0],.07,.09,IRON)
 {const c=b.at(0,0,3.42+.02,2.2);b.roundel([c[0],3.72,c[2]],[0,0,1],.52,TEAL,CREAM,(q,O)=>{const n=fine?16:8,A=(i:number):P=>{const a=i/n*6.2832,r=.27*(1+.08*Math.cos(2*a)-.16*Math.max(0,Math.sin(a))**8);return q(Math.cos(a)*r*1.04,Math.sin(a)*r-.05,.05)};for(let i=0;i<n;i++)b.m.face([A(i),A(i+1),q(0,-.05,.055)],O,OXIDE,.03);b.m.face([q(-.015,.17,.056),q(.02,.17,.056),q(.05,.32,.056),q(.02,.33,.056)],O,BEAM);b.m.face([q(.03,.22,.056),q(.12,.2,.056),q(.24,.31,.056),q(.12,.33,.056)],O,LEAF[1])})}
 b.stack(2.9,-1.3,6.1,7.75,.8,GREY,'slate',SHINGLE);b.gutter(1,-1,0x5a5f5e);b.gutter(3,-1,0x5a5f5e)
 if(fine){const churn=(x:number,z:number)=>turned([[.0,0],[.17,0],[.18,.06],[.18,.42],[.1,.52],[.1,.58],[.13,.6],[.13,.66],[0,.67]],10,0x8d9396,{vary:.05}).translate(x,.26,z);g.push(churn(4.1,4.35),churn(3.95,4.75))}
 return [move(b.m.done(),0,-.75),...g.map(q=>move(q,0,-.75))]
})

/** 15.6 x 7.6 x 10.2. One can drive in through the middle: benches, a hoist and a pit within. */
export const repair_shop=both(fine=>{
 const b=new Hall({w:9.3,d:15.0,foot:.75,eave:4.45,trim:LARCH,quoin:GREY,bands:[{to:3.55,skin:'plaster',hex:LIME},{to:99,skin:'board',hex:0x6f4a31}],roof:{rise:2.65,eave:.38,gable:.36,kind:'slate',hex:SLATE}},fine,83)
 b.cut(1,-.9,2.5,3.45)
 for(const u of [-.98,2.58])b.rect(1,u,1.75,.22,3.5,-.3,.13,BEAM);b.rect(1,.8,3.56,4.1,.24,-.3,.15,BEAM)
 // The sliding door stands open beside the bay.
 b.rect(1,1.9,3.72,8.2,.05,.2,.25,IRON);{const u0=2.75,u1=5.95,n=fine?11:1;b.holes.push([1,u0,u1,.0,3.6]);for(let i=0;i<n;i++){const w=(u1-u0)/n;b.rect(1,u0+w*(i+.5),1.85,w-.012,3.4,.17,.215,PINE,.08)}for(const y of [.35,1.85,3.35])b.rect(1,(u0+u1)/2,y,u1-u0,.16,.215,.25,PINE,.06);for(const s of [0])b.bar(b.at(1,s?u1-.1:u0+.1,.42+s*1.5,.23),b.at(1,s?u0+.1:u1-.1,1.78+s*1.5,.23),b.at(1,0,0,1).map((v,i)=>v-b.at(1,0,0,0)[i]) as P,.03,.13,PINE);b.glass(()=>{for(const s of [-1,1])b.flat(1,(u0+u1)/2+s*.75,2.72,1.05,.5,.222,0x323c46,.06)});for(const u of [u0+.35,u1-.35])b.rect(1,u,3.66,.08,.3,.21,.27,IRON)}
 b.look(1,-3.15,2.1,2.5,1.45,{frame:PINE,panes:[5,3],trim:LARCH});b.gate(1,-5.7,.2,1.1,2.25,{hex:PINE,glass:[.62,.8],wood:LARCH})
 for(const u of [-3.1,-.1,2.9])b.look(0,u,2.2,1.15,1.15,{frame:PINE,panes:[3,3],trim:LARCH});for(const u of [-2.8,.2,3.1])b.look(2,u,2.2,1.15,1.15,{frame:PINE,panes:[3,3],trim:LARCH})
 for(const u of [-5.6,-2.8,2.8,5.6])b.look(3,u,2.75,1.7,.85,{frame:PINE,panes:[4,2],trim:LARCH});for(const t of [0,2])b.look(t,0,5.3,1.2,.8,{frame:PINE,panes:[3,2],trim:LARCH})
 b.shell();b.hat();b.lining(.28,0x9a7450)
 for(let t=0;t<4;t++){b.rect(t,0,3.75,2*b.half(t)+.16,.0,0,.12,BEAM);for(const [l,r] of b.spans(t,3.6))b.rect(t,(l+r)/2,3.68,r-l+.16,.18,0,.11,BEAM)}
 b.lamp(1,-1.75,2.95);b.lamp(1,-6.75,2.6)
 // Within. x' is the front wall's u, z' = local x.
 const at=(x:number,y:number,z:number):P=>[z,y,-x],box=(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,hex:number,v=.05)=>b.box(z0,z1,y0,y1,-x1,-x0,hex,v),bar=(a:P,c:P,s:P,w:number,h:number,hex:number)=>b.bar(at(...a),at(...c),at(...s),w,h,hex)
 {const n=fine?7:2,k=fine?5:2;for(let i=0;i<n;i++)for(let j=0;j<k;j++)box(-7.2+14.4*i/n+.012,-7.2+14.4*(i+1)/n-.012,.0,.05,-4.35+8.7*j/k+.012,-4.35+8.7*(j+1)/k-.012,0x8b867c,.05)}
 // The pit with its boards, the frame of the hoist over it.
 for(let i=0;i<(fine?12:3);i++){const w=3.6/(fine?12:3);box(.35,1.25,.045,.08,-2.4+w*i+.01,-2.4+w*(i+1)-.01,WOOD[3],.1)}
 for(const x of [-3.9,-.9,2.5,5.2])bar([x,4.1,-4.4],[x,4.1,4.4],[1,0,0],.16,.22,LARCH);bar([-3.9,4.32,0],[5.2,4.32,0],[0,0,1],.14,.2,BEAM)
 if(fine){b.tube([at(.8,4.2,-.6),at(.8,2.9,-.6)],.018,STEEL,5);box(.68,.92,3.75,4.0,-.72,-.48,OXIDE);box(.75,.85,2.75,2.95,-.65,-.55,IRON)}
 // Bench along the back wall: vice, drawers, tools on their board, tins on the shelf.
 box(-6.4,-1.4,.86,.94,-4.3,-3.62,WOOD[1],.07);for(const x of [-6.3,-4.7,-3.1,-1.5])box(x-.05,x+.05,.05,.86,-4.25,-3.7,LARCH);box(-6.2,-5.3,.3,.84,-4.25,-3.68,PINE);box(-6.3,-1.5,1.3,2.3,-4.3,-4.24,0x7d5a3a)
 if(fine){for(let i=0;i<15;i++){const x=-6.1+i*.31,h=.24+b.rng()*.4;box(x-.02,x+.02,2.1-h,2.1,-4.24,-4.2,i%3?STEEL:IRON,.08);box(x-.045,x+.045,2.06,2.14,-4.24,-4.19,TOOLS[i%3],.08)}
  for(let i=0;i<11;i++){const x=2.9+i*.3;box(x-.09,x+.09,1.82,2.04+b.jog(.03),-4.28,-4.06,[0xb0862f,OXIDE,PINE,0x55606a][i%4])}box(-2.6,-2.35,.94,1.16,-3.85,-3.6,0x4a6170);box(-2.62,-2.33,1.1,1.16,-3.72,-3.45,STEEL);for(const x of [-4.2,-3.7])box(x-.15,x+.15,.94,1.1,-4.1,-3.8,OXIDE)}
 box(2.7,6.6,1.76,1.82,-4.3,-3.98,LARCH);box(2.7,6.6,.05,.95,-4.3,-3.75,PINE,.05);box(2.65,6.65,.95,1.0,-4.32,-3.7,WOOD[2],.06)
 // Worn tyres on their rack at the right wall.
 const g:G[]=[b.m.done()];if(fine)for(let i=0;i<6;i++)g.push(turned([[.2,-.11],[.34,-.12],[.39,-.05],[.39,.05],[.34,.12],[.2,.11],[.2,-.11]],14,RUBBER).rotateX(Math.PI/2).translate(...at(6.75,0,0)).translate(-1.6+i*.29+0,.44+(i%2)*.0,0));else{b.box(-1.7,.1,.05,.85,-7.0,-6.4,RUBBER)}
 // The sign on its iron, square to the road: a spanner.
 const s=new Hall({w:1,d:1,foot:0,eave:9,trim:LARCH,bands:[],roof:{rise:0,eave:0,gable:0,...FLAT}},fine,84)
 s.bar([-1.85,3.72,4.4],[-1.85,3.72,5.02],[1,0,0],.06,.08,IRON);s.roundel([-1.85,3.18,4.86],[1,0,0],.42,OXIDE,CREAM,(q,O)=>{const f=(l:[number,number][])=>s.m.face(l.map(([a,c])=>q((a-c)*.7071,(a+c)*.7071,.045)),O,CREAM,.02);f([[-.17,-.045],[.17,-.045],[.17,.045],[-.17,.045]]);for(const e of [-1,1]){f([[e*.15,-.1],[e*.24,-.1],[e*.24,.1],[e*.15,.1]]);f([[e*.23,.035],[e*.32,.035],[e*.32,.1],[e*.23,.1]]);f([[e*.23,-.1],[e*.32,-.1],[e*.32,-.035],[e*.23,-.035]])}})
 const o=g.map(q=>across(q).translate(0,0,-.25));o.push(s.m.done());return o
})

/** 12.7 x 6.2 x 8.3. A joiner's shop: field stone, honey boards, one long window for the light. */
export const workshop=both(fine=>{
 const b=new Hall({w:6.7,d:11.7,foot:.55,eave:3.35,trim:LARCH,bands:[{to:1.35,skin:'rubble',hex:0},{to:99,skin:'board',hex:0x8e6641}],roof:{rise:2.45,eave:.6,gable:.42,...FLAT}},fine,85)
 b.gate(1,-3.7,.08,2.7,2.7,{hex:PINE,wood:BEAM,glass:[1.7,.4]});for(const u of [-.55,1.35,3.25])b.look(1,u,2.12,1.55,1.1,{frame:CREAM,panes:[4,3],trim:BEAM});b.gate(1,4.95,.15,.95,2.1,{hex:PINE,wood:BEAM})
 for(const t of [0,2]){b.look(t,-1.5,2.15,1.1,1.0,{frame:CREAM,panes:[3,3],trim:BEAM});b.look(t,1.5,2.15,1.1,1.0,{frame:CREAM,panes:[3,3],trim:BEAM});b.gate(t,0,3.75,1.1,1.15,{hex:PINE,wood:BEAM})}
 for(const u of [-3.8,0,3.8])b.look(3,u,2.2,1.4,.85,{frame:CREAM,panes:[4,2],trim:BEAM})
 b.shell();b.edges(BEAM,1.35,.2);b.hat();b.lamp(1,-2.05,2.55);b.lamp(1,4.2,2.5)
 for(let t=0;t<4;t++)b.rect(t,0,1.42,2*b.half(t)+.2,.14,0,.13,BEAM)
 const g:G[]=[across(b.m.done())]
 // In front: planks airing on bearers, two trestles with a beam half squared, a grindstone.
 const s=new Hall({w:6.7,d:11.7,foot:0,eave:3.35,trim:LARCH,bands:[],roof:{rise:2.45,eave:.6,gable:.42,...FLAT}},fine,86)
 s.stack(-.9,-3.4,4.4,6.5,.66,GREY,'iron',SHINGLE);const st=across(s.m.done());const o=new Hall({w:1,d:1,foot:0,eave:9,trim:LARCH,bands:[],roof:{rise:0,eave:0,gable:0,...FLAT}},fine,87)
 for(const x of [-.6,1.4])o.box(x-.06,x+.06,0,.12,3.42,3.98,BEAM);o.boards(-1.05,2.0,.12,3.45,3.95,5)
 for(const x of [2.75,4.2]){o.bar([x-.32,.62,3.72],[x+.32,.62,3.72],[0,0,1],.1,.1,LARCH);for(const e of [-1,1])for(const f of [-1,1])o.bar([x+e*.24,.6,3.72],[x+e*.3,.01,3.72+f*.22],[0,0,1],.055,.055,LARCH)}
 o.box(2.45,4.55,.67,.83,3.63,3.81,WOOD[1],.06);if(fine)for(let i=0;i<26;i++){const x=2.5+o.rng()*2,z=3.4+o.rng()*.65;o.tuft(x,.015,z,.05,o.any(WOOD))}
 o.roundel([-1.75,2.62,3.95],[1,0,0],.36,PINE,CREAM,(q,O)=>{o.m.face([q(-.2,.06,.045),q(.12,.06,.045),q(.12,.17,.045),q(-.2,.17,.045)],O,CREAM,.02);o.m.face([q(-.035,-.24,.045),q(.035,-.24,.045),q(.035,.07,.045),q(-.035,.07,.045)],O,CREAM,.02)});o.bar([-1.75,3.06,3.35],[-1.75,3.06,4.05],[1,0,0],.05,.07,IRON)
 return [...g,st,o.m.done()]
})

/** 20.3 x 10 x 12.5. Sawmill: an open hall on posts, the frame saw and its carriage at the back, a closed tool room at the right end. */
export const lumber_mill=both(fine=>{
 const GREYED=0x8c7a63,b=new Hall({w:10.5,d:18.9,foot:.5,eave:5.45,trim:LARCH,bands:[{to:99,skin:'board',hex:GREYED}],roof:{rise:3.85,eave:.62,gable:.6,...FLAT}},fine,88)
 b.cut(1,-9.45,7.25,5.0);b.cut(0,1.55,5.25,4.6)
 for(const u of [-6.6,-3.4,-.2,3,6.2])b.look(3,u,3.0,1.9,.9,{frame:LARCH,panes:[5,2],trim:BEAM});for(const t of [0,2])b.look(t,0,6.6,1.3,1.0,{frame:LARCH,panes:[3,2],trim:BEAM});b.look(0,-1.8,2.6,1.2,1.1,{frame:LARCH,panes:[3,3],trim:BEAM})
 b.gate(1,8.35,.2,1.1,2.2,{hex:PINE,wood:BEAM});b.gate(2,1.2,.2,1.1,2.2,{hex:PINE,wood:BEAM});b.look(2,-2.2,2.4,1.2,1.1,{frame:LARCH,panes:[3,3],trim:BEAM})
 b.shell();b.hat();b.lining(.24,0x9c7b57,0,[0,2,3])
 for(const s of [-1,1])b.rect(1,s*9.35,2.7,.24,5.4,-.1,.08,BEAM)
 const o=new Hall({w:1,d:1,foot:0,eave:9,trim:LARCH,bands:[],roof:{rise:0,eave:0,gable:0,...FLAT}},fine,89),Z=-.4,F=4.62
 // Partition of the tool room, from the floor to the plate.
 {const n=fine?32:5;for(let i=0;i<n;i++){const a=-5.3+10.1*i/n,c=-5.3+10.1*(i+1)/n;for(const e of [0,1])o.m.face([[7.3-e*.0,0,a+.006],[7.3,0,c-.006],[7.3,5.4,c-.006],[7.3,5.4,a+.006]],[7.3+(e?-1:1),2,(a+c)/2],0x9c7b57,.1)}}
 // Posts on stones, the long plate, knees; tie beams across.
 for(const x of [-9.35,-1.55,7.3]){const z=x===-9.35?4.5:x===7.3?4.6:4.9;o.box(x-.3,x+.3,0,.45,z-.3,z+.3,GREY[2],.07);o.box(x-.17,x+.17,.45,5.1,z-.17,z+.17,LARCH,.06);for(const s of [-1,1])if(x+s*1.4>-9.5&&x+s*1.4<7.5)o.bar([x+s*.1,3.75,z],[x+s*1.45,5.0,z],[0,0,1],.17,.2,LARCH);o.bar([x,3.9,z-.1],[x,5.05,z-1.25],[1,0,0],.16,.18,LARCH)}
 o.bar([-9.6,5.2,F],[9.2,5.2,F],[0,0,1],.3,.36,BEAM)
 for(const x of [-9.0,-5.3,-1.55,2.9,7.1]){o.bar([x,5.45,-5.4],[x,5.45,4.7],[1,0,0],.2,.26,LARCH);if(fine){o.bar([x,5.55,Z],[x,9.0,Z],[1,0,0],.17,.17,LARCH);for(const s of [-1,1])o.bar([x,5.7,Z+s*.1],[x,7.3,Z+s*2.6],[1,0,0],.13,.15,LARCH)}}
 // The frame saw, its rails and the log on the carriage.
 for(const z of [-3.0,-1.7])o.box(-7.6,5.6,.12,.2,z-.04,z+.04,IRON);for(let i=0;i<(fine?16:5);i++){const x=-7.4+12.8*i/(fine?15:4);o.box(x-.1,x+.1,0,.13,-3.4,-1.3,BEAM,.08)}
 for(const s of [-1,1]){o.box(-1.0,-.66,0,3.3,-2.35+s*1.05-.15,-2.35+s*1.05+.15,PINE,.05)}o.box(-1.05,-.61,3.3,3.62,-3.6,-1.1,PINE);o.box(-1.0,-.66,.2,.42,-3.4,-1.3,PINE);for(let i=0;i<(fine?5:2);i++){const z=-2.75+.2*i;o.box(-.87,-.79,.45,3.3,z-.008,z+.008,STEEL)}
 o.log(-6.4,1.2,1.02,-2.35,.36);for(const x of [-6,-3.8,.6]){o.box(x-.12,x+.12,.32,.62,-3.0,-1.7,LARCH);for(const z of [-3.0,-1.7])o.box(x-.2,x+.2,.18,.36,z-.06,z+.06,IRON)}
 o.box(-.95,-.7,3.62,3.9,-2.6,-2.1,IRON)
 // Sawn stacks along the left end, sawdust under the frame, tools.
 o.boards(-8.4,-5.2,.12,-5.2,-4.0,13);for(const x of [-8,-6.8,-5.6])o.box(x-.06,x+.06,0,.12,-5.25,-3.95,BEAM);o.boards(2.4,6.4,.12,-5.2,-4.1,8);for(const x of [2.8,4.4,6])o.box(x-.06,x+.06,0,.12,-5.25,-4.05,BEAM)
 for(let i=0;i<(fine?70:14);i++){const a=o.rng()*6.28,r=1.1*Math.sqrt(o.rng());o.tuft(-.2+Math.cos(a)*r*1.3,.02+.24*(1-r/1.1),-2.35+Math.sin(a)*r,(fine?.13:.28),o.any([0xc9a56e,0xb8945f,0xd2b27e]))}
 if(fine)for(const [z,h] of [[-1.0,1.5],[-.6,1.7],[-.2,1.45]] as const){o.tube([[7.22,.05,z],[7.24,h,z]],.02,WOOD[1],5);o.box(7.16,7.24,h-.02,h+.14,z-.12,z+.06,IRON)}
 // Lamps under the plate, the depot's board on the eaves.
 for(const x of [-5.4,2.8]){o.tube([[x,5.05,F],[x,4.55,F]],.015,IRON,4)}
 const g:G[]=[across(b.m.done()).translate(-.15,0,Z),o.m.done()]
 for(const x of [-5.4,2.8]){g.push(turned([[.05,.2],[.3,0],[.29,-.02],[.05,.12]],fine?12:7,PINE).translate(x,4.4,F));const q=turned([[0,-.1],[.09,-.07],[.11,.02],[.05,.1]],fine?8:5,GLOW,{vary:.02}).translate(x,4.42,F),uv=q.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,2.05);g.push(q)}
 o.m.pos.length;return g
})
/** What stands in the open halls, solid: [x0, x1, z0, z1, height] in metres from the middle of the lot. */
export const SOLIDS:Record<string,[number,number,number,number,number][]>={
 repair_shop:[[-6.4,-1.4,-4.6,-3.85,1],[2.65,6.65,-4.6,-3.9,1],[6.35,7.15,-1.9,.35,.9]],
 lumber_mill:[[-7.4,2.2,-3.3,-1.4,1.4],[-1.1,-.5,-3.6,-1.0,3.9],[-8.4,-5.2,-5.2,-4,1.2],[2.4,6.4,-5.2,-4.1,.8]]
}
void block;void pipe;void DARK;void BRASS;void HAY
