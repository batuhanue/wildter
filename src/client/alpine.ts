import {Mold,type G,type P} from './craft.ts'
import {seedRandom} from '../world.ts'

// Mountain houses of the grown towns (villages.ts): a plastered ground floor on field stone, squared logs above it, a wide
// tiled roof on carved purlins, balconies full of geraniums. Built course by course with one shade each, so no texture is
// needed, and twice: once with everything, once for beyond fifty metres with the same outline and the same colours.
const LIME=0xe4dccb,CREAM=0xe0cfa9,STONE=[0x9b9484,0x8a8373,0xada491,0x7e776a],LARCH=0x8a5b37,DARK=0x5c3f2b,HONEY=0xa4713f,SILVER=0x8b8172
const TILE=0xa4523a,RUST=0x8b4a36,SHINGLE=0x6d6056,SLATE=0x565a60,FRAME=0xeee8da,GLASS=0x2b3a42,LEAF=[0x55702f,0x67813a,0x4a6530]
const BLOOM=[0xc8322f,0xd9473d,0xe07a8f,0xc8322f,0xefe7e2]
const GREEN=0x496a4c,RED=0x8f3a2f,TEAL=0x49707a

type Roof={rise:number,eave:number,gable:number,hex:number,hip?:number,/** Ridge from side to side instead of front to back. */across?:boolean,stones?:boolean}
type House={w:number,d:number,/** Top of the plastered part. */lime:number,eave:number,roof:Roof,wood?:number,plaster?:number,plinth?:number}

