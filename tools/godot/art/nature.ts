import {both,GREY,Hall,LARCH,SHINGLE,WOOD} from './hall.ts'
import type {P} from '../../../src/client/craft.ts'

// Stones, stumps and fallen trunks of the valley, several shapes of each. A stone is what a few straight breaks leave of
// a block: whole facets with one colour each, no noise in between, so a hundred triangles say more than six hundred did.
// Metres at the size most of them stand in; every place stretches them a little differently.
export const STONE=[0x74716a,0x67655f,0x817d74,0x5f5d59,0x7a766b,0x6e6c67],MOSS=[0x4f5c2c,0x596531,0x465228],LICHEN=0x9d9a66,BARK=[0x5b4636,0x4f3c2e,0x665040,0x57432f],CUTWOOD=[0xcaa270,0xb98f5e,0xd4ae7c]
type Plane={n:P,d:number,hex:number}
export const tool=(fine:boolean,seed:number)=>new Hall({w:1,d:1,foot:0,eave:99,trim:LARCH,bands:[],roof:{rise:0,eave:0,gable:0,kind:'shingle',hex:SHINGLE}},fine,seed)
const dot=(a:P,b:P)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=(a:P):P=>{const l=Math.hypot(...a);return [a[0]/l,a[1]/l,a[2]/l]},cross=(a:P,b:P):P=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
/** What all the planes leave standing, face by face; moss lies on what looks up. */
function hewn(o:Hall,c:P,planes:Plane[],moss=0){
 for(const p of planes){
  const u=unit(cross(p.n,Math.abs(p.n[1])<.9?[0,1,0]:[1,0,0])),v=cross(p.n,u);let poly:P[]=[[-9,-9],[9,-9],[9,9],[-9,9]].map(([a,b]):P=>[p.n[0]*p.d+u[0]*a+v[0]*b,p.n[1]*p.d+u[1]*a+v[1]*b,p.n[2]*p.d+u[2]*a+v[2]*b])
  for(const q of planes){
   if(q===p)continue;const out:P[]=[]
   for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],x=dot(a,q.n)-q.d,y=dot(b,q.n)-q.d;if(x<=0)out.push(a);if(x*y<0){const t=x/(x-y);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t])}}
   poly=out;if(poly.length<3)break
  }
  poly=poly.filter((a,i)=>Math.hypot(...a.map((x,k)=>x-poly[(i+1)%poly.length][k]))>.008)
  if(poly.length<3||p.n[1]<-.55)continue
  const at=(a:P):P=>[a[0]+c[0],a[1]+c[1],a[2]+c[2]],m:P=[0,1,2].map(k=>poly.reduce((s,a)=>s+a[k],0)/poly.length) as P,area=poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length],x=cross([a[0]-m[0],a[1]-m[1],a[2]-m[2]],[b[0]-m[0],b[1]-m[1],b[2]-m[2]]);return s+Math.hypot(...x)/2},0)
  const green=moss>0&&p.n[1]>.62&&o.rng()<moss&&area>.03
  const fan=(l:P[],hex:number,vary:number)=>{for(let i=1;i+1<l.length;i++)o.m.face([at(l[0]),at(l[i]),at(l[i+1])],c,hex,vary)}
  if(!green){fan(poly,p.hex,.012);continue}
  if(!o.fine){fan(poly,area>.12?0x646842:p.hex,.02);continue}
  // Moss keeps off the edges, which wind and boots wear bare.
  const inner=poly.flatMap((a,i):P[]=>{const b=poly[(i+1)%poly.length],f=o.rng()<.5?.99:.62+.25*o.rng(),g=o.rng()<.35?.985:.7+.22*o.rng(),h:P=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];return [a,h].map((q,k)=>[0,1,2].map(j=>m[j]+(q[j]-m[j])*(k?g:f)) as P)})
  const hex=o.any(MOSS);for(let i=0;i<inner.length;i++)o.m.face([at(m),at(inner[i]),at(inner[(i+1)%inner.length])],c,hex,.05)
  poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],h:P=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],x=inner[i*2],y=inner[i*2+1],z=inner[(i*2+2)%inner.length];o.m.face([at(a),at(h),at(y),at(x)],c,p.hex,.012);o.m.face([at(h),at(b),at(z),at(y)],c,p.hex,.012)})
 }
}
/** Breaks all round a block of half size `s`, widest near the ground; `chips` more take its edges off close by. */
function breaks(o:Hall,s:P,n:number,seed:number,k=.14,chips=0):Plane[]{
 const l:Plane[]=[],turn=seed*1.7,one=(y:number,a:number,k0:number,k1:number)=>{const r=Math.sqrt(1-y*y),q=unit([Math.cos(a)*r+(o.rng()-.5)*.4,y+(o.rng()-.5)*.25,Math.sin(a)*r+(o.rng()-.5)*.4]);l.push({n:q,d:Math.hypot(q[0]*s[0],q[1]*s[1],q[2]*s[2])*(k0-k1*o.rng()),hex:STONE[Math.floor(o.rng()*STONE.length)]})}
 for(let i=0;i<n;i++)one(.97-1.07*(i+.5)/n,i*2.39996+turn,1,k)
 l.push({n:[0,-1,0],d:.12,hex:STONE[3]});if(o.fine)for(let i=0;i<chips;i++)one(.85-.8*(i+.5)/chips,i*2.39996+turn+1.1,.985,.05);return l
}
const deep=(o:Hall)=>{const p=o.m.pos,c=o.m.col;let top=0;for(let i=1;i<p.length;i+=3)top=Math.max(top,p[i]);for(let i=0;i<p.length;i+=3){const f=.62+.38*Math.min(1,p[i+1]/top/.42);for(let k=0;k<3;k++)c[i+k]*=f}return [o.m.done()]}

