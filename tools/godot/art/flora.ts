import type {G,P} from '../../../src/client/craft.ts'
import {fresh,Mold} from '../../../src/client/craft.ts'

// The low plants of the Godot game. One height unit stands for the whole plant, so every place stretches them. Blades and
// petals are real facets, deep and cool at the foot, warm where the sun gets at them; a hundred points a plant say more than
// the four hundred of the old packed ones. Seen from both sides.
export const GREENS={deep:0x42581f,mid:0x688430,light:0x97ac3f,tip:0xbac256,straw:0xbfa85c}
const TAU=Math.PI*2,mix=(a:number,b:number,t:number)=>{let r=0;for(const s of [16,8,0])r|=Math.round((a>>s&255)*(1-t)+(b>>s&255)*t)<<s;return r}
/** A triangle whose corners have their own shades. */
function tri(m:Mold,a:P,b:P,c:P,x:number,y=x,z=x){
 const at=m.col.length;m.tri(a,b,c,0xffffff,0);if(m.col.length===at)return
 const t=new Mold();for(const [i,h] of [x,y,z].entries()){t.tri([0,0,0],[1,0,0],[0,0,1],h,0);for(let k=0;k<3;k++)m.col[at+i*3+k]=t.col[i*9+k]}
}
/** A blade that rises and arches over: `n` pieces, widest a third of the way up. */
function blade(m:Mold,x:number,z:number,dir:number,h:number,out:number,w:number,n:number,foot:number,top:number,droop=.25){
 const c=Math.cos(dir),s=Math.sin(dir),at=(t:number):P=>[x+c*out*t*t,h*(t*(1+droop)-droop*t*t*t),z+s*out*t*t],wide=(t:number)=>w*(t<.35?.38+1.77*t:1-.95*((t-.35)/.65)**1.6)
 for(let i=0;i<n;i++){
  const t=i/n,u=(i+1)/n,p=at(t),q=at(u),a=wide(t),b=wide(u),l=(k:number)=>mix(foot,top,Math.min(1,k*1.1)),A:P=[p[0]-s*a,p[1],p[2]+c*a],B:P=[p[0]+s*a,p[1],p[2]-c*a]
  if(i===n-1){tri(m,A,B,q,l(t),l(t),l(1));continue}
  const C:P=[q[0]-s*b,q[1],q[2]+c*b],D:P=[q[0]+s*b,q[1],q[2]-c*b];tri(m,A,B,D,l(t),l(t),l(u));tri(m,A,D,C,l(t),l(u),l(u))
 }
}
/** A leaf or petal: two facets either side of a rib that lies a little deeper. */
function leaf(m:Mold,a:P,dir:P,l:number,w:number,foot:number,top:number,fold=.25){
 const d=Math.hypot(...dir),f=dir.map(v=>v/d) as P,side:P=[-f[2],0,f[0]],k=Math.hypot(...side)||1,S=side.map(v=>v/k) as P,up:P=[f[1]*S[2],Math.abs(f[2]*S[0]-f[0]*S[2]),-f[1]*S[0]]
 const mid=a.map((v,i)=>v+f[i]*l*.45) as P,L=mid.map((v,i)=>v+S[i]*w+up[i]*w*fold) as P,R=mid.map((v,i)=>v-S[i]*w+up[i]*w*fold) as P,T=a.map((v,i)=>v+f[i]*l) as P
 tri(m,a,L,T,foot,mix(foot,top,.6),top);tri(m,a,T,R,foot,top,mix(foot,top,.45))
}
const stem=(m:Mold,a:P,b:P,w:number,hex:number)=>{const d=[b[2]-a[2],0,a[0]-b[0]],l=Math.hypot(...d)||1,x=(d[0]/l||1)*w,z=d[2]/l*w;tri(m,[a[0]-x,a[1],a[2]-z],[a[0]+x,a[1],a[2]+z],b,mix(hex,0x20300f,.3),hex,hex)}
const both=(f:(m:Mold,r:()=>number,fine:boolean)=>void)=>():G[][]=>[true,false].map(fine=>{fresh();const m=new Mold();f(m,m.rng,fine);return [m.done()]})
const {deep,mid,light,tip,straw}=GREENS

