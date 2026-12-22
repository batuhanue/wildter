import * as T from 'three'

// The wood rack is one packed mesh, but its logs are separate shells inside it. Leaving out the
// upper ones gives the same rack with fewer logs (wood_rack_10 … wood_rack_0).
export const RACKS=[10,8,6,4,2,0].map(n=>'wood_rack_'+n)
export function thinRack(g:T.BufferGeometry,keep:number,full=12){
 const pos=g.attributes.position,ix=g.index!,n=pos.count,par=Array.from({length:n},(_,i)=>i)
 const find=(i:number)=>{while(par[i]!==i)i=par[i]=par[par[i]];return i}
 g.computeBoundingBox()
 const b=g.boundingBox!,size=b.getSize(new T.Vector3()),seen=new Map<string,number>()
 const at=(i:number)=>[(pos.getX(i)-b.min.x)/size.x,(pos.getY(i)-b.min.y)/size.y,(pos.getZ(i)-b.min.z)/size.z]
 for(let i=0;i<n;i++){const k=at(i).map(v=>Math.round(v*2000)).join();const j=seen.get(k);if(j===undefined)seen.set(k,i);else par[find(i)]=find(j)}
 for(let t=0;t<ix.count;t+=3){const a=ix.getX(t);par[find(a)]=find(ix.getX(t+1));par[find(a)]=find(ix.getX(t+2))}
 const shells=new Map<number,{lo:number[],hi:number[]}>()
 for(let i=0;i<n;i++){const r=find(i),p=at(i);let s=shells.get(r);if(!s)shells.set(r,s={lo:[9,9,9],hi:[-9,-9,-9]});p.forEach((v,k)=>{s.lo[k]=Math.min(s.lo[k],v);s.hi[k]=Math.max(s.hi[k],v)})}
 // A log lies front to back, between the posts and under the roof; posts and beams do not.
 const logs=[...shells].filter(([,s])=>s.hi[2]-s.lo[2]>.6&&s.hi[1]-s.lo[1]<.25&&s.hi[0]-s.lo[0]<.3&&s.hi[1]<.68&&s.lo[1]>.12).sort((a,c)=>a[1].lo[1]+a[1].hi[1]-c[1].lo[1]-c[1].hi[1])
 const drop=new Set(logs.slice(Math.round(logs.length*keep/full)).map(l=>l[0])),out:number[]=[]
 for(let t=0;t<ix.count;t+=3)if(!drop.has(find(ix.getX(t))))out.push(ix.getX(t),ix.getX(t+1),ix.getX(t+2))
 g.setIndex(out)
 return logs.length
}
