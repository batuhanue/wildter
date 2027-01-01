// Quick look at a model of this folder without the game: a small software picture, sun and sky only.
//  node tools/godot/art/preview.mjs out.png trade.ts:barn[:far] ... [--turn=.6] [--up=.35] [--size=760x520] [--zoom=1] [--at=x,y,z]
import fs from 'node:fs'
import zlib from 'node:zlib'
const args=process.argv.slice(2),opt=Object.fromEntries(args.filter(a=>a.startsWith('--')).map(a=>a.slice(2).split('='))),[out,...ids]=args.filter(a=>!a.startsWith('--'))
const [W,H]=(opt.size??'760x520').split('x').map(Number),SS=2,w=W*SS,h=H*SS,turns=(opt.turn??'.6').split(',').map(Number),up=+(opt.up??.3),cells=ids.flatMap(i=>turns.map(t=>[i,t])),cols=Math.min(cells.length,+(opt.cols??2)),rows=Math.ceil(cells.length/cols),big=Buffer.alloc(W*cols*H*rows*3)
// bake:<id>: a model as it is in the baked world, textures left out, stretched to the size of its first place.
const baked=id=>{
 const dir='.cache/godot-bake/',w=JSON.parse(fs.readFileSync(dir+'world.json')),bin=fs.readFileSync(dir+'world.bin'),get=(a,C)=>new C(Uint8Array.from(bin.subarray(a.o,a.o+a.n*4)).buffer),s=w.sites.find(s=>s.id===id),d=s?get(s.data,Float32Array).slice(4,7):[1,1,1]
 return w.models[id].map(p=>{const i=get(p.idx,Uint32Array),v=get(p.pos,Float32Array),c=p.col&&get(p.col,Float32Array),pos=[],col=[];for(let t=0;t<i.length;t+=3)for(const k of [i[t],i[t+2],i[t+1]])for(let a=0;a<3;a++){pos.push(v[k*3+a]*d[a]);col.push(c?c[k*3+a]:.35)}return [{attributes:{position:{array:pos},color:{array:col}}}]})
}
const film=x=>x*(1+x/2.56)/(1+x)*1.25,srgb=x=>{const v=film(Math.max(0,x));return 255*Math.min(1,Math.max(0,v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055))} // the game's picture is not burnt out either
for(const [k,[id,turn]] of cells.entries()){
 const [file,name,far]=id.split(':'),made=file==='bake'?baked(name):(await import('./'+file))[name](),list=made[far?1:0]
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const g of list){const p=g.attributes.position.array;for(let i=0;i<p.length;i++){lo[i%3]=Math.min(lo[i%3],p[i]);hi[i%3]=Math.max(hi[i%3],p[i])}}
 const c=opt.at?opt.at.split(',').map(Number):[0,1,2].map(i=>(lo[i]+hi[i])/2),R=Math.hypot(...[0,1,2].map(i=>hi[i]-lo[i]))/2,D=R*2.9,f=h*1.25*(+(opt.zoom??1))
 const e=[c[0]+Math.sin(turn)*Math.cos(up)*D,c[1]+Math.sin(up)*D,c[2]+Math.cos(turn)*Math.cos(up)*D],F=[0,1,2].map(i=>(c[i]-e[i])/D),Rr=[F[2],0,-F[0]],l=Math.hypot(...Rr);Rr[0]/=-l;Rr[2]/=-l;const U=[Rr[1]*F[2]-Rr[2]*F[1],Rr[2]*F[0]-Rr[0]*F[2],Rr[0]*F[1]-Rr[1]*F[0]]
 const z=new Float32Array(w*h).fill(1e9),px=new Float32Array(w*h*3);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*3,t=y/h;px[o]=.42+.1*t;px[o+1]=.55+.03*t;px[o+2]=.68-.2*t}
 const sun=[.45,.72,.53]
 const tri=(P,col,N,VN)=>{
  const q=P.map(p=>{const d=[p[0]-e[0],p[1]-e[1],p[2]-e[2]],Z=d[0]*F[0]+d[1]*F[1]+d[2]*F[2];return [w/2+(d[0]*Rr[0]+d[2]*Rr[2])/Z*f,h/2-(d[0]*U[0]+d[1]*U[1]+d[2]*U[2])/Z*f,Z]})
  if(q.some(a=>a[2]<.1))return;const A=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);if(A>=0&&!opt.two)return // backs are culled as in the game
  const x0=Math.max(0,Math.floor(Math.min(q[0][0],q[1][0],q[2][0]))),x1=Math.min(w-1,Math.ceil(Math.max(q[0][0],q[1][0],q[2][0]))),y0=Math.max(0,Math.floor(Math.min(q[0][1],q[1][1],q[2][1]))),y1=Math.min(h-1,Math.ceil(Math.max(q[0][1],q[1][1],q[2][1])))
  const lit=1.9*Math.max(0,N[0]*sun[0]+N[1]*sun[1]+N[2]*sun[2]),a=.42+.2*N[1]
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const X=x+.5,Y=y+.5,b=((q[2][0]-q[1][0])*(Y-q[1][1])-(q[2][1]-q[1][1])*(X-q[1][0]))/A,c2=((q[0][0]-q[2][0])*(Y-q[2][1])-(q[0][1]-q[2][1])*(X-q[2][0]))/A,d=1-b-c2;if(b<0||c2<0||d<0)continue
   const Z=1/(b/q[0][2]+c2/q[1][2]+d/q[2][2]),o=y*w+x;if(Z>=z[o])continue;z[o]=Z;let L=lit,am=a;if(VN){const n=[0,1,2].map(i=>b*VN[0][i]+c2*VN[1][i]+d*VN[2][i]),l=Math.hypot(...n)||1;L=1.9*Math.max(0,(n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2])/l);am=.42+.2*n[1]/l}for(let i=0;i<3;i++)px[o*3+i]=(b*col[0][i]+c2*col[1][i]+d*col[2][i])*(L*[1.05,1,.88][i]+am*[.85,1,1.2][i])
  }}
 let n=0;for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position.array,q=g.attributes.color.array,vn=g.attributes.normal&&!opt.flat?g.attributes.normal.array:null;for(let i=0;i<p.length;i+=9){n++;const P=[0,3,6].map(j=>[p[i+j],p[i+j+1],p[i+j+2]]),C=[0,3,6].map(j=>[q[i+j],q[i+j+1],q[i+j+2]]),a=P[1].map((v,j)=>v-P[0][j]),b=P[2].map((v,j)=>v-P[0][j]),N=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],L=Math.hypot(...N)||1;tri(P,C,N.map(v=>v/L),vn&&[0,3,6].map(j=>[vn[i+j],vn[i+j+1],vn[i+j+2]]))}}
 {const y=lo[1]<-.3?0:lo[1],G=R*1.6,N=[0,1,0],col=[.13,.17,.06];const a=[c[0]-G,y,c[2]-G],b=[c[0]+G,y,c[2]-G],d=[c[0]+G,y,c[2]+G],q=[c[0]-G,y,c[2]+G];tri([a,d,b],[col,col,col],N);tri([a,q,d],[col,col,col],N)}
 console.log(id,n,'triangles',lo.map((v,i)=>v.toFixed(2)+'..'+hi[i].toFixed(2)).join('  '))
 const X=k%cols*W,Y=Math.floor(k/cols)*H;for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let i=0;i<3;i++){let s=0;for(let a=0;a<SS;a++)for(let b=0;b<SS;b++)s+=px[((y*SS+a)*w+x*SS+b)*3+i];big[((Y+y)*W*cols+X+x)*3+i]=srgb(s/SS/SS)}
}
const crc=b=>{let c=~0;for(const v of b){c^=v;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0},chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),e=Buffer.alloc(4);l.writeUInt32BE(d.length);e.writeUInt32BE(crc(b));return Buffer.concat([l,b,e])}
const head=Buffer.alloc(13);head.writeUInt32BE(W*cols,0);head.writeUInt32BE(H*rows,4);head.set([8,2,0,0,0],8);const raw=Buffer.alloc((W*cols*3+1)*H*rows);for(let y=0;y<H*rows;y++)big.copy(raw,y*(W*cols*3+1)+1,y*W*cols*3,(y+1)*W*cols*3)
fs.writeFileSync(out,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))
