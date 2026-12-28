// Looks at cars without the game: node see.mjs out.png 03 [view=front,back,side] [rays=6] [size=900x560] [raw=path: the passes for the catalogue's drawing] [parts=...] [no=glass,...] [eye=x,y,z at=x,y,z fov=30]
import fs from 'node:fs'
import zlib from 'node:zlib'
import {Kit,finish,BONES} from '../wildter/kit.mjs'
import {build} from './car.mjs'
const [out,id,...rest]=process.argv.slice(2),o=Object.fromEntries(rest.map(a=>a.split('=')))
const VIEW={front:['4.6,2.0,6.2','0,.72,.1',27],back:['-4.6,2.1,-6.2','0,.75,-.1',27],side:['9,1.2,0','0,.8,0',30],other:['-4.6,2.0,6.2','0,.72,.1',27],top:['0,9,.01','0,0,0',33],under:['3.5,-3.2,3.5','0,.4,0',30],face:['0,1.1,8','0,.8,0',18],cab:['.36,1.32,-.30','.05,.85,1.2',78],seat:['-.1,1.55,.9','0,.75,-.9',85],rear:['0,1.1,-8','0,.8,0',18]}
const c=(await import(`./w${id}.mjs`)).default,k=new Kit(!!o.far);const info=build(k,c,(o.parts??'body,inside,under,wheels').split(','))
const no=(o.no??'').split(',');k.t=k.t.filter(q=>!no.includes(BONES[q.b])&&!no.includes(q.m.name))
const g=finish(k,{rays:+(o.rays??6)}),n=g.pos.length/3,[W,H]=(o.size??'900x560').split('x').map(Number),S=2,w=W*S,h=H*S
console.log(id,k.t.length,'tris',n,'points')
const EXTRA=4000;for(const [a,z] of [['pos',3],['nor',3],['col',4],['dat',4]]){const b=new Float64Array((n+EXTRA)*z);b.set(g[a]);g[a]=b}
const U=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sun=U([.55,.75,.45]),lin=Float32Array.from({length:256},(_,v)=>(v/255)**2.2)
function shot(eye,at,fov,fit){
 const z=new Float32Array(w*h).fill(1e9),px=new Float32Array(w*h*3),f=fit?fit[0]*w/(fit[3]-fit[1]):h/2/Math.tan(fov*Math.PI/360),CX=fit?(1344-fit[1])*w/(fit[3]-fit[1]):w/2,CY=fit?(756-fit[2])*w/(fit[3]-fit[1]):h/2,F=U(at.map((v,i)=>v-eye[i])),R=U(X(F,[0,1,0])),V=X(R,F)
 for(let i=0;i<w*h;i++){px[i*3]=.42;px[i*3+1]=.5;px[i*3+2]=.55}
 const P=new Float32Array((n+EXTRA)*3);for(let i=0;i<n;i++){const a=g.pos[i*3]-eye[0],b=g.pos[i*3+1]-eye[1],c=g.pos[i*3+2]-eye[2],Z=a*F[0]+b*F[1]+c*F[2];P[i*3]=CX+(a*R[0]+b*R[1]+c*R[2])/Z*f;P[i*3+1]=CY-(a*V[0]+b*V[1]+c*V[2])/Z*f;P[i*3+2]=Z}
 // What crosses the eye's own plane is cut there.
 const RAW=o.raw&&{nor:new Float32Array(w*h*3),alb:new Uint8Array(w*h*4)}
 const idx=[];{let m=n;const NZ=.031,cl=(a,b)=>{const t=(NZ-P[a*3+2])/(P[b*3+2]-P[a*3+2]);if(m>=n+EXTRA)return a;for(let i=0;i<3;i++){g.pos[m*3+i]=g.pos[a*3+i]*(1-t)+g.pos[b*3+i]*t;g.nor[m*3+i]=g.nor[a*3+i]*(1-t)+g.nor[b*3+i]*t}for(let i=0;i<4;i++){g.col[m*4+i]=g.col[a*4+i];g.dat[m*4+i]=g.dat[a*4+i]}const a_=g.pos[m*3]-eye[0],b_=g.pos[m*3+1]-eye[1],c_=g.pos[m*3+2]-eye[2],Z=a_*F[0]+b_*F[1]+c_*F[2];P[m*3]=CX+(a_*R[0]+b_*R[1]+c_*R[2])/Z*f;P[m*3+1]=CY-(a_*V[0]+b_*V[1]+c_*V[2])/Z*f;P[m*3+2]=Z;return m++}
  for(let T=0;T<g.idx.length;T+=3){const q=[g.idx[T],g.idx[T+1],g.idx[T+2]],o=q.map(i=>P[i*3+2]<NZ),c=o.filter(Boolean).length;if(c===3)continue;if(!c){idx.push(...q);continue}const l=[];q.forEach((a,i)=>{const b=q[(i+1)%3];if(!o[i])l.push(a);if(o[i]!==o[(i+1)%3])l.push(cl(a,b))});for(let i=1;i+1<l.length;i++)idx.push(l[0],l[i],l[i+1])}}
 for(const pass of [0,1])for(let T=0;T<idx.length;T+=3){
  const A=idx[T],B=idx[T+2],C=idx[T+1],glass=(g.dat[A*4+2]&15)===13;if(glass!==!!pass)continue
  const ax=P[A*3],ay=P[A*3+1],az=P[A*3+2],bx=P[B*3],by=P[B*3+1],bz=P[B*3+2],cx=P[C*3],cy=P[C*3+1],cz=P[C*3+2];if(az<.03||bz<.03||cz<.03)continue;const D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(D>=0)continue
  const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));if(x1<x0||y1<y0)continue
  const c4=A*4,r0=lin[g.col[c4]],g0=lin[g.col[c4+1]],b0=lin[g.col[c4+2]],ro=g.dat[c4]/255,me=g.dat[c4+1]/255,col=[r0,g0,b0],e4=2/(ro**4+.001)*.5
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const Y=y+.5,XX=x+.5,u=((cx-bx)*(Y-by)-(cy-by)*(XX-bx))/D;if(u<0)continue;const v=((ax-cx)*(Y-cy)-(ay-cy)*(XX-cx))/D;if(v<0)continue;const t=1-u-v;if(t<0)continue
   const Z=1/(u/az+v/bz+t/cz),I=y*w+x;if(Z>=z[I])continue;if(!glass)z[I]=Z
   const m0=u/az*Z,m1=v/bz*Z,m2=t/cz*Z;let nx=m0*g.nor[A*3]+m1*g.nor[B*3]+m2*g.nor[C*3],ny=m0*g.nor[A*3+1]+m1*g.nor[B*3+1]+m2*g.nor[C*3+1],nz=m0*g.nor[A*3+2]+m1*g.nor[B*3+2]+m2*g.nor[C*3+2],l=1/(Math.hypot(nx,ny,nz)||1);nx*=l;ny*=l;nz*=l
   let vx=m0*g.pos[A*3]+m1*g.pos[B*3]+m2*g.pos[C*3]-eye[0],vy=m0*g.pos[A*3+1]+m1*g.pos[B*3+1]+m2*g.pos[C*3+1]-eye[1],vz=m0*g.pos[A*3+2]+m1*g.pos[B*3+2]+m2*g.pos[C*3+2]-eye[2];l=1/Math.hypot(vx,vy,vz);vx*=l;vy*=l;vz*=l
   const ao=(m0*g.col[A*4+3]+m1*g.col[B*4+3]+m2*g.col[C*4+3])/255,nv=-(nx*vx+ny*vy+nz*vz),rx=vx+2*nv*nx,ry=vy+2*nv*ny,rz=vz+2*nv*nz,fr=.04+.96*(1-Math.max(0,nv))**5,nl=Math.max(0,nx*sun[0]+ny*sun[1]+nz*sun[2]),q=(1-Math.max(0,ry))**3,s=ry>0?[.45+.2*q,.6+.15*q,.85]:[.2,.19,.16],rs=Math.max(0,rx*sun[0]+ry*sun[1]+rz*sun[2]),sp=rs**e4*(1-ro)*2
   if(RAW){if(glass)RAW.alb[I*4+3]=128;else{RAW.nor.set([nx,ny,nz],I*3);RAW.alb.set([g.col[c4],g.col[c4+1],g.col[c4+2],255],I*4)}}
   for(let e=0;e<3;e++){const F0=me*col[e]+(1-me)*fr*(1-ro),dif=col[e]*(1-me)*(1.5*nl*Math.min(1,ao*1.6)+(.35+.25*ny)*ao*(.95+e*.075)+.03),val=dif+F0*(s[e]*ao+sp*nl);px[I*3+e]=glass?px[I*3+e]*.72+F0*s[e]*1.3+sp*.05:val}
  }}
 if(RAW){for(const [k,a] of [['px',px],['z',z],['nor',RAW.nor],['alb',RAW.alb]])fs.writeFileSync(`${o.raw}.${k}`,Buffer.from(a.buffer));fs.writeFileSync(o.raw+'.json',JSON.stringify({w,h,eye,at,fov}))}
 const big=Buffer.alloc(W*H*3);for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let i=0;i<3;i++){let s=0;for(let a=0;a<S;a++)for(let b=0;b<S;b++)s+=Math.min(1,px[((y*S+a)*w+x*S+b)*3+i]);big[(y*W+x)*3+i]=255*(s/S/S)**(1/2.2)}
 return big
}
// fit=f,x0,y0,x1,y1: a window of a 2688 x 1512 picture, for laying a car over its own photograph
const jobs=o.fit?[[o.eye.split(',').map(Number),o.at.split(',').map(Number),30,o.fit.split(',').map(Number)]]:o.shots?o.shots.split(';').map(q=>{if(VIEW[q]){const [e,a,f]=VIEW[q];return q==='cab'?[info.eye,info.look,f]:[e.split(',').map(Number),a.split(',').map(Number),f]}const v=q.split(',').map(Number);return [v.slice(0,3),v.slice(3,6),v[6]]}):o.eye?[[o.eye.split(',').map(Number),(o.at??'0,.7,0').split(',').map(Number),+(o.fov??30)]]:(o.view??'front,back').split(',').map(v=>{const [e,a,f]=VIEW[v];const big=Math.max(1,(c.nose-c.rear[0][1])/4.6);const inn=v==='cab'||v==='seat';return [(inn&&info.eye&&v==='cab'?info.eye:e.split(',').map((q,i)=>inn?+q:q*big)),inn&&info.look&&v==='cab'?info.look:a.split(',').map((q,i)=>+q+(i===1&&!inn&&c.yy?c.yy:0)),f]})
const cols=Math.min(jobs.length,+(o.cols??2)),rows=Math.ceil(jobs.length/cols),TW=W*cols,TH=H*rows,all=Buffer.alloc(TW*TH*3);jobs.forEach((j,i)=>{const b=shot(...j),X0=(i%cols)*W,Y0=Math.floor(i/cols)*H;for(let y=0;y<H;y++)b.copy(all,((Y0+y)*TW+X0)*3,y*W*3,(y+1)*W*3)})
const crc=b=>{let c=~0;for(const v of b){c^=v;for(let q=0;q<8;q++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0},chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),e=Buffer.alloc(4);l.writeUInt32BE(d.length);e.writeUInt32BE(crc(b));return Buffer.concat([l,b,e])}
const head=Buffer.alloc(13);head.writeUInt32BE(TW,0);head.writeUInt32BE(TH,4);head.set([8,2,0,0,0],8);const raw=Buffer.alloc((TW*3+1)*TH);for(let y=0;y<TH;y++)all.copy(raw,y*(TW*3+1)+1,y*TW*3,(y+1)*TW*3)
fs.writeFileSync(out,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))