/** A round flower that looks up and a little outwards. */
function bloom(m:Mold,c:P,r:number,lean:P,petals:number,hex:number,shade:number,eye:number){
 const N=[lean[0],1,lean[2]],l=Math.hypot(...N),n=N.map(v=>v/l) as P,U:P=[n[1],-n[0],0],V:P=[n[1]*U[2]-n[2]*U[1],n[2]*U[0]-n[0]*U[2],n[0]*U[1]-n[1]*U[0]]
 const at=(a:number,R:number,h:number):P=>[0,1,2].map(i=>c[i]+(U[i]*Math.cos(a)+V[i]*Math.sin(a))*R+n[i]*h) as P
 for(let i=0;i<petals;i++){const a=i/petals*TAU,b=TAU/petals*.46;tri(m,at(a,r*.12,0),at(a-b,r*.92,r*.16),at(a+b,r*.92,r*.16),shade,hex,hex)}
 if(eye)for(let i=0;i<3;i++)tri(m,at(i/3*TAU,r*.3,r*.1),at((i+1)/3*TAU,r*.3,r*.1),at(0,0,r*.2),eye)
}
function flowers(seed:number,n:number,hex:number[],shade:number,eye:number,R:number,petals:number){return both((m,r,fine)=>{
 for(let i=0;i<seed;i++)r()
 for(let i=0;i<n;i++){
  const a=i*2.39996+r()*.6,q=.52*Math.sqrt((i+.4)/n),h=.55+.45*r(),x=Math.cos(a)*q,z=Math.sin(a)*q,o:P=[Math.cos(a)*.62+(r()-.5)*.5,0,Math.sin(a)*.62+(r()-.5)*.5],c:P=[x+o[0]*.16,h,z+o[2]*.16],s=R*(.8+.4*r())
  if(!fine){const k=hex[i%hex.length];tri(m,[c[0]-s,h,c[2]-s*.6],[c[0]+s,h,c[2]-s*.6],[c[0],h+s*.3,c[2]+s],k);continue}
  stem(m,[x,0,z],c,.013,mid);bloom(m,c,s,o,petals,hex[i%hex.length],shade,eye)
 }
 for(let i=0;i<(fine?16:5);i++){const a=i*2.39996+1,q=.42*Math.sqrt(r());blade(m,Math.cos(a)*q,Math.sin(a)*q,a+r()-.5,.3+.32*r(),.12+.2*r(),fine?.028:.05,fine?2:1,deep,r()<.5?light:mid)}
})}
/** Oxeye daisies, and the buttercups that stand with them. 1.1 wide. */
export const daisies=flowers(1,14,[0xfdfaf2,0xf6f1e4,0xffffff],0xe6dfc4,0xe8ac22,.095,7)
export const arnica=flowers(5,13,[0xf0c53a,0xe9b52c,0xf5d25a],0xc98d20,0xb87a1c,.085,5)

