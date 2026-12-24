import {joins,type Join} from '../roadNet.ts'
// Shortest drive along the road network, for the map's route line and for what a haul pays. Roads are polylines sampled
// every ~2 m; consecutive samples are linked, and roads only at their real junctions (roadNet.ts).
type Line={x:ArrayLike<number>,z:ArrayLike<number>,width?:number}

export class RoadGraph{
 x:Float32Array;z:Float32Array
 private adj:number[][]
 private cell=new Map<string,number[]>()
 constructor(roads:Line[],at:Join[]=joins(roads),step=3){
  const xs:number[]=[],zs:number[]=[],adj:number[][]=[],keep=roads.map(()=>new Set<number>()),node=roads.map(()=>new Map<number,number>())
  for(const [a,i,b,j] of at){keep[a].add(i);keep[b].add(j)}
  roads.forEach((r,k)=>{
   let prev=-1
   for(let i=0;i<r.x.length;i++){
    if(i%step&&i<r.x.length-1&&!keep[k].has(i))continue
    const n=xs.length;xs.push(r.x[i]);zs.push(r.z[i]);adj.push([]);node[k].set(i,n)
    if(prev>=0){adj[prev].push(n);adj[n].push(prev)}
    prev=n
   }
  })
  for(const [a,i,b,j] of at){const m=node[a].get(i)!,n=node[b].get(j)!;adj[m].push(n);adj[n].push(m)}
  this.x=Float32Array.from(xs);this.z=Float32Array.from(zs);this.adj=adj
  for(let i=0;i<xs.length;i++){const k=this.key(xs[i],zs[i]);(this.cell.get(k)??this.cell.set(k,[]).get(k)!).push(i)}
 }
 private key(x:number,z:number){return Math.floor(x/40)+','+Math.floor(z/40)}
 private near(x:number,z:number,r:number){
  const out:number[]=[]
  for(let a=Math.floor((x-r)/40);a<=Math.floor((x+r)/40);a++)for(let b=Math.floor((z-r)/40);b<=Math.floor((z+r)/40);b++)out.push(...(this.cell.get(a+','+b)??[]))
  return out
 }
 nearest(x:number,z:number){
  let best=-1,d=Infinity
  for(const r of [40,120,400,3000]){
   for(const i of r<3000?this.near(x,z,r):this.x.keys()){const e=Math.hypot(this.x[i]-x,this.z[i]-z);if(e<d){d=e;best=i}}
   if(best>=0&&d<=r)break
  }
  return {node:best,distance:d}
 }
 // Route from a point to a point: off-road legs to and from the nearest road samples.
 route(ax:number,az:number,bx:number,bz:number):{points:[number,number][],length:number,cut?:boolean}{
  const direct=Math.hypot(bx-ax,bz-az)
  const a=this.nearest(ax,az),b=this.nearest(bx,bz)
  if(a.node<0||b.node<0||a.distance+b.distance>=direct)return {points:[[ax,az],[bx,bz]],length:direct}
  const n=this.x.length,dist=new Float64Array(n).fill(Infinity),from=new Int32Array(n).fill(-1)
  const heap:[number,number][]=[[0,a.node]];dist[a.node]=0
  while(heap.length){
   const [d,u]=pop(heap)
   if(d>dist[u])continue
   if(u===b.node)break
   for(const v of this.adj[u]){
    const nd=d+Math.hypot(this.x[u]-this.x[v],this.z[u]-this.z[v])
    if(nd<dist[v]){dist[v]=nd;from[v]=u;push(heap,[nd,v])}
   }
  }
  // No road leads there: the line is only the direction, and it says so.
  if(!Number.isFinite(dist[b.node]))return {points:[[ax,az],[bx,bz]],length:direct,cut:true}
  const path:[number,number][]=[[bx,bz]]
  for(let v=b.node;v>=0;v=from[v])path.push([this.x[v],this.z[v]])
  path.push([ax,az]);path.reverse()
  return {points:path,length:a.distance+dist[b.node]+b.distance}
 }
}

function push(h:[number,number][],e:[number,number]){
 h.push(e);let i=h.length-1
 while(i>0){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}
}
function pop(h:[number,number][]){
 const top=h[0],last=h.pop()!
 if(h.length){
  h[0]=last;let i=0
  for(;;){const l=i*2+1,r=l+1;let m=i
   if(l<h.length&&h[l][0]<h[m][0])m=l
   if(r<h.length&&h[r][0]<h[m][0])m=r
   if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}
 }
 return top
}
