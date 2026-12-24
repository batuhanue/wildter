// What stands round the places of the Godot game beyond the shared map. Nothing without a reason: each line says who put
// it there. Measured from the middle of the lot, u to its right and v to the front, as in valleyProps.ts.
const Q=Math.PI/2
const PLACES=[
 {id:'fuel_station',near:[-25.5,-13.2],put:[
  // A car left for the workshop, beside the wall where it is out of the way.
  ['car_pickup',-9.9,-3.6,Math.PI+.05],
  // Behind the house: firewood under the eaves, worn tyres and empty pallets waiting for the lorry, the gas tank off the road.
  ['wood_rack',-2.9,-7.95,Math.PI],['tyre_stack',1.0,-7.95,.4],['tyre_stack',1.95,-8.05,1.9],['pallet',-5.6,-8.4,.08],['pallet',-5.55,-8.38,.2,{up:.16}],['oil_drum',-6.9,-8.1,.7],
  ['gas_tank',-8.9,-11.3,0],
  // The delivery by the workshop gate.
  ['wood_crate',-6.75,1.0,.1],['wood_crate',-6.8,1.95,-.16],['pallet',-8.1,1.3,.05],
  // A place to eat while the tank fills, and flowers that keep cars off the corner of the yard.
  ['picnic_table',9.6,-4.6,.12],['planter',11.4,4.6,Q],['planter',11.4,7.4,Q],['car_hatch',8.7,4.65,Q+.03],['bench',7.6,.2,Q],
  // The rear edge of the yard, where the street bends away, is closed with a hedge.
  ...[-5.9,-2.75].map(u=>['hedge',u,-14.7,0])],
  // What can be picked up here lay all over the yard, before the pumps too. The same pieces, sorted behind the house as a workshop does.
  // Two bays in front of the flowers.
  paint:[3.2,6,8.8].map(v=>[6.6,v-.055,11,v+.055]),
  within:[-13.5,-15.5,11,13],heap:{metal:[-5.2,-10.4,Q+.06,.3],pallet:[-1.4,-10.6,.1,1.45]}}]
