// The ground pictures of the Godot game, twice as fine as the ones it shares with the web: the shared atlas is read, never
// written. Pavers, setts and flagstones are laid stone by stone; everything else gains the grain a wheel or a boot would see.
// Also bakes ripples.png, one tile of wind sea: slope x, slope z, height, and the light the waves gather below them.
//  node tools/godot/art/ground.mjs [out folder, else the project's textures]
import fs from 'node:fs'
import {relief} from './relief.mjs'
import sharp from 'sharp'
let OUT='godot/textures';const N=1024,COLS=5,ROWS=3,W=N*COLS,HH=N*ROWS,TAU=Math.PI*2
const random=s=>()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)},hex=h=>[h>>16&255,h>>8&255,h&255],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
/** Tiling value noise, `n` cells across, 0..1. */
function noise(n,seed,size=N,m=n){
 const r=random(seed),g=Float32Array.from({length:n*m},r),out=new Float32Array(size*size)
 for(let y=0;y<size;y++){const v=y/size*m,j=Math.floor(v),fy=smooth(0,1,v-j),a=j%m*n,b=(j+1)%m*n;for(let x=0;x<size;x++){const u=x/size*n,i=Math.floor(u),fx=smooth(0,1,u-i),i1=(i+1)%n,p=g[a+i]+(g[a+i1]-g[a+i])*fx,q=g[b+i]+(g[b+i1]-g[b+i])*fx;out[y*size+x]=p+(q-p)*fy}}
 return out
}
const sum=(...l)=>{const o=new Float32Array(l[0][0].length);let w=0;for(const [a,k] of l){w+=k;for(let i=0;i<o.length;i++)o[i]+=a[i]*k}for(let i=0;i<o.length;i++)o[i]/=w;return o}
async function atlas(){
 const T='public/terrain/',up=async(f,c)=>sharp(T+f).removeAlpha().resize(W,HH,{kernel:'lanczos3'}).raw().toBuffer()
 const [alb,p3,ro]=await Promise.all(['albedo.webp','pbr.webp','rough.webp'].map(up)),pbr=Buffer.alloc(W*HH*4)
 for(let i=0;i<W*HH;i++){pbr[i*4]=p3[i*3];pbr[i*4+1]=p3[i*3+1];pbr[i*4+2]=p3[i*3+2];pbr[i*4+3]=ro[i*3]}
 const mottle=sum([noise(9,1),.8],[noise(23,2),.9],[noise(61,3),.7],[noise(149,4),.5]),grit=sum([noise(173,5),1],[noise(341,6),1],[noise(512,7),.8]),moss=sum([noise(5,8),1],[noise(13,9),.8],[noise(47,10),.5]),wob=noise(37,11),wob2=noise(41,12)
 const each=(layer,f)=>{const ox=layer%COLS*N,oy=Math.floor(layer/COLS)*N;for(let y=0;y<N;y++)for(let x=0;x<N;x++)f(x,y,(oy+y)*W+ox+x,y*N+x)}
 const slope=(h,x,y,k)=>[(h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N])*k,(h[(y+1)%N*N+x]-h[(y+N-1)%N*N+x])*k]
 // A sheet of stones: `who` says for every pixel which stone it is on and how far in from its edge, in pixels.
 const lay=(layer,{who,ramp,joint,bevel,sink=.12,warm=.26,only})=>{
  const H=new Float32Array(N*N),D=new Float32Array(N*N),S=new Array(N*N);each(layer,(x,y,o,i)=>{const w=who(x+(wob[i]-.5)*5,y+(wob2[i]-.5)*5,x,y);if(!w){S[i]=null;H[i]=.3+.2*mottle[i];return}const [s,d]=w;D[i]=d+(mottle[i]-.5)*4;S[i]=s
   // Worn round at the edge, a little hollow or leaning on top, pitted all over.
   const e=smooth(0,bevel,D[i]);H[i]=sink+(.62-sink)*Math.sqrt(e)+.2*s.h*e+(s.tx*(w[2]??0)+s.ty*(w[3]??0))*e+(mottle[i]-.5)*.2*e+(grit[i]-.5)*.10*e-(s.pit&&mottle[i]<.36?.06:0)*e+(1-e)*(grit[i]-.5)*.12})
  each(layer,(x,y,o,i)=>{const s=S[i];if(!s&&only)return
   const e=s?smooth(-1,bevel*.45,D[i]):0,[gx,gy]=slope(H,x,y,2.6)
   const t=Math.min(.999,Math.max(0,s?s.c+(mottle[i]-.5)*.85+(grit[i]-.5)*.35:0))*(ramp.length-1),k=Math.floor(t);let c=s?mix(ramp[k],ramp[k+1],t-k):joint[0]
   if(s){c=c.map((v,q)=>v*(1+(s.w-.5)*[.16,.02,-.18][q]*warm*2));const rim=1-smooth(bevel*.4,bevel*1.5,D[i]);c=c.map(v=>v*(1+.13*rim*(.5+mottle[i])));c=c.map(v=>v*(.86+.28*H[i]/.8))}
   // Earth lies between the stones, and moss where it stays damp; both creep over the lowest edges.
   const damp=smooth(.5,.66,moss[i]),soil=mix(mix(joint[0],joint[1],grit[i]),mix(joint[2],joint[3],grit[i]),damp);c=mix(soil,c,e);if(s)c=mix(c,joint[2],.34*damp*(1-smooth(bevel*.6,bevel*2.4,D[i]))+.12*damp*smooth(.6,.75,mottle[i]))
   for(let q=0;q<3;q++)alb[o*3+q]=Math.max(0,Math.min(255,c[q]))
   const l=Math.hypot(gx,gy,.36);pbr[o*4]=(-gx/l*.5+.5)*255;pbr[o*4+1]=(-gy/l*.5+.5)*255;pbr[o*4+2]=Math.max(0,Math.min(1,H[i]))*255;pbr[o*4+3]=255*(s?.96-.22*e*(.4+.6*mottle[i]):.97)
  })
 }
 const stone=r=>({h:r(),c:.12+.76*r(),w:r(),tx:(r()-.5)*.16,ty:(r()-.5)*.16,pit:r()<.4})
 // Courses of stones: heights vary, no joint stands over another, corners are never quite square.
 const courses=(rows,r,[lo,hi],x0,x1,gap)=>{
  const wrap=x1-x0>=N,y=[0];for(let i=0;i<rows;i++)y.push(y[i]+.88+.24*r());const k=N/y[rows],list=[]
  let last=[]
  for(let i=0;i<rows;i++){
   const a=y[i]*k,b=y[i+1]*k,h=b-a,row=[],shift=wrap?0:(r()-.5)*26,X0=wrap?r()*h:x0+shift,L=wrap?N:x1+(r()-.5)*26-X0
   const n=Math.max(1,Math.round(L/(h*(lo+hi)/2)));let best=null;for(let t=0;t<14;t++){const w=Array.from({length:n},()=>lo+(hi-lo)*r()),s=w.reduce((p,q)=>p+q,0),cut=[0];for(const q of w)cut.push(cut.at(-1)+q/s*L);const c=cut.map(q=>q+X0);let near=1e9;for(const p of c.slice(wrap?0:1,wrap?undefined:-1))for(const q of last)near=Math.min(near,Math.abs(p-q),wrap?Math.abs(Math.abs(p-q)-N):1e9);if(!best||near>best[0])best=[near,c]}
   last=best[1];for(let j=0;j<n;j++)row.push({a,b,l:last[j],r:last[j+1],j:Array.from({length:8},()=>(r()-.5)*h*.09),...stone(r)});list.push(row)
  }
  return (x,y)=>{
   const Y=(y%N+N)%N;let i=list.findIndex(q=>Y<q[0].b);if(i<0)i=rows-1
   for(const row of [list[i]])for(const s of row)for(const m of wrap?[0,-N,N]:[0]){
    const u=(x-m-s.l)/(s.r-s.l);if(u<0||u>=1)continue;const v=(Y-s.a)/(s.b-s.a),J=s.j,L=s.l+J[0]*(1-v)+J[1]*v,R=s.r+J[2]*(1-v)+J[3]*v,A=s.a+J[4]*(1-u)*.6+J[5]*u*.6,B=s.b+J[6]*(1-u)*.6+J[7]*u*.6
    const dx=Math.min(x-m-L,R-x+m)-gap,dy=Math.min(Y-A,B-Y)-gap,rad=9;return [s,dx<rad&&dy<rad?rad-Math.hypot(rad-dx,rad-dy):Math.min(dx,dy),u-.5,v-.5]
   }
   return null
  }}
 const beige=[0x65645f,0x88867f,0xa4a299,0xbbb8ae,0xd1cdc2].map(hex),soil=[0x3a2c1c,0x57432a,0x3c4a1e,0x5f6f2c].map(hex)
 lay(1,{who:courses(17,random(4101),[1.7,3.1],84,N-84,2.8),ramp:beige,joint:soil,bevel:9,only:true})
 // Verge of the paved way: earth and the odd tuft, no straight edge.
 lay(14,{who:courses(9,random(5202),[.86,1.35],0,N,3.2),ramp:[0x625c54,0x7c756b,0x938b7f,0xa69d90,0xb9b0a1].map(hex),joint:soil,bevel:10})
 {
  // Flagstones: broken slabs fitted into each other.
  const r=random(6303),P=[];for(let t=0;t<9000&&P.length<30;t++){const p=[110+r()*(N-220),r()*N];if(P.every(q=>Math.hypot(p[0]-q[0],Math.min(Math.abs(p[1]-q[1]),N-Math.abs(p[1]-q[1])))>126))P.push(Object.assign(p,stone(r)))}
  lay(7,{who:(x,y,px)=>{if(px<74+22*Math.sin(y/N*TAU*3)||px>N-74+22*Math.sin(y/N*TAU*2+1))return null;let a=1e9,b=1e9,s,t;for(const p of P)for(const m of [0,-N,N]){const d=(x-p[0])**2+(y-p[1]-m)**2;if(d<a){b=a;t=s;a=d;s=[p,m]}else if(d<b){b=d;t=[p,m]}}const L=Math.hypot(s[0][0]-t[0][0],s[0][1]+s[1]-t[0][1]-t[1]);return [s[0],(b-a)/2/L-4.5,(x-s[0][0])/200,(y-s[0][1]-s[1])/200]},ramp:beige,joint:soil,bevel:13,only:true})
 }
 // Everything else: grain. Asphalt shows its chippings, earth its crumbs, rock its pits.
 const GRAIN={0:[.17,.5],2:[.1,.4],3:[.13,.6],4:[.13,.6],5:[.06,.3],6:[.12,.5],8:[.05,.2],9:[.06,.25],10:[.11,.7],11:[.09,.4],12:[.10,.4],13:[.09,.4]}
 for(const [l,[c,n]] of Object.entries(GRAIN))each(+l,(x,y,o,i)=>{const g=(grit[i]-.5)*2,m=(mottle[i]-.5)*2,k=1+c*(g*.9+m*.6),[gx,gy]=slope(grit,x,y,n*24);for(let q=0;q<3;q++)alb[o*3+q]=Math.max(0,Math.min(255,alb[o*3+q]*k));pbr[o*4]=Math.max(0,Math.min(255,pbr[o*4]-gx));pbr[o*4+1]=Math.max(0,Math.min(255,pbr[o*4+1]-gy))})
 await Promise.all([sharp(alb,{raw:{width:W,height:HH,channels:3}}).webp({quality:93,effort:3}).toFile(OUT+'/terrain_albedo.webp'),sharp(pbr,{raw:{width:W,height:HH,channels:4}}).png({compressionLevel:4}).toFile(OUT+'/terrain_pbr.png')])
}
/** Wind sea on one square tile: many small waves that all fit it, most of them running with the wind. */
async function ripples(){
 const n=512,r=random(77),h=new Float64Array(n*n),gx=new Float64Array(n*n),gy=new Float64Array(n*n),xx=new Float64Array(n*n),yy=new Float64Array(n*n),xy=new Float64Array(n*n),wind=.35
 const C=new Float64Array(n),S=new Float64Array(n);for(let i=0;i<n;i++){C[i]=Math.cos(i/n*TAU);S[i]=Math.sin(i/n*TAU)}
 for(let q=0;q<150;q++){
  const k=5+42*r()**1.7,a=wind+(r()+r()+r()-1.5)*.95,kx=Math.round(Math.cos(a)*k),ky=Math.round(Math.sin(a)*k),K=Math.hypot(kx,ky);if(!K)continue;const A=1/K**1.55,p=Math.floor(r()*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const f=((kx*x+ky*y+p)%n+n)%n,c=C[f]*A,s=S[f]*A,o=y*n+x;h[o]+=c;gx[o]-=kx*s;gy[o]-=ky*s;xx[o]-=kx*kx*c;yy[o]-=ky*ky*c;xy[o]-=kx*ky*c}
 }
 const rms=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length),g=rms([...gx,...gy]),H=rms(h),L=rms(xx),o=Buffer.alloc(n*n*4),B=v=>Math.max(0,Math.min(255,Math.round(v)))
 // Light through a crest converges below it: the brighter, the less area it lands on.
 for(let i=0;i<n*n;i++){const f=.55/L,J=(1+f*xx[i])*(1+f*yy[i])-f*f*xy[i]*xy[i];o[i*4]=B(127.5+gx[i]/g*42);o[i*4+1]=B(127.5+gy[i]/g*42);o[i*4+2]=B(127.5+h[i]/H*42);o[i*4+3]=B(Math.min(1,.16/Math.max(.16,Math.abs(J)))*255)}
 await sharp(o,{raw:{width:n,height:n,channels:4}}).png().toFile(OUT+'/ripples.png')
}
/** Plaster, wood and stone, one under the other: how the surface leans (x, y) and how light it is. One tile is 2.4 m, 2 x .5 m, 1.2 m. */
export async function skins(out=OUT){
 const size=512,n=size*2,F=(a,b,s)=>noise(a,s,n,b),o=Buffer.alloc(size*size*4*3),orm=Buffer.alloc(size*size*4*4),r=random(99)
 const lay=(k,h,tone,lean)=>relief(k,size,h,tone,lean,o,orm)
 {// Lime plaster drawn on with a trowel: flat sweeps, each with a raised lip, and a few hair cracks.
  const h=sum([F(4,4,1),1],[F(11,11,2),.8],[F(37,37,3),.25],[F(130,130,4),.07]);for(let i=0;i<h.length;i++)h[i]*=1.4
  for(let q=0;q<260;q++){const cx=r()*n,cy=r()*n,a=r()*TAU,R=52+120*r(),L=.5+.9*r(),up=.05+.09*r(),T=10+18*r();for(let s=0;s<R*L*1.5;s++){const t=a+s/(R*1.5),x=cx+Math.cos(t)*R,y=cy+Math.sin(t)*R,e=Math.sin(Math.PI*s/(R*L*1.5));for(let d=-T;d<=2;d+=.8){const X=((Math.round(x+Math.cos(t)*d)%n)+n)%n,Y=((Math.round(y+Math.sin(t)*d)%n)+n)%n,i=Y*n+X;h[i]+=up*e*(d>-1.5?1:.35*(1+d/T))*.42}}}
  const g=F(9,9,5),f=F(180,180,6);lay(0,h,i=>1+(h[i]-1.0)*.16+(g[i]-.5)*.14+(f[i]-.5)*.06,3.4)}
 {// Sawn and weathered boards: long fibres that part round a knot, dark checks here and there.
  const f1=F(5,150,11),f2=F(9,300,12),f3=F(3,38,13),wave=F(4,7,14),big=F(3,9,15),h=new Float32Array(n*n),K=Array.from({length:5},()=>[r()*n,r()*n,14+14*r()]);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let Y=y+(wave[y*n+x]-.5)*92,k=0;for(const [a,b,s] of K){let dx=Math.abs(x-a),dy=y-b;dx=Math.min(dx,n-dx);dy=(dy+n*1.5)%n-n/2;const e=Math.exp(-(dx*dx/(s*s*9)+dy*dy/(s*s*6)));Y+=dy*e*-.75;k=Math.max(k,Math.exp(-(dx*dx+dy*dy*3)/(s*s)))}const j=((Math.floor(Y)%n)+n)%n*n+x;h[y*n+x]=.5*f1[j]+.3*f2[j]+.5*f3[j]-.42*k-(f1[j]<.2?.25:0)}
  lay(1,h,i=>1+(h[i]-.62)*.62+(big[i]-.5)*.22,2.0)}
 {// Hewn stone: broad dents, grain, pits.
  const h=sum([F(7,7,21),1],[F(19,19,22),.9],[F(53,53,23),.6],[F(140,140,24),.45],[F(256,256,25),.3]),p=F(44,44,26);for(let i=0;i<h.length;i++)if(p[i]>.8)h[i]-=(p[i]-.8)*.8
  lay(2,h,i=>1+(h[i]-.5)*.85,3.6)}
 // Planished iron. Overlapping hammer marks with narrow lips, no bright chrome.
 {
  const h=sum([F(12,12,31),1],[F(58,58,32),.65],[F(390,390,33),.3])
  for(let j=0;j<520;j++){
   const a=Math.floor(r()*n),b=Math.floor(r()*n),R=9+26*r()
   for(let y=-Math.ceil(R);y<=R;y++)for(let x=-Math.ceil(R);x<=R;x++){
    const u=(x*x+y*y)/(R*R)
    if(u<1)h[((a+x)&(n-1))+n*((b+y)&(n-1))]+=(.68*u-.34)*(1-u)**2
   }
  }
  lay(3,h,i=>1+(h[i]-.5)*.45,2.1)
 }
 await Promise.all([['skins',o,3],['skins_orm',orm,4]].map(([id,data,channels])=>
  sharp(data,{raw:{width:size,height:size*4,channels}}).png().toFile(out+'/'+id+'.png')))
}
export async function ground(out=OUT){OUT=out;await Promise.all([atlas(),ripples(),skins()])}
if(process.argv[1]?.endsWith('ground.mjs'))await ground(process.argv[2])