export class Builder{
 m=new Mold();rng:()=>number;o:House;fine:boolean
 constructor(o:House,fine:boolean,seed:number){this.o=o;this.fine=fine;this.rng=seedRandom(seed)}
 /** A point on a wall. t: 0 front (+Z), 1 right, 2 back, 3 left; u along it, `out` away from the house. */
 at(t:number,u:number,y:number,out=0):P{const {w,d}=this.o,o=(t%2?w:d)/2+out;return t===0?[u,y,o]:t===1?[o,y,-u]:t===2?[-u,y,-o]:[-o,y,u]}
 half(t:number){return (t%2?this.o.d:this.o.w)/2}
 gabled(t:number){const r=this.o.roof;return !r.hip&&(t%2===1)===!!r.across}
 top(t:number,u:number){const {eave,roof}=this.o;return this.gabled(t)?eave+roof.rise*(1-Math.abs(u)/this.half(t)):eave}
 /** One face on a wall, corners as [u, y, out]. */
 pane(t:number,c:[number,number,number][],hex:number,vary=.05){const p=c.map(q=>this.at(t,...q));this.m.face(p,this.inner(t,c[0][1]),hex,vary)}
 inner(t:number,y:number):P{return [0,y,0]}
 flat(t:number,u:number,y:number,w:number,h:number,out:number,hex:number,vary=.04){this.pane(t,[[u-w/2,y-h/2,out],[u+w/2,y-h/2,out],[u+w/2,y+h/2,out],[u-w/2,y+h/2,out]],hex,vary)}
 box(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,hex:number,vary=.05,lid=true){
  const O:P=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],m=this.m,q=(a:P,b:P,c:P,d:P,v=vary)=>m.face([a,b,c,d],O,hex,v)
  q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);q([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]);q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);q([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0])
  if(lid){q([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]);q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1])}
 }
 /** A box on a wall: centre u, y; w along, h up, from `a` to `b` away from it. */
 slab(t:number,u:number,y:number,w:number,h:number,a:number,b:number,hex:number,vary=.05){
  const p=this.at(t,u-w/2,y-h/2,a),q=this.at(t,u+w/2,y+h/2,b);this.box(Math.min(p[0],q[0]),Math.max(p[0],q[0]),p[1],q[1],Math.min(p[2],q[2]),Math.max(p[2],q[2]),hex,vary)
 }
 beam(a:P,b:P,s:number,hex:number){
  const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),n=d.map(v=>v/l),e=Math.abs(n[1])>.9?[1,0,0]:[0,1,0]
  let r=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]];const k=Math.hypot(...r);r=r.map(v=>v/k)
  const f=[n[1]*r[2]-n[2]*r[1],n[2]*r[0]-n[0]*r[2],n[0]*r[1]-n[1]*r[0]],c=(o:P,i:number,j:number):P=>[o[0]+(r[0]*i+f[0]*j)*s/2,o[1]+(r[1]*i+f[1]*j)*s/2,o[2]+(r[2]*i+f[2]*j)*s/2],O:P=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],q=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let i=0;i<4;i++){const [x,y]=q[i],[z,w]=q[(i+1)%4];this.m.face([c(a,x,y),c(a,z,w),c(b,z,w),c(b,x,y)],O,hex,.05)}
  this.m.face(q.map(([x,y])=>c(a,x,y)),O,hex,.05,.15);this.m.face(q.map(([x,y])=>c(b,x,y)),O,hex,.05,.15)
 }
 /** A cushion of leaves or flowers. */
 tuft(x:number,y:number,z:number,r:number,hex:number){
  const m=this.m,k=()=>r*(.75+.5*this.rng()),top:P=[x,y+k()*.9,z],O:P=[x,y,z],n=4,a=this.rng()*3,ring=Array.from({length:n},(_,i):P=>[x+Math.cos(a+i*6.283/n)*k(),y+(this.rng()-.5)*r*.4,z+Math.sin(a+i*6.283/n)*k()]),low:P=[x,y-k()*.7,z]
  for(let i=0;i<n;i++){const b=ring[(i+1)%n];m.face([ring[i],b,top],O,hex,.12);m.face([ring[i],b,low],O,hex,.14)}
 }
 flowers(a:P,b:P,seed=0){
  const l=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(2,Math.round(l/(this.fine?.2:.6))),s=this.fine?1:2.1
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,y=a[1]
   if(this.fine||i%2)this.tuft(x,y-.02,z,.13*s,LEAF[Math.floor(this.rng()*3)])
   this.tuft(x+(this.rng()-.5)*.08,y+.1-.16*this.rng()*this.rng(),z+(this.rng()-.5)*.08,.1*s,BLOOM[(Math.floor(this.rng()*2.4)+seed)%5])
  }
 }
 walls(){
  const {o,fine,m}=this,plaster=o.plaster??LIME,wood=o.wood??LARCH,foot=o.plinth??.55
  for(let t=0;t<4;t++){
   const H=this.half(t)
   // Field stone at the foot, course on course.
   const rows=fine?Math.max(1,Math.round(foot/.28)):1
   for(let r=0;r<rows;r++)for(let u=-H-.05;u<H+.04;){const w=Math.min(H+.05-u,fine?.36+this.rng()*.42:2.2),y=r*foot/rows;this.pane(t,[[u,y,.07+this.rng()*.03],[u+w,y,.07],[u+w,y+foot/rows,.05],[u,y+foot/rows,.05]],STONE[Math.floor(this.rng()*4)],.08);u+=w}
   // Lime wash: a shade darker where the rain splashes.
   const levels=[foot,foot+.35,foot+1.1,o.lime].filter((y,i,a)=>y<=o.lime&&(!i||y>a[i-1]))
   if(levels[levels.length-1]<o.lime)levels.push(o.lime)
   for(let i=0;i<levels.length-1;i++){
    const a=levels[i],b=levels[i+1],n=fine?Math.max(2,Math.round(H*2/2.2)):1,hex=i===0?0xc9bda6:i===1?0xd8cdb8:plaster,own=plaster===LIME||i>1?hex:plaster
    for(let k=0;k<n;k++)this.pane(t,[[-H+k*2*H/n,a,0],[-H+(k+1)*2*H/n,a,0],[-H+(k+1)*2*H/n,b,0],[-H+k*2*H/n,b,0]],own,.018)
   }
   if(this.gabled(t)&&o.lime>=o.eave)this.pane(t,[[-H,o.eave,0],[H,o.eave,0],[0,o.eave+o.roof.rise,0]],plaster,.02)
   if(o.lime>=o.eave&&!this.gabled(t))continue
   // Squared logs, each leaning out over the one below it.
   const from=o.lime,to=this.gabled(t)?o.eave+o.roof.rise:o.eave,step=fine?.255:.51
   if(o.lime>o.eave)continue
   for(let y=from;y<to-.04;y+=step){
    const y1=Math.min(to,y+step),reach=(v:number)=>v<=o.eave?H:H*(to-v)/(to-o.eave),a=reach(y),b=reach(y1),cut=[-1,1]
    if(fine&&a>1.6)cut.splice(1,0,(this.rng()-.5)*1.1)
    for(let k=0;k<cut.length-1;k++){
     const l0=cut[k],l1=cut[k+1],A=l0===-1?-a:l0*b,B=l1===1?a:l1*b,C=l1===1?b:l1*b,D=l0===-1?-b:l0*b,tone=y<from+.5?DARK:wood
     this.pane(t,[[A,y,.075],[B,y,.075],[C,y1,.03],[D,y1,.03]],tone===DARK?0x7a5033:tone,fine?.11:.05)
    }
    if(fine)this.m.face([this.at(t,-a,y,.075),this.at(t,a,y,.075),this.at(t,a,y,.02),this.at(t,-a,y,.02)],[0,y+9,0],DARK,.05)
   }
   // Where the logs cross at the corners their ends stand out.
   if(fine&&o.lime<o.eave-1)for(const s of [-1,1])for(let y=from+(t%2)*.255;y<o.eave-.2;y+=.51)this.slab(t,s*(H+.12),y+.125,.26,.2,-.2,.05,wood,.12)
  }
  void m
 }
 /** One slope of the roof, laid in rows from the ridge down; t is the way it faces. */
 slope(t:number,i0:number,i1:number,a0:number,a1:number,y0:number,y1:number){
  const {roof}=this.o,l=Math.hypot(i1-i0,y0-y1),R=this.fine?Math.round(l/.36):Math.max(3,Math.round(l/1.1)),half=(t%2?this.o.w:this.o.d)/2
  const p=(f:number,u:number,up:number):P=>this.at(t,u,y0+(y1-y0)*f+up,i0+(i1-i0)*f-half)
  for(let r=0;r<R;r++){
   const f0=r/R,f1=(r+1)/R,h0=a0+(a1-a0)*f0,h1=a0+(a1-a0)*f1,n=Math.max(1,Math.round(h1*2/(this.fine?.66:2))),warm=(this.rng()-.5)*.04,O=[0,y1-3,0] as P
   for(let c=0;c<n;c++){
    const u0=-1+2*c/n,u1=-1+2*(c+1)/n,k=this.rng(),hex=roof.hex===TILE?k<.07?RUST:k>.95?0xb7684a:TILE:k<.09?0x7d7164:k>.93?0x5f534a:roof.hex
    this.m.face([p(f0,u0*h0,.02),p(f0,u1*h0,.02),p(f1,u1*h1,.075),p(f1,u0*h1,.075)],O,hex,.09+warm)
   }
   if(this.fine)this.m.face([p(f1,-h1,.075),p(f1,h1,.075),p(f1,h1,.0),p(f1,-h1,.0)],[0,p(f1,0,0)[1],0],DARK,.03)
  }
  // The boarded underside.
  this.m.face([p(0,-a0,-.13),p(0,a0,-.13),p(1,a1,-.13),p(1,-a1,-.13)],[p(1,0,0)[0],y0+6,p(1,0,0)[2]],roof.hip?0xb9a88b:0x74502f,.03)
  // Gutter board.
  this.m.face([p(1,-a1,.0),p(1,a1,.0),p(1,a1,-.17),p(1,-a1,-.17)],[0,p(1,0,0)[1],0],DARK,.05)
 }
 roof(){
  const {o,fine}=this,r=o.roof,sides=r.across?[0,2]:[1,3],half=(r.across?o.d:o.w)/2,long=(r.across?o.w:o.d)/2+r.gable,k=r.rise/half,yr=o.eave+r.rise+.14,ye=o.eave-k*r.eave+.14
  if(r.hip!==undefined){
   const ends=r.across?[1,3]:[0,2],L=(r.across?o.w:o.d)/2+r.eave,H=half+r.eave
   for(const t of sides)this.slope(t,0,H,Math.max(.01,L-H*r.hip),L,yr,ye)
   for(const t of ends)this.slope(t,L-H*r.hip,L,.01,H,yr,ye)
   return
  }
  for(const t of sides)this.slope(t,0,half+r.eave,long,long,yr,ye)
  // Barge boards, the ridge, and the purlins that carry the overhang.
  for(const e of r.across?[1,3]:[0,2])for(const s of [-1,1]){
   const h=this.half(e),a=this.at(e,0,yr-.05,r.gable-.03),b=this.at(e,s*(h+r.eave),ye-.05,r.gable-.03),c=(q:P,y:number):P=>[q[0],q[1]+y,q[2]],O=this.at(e,s*h/2,(yr+ye)/2,-3),back=this.at(e,s*h/2,(yr+ye)/2,9)
   this.m.face([c(a,.12),c(b,.12),c(b,-.2),c(a,-.2)],O,LARCH,.06);this.m.face([c(a,.12),c(b,.12),c(b,-.2),c(a,-.2)],back,DARK,.06)
  }
  const [cap,cap2]=r.across?[this.at(1,0,yr+.06,r.gable),this.at(3,0,yr+.06,r.gable)]:[this.at(0,0,yr+.06,r.gable),this.at(2,0,yr+.06,r.gable)];this.beam(cap,cap2,.2,r.hex)
  for(const e of r.across?[1,3]:[0,2])for(const s of fine?[-1,-.5,0,.5,1]:[-1,0,1]){const h=this.half(e),y=o.eave+r.rise*(1-Math.abs(s))-.1;this.slab(e,s*(h-.12),y,.2,.24,-.1,r.gable-.16,DARK,.08);if(fine&&s&&r.gable>.8)this.beam(this.at(e,s*(h-.12),y-.75,.04),this.at(e,s*(h-.12),y-.08,r.gable*.6),.13,DARK)}
  if(r.stones)for(const t of sides)for(let i=0;i<(fine?9:5);i++){const f=.25+.7*this.rng(),u=(this.rng()-.5)*long*1.8,q=this.at(t,u,yr+(ye-yr)*f+.16,(half+r.eave)*f-(t%2?o.w:o.d)/2);this.tuft(q[0],q[1],q[2],.22,STONE[i%4])}
 }
 window(t:number,u:number,y:number,w=.95,h=1.2,x:{shut?:number,box?:boolean,out?:number}={}){
  const o=x.out??(y>this.o.lime?.08:0),m=this.m
  // Glass keeps its own number in the uv channel: the shader lights some of them at night.
  const mark=m.own.length;this.flat(t,u,y,w,h,o+.02,GLASS,.12);const id=2+this.rng()*.99;for(let i=mark;i<m.own.length;i+=2)m.own[i]=id
  const F=.09;for(const s of [-1,1]){this.flat(t,u+s*(w/2+F/2),y,F,h+F*2,o+.055,FRAME,.03);this.flat(t,u,y+s*(h/2+F/2),w,F,o+.055,FRAME,.03)}
  this.flat(t,u,y,.055,h,o+.05,FRAME,.02);if(this.fine)for(const k of [-.17,.17])this.flat(t,u,y+k*h,w,.035,o+.045,FRAME,.02)
  if(x.shut!==undefined)for(const s of [-1,1]){
   const q=u+s*(w/2+F+w*.27)
   if(!this.fine){this.flat(t,q,y,w*.5,h+.1,o+.05,x.shut,.06);continue}
   this.slab(t,q,y,w*.5,h+.12,o,o+.055,x.shut,.06);for(const k of [-.3,.3])this.flat(t,q,y+k*h,w*.42,.07,o+.062,x.shut===RED?0xa85343:0x6d8c69,.04)
  }
  if(this.fine)this.slab(t,u,y-h/2-F-.03,w+.3,.06,o,o+.17,x.box?DARK:FRAME,.04)
  if(x.box){this.slab(t,u,y-h/2-.02,w+.1,.17,o+.08,o+.27,DARK,.08);this.flowers(this.at(t,u-w/2,y-h/2+.1,o+.19),this.at(t,u+w/2,y-h/2+.1,o+.19),t)}
 }
 door(t:number,u:number,y0:number,w=1.05,h=2.1,hex=0x6d4527,surround=0xa79d8a){
  const y=y0+h/2;this.flat(t,u,y,w,h,.03,hex,.05)
  for(const s of [-1,1])this.slab(t,u+s*(w/2+.09),y,.18,h,0,.1,surround,.06);this.slab(t,u,y0+h+.1,w+.42,.2,0,.12,surround,.06)
  if(this.fine){for(const k of [-.3,0,.3])this.flat(t,u+k*w,y,.03,h-.1,.04,DARK,.02);this.flat(t,u,y+h*.27,w*.42,.42,.045,GLASS,.05);this.flat(t,u+w*.38,y-.06,.06,.16,.06,0x2e2c28)}
  this.slab(t,u,y0-.09,w+.7,.18,0,.55,STONE[2],.08);if(y0>.35)this.slab(t,u,y0-.29,w+1.1,.22,0,.95,STONE[0],.08)
 }
 balcony(t:number,y:number,u0:number,u1:number,deep=1.15,hex=HONEY){
  const w=u1-u0,mid=(u0+u1)/2;this.slab(t,mid,y-.08,w,.15,0,deep,DARK,.08)
  for(let u=u0+.25,n=Math.max(1,Math.round((w-.5)/1.7)),i=0;i<=n;i++){const q=u+i*(w-.5)/n;this.slab(t,q,y-.24,.15,.18,-.05,deep-.08,DARK,.08);if(this.fine)this.beam(this.at(t,q,y-1,.05),this.at(t,q,y-.28,deep*.66),.12,DARK)}
  const rail=(a:P,b:P)=>{
   const l=Math.hypot(b[0]-a[0],b[2]-a[2]),n=this.fine?Math.round(l/.19):1,dx=(b[0]-a[0])/l,dz=(b[2]-a[2])/l,O:P=[0,y,0]
   const board=(s0:number,s1:number,lo:number,hi:number,vary:number,tone:number)=>{const q=(s:number,h:number):P=>[a[0]+dx*s,y+h,a[2]+dz*s];for(const o of [O,[q(s0,0)[0]*2,y,q(s0,0)[2]*2] as P])this.m.face([q(s0,lo),q(s1,lo),q(s1,hi),q(s0,hi)],o,tone,vary)}
   if(this.fine)for(let i=0;i<n;i++){const s=i*l/n;board(s+.018,s+l/n-.018,.1,.92,.1,hex)}else board(0,l,.1,.92,.03,hex)
   this.beam([a[0],y+.97,a[2]],[b[0],y+.97,b[2]],.11,LARCH);if(this.fine)this.beam([a[0],y+.13,a[2]],[b[0],y+.13,b[2]],.08,LARCH)
  }
  const A=this.at(t,u0+.05,0,deep-.06),B=this.at(t,u1-.05,0,deep-.06);rail(A,B);rail(this.at(t,u0+.05,0,.05),A);rail(this.at(t,u1-.05,0,.05),B)
  const f0=this.at(t,u0+.2,y+.93,deep+.08),f1=this.at(t,u1-.2,y+.93,deep+.08);this.slab(t,mid,y+.84,w-.3,.17,deep-.02,deep+.19,DARK,.08);this.flowers(f0,f1,Math.round(y))
 }
 chimney(x:number,z:number,y0:number,y1:number,s=.62){
  this.box(x-s/2,x+s/2,y0,y1,z-s/2,z+s/2,0xd3c8b3,.05);this.box(x-s/2-.09,x+s/2+.09,y1,y1+.1,z-s/2-.09,z+s/2+.09,STONE[1],.06)
  for(const i of [-1,1])this.box(x+i*s*.36-.05,x+i*s*.36+.05,y1+.1,y1+.32,z-s/2,z+s/2,STONE[0],.06);this.box(x-s/2-.06,x+s/2+.06,y1+.32,y1+.4,z-s/2-.06,z+s/2+.06,STONE[3],.06)
 }
 /** Split wood stacked under the eaves. */
 logs(t:number,u:number,w:number,h:number){
  const END=[0xc39a66,0xb58a58,0xceaa78,0xa97d4e]
  if(!this.fine){this.slab(t,u,h/2+.12,w,h,.08,.5,END[1],.05);return}
  this.slab(t,u,h/2+.12,w,h,.08,.46,DARK,.05)
  for(let r=0,y=.2;y<h+.05;y+=.15,r++)for(let q=-w/2+.09+(r%2)*.08;q<w/2-.05;q+=.165){const a=this.rng()*2,R=.08*(.85+.3*this.rng()),out=.47+this.rng()*.05,p=Array.from({length:5},(_,i)=>[q+u+Math.cos(a+i*1.2566)*R,y+Math.sin(a+i*1.2566)*R,out] as [number,number,number]),hex=END[Math.floor(this.rng()*4)];this.pane(t,p.slice(0,4),hex,.08);this.pane(t,[p[0],p[3],p[4]],hex,.08)}
 }
 bench(t:number,u:number,w=1.7){this.slab(t,u,.46,w,.07,.12,.52,HONEY,.08);this.slab(t,u,.8,w,.2,.08,.13,HONEY,.08);for(const s of [-1,1])this.slab(t,u+s*w*.4,.22,.1,.42,.16,.48,LARCH,.06)}
 done(){return [this.m.done()]}
}
type Make=(b:Builder)=>void
const make=(o:House,seed:number,more:Make)=>():G[][]=>[true,false].map(fine=>{const b=new Builder(o,fine,seed);b.walls();b.roof();more(b);return b.done()})
/** A round tower with a pointed roof. */
function turret(b:Builder,x:number,z:number,r:number,h:number,spire:number,hex:number){
 const n=b.fine?14:10,p=(i:number,R:number,y:number):P=>[x+Math.cos(i*6.283/n)*R,y,z+Math.sin(i*6.283/n)*R]
 const ys=[0,.7,1.4,h];for(let k=0;k<3;k++)for(let i=0;i<n;i++)b.m.face([p(i,r+(k?0:.08),ys[k]),p(i+1,r+(k?0:.08),ys[k]),p(i+1,r+(k?0:.08),ys[k+1]),p(i,r+(k?0:.08),ys[k+1])],[x,ys[k],z],k===0?STONE[i%4]:k===1?0xd8cdb8:LIME,k?.02:.07)
 const R=b.fine?9:4;for(let k=0;k<R;k++){const f0=k/R,f1=(k+1)/R,w=(f:number)=>(r+.45)*(1-f)*(1+.16*Math.sin(f*3.14)*(f<.5?-1:-.6)),y=(f:number)=>h+spire*f;for(let i=0;i<n;i++)b.m.face([p(i,w(f0)+.03,y(f0)),p(i+1,w(f0)+.03,y(f0)),p(i+1,Math.max(.01,w(f1)),y(f1)+.03),p(i,Math.max(.01,w(f1)),y(f1)+.03)],[x,y(f0),z],hex,.1)}
 for(let i=0;i<n;i++)b.m.face([p(i,r+.48,h),p(i+1,r+.48,h),p(i+1,r-.02,h),p(i,r-.02,h)],[x,h+9,z],0xb9a88b,.03)
 b.beam([x,h+spire-.1,z],[x,h+spire+.8,z],.06,0x3b3a36)
}