const HOLLOW=/^(pallet)$/ // stepped over, not walked round
export function places(w,f32,put){
 const H=f32(w.height),N=1153,ground=(x,z)=>{const fx=(x+1440)/2.5,fz=(z+1440)/2.5,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,h=(a,b)=>H[b*N+a]
  return u+v<=1?h(i,j)+(h(i+1,j)-h(i,j))*u+(h(i,j+1)-h(i,j))*v:h(i+1,j+1)+(h(i,j+1)-h(i+1,j+1))*(1-u)+(h(i+1,j)-h(i+1,j+1))*(1-v)}
 const add={},solid=[],B=f32(w.blocks),roads=w.roads.map(r=>({half:r.width/2,id:r.id,x:f32(r.x),z:f32(r.z)}))
 // A thing on the road or inside another thing is a mistake in the list above: the bake stops there.
 const free=(id,x,z,W,D,yaw)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw),pts=[-1,0,1].flatMap(a=>[-1,0,1].map(b=>[x+a*W/2*c+b*D/2*s,z-a*W/2*s+b*D/2*c]))
  for(const r of roads)for(let i=1;i<r.x.length;i++){
   if(Math.abs(r.x[i]-x)>20||Math.abs(r.z[i]-z)>20)continue
   const ax=r.x[i-1],az=r.z[i-1],dx=r.x[i]-ax,dz=r.z[i]-az,l=dx*dx+dz*dz||1
   for(const [px,pz] of pts){const t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/l));if(Math.hypot(px-ax-dx*t,pz-az-dz*t)<r.half+.2)throw Error(`${id} stands on the road ${r.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`)}
  }
  for(const q of [B,solid])for(let i=0;i<q.length;i+=8){
   const dx=q[i+1]-x,dz=q[i+3]-z;if(Math.hypot(dx,dz)>14)continue
   const e=q[i+7],C=Math.cos(e),S=Math.sin(e)
   for(const [px,pz] of pts){const u=(px-q[i+1])*C-(pz-q[i+3])*S,v=(px-q[i+1])*S+(pz-q[i+3])*C;if(Math.abs(u)<q[i+4]/2-.05&&Math.abs(v)<q[i+6]/2-.05)throw Error(`${id} at ${x.toFixed(1)}, ${z.toFixed(1)} stands inside a ${w.blockKinds[q[i]]}`)}
  }
 }
 for(const p of PLACES){
  const l=lot(w,f32,p),c=Math.cos(l.yaw),s=Math.sin(l.yaw)
  for(const [id,u,v,yaw,o={}] of p.put){
   const own=f32(w.sites.find(q=>q.id===id).data),k=Math.floor(own.length/16)*8,[,,,,W,h,D,tint]=own.subarray(k,k+8)
   const x=l.x+u*c+v*s,z=l.z-u*s+v*c,y=ground(x,z)
   ;(add[id]??=[]).push(x,y-.02+(o.up??0),z,l.yaw+yaw,W,h,D,tint)
   free(id,x,z,W,D,l.yaw+yaw)
   if(!HOLLOW.test(id))solid.push(w.blockKinds.indexOf('fixture'),x,y+h/2,z,W,h,D,l.yaw+yaw)
  }
  if(p.paint){
   let best;for(const g of w.ground)if(g.name==='town-paint'){const q=f32(g.pos);let e=1e9;for(let k=0;k<q.length;k+=9)e=Math.min(e,Math.hypot(q[k]-l.x,q[k+2]-l.z));if(!best||e<best.e)best={e,g}}
   const g=best.g,pos=[],nor=[],col=[],aSurf=[],idx=[],from=g.pos.n/3
   for(const [u0,v0,u1,v1] of p.paint)for(let i=0;i<8;i++){const a=u0+(u1-u0)*i/8,b=u0+(u1-u0)*(i+1)/8
    for(const [u,v] of [[a,v0],[b,v1],[b,v0],[a,v0],[a,v1],[b,v1]]){const x=l.x+u*c+v*s,z=l.z-u*s+v*c;pos.push(x,ground(x,z)+.055,z);nor.push(0,1,0);col.push(.73,.708,.63);aSurf.push(-1,9,0);idx.push(from+idx.length)}}
   for(let k=0;k<idx.length;k+=3){const i=k*3,up=(pos[i+5]-pos[i+2])*(pos[i+6]-pos[i])-(pos[i+3]-pos[i])*(pos[i+8]-pos[i+2]);if(up>0)[idx[k+1],idx[k+2]]=[idx[k+2],idx[k+1]]}
   for(const [k,v] of Object.entries({pos,nor,col,aSurf}))g[k]={...put([...f32(g[k]),...v],'f32'),k:3}
   g.idx=put([...u32(w,f32,g.idx),...idx],'u32')
  }
  if(p.heap){const n={};w.pickups=w.pickups.map(q=>{
   const dx=q[1]-l.x,dz=q[2]-l.z,u=dx*c-dz*s,v=dx*s+dz*c,h=p.heap[q[0]];if(!h||u<p.within[0]||v<p.within[1]||u>p.within[2]||v>p.within[3])return q
   const i=n[q[0]]=(n[q[0]]??-1)+1,U=h[0]+(q[0]==='metal'?0:i*h[3]),V=h[1]+(q[0]==='metal'?i*h[3]:0)
   return [q[0],l.x+U*c+V*s,l.z-U*s+V*c,l.yaw+h[2]+(i%3-1)*.09]})}
 }
 for(const id in add){const q=w.sites.find(q=>q.id===id);q.data=put([...f32(q.data),...add[id]],'f32')}
 w.blocks=put([...f32(w.blocks),...solid],'f32')
}
const lot=(w,f32,p)=>{const d=f32(w.sites.find(s=>s.id===p.id).data);let best;for(let i=0;i<d.length;i+=8){const e=Math.hypot(d[i]-p.near[0],d[i+2]-p.near[1]);if(!best||e<best.e)best={e,x:d[i],z:d[i+2],yaw:d[i+3]}}return best}
/** Stone slabs under the roof of every filling station: spilt fuel eats asphalt. Laid into the ground mesh of the town. */
export function slabs(w,f32,put){
 const H=f32(w.height),N=1153,d=f32(w.sites.find(s=>s.id==='fuel_station').data)
 const yard=w.ground.filter(g=>g.name!=='town-paint').map(g=>({g,pos:f32(g.pos)}))
 for(let i=0;i<d.length;i+=8){
  const [x,,z,yaw]=d.subarray(i,i+4),c=Math.cos(yaw),s=Math.sin(yaw)
  // The mesh of the ground there, and its height read from the mesh itself where the lot is paved.
  let best=null;for(const m of yard){let e=1e9;for(let k=0;k<m.pos.length;k+=9)e=Math.min(e,Math.hypot(m.pos[k]-x,m.pos[k+2]-z));if(!best||e<best.e)best={e,m}}
  // One stands on bare ground, half a kilometre from any yard: its slabs are a mesh of their own.
  if(best.e>60){const none=()=>({...put([],'f32'),k:3});best={g:{name:'slabs',pos:none(),nor:none(),uv:null,col:none(),tan:null,aSurf:none(),idx:put([],'u32')}};w.ground.push(best.g)}
  const g=best.g??best.m.g,at=(u,v)=>{const X=x+u*c+v*s,Z=z-u*s+v*c,fx=(X+1440)/2.5,fz=(Z+1440)/2.5,a=Math.floor(fx),b=Math.floor(fz),p=fx-a,q=fz-b,h=(m,n)=>H[n*N+m];return [X,(p+q<=1?h(a,b)+(h(a+1,b)-h(a,b))*p+(h(a,b+1)-h(a,b))*q:h(a+1,b+1)+(h(a,b+1)-h(a+1,b+1))*(1-p)+(h(a+1,b)-h(a+1,b+1))*(1-q))+.045,Z]}
  const U0=-6.5,U1=5.5,V0=.0,V1=7.6,n=12,m=8,pos=[],col=[],surf=[],nor=[],idx=[],from=g.pos.n/3
  for(let a=0;a<n;a++)for(let b=0;b<m;b++){
   const q=[[a,b],[a+1,b],[a+1,b+1],[a,b+1]].map(([i,j])=>[U0+(U1-U0)*i/n,V0+(V1-V0)*j/m])
   for(const t of [[0,2,1],[0,3,2]])for(const k of t){const [u,v]=q[k];pos.push(...at(u,v));nor.push(0,1,0);{const worn=1-.3*Math.exp(-(((u+.2)/3.4)**4)-((v-7)/1.5)**2)-.12*Math.exp(-((u+3.3)**2+(v-1)**2)/2);col.push(.80*worn,.74*worn,.66*worn)};surf.push(14,Math.min(u-U0,U1-u,v-V0+.3,V1-v),.3);idx.push(from+idx.length)}
  }
  // Both sides are never culled away: turn each triangle to face up in Godot's winding.
  for(let k=0;k<idx.length;k+=3){const o=(k)*3,A=pos.slice(o,o+3),B=pos.slice(o+3,o+6),C=pos.slice(o+6,o+9),up=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);if(up>0){const t=idx[k+1];idx[k+1]=idx[k+2];idx[k+2]=t}}
  const old={pos:f32(g.pos),nor:f32(g.nor),col:f32(g.col),aSurf:f32(g.aSurf)}
  for(const [k,v] of Object.entries({pos,nor,col,aSurf:surf}))g[k]={...put([...old[k],...v],'f32'),...(g[k].k?{k:g[k].k}:{})}
  g.idx=put([...u32(w,f32,g.idx),...idx],'u32')
 }
}
const u32=(w,f32,a)=>new Uint32Array(f32(a).buffer)
