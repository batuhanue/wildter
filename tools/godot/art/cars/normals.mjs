// Normals that are not a number, have no length, or look away from the face they belong to: node normals.mjs 07 31 …
import {Kit,finish} from '../wildter/kit.mjs'
import {build} from './car.mjs'
for(const id of process.argv.slice(2)){const k=new Kit(false);build(k,(await import(`./w${id}.mjs`)).default,['body','inside','under','wheels']);const g=finish(k,{rays:1}),P=g.pos,N=g.nor,I=g.idx,bad={nan:[],zero:[],turned:[]},n=g.nor.length/(g.pos.length/3)
 const at=i=>[P[i*3],P[i*3+1],P[i*3+2]],nr=i=>[N[i*n],N[i*n+1],N[i*n+2]];let area=0
 for(let t=0;t<I.length;t+=3){const [a,b,c]=[at(I[t]),at(I[t+1]),at(I[t+2])],u=b.map((v,j)=>v-a[j]),w=c.map((v,j)=>v-a[j]),x=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...x),q=[0,1,2].map(j=>nr(I[t+j]));const mid=a.map((v,j)=>+((v+b[j]+c[j])/3).toFixed(2)).join(',')
  if(q.some(m=>m.some(v=>!Number.isFinite(v))))bad.nan.push([l/2,mid]);else if(q.some(m=>Math.hypot(...m)<.5))bad.zero.push([l/2,mid]);else if(l>2e-4&&q.every(m=>(m[0]*x[0]+m[1]*x[1]+m[2]*x[2])>0))bad.turned.push([l/2,mid])}
 console.log(id,I.length/3,Object.entries(bad).map(([n,l])=>n+' '+l.length+(l.length?' ('+(l.reduce((a,b)=>a+b[0],0)*1e4).toFixed(0)+' cm²: '+l.sort((a,b)=>b[0]-a[0]).slice(0,4).map(q=>q[1]).join(' | ')+')':'')).join('  '))}
