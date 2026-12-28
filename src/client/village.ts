import * as T from 'three'
import {type G,type P} from './craft.ts'
import {Builder} from './alpine.ts'

// The houses of the villages, each after its own drawing: field stone at the foot, dressed corner stones, carved
// purlins and balconies, shutters with a diamond sawn into them, thick tiles laid row by row. Shapes, not textures:
// every stone, board and tile is there, with one shade each. A second, light body stands in beyond fifty metres.

type Skin='plaster'|'log'|'board'|'rubble'
type Tile='shingle'|'pan'|'flat'|'slate'|'metal'
type Band={to:number,skin:Skin,hex:number}
type Plan={w:number,d:number,foot:number,eave:number,bands:Band[],roof:{rise:number,eave:number,gable:number,kind:Tile,hex:number[],hip?:number},trim:number,
 /** Stones of the foot and the corners. */stone?:number[],quoin?:number[],/** Corners of stacked log ends, from this height. */stack?:number,/** Bare patches in the plaster. */bare?:boolean}
type Win={shut?:number,/** Diamond sawn into the shutters. */cut?:boolean,lintel?:'wood'|'stone'|'key'|'none',frame?:number,curtain?:boolean,box?:boolean,panes?:[number,number],trim?:number,sill?:number,cross?:boolean}
type UV=[number,number]
const GREY=[0x8f8474,0x7d7467,0x9d917e,0x716a5f,0x897b66,0x948c80],SAND=[0xb3a48a,0xa39680,0xbdae95,0x9a8c76]
const SHINGLE=[0x6e5f50,0x5f5347,0x7a6a58,0x665a4e,0x54493f],CLAY=[0xb0553a,0xa34c33,0xbc6243,0x98452f,0xb65a3c],ROSE=[0xa94f3b,0x9b4535,0xb55d45,0x8f4033],SLATE=[0x62656b,0x6e7074,0x565a61,0x7a7b7b,0x605f61],COAL=[0x44464d,0x3d3f46,0x4c4e55,0x484a50]
const IRON=0x33322f,PANE=0x323c46,LINEN=0xcdc3b0,LEAF=[0x4f7a2c,0x608c36,0x44692a],BLOOM=[0xd8412f,0xe05840,0xc93628,0xe8705a]
const DARK=0x3b2a20

