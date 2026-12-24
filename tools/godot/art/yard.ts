import {BEAM,BLOOM,both,CREAM,DARK,GREY,Hall,IRON,LARCH,LEAF,OXIDE,PINE,SAND,SHINGLE,STEEL,TEAL,WOOD} from './hall.ts'
import {tool} from './nature.ts'
import {turned,type G,type P} from '../../../src/client/craft.ts'

// What stands about the farms and squares of the valley, and what each settlement lives by: honey, hay, milk, stone.
const small=(w:number,d:number,foot:number,eave:number,rise:number,hex:number,fine:boolean,seed:number,o:Partial<ConstructorParameters<typeof Hall>[0]>={})=>new Hall({w,d,foot,eave,trim:LARCH,bands:[{to:99,skin:'board',hex}],roof:{rise,eave:.2,gable:.2,kind:'shingle',hex:SHINGLE},...o},fine,seed)

/** 3.8 x 2.9 x 3.05. Garden shed: boards on field stones, the tools outside the door. */
export const shed=both(fine=>{
 const b=small(2.6,3.35,.22,2.0,.72,0x8a6b4c,fine,401,{roof:{rise:.75,eave:.2,gable:.2,kind:'shingle',hex:SHINGLE}})
 b.gate(1,.62,.2,.88,1.62,{hex:PINE,wood:LARCH});b.look(1,-.75,1.3,.72,.62,{frame:CREAM,trim:LARCH,panes:[2,2],box:fine});b.look(0,0,1.35,.55,.55,{frame:CREAM,trim:LARCH,panes:[2,2]})
 b.shell();b.edges(BEAM,.22,.13,.06);b.hat(true)
 if(fine){for(const [u,l,h] of [[1.32,1.5,0],[1.48,1.35,1]] as const){b.tube([b.at(1,u,.05,.2),b.at(1,u-.03,l,.08)],.018,WOOD[1],5);const q=b.at(1,u-.03,l-.05,.09);h?b.box(q[0]-.01,q[0]+.01,q[1],q[1]+.05,q[2]-.17,q[2]+.17,IRON):b.box(q[0]-.01,q[0]+.01,q[1],q[1]+.25,q[2]-.09,q[2]+.09,STEEL)}b.rect(1,-1.32,.17,.34,.34,.08,.4,WOOD[2])}
 return [b.m.done().rotateY(-Math.PI/2)]
})
/** 3.6 x 8.8 x 3.7. Stave silo under a hat of shingles: larch, hooped with iron, on a ring of field stone. */
export const silo=both(fine=>{
 const o=tool(fine,410),n=fine?24:12,r=1.6,T=7.1,q=(i:number,R:number,y:number):P=>[Math.cos(i/n*6.2832)*R,y,Math.sin(i/n*6.2832)*R]
 const rows=fine?3:1;for(let k=0;k<rows;k++)for(let i=0;i<n;i++){const j=k%2*.5,y0=.9*k/rows,y1=.9*(k+1)/rows,R=1.74-.02*k+o.rng()*.03;o.m.face([q(i+j+.03,R,y0),q(i+j+.97,R,y0),q(i+j+.97,R-.02,y1-.015),q(i+j+.03,R-.02,y1-.015)],[0,y0,0],GREY[(i*5+k)%6],.07)};for(let i=0;i<n;i++){o.m.face([q(i,1.68,0),q(i+1,1.68,0),q(i+1,1.68,.9),q(i,1.68,.9)],[0,.4,0],0x6b6255,.03);o.m.face([q(i,1.7,.9),q(i+1,1.7,.9),q(i+1,r,.92),q(i,r,.92)],[0,0,0],GREY[2],.05)}
 for(let i=0;i<n;i++){const h=[0x8d6a48,0x82603f,0x96734f,0x7b5a3c][(i*7)%4];for(const [a,b] of fine?[[.9,3.6],[3.6,T]]:[[.9,T]])o.m.face([q(i,r,a),q(i+1,r,a),q(i+1,r,b),q(i,r,b)],[0,(a+b)/2,0],h,.04)
  for(const y of fine?[1.35,2.15,3.0,3.9,4.9,5.95,6.8]:[2,4.4,6.6]){o.m.face([q(i,r+.02,y-.03),q(i+1,r+.02,y-.03),q(i+1,r+.02,y+.03),q(i,r+.02,y+.03)],[0,y,0],IRON,.03)}}
 o.spire(0,0,T,r+.12,1.45,fine?12:8,'shingle',SHINGLE,.1);o.box(-.05,.05,8.4,8.78,-.05,.05,LARCH)
 // Ladder and the hatches it leads to, one above the other.
 const z=r+.02;for(const x of [-.2,.2])o.box(x-.03,x+.03,.6,T-.15,z+.12,z+.17,LARCH,.05);if(fine)for(let y=.8;y<T-.2;y+=.32)o.box(-.2,.2,y-.018,y+.018,z+.125,z+.165,WOOD[1],.06);for(const y of [2.6,5.4]){o.box(-.95,-.35,y-.4,y+.4,r*.86,r+.0,PINE,.05);if(fine)o.box(-1.0,-.3,y+.4,y+.47,r*.86,r+.05,LARCH)}
 return [o.m.done()]
})
/** .26 x 1.37 x .46: a letter box with a roof of its own. */
export const mailbox=both(fine=>{
 const o=tool(fine,415);o.box(-.04,.04,0,1.02,-.04,.04,LARCH);o.box(-.1,.1,.98,1.2,-.17,.17,PINE,.04)
 o.m.face([[-.1,1.2,.17],[.1,1.2,.17],[0,1.3,.17]],[0,1.2,0],PINE,.03);o.m.face([[-.1,1.2,-.17],[.1,1.2,-.17],[0,1.3,-.17]],[0,1.2,0],PINE,.03)
 for(const s of [-1,1])for(const e of [0,1]){const d=e*.018,l:P[]=[[0,1.355-d,.23],[0,1.355-d,-.23],[s*.13,1.21-d,-.23],[s*.13,1.21-d,.23]];o.m.face(l,[0,e?3:.8,0],e?BEAM:SHINGLE[2],.06)}
 if(fine){o.box(-.065,.065,1.13,1.15,.168,.176,DARK);o.box(-.05,.05,1.03,1.09,.168,.175,CREAM);o.bar([0,.75,.03],[0,.98,.13],[1,0,0],.04,.05,LARCH);o.box(-.055,.055,0,.1,-.055,.055,GREY[1])}
 return [o.m.done()]
})
/** 1.8 x 1.2 x 1.12: two lidded bins in a larch housing. */
export const dumpster=both(fine=>{
 const o=tool(fine,420);for(const s of [-1,0,1])for(const z of [-.48,.46])o.box(s*.84-.04,s*.84+.04,0,z<0?1.14:.94,z-.04,z+.04,BEAM)
 const n=fine?7:1;for(let i=0;i<n;i++){const y=.08+.84*i/n,h=.84/n-.012;for(const s of [-1,1])o.box(s*.84-.012,s*.84+.012,y,y+h,-.46,.44,o.any([LARCH,0x8f6a46,0x7b5838]),.06);o.box(-.84,.84,y,y+h,-.5,-.476,o.any([LARCH,0x8f6a46]),.06)}
 for(const s of [-1,1]){const x=s*.42;for(let i=0;i<(fine?4:1);i++){const w=.76/(fine?4:1);o.box(x-.38+i*w+.006,x-.38+(i+1)*w-.006,.08,.9,.455,.48,PINE,.07)}if(fine){for(const y of [.25,.72])o.box(x-.36,x+.36,y-.035,y+.035,.48,.495,0x35503f);o.box(x+.24,x+.3,.45,.58,.495,.52,IRON)}
  o.m.face([[x-.41,.955,.52],[x+.41,.955,.52],[x+.41,1.165,-.52],[x-.41,1.165,-.52]],[0,0,0],0x6f543c,.05);o.m.face([[x-.41,.92,.52],[x+.41,.92,.52],[x+.41,.955,.52],[x-.41,.955,.52]],[x,.9,0],LARCH);o.m.face([[x-.41,.92,.52],[x+.41,.92,.52],[x+.41,1.13,-.52],[x-.41,1.13,-.52]],[0,3,0],BEAM,.03);for(const e of [-1,1])o.m.face([[x+e*.41,.92,.52],[x+e*.41,.955,.52],[x+e*.41,1.165,-.52],[x+e*.41,1.13,-.52]],[x,1,0],LARCH)}
 return [o.m.done()]
})
/** 3.3 x .9 x .56. Dry stone wall: courses of split stone, a row of cope stones on edge. */
export const stone_wall=both(fine=>{
 const o=tool(fine,425),L=1.65,W=(y:number)=>.25-.05*y/.75
 for(const s of [-1,1]){const rows=fine?4:2;let y=0;for(let k=0;k<rows;k++){const h=.74/rows*(fine?[1.2,1.05,.95,.8][k]:1);let x=-L;while(x<L-.01){let l=(fine?.26:.55)*(.7+.75*o.rng());if(x+l>L-.12)l=L-x;const a=W(y)+(o.rng()-.3)*.03,b=W(y+h)+(o.rng()-.3)*.03,g=.008;o.m.face([[x+g,y+g*.5,s*a],[x+l-g,y+g*.5,s*a],[x+l-g,y+h-g*.5,s*b],[x+g,y+h-g*.5,s*b]],[x+l/2,y+h/2,0],GREY[Math.floor(o.rng()*6)],.07);x+=l}y+=h}
  o.m.face([[-L,0,s*.19],[L,0,s*.19],[L,.74,s*.17],[-L,.74,s*.17]],[0,.4,0],0x55503f,.02)}
 for(const e of [-1,1])o.m.face([[e*L,0,-.25],[e*L,0,.25],[e*L,.74,.2],[e*L,.74,-.2]],[0,.4,0],GREY[1],.06)
 let x=-L;while(x<L-.02){let l=(fine?.17:.5)*(.75+.5*o.rng());if(x+l>L-.08)l=L-x;const h=.86+.05*o.rng(),w=.2+.03*o.rng(),hex=GREY[Math.floor(o.rng()*6)],t=.02,a:P[]=[[x,.73,w],[x+l,.73,w],[x+l,.73,-w],[x,.73,-w]],b:P[]=[[x+t,h,w*.6],[x+l-t,h,w*.6],[x+l-t,h,-w*.6],[x+t,h,-w*.6]],O:P=[x+l/2,.75,0];for(let i=0;i<4;i++)o.m.face([a[i],a[(i+1)%4],b[(i+1)%4],b[i]],O,hex,.06);o.m.face(b,O,hex,.05);if(fine&&o.rng()<.22)o.tuft(x+l/2,h-.01,0,.07,[0x4f5c2c,0x596531][Math.floor(o.rng()*2)]);x+=l}
 return [o.m.done()]
})

