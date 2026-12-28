// Looks out from the driver's eye all round and tells where daylight comes through that no window lets in (backs of sheets hide nothing, as in the game): node leak.mjs 01 02 …
import {Kit} from '../wildter/kit.mjs'
import {build} from './car.mjs'
const N=420
for(const id of process.argv.slice(2)){
 const c=(await import(`./w${id}.mjs`)).default,k=new Kit(),i=build(k,c,['body','inside','under']),s=i.s,holes=[]
 for(const [n,eye] of [['on',i.eye],['yan',[-i.eye[0],i.eye[1],i.eye[2]]]])for(let face=0;face<6;face++){
  // The six sides of a box about the eye, only whether anything is there.
  const ax=face>>1,sg=face&1?-1:1,u=(ax+1)%3,v=(ax+2)%3,hit=new Uint8Array(N*N)
  for(const {p,m} of k.t){const gl=m.name==='glass';let P=p.map(q=>[(q[u]-eye[u]),(q[v]-eye[v]),(q[ax]-eye[ax])*sg]);if(P.every(q=>q[2]<.01))continue
   if(P.some(q=>q[2]<.01)){const o=[];for(let a=0;a<3;a++){const A=P[a],B=P[(a+1)%3];if(A[2]>=.01)o.push(A);if((A[2]>=.01)!==(B[2]>=.01)){const t=(.01-A[2])/(B[2]-A[2]);o.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,.01])}}P=o}
   const Q=P.map(q=>[(q[0]/q[2]+1)*N/2,(q[1]/q[2]+1)*N/2]);for(let f=1;f+1<Q.length;f++){const [a,b,d]=[Q[0],Q[f],Q[f+1]],D=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);if(!D||(!gl&&D*sg>0))continue
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0])-.5)),x1=Math.min(N-1,Math.ceil(Math.max(a[0],b[0],d[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1])-.5)),y1=Math.min(N-1,Math.ceil(Math.max(a[1],b[1],d[1])))
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(hit[y*N+x])continue;const X=x+.5,Y=y+.5,w1=((X-a[0])*(d[1]-a[1])-(d[0]-a[0])*(Y-a[1]))/D,w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/D;if(w1>=-1e-6&&w2>=-1e-6&&w1+w2<=1.000001)hit[y*N+x]=1}}}
  // Neighbouring open points are one gap; say where its middle leaves the car.
  for(let q=0;q<N*N;q++){if(hit[q])continue;let st=[q],m=0,sx=0,sy=0,near=1e9;const all=[];hit[q]=1;while(st.length){const w=st.pop(),x=w%N,y=(w-x)/N;m++;sx+=x;sy+=y;all.push([x,y]);for(const [e,g] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+e,Y=y+g;if(X>=0&&Y>=0&&X<N&&Y<N&&!hit[Y*N+X]){hit[Y*N+X]=1;st.push(Y*N+X)}}}
   if(m<4)continue;/* the open point nearest to the middle */for(const [x,y] of all){const e=Math.hypot(x-sx/m,y-sy/m);if(e<near){near=e;st=[x,y]}}[sx,sy]=st.map(v=>v*m);const d=[0,0,0];d[u]=(sx/m+.5)/N*2-1;d[v]=(sy/m+.5)/N*2-1;d[ax]=sg;const T=Math.min(...[[0,s.hw-.04],[2,d[2]>0?s.NOSE:-s.TAIL0]].map(([a,L])=>d[a]?(L*Math.sign(d[a])*(a===2?1:1)-eye[a])/d[a]:1e9).filter(t=>t>0));holes.push([m,n,eye.map((e,j)=>+(e+d[j]*T).toFixed(2))])}
 }
 holes.sort((a,b)=>b[0]-a[0]);console.log(id,holes.length?`${holes.length} delik `+holes.slice(0,7).map(([m,n,p])=>`${n} ${m}@${p}`).join(' | '):'kapali')
}