export class Home extends Builder{
 p:Plan;holes:[number,number,number,number,number][]=[]
 constructor(p:Plan,fine:boolean,seed:number){super({w:p.w,d:p.d,lime:0,eave:p.eave,roof:{...p.roof,hex:p.roof.hex[0]}},fine,seed);this.p=p}
 any(l:number[]){return l[Math.floor(this.rng()*l.length)]}
 jog(r:number){return (this.rng()-.5)*2*r}
 skin(y:number){const b=this.p.bands.find(b=>y<b.to)??this.p.bands.at(-1)!;return b.skin==='plaster'?0:b.skin==='rubble'?.09:.06}
 // A chip-carved alpine compass on the lower plank. Twelve shallow cuts.
 // Keep the builder's random sequence intact so shutters and tiles stay put.
 private compass(t:number,u:number,y:number,out:number,r:number,hex:number){
  const saved=this.m.rng,base=new T.Color(hex)
  this.m.rng=()=>.5
  const cut=base.clone().multiplyScalar(.44).getHex()
  const edge=base.clone().lerp(new T.Color(0xecc493),.39).getHex()
  const tip=(a:number,d:number,z:number):P=>[u+r*d*Math.cos(a),y+r*d*Math.sin(a),out+z]
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3+Math.PI/6,inner=tip(a,.06,.003),outer=tip(a,1,.003)
   this.pane(t,[inner,tip(a-.4,.54,.011),outer],edge,0)
   this.pane(t,[outer,tip(a+.4,.54,.011),inner],cut,0)
  }
  this.m.rng=saved
 }
 /** A flat piece on a wall between two distances from it: outline [u, y] against the clock, holes with it. */
 plate(t:number,pts:UV[],a:number,b:number,hex:number,{vary=.05,back=false,holes=[] as UV[][],rim=true}={}){
  const m=this.m,k=m.rng(),keep=m.rng;m.rng=()=>k
  let all=pts,tri:number[][]
  if(pts.length===4&&!holes.length)tri=[[0,1,2],[0,2,3]]
  else{all=[...pts,...holes.flat()];tri=T.ShapeUtils.triangulateShape(pts.map(q=>new T.Vector2(...q)),holes.map(h=>h.map(q=>new T.Vector2(...q))))}
  for(const [i,j,l] of tri){const q=[i,j,l].map(n=>all[n]),turn=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0])<0,o=turn?[q[0],q[2],q[1]]:q,f=o.map(([u,y])=>this.at(t,u,y,b));m.tri(f[0],f[1],f[2],hex,vary);if(back){const r=o.map(([u,y])=>this.at(t,u,y,a));m.tri(r[0],r[2],r[1],hex,vary)}}
  if(rim&&b>a)for(const ring of [pts,...holes])for(let i=0;i<ring.length;i++){const [u,y]=ring[i],[v,z]=ring[(i+1)%ring.length];m.quad(this.at(t,u,y,b),this.at(t,u,y,a),this.at(t,v,z,a),this.at(t,v,z,b),hex,vary,z<y||v<u&&y===z?.1:0)}
  m.rng=keep
 }
 rect(t:number,u:number,y:number,w:number,h:number,a:number,b:number,hex:number,vary=.05){this.plate(t,[[u-w/2,y-h/2],[u+w/2,y-h/2],[u+w/2,y+h/2],[u-w/2,y+h/2]],a,b,hex,{vary})}
 /** A piece cut in profile [out, y] and as wide as `w`: brackets, beam ends, cheeks of stairs. */
 prism(t:number,u:number,w:number,line:UV[],hex:number,vary=.05){
  const m=this.m,tri=T.ShapeUtils.triangulateShape(line.map(q=>new T.Vector2(...q)),[]),k=m.rng(),keep=m.rng,mid=this.at(t,u,line[0][1],line[0][0]);m.rng=()=>k
  for(const s of [-1,1])for(const f of tri)m.face(f.map(i=>this.at(t,u+s*w/2,line[i][1],line[i][0])),mid,hex,vary)
  let area=0;line.forEach(([x,y],i)=>{const [a,b]=line[(i+1)%line.length];area+=x*b-a*y})
  line.forEach((q,i)=>{const r=line[(i+1)%line.length],e=Math.sign(area),nx=(r[1]-q[1])*e,ny=(q[0]-r[0])*e,l=Math.hypot(nx,ny)||1,c=[this.at(t,u-w/2,q[1],q[0]),this.at(t,u+w/2,q[1],q[0]),this.at(t,u+w/2,r[1],r[0]),this.at(t,u-w/2,r[1],r[0])];m.face(c,this.at(t,u,(q[1]+r[1])/2-ny/l,(q[0]+r[0])/2-nx/l),hex,vary,.06)})
  m.rng=keep
 }
 /** A timber between two points, `w` across `side` and `h` the other way. */
 bar(a:P,b:P,side:P,w:number,h:number,hex:number,vary=.06){
  const v=(p:P)=>new T.Vector3(...p),A=v(a),B=v(b),s=v(side).normalize(),n=B.clone().sub(A).cross(s).normalize(),c=(q:T.Vector3,i:number,j:number):P=>{const r=q.clone().addScaledVector(s,i*w/2).addScaledVector(n,j*h/2);return [r.x,r.y,r.z]},O=A.clone().add(B).multiplyScalar(.5).toArray() as P,q=[[-1,-1],[1,-1],[1,1],[-1,1]],m=this.m,k=m.rng(),keep=m.rng;m.rng=()=>k
  for(let i=0;i<4;i++){const [x,y]=q[i],[z,l]=q[(i+1)%4];m.face([c(A,x,y),c(A,z,l),c(B,z,l),c(B,x,y)],O,hex,vary)}
  for(const e of [A,B])m.face(q.map(([x,y])=>c(e,x,y)),O,hex,vary,.12);m.rng=keep
 }
 tube(p:P[],r:number,hex:number,n=6){
  if(!this.fine)n=4
  const v=p.map(a=>new T.Vector3(...a)),rings=v.map((q,i)=>{const d=v[Math.min(i+1,v.length-1)].clone().sub(v[Math.max(0,i-1)]).normalize(),a=new T.Vector3().crossVectors(Math.abs(d.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0),d).normalize(),b=d.clone().cross(a);return Array.from({length:n},(_,k):P=>{const s=k/n*Math.PI*2+.4;return q.clone().addScaledVector(a,Math.cos(s)*r).addScaledVector(b,Math.sin(s)*r).toArray() as P})})
  for(let k=0;k+1<rings.length;k++)for(let i=0;i<n;i++){const j=(i+1)%n;this.m.quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],hex,.05)}
  rings[0].slice(1,-1).forEach((_,i)=>{this.m.face([rings[0][0],rings[0][i+1],rings[0][i+2]],p[1],hex);this.m.face([rings.at(-1)![0],rings.at(-1)![i+1],rings.at(-1)![i+2]],p.at(-2)!,hex)})
 }
 /** One stone in a wall, its edges broken all round. */
 stone(t:number,u0:number,u1:number,y0:number,y1:number,o0:number,o1:number,out:number,hex:number,j=.03){
  const c:UV[]=[[u0+this.jog(j),y0+this.jog(j)],[u1+this.jog(j),y0+this.jog(j)],[u1+this.jog(j),y1+this.jog(j)],[u0+this.jog(j),y1+this.jog(j)]],mu=(u0+u1)/2,my=(y0+y1)/2,e=Math.min(.045,(y1-y0)*.2),at=(q:UV,o:number,k:number):P=>this.at(t,q[0]+Math.sign(mu-q[0])*k,q[1]+Math.sign(my-q[1])*k,(q[1]>my?o1:o0)+o),m=this.m,k=m.rng(),keep=m.rng;m.rng=()=>k
  const a=c.map(q=>at(q,0,0)),b=c.map(q=>at(q,out,e));m.quad(b[0],b[1],b[2],b[3],hex,.08);for(let i=0;i<4;i++){const n=(i+1)%4;m.quad(a[i],a[n],b[n],b[i],hex,.08,i===2?.16:0)};m.rng=keep
 }
 clear(t:number,u0:number,u1:number,y0:number,y1:number){return !this.holes.some(([w,a,b,c,d])=>w===t&&u0<b-.04&&u1>a+.04&&y0<d-.04&&y1>c+.04)}
 /** Rows of stones between two heights; `o0`, `o1`: how far out at the bottom and the top. */
 masonry(t:number,y0:number,y1:number,o0:number,o1:number,row:number,long:number,tones:number[],gable=false,wide?:number){
  const H=this.half(t),lerp=(y:number)=>o0+(o1-o0)*(y-y0)/(y1-y0),bed=gable?this.top(t,0):y1
  if(!wide)this.wall(t,y0,Math.min(y1,bed),(y:number)=>lerp(y)-.012,0x6b6255,.02)
  const n=Math.max(1,Math.round((y1-y0)/(this.fine?row:row*2.2)));let y=y0
  for(let r=0;r<n;r++){
   const next=r===n-1?y1:y0+(y1-y0)*(r+1)/n+this.jog(this.fine?row*.16:0),b=wide??this.reach(t,next)+lerp(y)
   for(let u=-b;u<b-.02;){
    let v=u+long*(this.fine?.55+this.rng()*.95:2.4);if(b-v<long*.4)v=b
    if(this.clear(t,u,v,y,next)){if(this.fine)this.stone(t,u+.014,v-.014,y+.014,next-.014,lerp(y),lerp(next),.035+this.rng()*.03,this.any(tones));else this.pane(t,[[u,y,lerp(y)+.02],[v,y,lerp(y)+.02],[v,next,lerp(next)+.02],[u,next,lerp(next)+.02]],this.any(tones),.06)}
    u=v
   }
   y=next
  }
  void H
 }
 /** Half the width of a wall at a height: less in the gable. */
 reach(t:number,y:number){const {eave}=this.o,h=this.half(t);return !this.gabled(t)||y<=eave?h:Math.max(0,h*(1-(y-eave)/this.o.roof.rise))}
 wall(t:number,y0:number,y1:number,out:number|((y:number)=>number),hex:number,vary=.02){
  const f=typeof out==='number'?()=>out:out,e=this.o.eave,cuts=[y0,...(y0<e&&y1>e&&this.gabled(t)?[e]:[]),Math.min(y1,this.top(t,0))]
  for(let i=0;i+1<cuts.length;i++){const [a,b]=[cuts[i],cuts[i+1]],A=this.reach(t,a),B=this.reach(t,b);this.plate(t,B>.01?[[-A,a],[A,a],[B,b],[-B,b]]:[[-A,a],[A,a],[0,b]],0,0,hex,{vary,rim:false});void f}
  if(typeof out!=='number'||out){const at=this.m.pos.length,n=(cuts.length-1)*(this.reach(t,cuts.at(-1)!)>.01?18:18);void at;void n}
 }
 band(t:number,y0:number,b:Band){
  const y1=Math.min(b.to,this.top(t,0));if(y1<=y0+.02)return
  const fine=this.fine
  if(b.skin==='rubble'){this.masonry(t,y0,y1,.03,.03,.31,.5,this.p.stone??GREY,true);return}
  if(b.skin==='plaster'){
   const n=fine?Math.max(1,Math.round((y1-y0)/1.1)):1
   for(let i=0;i<n;i++)this.wall(t,y0+(y1-y0)*i/n,y0+(y1-y0)*(i+1)/n,0,b.hex,.014)
   // Darker where the rain splashes up, as a soft edge of patches.
   if(fine&&y0<this.p.foot+.1)for(let u=-this.half(t)+.2;u<this.half(t)-.4;){const w=Math.min(.4+this.rng()*.8,this.half(t)-.12-u),h=.08+this.rng()*.22,c=new T.Color(b.hex).multiplyScalar(.9).getHex();if(this.clear(t,u,u+w,y0,y0+h))this.plate(t,[[u,y0],[u+w,y0],[u+w*.8,y0+h],[u+w*.25,y0+h*1.1]],0,.006,c,{vary:.02,rim:false});u+=w}
   if(fine&&this.p.bare)for(let i=0;i<5;i++){const h=this.half(t)-.7,u=this.jog(h),y=y0+.4+this.rng()*(Math.min(y1,this.p.eave)-y0-.9);for(const [a,c,w] of [[0,0,.42],[.34,.2,.36],[-.12,.23,.3]])if(this.clear(t,u+a-.3,u+a+w+.1,y+c-.1,y+c+.3))this.stone(t,u+a,u+a+w,y+c,y+c+.17,0,0,.02,this.any(this.p.stone??GREY),.03)}
   return
  }
  this.wall(t,y0,y1,0,DARK,.02)
  const e=this.o.eave
  if(b.skin==='log'){
   const n=Math.round((y1-y0)/(fine?.27:.6))
   for(let i=0;i<n;i++){
    const a=y0+(y1-y0)*i/n,c=y0+(y1-y0)*(i+1)/n,A=this.reach(t,a),B=this.reach(t,c),g=fine?.012:0,cuts=fine&&A>1.5?[-1,this.jog(.6),1]:[-1,1]
    for(let k=0;k+1<cuts.length;k++){const f=(s:number,r:number)=>Math.abs(s)===1?s*r:s*B;this.pane(t,[[f(cuts[k],A),a+g,.075],[f(cuts[k+1],A),a+g,.075],[f(cuts[k+1],B),c-g,.045],[f(cuts[k],B),c-g,.045]],b.hex,fine?.13:.05)}
    if(fine)this.m.quad(this.at(t,-A,a+g,.0),this.at(t,A,a+g,.0),this.at(t,A,a+g,.075),this.at(t,-A,a+g,.075),DARK,.05)
   }
   return
  }
  const H=this.half(t),n=Math.round(2*H/(fine?.235:.9)),up=(u:number)=>Math.min(y1,this.gabled(t)?this.top(t,u):e)
  for(let i=0;i<n;i++){
   const g=fine?.01:0,u=-H+2*H*i/n+g,v=-H+2*H*(i+1)/n-g,o=.045+(fine?this.rng()*.018:0),pts:[number,number,number][]=[[u,y0,o],[v,y0,o],[v,Math.max(y0,up(v)),o],[u,Math.max(y0,up(u)),o]]
   if(up(u)<=y0+.01&&up(v)<=y0+.01)continue
   if(u<0&&v>0&&up(0)>up(u)+.05&&up(0)>up(v)+.05){this.pane(t,[pts[0],pts[1],pts[2],pts[3]],b.hex,.03);this.pane(t,[pts[3],pts[2],[0,up(0),o]],b.hex,.03);continue}
   this.pane(t,pts,b.hex,fine?.1:.04)
  }
 }
 shell(){
  const {p,fine}=this,stone=p.stone??GREY
  for(let t=0;t<4;t++){
   if(p.foot>.05)this.masonry(t,0,p.foot,.15,.08,.33,.58,stone)
   let y=p.foot;for(const b of p.bands){this.band(t,y,b);y=b.to}
  }
  // The top of the foot, seen from above.
  for(let t=0;t<4;t++){const H=this.half(t)+.12;this.m.face([this.at(t,-H,p.foot,.12),this.at(t,H,p.foot,.12),this.at(t,H,p.foot,0),this.at(t,-H,p.foot,0)],[0,-9,0],stone[2],.05)}
  const top=p.bands.find(b=>b.skin==='log'||b.skin==='board')
  if(p.quoin)this.corners(0,p.stack??Math.min(p.eave-.1,p.bands.find(b=>b.skin!=='plaster'&&b.skin!=='rubble')?.to===p.bands[0].to?p.foot:p.eave-.1),p.quoin,.34,.56,.36,.075)
  if(p.stack!==undefined)this.corners(p.stack,p.eave-.05,[p.trim,p.trim],.3,.3,.3,.12)
  void top;void fine
 }
 /** Stones or log ends piled at the four corners, a long and a short one in turn. */
 corners(y0:number,y1:number,tones:number[],row:number,long:number,short:number,out:number){
  const n=Math.max(1,Math.round((y1-y0)/row)),{w,d}=this.o
  if(!this.fine){for(const a of [-1,1])for(const c of [-1,1]){const x=a*w/2,z=c*d/2;this.box(Math.min(x+a*out,x-a*.42),Math.max(x+a*out,x-a*.42),y0,y1,Math.min(z+c*out,z-c*.42),Math.max(z+c*out,z-c*.42),tones[0],.04,false)}return}
  for(const a of [-1,1])for(const c of [-1,1])for(let i=0;i<n;i++){
   const lo=y0+(y1-y0)*i/n+.012,hi=y0+(y1-y0)*(i+1)/n-.012,x=a*w/2,z=c*d/2,odd=(i+(a*c>0?1:0))%2,X=odd?long:short,Z=odd?short:long,o=out+this.jog(.014)+(y0<.1&&i<2?.07:0),hex=this.any(tones),x0=x+a*o,x1=x-a*X,z0=z+c*o,z1=z-c*Z,e=.03,m=this.m,k=m.rng(),keep=m.rng,O:P=[x-a*.2,(lo+hi)/2,z-c*.2];m.rng=()=>k
   // Only the two faces to the open and their broken edges.
   const F=(q:P[],l=0)=>m.face(q,O,hex,.07,l)
   F([[x0,lo+e,z0-c*e],[x0,hi-e,z0-c*e],[x0,hi-e,z1+c*e],[x0,lo+e,z1+c*e]]);F([[x0-a*e,lo+e,z0],[x0-a*e,hi-e,z0],[x1+a*e,hi-e,z0],[x1+a*e,lo+e,z0]])
   F([[x0,lo+e,z0-c*e],[x0,hi-e,z0-c*e],[x0-a*e,hi-e,z0],[x0-a*e,lo+e,z0]],.18)
   for(const [y,Y] of [[hi-e,hi],[lo+e,lo]]){F([[x0,y,z0-c*e],[x0,y,z1+c*e],[x0-a*o,Y,z1],[x0-a*o,Y,z0-c*o]],Y===hi?.16:0);F([[x0-a*e,y,z0],[x1+a*e,y,z0],[x1,Y,z0-c*o],[x0-a*o,Y,z0-c*o]],Y===hi?.16:0)}
   F([[x0,lo+e,z1+c*e],[x0,hi-e,z1+c*e],[x0-a*o,hi,z1],[x0-a*o,lo,z1]]);F([[x1+a*e,lo+e,z0],[x1+a*e,hi-e,z0],[x1,hi,z0-c*o],[x1,lo,z0-c*o]]);m.rng=keep
  }
 }
 /** Tiles on a slope: `at(f, u, up)` runs from its upper edge (f 0) to the lower (1); h0 and h1 are half its widths there. */
 lay(at:(f:number,u:number,up:number)=>P,long:number,h0:number,h1:number,kind:Tile,tones:number[]){
  const m=this.m,fine=this.fine,down=(f:number,u:number)=>at(f,u,-6),wide=(f:number)=>h0+(h1-h0)*f
  m.face([at(0,-h0,.01),at(0,h0,.01),at(1,h1,.01),at(1,-h1,.01)],down(.5,0),kind==='metal'?tones[0]:DARK,.02)
  if(kind==='metal'){
   const n=Math.round(h1*2/(fine?.55:1.3));for(let i=0;i<n;i++){const u0=-1+2*i/n,u1=-1+2*(i+1)/n;m.face([at(0,u0*h0,.05),at(0,u1*h0,.05),at(1,u1*h1,.05),at(1,u0*h1,.05)],down(.5,0),this.any(tones),.03)}
   if(fine)for(let i=0;i<=n;i++){const u=-1+2*i/n,a=.022;for(const s of [-1,1])m.face([at(0,u*h0+s*a,.05),at(1,u*h1+s*a,.05),at(1,u*h1,.12),at(0,u*h0,.12)],at(.5,u*h0-s*.5,-.4),tones[2],.04,.08)}
   m.face([at(1,-h1,.05),at(1,h1,.05),at(1,h1,-.06),at(1,-h1,-.06)],at(.2,0,0),tones[1],.03);return
  }
  const row={shingle:.46,pan:.42,flat:.4,slate:.52}[kind],each={shingle:.4,pan:.3,flat:.31,slate:.66}[kind],R=Math.max(2,Math.round(long/(fine?row:row*2.3))),thick={shingle:.05,pan:.045,flat:.045,slate:.06}[kind],lift=thick*1.25
  for(let r=0;r<R;r++){
   const f0=r/R,f1=(r+1)/R,w=wide(f1),n=Math.max(1,Math.round(w*2/(fine?each:each*4)))
   let u=-w,odd=r%2
   for(let c=0;u<w-.02;c++){
    let step=2*w/n*(kind==='pan'||kind==='flat'?1:.62+this.rng()*.76);if(!c&&odd)step*=.5
    let v=u+step;if(w-v<each*.3)v=w
    const a=Math.max(-wide(f0),Math.min(wide(f0),u)),b=Math.max(-wide(f0),Math.min(wide(f0),v)),hex=this.any(tones),rough=kind==='shingle'?.03:kind==='slate'?.045:.006,g=fine?.007:0,up=lift+(fine?this.rng()*rough*.7:0),e=(f1+(fine?this.jog(rough)/long:0)),O=down(f1,(u+v)/2),k=m.rng(),keep=m.rng;m.rng=()=>k
    const col=(x:number)=>m.rng=x?keep:()=>k;void col
    if(kind==='pan'&&fine){ // a barrel: three strips over its back
     const s=[0,.28,.72,1],h=[0,.05,.05,0];for(let i=0;i<3;i++){const x=(q:number,A:number,B:number)=>A+(B-A)*q;m.face([at(f0,x(s[i],a,b),.015+h[i]*.8),at(f0,x(s[i+1],a,b),.015+h[i+1]*.8),at(e,x(s[i+1],u,v),up+h[i+1]),at(e,x(s[i],u,v),up+h[i])],O,hex,.09,i===1?.05:0);m.face([at(e,x(s[i],u,v),up+h[i]),at(e,x(s[i+1],u,v),up+h[i+1]),at(e,x(s[i+1],u,v),h[i+1]*.3),at(e,x(s[i],u,v),h[i]*.3)],at(f0,(u+v)/2,-.2),hex,.09,-.0)}
    }else{
     const cut=kind==='slate'&&fine?.05+this.rng()*.08:kind==='flat'&&fine?.035:0,y=(x:number)=>at(e-cut/long,x,up)
     m.face([at(f0,a+g,.015),at(f0,b-g,.015),y(v-g),y(u+g)],O,hex,.1)
     if(cut){m.face([y(u+g),y(v-g),at(e,v-g-cut*1.6,up),at(e,u+g+cut*1.6,up)],O,hex,.1);if(fine){const q=[u+g,u+g+cut*1.6,v-g-cut*1.6,v-g];for(let i=0;i<3;i++){const p=(j:number,z:number)=>at(j===0||j===3?e-cut/long:e,q[j],z);m.face([p(i,up),p(i+1,up),p(i+1,up-thick),p(i,up-thick)],at(f0,(u+v)/2,-.2),hex,.1,.1)}}}
     else m.face([at(e,u+g,up),at(e,v-g,up),at(e,v-g,up-thick),at(e,u+g,up-thick)],at(f0,(u+v)/2,-.2),hex,.1,.1)
    }
    m.rng=keep;u=v
   }
  }
 }
 /** Rounded or folded caps along a ridge. */
 ridge(a:P,b:P,r:number,tones:number[]){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=this.fine?Math.max(1,Math.round(l/.46)):1,q=(f:number,y=0):P=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f+y,a[2]+(b[2]-a[2])*f]
  for(let i=0;i<n;i++)this.tube([q(i/n,.0),q(Math.min(1,(i+1.06)/n),.02)],r*(this.fine?1+this.rng()*.08:1),this.any(tones),this.fine?7:4)
 }
 /** Carved bracket under a beam that reaches `out` from the wall. */
 console(t:number,u:number,y:number,out:number,hex:number,w=.2,plain=false,drop=.62){
  if(!this.fine){this.rect(t,u,y-.13,w,.26,0,out,hex,.05);return}
  this.prism(t,u,w*1.12,[[0,y-.24],[out-.05,y-.24],[out,y-.2],[out,y-.03],[out-.04,y],[0,y]],hex,.07)
  const k=out*.72;this.prism(t,u,w*.82,plain?[[0,y-drop],[.1,y-drop],[k,y-.3],[k,y-.22],[0,y-.22]]:[[0,y-drop],[.13,y-drop],[.15,y-drop+.1],[k*.42,y-drop*.62],[k*.6,y-.4],[k*.9,y-.36],[k,y-.32],[k,y-.22],[0,y-.22]],hex,.07)
 }
 hat(plain=false){
  const {p,fine}=this,r=p.roof,half=p.w/2,k=r.rise/half,yr=p.eave+r.rise+.12,ye=p.eave-k*r.eave+.12,long=p.d/2+r.gable
  const slope=(t:number,i0:number,i1:number,h0:number,h1:number)=>{
   const off=(t%2?p.w:p.d)/2,n=Math.hypot(i1-i0,yr-ye),nx=(yr-ye)/n,ny=(i1-i0)/n,at=(f:number,u:number,up:number):P=>this.at(t,u,yr+(ye-yr)*f+up*ny,i0+(i1-i0)*f-off+up*nx)
   this.lay(at,n,h0,h1,r.kind,r.hex)
   this.m.face([at(0,-h0,-.1),at(0,h0,-.1),at(1,h1,-.1),at(1,-h1,-.1)],at(.5,0,6),p.trim,.03);this.m.face([at(1,-h1,.01),at(1,h1,.01),at(1,h1,-.12),at(1,-h1,-.12)],at(.3,0,0),p.trim,.05)
   return at
  }
  if(r.hip!==undefined){
   const L=p.d/2+r.eave,H=half+r.eave,l=Math.max(.02,L-H*r.hip);for(const t of [1,3])slope(t,0,H,l,L);for(const t of [0,2])slope(t,l,L,.02,H)
   for(const x of [-1,1])for(const z of [-1,1])this.ridge([0,yr+.05,z*l],[x*H,ye+.08,z*L],.1,r.hex);if(l>.1)this.ridge([0,yr+.05,-l],[0,yr+.05,l],.11,r.hex)
   for(let t=0;t<4;t++){const n=Math.round(this.half(t)*2/(fine?1:2.4));if(fine)for(let i=0;i<=n;i++)this.console(t,-this.half(t)+.15+(2*this.half(t)-.3)*i/n,p.eave-k*r.eave*.72-.02,r.eave*.72,p.trim,.17,true,.42)}
   return
  }
  for(const t of [1,3])slope(t,0,half+r.eave,long,long)
  this.ridge([0,yr+.06,long+.03],[0,yr+.06,-long-.03],r.kind==='metal'?.1:.13,r.kind==='metal'?[r.hex[1]]:r.hex)
  for(const t of [0,2])for(const s of [-1,1]){
   const a=(x:number,y:number,o:number)=>this.at(t,s*x,y,o),side:P=[0,0,1],end=half+r.eave
   this.bar(a(0,yr-.12,r.gable-.05),a(end-.02,ye-.12,r.gable-.05),side,.09,.3,p.trim);if(fine)this.bar(a(0,yr-.01,r.gable-.01),a(end+.01,ye-.01,r.gable-.01),side,.1,.1,new T.Color(p.trim).multiplyScalar(1.12).getHex())
   if(fine)this.bar(a(.1,yr-.32,r.gable*.45),a(end-.1,ye-.24,r.gable*.45),side,.12,.16,p.trim)
   for(const f of fine?[.5,.97]:[.97])this.console(t,s*half*f,p.eave+r.rise*(1-f)-.13,r.gable-.1,p.trim,.32,plain,f<.6?.78:.86)
  }
  for(const t of [0,2])this.console(t,0,p.eave+r.rise-.2,r.gable-.06,p.trim,.32,plain,.8)
  if(fine)for(const t of [1,3]){const n=Math.round(p.d/.78);for(let i=0;i<=n;i++){const u=-p.d/2+.1+(p.d-.2)*i/n;this.prism(t,u,.12,[[0,p.eave-.2],[r.eave*.55,p.eave-k*r.eave*.55-.2],[r.eave-.1,p.eave-k*r.eave-.08],[r.eave-.1,p.eave-k*r.eave+.02],[0,p.eave+.04]],p.trim,.08)}}
 }
 /** Gutter along the eaves of one side and its pipe down a corner. */
 gutter(t:number,end:1|-1,hex:number,{long,out,y}:{long?:number,out?:number,y?:number}={}){
  const {p}=this,r=p.roof,L=long??(r.hip!==undefined?this.half(t)+r.eave:p.d/2+r.gable),o=out??r.eave+.07,Y=y??p.eave-r.rise/(p.w/2)*r.eave+.04
  this.tube([this.at(t,-L,Y,o),this.at(t,L,Y,o)],.075,hex,6)
  if(!this.fine)return
  const u=end*(this.half(t)-.1),c=u;this.tube([this.at(t,u,Y-.04,o),this.at(t,u,Y-.2,o-.02),this.at(t,c,Y-.55,.2),this.at(t,c,Y-.75,.17),this.at(t,c,.5+p.foot*.4,.17),this.at(t,c,p.foot*.75,.26),this.at(t,c,.12,.28)],.05,hex,6)
  for(const f of [.25,.55,.85])this.tube([this.at(t,c,Y*f,.17),this.at(t,c,Y*f+.07,.17)],.068,hex,6)
 }
 look(t:number,u:number,y:number,w:number,h:number,x:Win={}){
  const o=this.skin(y),F=x.frame??this.p.trim,m=this.m,fine=this.fine,[nx,ny]=x.panes??[2,3],trim=x.trim??F
  this.holes.push([t,u-w/2-.08,u+w/2+.08,y-h/2-.18,y+h/2+.22])
  const mark=m.own.length;this.flat(t,u,y,w,h,o+.015,PANE,.1);const id=2+this.rng()*.99;for(let i=mark;i<m.own.length;i+=2)m.own[i]=id
  if(x.curtain&&fine)for(const s of [-1,1]){const q=(f:number,g:number):[number,number,number]=>[u+s*w/2*f,y+h/2*g,o+.022];this.pane(t,[q(1,1),q(.45,1),q(.6,.1),q(1,.1)],LINEN,.04);this.pane(t,[q(1,.1),q(.6,.1),q(.74,-1),q(1,-1)],LINEN,.07)}
  const e=.07;for(const s of [-1,1]){this.rect(t,u+s*(w/2+e/2-.01),y,e,h+e*2,o,o+.085,F,.05);this.rect(t,u,y+s*(h/2+e/2-.01),w,e,o,o+.08,F,.05)}
  this.flat(t,u,y,.06,h,o+.055,F,.04)
  if(fine){for(let i=1;i<nx;i++)if(nx!==2)this.flat(t,u-w/2+w*i/nx,y,.03,h,o+.05,F,.04);for(let i=1;i<ny;i++)this.flat(t,u,y-h/2+h*i/ny,w,.035,o+.05,F,.04)}
  const L=x.lintel??'wood',W=w+.34
  if(L==='wood')this.rect(t,u,y+h/2+.13,W,.15,o,o+.13,trim,.06)
  if(L==='stone')this.rect(t,u,y+h/2+.16,W+.06,.2,o,o+.07,this.any(SAND),.05)
  if(L==='key'){const c=this.any(SAND),b=y+h/2+.05;for(const s of [-1,1])this.rect(t,u+s*(W/4+.06),b+.1,W/2-.06,.2,o,o+.06,c,.05);this.plate(t,[[u-.09,b],[u+.09,b],[u+.13,b+.29],[u-.13,b+.29]],o,o+.1,c)}
  const S=x.sill??(L==='wood'?trim:SAND[1]);this.rect(t,u,y-h/2-.12,W+.02,.12,o,o+.16,S,.05)
  if(x.shut!==undefined)for(const s of [-1,1]){
   const sw=Math.max(.3,w*.5),q=u+s*(w/2+e+sw/2+.02),a=o+.012,b=o+.06,lo=y-h/2-.03,hi=y+h/2+.03
   if(!fine){this.rect(t,q,y,sw,hi-lo,o,b,x.shut,.06);continue}
   const n=3;for(let i=0;i<n;i++){const l=q-sw/2+sw*i/n+.005,r=q-sw/2+sw*(i+1)/n-.005;if(x.cut&&i===1)this.plate(t,[[l,lo],[r,lo],[r,hi],[l,hi]],a,b,x.shut,{vary:.08,holes:[[[q,y-.02],[q-.05,y+.09],[q,y+.2],[q+.05,y+.09]]]});else this.rect(t,(l+r)/2,y,r-l,hi-lo,a,b,x.shut,.08)}
   if(x.cut)this.flat(t,q,y+.09,.12,.24,o+.011,0x15110e,.02)
   for(const k of [-.33,.36])if(x.cross){this.rect(t,q,y+k*h,sw*.94,.09,b,b+.03,x.shut,.09)}else this.rect(t,q+s*.0,y+k*h,sw*.92,.045,b,b+.016,IRON,.05)
   if(x.cross){const z=h*.27;this.plate(t,[[q-s*sw*.42,y-z],[q-s*sw*.24,y-z],[q+s*sw*.42,y+z],[q+s*sw*.24,y+z]].sort(()=>0) as UV[],b,b+.024,x.shut,{vary:.09,rim:false})}
  }
  if(x.box)this.trough(t,u,y-h/2+.02,w+.12,o+.05,.24)
 }
 /** A box of geraniums on a wall or a rail: `y` its rim. */
 trough(t:number,u:number,y:number,w:number,a:number,deep=.22,trail=true){
  const wood=this.p.trim;this.prism(t,u,w,[[a,y-.2],[a+deep*.8,y-.2],[a+deep,y],[a,y]],wood,.08)
  const n=this.fine?Math.round(w/.125):Math.round(w/.42),s=this.fine?1:2
  for(let i=0;i<n;i++){const q=u-w/2+w*(i+.5)/n,z=this.at(t,q+this.jog(.04),y+.05+this.rng()*.05,a+deep*(.3+.6*this.rng()));this.tuft(z[0],z[1],z[2],.105*s,this.any(LEAF));const f=this.at(t,q+this.jog(.06),y+.15+this.rng()*.1,a+deep*(.35+.6*this.rng()));this.tuft(f[0],f[1],f[2],.072*s,this.any(BLOOM));if(trail&&this.fine&&this.rng()<.55){const g=this.at(t,q,y-.12-this.rng()*.2,a+deep+.03);this.tuft(g[0],g[1],g[2],.07,this.any(LEAF))}}
 }
 gate(t:number,u:number,y0:number,w:number,h:number,x:{hex:number,arch?:number,stone?:number[],/** Square stone posts and beam instead of an arch. */post?:boolean,wood?:number,glass?:[number,number],ring?:boolean,panels?:boolean,quiet?:boolean,cap?:boolean}){
  const o=this.skin(y0+1),fine=this.fine,A=x.arch??0,n=fine?8:4,round=(r:number,g:number):UV[]=>A?Array.from({length:n+1},(_,i):UV=>{const a=Math.PI*(1-i/n);return [u-Math.cos(Math.PI-a)*-1*0+Math.cos(a)*(w/2+r),y0+h-A+Math.sin(a)*(A+g)]}):[[u-w/2-r,y0+h+g],[u+w/2+r,y0+h+g]]
  this.holes.push([t,u-w/2-(x.stone?.3:.12),u+w/2+(x.stone?.3:.12),0,y0+h+.3])
  const body=round(0,0),line:UV[]=[[u-w/2,y0],[u+w/2,y0],...[...body].reverse()];this.plate(t,line,o,o+.03,x.hex,{vary:.05,rim:false})
  if(fine){
   const top=(q:number)=>A?y0+h-A+A*Math.sqrt(Math.max(0,1-((q-u)/(w/2))**2)):y0+h,k=x.panels?3:5;for(let i=0;i<k;i++){const a=u-w/2+w*i/k+.008,b=u-w/2+w*(i+1)/k-.008,m=(a+b)/2;this.plate(t,[[a,y0+.02],[b,y0+.02],[b,top(b)-.01],...(A?[[m,top(m)-.01] as UV]:[]),[a,top(a)-.01]],o+.03,o+.05,x.hex,{vary:.09})}
   if(x.panels)for(const [c,z] of [[.09,.12],[.45,.12],[.9,.12]])this.rect(t,u,y0+h*c,w*.94,z,o+.05,o+.068,x.hex,.06)
   if(!x.panels)for(const c of [.14,.82])this.rect(t,u-w*.06,y0+(h-A*.6)*c,w*.8,.055,o+.05,o+.066,IRON,.05)
   if(!x.quiet&&w<1.7&&h>1.75)this.compass(t,u,y0+h*(x.glass?.29:.65),o+.05,Math.min(.143,w*(x.panels?.14:.092)),x.hex)
   if(x.ring){const c=this.at(t,u+w*.02,y0+h*.48,o+.09);this.tube(Array.from({length:9},(_,i)=>this.at(t,u+w*.02+Math.cos(i*.785)*.085,y0+h*.46+Math.sin(i*.785)*.085,o+.085)),.014,IRON,4);void c}
   this.rect(t,u-w*.38,y0+h*.46,.05,.2,o+.05,o+.075,IRON,.04);this.rect(t,u-w*.33,y0+h*.48,.13,.03,o+.075,o+.1,IRON,.04)
  }
  if(x.glass){const [gw,gh]=x.glass,y=y0+h*.7,mark=this.m.own.length;this.flat(t,u,y,gw,gh,o+.07,PANE,.08);for(let i=mark;i<this.m.own.length;i+=2)this.m.own[i]=2.5;if(fine){const f=new T.Color(x.hex).multiplyScalar(1.1).getHex();for(const s of [-1,1]){this.rect(t,u+s*gw/2,y,.04,gh+.07,o+.05,o+.09,f);this.rect(t,u,y+s*gh/2,gw,.04,o+.05,o+.09,f)};this.flat(t,u,y,.03,gh,o+.085,f);this.flat(t,u,y,gw,.03,o+.085,f)}}
  if(x.stone&&A){
   const s=.27,rows=fine?Math.max(3,Math.round((h-A)/.33)):1;for(const e of [-1,1])for(let i=0;i<rows;i++){const a=y0+(h-A)*i/rows+.008,b=y0+(h-A)*(i+1)/rows-.008,q=s*(fine?.85+.3*((i+(e>0?1:0))%2):1);this.rect(t,u+e*(w/2+q/2),(a+b)/2,q,b-a,o,o+.1,this.any(x.stone),.06)}
   const N=fine?9:5;for(let i=0;i<N;i++){const p=(f:number,r:number):UV=>{const a=Math.PI*(1-f);return [u+Math.cos(a)*(w/2+r),y0+h-A+Math.sin(a)*(A+r)]},g=.006,key=i===N>>1;this.plate(t,[p((i+1)/N-g,0),p((i+1)/N-g,s+(key?.09:0)),p(i/N+g,s+(key?.09:0)),p(i/N+g,0)],o,o+(key?.14:.1),this.any(x.stone))}
  }else if(x.stone){
   const rows=fine?4:1;for(const e of [-1,1])for(let i=0;i<rows;i++){const a=y0+h*i/rows+.01,b=y0+h*(i+1)/rows-.01;this.rect(t,u+e*(w/2+.14),(a+b)/2,.28,b-a,o,o+.1,this.any(x.stone),.06)};this.rect(t,u,y0+h+.15,w+.85,.3,o,o+.13,x.stone[0],.05)
  }else if(!x.quiet){const c=x.wood??this.p.trim;for(const e of [-1,1])this.rect(t,u+e*(w/2+.08),y0+h/2,.16,h,o,o+.12,c);this.rect(t,u,y0+h+.1,w+.5,.2,o,o+.15,c)}
 }
 steps(t:number,u:number,top:number,w:number,n:number,tones:number[]=GREY,tread=.34){
  for(let i=0;i<n;i++){const h=top/n,y=top-h*(i+.5),W=w+i*.34,out=.28+tread*(i+1),k=this.fine?3:1;for(let j=0;j<k;j++)this.rect(t,u-W/2+W*(j+.5)/k,y,W/k-.012,h-.01,0,out,this.any(tones),.06);if(this.fine)this.rect(t,u,y,W-.03,h-.03,0,out-.02,0x5f5a52,.02)}
 }
 /** Balcony across a wall; the cut of its boards makes the pattern. */
 gallery(t:number,y:number,u0:number,u1:number,deep:number,x:{hex:number,cut:'lens'|'tulip'|'baluster',posts?:number,fringe?:boolean,sides?:[boolean,boolean],brackets?:number,boxes?:number[],drop?:number}){
  const w=u1-u0,mid=(u0+u1)/2,fine=this.fine,trim=this.p.trim,H=.96
  this.rect(t,mid,y-.06,w,.12,-.02,deep,x.hex,.06);this.rect(t,mid,y-.19,w+.02,.16,deep-.16,deep+.03,x.hex,.06)
  const nb=x.brackets??4;for(let i=0;i<nb;i++)this.console(t,u0+.28+(w-.56)*i/(nb-1),y-.12,deep-.1,trim,.24,false,x.drop??.78)
  if(x.fringe&&fine){const n=Math.round(w/.34),q:UV[]=[];for(let i=0;i<=n*4;i++){const f=i/(n*4);q.push([u0+w*f,y-.3-.1*Math.abs(Math.sin(f*n*Math.PI))])}for(let i=0;i<n*4;i++)this.pane(t,[[q[i][0],q[i][1],deep-.02],[q[i+1][0],q[i+1][1],deep-.02],[q[i+1][0],y-.25,deep-.02],[q[i][0],y-.25,deep-.02]],x.hex,.03)}
  const side=(a:number)=>t%2?-1:1;void side
  // Every run is drawn on a wall of its own: the front one, and the two short ends seen as walls turned a quarter.
  const run=(q:(s:number,h:number,o:number)=>P,l:number)=>{
   const m=this.m,flat=(pts:UV[],o0:number,o1:number,hex:number,vary=.08,holes:UV[][]=[])=>{
    const all=[...pts,...holes.flat()],tri=T.ShapeUtils.triangulateShape(pts.map(p=>new T.Vector2(...p)),holes.map(h=>h.map(p=>new T.Vector2(...p)))),k=m.rng(),keep=m.rng;m.rng=()=>k
    for(const f of tri)for(const [o,far] of [[o1,o0-1],[o0,o1+1]]){const c=f.map(i=>q(all[i][0],y+all[i][1],o));m.face(c,q(all[f[0]][0],y+all[f[0]][1],far),hex,vary)}m.rng=keep}
   const rail=(h0:number,h1:number,o:number,hex:number)=>{const O=q(l/2,y+(h0+h1)/2,0),c=(s:number,h:number,z:number)=>q(s,y+h,z);for(const z of [-o,o])m.face([c(0,h0,z),c(l,h0,z),c(l,h1,z),c(0,h1,z)],O,hex,.05);for(const h of [h0,h1])m.face([c(0,h,-o),c(l,h,-o),c(l,h,o),c(0,h,o)],O,hex,.05,h===h1?.12:0)}
   rail(H-.09,H,.075,x.hex);rail(.05,.16,.055,x.hex)
   if(!fine){flat([[0,.16],[l,.16],[l,H-.09],[0,H-.09]],-.015,.015,new T.Color(x.hex).multiplyScalar(x.cut==='baluster'?.8:.9).getHex(),.03);return}
   const n=Math.max(2,Math.round(l/(x.cut==='baluster'?.17:.2))),b=l/n,lo=.15,hi=H-.08,mm=(lo+hi)/2
   for(let i=0;i<n;i++){
    const c=(i+.5)*b,e=b/2-.004,open=x.cut==='baluster'
    // Notches in both edges; two neighbours make one opening.
    const edge:UV[]=x.cut==='lens'?[[e,lo],[e,mm-.24],[e-.045,mm-.17],[e,mm-.1],[e-.012,mm-.08],[e-.052,mm+.06],[e-.03,mm+.17],[e,mm+.23],[e,hi]]:open?[[e-.012,lo],[e-.012,lo+.07],[e-.055,lo+.13],[e-.028,mm-.09],[e-.058,mm+.05],[e-.02,mm+.2],[e-.012,hi-.06],[e-.012,hi]]:[[e,lo],[e,hi]]
    const pts:UV[]=[...edge.map(([a,h]):UV=>[c+a,h]),...[...edge].reverse().map(([a,h]):UV=>[c-a,h])],holes:UV[][]=[]
    if(x.cut==='tulip'){const heart=i===n>>1&&l>2,z=mm+.05;if(heart)holes.push([[c,z-.15],[c-.075,z],[c-.075,z+.06],[c-.045,z+.09],[c,z+.05],[c+.045,z+.09],[c+.075,z+.06],[c+.075,z]]);else{holes.push([[c,z-.03],[c-.05,z+.05],[c-.045,z+.17],[c-.02,z+.1],[c,z+.18],[c+.02,z+.1],[c+.045,z+.17],[c+.05,z+.05]],[[c,z-.22],[c-.045,z-.1],[c-.006,z-.13],[c+.006,z-.13],[c+.045,z-.1]])}}
    flat(pts,-.018,.018,x.hex,.1,holes)
   }
  }
  const o=deep-.06;run((s,h,z)=>this.at(t,u0+.05+s,h,o+z),w-.1)
  const ends=x.sides??[true,true];if(ends[0])run((s,h,z)=>this.at(t,u0+.05-z,h,.06+s),o-.06);if(ends[1])run((s,h,z)=>this.at(t,u1-.05+z,h,.06+s),o-.06)
  const np=x.posts??4;for(let i=0;i<np;i++){const u=u0+.07+(w-.14)*i/(np-1);this.rect(t,u,y+.5,.17,1.02,o-.09,o+.09,x.hex,.06);if(fine)this.rect(t,u,y+1.04,.22,.07,o-.115,o+.115,x.hex,.06)}
  for(const u of x.boxes??[])this.trough(t,u,y+H-.02,.98,deep-.02,.24,false)
 }
 stack(x:number,z:number,y0:number,y1:number,s:number,tones:number[],cap:'stone'|'tile'|'slate'|'pots'|'iron',roof:number[]){
  const fine=this.fine,m=this.m,H=y1-y0,n=fine?Math.round(H/.27):1,r=(y:number)=>s/2*(1.16-.16*Math.min(1,(y-y0)/H*1.4))
  for(let i=0;i<n;i++){const a=y0+H*i/n,b=y0+H*(i+1)/n,A=r(a),B=r(b);for(let t=0;t<4;t++){const c=(u:number,y:number,R:number,o=0):P=>{const d=R+o;return t===0?[x+u*R,y,z+d]:t===1?[x+d,y,z-u*R]:t===2?[x-u*R,y,z-d]:[x-d,y,z+u*R]},cut=fine?((i+t)%2?-.2:.25)+this.jog(.15):1,O:P=[x,(a+b)/2,z];for(const [u0,u1] of fine?[[-1,cut],[cut,1]]:[[-1,1]])m.face([c(u0,a,A,.012),c(u1,a,A,.012),c(u1,b,B,.012*this.rng()),c(u0,b,B,.012*this.rng())],O,this.any(tones),.07)}}
  if(fine)this.box(x-s*.56,x+s*.56,y1-.62,y1-.52,z-s*.56,z+s*.56,tones[2],.05)
  const q=s/2;this.box(x-q-.08,x+q+.08,y1,y1+.13,z-q-.08,z+q+.08,tones[2],.05)
  if(cap==='pots'){for(const e of [-1,1])for(const [a,b,w] of [[.13,.42,.11],[.42,.48,.135]])this.box(x+e*.19-w,x+e*.19+w,y1+a,y1+b,z-w,z+w,CLAY[0],.06);return}
  const post=cap==='iron'?COAL[0]:tones[0],k=q-.07;for(const a of [-1,1])for(const b of [-1,1])this.box(x+a*k-.065,x+a*k+.065,y1+.13,y1+.4,z+b*k-.065,z+b*k+.065,post,.06)
  this.box(x-k+.05,x+k-.05,y1+.12,y1+.38,z-k+.05,z+k-.05,0x241f1b,.02)
  const Y=y1+.4,W=q+.2;this.box(x-W,x+W,Y,Y+.05,z-W,z+W,cap==='tile'?this.p.trim:post,.04)
  if(cap==='tile'){for(const e of [-1,1])this.lay((f,u,up)=>[x+e*f*(W+.06),Y+.05+(1-f)*.24+up,z+u],W*1.1,W+.05,W+.05,'flat',roof);for(const e of [-1,1])m.face([[x-W,Y+.05,z+e*W],[x+W,Y+.05,z+e*W],[x,Y+.28,z+e*W]],[x,Y,z],this.p.trim);this.ridge([x,Y+.32,z-W-.06],[x,Y+.32,z+W+.06],.06,roof)}
  else for(let i=0;i<4;i++){const c=[[-1,-1],[1,-1],[1,1],[-1,1]],[a,b]=c[i],[d,e]=c[(i+1)%4];m.face([[x+a*W,Y+.05,z+b*W],[x+d*W,Y+.05,z+e*W],[x,Y+.27,z]],[x,Y,z],cap==='iron'?COAL[i%2]:this.any(roof),.06)}
 }
 /** A lean-to roof on a wall between u0 and u1. */
 lean(t:number,u0:number,u1:number,a:[number,number],b:[number,number],kind:Tile,tones:number[]){ // [out, y] of its upper and lower edge
  const mid=(u0+u1)/2,h=(u1-u0)/2,l=Math.hypot(b[0]-a[0],a[1]-b[1]),nx=(a[1]-b[1])/l,ny=(b[0]-a[0])/l,at=(f:number,u:number,up:number)=>this.at(t,mid+u,a[1]+(b[1]-a[1])*f+up*ny,a[0]+(b[0]-a[0])*f+up*nx),c=this.p.trim
  this.lay(at,l,h,h,kind,tones);this.m.face([at(0,-h,-.07),at(0,h,-.07),at(1,h,-.07),at(1,-h,-.07)],at(.5,0,5),c,.03)
  for(const s of [-1,1])this.bar(at(0,s*(h-.03),-.06),at(1,s*(h-.03),-.06),[Math.abs(this.at(t,1,0)[0]-this.at(t,0,0)[0]),0,Math.abs(this.at(t,1,0)[2]-this.at(t,0,0)[2])],.09,.17,c);this.rect(t,mid,b[1]-.09,2*h-.02,.15,b[0]-.1,b[0]-.01,c)
 }
 lamp(t:number,u:number,y:number){const o=this.skin(y);this.rect(t,u,y+.26,.05,.05,o,o+.2,IRON);const [x,,z]=this.at(t,u,y,o+.18);this.box(x-.075,x+.075,y-.12,y+.12,z-.075,z+.075,0xe9b765,.03);this.box(x-.095,x+.095,y+.12,y+.17,z-.095,z+.095,IRON);this.box(x-.05,x+.05,y+.17,y+.24,z-.05,z+.05,IRON);this.box(x-.09,x+.09,y-.16,y-.12,z-.09,z+.09,IRON);if(this.fine)for(const a of [-1,1])for(const b of [-1,1])this.box(x+a*.078-.012,x+a*.078+.012,y-.12,y+.12,z+b*.078-.012,z+b*.078+.012,IRON,.02,false)}
}
const home=(p:Plan,seed:number,more:(b:Home)=>void,after?:(b:Home)=>void)=>():G[][]=>[true,false].map(fine=>{const b=new Home(p,fine,seed);more(b);b.shell();b.hat();after?.(b);return [b.m.done()]})

