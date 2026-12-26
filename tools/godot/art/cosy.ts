import {both,LARCH,WOOD} from './hall.ts'
import {block,Mold,plank,pipe,type G,type P} from '../../../src/client/craft.ts'

// What makes a village lived in: split logs under the eaves, a jetty on its piles. Metres, front at +Z.
const BARK=[0x5b4636,0x4f3c2e,0x665040],DECK=[0x8d6846,0x81603f,0x977250,0x765638]
const rnd=(a:number,b=0)=>{const s=Math.sin(a*91.7+b*47.3)*43758.5453;return s-Math.floor(s)}

/** 1.7 x .78 x .46. Next winter's wood against the wall, cut faces outwards. */
export const split_logs=both(fine=>{
 const m=new Mold(),rows=[11,10,10,9,8,6,3],n=fine?7:5,D=.21;let y=0
 if(!fine){ // From afar the heap is one piece, its cut ends still lighter and darker by turns.
  const L:[number,number][]=[[.84,0],[.76,.3],[.6,.56],[.3,.8]];for(let j=0;j<3;j++){const [w,a]=L[j],[v,b]=L[j+1],c=7-j;for(let i=0;i<c;i++){const f=(k:number,q:number)=>(k/c*2-1)*q,cut=[BARK[2],WOOD[3],WOOD[1],WOOD[0]][Math.floor(rnd(i,j)*4)];m.face([[f(i,w),a,D],[f(i+1,w),a,D],[f(i+1,v),b,D],[f(i,v),b,D]],[0,0,0],cut,.05)}for(const s of [-1,1])m.face([[s*w,a,D],[s*w,a,-D],[s*v,b,-D],[s*v,b,D]],[0,.2,0],BARK[1])}m.face([[-.3,.8,D],[.3,.8,D],[.3,.8,-D],[-.3,.8,-D]],[0,0,0],BARK[0]);return [m.done()]}
 rows.forEach((c,j)=>{for(let i=0;i<c;i++){
  const r=.068+.018*rnd(i,j),x=(i-(c-1)/2)*.152+(rnd(j,i)-.5)*.02,cy=y+r,z=D+(rnd(i+3,j)-.5)*.07,turn=rnd(i,j+9)*6.28,half=rnd(i+7,j+2)>.62,at=(k:number,R:number,q:number):P=>{let a=turn+k/n*6.2832;const f=half&&Math.cos(a-turn)<-.2?.45:1;return [x+Math.cos(a)*R*f,cy+Math.sin(a)*R*f,q]}
  const cut=WOOD[Math.floor(rnd(i,j+5)*4)];for(let k=0;k<n;k++){m.face([at(k,r*.86,z),at(k+1,r*.86,z),[x,cy,z]],[x,cy,0],cut,.05);m.face([at(k,r,z-.008),at(k+1,r,z-.008),at(k+1,r*.86,z),at(k,r*.86,z)],[x,cy,0],BARK[2]);m.face([at(k,r,z-.008),at(k+1,r,z-.008),at(k+1,r,-D),at(k,r,-D)],[x,cy,0],BARK[(i+j)%3],.07)}}
  y+=.118})
 return [m.done()]
})

/** 3.2 x .55 x 15 (deck at .55): planks over beams, piles that stand up past the deck, a rope between some of them. */
export const dock=both(fine=>{
 const l:G[]=[],T=.55,n=fine?46:8;for(let i=0;i<n;i++){const z=-7.5+15*(i+.5)/n,k=rnd(i,1);fine?l.push(plank(2.9+.18*(k-.5),.06,15/n-.025,(rnd(i,2)-.5)*.08,T-.03+(rnd(i,4)-.5)*.012,z,DECK[Math.floor(k*4)],{ry:(rnd(i,3)-.5)*.012})):l.push(block(2.95,.06,15/n-.02,0,T-.03,z,DECK[i%4]))}
 for(const s of [-1,1])l.push(block(.16,.2,14.8,s*1.05,T-.17,0,LARCH))
 for(let i=0;i<6;i++)for(const s of [-1,1]){
  const z=-7.1+i*2.84,x=s*1.52,top=T+.5+.16*rnd(i,s+4),m=new Mold(),k=fine?8:5,tilt=(rnd(i,s+8)-.5)*.05,ring:[number,number][]=[[-2.6,.15],[T,.14],[top-.05,.135],[top,.1]],at=(j:number,q:number):P=>{const a=q/k*6.2832;return [x+Math.cos(a)*ring[j][1]+tilt*ring[j][0],ring[j][0],z+Math.sin(a)*ring[j][1]]}
  for(let j=0;j<3;j++)for(let q=0;q<k;q++)m.face([at(j,q),at(j,q+1),at(j+1,q+1),at(j+1,q)],[x,(ring[j][0]+ring[j+1][0])/2,z],BARK[(q+i)%3],.06)
  for(let q=0;q<k;q++)m.face([at(3,q),at(3,q+1),[x+tilt*top,top+.01,z]],[x,0,z],WOOD[1],.05);l.push(m.done())
  if(fine){const r=new Mold();for(let j=0;j<8;j++){const a=j/8*6.2832,b=(j+1)/8*6.2832;for(const h of [0,.05])r.face([[x+Math.cos(a)*.155,T+.26+h,z+Math.sin(a)*.155],[x+Math.cos(b)*.155,T+.26+h,z+Math.sin(b)*.155],[x+Math.cos(b)*.155,T+.3+h,z+Math.sin(b)*.155],[x+Math.cos(a)*.155,T+.3+h,z+Math.sin(a)*.155]],[x,T+.28+h,z],0xb9a279,.05)}l.push(r.done())
   if(s>0&&i<5){const p:P[]=[];for(let j=0;j<=6;j++){const t=j/6;p.push([x,T+.3-.2*4*t*(1-t),z+2.84*t])}l.push(pipe(p,.022,0xb9a279,4))}}
 }
 return l
})

