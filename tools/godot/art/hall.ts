import * as T from 'three'
import {fresh,shade,type G,type P} from '../../../src/client/craft.ts'
import {Home} from '../../../src/client/village.ts'

// What the working and public buildings of the valley need beyond a house (village.ts): walls one can drive through,
// an inside to look at, towers with shingled spires, arched windows, signs. Same stones, boards and tiles, same colours.
export const GREY=[0x8f8474,0x7d7467,0x9d917e,0x716a5f,0x897b66,0x948c80],SAND=[0xb3a48a,0xa39680,0xbdae95,0x9a8c76]
export const SHINGLE=[0x6e5f50,0x5f5347,0x7a6a58,0x665a4e,0x54493f],SLATE=[0x62656b,0x6e7074,0x565a61,0x7a7b7b,0x605f61],CLAY=[0xa9553c,0x9c4c36,0xb35f44,0x914630,0xa8583f]
export const LARCH=0x85603f,BEAM=0x684a35,DARK=0x3b2a20,CREAM=0xe3d5b4,LIME=0xe6ddc8,OXIDE=0x9a3328,BARN=0x8a3e2f,PINE=0x3f5a4a,IRON=0x33322f,STEEL=0x9a9a94,BRASS=0xa8874a,GLOW=0xf3dfae,RUBBER=0x29292a,HAY=0xb79a58,PANE=0x323c46,TEAL=0x4b6f74
export const LEAF=[0x4f7a2c,0x608c36,0x44692a],BLOOM=[0xd8412f,0xe05840,0xc93628,0xe8705a],WOOD=[0xc39a66,0xb58a58,0xceaa78,0xa97d4e]
type UV=[number,number]
type Gap={t:number,u0:number,u1:number,top:number}
type Bands=ConstructorParameters<typeof Home>[0]['bands']

