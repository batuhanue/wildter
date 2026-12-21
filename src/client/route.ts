// Shortest drive along the road network, for the map's route line. Roads are polylines
// sampled every ~2 m; consecutive samples are linked, and samples of different roads that
// come within a few metres of each other are joined (junctions, road ends meeting a road).
type Line={x:ArrayLike<number>,z:ArrayLike<number>}

export class RoadGraph{
 x:Float32Array;z:Float32Array
 private adj:number[][]
 private cell=new Map<string,number[]>()
 constructor(roads:Line[],step=3,join=7){
  const xs:number[]=[],zs:number[]=[],adj:number[][]=[]
  for(const r of roads){
   let prev=-1
   for(let i=0;i<r.x.length;i+=step){
    const n=xs.length;xs.push(r.x[i]);zs.push(r.z[i]);adj.push([])
    if(prev>=0){adj[prev].push(n);adj[n].push(prev)}
    prev=n
   }
   const last=r.x.length-1
   if(last%step){const n=xs.length;xs.push(r.x[last]);zs.push(r.z[last]);adj.push([prev]);adj[prev].push(n)}
  }
  this.x=Float32Array.from(xs);this.z=Float32Array.from(zs);this.adj=adj
  for(let i=0;i<xs.length;i++){const k=this.key(xs[i],zs[i]);(this.cell.get(k)??this.cell.set(k,[]).get(k)!).push(i)}
  // Junctions: link to the nearest sample of every other road segment close by.
  for(let i=0;i<xs.length;i++)for(const j of this.near(xs[i],zs[i],join)){
   if(j<=i||adj[i].includes(j))continue
   if(Math.hypot(xs[i]-xs[j],zs[i]-zs[j])<join&&!this.linked(i,j,6)){adj[i].push(j);adj[j].push(i)}
  }
 }
 private key(x:number,z:number){return Math.floor(x/40)+','+Math.floor(z/40)}
 private near(x:number,z:number,r:number){
  const out:number[]=[]
  for(let a=Math.floor((x-r)/40);a<=Math.floor((x+r)/40);a++)for(let b=Math.floor((z-r)/40);b<=Math.floor((z+r)/40);b++)out.push(...(this.cell.get(a+','+b)??[]))
  return out
 }
 // Already connected within a few hops (same road): no shortcut needed.
 private linked(a:number,b:number,hops:number){
  let front=[a];const seen=new Set(front)
  for(let h=0;h<hops;h++){
   const next:number[]=[]
   for(const n of front)for(const m of this.adj[n]){if(m===b)return true;if(!seen.has(m)){seen.add(m);next.push(m)}}
   front=next
  }
  return false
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
 route(ax:number,az:number,bx:number,bz:number):{points:[number,number][],length:number}{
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
  if(!Number.isFinite(dist[b.node]))return {points:[[ax,az],[bx,bz]],length:direct}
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