export const village:Record<string,()=>G[][]>={
 // Dark larch over cream plaster, one balcony, rust-red shutters.
 chalet:home({w:7.6,d:6.8,foot:.72,eave:5.45,trim:0x7b4f31,stack:3.35,quoin:GREY,bands:[{to:3.3,skin:'plaster',hex:0xdcc8a0},{to:99,skin:'log',hex:0x4d3527}],roof:{rise:2.45,eave:1.1,gable:1.35,kind:'shingle',hex:SHINGLE}},31,b=>{
  const R=0x9c4b31
  b.gate(0,.05,.72,1.08,2.2,{hex:0x7d4a2b,arch:.3,stone:GREY,glass:[.42,.5]});b.steps(0,.05,.7,1.75,2)
  for(const u of [-2.3,2.25])b.look(0,u,1.95,.78,1.12,{shut:R,cut:true,curtain:true,panes:[2,3],sill:GREY[0]})
  b.gallery(0,3.4,-4,4,1.15,{hex:0x82573a,cut:'lens',fringe:true,posts:4,boxes:[-2.4,0,2.4]})
  for(const u of [-2.35,2.35])b.look(0,u,4.55,.75,1.2,{shut:R,cut:true,curtain:true});b.look(0,0,4.42,1.35,1.75,{curtain:true,panes:[4,3]})
  for(const t of [1,3])for(const u of [-1.5,1.5]){b.look(t,u,1.95,.62,1.1,{shut:R,cut:true,curtain:true,sill:GREY[0]});b.look(t,u,4.4,.6,1,{shut:R,cut:true,curtain:true})}
  for(const u of [-1.9,1.9]){b.look(2,u,1.95,.75,1.1,{shut:R,cut:true,sill:GREY[0]});b.look(2,u,4.5,.75,1.1,{shut:R,cut:true})}
 },b=>{for(const t of [0,1,2,3])b.rect(t,0,3.32,2*b.half(t)+.3,.22,0,.13,b.p.trim);if(b.fine){const q:UV[]=[];for(let i=0;i<=24;i++)q.push([-1.7+3.4*i/24,6.42-.07*Math.abs(Math.sin(i/24*Math.PI*6))]);for(let i=0;i<24;i++)b.plate(0,[q[i],q[i+1],[q[i+1][0],6.62],[q[i][0],6.62]],.06,.12,b.p.trim,{vary:.02,rim:false})}
  b.stack(2,-1.3,6.1,7.7,0.92,GREY,'stone',GREY)}),
 // All of wood on a stone foot, two carved balconies.
 chalet_inn:home({w:8.4,d:7.6,foot:1.15,eave:6.6,trim:0x8a5433,stack:1.15,quoin:undefined,bands:[{to:99,skin:'log',hex:0x55351f}],roof:{rise:3.5,eave:1.2,gable:1.5,kind:'shingle',hex:SHINGLE}},32,b=>{
  const H=0xa4683f
  b.gate(0,0,1.02,1.12,2.2,{hex:0x96592f,arch:.28,stone:SAND,glass:[.46,.52]});b.steps(0,0,1,1.8,3,SAND)
  for(const u of [-2.55,2.55])b.look(0,u,2.25,.85,1.25,{shut:H,lintel:'stone',frame:0x9a6239})
  b.gallery(0,3.85,-4.35,4.35,1.2,{hex:H,cut:'tulip',posts:4});for(const u of [-2.6,0,2.6])b.look(0,u,5.2,.8,1.3,{shut:H,cross:true,frame:0x9a6239})
  b.gallery(0,6.65,-2.15,2.15,1,{hex:H,cut:'tulip',posts:2,drop:.6});b.look(0,0,7.75,1.25,1.2,{shut:H,cross:true,frame:0x9a6239,panes:[4,3]})
  for(const t of [1,3])for(const u of [-1.9,1.6]){b.look(t,u,2.3,.7,1.15,{shut:H,frame:0x9a6239});b.look(t,u,5.15,.7,1.15,{shut:H,frame:0x9a6239})}
  for(const u of [-2.2,2.2]){b.look(2,u,2.3,.8,1.15,{shut:H});b.look(2,u,5.15,.8,1.15,{shut:H})}
 },b=>{for(const t of [1,2,3])b.rect(t,0,3.78,2*b.half(t)+.3,.22,0,.14,b.p.trim);for(const t of [0,2])b.rect(t,0,6.52,2*b.half(t)+.2,.2,0,.12,b.p.trim);b.stack(2.1,-1.5,7.7,10.1,0.98,SAND,'stone',GREY)}),
 // White house of dressed stone under a hipped roof, a small balcony over an arched door.
 villa:home({w:8.6,d:8,foot:.8,eave:6,trim:0x5b3b28,quoin:GREY,bare:true,bands:[{to:99,skin:'plaster',hex:0xe6dfd2}],roof:{rise:2.75,eave:.85,gable:.85,kind:'pan',hex:CLAY,hip:.93}},33,b=>{
  const V=0x2f5136,F=0x8a5432,w:Win={shut:V,curtain:true,lintel:'stone',frame:F}
  b.gate(0,0,.72,1.2,2.45,{hex:0x7d4d2e,arch:.6,stone:SAND,ring:true});b.steps(0,0,.7,1.9,2,SAND)
  for(const u of [-2.75,2.75]){b.look(0,u,2.2,.9,1.3,{...w,box:true});b.look(0,u,4.95,.9,1.3,w)};b.look(0,0,4.75,1.05,1.75,w)
  b.gallery(0,3.72,-1.75,1.75,.95,{hex:0x7d4d2e,cut:'baluster',posts:2,brackets:2,drop:.5,boxes:[0]});b.rect(0,0,3.6,3.7,.2,0,1.02,SAND[0])
  for(const t of [1,3])for(const u of [-2,2]){b.look(t,u,2.2,.8,1.3,w);b.look(t,u,4.95,.8,1.3,w)}for(const u of [-2.3,2.3]){b.look(2,u,2.2,.85,1.3,w);b.look(2,u,4.95,.85,1.3,w)}
 },b=>{b.gutter(0,1,0x4b3a33);b.gutter(1,-1,0x4b3a33);b.gutter(3,1,0x4b3a33);b.gutter(2,1,0x4b3a33);b.stack(2.5,-1.2,6.9,8.75,0.9,SAND,'tile',CLAY);b.box(-.18,.18,8.85,9.05,-.18,.18,COAL[0]);for(const [r,a,c] of [[.13,9.05,9.25],[.2,9.25,9.33],[.15,9.33,9.55],[.08,9.55,9.65]])b.box(-r,r,a,c,-r,r,CLAY[0])}),
 // Farmhouse with a gallery running round the corner.
 gallery_house:home({w:8.8,d:9.6,foot:.72,eave:5.7,trim:0xa5703f,quoin:GREY,bands:[{to:5.75,skin:'plaster',hex:0xe5ddd0},{to:99,skin:'board',hex:0x7c5130}],roof:{rise:2.65,eave:1.25,gable:1.35,kind:'flat',hex:ROSE}},34,b=>{
  const O=0xa8693a,w:Win={shut:O,lintel:'stone',frame:0xa06a3d}
  b.gate(0,-.5,.7,1.1,2.2,{hex:0x9a5f34,arch:.2,stone:GREY,glass:[.62,.72],panels:true});b.steps(0,-.5,.68,1.8,2,SAND);b.lamp(0,-1.55,2.35);b.lamp(0,.55,2.35)
  for(const u of [-2.95,2.35])b.look(0,u,1.95,.85,1.2,w);for(const u of [-2.7,-.2,2.35])b.look(0,u,4.6,.8,1.15,w)
  b.gallery(0,3.35,-5.55,5.55,1.1,{hex:0xb07a45,cut:'baluster',posts:5,sides:[false,false],brackets:4,boxes:[-2.7,-.2,2.35]})
  for(const t of [1,3]){for(const u of [-2.9,0,2.9])b.look(t,u,1.95,.75,1.2,w);for(const u of [-2.6,1.2])b.look(t,u,4.6,.75,1.15,w);b.gallery(t,3.35,-4.4,4.8,1.1,{hex:0xb07a45,cut:'baluster',posts:4,sides:t===1?[false,true]:[true,false],brackets:4,boxes:[-2.6,1.2].map(u=>u)})}
  b.look(0,-.2,6.85,.75,.95,{shut:O,frame:0xa06a3d});for(const u of [-2.6,0,2.6]){b.look(2,u,1.95,.8,1.2,w);b.look(2,u,4.6,.8,1.15,w)}
 },b=>{for(const t of [0,2])b.rect(t,0,5.75,2*b.half(t)+.1,.2,0,.12,b.p.trim);for(const s of [-1,1])for(const z of [-3.6,0,4.75]){const x=s*(4.4+1.0);b.box(x-.09,x+.09,3.35,5.25,z-.09,z+.09,b.p.trim);if(b.fine)b.bar([x,4.75,z],[x,5.2,z-.5*Math.sign(z||1)],[1,0,0],.1,.1,b.p.trim)}
  b.gutter(1,1,0x6b6e72);b.gutter(3,-1,0x6b6e72);b.stack(2.4,-1.6,6.6,8.5,0.9,SAND,'tile',ROSE)}),
 // Rubble walls, hay in the loft behind a half open hatch, slabs of slate.
 hay_store:home({w:7.4,d:7.4,foot:0,eave:3.75,trim:0x8a5a36,quoin:SAND,stone:[0x8b8478,0x7a766f,0x9c917f,0x6f6d6a,0x958872],bands:[{to:3.72,skin:'rubble',hex:0x8f8a82},{to:99,skin:'board',hex:0x80522f}],roof:{rise:3.15,eave:.95,gable:1.05,kind:'slate',hex:SLATE}},35,b=>{
  const O=0x9a6238
  b.gate(0,-.1,.42,1.12,2.1,{hex:0x85532f,stone:SAND,ring:true});b.steps(0,-.1,.4,1.7,2,SAND)
  for(const u of [-2.15,2.1])b.look(0,u,1.6,.7,1.05,{shut:O,cut:true,lintel:'stone'});b.look(0,-.1,3.2,.32,.5,{lintel:'stone',panes:[1,1]})
  for(const t of [1,3])for(const u of [-1.2,1.8])b.look(t,u,1.65,.62,1,{shut:O,cut:true,lintel:'stone'});for(const u of [-1.6,1.6])b.look(2,u,1.65,.65,1,{shut:O,cut:true,lintel:'stone'})
 },b=>{
  for(const t of [0,2])b.rect(t,0,3.8,7.5,.2,0,.16,b.p.trim);for(const t of [0,2])b.rect(t,0,5.75,2.7,.15,0,.15,b.p.trim)
  b.flat(0,-.62,4.85,1.55,1.65,.075,0x1c1510,.02);const HAY=[0xb59a5e,0xa3884e,0xc2a86c,0x927740]
  for(let i=0;i<(b.fine?90:9);i++){const f=b.rng(),u=-1.3+f*1.4,h=(.35+.6*Math.sin(Math.min(1,f*1.15)*2.2)),[x,y,z]=b.at(0,u,4.08+b.rng()*h,.06+b.rng()*.04);b.tuft(x,y,z,b.fine?.17:.4,b.any(HAY))}
  for(const s of [-1.42,.2])b.rect(0,s,4.85,.13,1.75,.05,.16,b.p.trim);for(const y of [4.3,4.62])b.rect(0,-.62,y,1.6,.09,.17,.23,b.p.trim);b.rect(0,-.45,4.42,.11,.8,.2,.27,b.p.trim)
  for(let i=0;i<5;i++)b.rect(0,.42+i*.24,4.85,.225,1.62,.1,.17,0x90602f+i*0x010100,.1);for(const y of [4.18,5.5])b.rect(0,.9,y,1.18,.15,.17,.21,b.p.trim);b.plate(0,[[.36,4.28],[.54,4.28],[1.44,5.42],[1.26,5.42]],.17,.205,b.p.trim);for(const y of [4.18,5.5])b.rect(0,1.42,y,.22,.06,.21,.23,IRON)
  b.stack(1.9,-1.6,5,7.25,0.98,GREY,'slate',SLATE)}),
 // Red farm: stable gates below, hay gallery above, on a foot of mossy boulders.
 red_farm:home({w:8.8,d:7.8,foot:1.15,eave:4.35,trim:0x9a7048,bands:[{to:99,skin:'board',hex:0x8b3b32}],roof:{rise:2.45,eave:1.1,gable:1.15,kind:'shingle',hex:[0x8a7458,0x7b6a52,0x97825f,0x7d7a45,0x87814a,0x6e6049]}},36,b=>{
  const N=0x9a6a40,X=0x96443a
  b.gate(0,-2.25,.02,2.5,2.3,{hex:0x8d6a4a,quiet:true});b.gate(0,1.05,.95,1.0,2.05,{hex:0x9a6238,glass:[.45,.55],wood:N});b.steps(0,1.05,.93,1.6,3,SAND)
  b.look(0,2.75,2.0,.75,1.05,{lintel:'stone',frame:N,sill:N});b.look(0,-1.45,4.55,1,1,{shut:0xa98457,frame:N,box:true,panes:[2,2]})
  for(const t of [1,3]){b.look(t,-1.4,3,1.25,1.15,{frame:N,panes:[4,2]});b.look(t,2.2,3.1,.6,.9,{frame:N,panes:[2,2]});b.look(t,.2,.66,.45,.7,{frame:N,panes:[2,2]})};for(const u of [-2,2])b.look(2,u,2.9,.9,1.1,{frame:N})
  void X
 },b=>{
  const X=0x96443a
  for(const t of [1,2,3])b.rect(t,0,1.28,2*b.half(t)+.12,.2,0,.15,X);b.rect(0,3.7,1.28,1.5,.2,0,.15,X)
  for(const [u,a,c] of [[-4.3,1.2,4.3],[4.3,1.2,4.3],[-.45,1.2,5.9]])b.rect(0,u,(a+c)/2,.36,c-a,.05,.2,X,.07);for(const u of [-4.3,-.45,4.3])b.rect(0,u,1.18,.56,.28,.02,.26,b.p.trim)
  b.rect(0,0,3.35,8.7,.27,.05,.22,X);b.rect(0,-2.3,2.55,3.3,.2,.05,.19,X);for(const s of [-1,1])b.plate(0,s<0?[[-4.1,2.65],[-3.9,2.65],[-3.4,3.2],[-3.65,3.2]]:[[-.75,2.65],[-.55,2.65],[-1.0,3.2],[-1.25,3.2]],.05,.17,X)
  // The gates: cross braces and strap hinges.
  for(const s of [-1,1]){const c=-2.25+s*.62;for(const e of [-1,1])b.plate(0,(e>0?[[c-.55,.2],[c-.37,.2],[c+.55,2.12],[c+.37,2.12]]:[[c+.37,.2],[c+.55,.2],[c-.37,2.12],[c-.55,2.12]]) as UV[],.1,.14,0x9a7552);for(const y of [.35,2])b.rect(0,-2.25+s*1.05,y,.42,.1,.14,.165,IRON);b.rect(0,-2.25+s*.1,1.1,.06,.36,.14,.19,IRON)}
  // Loft slats.
  b.flat(0,1.35,4.65,2.5,1.3,.075,0x1d1412,.02);for(let i=0;i<8;i++)b.rect(0,.28+i*.31,4.65-.05*Math.max(0,i-4),.17,1.45-.1*Math.max(0,i-4),.08,.15,X,.08);for(const [y,w] of [[3.95,2.7],[5.25,2]])b.rect(0,1.3-(2.7-w)/2,y,w,.17,.1,.2,X)
  b.stack(2.3,-1.4,5.1,6.55,0.96,SAND,'tile',[0x8a7458,0x7b6a52])}),
 // Fisherman's house by the water: porch, oars, a net hung up to dry.
 fisher_house:home({w:7.4,d:7.8,foot:.62,eave:3.65,trim:0x8c6846,bands:[{to:99,skin:'board',hex:0x94704b}],roof:{rise:2.9,eave:1.05,gable:1.1,kind:'flat',hex:[0x9d5638,0x8c4a31,0xa96242,0x94502f]}},37,b=>{
  const B=0x54738c,w:Win={shut:B,cut:true,panes:[2,2]}
  b.gate(0,.95,.62,1.05,2.1,{hex:0x85603d,ring:true});b.look(0,-1.55,2,.9,1.1,w);b.look(0,-.1,4.95,.85,1.05,w)
  for(const t of [1,3])for(const u of [-1.6,1.4])b.look(t,u,2.05,.72,1.1,w);for(const u of [-1.7,1.7])b.look(2,u,2.05,.8,1.1,w)
 },b=>{
  const c=b.p.trim,D=1.75,o=b.half(1);void o
  b.masonry(0,0,.5,D,D-.03,.26,.5,GREY,false,3.72);b.rect(0,0,.25,7.36,.5,0,D-.01,0x6b6255,.02);b.rect(0,0,.56,7.5,.12,0,D+.12,0x9a7550);if(b.fine)for(let i=0;i<9;i++)b.rect(0,0,.625,7.45,.01,.08+i*.2,.26+i*.2,0x9a7550,.12)
  b.lean(0,-3.75,2.35,[.04,3.95],[D+.35,3.02],'flat',b.p.roof.hex);b.rect(0,-.7,2.88,6,.2,D-.18,D+.06,c)
  for(const u of [-3.5,-.35,2.15]){b.rect(0,u,1.85,.2,2,D-.17,D+.03,c);b.rect(0,u,1.05,.3,.75,D-.22,D+.08,c);if(b.fine)for(const s of [-1,1])if(!(u<-3&&s<0))b.bar(b.at(0,u+s*.06,2.3,D-.07),b.at(0,u+s*.55,2.8,D-.07),[0,0,1],.1,.11,c)}
  for(const y of [1.0,1.42]){b.rect(0,-2.55,y,1.75,.12,D-.12,D-.02,c);b.bar(b.at(0,-3.5,y,.05),b.at(0,-3.5,y,D-.1),[1,0,0],.09,.12,c)};b.rect(0,-1.6,1.05,.18,.85,D-.16,D+.02,c)
  // Open stair, a crate, a wicker trap, oars, the net and its floats.
  for(let i=0;i<3;i++)b.rect(0,.55,.5-i*.17,1.45,.07,D+.1+i*.28,D+.42+i*.28,0x9a7550);for(const s of [-1,1])b.prism(0,.55+s*.78,.1,[[D+.05,.2],[D+.95,0],[D+1.05,.0],[D+1.05,.16],[D+.12,.72],[D+.05,.72]],c)
  b.rect(0,-1.05,.85,.62,.45,.75,1.25,0x8a6440,.09);if(b.fine)for(const y of [.72,.87,1.02])b.rect(0,-1.05,y,.64,.03,.74,1.27,0x5d422a)
  {const [x,,z]=b.at(0,-2,0,1);const n=b.fine?9:5,L:UV[]=[[.2,.62],[.27,.8],[.24,1.05],[.15,1.25],[.19,1.3]];for(let k=0;k+1<L.length;k++)for(let i=0;i<n;i++){const p=(j:number,q:UV):P=>[x+Math.cos(j/n*6.283)*q[0],q[1],z+Math.sin(j/n*6.283)*q[0]];b.m.face([p(i,L[k]),p(i+1,L[k]),p(i+1,L[k+1]),p(i,L[k+1])],[x,L[k][1],z],(i+k)%2?0xb98c4c:0xa67a3e,.08)}}
  for(const u of [1.95,2.2]){b.bar(b.at(0,u,.7,.32),b.at(0,u+.08,2.75,.12),[1,0,0],.055,.05,0xb0773c);b.plate(0,[[u-.09,.65],[u+.09,.65],[u+.1,1.15],[u+.04,1.45],[u-.04,1.45],[u-.1,1.15]],.27,.31,0xc18a48)}
  b.rect(0,2.95,2.6,.95,.06,.1,.17,c);if(b.fine){const N=(i:number,j:number):P=>{const f=i/7,g=j/7,w=.82*(1-.55*g*g);return b.at(0,2.95+(f-.5)*w,2.58-.18*Math.sin(f*Math.PI)*(1-g)-g*1.35*(.55+.45*Math.sin(f*Math.PI)),.13+.05*Math.sin(f*9+g*5))};for(let i=0;i<=7;i++)for(let j=0;j<7;j++){b.bar(N(i,j),N(i,j+1),[1,0,0],.018,.018,0xa8946c);if(i<7)b.bar(N(i,j),N(i+1,j),[0,1,0],.018,.018,0xa8946c)}}else b.plate(0,[[2.75,1.35],[3.15,1.35],[3.35,2.55],[2.55,2.55]],.1,.13,0x9a835e)
  for(const [u,y] of [[3.4,1.9],[3.52,1.8]]){b.rect(0,u,y,.13,.24,.14,.27,0xc05a3c);b.rect(0,u,y-.06,.135,.07,.137,.273,0xe6d6bd);b.rect(0,u,y+.4,.02,.6,.15,.17,0xa8946c)}
  b.lamp(0,.05,2.35);b.gutter(1,1,0x6c645e);b.gutter(3,-1,0x6c645e);b.stack(1.9,-1.4,4.9,7,0.92,GREY,'tile',b.p.roof.hex)}),
 // Blue boards, red shutters, a little gabled porch over a stone stair.
 blue_house:home({w:7,d:7.4,foot:.8,eave:3.9,trim:0x8a5532,bands:[{to:99,skin:'board',hex:0x647c86}],roof:{rise:3.15,eave:.95,gable:.95,kind:'flat',hex:COAL}},38,b=>{
  const R=0x9e3b31,I=0xd8cbb0,w:Win={shut:R,frame:I,trim:I,curtain:true,panes:[2,2]}
  b.gate(0,0,.8,1.02,2.1,{hex:0x8d5630,glass:[.4,.46],wood:I,panels:true});for(const u of [-2.1,2.1])b.look(0,u,2.15,.82,1.25,w);b.look(0,.05,4.95,.85,1.2,w)
  for(const t of [1,3])for(const u of [-1.3,1.6])b.look(t,u,2.15,.72,1.2,w);for(const u of [-1.6,1.6])b.look(2,u,2.15,.8,1.2,w)
 },b=>{
  const c=b.p.trim,U=0x5b727c;for(let t=0;t<4;t++)b.rect(t,0,.9,2*b.half(t)+.16,.22,0,.13,U);for(const t of [0,2])b.rect(t,0,3.72,2*b.half(t)+.05,.15,0,.11,U)
  b.steps(0,0,.78,1.15,3,SAND);for(const s of [-1,1])b.prism(0,s*.92,.38,[[.1,0],[1.35,0],[1.35,.5],[1.02,.6],[.5,1.02],[.1,1.02]],SAND[1],.06)
  // Porch: two short slopes on knees.
  const W=1.45,y0=3.28,y1=4.1,o=1.3;for(const s of [-1,1]){b.lay((f,u,up)=>b.at(0,s*(f*W+up*.45),y1+(y0-y1)*f+up*.85,.04+(u+o/2)),Math.hypot(W,y1-y0),o/2,o/2,'flat',COAL);b.bar(b.at(0,0,y1-.12,o-.03),b.at(0,s*W,y0-.1,o-.03),[0,0,1],.09,.2,c);b.m.face([b.at(0,0,y1-.05,.04),b.at(0,0,y1-.05,o),b.at(0,s*W,y0-.05,o),b.at(0,s*W,y0-.05,.04)],b.at(0,0,9,.5),c,.03);b.console(0,s*.98,y0+.02,o-.12,c,.2,true,.95)}
  b.ridge(b.at(0,0,y1+.05,.04),b.at(0,0,y1+.05,o+.03),.09,COAL);b.rect(0,0,y0-.02,2.1,.17,o-.26,o-.1,c);b.rect(0,0,y0+.3,.16,.5,o-.24,o-.12,c)
  b.plate(0,[[0,6.15],[.17,6.32],[.17,7.12],[-.17,7.12],[-.17,6.32]],.95,1.05,c);if(b.fine)for(const [x,y] of [[-.05,6.55],[.05,6.55],[0,6.6],[0,6.5]])b.flat(0,x,y,.06,.06,1.056,0x1a1512,.02)
  b.gutter(1,1,0x6f5a50);b.gutter(3,-1,0x6f5a50);b.stack(1.75,-1.3,5.4,7.45,0.92,SAND,'iron',COAL)}),
 // Tall and narrow, for the street: three floors of green plaster between dressed corners.
 town_house:home({w:6.4,d:7,foot:.9,eave:8,trim:0x5c3d2a,quoin:SAND,bands:[{to:99,skin:'plaster',hex:0x8fa67a}],roof:{rise:2.75,eave:.8,gable:.95,kind:'flat',hex:CLAY}},39,b=>{
  const N=0x5c3a28,w:Win={shut:N,lintel:'key',frame:0x7d4d31}
  b.gate(0,0,.3,1.1,2.3,{hex:0x7a4a2d,arch:.4,stone:GREY,glass:[.42,.5]});b.steps(0,0,.3,1.7,1,SAND);for(const u of [-1.95,1.95])b.look(0,u,1.95,.62,1.2,w)
  for(const y of [4.35,6.85])for(const u of [-1.35,1.35])b.look(0,u,y,.8,1.3,w);for(const t of [1,3])for(const y of [1.95,4.35,6.75])for(const u of [-1.7,1.5])b.look(t,u,y,.58,1.15,w);for(const y of [2.1,4.35,6.75])for(const u of [-1.4,1.4])b.look(2,u,y,.75,1.2,w)
 },b=>{
  const c=b.p.trim;for(const t of [0,2]){b.rect(t,0,8.75,4.7,.24,0,.16,c);b.rect(t,0,9.5,.2,1.4,0,.15,c);for(const s of [-1,1])b.bar(b.at(t,s*.12,8.9,.08),b.at(t,s*.95,9.75,.08),[0,0,1],.12,.17,c);b.rect(t,0,8.58,.7,.14,.05,.22,c)}
  b.gutter(1,1,0x5a5c60);b.gutter(3,-1,0x5a5c60);b.stack(1.65,-1.2,9.3,10.95,0.96,GREY,'pots',CLAY)}),
 // New timber house: standing seam roof, a tall window under the gable.
 modern_house:home({w:7.2,d:8,foot:.72,eave:4,trim:0xb0713c,bands:[{to:99,skin:'board',hex:0xa8672f}],roof:{rise:3,eave:.85,gable:.95,kind:'metal',hex:COAL}},40,b=>{
  b.gate(0,1.75,.72,1.1,2.15,{hex:0xa7683a,panels:true,wood:0xb0713c});b.steps(0,1.75,.7,1.75,2,SAND)
  const w:Win={frame:0x3a3b3f,trim:0xb0713c,curtain:true,panes:[1,1]};b.look(0,-1.15,1.95,2.7,1.75,w);for(const t of [1,3]){b.look(t,-1.4,2.15,1.25,1.55,w);b.look(t,2.1,2.35,.62,1.15,w)};for(const u of [-1.7,1.7])b.look(2,u,2.2,1.1,1.4,w)
 },b=>{
  const o=.075,F=0x3a3b3f,m=b.m,lo=4.1,top=(u:number)=>4+3*(1-Math.abs(u)/3.6)-.55,sheet=(a:number,c:number,id:number)=>{const k=m.own.length;b.plate(0,[[a,lo],[c,lo],[c,top(c)],[a,top(a)]],0,o,0x3d4a58,{rim:false,vary:.05});for(let i=k;i<m.own.length;i+=2)m.own[i]=id;for(const [p,q] of [[[a,lo],[c,lo]],[[c,lo],[c,top(c)]],[[c,top(c)],[a,top(a)]],[[a,top(a)],[a,lo]]] as [UV,UV][])b.bar(b.at(0,...p,o+.03),b.at(0,...q,o+.03),[0,0,1],.08,.09,F)}
  sheet(-1.75,-1.0,2.2);sheet(-.95,-.03,2.25);sheet(.03,1.5,2.3);b.rect(0,-.12,lo-.12,3.6,.1,.05,.2,b.p.trim)
  if(b.fine)b.plate(0,[[-1.7,lo+.05],[-1.4,lo+.05],[-1.45,top(-1.45)-.08],[-1.7,top(-1.7)-.06]],o,o+.01,LINEN,{rim:false})
  b.lean(0,.75,2.85,[.05,3.72],[1.3,3.12],'metal',COAL);for(const s of [-1,1])b.console(0,1.8+s*.78,3.06,1.1,b.p.trim,.17,true,.85)
  b.gutter(1,1,0x3f4146);b.gutter(3,-1,0x3f4146);b.stack(1.6,-1.2,5.3,7.35,0.96,SAND,'iron',COAL)}),
 // Family house with a shed for the car or the goats against its right side.
 garage_house:home({w:6.6,d:7.2,foot:.85,eave:5.2,trim:0x5d402b,quoin:GREY,bare:true,bands:[{to:99,skin:'plaster',hex:0xdcc79e}],roof:{rise:2.85,eave:.9,gable:.95,kind:'pan',hex:ROSE}},41,b=>{
  const N=0x5e3f2b,w:Win={shut:N,cross:true,lintel:'stone',frame:0x6f4a31,panes:[2,2]}
  b.gate(0,.85,.7,1.1,2.15,{hex:0x6e452b,arch:.18,stone:GREY,glass:[.5,.55],panels:true});b.steps(0,.85,.68,1.7,2);b.look(0,-1.55,2.05,.85,1.2,{...w,box:true});b.look(0,0,4.85,1.1,1.25,{...w,box:true})
  b.look(1,-1,4.6,.5,.85,w);for(const u of [-1.6,1.4]){b.look(3,u,2.1,.75,1.15,w);b.look(3,u,4.5,.7,1,w)};for(const u of [-1.4,1.4]){b.look(2,u,2.1,.75,1.15,w);b.look(2,u,4.55,.75,1.05,w)}
 },b=>{
  const c=b.p.trim;b.lean(0,-.25,1.95,[.04,3.72],[1.05,3.3],'pan',ROSE);for(const s of [-1,1])b.console(0,.85+s*.8,3.24,.85,c,.17,false,.75)
  // The shed: x from the house wall to 3.4 m out, from the front back 5.2 m.
  const x0=3.3,x1=6.7,z1=3.1,z0=-2.6,hi=3.6,lo=2.35,mid=(z0+z1)/2;b.box(x0,x1-.1,0,lo+.1,z0+.05,z1-.05,0x5b3d28,.03,false)
  b.box(x1-.22,x1,0,.75,z0,z1,GREY[0],.05);if(b.fine)for(let r=0;r<2;r++)for(let i=0;i<9;i++){const a=z0+(z1-z0)*i/9;b.box(x1-.05,x1+.035+b.rng()*.02,r*.37+.01,r*.37+.36,a+.01,a+(z1-z0)/9-.01,b.any(GREY),.08)}
  b.box(x1-.16,x1-.04,.75,1.3,z0,z1,0xdcc79e,.02);const nb=b.fine?20:5;for(let i=0;i<nb;i++){const a=z0+(z1-z0)*i/nb;b.box(x1-.14,x1-.05,1.35,lo+.05,a+.006,a+(z1-z0)/nb-.006,0x6b4830,.1)}b.box(x1-.2,x1,1.25,1.38,z0,z1,c)
  for(const e of [z0,z1]){const n=b.fine?14:4;for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,d=x0+(x1-x0)*(i+1)/n,h=(x:number)=>hi-(hi-lo)*(x-x0)/(x1-x0);b.m.face([[a+.006,0,e],[d-.006,0,e],[d-.006,h(d),e],[a+.006,h(a),e]],[a,1,mid],0x6b4830,.1)}}
  for(const x of [x0+.12,x1-.12])b.box(x-.12,x+.12,x>5?.5:0,x>5?lo:hi-.1,z1-.05,z1+.16,c);b.box(x1-.28,x1+.08,0,.5,z1-.2,z1+.24,GREY[2]);b.box(x0,x1,2.2,2.4,z1,z1+.15,c)
  const Z=z1+.03,off=Z-3.6;for(let i=0;i<8;i++)b.rect(0,3.72+i*.335+.16,1.12,.322,2.05,off,off+.06,0x7d5233,.1);for(const y of [.35,1.95])b.rect(0,5.05,y,2.66,.17,off+.06,off+.11,0x7d5233);b.plate(0,[[3.8,.45],[4.1,.45],[6.3,1.86],[6.0,1.86]],off+.06,off+.1,0x7d5233);for(const y of [.35,1.95])b.rect(0,5.95,y,.8,.09,off+.11,off+.13,IRON);b.rect(0,3.85,1.2,.06,.35,off+.06,off+.14,IRON)
  const n=Math.hypot(x1+.45-x0,hi-lo+.2),at=(f:number,u:number,up:number):P=>[x0+(x1+.45-x0)*f+up*.33,hi+.2-(hi-lo+.2)*f+up*.94,mid+u],h=(z1-z0)/2+.35;b.lay(at,n,h,h,'pan',ROSE);b.m.face([at(0,-h,-.09),at(0,h,-.09),at(1,h,-.09),at(1,-h,-.09)],at(.5,0,5),c);for(const s of [-1,1])b.bar(at(0,s*(h-.04),-.1),at(1,s*(h-.04),-.1),[0,0,1],.09,.22,c)
  b.tube([at(1,-h,-.05),at(1,h,-.05)].map(([x,y,z]):P=>[x+.06,y,z]),.07,0x4b3a33);b.gutter(1,-1,0x4b3a33,{});b.gutter(3,-1,0x4b3a33);b.stack(1.2,-1.4,6.5,8.35,0.92,GREY,'tile',ROSE)}),
 // Small, with a deep porch on two stout posts.
 porch_house:home({w:6.6,d:6.2,foot:.8,eave:3.75,trim:0x945f35,quoin:GREY,bands:[{to:99,skin:'plaster',hex:0xe2d0ae}],roof:{rise:2.75,eave:.95,gable:1,kind:'flat',hex:[0xc06c47,0xb4603e,0xca7852,0xba6641]}},42,b=>{
  const E=0x3e7a6c,w:Win={shut:E,panes:[2,2],sill:GREY[2]}
  b.gate(0,1.15,.82,1.05,2.1,{hex:0x8d5832,panels:true});b.look(0,-1.6,2.15,.9,1.2,w);b.look(0,0,4.9,.85,1,w);for(const t of [1,3])b.look(t,0,2.15,.9,1.25,w);for(const u of [-1.5,1.5])b.look(2,u,2.15,.85,1.2,w)
 },b=>{
  const c=b.p.trim,D=1.65;for(const t of [0,2])b.rect(t,0,3.75,2*b.half(t)+.04,.22,0,.1,c);b.rect(0,1.15,.72,2.9,.2,0,D+.1,0x9a6339);if(b.fine)for(let i=0;i<8;i++)b.rect(0,1.15,.83,2.88,.012,.06+i*.21,.255+i*.21,0x9a6339,.12)
  for(const s of [-1,1]){const u=1.15+s*1.2;b.prism(0,u,.5,[[D-.5,0],[D+.02,0],[D-.04,.62],[D-.44,.62]],GREY[s>0?0:2]);b.rect(0,u,1.95,.24,2.3,D-.27,D-.03,c);b.rect(0,u,.95,.36,.25,D-.33,D+.03,c);b.rect(0,u,1.95,.2,2.3,.0,.18,c);b.bar(b.at(0,u-s*.06,2.4,D-.15),b.at(0,u-s*.6,3,D-.15),[0,0,1],.12,.13,c)
   for(const y of [1.08,1.75])b.bar(b.at(0,u,y,.1),b.at(0,u,y,D-.2),[1,0,0],.11,.12,c);if(b.fine)for(let i=0;i<4;i++)b.rect(0,u,1.42,.07,.6,.38+i*.26,.45+i*.26,c)}
  b.rect(0,1.15,3.05,3,.2,D-.27,D-.03,c);b.lean(0,-.65,2.95,[.04,4.0],[D+.35,3.18],'flat',b.p.roof.hex)
  for(let i=0;i<3;i++)b.rect(0,1.15,.62-i*.2,1.25,.07,D+.08+i*.28,D+.4+i*.28,0x9a6339);for(const s of [-1,1])b.prism(0,1.15+s*.7,.13,[[D+.08,.38],[D+.95,0],[D+1.1,0],[D+1.1,.14],[D+.14,.86],[D+.08,.86]],c)
  b.stack(1.7,-1.2,5.1,6.75,0.9,GREY,'tile',b.p.roof.hex)})
}