/** 1.39 x 0.9 x 1.36: a boulder the ice left, and what broke off it. */
export const mossy_rock=both(fine=>{const o=tool(fine,201);hewn(o,[-.04,.08,-.05],breaks(o,[.59,.8,.6],15,1,.16,9),.8);if(fine)hewn(o,[.45,.05,.45],breaks(o,[.19,.24,.19],9,2),0);return deep(o)})
/** Beds of rock, tilted: a cliff on one side, broken off in steps on the other. */
export const mossy_rock_2=both(fine=>{
 const o=tool(fine,204),up=unit([.2,1,.1]),cliff=unit([-1,.1,.25])
 for(const [x,y,z,a,h,d,t,n,c] of [[.02,.06,0,.66,.34,.62,.2,7,.6],[-.12,.45,-.04,.52,.2,.52,.75,6,.45],[-.2,.73,-.1,.36,.1,.36,.4,5,.36]] as const){
  const l:Plane[]=[];for(let i=0;i<n;i++){const b=t+i/n*6.2832+(o.rng()-.5)*.7,q=unit([Math.cos(b),.22*o.rng(),Math.sin(b)]);l.push({n:q,d:Math.hypot(q[0]*a,q[2]*d)*(1-.2*o.rng()),hex:o.any(STONE)})}
  l.push({n:cliff,d:c,hex:STONE[0]},{n:up,d:h,hex:STONE[2]},{n:[-up[0],-up[1],-up[2]],d:h,hex:STONE[3]})
  if(fine)for(let i=0;i<3;i++){const b=t+.9+i*2.1,e=unit([Math.cos(b),.8,Math.sin(b)]);l.push({n:e,d:Math.hypot(e[0]*a,e[1]*h,e[2]*d)*(.98+.06*o.rng()),hex:o.any(STONE)})}
  hewn(o,[x,y,z],l,y>.4?1:.55)
 }
 return deep(o)
})
/** Split by the frost: two halves lean away from each other. */
export const mossy_rock_3=both(fine=>{
 const o=tool(fine,209),a=breaks(o,[.42,.86,.58],11,3,.2,6),f:P=unit([1,.2,.12]);a.push({n:f,d:.2,hex:STONE[0]});hewn(o,[-.24,.06,0],a,.8)
 const b=breaks(o,[.31,.6,.49],10,4,.2,6),g:P=unit([-1,.28,-.1]);b.push({n:g,d:.12,hex:STONE[4]});hewn(o,[.32,.04,.04],b,.8)
 if(fine)hewn(o,[.08,.04,.55],breaks(o,[.16,.15,.13],8,5),0);return deep(o)
})
/** Field stones by the wayside, 1.5 x 1 x 1.3 to one of height: clean breaks, no moss. */
export const boulder=both(fine=>{const o=tool(fine,215);hewn(o,[0,.06,0],breaks(o,[.72,.9,.62],fine?13:8,8,.18,5),0);return deep(o)})
/** Small stones among the grass, half a metre across. */
export const pebble=both(fine=>{const o=tool(fine,212);hewn(o,[0,.06,0],breaks(o,[.42,.4,.36],fine?11:8,6),.3);return deep(o)})

