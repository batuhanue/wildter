// A quick look at the truck without the game: node see.mjs out.png eye=x,y,z at=x,y,z fov=30 [size=1000x620] [far=1] [parts=outside,inside,under,wheels] [no=glass,hood] [pose=doorL:0,1,0] [rays=8]
import fs from 'node:fs'
import zlib from 'node:zlib'
import {Kit,finish,BONES} from './kit.mjs'
const [out,...rest]=process.argv.slice(2),o=Object.fromEntries(rest.map(a=>a.split('=')))
const T=await import('./truck.mjs').catch(e=>{if(!/truck\.mjs/.test(e.message))throw e;return null}),B=await import('./body.mjs')
const k=new Kit(!!o.far);if(T)T.build(k,(o.parts??'outside,inside,under,wheels').split(','));else B.outside(k)
if(!(o.no??'').includes('glass')&&!T)B.glass(k)
const no=(o.no??'').split(',');k.t=k.t.filter(q=>!no.includes(BONES[q.b])&&!no.includes(q.m.name))
const g=finish(k,{rays:+(o.rays??8)}),n=g.pos.length/3,[W,H]=(o.size??'1000x620').split('x').map(Number),S=2,w=W*S,h=H*S
const eye=o.eye.split(',').map(Number),at=(o.at??'0,.2,0').split(',').map(Number),f=h/2/Math.tan(+(o.fov??30)*Math.PI/360)
const U=(a)=>{const l=Math.hypot(...a);return a.map(v=>v/l)},X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],F=U(at.map((v,i)=>v-eye[i])),R=U(X(F,[0,1,0])),V=X(R,F),sun=U([.55,.75,.45])
const z=new Float32Array(w*h).fill(1e9),px=new Float32Array(w*h*3),lin=v=>(v/255)**2.2
const sky=d=>d[1]>0?[.45+.2*(1-d[1])**3,.6+.15*(1-d[1])**3,.85]:[.20,.19,.16];for(let i=0;i<w*h;i++){px[i*3]=.42;px[i*3+1]=.5;px[i*3+2]=.55}
const P=[];for(let i=0;i<n;i++){const d=[0,1,2].map(a=>g.pos[i*3+a]-eye[a]),Z=d[0]*F[0]+d[1]*F[1]+d[2]*F[2];P.push([w/2+(d[0]*R[0]+d[1]*R[1]+d[2]*R[2])/Z*f,h/2-(d[0]*V[0]+d[1]*V[1]+d[2]*V[2])/Z*f,Z])}
const list=[[],[]];for(let i=0;i<g.idx.length;i+=3)list[(g.dat[g.idx[i]*4+2]&15)===13?1:0].push([g.idx[i],g.idx[i+2],g.idx[i+1]])
const draw=(t,glass)=>{
 const q=t.map(i=>P[i]);if(q.some(a=>a[2]<.03))return;const A=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);if(A>=0)return
 const x0=Math.max(0,Math.floor(Math.min(q[0][0],q[1][0],q[2][0]))),x1=Math.min(w-1,Math.ceil(Math.max(q[0][0],q[1][0],q[2][0]))),y0=Math.max(0,Math.floor(Math.min(q[0][1],q[1][1],q[2][1]))),y1=Math.min(h-1,Math.ceil(Math.max(q[0][1],q[1][1],q[2][1])))
 const c=t[0]*4,col=[0,1,2].map(i=>lin(g.col[c+i])),ro=g.dat[c]/255,me=g.dat[c+1]/255
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const Y=y+.5,XX=x+.5,b=((q[2][0]-q[1][0])*(Y-q[1][1])-(q[2][1]-q[1][1])*(XX-q[1][0]))/A,c2=((q[0][0]-q[2][0])*(Y-q[2][1])-(q[0][1]-q[2][1])*(XX-q[2][0]))/A,d=1-b-c2;if(b<0||c2<0||d<0)continue
  const Z=1/(b/q[0][2]+c2/q[1][2]+d/q[2][2]),I=y*w+x;if(Z>=z[I])continue;if(!glass)z[I]=Z
  const m=[b/q[0][2]*Z,c2/q[1][2]*Z,d/q[2][2]*Z],N=[0,0,0],p=[0,0,0];let ao=0;for(let a=0;a<3;a++){for(let e=0;e<3;e++){N[e]+=m[a]*g.nor[t[a]*3+e];p[e]+=m[a]*g.pos[t[a]*3+e]}ao+=m[a]*g.col[t[a]*4+3]/255}
  const nn=U(N),v=U(p.map((q,e)=>q-eye[e])),nv=-(nn[0]*v[0]+nn[1]*v[1]+nn[2]*v[2]),r=v.map((q,e)=>q+2*nv*nn[e]),fr=.04+.96*(1-Math.max(0,nv))**5,nl=Math.max(0,nn[0]*sun[0]+nn[1]*sun[1]+nn[2]*sun[2]),s=sky(r),rs=Math.max(0,r[0]*sun[0]+r[1]*sun[1]+r[2]*sun[2]),sp=rs**(2/(ro**4+.001)*.5)*(1-ro)*2
  for(let e=0;e<3;e++){const F0=me*col[e]+(1-me)*fr*(1-ro),dif=col[e]*(1-me)*(1.5*nl*Math.min(1,ao*1.6)+(.35+.25*nn[1])*ao*[.95,1,1.1][e]+.03),q=dif+F0*(s[e]*ao+sp*nl);px[I*3+e]=glass?px[I*3+e]*.72+F0*s[e]*1.3+sp*.05:q}
 }}
for(const t of list[0])draw(t);for(const t of list[1])draw(t,1)
const big=Buffer.alloc(W*H*3);for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let i=0;i<3;i++){let s=0;for(let a=0;a<S;a++)for(let b=0;b<S;b++)s+=Math.min(1,px[((y*S+a)*w+x*S+b)*3+i]);big[(y*W+x)*3+i]=255*(s/S/S)**(1/2.2)}
const crc=b=>{let c=~0;for(const v of b){c^=v;for(let q=0;q<8;q++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0},chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),e=Buffer.alloc(4);l.writeUInt32BE(d.length);e.writeUInt32BE(crc(b));return Buffer.concat([l,b,e])}
const head=Buffer.alloc(13);head.writeUInt32BE(W,0);head.writeUInt32BE(H,4);head.set([8,2,0,0,0],8);const raw=Buffer.alloc((W*3+1)*H);for(let y=0;y<H;y++)big.copy(raw,y*(W*3+1)+1,y*W*3,(y+1)*W*3)
fs.writeFileSync(out,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));console.log(out,k.t.length,'tris',n,'points')