// Browser atlas made from the same four finishes. Linear RGB, no colour transform.
// Four texels of periodic padding keep neighbouring materials out of the mip chain.
export async function webRelief(folder,file){
 const size=256,side=size-8
 const read=async (name,channels)=>{
  const {data,info}=await sharp(folder+'/'+name+'.png').raw().toBuffer({resolveWithObject:true})
  if(info.channels!==channels||info.height!==info.width*4)throw Error(name)
  return data
 }
 const [maps,orm]=await Promise.all([read('skins',3),read('skins_orm',4)])
 const out=Buffer.alloc(512*512*3)
 for(let k=0;k<4;k++){
  const raw=Buffer.alloc(512*512*3)
  for(let i=0;i<512*512;i++){
   const j=k*512*512+i
   raw[3*i]=maps[j*3];raw[3*i+1]=maps[j*3+1]
   raw[3*i+2]=Math.min(255,Math.round(maps[j*3+2]*(.42+.58*orm[j*4]/255)*(1+.16*(orm[j*4+3]/255-.5))))
  }
  const tile=await sharp(raw,{raw:{width:512,height:512,channels:3}}).resize(side,side).raw().toBuffer()
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=((y+side-4)%side*side+(x+side-4)%side)*3
   out.set(tile.subarray(i,i+3),3*((y+(k>>1)*size)*512+x+(k&1)*size))
  }
 }
 await sharp(out,{raw:{width:512,height:512,channels:3}}).png().toFile(file)
}