type Ring={y:number,r:(i:number)=>number,x?:number,z?:number,rise?:(i:number)=>number}
function skin(o:Hall,n:number,rings:Ring[],hex:(i:number,j:number)=>number){
 const q=(g:Ring,i:number):P=>{const k=(i+n)%n,a=k/n*6.2832,r=g.r(k);return [Math.cos(a)*r+(g.x??0),g.y+(g.rise?.(k)??0),Math.sin(a)*r+(g.z??0)]}
 for(let j=0;j+1<rings.length;j++)for(let i=0;i<n;i++){const a=rings[j],b=rings[j+1],y=(a.y+b.y)/2;o.m.face([q(a,i),q(a,i+1),q(b,i+1),q(b,i)],[a.x??0,y,a.z??0],hex(i,j),.05)}
 return q
}
const caps=(o:Hall,x:number,y:number,z:number,s:number,dir:P)=>{const n=o.fine?6:4,p=(i:number,r:number,h:number):P=>[x+Math.cos(i/n*6.2832)*r*s+dir[0]*h*s,y+h*s*.8,z+Math.sin(i/n*6.2832)*r*s+dir[2]*h*s];for(let i=0;i<n;i++){o.m.face([p(i,1,.5),p(i+1,1,.5),p(0,0,1.05)],[x,y,z],0xc9a469,.05);o.m.face([p(i,1,.5),p(i+1,1,.5),p(0,.1,.42)],[x,y+s*2,z],0xe2d3ae,.03)}}
/** .88 x .65 x .88. Sawn last winter: rings, a hinge the saw left, roots that hold the slope. */
export const tree_stump=both(fine=>{
 const o=tool(fine,221),n=fine?15:7,roots=[.3,1.5,2.55,3.8,5.1],wave=(i:number)=>{const a=i/n*6.2832;return Math.max(...roots.map(r=>Math.max(0,Math.cos(a-r))**7))},rib=(i:number)=>fine?(i%2?.012:-.012):0
 const R=(k:number,f:number)=>(i:number)=>k+f*wave(i)+rib(i),top=.6
 const q=skin(o,n,fine?[{y:0,r:R(.27,.17)},{y:.1,r:R(.255,.1)},{y:.28,r:R(.24,.04)},{y:top-.02,r:R(.232,.012)}]:[{y:0,r:R(.28,.15)},{y:.17,r:R(.25,.05)},{y:top,r:R(.232,0)}],(i)=>BARK[(i*7)%4])
 // The cut: bark, sapwood, heartwood, each its own ring; the saw stopped once and came from the other side.
 const step=(i:number)=>fine&&Math.cos(i/n*6.2832-.4)<-.35?.035:0,c=(i:number,k:number):P=>{const a=q({y:top+step((i+n)%n),r:R(.232,0)},i);return [a[0]*k,a[1],a[2]*k]}
 const bands=fine?[[1,.9,BARK[1]],[.9,.62,CUTWOOD[2]],[.62,.56,CUTWOOD[1]],[.56,.3,CUTWOOD[0]],[.3,.24,0x9a7348]] as const:[[1,.88,BARK[1]]] as const
 for(let i=0;i<n;i++){for(const [a,b,h] of bands)o.m.face([c(i,a),c(i+1,a),c(i+1,b),c(i,b)],[0,0,0],h,.04);const e=bands.at(-1)![1];o.m.face([c(i,e),c(i+1,e),[0,top+.01,0]],[0,0,0],CUTWOOD[1],.04);if(fine)o.m.face([q({y:top-.02,r:R(.232,.012)},i),q({y:top-.02,r:R(.232,.012)},i+1),c(i+1,1),c(i,1)],[0,.3,0],BARK[1],.04)}
 if(fine)for(const r of roots){const d:P=[Math.cos(r),0,Math.sin(r)],w=.055,s:P=[-d[2],0,d[0]],p=(l:number,u:number,y:number):P=>[d[0]*l+s[0]*u,y,d[2]*l+s[2]*u];for(const e of [-1,1])o.m.face([p(.3,0,.16),p(.47,0,0),p(.3,e*w*1.6,0)],[0,0,0],BARK[2],.08)}
 if(fine)for(const [a,s] of [[2.0,.07],[2.3,.05]] as const)o.tuft(Math.cos(a)*.27,.16,Math.sin(a)*.27,s,MOSS[0])
 return deep(o)
})
/** Snapped by a storm long ago: hollow, mossy, with its tenants. */
export const tree_stump_2=both(fine=>{
 const o=tool(fine,226),n=fine?14:7,h=(i:number)=>[.0,-.07,-.2,-.27,-.16,-.3,-.34,-.2,-.1,-.24,-.05,.02,-.13,-.03][Math.floor(i*14/n)],wave=(i:number)=>Math.max(0,Math.cos(i/n*6.2832*4+.6))**2,R=(k:number,f:number)=>(i:number)=>k+f*wave(i)+(fine?(i%2?.012:-.012):0),top=.63
 const q=skin(o,n,fine?[{y:0,r:R(.27,.16)},{y:.1,r:R(.25,.07)},{y:.26,r:R(.235,.02)},{y:top,r:R(.21,0),rise:h}]:[{y:0,r:R(.28,.13)},{y:top,r:R(.215,0),rise:h}],(i,j)=>j===2&&i%5===1?MOSS[2]:j===1&&i%3===0?MOSS[0]:BARK[(i*5+j)%4])
 for(let i=0;i<n;i++){const a={y:top,r:R(.21,0),rise:h},b={y:top-.05,r:R(.13,0),rise:h},c={y:.2,r:()=>.08};o.m.face([q(a,i),q(a,i+1),q(b,i+1),q(b,i)],[0,0,0],0x9a7a52,.08);o.m.face([q(b,i),q(b,i+1),q(c,i+1),q(c,i)],[q(b,i)[0]*3,.4,q(b,i)[2]*3],0x4a382a,.06)}
 if(fine){for(const [a,y,s] of [[.5,.3,.075],[.85,.36,.06],[.62,.21,.05],[3.4,.24,.06]] as const)caps(o,Math.cos(a)*.25,y,Math.sin(a)*.25,s,[Math.cos(a)*.3,0,Math.sin(a)*.3]);for(const a of [1.7,4.0,5.2])o.tuft(Math.cos(a)*.29,.09,Math.sin(a)*.29,.075,o.any(MOSS))}
 return deep(o)
})
/** Along X, 1.89 x .52 x .54. */
function trunk(o:Hall,half:number,r:number,n:number,cuts:number[],dent:(x:number)=>number,ends:number){
 const wob=cuts.map(()=>[(o.rng()-.5)*.03,(o.rng()-.5)*.03]),q=(j:number,i:number,k=1):P=>{const x=cuts[j]*half,a=(i%n)/n*6.2832,R=r*dent(cuts[j])*(o.fine&&i%2?1.03:.97)*k;return [x,Math.max(0,r*.93+Math.sin(a)*R+wob[j][0]),Math.cos(a)*R+wob[j][1]]}
 for(let j=0;j+1<cuts.length;j++)for(let i=0;i<n;i++){const up=Math.sin((i+.5)/n*6.2832),x=(cuts[j]+cuts[j+1])/2*half;o.m.face([q(j,i),q(j,i+1),q(j+1,i+1),q(j+1,i)],[x,r*.9,0],up>.55&&(o.fine?o.rng()<.8:true)?MOSS[(i+j)%3]:BARK[(i*3+j)%4],.06)}
 for(const [j,s] of [[0,-1],[cuts.length-1,1]] as const)if(ends&(s<0?1:2)){const O:P=[cuts[j]*half-s,r,0],m:P=[cuts[j]*half,r*.93,0];for(let i=0;i<n;i++){const b=o.fine?[[1,.88,BARK[1]],[.88,.55,CUTWOOD[1]],[.55,.48,0xa57d50]] as const:[[1,.86,BARK[1]]] as const;for(const [x,y,h] of b)o.m.face([q(j,i,x),q(j,i+1,x),q(j,i+1,y),q(j,i,y)],O,h,.05);const e=b.at(-1)![1];o.m.face([q(j,i,e),q(j,i+1,e),m],O,CUTWOOD[1],.05)}}
 return q
}
export const fallen_log=both(fine=>{
 const o=tool(fine,231);trunk(o,.94,.245,fine?10:6,fine?[-1,-.45,.2,1]:[-1,1],x=>1-.07*x,3)
 if(fine){for(const [x,a,l] of [[-.35,1.0,.2],[.42,2.3,.17],[.1,.35,.15]] as const){const s=Math.sin(a),c=Math.cos(a),r=.24;o.tube([[x,.23+s*r*.8,c*r*.8],[x+.05,.23+s*(r+l*.45),c*(r+l*.45)]],.042,BARK[2],5);o.box(x+.02,x+.08,.23+s*(r+l*.45)-.02,.23+s*(r+l*.45)+.022,c*(r+l*.45)-.03,c*(r+l*.45)+.03,CUTWOOD[1],.05)}}
 return deep(o)
})
/** Older: one end splintered, the bark coming off, ferns' first foothold. */
export const fallen_log_2=both(fine=>{
 const o=tool(fine,236),n=fine?10:6,q=trunk(o,.94,.245,n,fine?[-1,-.55,.05,.62]:[-1,.62],x=>1-.05*x,1),j=fine?3:1
 for(let i=0;i<n;i++){const a=q(j,i),b=q(j,i+1),t=.94*(.75+.25*((i*5)%7)/6);o.m.face([a,b,[t,(a[1]+b[1])/2*.96+.01,(a[2]+b[2])/2*.9]],[.3,.23,0],BARK[i%4],.07);o.m.face([a,b,[.3,.22,0]],[-3,.22,0],0x4a382a,.05);o.m.face([a,b,[t,(a[1]+b[1])/2*.96+.01,(a[2]+b[2])/2*.9]],[(a[0]+t)/2+.02,(a[1]+b[1])/2*1.6,(a[2]+b[2])],CUTWOOD[1],.07)}
 if(fine){for(const [x,z,s] of [[-.3,.2,.07],[-.17,.23,.055],[-.42,.235,.05],[.33,-.21,.06]] as const)caps(o,x,.24,z,s,[0,0,Math.sign(z)*.4]);for(const [x,s] of [[-.7,.08],[-.1,.09],[.3,.07]] as const)o.tuft(x,.46,.02,s,o.any(MOSS))}
 return deep(o)
})
void GREY;void WOOD;void LICHEN