/** Lupins: spikes of small florets in rings, dark buds below, pale towards the tip, over a rosette of fingered leaves. */
export const bell_spikes=both((m,r,fine)=>{
 const dark=[0x5b4590,0x6a4f9c,0x7a549a],pale=[0xa88cc8,0xb79ad0,0xcf9fc4]
 for(let i=0;i<6;i++){
  const a=i*2.39996,q=.3*Math.sqrt((i+.3)/6),H=.66+.34*r(),x=Math.cos(a)*q,z=Math.sin(a)*q,lx=(r()-.5)*.14,lz=(r()-.5)*.14,k=i%3,y0=H*.42,at=(t:number):P=>[x+lx*t*t,H*t,z+lz*t*t]
  if(fine)stem(m,[x,0,z],at(.7),.016,mid)
  const rings=fine?7:2,per=fine?5:3
  for(let j=0;j<rings;j++){
   const t=(y0+(H-y0)*(j+.2)/rings)/H,c=at(t),R=(fine?.062:.075)*(1-.72*j/rings),tone=mix(dark[k],pale[k],(j+.5)/rings)
   for(let g=0;g<per;g++){
    const b=g/per*TAU+j*.63,o:P=[Math.cos(b),.5,Math.sin(b)],e:P=[c[0]+o[0]*R,c[1]+R*.2,c[2]+o[2]*R],w=R*(fine?.62:1.1),h=(H-y0)/rings*(fine?.95:1.25)
    tri(m,[c[0],c[1]-h*.12,c[2]],[e[0]-o[2]*w,e[1]+h*.32,e[2]+o[0]*w],[e[0]+o[2]*w,e[1]+h*.32,e[2]-o[0]*w],mix(tone,0x2c2450,.25),tone,tone)
    tri(m,[e[0]-o[2]*w,e[1]+h*.32,e[2]+o[0]*w],[e[0]+o[2]*w,e[1]+h*.32,e[2]-o[0]*w],[c[0]+o[0]*R*.3,c[1]+h,c[2]+o[2]*R*.3],tone,tone,mix(tone,0xffffff,.22))
   }
  }
 }
 for(let i=0;i<(fine?7:3);i++){const a=i*2.39996+.7,q=.2+.24*r(),c:P=[Math.cos(a)*q,.2+.16*r(),Math.sin(a)*q],n=fine?6:3;if(fine)stem(m,[Math.cos(a)*.08,0,Math.sin(a)*.08],c,.012,deep);for(let k=0;k<n;k++){const b=a+k/n*TAU;leaf(m,c,[Math.cos(b),.22,Math.sin(b)],.17,.034,deep,k%2?light:mid)}}
})
/** A low, round shrub: a dark heart, and leaves over it that catch the light. */
export const berry_bush=both((m,r,fine)=>{
 const lobes:[number,number,number,number][]=[[0,.5,0,.46],[.36,.33,.1,.36],[-.33,.31,.18,.37],[.05,.31,-.36,.36],[-.12,.27,.42,.33],[.2,.6,-.12,.34]]
 for(const [x,y,z,R] of lobes){
  const n=fine?5:6,ring=(e:number,i:number,k:number):P=>[x+Math.cos(i/n*TAU)*Math.cos(e)*R*k,Math.max(0,y+Math.sin(e)*R*k),z+Math.sin(i/n*TAU)*Math.cos(e)*R*k],k=fine?.8:.98,c=(p:P)=>fine?mix(0x34461c,0x5f7530,Math.min(1,p[1])):mix(0x44591f,0x8fa041,Math.min(1,p[1]*1.05)**1.5)
  for(let i=0;i<n;i++)for(const [a,b] of [[-1.1,.2],[.2,1.35]])if(b<1){const q=[ring(a,i,k),ring(a,i+1,k),ring(b,i+1,k),ring(b,i,k)];tri(m,q[0],q[2],q[1],c(q[0]),c(q[2]),c(q[1]));tri(m,q[0],q[3],q[2],c(q[0]),c(q[3]),c(q[2]))}else{const t:P=[x,y+R*k,z],p=ring(a,i,k),q=ring(a,i+1,k);tri(m,p,t,q,c(p),c(t),c(q))}
  if(!fine)continue
  const leaves=Math.round(165*R)
  for(let i=0;i<leaves;i++){
   const e=Math.asin(-.35+1.35*(i+.5)/leaves),a=i*2.39996,N:P=[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)],p:P=[x+N[0]*R*.86,Math.max(.03,y+N[1]*R*.86),z+N[2]*R*.86]
   if(lobes.some(q=>q[3]!==R&&Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<q[3]*.8))continue
   const t=Math.min(1,p[1]*.8+.35*Math.max(0,N[1])),w=a+1.2+r(),d:P=[N[0]+Math.cos(w)*.8,N[1]*.6+.55*r(),N[2]+Math.sin(w)*.8];leaf(m,p,d,.19+.08*r(),.062,mix(0x4c6428,0x6f8638,t),mix(0x6f8638,r()<.3?0xb7bd5a:0x9aa945,t),.3)
  }
 }
})
/** A meadow tuft: thin blades fan out from one foot. 2.2 wide for its height, as the old one. */
export const grass_clump=both((m,r,fine)=>{for(let i=0;i<(fine?22:9);i++){const a=i*2.39996,q=.16*Math.sqrt(r()),h=.6+.5*r();blade(m,Math.cos(a)*q,Math.sin(a)*q,a+(r()-.5)*.8,h,.35+.6*r(),fine?.034:.07,fine?3:1,deep,r()<.16?straw:r()<.5?light:tip,.34)}})
/** Broad leaves in a rosette, as lilies and docks have them. */
export const tall_grass=both((m,r,fine)=>{for(let i=0;i<(fine?13:6);i++){const a=i*2.39996,k=i/13,h=.95-.35*k+.12*r();blade(m,Math.cos(a)*.04,Math.sin(a)*.04,a,h,.16+.5*k,fine?.062:.09,fine?3:1,mix(deep,mid,.25),i%3?light:tip,.42)}})
/** A fern: fronds that arch out of one crown, each with its leaflets in pairs. */
export const fern_plant=both((m,r,fine)=>{
 const N=fine?9:6;for(let i=0;i<N;i++){
  const a=i*2.39996+r()*.4,H=.55+.4*r(),L=.55+.22*r(),c=Math.cos(a),s=Math.sin(a),at=(t:number):P=>[c*L*(t*.55+t*t*.45),H*(1.75*t-1.15*t*t*t+.12*t*t),s*L*(t*.55+t*t*.45)]
  if(!fine){const p=at(.45),q=at(1),w=.13;tri(m,at(0),[p[0]-s*w,p[1],p[2]+c*w],q,deep,mid,light);tri(m,at(0),q,[p[0]+s*w,p[1],p[2]-c*w],deep,light,mid);continue}
  const n=8;for(let j=1;j<=n;j++){const t=.18+.8*j/n,p=at(t),l=.21*Math.sin(Math.min(1,t*1.02)*Math.PI*.93+.12)+.02,f=mix(deep,mid,t);for(const e of [-1,1]){const T:P=[p[0]-s*l*e+c*l*.42,p[1]-l*.22,p[2]+c*l*e+s*l*.42],b=at(Math.min(1,t+.085));tri(m,p,b,T,f,f,mix(mid,j%2?light:tip,.35+.6*t))}}
  tri(m,at(.93),at(1),[at(.96)[0]-s*.02,at(.96)[1],at(.96)[2]+c*.02],mid,light,mid)
 }
})
/** Heather: a round green cushion of short sprigs, and the bells crowded over its crown. */
export const heather=both((m,r,fine)=>{
 const bell=[0xb383b4,0xc598bf,0x9a6ca4,0xd3aecb],n=fine?64:14,k=fine?128:22
 const on=(i:number,n:number,R:number):[P,P,number]=>{const a=i*2.39996+r()*.5,q=Math.sqrt((i+.5)/n),e=Math.sqrt(1-q*q*.93),N:P=[Math.cos(a)*q,e,Math.sin(a)*q];return [[N[0]*.62*R,.04+N[1]*.74*R,N[2]*.55*R],N,a]}
 for(let i=0;i<n;i++){const [c,N,a]=on(i,n,1),w=fine?.05:.15,l=fine?.24:.3,s=Math.sin(a+r()),d=Math.cos(a+r()),o:P=[c[0]*.5,0,c[2]*.5];tri(m,[o[0]-s*w,o[1],o[2]+d*w],[o[0]+s*w,o[1],o[2]-d*w],[c[0]+N[0]*l*.4,c[1]+l*.5*N[1],c[2]+N[2]*l*.4],deep,mix(deep,mid,.5),i%3?light:mid)}
 for(let i=0;i<k;i++){const [c,N,a]=on(i,k*1.2,.96+.24*r()),z=(fine?.036:.1)*(.8+.5*r()),t=a+r()*3,s=Math.sin(t)*z,d=Math.cos(t)*z,h=bell[Math.floor(r()*4)],g=mix(h,0x4a3a58,.3);tri(m,[c[0]-s,c[1]-z*.5,c[2]+d],[c[0]+s,c[1]-z*.5,c[2]-d],[c[0]+N[0]*z*1.1,c[1]+z*1.9,c[2]+N[2]*z*1.1],g,h,mix(h,0xffffff,.18))}
})
/** Reed mace at the water's edge: long leaves, and the brown cobs over them. */
export const cattail_reeds=both((m,r,fine)=>{
 for(let i=0;i<(fine?20:9);i++){const a=i*2.39996,q=.42*Math.sqrt(r());blade(m,Math.cos(a)*q,Math.sin(a)*q,a+(r()-.5)*1.4,.62+.36*r(),.08+.24*r(),fine?.019:.04,fine?3:1,mix(deep,mid,.4),r()<.3?tip:light,.3)}
 for(let i=0;i<(fine?6:3);i++){
  const a=i*2.39996+.5,q=.3*Math.sqrt((i+.4)/6),x=Math.cos(a)*q,z=Math.sin(a)*q,H=.8+.24*r(),lx=(r()-.5)*.12,lz=(r()-.5)*.12,n=fine?6:3,R=.026
  stem(m,[x,0,z],[x+lx,H,z+lz],.009,mid);const at=(y:number,k:number,j:number):P=>[x+lx*y/H+Math.cos(j/n*TAU)*R*k,y,z+lz*y/H+Math.sin(j/n*TAU)*R*k],c=[0x6a4226,0x57351f]
  for(let j=0;j<n;j++){const p=at(H-.19,1,j),b=at(H-.19,1,j+1),d=at(H-.03,1,j+1),e=at(H-.03,1,j);tri(m,p,e,d,c[1],c[0],c[0]);tri(m,p,d,b,c[1],c[0],c[1]);if(fine){tri(m,e,at(H,0,0),d,c[0],0x7d5230,c[0]);tri(m,p,b,at(H-.215,0,0),c[1])}}
  stem(m,[x+lx,H-.01,z+lz],[x+lx*1.15,H+.09,z+lz*1.15],.006,straw)
 }
})
/** Leaves the wind has laid on a path: folded a little, none quite flat. One unit is a metre here. */
export const fallen_leaves=both((m,r,fine)=>{
 const c=[0xb5722c,0xc98a35,0x9c5426,0xd0a043,0x86481f,0xa8652b]
 for(let i=0;i<6;i++){
  const a=i*2.39996+r(),q=.62*Math.sqrt((i+.2)/6),x=Math.cos(a)*q,z=Math.sin(a)*q,s=.055+.035*r(),t=r()*TAU,h=c[Math.floor(r()*6)],lift=.008+.02*r(),pt=(b:number,R:number,y:number):P=>[x+Math.cos(t+b)*R,y,z+Math.sin(t+b)*R]
  if(!fine){tri(m,pt(0,s*1.1,lift),pt(2.4,s,.004),pt(-2.4,s,.004),h);continue}
  // Five lobes and the stalk, as the maple has them.
  const N=5,o:P=[x,lift*.4,z];for(let k=0;k<N;k++){const b=(k-2)*.98,L=s*[.85,1.12,1.35,1.12,.85][k];tri(m,o,pt(b-.46,L*.6,lift),pt(b,L,lift*(.5+r())),mix(h,0x5a2f14,.25),h,mix(h,0xe8c060,.2));tri(m,o,pt(b,L,lift*(.5+r())),pt(b+.46,L*.6,lift),mix(h,0x5a2f14,.25),mix(h,0xe8c060,.2),h)}
  tri(m,o,pt(3.0,s*.95,.004),pt(3.14,s*.95,.004),0x6b3f1c)
 }
})