// Oiled larch, the warmest wood of the street, on black iron.
const OILED=[0xb8763c,0xa96a34,0xc58546,0x9d6230],BLACK=0x2b2a28
/** 1.57 x .96 x .76. The bench of every green: seven slats between two cast ends that curl into arms. */
export const bench=both(fine=>{
 const l:G[]=[],n=fine?6:4
 const slat=(y:number,z:number,rx:number,w:number,i:number)=>l.push(fine?plank(1.46,.032,w,0,y,z,OILED[i%4],{rx}):block(1.46,.032,w,0,y,z,OILED[i%4],{rx,c:.004}))
 if(fine){for(let i=0;i<4;i++)slat(.462-.012*Math.abs(i-1.2),.27-i*.118,.04,.098,i);for(let i=0;i<3;i++)slat(.60+i*.128,-.185-i*.046,1.23,.104,i+1)}
 else{slat(.455,.09,.04,.44,0);slat(.73,-.23,1.23,.36,1)}
 for(const s of [-1,1]){const x=s*.68
  l.push(pipe([[x,0,.35],[x,.10,.31],[x,.26,.30],[x,.43,.33]],.021,BLACK,n),pipe([[x,0,-.33],[x,.16,-.24],[x,.42,-.13],[x,.68,-.22],[x,.94,-.33]],.023,BLACK,n),pipe([[x,.425,.33],[x,.415,.1],[x,.42,-.13]],.02,BLACK,n))
  const arm:P[]=[[x,.66,-.2],[x,.70,0],[x,.68,.2],[x,.63,.31],[x,.55,.33]];if(fine)arm.push([x,.515,.28],[x,.55,.235],[x,.59,.26]);l.push(pipe(arm,.02,BLACK,n))
  if(fine)l.push(pipe([[x,.12,.3],[x,.24,.12],[x,.20,-.06],[x,.12,-.02],[x,.15,.06]],.013,BLACK,5),block(.06,.02,.1,x,.01,.34,BLACK),block(.06,.02,.1,x,.01,-.33,BLACK))}
 return l
})
/** 1.8 x .78 x 1.6. Six boards and two seats on crossed legs, bolted through. */
export const picnic_table=both(fine=>{
 const l:G[]=[],board=(w:number,y:number,z:number,i:number,L=1.8)=>l.push(fine?plank(L-.03*rnd(i,3),.042,w,(rnd(i,5)-.5)*.02,y,z,OILED[Math.floor(rnd(i,7)*4)],{ry:(rnd(i,9)-.5)*.012,rough:.2}):block(L,.042,w,0,y,z,OILED[i%4],{c:.005}))
 if(fine)for(let i=0;i<6;i++)board(.118,.757,-.325+i*.13,i);else board(.77,.757,0,1)
 for(const s of [-1,1])if(fine)for(let i=0;i<2;i++)board(.122,.44,s*(.605+i*.133),i+8+s);else board(.255,.44,s*.67,2)
 for(const x of [-.62,.62]){
  l.push(block(.05,.10,1.5,x,.37,0,LARCH),block(.05,.09,.74,x,.69,0,LARCH))
  for(const s of [-1,1]){const a=Math.atan2(.36,.74);l.push(block(.048,.82,.10,x+.05*Math.sign(x)*-1,.365,s*.44,LARCH,{rx:-s*a}))}
  if(fine)l.push(block(.045,.62,.07,x*.62,.56,0,LARCH,{rz:x>0?.85:-.85}))
 }
 return l
})
