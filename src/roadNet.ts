// Where roads really meet: a road's end on another road, or two roads crossing. Each is a named place in both roads, so a
// way is found over junctions and never by jumping between two roads that only happen to run close to each other.
export type Way={id?:string,x:ArrayLike<number>,z:ArrayLike<number>,width?:number}
/** [road a, sample in a, road b, sample in b] */
export type Join=[number,number,number,number]

export function joins(roads:Way[],reach=9):Join[]{
 const out:Join[]=[],cell=new Map<number,[number,number][]>(),K=24,key=(a:number,b:number)=>(a+4096)*8192+b+4096
 roads.forEach((r,n)=>{for(let i=0;i<r.x.length;i++){const k=key(Math.floor(r.x[i]/K),Math.floor(r.z[i]/K));(cell.get(k)??cell.set(k,[]).get(k)!).push([n,i])}})
 const had=new Set<string>()
 const add=(a:number,i:number,b:number,j:number)=>{if(a>b)[a,i,b,j]=[b,j,a,i];const k=a+'|'+b+'|'+(i>>3)+'|'+(j>>3);if(!had.has(k)){had.add(k);out.push([a,i,b,j])}}
 const around=(x:number,z:number)=>{const l:[number,number][]=[],a=Math.floor(x/K),b=Math.floor(z/K);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)l.push(...cell.get(key(a+i,b+j))??[]);return l}
 // Ends: the nearest sample of every other road whose surface the end lies on or touches.
 roads.forEach((r,n)=>{for(const i of new Set([0,r.x.length-1])){
  const best=new Map<number,[number,number]>()
  for(const [m,j] of around(r.x[i],r.z[i])){if(m===n)continue;const d=Math.hypot(r.x[i]-roads[m].x[j],r.z[i]-roads[m].z[j]);if(d<(roads[m].width??0)/2+(r.width??0)/2+reach/2&&d<(best.get(m)?.[1]??1e9))best.set(m,[j,d])}
  for(const [m,[j]] of best)add(n,i,m,j)
 }})
 // Crossings: two stretches that cut each other.
 roads.forEach((r,n)=>{for(let i=0;i+1<r.x.length;i++){
  const ax=r.x[i],az=r.z[i],ux=r.x[i+1]-ax,uz=r.z[i+1]-az
  for(const [m,j] of around(ax,az)){
   if(m<=n||j+1>=roads[m].x.length)continue
   const q=roads[m],bx=q.x[j]-ax,bz=q.z[j]-az,vx=q.x[j+1]-q.x[j],vz=q.z[j+1]-q.z[j],c=ux*vz-uz*vx;if(Math.abs(c)<1e-6)continue
   const s=(bx*vz-bz*vx)/c,t=(bx*uz-bz*ux)/c
   if(s>=0&&s<=1&&t>=0&&t<=1)add(n,s<.5?i:i+1,m,t<.5?j:j+1)
  }
 }})
 return out
}