const HAY=[0xb59a5e,0xa3884e,0xc2a86c,0x927740]
const bare=(fine:boolean,seed:number)=>new Home({w:2,d:2,foot:0,eave:0,trim:0x8a6544,bands:[{to:0,skin:'board',hex:0}],roof:{rise:0,eave:0,gable:0,kind:'shingle',hex:SHINGLE}},fine,seed)
const thing=(seed:number,f:(b:Home)=>void)=>():G[][]=>[true,false].map(fine=>{const b=bare(fine,seed);f(b);return [b.m.done()]})
/** A split log lying along Z, its cut face at z1: a quarter or a half of a round. */
function split(b:Home,x:number,y:number,z0:number,z1:number,r:number,a:number,part:number){
 const n=b.fine?4:2,m=b.m,c:UV=[x-Math.cos(a+part/2)*r*.5,y-Math.sin(a+part/2)*r*.5],ring:UV[]=[c,...Array.from({length:n+1},(_,i):UV=>[c[0]+Math.cos(a+part*i/n)*r,c[1]+Math.sin(a+part*i/n)*r])],O:P=[x,y,(z0+z1)/2],end=b.any([0xc99a66,0xba8752,0xd6ab78,0xb07d4c]),bark=b.any([0x6b5341,0x7b6250,0x5b4636])
 for(const z of b.fine?[z0,z1]:[z1])for(let i=1;i<ring.length-1;i++)m.face([[...ring[0],z],[...ring[i],z],[...ring[i+1],z]],O,end,.03)
 ring.forEach((q,i)=>{const e=ring[(i+1)%ring.length];m.face([[...q,z0],[...e,z0],[...e,z1],[...q,z1]],O,i===0||i===ring.length-1?end:bark,.07)})
}
village.wood_shelter=thing(51,b=>{
 const W=0x96683f,x=1.12,zf=.5,zb=-.5
 for(const s of [-1,1]){b.box(s*x-.09,s*x+.09,0,1.62,zf-.09,zf+.09,W,.08);b.box(s*x-.095,s*x+.095,0,.16,zf-.095,zf+.095,0x6c6a3c,.1);b.box(s*x-.09,s*x+.09,0,2.02,zb-.09,zb+.09,W,.08)
  for(let i=0;i<4;i++)b.box(s*(x+.02)-.03,s*(x+.02)+.03,.3+i*.32,.48+i*.32,zb,zf,W,.1);b.bar([s*x,1.95,zb-.1],[s*x,1.58,zf+.18],[1,0,0],.1,.13,W);b.bar([s*(x-.06),1.2,zf],[s*(x-.42),1.55,zf],[0,0,1],.08,.1,W)}
 b.box(-x,x,.18,.34,zf-.05,zf+.05,W,.08);b.box(-x,x,1.5,1.66,zf-.06,zf+.06,W,.08);b.box(-x,x,.26,.32,zb,zf,0x6b4c33,.06);b.box(-x,x,.3,1.9,zb-.03,zb,0x3f2e21,.04)
 for(let y=.42,r=0;y<1.42;y+=.15,r++)for(let u=-.95+(r%2)*.1;u<.98;u+=b.fine?.205:.4)split(b,u+b.jog(.02),y+b.jog(.015),-.42,zf-.07+b.jog(.05),b.fine?.15:.26,b.any([-.4,.1,2.2,2.9,-1.4])+b.jog(.3),b.rng()<.55?1.75:3.0)
 const a:[number,number]=[2.13,zb-.22],c:[number,number]=[1.62,zf+.42],l=Math.hypot(a[0]-c[0],c[1]-a[1]),ny=(c[1]-a[1])/l,nz=(a[0]-c[0])/l;b.lay((f,u,up)=>[u,a[0]+(c[0]-a[0])*f+up*ny,a[1]+(c[1]-a[1])*f+up*nz],l,1.32,1.32,'shingle',SHINGLE)
 b.m.face([[-1.32,2.07,a[1]],[1.32,2.07,a[1]],[1.32,1.56,c[1]],[-1.32,1.56,c[1]]],[0,9,0],W,.04);b.box(-1.35,1.35,2.06,2.22,zb-.3,zb-.14,W,.06)
})
/** A cairn: stones one walker after another has laid on top of each other. */
village.cairn=thing(77,b=>{
 const n=b.fine?9:6;let y=0
 for(const [r,h,hex,ox] of [[.47,.24,0x8f897c,0],[.4,.2,0xa39a88,.03],[.33,.19,0x7f7b72,-.03],[.25,.16,0xaea48f,.02],[.17,.14,0x918a7c,-.01],[.1,.12,0xb5ab97,.01]]){
  const at=(i:number,k:number,q:number):[number,number,number]=>{const a=(i%n)*6.283/n+r*7,s=r*k*(1+.16*Math.sin((i%n)*2.7+r*31));return [ox+Math.cos(a)*s,y+h*q,Math.sin(a)*s*.92]}
  const o:[number,number,number]=[ox,y+h/2,0]
  for(let i=0;i<n;i++){b.m.face([at(i,.8,0),at(i+1,.8,0),at(i+1,1,.45),at(i,1,.45)],o,hex,.05);b.m.face([at(i,1,.45),at(i+1,1,.45),at(i+1,.78,1),at(i,.78,1)],o,hex,.05);b.m.face([at(i,.78,1),at(i+1,.78,1),[ox,y+h*1.04,0]],o,hex,.05)}
  y+=h*.96
 }
})
village.bench=thing(52,b=>{
 const K=0x3a3f42,W=0x96653c,h=.78
 for(const z of [-.13,.03,.19])b.box(-h,h,.43+(z<-.1?-.01:0),.475+(z<-.1?-.01:0),z-.072,z+.072,W,.09)
 for(const y of [.62,.8])b.bar([-h,y,-.245-(y-.6)*.2],[h,y,-.245-(y-.6)*.2],[0,1,-.2],.145,.035,W,.09)
 for(const s of [-1,1]){const X=s*(h-.04),q=(p:[number,number][],r=.036)=>b.tube(p.map(([z,y]):P=>[X,y,z]),r,K,6)
  q([[.3,.03],[.25,.12],[.22,.3],[.25,.4],[.24,.44],[.18,.42],[-.2,.41],[-.24,.5],[-.29,.88],[-.33,.93],[-.37,.9],[-.35,.86]]);q([[-.33,.03],[-.27,.14],[-.24,.3],[-.2,.41]]);q([[-.27,.1],[-.18,.22],[0,.28],[.16,.22],[.25,.1]],.018)
  for(const z of [.31,-.34])b.box(X-.045,X+.045,0,.05,z-.05,z+.05,K,.05)
  if(b.fine)for(let i=0;i<8;i++){const a=i*.785;for(const e of [-1,1])b.m.face([[X+e*.012,.35,0],[X+e*.008,.35+Math.sin(a-.25)*.03,Math.cos(a-.25)*.03],[X+e*.006,.35+Math.sin(a)*.062,Math.cos(a)*.062],[X+e*.008,.35+Math.sin(a+.25)*.03,Math.cos(a+.25)*.03]],[X,.35,0],0xd8d2c0,.04)}}
})
/** Hay cart, the drawbar forward (+Z). */
village.hay_cart=thing(53,b=>{
 const W=0x7c5c42,D=0x674a36,I=0x4b4340,x=.7,z0=-1.55,z1=1.05,y=.86
 b.box(-x,x,y-.07,y,z0,z1,D,.06);for(const s of [-1,1])b.box(s*.36-.05,s*.36+.05,y-.2,y-.07,z0,z1+.1,W,.08)
 const rim=(z:number,s:number)=>{for(const h of [0,.19])b.bar([s*(x+.03+h*.18),y+.1+h,z0-.05],[s*(x+.03+h*.18),y+.1+h,z1+.05],[s*.18,1,0],.17,.04,W,.12);b.bar([s*(x+.16),y+.62,z0-.1],[s*(x+.16),y+.62,z1+.1],[0,1,0],.09,.05,W,.1);void z}
 for(const s of [-1,1]){rim(0,s);for(const z of [z0+.05,(z0+z1)/2,z1-.05])b.bar([s*(x+.05),y-.02,z],[s*(x+.21),y+.78,z],[0,0,1],.09,.07,D,.08)}
 for(const z of [z0,z1]){for(const h of [.1,.29])b.box(-x-.02,x+.02,y+h-.085,y+h+.085,z-.025,z+.025,W,.12);b.box(-x-.12,x+.12,y+.52,y+.6,z-.03,z+.03,W,.1);for(const u of [-.4,.4])b.box(u-.045,u+.045,y,y+.4,z-.05,z+.05,D,.08)}
 // Two heaps of hay: a mound of straws over a dark core.
 for(const [cz,r] of [[-.85,.62],[.35,.6]]){const n=b.fine?300:16;for(let i=0;i<n;i++){const a=b.rng()*6.283,h=b.rng(),R=Math.sqrt(1-h*h),p:P=[Math.cos(a)*R*r*.98,y+.3+h*.62,cz+Math.sin(a)*R*r*1.02];b.tuft(p[0],p[1],p[2],b.fine?.075:.3,b.any(HAY));if(b.fine){const l=.16+b.rng()*.16,t=b.rng()*6.283,q:P=[p[0]+Math.cos(t)*l+Math.cos(a)*.05,p[1]+b.jog(.09),p[2]+Math.sin(t)*l+Math.sin(a)*.05];b.m.face([p,[p[0]+.02,p[1]+.02,p[2]],q],[0,y,cz],0xc9ae70,.12);b.m.face([p,[p[0]+.02,p[1]+.02,p[2]],q],[0,y+9,cz],0xb0955a,.12)}}
  b.box(-.5,.5,y,y+.62,cz-.48,cz+.48,0x8a7040,.05)}
 // Wheels: iron tyre, felloe, ten spokes, hub.
 const wheel=(X:number,Z:number,r:number)=>{const n=b.fine?20:10,s=Math.sign(X),q=(i:number,R:number,o:number):P=>{const a=i/n*6.283;return [X+o,r+Math.sin(a)*R,Z+Math.cos(a)*R]},O:P=[X,r,Z]
  for(let i=0;i<n;i++){b.m.face([q(i,r,-.035),q(i+1,r,-.035),q(i+1,r,.035),q(i,r,.035)],O,I,.05);for(const o of [-.035,.035]){const f:P=[X-o*9,r,Z];b.m.face([q(i,r,o),q(i+1,r,o),q(i+1,r-.02,o),q(i,r-.02,o)],f,I,.05);b.m.face([q(i,r-.02,o),q(i+1,r-.02,o),q(i+1,r-.09,o*.9),q(i,r-.09,o*.9)],f,0x8a6646,.08)}const mid:P=[X,r+Math.sin((i+.5)/n*6.283)*r*2,Z+Math.cos((i+.5)/n*6.283)*r*2];b.m.face([q(i,r-.09,-.032),q(i+1,r-.09,-.032),q(i+1,r-.09,.032),q(i,r-.09,.032)],mid,W,.05)}
  for(let i=0;i<10;i++){const a=i*.6283+.1;b.bar([X+s*.02,r+Math.sin(a)*.06,Z+Math.cos(a)*.06],[X,r+Math.sin(a)*(r-.07),Z+Math.cos(a)*(r-.07)],[1,0,0],.035,.045,0x8a6646,.08)}
  b.tube([[X-s*.1,r,Z],[X+s*.09,r,Z]],.085,W,8);b.tube([[X+s*.09,r,Z],[X+s*.13,r,Z]],.05,I,6)}
 for(const s of [-1,1]){wheel(s*.87,-1.05,.56);wheel(s*.87,.72,.42)}
 b.box(-.8,.8,.5,.62,-1.11,-.99,D);b.box(-.8,.8,.36,.48,.66,.78,D);b.box(-.3,.3,.48,y-.1,.6,.84,W);b.box(-.3,.3,.6,y-.1,-1.13,-.97,W);b.bar([0,.52,-1],[0,.5,1],[0,1,0],.09,.09,D)
 b.bar([0,.5,.7],[0,.44,2.95],[1,0,0],.1,.1,W);b.box(-.065,.065,.385,.5,2.72,2.9,I);b.tube(Array.from({length:8},(_,i):P=>[Math.cos(i*.898)*.07,.44,3.03+Math.sin(i*.898)*.07]),.014,I,4)
})