export const alpine:Record<string,()=>G[][]>={
 // What one steers by from across the lake: the old customs house with its round tower.
 manor:make({w:13,d:9.6,lime:7.6,eave:7.6,plinth:1,roof:{rise:4.2,eave:.75,gable:.75,hex:TILE,hip:.62,across:true}},17,b=>{
  b.door(0,1,.95,1.6,2.6,0x4f3524);for(const u of [-3.4,-1.4,3.4,5.2])b.window(0,u,2.6,.95,1.6,{shut:RED})
  for(const u of [-3.4,-1.2,1,3.2,5.2])b.window(0,u,5.75,.95,1.6,{shut:RED,box:true})
  for(const t of [1,3])for(const u of [-3.2,-1,1.2,3.2]){b.window(t,u,2.6,.95,1.5,{shut:RED});b.window(t,u,5.75,.95,1.5,{shut:RED})}
  for(const u of [-4.6,-1.6,1.6,4.6]){b.window(2,u,2.6,.95,1.5);b.window(2,u,5.75,.95,1.5,{shut:RED})}
  turret(b,-6.1,4.4,2.05,10.2,5.6,TILE)
  for(const y of [3,6,8.9])for(let i=0;i<3;i++){const a=1.57+(i-.6)*.95,x=-6.1+Math.cos(a)*2.09,z=4.4+Math.sin(a)*2.09,c=-Math.sin(a),s=Math.cos(a),q=(u:number,v:number):P=>[x+c*u+Math.cos(a)*.02,y+v,z+s*u+Math.sin(a)*.02],k=b.m.own.length;b.m.face([q(-.36,-.6),q(.36,-.6),q(.36,.6),q(-.36,.6)],[-6.1,y,4.4],GLASS,.1);for(let j=k;j<b.m.own.length;j+=2)b.m.own[j]=2.1+.3*i
   for(const e of [-1,1])b.m.face([q(e*.36,-.66),q(e*.45,-.66),q(e*.45,.66),q(e*.36,.66)],[-6.1,y,4.4],FRAME,.02)}
  b.chimney(2.4,-1,9.4,12.7,.8);b.chimney(-1.9,1,9.6,12.5,.8)
 }),
 // Village chapel: lime-white, a slim tower with a clock and a needle of a spire.
 chapel:make({w:6.4,d:9.4,lime:4.5,eave:4.5,plinth:.7,roof:{rise:3.5,eave:.45,gable:.35,hex:SLATE}},18,b=>{
  for(const t of [1,3])for(const u of [-2.9,0,2.9])b.window(t,u,2.6,.75,1.9)
  const z=5.1,w=1.55,h=10.4
  b.box(-w,w,.8,h,z-w,z+w,LIME,.02);b.box(-w-.1,w+.1,0,.85,z-w-.1,z+w+.1,STONE[2],.06);b.box(-w-.08,w+.08,7.3,7.5,z-w-.08,z+w+.08,0xb9ad97,.04);b.box(-w-.16,w+.16,h-.06,h+.16,z-w-.16,z+w+.16,0xb9ad97,.04)
  const R=b.fine?10:4;for(let k=0;k<R;k++){const f0=k/R,f1=(k+1)/R,r=(f:number)=>(w+.22)*(1-f)*(1-.35*Math.sin(f*3.14)),y=(f:number)=>h+.15+6.4*f;for(let i=0;i<8;i++){const p=(j:number,f:number):P=>{const a=(j+.5)*.7854,s=f<.12?1.08:1;return [Math.cos(a)*r(f)*s*1.06,y(f),z+Math.sin(a)*r(f)*s*1.06]};b.m.face([p(i,f0),p(i+1,f0),p(i+1,f1),p(i,f1)],[0,y(f0),z],SLATE,.1)}}
  b.beam([0,h+6.3,z],[0,h+7.6,z],.07,0x3b3a36);b.beam([-.32,h+7.15,z],[.32,h+7.15,z],.07,0x3b3a36)
  const off=z+w-b.o.d/2
  b.door(0,0,.5,1.25,2.4,0x5a3a22);for(const y of [4.4])b.window(0,0,y,.7,1.5,{out:off})
  // The front of the tower stands forward of the wall the other parts measure from.
  b.flat(0,0,1.75,1.3,2.5,off+.03,0x5a3a22,.04);for(const s of [-1,1])b.slab(0,s*.75,1.75,.2,2.6,off,off+.1,0xa79d8a,.05);b.slab(0,0,3.1,1.8,.22,off,off+.14,0xa79d8a,.05);b.slab(0,0,.32,2.2,.36,off,off+.75,STONE[2],.06)
  for(const [t,o] of [[0,off],[1,w-b.o.w/2],[3,w-b.o.w/2]] as const){const s=t?1:0,u0=t===1?-z:t===3?z:0
   b.flat(t,u0*s,9.1,1.1,1.5,o+.02,0x3a3630,.03);if(b.fine)for(let i=0;i<5;i++)b.flat(t,u0*s,8.5+i*.29,1.1,.1,o+.04,0x8a7a62,.04)
   const c=6.6,n=12;for(let i=0;i<n;i++)b.pane(t,[[u0*s,c,o+.05],[u0*s+Math.cos(i*6.283/n)*.62,c+Math.sin(i*6.283/n)*.62,o+.05],[u0*s+Math.cos((i+1)*6.283/n)*.62,c+Math.sin((i+1)*6.283/n)*.62,o+.05]],0xf0ead9,.01)
   b.flat(t,u0*s,c+.2,.06,.42,o+.07,0x2b2a28);b.flat(t,u0*s+.14,c,.3,.06,o+.07,0x2b2a28)}
 })
}
/** Fountain on the square: an eight-sided stone trough, a pillar with a spout, flowers on its head. */
alpine.fountain=()=>[true,false].map(fine=>{
 const b=new Builder({w:2,d:2,lime:0,eave:0,roof:{rise:0,eave:0,gable:0,hex:0}},fine,19),p=(i:number,r:number,y:number):P=>[Math.cos((i+.5)*.7854)*r,y,Math.sin((i+.5)*.7854)*r]
 for(let i=0;i<8;i++){
  const f=(r0:number,y0:number,r1:number,y1:number,hex:number,o:P,v=.06)=>b.m.face([p(i,r0,y0),p(i+1,r0,y0),p(i+1,r1,y1),p(i,r1,y1)],o,hex,v)
  f(1.7,0,1.7,.16,STONE[1],[0,0,0]);f(1.7,.16,1.38,.16,STONE[2],[0,-9,0]);f(1.36,.16,1.42,.72,STONE[i%4],[0,.4,0]);f(1.48,.72,1.48,.86,STONE[2],[0,.8,0]);f(1.48,.86,1.18,.86,0xb8af9c,[0,-9,0]);f(1.18,.86,1.18,.6,STONE[3],[p(i,3,0)[0],.7,p(i,3,0)[2]]);b.m.face([p(i,1.18,.7),p(i+1,1.18,.7),[0,.7,0]],[0,-9,0],0x4f8f96,.05)
 }
 b.box(-.2,.2,.6,2,-.2,.2,STONE[2],.05);b.box(-.27,.27,2,2.12,-.27,.27,0xb8af9c,.05);b.box(-.24,.24,2.12,2.26,-.24,.24,DARK,.05)
 b.flowers([-.16,2.33,0],[.16,2.33,0]);b.flowers([0,2.36,-.16],[0,2.36,.16],1)
 for(const s of [-1,1]){b.beam([0,1.5,s*.18],[0,1.46,s*.52],.06,0x4b4a45);b.beam([0,1.44,s*.52],[0,.72,s*.62],.045,0xcfe3e2)}
 return b.done()
})
/** Railing along the lake: granite posts, two larch rails, a trough of geraniums. Three metres. */
alpine.lake_rail=()=>[true,false].map(fine=>{
 const b=new Builder({w:3,d:.3,lime:0,eave:0,roof:{rise:0,eave:0,gable:0,hex:0}},fine,20)
 b.box(-1.5,1.5,0,.36,-.2,.2,STONE[1],.05);if(fine)for(let i=0;i<7;i++)for(const s of [-1,1])b.m.face([[-1.5+i*.43,.02,s*.215],[-1.09+i*.43,.02,s*.215],[-1.09+i*.43,.34,s*.205],[-1.5+i*.43,.34,s*.205]],[0,.2,0],STONE[(i+(s>0?2:0))%4],.09)
 b.box(-1.53,1.5,.36,.44,-.25,.25,0xb8af9c,.05);b.box(-1.5,-1.28,.44,1.12,-.1,.1,STONE[2],.06);b.box(-1.5,1.5,.9,1,-.045,.045,HONEY,.07);b.box(-1.5,1.5,.62,.7,-.04,.04,HONEY,.07)
 b.box(-.75,.85,.76,.94,.05,.25,DARK,.07);b.flowers([-.7,1.03,.15],[.8,1.03,.15]);return b.done()
})
/** Quay: three metres of dressed stone over the water, flagged on top. +Z is the water side. */
alpine.quay=()=>[true,false].map(fine=>{
 const b=new Builder({w:3.05,d:2.8,lime:0,eave:0,roof:{rise:0,eave:0,gable:0,hex:0}},fine,21),W=1.525,D=1.4,H=3.05,O:P=[0,H/2,0]
 b.box(-W,W,0,H-.24,-D,D-.1,0x6f6a5e,.02,false)
 // Five courses of blocks on the face, dark and green where the water laps.
 for(let r=0;r<5;r++){const y0=r*(H-.24)/5,y1=(r+1)*(H-.24)/5;for(let x=-W-(r%2)*.3,i=0;x<W;i++){const x0=Math.max(-W,x),w=fine?.52+.34*b.rng():1.6,x1=Math.min(W,x+w),z=D-.09+.05*b.rng(),hex=r<2?0x5d6650:r===2?0x7f7a6b:STONE[Math.floor(b.rng()*4)],g=fine?.02:0;b.m.face([[x0+g,y0+g,z],[x1-g,y0+g,z],[x1-g,y1-g,z],[x0+g,y1-g,z]],O,hex,.09);x=x1}}
 b.box(-W,W,H-.24,H-.04,D-.42,D,0xb8af9c,.05)
 // Flags.
 const n=fine?4:1,k=fine?4:1;for(let i=0;i<k;i++)for(let j=0;j<n;j++){const z0=-D+(2*D-.42)*i/k,z1=-D+(2*D-.42)*(i+1)/k,s=fine&&i%2?.35:0,x0=Math.max(-W,-W+(2*W*j)/n-s),x1=Math.min(W,j===n-1?W:-W+2*W*(j+1)/n-s),g=fine?.012:0;b.m.face([[x0+g,H,z0+g],[x1-g,H,z0+g],[x1-g,H,z1-g],[x0+g,H,z1-g]],O,STONE[Math.floor(b.rng()*3)],.1,.2)}
 b.m.face([[-W,H-.02,-D],[W,H-.02,-D],[W,H-.02,D-.4],[-W,H-.02,D-.4]],O,0x6f6a5e,.02);b.m.face([[-W,H,D-.42],[W,H,D-.42],[W,H,D],[-W,H,D]],O,0xb8af9c,.05)
 return b.done()
})