export class Hall extends Home{
 gaps:Gap[]=[]
 /** Walls whose stone foot lies flat, for something slides along them. */
 slim:number[]=[]
 /** A way through a wall, from the ground up to `top`. */
 cut(t:number,u0:number,u1:number,top:number){this.gaps.push({t,u0,u1,top});this.holes.push([t,u0+.04,u1-.04,-1,top-.04])}
 /** A gate high up leaves the wall under it whole. */
 gate(...a:Parameters<Home['gate']>){super.gate(...a);if(a[2]>1)this.holes.at(-1)![3]=a[2]-.2}
 /** The parts of a wall at a height that are not a way through. */
 spans(t:number,y:number):[number,number][]{
  const h=this.reach(t,y),l:[number,number][]=[];let from=-h
  for(const g of this.gaps.filter(g=>g.t===t&&g.top>y).sort((a,b)=>a.u0-b.u0)){if(g.u0>from+.01)l.push([from,g.u0]);from=Math.max(from,g.u1)}
  if(h>from+.01)l.push([from,h]);return l
 }
 wall(t:number,y0:number,y1:number,out:number|((y:number)=>number),hex:number,vary=.02){
  if(!this.gaps.some(g=>g.t===t))return super.wall(t,y0,y1,out,hex,vary)
  const e=this.o.eave,end=Math.min(y1,this.top(t,0)),cuts=[y0,...[...this.gaps.filter(g=>g.t===t).map(g=>g.top),...(this.gabled(t)?[e]:[])].filter(y=>y>y0+.001&&y<end-.001).sort((a,b)=>a-b),end]
  for(let i=0;i+1<cuts.length;i++){
   const a=cuts[i],b=cuts[i+1],A=this.reach(t,a),B=this.reach(t,b)
   for(const [l,r] of this.spans(t,a+.0005)){const L=l<=-A+.02?-B:l,R=r>=A-.02?B:r;this.plate(t,R-L>.01?[[l,a],[r,a],[R,b],[L,b]]:[[l,a],[r,a],[(L+R)/2,b]],0,0,hex,{vary,rim:false})}
  }
 }
 band(t:number,y0:number,b:Bands[number]){
  if(b.skin!=='board'||!this.gaps.some(g=>g.t===t))return super.band(t,y0,b)
  const y1=Math.min(b.to,this.top(t,0));if(y1<=y0+.02)return
  this.wall(t,y0,y1,0,DARK,.02)
  const H=this.half(t),n=Math.round(2*H/(this.fine?.235:.9)),up=(u:number)=>Math.min(y1,this.gabled(t)?this.top(t,u):this.o.eave)
  for(let i=0;i<n;i++){
   const g=this.fine?.01:0,a=-H+2*H*i/n,c=-H+2*H*(i+1)/n,o=.045+(this.fine?this.rng()*.018:0)
   const gap=this.gaps.find(q=>q.t===t&&q.u0<c-.01&&q.u1>a+.01&&q.top>y0),parts:[number,number,number][]=gap?[[a,Math.min(c,gap.u0),y0],[Math.max(a,gap.u1),c,y0],[Math.max(a,gap.u0),Math.min(c,gap.u1),gap.top]]:[[a,c,y0]]
   for(const [l,r,lo] of parts){
    if(r-l<.03)continue
    const u=l+g,v=r-g;if(up(u)<=lo+.01&&up(v)<=lo+.01)continue
    this.pane(t,[[u,lo,o],[v,lo,o],[v,Math.max(lo,up(v)),o],[u,Math.max(lo,up(u)),o]],b.hex,this.fine?.1:.04)
    if(u<0&&v>0&&up(0)>up(u)+.05&&up(0)>up(v)+.05)this.pane(t,[[u,up(u),o],[v,up(v),o],[0,up(0),o]],b.hex,.03)
   }
  }
 }
 shell(){
  if(!this.gaps.length&&!this.slim.length)return super.shell()
  const {p}=this,stone=p.stone??GREY
  for(let t=0;t<4;t++){
   const thin=this.slim.includes(t);if(p.foot>.05)this.masonry(t,0,p.foot,thin?-.02:.15,thin?-.025:.08,.33,.58,stone)
   let y=p.foot;for(const b of p.bands){this.band(t,y,b);y=b.to}
   if(p.foot>.05&&!thin)for(const [l,r] of this.spans(t,p.foot-.01)){const a=l<=-this.half(t)+.02?l-.12:l,c=r>=this.half(t)-.02?r+.12:r;this.m.face([this.at(t,a,p.foot,.12),this.at(t,c,p.foot,.12),this.at(t,c,p.foot,0),this.at(t,a,p.foot,0)],[0,-9,0],stone[2],.05)}
  }
  if(p.quoin)this.corners(0,p.stack??p.eave-.1,p.quoin,.34,.56,.36,.075)
  if(p.stack!==undefined)this.corners(p.stack,p.eave-.05,[p.trim,p.trim],.3,.3,.3,.12)
 }
 /** Boards on the inner side of the walls, `thick` within; the reveals of the ways through. */
 lining(thick:number,hex:number,foot=0,walls=[0,1,2,3]){
  for(const t of walls){
   const H=this.half(t)-thick,n=this.fine?Math.round(2*H/.32):4,up=(u:number)=>this.gabled(t)?this.top(t,u)-.14:this.o.eave-.02,far=(u:number,y:number)=>this.at(t,u,y,9)
   for(let i=0;i<n;i++){
    const a=-H+2*H*i/n,c=-H+2*H*(i+1)/n,gap=this.gaps.find(q=>q.t===t&&q.u0<c-.01&&q.u1>a+.01),parts:[number,number,number][]=gap?[[a,Math.min(c,gap.u0),foot],[Math.max(a,gap.u1),c,foot],[Math.max(a,gap.u0),Math.min(c,gap.u1),gap.top]]:[[a,c,foot]]
    for(const [l,r,lo] of parts)if(r-l>.02){const o=-thick-(this.fine?this.rng()*.015:0);this.m.face([this.at(t,l,lo,o),this.at(t,r,lo,o),this.at(t,r,up(r),o),this.at(t,l,up(l),o)],far((l+r)/2,(lo+up(l))/2),hex,this.fine?.1:.04);if(l<0&&r>0&&this.gabled(t)&&!gap)this.m.face([this.at(t,l,up(l),o),this.at(t,r,up(r),o),this.at(t,0,up(0),o)],far(0,up(0)),hex,.05)}
   }
   for(const g of this.gaps.filter(g=>g.t===t)){
    for(const [u,s] of [[g.u0,1],[g.u1,-1]] as const)this.m.face([this.at(t,u,0,.05),this.at(t,u,g.top,.05),this.at(t,u,g.top,-thick),this.at(t,u,0,-thick)],this.at(t,u-s,1,0),BEAM,.05)
    this.m.face([this.at(t,g.u0,g.top,.05),this.at(t,g.u1,g.top,.05),this.at(t,g.u1,g.top,-thick),this.at(t,g.u0,g.top,-thick)],this.at(t,(g.u0+g.u1)/2,g.top+1,0),BEAM,.05)
   }
  }
 }
 /** Faces drawn by `f` are panes: dark by day, lit in the evening. `id` above 1.45: a lamp that burns all night. */
 glass(f:()=>void,id=this.rng()*.99){const m=this.m,at=m.own.length;f();for(let i=at;i<m.own.length;i+=2)m.own[i]=2+id}
 /** Upright corner boards. */
 edges(hex:number,y0:number,w=.22,out=.075){for(let t=0;t<4;t++)for(const s of [-1,1]){const y1=this.p.eave-.02;this.rect(t,s*(this.half(t)-w/2+out*.9),(y0+y1)/2,w,y1-y0,.0,out,hex,.05)}}
 /** Window with a round head in a dressed-stone frame. */
 lancet(t:number,u:number,y:number,w:number,h:number,hex=SAND,bars=true){ // y: its sill
  const o=this.skin(y+h/2),fine=this.fine,n=fine?8:4,r=w/2,top=y+h-r,arc=(R:number,i:number):UV=>{const a=Math.PI*(1-i/n);return [u+Math.cos(a)*R,top+Math.sin(a)*R]}
  this.holes.push([t,u-r-.16,u+r+.16,y-.16,y+h+.16])
  const body:UV[]=[[u-r,y],[u+r,y],...Array.from({length:n+1},(_,i)=>arc(r,n-i))];this.glass(()=>this.plate(t,body,o+.01,o+.015,PANE,{vary:.08,rim:false}))
  const s=.17,rows=fine?Math.max(2,Math.round((top-y)/.34)):1
  for(const e of [-1,1])for(let i=0;i<rows;i++){const a=y+(top-y)*i/rows+.006,b=y+(top-y)*(i+1)/rows-.006,q=s*(fine?.85+.32*((i+(e>0?1:0))%2):1);this.rect(t,u+e*(r+q/2),(a+b)/2,q,b-a,o,o+.08,this.any(hex),.06)}
  const N=fine?7:4;for(let i=0;i<N;i++){const p=(f:number,R:number):UV=>{const a=Math.PI*(1-f);return [u+Math.cos(a)*R,top+Math.sin(a)*R]},k=i===N>>1&&fine?.06:0;this.plate(t,[p((i+1)/N-.006,r),p((i+1)/N-.006,r+s+k),p(i/N+.006,r+s+k),p(i/N+.006,r)],o,o+.08+k*.5,this.any(hex))}
  this.rect(t,u,y-.07,w+.5,.14,o,o+.16,hex[0],.05)
  if(bars&&fine){this.flat(t,u,y+h/2,.035,h,o+.045,IRON);for(let i=1;i<=Math.floor((h-r*.4)/.34);i++)this.flat(t,u,y+i*.34,w,.026,o+.045,IRON)}
 }
 /** Four or eight shingled sides up to a point; the lowest courses flare out. */
 spire(x:number,z:number,y0:number,r:number,h:number,n:number,kind:'shingle'|'slate'|'flat',tones:number[],flare=.22){
  const out=(f:number)=>r*f+(f>.86?flare*((f-.86)/.14)**1.6:0),turn=n===4?0:Math.PI/n
  for(let i=0;i<n;i++){
   const a=turn+i*2*Math.PI/n,N=[Math.sin(a),Math.cos(a)],S=[Math.cos(a),-Math.sin(a)],k=Math.tan(Math.PI/n),l=Math.hypot(r,h),up=[h/l,r/l]
   // In two storeys, so the widths of the courses follow the flare.
   for(const [f0,f1] of [[0,.86],[.86,1]] as const)this.lay((f,u,q)=>{const g=f0+(f1-f0)*f,R=out(g)+q*up[0];return [x+N[0]*R+S[0]*u,y0+h*(1-g)+q*up[1],z+N[1]*R+S[1]*u]},l*(f1-f0),Math.max(.01,out(f0)*k),out(f1)*k,kind,tones)
   this.m.face([[x+N[0]*out(1)-S[0]*out(1)*k,y0-.03,z+N[1]*out(1)-S[1]*out(1)*k],[x+N[0]*out(1)+S[0]*out(1)*k,y0-.03,z+N[1]*out(1)+S[1]*out(1)*k],[x,y0-.03,z]],[x,y0+5,z],DARK,.03)
   // Hips.
   const e=(f:number):P=>{const R=(out(f)+.03)/Math.cos(Math.PI/n),b=a+Math.PI/n;return [x+Math.sin(b)*R,y0+h*(1-f)+.03,z+Math.cos(b)*R]};this.tube([e(.02),e(.5),e(.86),e(1)],.05,tones[2],5)
  }
 }
 /** A round plate with a rim, facing `n`; what is on it is drawn by `mark(place, out)`. */
 roundel(c:P,n:P,r:number,hex:number,rim:number,mark?:(q:(a:number,b:number,o?:number)=>P,O:P)=>void){
  const N=this.fine?18:9,S:P=[n[2],0,-n[0]],m=this.m
  for(const s of [1,-1]){
   const q=(a:number,b:number,o=0):P=>[c[0]+S[0]*a*s+n[0]*o*s,c[1]+b,c[2]+S[2]*a*s+n[2]*o*s],O=q(0,0,-1),ring=(i:number,R:number,o:number)=>q(Math.cos(i/N*6.2832)*R,Math.sin(i/N*6.2832)*R,o)
   for(let i=0;i<N;i++){m.face([ring(i,r*.88,.035),ring(i+1,r*.88,.035),q(0,0,.035)],O,hex,.03);m.face([ring(i,r*.88,.035),ring(i+1,r*.88,.035),ring(i+1,r,.06),ring(i,r,.06)],O,rim,.04);if(s>0)m.face([ring(i,r,.06),ring(i+1,r,.06),ring(i+1,r,-.06),ring(i,r,-.06)],c,LARCH,.05)}
   mark?.(q,O)
  }
 }
 /** Sawn boards stacked with laths between them, along Z' (turned with `along`). */
 boards(x0:number,x1:number,y0:number,z0:number,z1:number,rows:number,hex=WOOD){
  if(!this.fine){this.box(x0,x1,y0,y0+rows*.075,z0,z1,hex[1],.05);return}
  const n=Math.max(1,Math.round((z1-z0)/.2));for(let r=0;r<rows;r++)for(let i=0;i<n;i++){const a=z0+(z1-z0)*i/n,e=this.jog(.1);this.box(x0+e,x1+e,y0+r*.075,y0+r*.075+.045,a+.008,a+(z1-z0)/n-.008,this.any(hex),.07)}
  for(let r=1;r<rows;r++)for(const f of [.08,.5,.92]){const x=x0+(x1-x0)*f;this.box(x-.025,x+.025,y0+r*.075-.03,y0+r*.075,z0,z1,hex[3],.06,false)}
 }
 /** A log lying along X. */
 log(x0:number,x1:number,y:number,z:number,r:number,bark=0x5b4636){
  const n=this.fine?9:5,q=(x:number,i:number,R=r):P=>{const a=i/n*6.2832;return [x,y+Math.sin(a)*R,z+Math.cos(a)*R]}
  for(let i=0;i<n;i++){const m=(x0+x1)/2;for(const [a,b] of this.fine?[[x0,m],[m,x1]]:[[x0,x1]])this.m.face([q(a,i),q(a,i+1),q(b,i+1),q(b,i)],[(a+b)/2,y,z],bark,.12)
   for(const [x,s] of [[x0,1],[x1,-1]] as const){this.m.face([q(x,i),q(x,i+1),[x,y,z]],[x+s,y,z],WOOD[0],.05);if(this.fine)this.m.face([q(x-s*.004,i,r*.45),q(x-s*.004,i+1,r*.45),[x-s*.004,y,z]],[x+s,y,z],WOOD[3],.05)}}
 }
 bale(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number){this.box(x0+.02,x1-.02,y0,y1-.015,z0+.02,z1-.02,HAY,.1);if(this.fine)for(const f of [.25,.75]){const a=x1-x0>z1-z0,x=x0+(x1-x0)*f,z=z0+(z1-z0)*f;a?this.box(x-.012,x+.012,y0,y1-.005,z0+.01,z1-.01,0x7c6334,.03):this.box(x0+.01,x1-.01,y0,y1-.005,z-.012,z+.012,0x7c6334,.03)}}
 crate(x:number,y:number,z:number,w:number,d:number,h:number,fill?:number[],tilt=0){
  this.box(x-w/2,x+w/2,y,y+h*.55,z-d/2,z+d/2,WOOD[1],.08);if(!this.fine){if(fill)this.box(x-w*.46,x+w*.46,y+h*.5,y+h*.9,z-d*.46,z+d*.46,fill[0],.1);return}
  for(const s of [-1,1]){this.box(x-w/2,x+w/2,y+h*.62,y+h,z+s*(d/2-.012)-.012,z+s*(d/2-.012)+.012,WOOD[2],.08);this.box(x+s*(w/2-.012)-.012,x+s*(w/2-.012)+.012,y+h*.62,y+h,z-d/2,z+d/2,WOOD[2],.08)}
  if(fill){const nx=Math.round(w/.12),nz=Math.round(d/.12);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)this.tuft(x-w/2+w*(i+.5)/nx,y+h*.92+this.jog(.02),z-d/2+d*(j+.5)/nz,.075,this.any(fill))}
  void tilt
 }
 done(){return [this.m.done()]}
}
/** A building made with its ridge from front to back, turned so that the ridge runs along the road: wall 1 is the front, u to the right. */
export const across=(g:G)=>g.rotateY(-Math.PI/2)
/** Near and far body of a model, with the soft dark of its corners. */
export const both=(f:(fine:boolean)=>G[])=>()=>[true,false].map(fine=>{fresh();const g=f(fine);shade(g);return g})
void T
