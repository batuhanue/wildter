import {BEAM,both,CREAM,GREY,IRON,LARCH,OXIDE,SAND,STEEL,TEAL,WOOD} from './hall.ts'
import {tool} from './nature.ts'
import {turned,type G,type P} from '../../../src/client/craft.ts'

// The small things that stand about a village say what it lives by. All of them fit where a crate or a drum stood.
const STRAW=[0xc2a45c,0xb39450,0xceb16a,0xa88a49]
/** 1.15 x .66 x .8: milk churns, one lying to dry. */
export const churns=both(fine=>{
 const n=fine?12:6,one=(hex:number)=>turned([[0,0],[.155,0],[.165,.04],[.165,.4],[.1,.5],[.1,.55],[.125,.57],[.125,.62],[0,.63]],n,hex,{vary:.05}),g:G[]=[]
 g.push(one(0x9aa0a0).translate(-.36,0,-.12),one(0x8f9596).translate(.0,0,-.2),one(0xa3a8a6).translate(-.16,0,.2),one(0x969c9b).rotateZ(-Math.PI/2).rotateY(.5).translate(.14,.165,.16));return g
})
/** 1.3 x .95 x .62: straw skeps on a plank bench. */
export const skeps=both(fine=>{
 const o=tool(fine,501);o.box(-.64,.64,.34,.4,-.26,.26,WOOD[1],.05);for(const x of [-.5,.5])for(const z of [-.19,.19])o.box(x-.04,x+.04,0,.34,z-.04,z+.04,LARCH);const g:G[]=[]
 const rows=fine?6:3;for(const x of [-.33,.31]){const p:[number,number][]=[[0,0]];for(let i=0;i<rows;i++){const a=i/rows,b=(i+1)/rows,r=(t:number)=>.245*Math.sqrt(1-t*t*.96);p.push([r(a)+(fine?.012:0),.5*(a+.02)]);if(fine)p.push([r(b)+.012,.5*(b-.03)])}p.push([0,.52]);g.push(turned(p,fine?12:7,STRAW[x>0?2:0],{vary:.09}).translate(x,.4,0));o.box(x-.05,x+.05,.41,.47,.225,.265,0x2b241c)}
 return [o.m.done(),...g]
})
/** 1.2 x .8 x .85: sacks of meal. */
export const sacks=both(fine=>{
 const o=tool(fine,505),n=fine?8:5,C=[0xb7a37c,0xa89570,0xc4b189,0x9f8d69]
 const sack=(x:number,y:number,z:number,yaw:number,hex:number,k=1)=>{const R=[[0,.17],[.06,.225],[.3,.235],[.44,.17],[.5,.065],[.57,.11]].map(([h,r])=>[h*k,r*k]),q=(i:number,j:number):P=>{const a=i/n*6.2832+j*.12,b=R[j][1]*(1+.08*Math.sin(i*2.3+j)),u=Math.cos(a)*b*1.18,v=Math.sin(a)*b*.86;return [x+u*Math.cos(yaw)+v*Math.sin(yaw),y+R[j][0],z-u*Math.sin(yaw)+v*Math.cos(yaw)]}
  for(let j=0;j<5;j++)for(let i=0;i<n;i++)o.m.face([q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)],[x,y+.22*k,z],hex,.05);for(let i=0;i<n;i++)o.m.face([q(i,5),q(i+1,5),[x,y+R[5][0]-.03,z]],[x,y,z],hex,.05)
  if(fine)for(let i=0;i<n;i++){const a=q(i,4),b=q(i+1,4);o.m.face([[a[0],a[1]-.012,a[2]],[b[0],b[1]-.012,b[2]],[b[0],b[1]+.02,b[2]],[a[0],a[1]+.02,a[2]]],[x,y+.3,z],0x6a5236,.03)}}
 sack(-.32,.05,-.12,.2,C[0]);sack(.16,.05,-.16,-.3,C[1],1.06);sack(-.05,.05,.2,1.2,C[2],.94);sack(.42,.02,.14,.8,C[3],.9);for(const z of [-.3,0,.28])o.box(-.6,.6,0,.05,z-.06,z+.06,WOOD[2],.05);return [o.m.done()]
})
/** 1.5 x 1.5 x .7: a net hung up to dry, with its floats, and a basket. */
export const net_rack=both(fine=>{
 const o=tool(fine,510);for(const x of [-.68,.68]){o.bar([x,0,.28],[x,1.48,-.02],[1,0,0],.05,.05,LARCH);o.bar([x,0,-.28],[x,1.48,.02],[1,0,0],.05,.05,LARCH)}o.tube([[-.75,1.42,0],[.75,1.42,0]],.026,WOOD[3],5)
 const n=fine?9:4,Y=(u:number)=>.42+.24*Math.abs(Math.sin(u*5.2+.6)),C=0x5f7a78
 for(const s of [-1,1]){const p=(i:number,k:number):P=>{const u=-.6+1.2*i/n;return [u,1.42-(1.42-Y(u))*k,s*(.03+.13*k+.03*Math.sin(i*1.9))]};const m=fine?5:1,w=fine?.012:.05
  for(let i=0;i<=n;i++)for(let j=0;j<m;j++)for(const d of fine?[1,-1]:[0]){if(i+d<0||i+d>n)continue;const a=p(i,j/m),b=p(i+d,(j+1)/m);for(const f of [1,-1])o.m.face([[a[0]-w,a[1],a[2]],[a[0]+w,a[1],a[2]],[b[0]+w,b[1],b[2]],[b[0]-w,b[1],b[2]]],[a[0],a[1],a[2]-f],C,.06)}
  if(fine)for(let i=0;i<=n;i+=2){const b=p(i,1);o.box(b[0]-.035,b[0]+.035,b[1]-.04,b[1]+.03,b[2]-.035,b[2]+.035,i%4?OXIDE:0xd8c9a4,.04)}}
 return [o.m.done(),turned([[0,0],[.17,0],[.21,.24],[.19,.25],[.16,.06],[0,.06]],fine?10:6,0xa27c4c,{vary:.09}).translate(.2,0,.02)]
})
/** 1.4 x .7 x 1.1: a heap of split stone. */
export const rubble=both(fine=>{
 const o=tool(fine,515),R=o.rng;const lump=(x:number,y:number,z:number,s:number)=>{const n=fine?6:4,a0=R()*6,H=GREY[Math.floor(R()*6)],q=(i:number,r:number,h:number):P=>[x+Math.cos(a0+i/n*6.2832)*r*(1+.18*Math.sin(i*2.6+a0)),y+h,z+Math.sin(a0+i/n*6.2832)*r*(1+.18*Math.cos(i*3.1+a0))],O:P=[x,y+s*.35,z]
  for(let i=0;i<n;i++)o.m.face([q(i,s,-.03),q(i+1,s,-.03),q(i+1,s*.74,s*.72),q(i,s*.74,s*.72)],O,H,.09);o.m.face(Array.from({length:n},(_,i)=>q(i,s*.74,s*.72)),O,H,.05)}
 for(const [x,y,z,s] of [[-.42,0,-.12,.25],[-.02,0,-.24,.28],[.38,0,-.1,.25],[-.2,0,.24,.24],[.22,0,.26,.23],[-.2,.17,-.02,.22],[.16,.18,.0,.23],[-.02,.32,-.04,.19],[.6,0,.2,.12],[-.62,0,.2,.11]] as const)lump(x,y,z,s);return [o.m.done()]
})
/** 1.3 x 1.0 x .8: worn millstones, one flat and one leaning on it. */
export const millstone=both(fine=>{
 const n=fine?16:9,ring=(hex:number)=>turned([[.09,0],[.44,0],[.47,.03],[.47,.15],[.44,.18],[.09,.18],[.09,0]],n,hex,{vary:.05}),o=tool(fine,520)
 if(fine)for(let i=0;i<8;i++){const a=i/8*6.2832,c=Math.cos(a),s=Math.sin(a);o.m.face([[-.16+c*.12-s*.012,.372,s*.12+c*.012],[-.16+c*.42-s*.02,.372,s*.42+c*.02],[-.16+c*.42+s*.02,.372,s*.42-c*.02],[-.16+c*.12+s*.012,.372,s*.12-c*.012]],[0,0,0],0x6f6a5f,.03)}
 for(const z of [-.28,.28])o.box(-.6,.35,-.02,.06,z-.05,z+.05,BEAM)
 return [o.m.done(),ring(SAND[1]).translate(-.16,.06,0),ring(SAND[3]).translate(-.16,.19,0).rotateY(.0),ring(GREY[3]).translate(0,-.09,0).rotateZ(-1.25).translate(.47,.46,.04)]
})
/** 1.5 x .75 x .85: sawn boards, stacked with laths between so that the wind dries them. */
export const planks=both(fine=>{
 const o=tool(fine,525),H=[0xc49a63,0xb98d58,0xcfa86f,0xad8450];for(let k=0;k<5;k++){const y=.08+k*.128;for(const x of [-.55,.55])o.box(x-.03,x+.03,y-.035,y,-.4,.4,WOOD[2],.04);const n=fine?4:1;for(let i=0;i<n;i++){const w=.78/n,z=-.39+i*w,e=fine?o.rng()*.07:0;o.box(-.74+e,.7+e,y,y+.09,z+.01,z+w-.012,o.any(H),.07)}}o.box(-.6,-.5,0,.05,-.4,.4,BEAM);o.box(.5,.6,0,.05,-.4,.4,BEAM);return [o.m.done()]
})
/** 1.3 x .68 x .8: apples of the orchard in open crates. */
export const fruit_crates=both(fine=>{
 const o=tool(fine,530),crate=(x:number,y:number,z:number,a:number,c:number[])=>{const C=Math.cos(a),D=Math.sin(a),T=(u:number,h:number,v:number):P=>[x+u*C+v*D,y+h,z-u*D+v*C],slab=(u0:number,u1:number,h0:number,h1:number,v0:number,v1:number,hex:number)=>{const O=T((u0+u1)/2,(h0+h1)/2,(v0+v1)/2);for(const q of [[[u0,h0,v1],[u1,h0,v1],[u1,h1,v1],[u0,h1,v1]],[[u0,h0,v0],[u1,h0,v0],[u1,h1,v0],[u0,h1,v0]],[[u0,h0,v0],[u0,h0,v1],[u0,h1,v1],[u0,h1,v0]],[[u1,h0,v0],[u1,h0,v1],[u1,h1,v1],[u1,h1,v0]],[[u0,h1,v0],[u1,h1,v0],[u1,h1,v1],[u0,h1,v1]]])o.m.face(q.map(p=>T(p[0],p[1],p[2])),O,hex,.05)}
  for(const s of [-1,1]){if(fine)for(const h of [.02,.13,.24]){slab(-.28,.28,h,h+.085,s*.2-.01,s*.2+.01,o.any(WOOD));slab(s*.28-.01,s*.28+.01,h,h+.085,-.2,.2,o.any(WOOD))}else{slab(-.28,.28,.02,.32,s*.2-.01,s*.2+.01,WOOD[1]);slab(s*.28-.01,s*.28+.01,.02,.32,-.2,.2,WOOD[2])}}slab(-.27,.27,.0,.2,-.19,.19,0x5a4632)
  const n=fine?[5,4]:[3,2];for(let i=0;i<n[0];i++)for(let j=0;j<n[1];j++){const u=-.27+.54*(i+.5)/n[0],v=-.19+.38*(j+.5)/n[1],r=.27/n[0]*1.05,h=.24+.05*o.rng(),p=T(u,h,v),K=c[Math.floor(o.rng()*c.length)],e:P[]=[0,1,2,3].map(k=>{const t=k*1.5708+i;return [p[0]+Math.cos(t)*r,p[1],p[2]+Math.sin(t)*r]}),top:P=[p[0],p[1]+r*.95,p[2]];for(let k=0;k<4;k++)o.m.face([e[k],e[(k+1)%4],top],[p[0],p[1]-.1,p[2]],K,.08)}}
 crate(-.33,0,-.06,.06,[0xa93a2c,0xb84a30,0x9a2f28]);crate(.33,0,.02,-.14,[0x9aa03c,0xb0ad48,0x87923a]);crate(-.02,.34,-.04,.2,[0xb84a30,0xc46a34,0xa93a2c]);return [o.m.done()]
})
/** 1.5 x .75 x .85: horn sledge that brings the hay down in winter. */
export const sledge=both(fine=>{
 const o=tool(fine,535);for(const s of [-1,1]){const z=s*.33;o.box(-.62,.5,.0,.06,z-.035,z+.035,LARCH,.05);const c:P[]=[[-.6,.03,z],[-.72,.16,z],[-.74,.42,z],[-.66,.72,z]];for(let i=0;i<3;i++)o.bar(c[i],c[i+1],[0,0,1],.05,.06,LARCH);for(const x of [-.4,.05,.42])o.box(x-.03,x+.03,.06,.3,z-.03,z+.03,BEAM)}
 for(const x of [-.4,.05,.42])o.box(x-.035,x+.035,.3,.35,-.4,.4,BEAM);for(let i=0;i<(fine?5:1);i++){const w=.72/(fine?5:1);o.box(-.5,.62,.35,.385,-.36+i*w+.012,-.36+(i+1)*w-.012,o.any(WOOD),.06)}o.tube([[-.66,.6,-.34],[-.66,.6,.34]],.022,LARCH,5)
 if(fine)for(let i=0;i<9;i++)o.tuft(-.35+o.rng()*.8,.39,-.25+o.rng()*.5,.12,o.any(STRAW));return [o.m.done()]
})
/** 1.3 x .85 x .8: the year's wool, pressed and corded. */
export const wool=both(fine=>{
 const o=tool(fine,540),W=[0xcfc5b0,0xc4b9a2,0xd8cfbd];const bale=(x:number,y:number,z:number,w:number,h:number,d:number,hex:number)=>{const b=.07,q=(u:number,v:number,k:number):P=>[x+u,y+v,z+k],O:P=[x,y+h/2,z],a=w/2,c=d/2,ring=(e:number,v:number)=>[[-a+b,-c+e],[a-b,-c+e],[a-e,-c+b],[a-e,c-b],[a-b,c-e],[-a+b,c-e],[-a+e,c-b],[-a+e,-c+b]].map(([u,k])=>q(u,v,k))
  const L=[ring(.04,0),ring(-.02,h*.3),ring(-.02,h*.7),ring(.06,h)];for(let j=0;j<3;j++)for(let i=0;i<8;i++)o.m.face([L[j][i],L[j][(i+1)%8],L[j+1][(i+1)%8],L[j+1][i]],O,hex,.045);o.m.face(L[3],O,hex,.03)
  if(fine)for(const u of [-w*.22,w*.22]){o.box(x+u-.012,x+u+.012,y+h-.005,y+h+.012,z-c+.02,z+c-.02,0x6a5236);for(const s of [-1,1])o.box(x+u-.012,x+u+.012,y+.02,y+h,z+s*(c+.022)-.008,z+s*(c+.022)+.008,0x6a5236)}}
 bale(-.3,.05,0,.6,.42,.66,W[0]);bale(.33,.05,.02,.58,.4,.62,W[1]);bale(.0,.47,-.02,.58,.36,.58,W[2]);for(const z of [-.24,.24])o.box(-.62,.64,0,.05,z-.05,z+.05,WOOD[2],.05);return [o.m.done()]
})
void STEEL;void TEAL;void IRON;void CREAM