// ---- What a settlement lives by ----
/** 2.6 x 1.5 x 1.3. The fountain of the village: a hollowed trunk, a carved post, water that never stops. */
export const trough=both(fine=>{
 const o=tool(fine,430);for(const x of [-.8,.8]){o.box(x-.16,x+.16,-.45,.22,-.36,.36,GREY[2],.07)}
 const n=fine?7:4,r=.4,q=(i:number,x:number,k=1):P=>[x,.56-Math.sin(i/n*Math.PI)*r*k*.92,Math.cos(i/n*Math.PI)*r*k]
 for(let i=0;i<n;i++){o.m.face([q(i,-1.25),q(i+1,-1.25),q(i+1,1.25),q(i,1.25)],[0,.62,0],[0x7d5b3d,0x6f5036,0x8a6543][i%3],.06);o.m.face([q(i,-1.15,.8),q(i+1,-1.15,.8),q(i+1,1.15,.8),q(i,1.15,.8)],[0,-2,0],0x5a4632,.05);for(const s of [-1,1])o.m.face([q(i,s*1.25),q(i+1,s*1.25),[s*1.25,.56,0]],[0,.5,0],WOOD[1],.06)}
 for(const s of [-1,1]){o.m.face([[-1.25,.565,s*.4],[1.25,.565,s*.4],[1.25,.565,s*.31],[-1.25,.565,s*.31]],[0,0,0],0x94704a,.05);o.m.face([[s*1.25,.565,-.4],[s*1.25,.565,.4],[s*1.13,.565,.4],[s*1.13,.565,-.4]],[0,0,0],0x94704a,.05)}
 o.m.face([[-1.14,.5,-.33],[1.14,.5,-.33],[1.14,.5,.33],[-1.14,.5,.33]],[0,0,0],0x5b9299,.02)
 o.box(-.11,.11,-.45,1.32,-.62,-.4,LARCH,.05);o.box(-.15,.15,1.32,1.38,-.66,-.36,BEAM);{const c:P[]=[[-.13,1.38,-.64],[.13,1.38,-.64],[.13,1.38,-.38],[-.13,1.38,-.38]];for(let i=0;i<4;i++)o.m.face([c[i],c[(i+1)%4],[0,1.5,-.51]],[0,1.38,-.51],LARCH)}
 o.tube([[0,.95,-.42],[0,.97,-.12],[0,.93,-.08]],.032,IRON,6);{const f=(k:number):P=>[0,.92-.42*k*k,-.08+.1*k];for(let i=0;i<3;i++)for(const s of [1,-1]){const a=f(i/3),b=f((i+1)/3);o.m.face([[-.022,a[1],a[2]],[.022,a[1],a[2]],[.026,b[1],b[2]],[-.026,b[1],b[2]]],[0,a[1],a[2]-s],0xb9d6d6,.03)}}
 for(const s of [-1,1]){const x=s*.62;o.box(x-.42,x+.42,.6,.76,-.66,-.44,LARCH,.05);if(fine)for(let i=0;i<7;i++){const u=x-.36+i*.12;o.tuft(u,.8,-.55,.1,o.any(LEAF));o.tuft(u+o.jog(.05),.88,-.5+o.jog(.05),.07,o.any(BLOOM))}else o.tuft(x,.8,-.55,.3,BLOOM[0])}
 return [o.m.done()]
})
/** 3.6 x 1.65 x 1.0. Bee house: a shingled shelf, hives painted so that each swarm finds its own. */
export const bee_house=both(fine=>{
 const o=tool(fine,435),C=[TEAL,0xd2a94c,OXIDE,CREAM,PINE,0xb9764a]
 for(const x of [-1.68,0,1.68])for(const z of [-.36,.36])o.box(x-.045,x+.045,0,z<0?1.5:1.28,z-.045,z+.045,LARCH);for(const y of [.32,.88])o.box(-1.72,1.72,y,y+.045,-.36,.34,WOOD[1],.05);o.box(-1.7,1.7,.32,1.45,-.4,-.37,0x7a5a3e,.05)
 for(let j=0;j<2;j++)for(let i=0;i<6;i++){const x=-1.4+i*.56,y=j?.925:.365,h=C[(i*2+j*3+(j?1:0))%6];o.box(x-.22,x+.22,y,y+.33,-.3,.26,h,.03);o.box(x-.24,x+.24,y+.33,y+.365,-.32,.29,0x6f543c);if(fine){o.box(x-.13,x+.13,y+.03,y+.055,.255,.275,DARK);o.box(x-.16,x+.16,y+.005,y+.02,.25,.34,WOOD[2]);o.box(x-.05,x+.05,y+.17,y+.25,.258,.27,CREAM)}}
 o.lay((f,u,q)=>[u,1.63-.26*f+q,-.5+1.04*f],1.07,1.8,1.8,'shingle',SHINGLE);o.m.face([[-1.8,1.615,-.5],[1.8,1.615,-.5],[1.8,1.355,.54],[-1.8,1.355,.54]],[0,3,0],0x8a6a4a,.03);o.box(-1.8,1.8,1.3,1.37,.5,.54,LARCH)
 return [o.m.done()]
})
/** 5.2 x 2.1 x 1.1. Hay hung over rails to dry, as on every steep meadow. */
export const hay_rack=both(fine=>{
 const o=tool(fine,440),H=[0xb39d5a,0xbfa866,0xa58f4c,0xc9b372]
 for(const x of [-2.45,-.82,.82,2.45]){for(const s of [-1,1])o.bar([x,.02,s*.42],[x,2.05,-s*.06],[1,0,0],.075,.085,LARCH);if(fine)o.box(x-.05,x+.05,.75,.82,-.27,.27,BEAM)}
 for(const [y,z] of [[1.9,.0],[1.32,.17],[1.32,-.17],[.74,.29],[.74,-.29]] as const)o.tube([[-2.6,y,z],[0,y-.03,z],[2.6,y,z]],.035,WOOD[3],5)
 // Every rail carries its fringe, thicker where the fork laid more.
 const n=fine?17:5;for(const [y,z,l] of [[1.98,0,.52],[1.4,.22,.52],[1.4,-.22,.52],[.82,.35,.5],[.82,-.35,.5]] as const)for(let i=0;i<n;i++){const a=-2.4+4.8*i/n,b=-2.4+4.8*(i+1.12)/n,k=()=>o.rng()*.1,m=(a+b)/2;for(const s of z?[Math.sign(z)]:[1,-1]){const top=y+k()*.6,d=l*(.75+o.rng()*.35),t:P[]=[[a,top,z*.8],[b,top-.03,z*.8]],w=s*(.13+k());o.m.face([t[0],t[1],[b,top-d*.5,z+w],[a,top-d*.45,z+w]],[m,y-.4,z-s],o.any(H),.09);o.m.face([[a,top-d*.45,z+w],[b,top-d*.5,z+w],[(a+b)/2+k(),top-d-k()*1.8,z+w*.75]],[m,y-.4,z-s],o.any(H),.1)}}
 return [o.m.done()]
})
/** 2.2 x 1.55 x 1.2. Milk bench at the road: the churns wait for the lorry. */
export const milk_stand=both(fine=>{
 const o=tool(fine,445);for(const x of [-.95,.95])for(const z of [-.45,.45])o.box(x-.06,x+.06,-.3,z<0?1.5:.62,z-.06,z+.06,LARCH)
 for(let i=0;i<(fine?6:1);i++){const w=1.08/(fine?6:1);o.box(-1.08,1.08,.62,.67,-.54+i*w+.006,-.54+(i+1)*w-.006,o.any(WOOD),.06)}for(const z of [-.45,.45])o.box(-1,1,.52,.62,z-.03,z+.03,BEAM);o.box(-1,1,1.05,1.13,-.49,-.46,LARCH);if(fine){o.box(-.5,.5,.24,.3,.5,.85,WOOD[2]);for(const x of [-.4,.4])o.box(x-.04,x+.04,0,.24,.55,.8,LARCH);o.box(-.42,.42,1.2,1.46,-.5,-.47,PINE);o.box(-.34,.34,1.27,1.39,-.47,-.462,CREAM)}
 const g:G[]=[o.m.done()];for(const [x,z] of [[-.72,-.1],[-.32,.08],[.1,-.12],[.62,.02]] as const)g.push(turned([[0,0],[.155,0],[.165,.04],[.165,.4],[.1,.5],[.1,.55],[.125,.57],[.125,.62],[0,.63]],fine?12:6,0x9aa0a0,{vary:.05}).translate(x,.67,z));return g
})
/** 4.6 x 5.6 x 4.2. The quarry's derrick, and the block it has just set down. */
export const derrick=both(fine=>{
 const o=tool(fine,450);o.bar([-.9,.0,0],[-.9,5.4,0],[1,0,0],.24,.24,LARCH);for(const [x,z] of [[-2.1,1.7],[-2.1,-1.7]] as const)o.bar([x,.05,z],[-.9,4.3,0],[1,0,0],.17,.17,LARCH);o.box(-2.2,-2,0,.18,-1.95,1.95,BEAM);o.box(-2.1,-.7,0,.18,-.13,.13,BEAM)
 o.bar([-.8,1.1,0],[2.0,4.7,0],[0,0,1],.18,.2,LARCH);o.tube([[-.9,5.35,0],[2.0,4.72,0]],.02,IRON,4);o.tube([[1.98,4.65,0],[1.98,1.3,0]],.018,IRON,4);o.box(1.88,2.08,1.35,1.55,-.05,.05,IRON);for(const [x,z] of [[1.45,.4],[1.45,-.4],[2.5,.4],[2.5,-.4]] as const)o.tube([[1.98,1.35,0],[x>1.9?2.45:1.5,.88,z]],.012,IRON,3)
 o.box(1.45,2.5,.06,.86,-.48,.48,SAND[2],.05);o.box(1.4,2.5,0,.08,-.35,-.25,BEAM);o.box(1.4,2.5,0,.08,.25,.35,BEAM);if(fine){const n=10,q=(i:number,x:number):P=>[-.62,1.0+Math.sin(i/n*6.2832)*.2,x];void q;for(const s of [-1,1])o.box(-1.35,-.45,.55,.68,s*.4-.05,s*.4+.05,LARCH);const g=turned([[0,-.36],[.16,-.36],[.16,.36],[0,.36]],10,WOOD[3],{vary:.06}).rotateX(Math.PI/2).translate(-.6,.78,0);return [o.m.done(),g]}
 return [o.m.done()]
})
/** 3.2 x 1.3 x 2.0. Squared blocks waiting to be carted, wedges still in the last one. */
export const stone_blocks=both(fine=>{
 const o=tool(fine,455);for(const [x,y,z,w,h,d,c] of [[-.95,.06,-.4,1.15,.55,.85,0],[.3,.06,-.42,1.1,.6,.8,2],[-.9,.06,.52,1.0,.5,.75,3],[.35,.06,.5,1.2,.55,.75,1],[-.35,.64,-.35,1.2,.5,.8,2],[1.25,0,.1,.5,.42,.9,0]] as const){o.box(x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,SAND[c],.06);if(fine)for(let i=0;i<4;i++){const u=x-w/2+w*(i+.5)/4;o.box(u-.018,u+.018,y+h*.55,y+h,z+d/2-.004,z+d/2+.006,0x7d725e,.04)}}
 for(const z of [-.65,-.15,.35,.75])o.box(-1.5,1.0,0,.07,z-.05,z+.05,BEAM);if(fine)for(let i=0;i<14;i++)o.tuft(1.0+o.rng()*.6,.02,-.9+o.rng()*1.6,.07,o.any(SAND));return [o.m.done()]
})
/** 5 x .95 x 5. A bench round the old oak of the village: its trunk is as wide as a table, so the ring has ten sides. */
export const tree_bench=both(fine=>{
 const o=tool(fine,460),n=10,q=(i:number,r:number,y:number):P=>[Math.cos(i/n*6.2832)*r,y,Math.sin(i/n*6.2832)*r]
 for(let i=0;i<n;i++){for(const [a,b] of fine?[[1.96,2.11],[2.13,2.28],[2.3,2.45]]:[[1.96,2.45]]){const h=o.any(WOOD);o.m.face([q(i,a,.47),q(i+1,a,.47),q(i+1,b,.47),q(i,b,.47)],[0,0,0],h,.06);o.m.face([q(i,b,.47),q(i+1,b,.47),q(i+1,b,.42),q(i,b,.42)],[0,.45,0],h,.06)}
  for(const y of fine?[.64,.82]:[.73]){const s=.065;for(const e of [0,1])o.m.face([q(i,1.93-e*.03,y-s),q(i+1,1.93-e*.03,y-s),q(i+1,1.87-e*.03,y+s),q(i,1.87-e*.03,y+s)],e?q(i+.5,4,y):[0,y,0],o.any(WOOD),.06);o.m.face([q(i,1.87,y+s),q(i+1,1.87,y+s),q(i+1,1.84,y+s),q(i,1.84,y+s)],[0,0,0],WOOD[1],.05)}
  const c=q(i,2.34,0),d=q(i,1.92,0);o.bar([c[0],0,c[2]],[c[0],.43,c[2]],[1,0,0],.07,.07,IRON);o.bar([d[0],0,d[2]],[d[0]*.95,.9,d[2]*.95],[1,0,0],.06,.06,IRON)}
 return [o.m.done()]
})
