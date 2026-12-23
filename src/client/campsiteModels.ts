import * as T from 'three'
import {block,plank,turned,pipe,both,Mold,type G,type P} from './craft.ts'
import {loose,paint} from './procedural.ts'
import {rock} from './campModels.ts'

// What the player's own camp is built of (simulation/campsite.ts): green timber sawn by hand, steel pipe
// and canvas. The boards come in the order a carpenter would nail them, because a piece under way is
// drawn up to the board that is due. Metres, sizes in PROP_SIZE.
const PALE=0xb08d5f,SAWN=0x9c7a50,DARK=0x6f563b,BARK=0x67503a,END=0xcba877,IRON=0x3b3d3e,STEEL=0x8d9392,CANVAS=0xcdbf9b,ROPE=0xb9a673
const H=Math.PI/2
/** A pole with the bark still on, between two points. */
const pole=(a:P,b:P,r:number,hex=BARK)=>{const m:P=[(a[0]+b[0])/2+r*.25,(a[1]+b[1])/2,(a[2]+b[2])/2-r*.2];return pipe([a,m,b],r,hex,7,.09)}
const post=(h:number,w:number,x:number,z:number,hex=SAWN,y=0)=>plank(h,w,w,0,0,0,hex,{end:END}).rotateZ(H).translate(x,y+h/2,z)
const lash=(x:number,y:number,z:number,r:number)=>turned([[r,-.03],[r*1.12,-.015],[r*1.12,.015],[r,.03]],7,ROPE,{vary:.1}).translate(x,y,z)
const nail=(x:number,y:number,z:number)=>{const m=new Mold(),r=.011;m.face([[x-r,y,z-r],[x+r,y,z-r],[x+r,y,z+r],[x-r,y,z+r]],[x,y-1,z],IRON);return m.done()}
const mug=(x:number,y:number,z:number,hex:number)=>[turned([[.033,0],[.038,.004],[.04,.082],[.036,.084],[.033,.014],[0,.014]],9,hex).translate(x,y,z),pipe([[x+.038,y+.064,z],[x+.066,y+.056,z],[x+.066,y+.03,z],[x+.038,y+.022,z]],.005,hex,4)]

/** Two frames of poles, sticks across, a ring of stones with embers beneath; the split fish hang by their tails. */
function smokeRack(full:boolean){
 const g:G[]=[],top=1.62
 for(const x of [-.62,.62])g.push(pole([x,0,-.42],[x,top+.1,.07],.03),pole([x,0,.42],[x,top+.1,-.07],.03,0x725a41),lash(x,top,0,.052))
 g.push(pole([-.75,top+.02,0],[.75,top+.02,0],.026,0x7a6146))
 for(const s of [-1,1])g.push(pole([-.7,1.2,s*.15],[.7,1.2,s*.15],.02,0x7d6549))
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.push(rock(.075,70+i).translate(Math.cos(a)*.27,.05,Math.sin(a)*.27))}
 g.push(turned([[.2,0],[.22,.02],[0,.035]],9,0x2f2a26,{vary:.2}))
 for(let i=0;i<5;i++)g.push(pipe([[Math.cos(i*1.3)*.16,.05,Math.sin(i*1.3)*.16],[-Math.cos(i*1.3)*.05,.13,-Math.sin(i*1.3)*.05]],.018,i%2?0x3a2f27:0x5a4634,5))
 for(let i=0;i<4;i++)g.push(paint(new T.TetrahedronGeometry(.035),i%2?0xd9652a:0xa83e1d,.1,i+1).translate(Math.cos(i*1.9)*.08,.05,Math.sin(i*1.9)*.08))
 if(full)for(let i=0;i<8;i++){
  const x=-.49+(i%4)*.325+(i>3?.05:0),z=i>3?.15:-.15,y=1.19,m=new Mold(),sk=0x8a7349,fl=0xb8743f,O:P=[x,y-.18,z]
  // Tail up, opened flat: skin on one side, flesh on the other.
  const l:P[]=[[x-.035,y+.01,z],[x-.014,y-.05,z],[x-.052,y-.15,z],[x-.056,y-.25,z],[x-.022,y-.33,z]],r=l.map(p=>[2*x-p[0],p[1],p[2]] as P)
  for(let k=0;k<4;k++)for(const s of [-1,1]){const d=.012*s,q=(p:P):P=>[p[0],p[1],p[2]+d*(k<1?.5:1)];m.face([q(l[k]),q(r[k]),q(r[k+1]),q(l[k+1])],[O[0],O[1],z-d*9],s>0?fl:sk,.09)}
  g.push(m.done().translate(0,0,0))
 }
 return [g]
}
const lampBody=(x:number,y:number,z:number):G[]=>[
 turned([[0,0],[.075,0],[.08,.015],[.07,.05],[.045,.062]],9,IRON).translate(x,y,z),turned([[.045,.062],[.058,.1],[.058,.18],[.045,.215]],9,0xffdf94,{vary:.02}).translate(x,y,z),
 turned([[.05,.215],[.07,.22],[.055,.255],[.03,.285],[0,.285]],9,IRON).translate(x,y,z),...both(s=>pipe([[x+s*.07,y+.04,z],[x+s*.082,y+.13,z],[x+s*.06,y+.225,z]],.006,IRON,4)),
 pipe([[x-.05,y+.25,z],[x-.03,y+.33,z],[x+.03,y+.33,z],[x+.05,y+.25,z]],.005,IRON,4)]

export const campsiteModels:Record<string,()=>G[][]>={
 camp_table(){
  const g:G[]=[]
  // Trestles of split logs, a rail between them, then the boards, then the benches on their stumps.
  for(const x of [-.66,.66])g.push(plank(.92,.07,.09,0,0,0,DARK,{end:END}).rotateY(H).rotateZ(0).translate(x,.665,0),...both(s=>pole([x,0,s*.36],[x,.64,s*.2],.045)))
  g.push(plank(1.4,.06,.08,0,.34,0,DARK,{end:END}))
  for(let i=0;i<6;i++){const z=-.4+i*.16;g.push(plank(1.86+(i%3)*.018,.045,.152,(i%2-.5)*.016,.735,z,[SAWN,PALE,0xa6845a][i%3],{end:END,vary:.09}),...both(s=>nail(s*.66,.76,z+.03)))}
  for(const s of [-1,1]){
   for(const x of [-.6,.6])g.push(turned([[.13,0],[.125,.36],[0,.36]],9,(k)=>k?END:BARK,{vary:.1,wobble:.12}).translate(x,0,s*.72))
   g.push(plank(1.72,.07,.26,0,.4,s*.72,s>0?PALE:SAWN,{end:END,vary:.08}))
  }
  // Laid for two, with a kettle.
  g.push(...mug(-.34,.758,.2,0x4f6b78),...mug(.38,.758,-.22,0x8a4b38),turned([[0,0],[.1,0],[.135,.018],[.128,.02],[.1,.008],[0,.008]],12,0xcfc9b8).translate(-.1,.758,.24),plank(.34,.02,.2,.12,.77,.02,0xc09a66,{ry:.35,end:END}))
  g.push(turned([[0,0],[.085,0],[.1,.02],[.1,.09],[.07,.14],[.03,.15],[.012,.17],[0,.17]],11,0x4a5a4c).translate(-.52,.758,-.16),pipe([[-.43,.81,-.16],[-.38,.86,-.16],[-.355,.9,-.16]],.013,0x4a5a4c,5),pipe([[-.61,.86,-.16],[-.6,.97,-.16],[-.44,.97,-.16],[-.43,.86,-.16]],.006,IRON,4))
  return [g]
 },
 lantern_post(){
  const g:G[]=[plank(2.3,.1,.1,0,0,0,SAWN,{end:END,rough:.5}).rotateZ(H).translate(-.24,1.15,0),plank(.64,.07,.07,.05,2.2,0,PALE,{end:END}),plank(.44,.05,.05,0,0,0,DARK,{end:END}).rotateZ(.82).translate(-.06,2.02,0)]
  for(const [x,z,r] of [[-.34,.1,.1],[-.15,.09,.085],[-.25,-.11,.095]])g.push(rock(r,Math.round(r*900)).translate(x,.04,z))
  g.push(pipe([[.27,2.17,0],[.27,2.1,0],[.29,2.075,0],[.27,2.06,0]],.007,IRON,4),...lampBody(.27,1.73,0))
  // A coil of cord on a peg.
  g.push(pipe([[-.24,1.32,.05],[-.24,1.33,.12]],.012,DARK,5));for(let i=0;i<3;i++)g.push(pipe(Array.from({length:9},(_,k)=>{const a=k/8*Math.PI*2;return [-.24+Math.sin(a)*(.07+i*.008),1.22+Math.cos(a)*(.11+i*.008),.075+i*.014] as P}),.008,ROPE,4))
  return [g]
 },
 smoke_rack:()=>smokeRack(false),
 smoke_rack_full:()=>smokeRack(true),
 camp_deck(){
  const g:G[]=[];for(const x of [-1.6,-.55,.55,1.6])g.push(plank(1.46,.09,.09,0,0,0,DARK,{end:END}).rotateY(H).translate(x,.055,0))
  for(let i=0;i<9;i++){const z=-.67+i*.1675;g.push(plank(3.56+(i*7%3)*.02,.05,.158,(i%2-.5)*.02,.13,z,[SAWN,PALE,0xa58358,0x94744c][i*5%4],{end:END,vary:.1}));for(const x of [-1.6,-.55,.55,1.6])g.push(nail(x,.157,z))}
  return [g]
 },
 water_barrel(){
  const g:G[]=[...both(s=>[post(.5,.08,s*.36,-.28,DARK),post(.5,.08,s*.36,.28,DARK),plank(.72,.07,.06,0,0,0,DARK,{end:END}).rotateY(H).translate(s*.36,.42,0)])]
  for(let i=0;i<4;i++)g.push(plank(.92,.045,.17,0,.5,-.27+i*.18,i%2?PALE:SAWN,{end:END}))
  const y=.52,r=[.27,.3,.315,.3,.27],n=14
  g.push(turned(r.map((v,k)=>[v,k*.2] as [number,number]),n,(_,i)=>[0x8b6b45,0x7d5f3d,0x957450][i*5%3],{vary:.07}).translate(0,y,0))
  for(const [k,v] of [[.05,.281],[.27,.311],[.55,.31],[.75,.283]])g.push(turned([[v,-.022],[v+.008,-.02],[v+.008,.02],[v,.022]],n,IRON).translate(0,y+k,0))
  g.push(turned([[0,0],[.285,0],[.285,.03],[0,.03]],n,(k,i)=>k===1?DARK:i%2?SAWN:PALE).translate(0,y+.8,0),block(.09,.05,.05,0,y+.85,0,DARK))
  // Brass tap, and a mug on its nail.
  g.push(pipe([[0,y+.12,.27],[0,y+.12,.35],[0,y+.075,.365]],.014,0xa98b4a,6),block(.05,.012,.016,0,y+.15,.33,0xa98b4a,{c:.003}),...mug(.36,.33,.33,0xd9d2bf))
  return [g]
 },
 camp_awning(){
  const W=1.62,D=1.42,up=(x:number,z:number)=>2.36-.2*(z/D+1)-.16*(1-(x/W)**2)*(1-(z/D)**2)
  const g:G[]=[];for(const x of [-1,1])for(const z of [-1,1]){const h=up(x*W,z*D);g.push(turned([[0,0],[.024,0],[.024,h*.5],[.028,h*.5],[.028,h*.53],[.022,h*.54],[.02,h+.05],[0,h+.05]],8,STEEL,{vary:.06}).translate(x*W,0,z*D),pipe([[x*W,h,z*D],[x*(W+.11),h*.5,z*(D+.1)],[x*(W+.12),.02,z*(D+.11)]],.006,ROPE,4),lash(x*W,h-.02,z*D,.03))}
  const nx=8,nz=7,v=(i:number,j:number):P=>{const x=(i/nx*2-1)*W,z=(j/nz*2-1)*D;return [x,up(x,z)+((i+j)%2)*.012,z]},m=new Mold()
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);if((i+j)%2){m.tri(a,d,b,CANVAS);m.tri(b,d,c,CANVAS)}else{m.tri(a,d,c,CANVAS);m.tri(a,c,b,CANVAS)}}
  // A hanging edge all round, cut in shallow waves.
  const edge=(p:P,q:P)=>{const n=6;for(let k=0;k<n;k++){const L=(t:number):P=>[p[0]+(q[0]-p[0])*t,up(p[0]+(q[0]-p[0])*t,p[2]+(q[2]-p[2])*t),p[2]+(q[2]-p[2])*t],a=L(k/n),b=L((k+1)/n),e=L((k+.5)/n);m.tri(a,[a[0],a[1]-.1,a[2]],[e[0],e[1]-.17,e[2]],CANVAS);m.tri(a,[e[0],e[1]-.17,e[2]],b,CANVAS);m.tri(b,[e[0],e[1]-.17,e[2]],[b[0],b[1]-.1,b[2]],CANVAS)}}
  const A:P=[-W,0,-D],B:P=[W,0,-D],C:P=[W,0,D],E:P=[-W,0,D];edge(E,C);edge(C,B);edge(B,A);edge(A,E)
  g.push(loose(m.done(),CANVAS,(x,y,z)=>{const e=1-Math.max(Math.abs(x)/W,Math.abs(z)/D);return y<up(x,z)-.05?.05:e*.06},q=>{
   const p=q.attributes.position,c=new Float32Array(p.count*3),t=new T.Color(),half=p.count/2
   for(let i=0;i<p.count;i+=3){const rim=[0,1,2].some(k=>p.getY(i+k)<up(p.getX(i+k),p.getZ(i+k))-.05),x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3;t.setHex(rim?0xb39c6a:Math.abs(Math.abs(x)-W*.5)<.1?0xbfae85:CANVAS).multiplyScalar((i<half?1:.74)*(.96+.08*((i*37%23)/23)));for(let k=0;k<3;k++)t.toArray(c,(i+k)*3)}
   q.setAttribute('color',new T.BufferAttribute(c,3));return q}))
  return [g]
 },
 camp_sign(){
  const g:G[]=[...both(s=>pole([s*.36,0,0],[s*.35,1.16,0],.036))]
  for(let i=0;i<3;i++)g.push(plank(.9-(i%2)*.03,.15,.035,0,.72+i*.155,.045,[SAWN,PALE,0xa6845a][i],{end:END,rough:.5}),...both(s=>block(.016,.016,.008,s*.35,.72+i*.155,.066,IRON,{c:.002})))
  // A tent cut into the boards, and a small pennant.
  const cut=(a:P,b:P)=>pipe([a,b],.012,0x4b3826,4)
  g.push(cut([-.2,.72,.066],[0,1.05,.066]),cut([.2,.72,.066],[0,1.05,.066]),cut([-.23,.715,.066],[.23,.715,.066]),cut([0,.72,.066],[0,.92,.066]))
  const m=new Mold();for(const s of [-1,1]){const f:[P,P,P]=[[.37,1.34,0],[.37,1.18,0],[.45,1.25,0]];s>0?m.tri(...f,0xa9512f):m.tri(f[0],f[2],f[1],0x7e3d25)}
  g.push(pipe([[.36,1.1,0],[.365,1.35,0]],.01,DARK,5),m.done());return [g]
 }
}
