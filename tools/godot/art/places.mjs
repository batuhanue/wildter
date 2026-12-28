import fs from 'node:fs'
// What stands round the places of the Godot game beyond the shared map. Nothing without a reason: each line says who put
// it there. Measured from the middle of the lot, u to its right and v to the front, as in valleyProps.ts.
const Q=Math.PI/2
/** The house of WILDTER: at the camp's end of Çamlıgöl, its doors to the village street and to the sun. */
export const HANGAR=[91,3.5,Math.PI]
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
  within:[-13.5,-15.5,11,13],heap:{metal:[-5.2,-10.4,Q+.06,.3],pallet:[-1.4,-10.6,.1,1.45]}},
 // Flowers beside the posts, clear of the leaves when they run; what the carter left stands along the wall where no one drives.
 {id:'hangar',near:HANGAR,put:[['planter',-5.35,8.75,0],['planter',5.35,8.75,0],['oil_drum',7.25,2.6,.3],['oil_drum',7.95,2.35,1.1],['wood_crate',7.3,-.2,.08],['wood_crate',7.35,-1.2,-.12],['pallet',7.6,-3.4,Q+.06],['wood_rack',7.2,-5.4,Q],['bench',7.35,5.6,Q]]}]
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
/** Levels the lot of the hangar, clears it, sets the house with its walls and lays the slabs before its doors.
 *  Gives back what keeps the grass off. Comes first: everything after it reads the new ground. */
export function forge(w,f32,put,SOLID,size){
 const [X,Z,A]=HANGAR,N=1153,H=f32(w.height),c=Math.cos(A),s=Math.sin(A),at=(u,v)=>[X+u*c+v*s,Z-u*s+v*c],own=(x,z)=>[(x-X)*c-(z-Z)*s,(x-X)*s+(z-Z)*c],LEVEL=.2,far=(q,a,b)=>Math.max(a-q,q-b,0)
 const road=w.roads.map(r=>({half:r.width/2,x:f32(r.x),z:f32(r.z)})),off=(x,z)=>{let e=1e9;for(const r of road)for(let i=1;i<r.x.length;i++){if(Math.abs(r.x[i]-x)>40||Math.abs(r.z[i]-z)>40)continue;const dx=r.x[i]-r.x[i-1],dz=r.z[i]-r.z[i-1],t=Math.max(0,Math.min(1,((x-r.x[i-1])*dx+(z-r.z[i-1])*dz)/(dx*dx+dz*dz||1)));e=Math.min(e,Math.hypot(x-r.x[i-1]-dx*t,z-r.z[i-1]-dz*t)-r.half)}return e}
 for(let j=Math.floor((Z-24+1440)/2.5);j<(Z+24+1440)/2.5;j++)for(let i=Math.floor((X-24+1440)/2.5);i<(X+24+1440)/2.5;i++){
  const x=i*2.5-1440,z=j*2.5-1440,[u,v]=own(x,z),e=Math.hypot(far(u,-11,8.6),far(v,-9,10.2)),k=Math.max(0,1-e/7),g=k*k*(3-2*k)*Math.min(1,Math.max(0,(off(x,z)-.2)/2.5))
  H[j*N+i]+=(LEVEL-H[j*N+i])*g
 }
 w.height=put(H,'f32')
 // Nothing grows or lies where the house stands and where cars turn before it.
 const lot=(x,z,r=0)=>{const [u,v]=own(x,z);return u>-11.6-r&&u<9.6+r&&v>-9.8-r&&v<14.5+r},gone={}
 for(const q of w.sites){const d=f32(q.data),keep=[],tree=/^(oak|spruce|fir|larch|birch|birch_bent|scots_pine)$/.test(q.id);let n=0;for(let i=0;i<d.length;i+=8){if(lot(d[i],d[i+2],tree?d[i+4]*.28:0)){n++;continue}keep.push(...d.subarray(i,i+8))}if(n){q.data=put(keep,'f32');gone[q.id]=n}}
 const b=f32(w.blocks),B=[];for(let i=0;i<b.length;i+=8)if(!lot(b[i+1],b[i+3],b[i]===0?1.7:0))B.push(...b.subarray(i,i+8))
 const ground=(x,z)=>{const fx=(x+1440)/2.5,fz=(z+1440)/2.5,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,h=(a,b)=>H[b*N+a];return u+v<=1?h(i,j)+(h(i+1,j)-h(i,j))*u+(h(i,j+1)-h(i,j))*v:h(i+1,j+1)+(h(i,j+1)-h(i+1,j+1))*(1-u)+(h(i+1,j)-h(i+1,j+1))*(1-v)}
 for(const [x0,x1,z0,z1,h] of SOLID){const [x,z]=at((x0+x1)/2,(z0+z1)/2);B.push(w.blockKinds.indexOf('station'),x,LEVEL+h/2,z,x1-x0,h,z1-z0,A)}
 w.blocks=put(B,'f32');w.sites.push({id:'hangar',data:put([X,LEVEL,Z,A,...size,0xffffff],'f32'),station:true})
 console.log('hangar: taken away',JSON.stringify(gone),'solids',SOLID.length)
 // Slabs from the doors to the street and round to the counter, broken at their outer edge.
 const yard=w.ground.filter(g=>g.name!=='town-paint'),pos=[],nor=[],col=[],aSurf=[],idx=[]
 const lay=(U0,U1,V0,V1,n,m,edge)=>{for(let a=0;a<n;a++)for(let k=0;k<m;k++){const q=[[a,k],[a+1,k],[a+1,k+1],[a,k+1]].map(([i,j])=>[U0+(U1-U0)*i/n,V0+(V1-V0)*j/m]),f=[0,1,2,0,2,3].map(i=>q[i])
  for(let t=0;t<6;t+=3){let T=f.slice(t,t+3).map(([u,v])=>{const [x,z]=at(u,v);return [x,ground(x,z)+.045,z,u,v]});const up=(T[1][2]-T[0][2])*(T[2][0]-T[0][0])-(T[1][0]-T[0][0])*(T[2][2]-T[0][2]);if(up>0)T=[T[0],T[2],T[1]]
   for(const [x,y,z,u,v] of T){const worn=1-.24*Math.exp(-(((Math.abs(u)-.75)/.42)**2))*(v>7?1:0)-.1*Math.exp(-(u*u/8+(v-8.4)**2/2));idx.push(idx.length);pos.push(x,y,z);nor.push(0,1,0);col.push(.80*worn,.745*worn,.665*worn);aSurf.push(14,Math.max(.02,edge(u,v)),.3)}}}}
 const reach=13.75,edge=(u,v)=>{const a=Math.min(u+3.95,3.95-u,reach-v+.5,v-7.2+.5),b=Math.min(u+10.1,4.2-u+9,9.9-v,v-7.2+.5,20);return Math.max(a,u<3?b:-1)}
 lay(-3.95,3.95,7.2,reach,12,9,edge);lay(-10.1,-3.95,7.2,9.9,8,4,edge)
 w.ground.push({name:'slabs',pos:{...put(pos,'f32'),k:3},nor:{...put(nor,'f32'),k:3},uv:null,col:{...put(col,'f32'),k:3},tan:null,aSurf:{...put(aSurf,'f32'),k:3},idx:put(idx,'u32')});void yard
 const m=(u0,u1,v0,v1)=>{const [x,z]=at((u0+u1)/2,(v0+v1)/2);return {id:'hangar',x,z,yaw:A,w:u1-u0,d:v1-v0}}
 return [m(-7.05,7.05,-8,8),m(-9.95,-6.4,.8,7.5),m(-3.95,3.95,7.4,reach),m(-10.1,-3.9,7.2,9.9)]
}
/** What stands in the open halls is solid too. */
export function within(w,f32,put,list){
 const solid=[]
 for(const id in list){const d=f32(w.sites.find(s=>s.id===id).data);for(let i=0;i<d.length;i+=8)for(const [x0,x1,z0,z1,h] of list[id]){const [x,y,z,a]=d.subarray(i,i+4),u=(x0+x1)/2,v=(z0+z1)/2;solid.push(w.blockKinds.indexOf('fixture'),x+u*Math.cos(a)+v*Math.sin(a),y+h/2,z-u*Math.sin(a)+v*Math.cos(a),x1-x0,h,z1-z0,a)}}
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

// ---- What each settlement lives by ----
// Looked up on the ground, not thrown on it: every line says beside what, how far from the road and which way it looks.
// The best level spot that keeps clear of roads, walls, crops and water gets it.
const LIVES={
 'Çamlıgöl':[['trough','market'],['hay_rack','hay_store',2]],
 'Kayalı':[['trough','notice_board'],['stone_blocks','repair_shop'],['stone_blocks','lumber_mill']],
 'Çiftlikköy':[['trough','notice_board'],['milk_stand','barn'],['hay_rack','barn',4],['bee_house','red_farm']],
 'Ova':[['trough','notice_board'],['bee_house','porch_house'],['bee_house','red_farm'],['hay_rack','barn',2],['milk_stand','barn']],
 'Nehirköy':[['trough','notice_board','market','town_house','porch_house'],['milk_stand','barn'],['hay_rack','barn',3]],
 'Gölbaşı':[['bee_house','red_farm'],['hay_rack','hay_store',2],['tree_bench','oak']],
 'Kuzey Yayla':[['trough','notice_board'],['hay_rack','barn',5],['milk_stand','barn']],
 'Güney Geçit':[['trough','red_farm'],['hay_rack','red_farm',2]],
 'Doğanlı':[['trough','notice_board'],['tree_bench','oak'],['bee_house','porch_house'],['milk_stand','barn']],
 'Güneykaya':[['trough','notice_board'],['stone_blocks','workshop'],['derrick','workshop'],['stone_blocks','repair_shop']],
 'Değirmendere':[['trough','notice_board'],['trough','workshop'],['hay_rack','barn',2],['tree_bench','oak']],
 'Karaağaç':[['tree_bench','oak'],['trough','notice_board'],['bee_house','red_farm'],['hay_rack','barn',2]],
 'Akçaova':[['trough','notice_board'],['bee_house','red_farm'],['bee_house','porch_house'],['bee_house','blue_house'],['milk_stand','barn']],
 'Yukarıyayla':[['trough','notice_board','red_farm','gallery_house','chalet'],['hay_rack','barn',6],['hay_rack','hay_store',3],['milk_stand','barn']],
 'Taş Ocağı':[['derrick','workshop'],['stone_blocks','workshop',2],['stone_blocks','wooden_cabin']]
}
// [size], [nearest, farthest from the anchor], [nearest, farthest from the edge of a road], how steep under it, which way it looks.
const WAYS={
 trough:{size:[2.6,1.55,1.4],by:[4,22],road:[1.2,9],steep:.3,look:'road'},milk_stand:{size:[2.2,1.55,1.8],by:[7,75],road:[.9,2.6],steep:.35,look:'road'},
 hay_rack:{size:[5.3,2.15,1.2],by:[13,75],road:[7,60],steep:1.1,look:'slope',gap:3.1},bee_house:{size:[3.7,1.7,1.2],by:[9,45],road:[6,60],steep:.5,look:'south'},
 stone_blocks:{size:[3.3,1.2,2],by:[9,30],road:[1.5,14],steep:.4,look:'road',gap:2.7},derrick:{size:[4.8,5.5,4],by:[11,38],road:[2.5,22],steep:.5,look:'road'},tree_bench:{size:[5,.95,5],by:[0,0],road:[2.7,24],steep:.62,look:'road'}
}
export const LIFE=Object.fromEntries(Object.entries(WAYS).map(([k,v])=>[k,v.size]))
const TREE=/^(oak|spruce|fir|larch|birch|birch_bent|scots_pine)$/,LOOSE=/^(mossy_rock|tree_stump|fallen_log|cattail|heather|pebble)/
/** What a surveyor knows of the valley: the lie of the land, what stands where, and how far the next road is. */
function survey(w,f32){
 const H=f32(w.height),N=1153,ground=(x,z)=>{const fx=(x+1440)/2.5,fz=(z+1440)/2.5,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,h=(a,b)=>H[b*N+a];return u+v<=1?h(i,j)+(h(i+1,j)-h(i,j))*u+(h(i,j+1)-h(i,j))*v:h(i+1,j+1)+(h(i,j+1)-h(i+1,j+1))*(1-u)+(h(i+1,j)-h(i+1,j+1))*(1-v)}
 const B=f32(w.blocks),blocks=[],solid=[],all={},out={};for(let i=0;i<B.length;i+=8)blocks.push([...B.subarray(i,i+8)])
 for(const s of w.sites){const d=f32(s.data);all[s.id]=[];for(let i=0;i<d.length;i+=8)all[s.id].push({id:s.id,x:d[i],y:d[i+1],z:d[i+2],yaw:d[i+3],w:d[i+4],h:d[i+5],d:d[i+6],tint:d[i+7]})}
 const lines=[...w.roads,...(w.brooks??[]).map(b=>({...b,width:b.half*2,water:true}))].map(r=>({id:r.id,kind:r.kind,water:r.water,half:r.width/2,x:f32(r.x),z:f32(r.z)}));lines.push({water:true,half:14,x:f32(w.river?.x??w.riverZ).map((v,i,a)=>w.river?.x?v:-1440+2880*i/(a.length-1)),z:f32(w.riverZ)})
 const river=f32(w.riverZ)
 /** The same knowledge, near some points only, so that asking is quick. */
 const around=(points,R=95)=>{
  const near=blocks.filter(b=>points.some(a=>Math.hypot(b[1]-a.x,b[3]-a.z)<R)),things=Object.entries(all).filter(([k])=>!TREE.test(k)&&!LOOSE.test(k)).flatMap(e=>e[1]).filter(b=>points.some(a=>Math.hypot(b.x-a.x,b.z-a.z)<R))
  const way=lines.map(r=>{const l=[];for(let i=1;i<r.x.length;i++)if(points.some(a=>Math.hypot(r.x[i]-a.x,r.z[i]-a.z)<R+20))l.push([r.x[i-1],r.z[i-1],r.x[i],r.z[i]]);return {half:r.half,water:r.water,l}}).filter(r=>r.l.length)
  const road=(x,z,wet=true)=>{let e=1e9,to=[x,z+1];for(const r of way)if(wet||!r.water)for(const [ax,az,bx,bz] of r.l){const dx=bx-ax,dz=bz-az,k=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),q=Math.hypot(x-ax-dx*k,z-az-dz*k)-r.half;if(q<e){e=q;to=[ax+dx*k,az+dz*k]}}return [e,to]}
  /** Can a thing of this size stand here? Not on a road, in a brook, a lake, a wall, another thing or on too steep a slope. */
  const judge=(id,[W,h,D],x,z,yaw,{steep=.4,off=.7,pad=1}={})=>{
   const c=Math.cos(yaw),s=Math.sin(yaw);let lo=1e9,hi=-1e9;for(const a of [-1,0,1])for(const b of [-1,0,1]){const px=x+a*W/2*c+b*D/2*s,pz=z-a*W/2*s+b*D/2*c,y=ground(px,pz);lo=Math.min(lo,y);hi=Math.max(hi,y);if(road(px,pz)[0]<off)return null}
   if(hi-lo>steep||Math.abs(x)>1380||Math.abs(z)>1380)return null
   for(const l of w.lakes)if(((x-l.x)/(l.rx+9))**2+((z-l.z)/(l.rz+9))**2<1&&lo<l.level+1.2)return null
   for(const b of [...near,...solid]){const dx=x-b[1],dz=z-b[3],C=Math.cos(b[7]),S=Math.sin(b[7]),u=Math.abs(dx*C-dz*S),v=Math.abs(dx*S+dz*C),r=Math.max(W,D)/2+(b[0]===3?2.2:pad*.5);if(id==='tree_bench'&&b[0]===0&&Math.hypot(dx,dz)<.6)continue;if(u<b[4]/2+r&&v<b[6]/2+r)return null}
   for(const q of things)if(Math.hypot(q.x-x,q.z-z)<Math.max(W,D)/2+Math.min(3,Math.min(q.w,q.d)/2)+.35)return null
   return {x,z,yaw,lo,hi}
  }
  return {road,judge}
 }
 const slope=(x,z,e=2)=>[(ground(x+e,z)-ground(x-e,z))/(2*e),(ground(x,z+e)-ground(x,z-e))/(2*e)]
 const lay=(id,q,[W,h,D],o={})=>{(out[id]??=[]).push(q.x,(o.mid?(q.lo+q.hi)/2:q.lo)-.03,q.z,q.yaw,W,h,D,o.tint??0xffffff);if(id!=='tree_bench')solid.push([w.blockKinds.indexOf('fixture'),q.x,ground(q.x,q.z)+h/2,q.z,W*.94,h,D*(D<1.3?1:.8),q.yaw])}
 const keep=()=>{for(const id in out){const s=w.sites.find(s=>s.id===id);if(s)s.data=put([...f32(s.data),...out[id]],'f32');else w.sites.push({id,data:put(out[id],'f32'),station:false})}w.blocks=put([...B,...solid.flat()],'f32')}
 let put;return {ground,slope,all,lines,solid,around,lay,keep:p=>{put=p;keep()}}
}
export function lives(w,f32,put){
 const V=survey(w,f32),{all,solid,slope}=V,mine=[]
 for(const t of w.towns)for(const [id,...rest] of LIVES[t.name]??[]){
  const how=WAYS[id],count=rest.find(v=>typeof v==='number')??1,names=rest.filter(v=>typeof v==='string'),[W,h,D]=how.size
  const anchors=names.flatMap(n=>(all[n]??[]).filter(s=>Math.hypot(s.x-t.x,s.z-t.z)<(id==='tree_bench'?125:190)));if(!anchors.length){console.log('  no',names,'in',t.name);continue}
  const {road,judge:ask}=V.around(anchors),judge=(x,z,yaw,pad=1)=>ask(id,how.size,x,z,yaw,{steep:how.steep,off:Math.min(.7,how.road[0]),pad})
  const facing=(x,z)=>{if(how.look==='south')return Math.PI;if(how.look==='slope'){const [gx,gz]=slope(x,z);return Math.atan2(gx,gz)+(Math.hypot(gx,gz)<.0125?.6:0)}const [,to]=road(x,z,false);return Math.atan2(to[0]-x,to[1]-z)}
  let got=0;const spots=[]
  if(id==='tree_bench'){for(const a of anchors){const [e]=road(a.x,a.z);if(e<how.road[0]||e>how.road[1]||mine.some(m=>m.id===id&&Math.hypot(m.x-a.x,m.z-a.z)<20))continue;const q=judge(a.x,a.z,0);if(q)spots.push({...q,score:Math.hypot(a.x-t.x,a.z-t.z)*.1+a.h*-.8+(q.hi-q.lo)*8})}}
  else for(const a of anchors)for(let r=how.by[0];r<=how.by[1];r+=1.5)for(let k=0;k<32;k++){
   const x=a.x+Math.cos(k*.19635)*r,z=a.z+Math.sin(k*.19635)*r,[e]=road(x,z);if(e<how.road[0]+D/2||e>how.road[1]+D/2)continue
   if(mine.some(m=>m.id===id&&Math.hypot(m.x-x,m.z-z)<(how.gap?10:14)))continue
   const q=judge(x,z,facing(x,z));if(q)spots.push({...q,score:r*.12+(q.hi-q.lo)*9+(how.road[1]<10?e*.4:0)})
  }
  spots.sort((a,b)=>a.score-b.score)
  const lay=q=>{V.lay(id,q,how.size,{mid:id==='trough'||id==='milk_stand'});mine.push({id,town:t.name,...q});got++}
  // Those that come in rows stand one behind the other.
  for(const q of spots){
   if(got>=count)break;if(got&&how.gap)break;lay(q)
   if(how.gap)for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[1,1],[1,-1],[-1,1],[-1,-1],[0,-2]]){if(got>=count)break;const c=Math.cos(q.yaw),s=Math.sin(q.yaw),u=a*(W+1.1),v=b*how.gap,x=q.x+u*c+v*s,z=q.z-u*s+v*c,own=solid.splice(-got),p=judge(x,z,q.yaw+(got%3-1)*.05,.1);solid.push(...own);if(p)lay(p)}
  }
  if(got<count)console.log('  only',got,'of',count,id,'in',t.name)
 }
 V.keep(put);for(const m of mine){m.w=WAYS[m.id].size[0];m.d=WAYS[m.id].size[2];console.log('  ',m.town,m.id,m.x.toFixed(1),m.z.toFixed(1),m.yaw.toFixed(2),'rise',(m.hi-m.lo).toFixed(2))}
 return mine
}

const Q2=Math.PI/2
// ---- Small wares ----
// The same crate stood in every village. Now the small things by the walls are those the place works with; the station keeps
// its own, and one crate in four stays a crate.
const WARE={churns:[1.26,.63,.8],skeps:[1.28,.92,.55],sacks:[1.24,.65,.85],net_rack:[1.5,1.48,.6],rubble:[1.45,.5,1],millstone:[1.32,.94,.98],planks:[1.5,.68,.8],fruit_crates:[1.28,.7,.6],sledge:[1.4,.73,.8],wool:[1.26,.84,.72]}
const WORK={'Çamlıgöl':['fruit_crates','sacks','churns'],'Kayalı':['planks','rubble'],'Çiftlikköy':['sacks','churns','fruit_crates'],'Ova':['sacks','skeps'],'Nehirköy':['net_rack','planks','churns'],'Gölbaşı':['net_rack','fruit_crates'],
 'Kuzey Yayla':['churns','wool','sledge'],'Güney Geçit':['sledge','planks'],'Doğanlı':['skeps','fruit_crates'],'Güneykaya':['rubble','planks'],'Değirmendere':['millstone','sacks'],'Karaağaç':['planks','skeps','fruit_crates'],'Akçaova':['fruit_crates','skeps'],'Yukarıyayla':['wool','sledge','churns'],'Taş Ocağı':['rubble']}
Object.assign(LIFE,WARE)
export function wares(w,f32,put){
 const crates=w.sites.find(s=>s.id==='wood_crate'),d=f32(crates.data),P=[],B=[],b=f32(w.blocks),next={},mine=[],fuel=f32(w.sites.find(s=>s.id==='fuel_station').data)
 for(let i=0;i<d.length;i+=8)P.push([...d.subarray(i,i+8)]);for(let i=0;i<b.length;i+=8)B.push([...b.subarray(i,i+8)])
 const town=(x,z)=>w.towns.map(t=>[Math.hypot(t.x-x,t.z-z),t.name]).sort((a,b)=>a[0]-b[0])[0],pick=t=>{next[t]=(next[t]??0)+1;return next[t]%4===0?null:WORK[t][(next[t]-(next[t]>>2)-1)%WORK[t].length]}
 const box=p=>B.find(q=>Math.hypot(q[1]-p[0],q[3]-p[2])<.15&&q[4]<1.2),gone=new Set(),extra={}
 const near=p=>Object.values(w.sites).reduce((m,s)=>{if(/^(spruce|oak|fir|larch|birch|scots)/.test(s.id))return m;const a=f32(s.data);for(let i=0;i<a.length;i+=8){const e=Math.hypot(a[i]-p[0],a[i+2]-p[2]);if(e>.02&&Math.min(a[i+4],a[i+6])<2.5)m=Math.min(m,e)}return m},9)
 P.forEach((p,i)=>{
  if(gone.has(i))return;for(let k=0;k<fuel.length;k+=8)if(Math.hypot(fuel[k]-p[0],fuel[k+2]-p[2])<16)return
  const j=P.findIndex((q,n)=>n>i&&!gone.has(n)&&Math.hypot(q[0]-p[0],q[2]-p[2])<1.1),two=j>=0;if(!two&&near(p)<1.25)return
  const id=pick(town(p[0],p[2])[1]);if(!id)return;const q=two?P[j]:p,x=(p[0]+q[0])/2,z=(p[2]+q[2])/2,yaw=two?Math.atan2(-(q[2]-p[2]),q[0]-p[0]):p[3],s=box(p),t=two&&box(q)
  gone.add(i);if(two)gone.add(j);if(t)B.splice(B.indexOf(t),1);const [W,h,D]=WARE[id];if(s){s[2]+=(h-s[5])/2;s[1]=x;s[3]=z;s[4]=W*.92;s[5]=h;s[6]=D*.9;s[7]=yaw}
  ;(extra[id]??=[]).push(x,(p[1]+q[1])/2,z,yaw,W,h,D,0xffffff);mine.push({id,x,z,yaw,w:W,d:D,town:town(x,z)[1]})
 })
 crates.data=put(P.filter((_,i)=>!gone.has(i)).flat(),'f32');w.blocks=put(B.flat(),'f32');for(const id in extra)w.sites.push({id,data:put(extra[id],'f32'),station:false})
 // A few more along the side walls of sheds and barns, where such things are kept out of the rain.
 const V=survey(w,f32),inside=(px,pz,x,z,yaw,W,D,m)=>{const dx=px-x,dz=pz-z,c=Math.cos(yaw),s=Math.sin(yaw);return Math.abs(dx*c-dz*s)<W/2+m&&Math.abs(dx*s+dz*c)<D/2+m}
 for(const t of w.towns){
  const walls=['shed','barn','hay_store','workshop','lumber_mill','watermill'].flatMap(id=>(V.all[id]??[]).filter(a=>Math.hypot(a.x-t.x,a.z-t.z)<170)).sort((a,b)=>Math.hypot(a.x-t.x,a.z-t.z)-Math.hypot(b.x-t.x,b.z-t.z));let got=0;if(!walls.length)continue;const {road}=V.around(walls,30)
  for(const a of walls){
   if(got>=7)break;const id=WORK[t.name][got%WORK[t.name].length],[W,h,D]=WARE[id];let done=false
   for(const side of [1,-1])for(const slide of [0,.7,-.7]){
    if(done)break;const u=side*(a.w*(a.id==='barn'||a.id==='workshop'||a.id==='lumber_mill'||a.id==='watermill'?.44:.5)+D/2+.1),v=slide*(a.d/2-W/2),c=Math.cos(a.yaw),s=Math.sin(a.yaw),x=a.x+u*c+v*s,z=a.z-u*s+v*c,yaw=a.yaw+side*Q2,C=Math.cos(yaw),S=Math.sin(yaw)
    const pts=[-1,0,1].flatMap(i=>[-1,0,1].map(j=>[x+i*W/2*C+j*D/2*S,z-i*W/2*S+j*D/2*C])),ys=pts.map(p=>V.ground(...p));if(Math.max(...ys)-Math.min(...ys)>.28||pts.some(p=>road(...p)[0]<1)||mine.some(m=>Math.hypot(m.x-x,m.z-z)<9))continue
    if([...B,...V.solid].some(q=>Math.hypot(q[1]-x,q[3]-z)<14&&Math.hypot(q[1]-a.x,q[3]-a.z)>.4&&(pts.some(p=>inside(...p,q[1],q[3],q[7],q[4],q[6],.15))||inside(q[1],q[3],x,z,yaw,W,D,.3))))continue
    if(Object.values(V.all).some(l=>l.some(q=>q!==a&&Math.abs(q.x-x)<16&&Math.abs(q.z-z)<16&&!LOOSE.test(q.id)&&(TREE.test(q.id)?Math.hypot(q.x-x,q.z-z)<1.6:pts.some(p=>inside(...p,q.x,q.z,q.yaw,q.w,q.d,.15))||inside(q.x,q.z,x,z,yaw,W,D,.3)))))continue
    V.lay(id,{x,z,yaw,lo:Math.min(...ys),hi:Math.max(...ys)},[W,h,D],{mid:true});mine.push({id,x,z,yaw,w:W,d:D,town:t.name});got++;done=true
   }
  }
 }
 V.keep(put);const sum={};for(const m of mine)(sum[m.town]??={})[m.id]=(sum[m.town][m.id]??0)+1;console.log('wares',mine.length,'crates left',P.length-gone.size,JSON.stringify(sum));return mine
}

// ---- By the walls of the houses ----
// Firewood under the eaves, where a wall is bare and the ground level: beside the door first, else along a side.
export const FIREWOOD=[1.7,.78,.46]
export function hearths(w,f32,put,ids){
 const V=survey(w,f32),[W,h,D]=FIREWOOD,mine=[],inside=(px,pz,x,z,yaw,W,D,m)=>{const dx=px-x,dz=pz-z,c=Math.cos(yaw),s=Math.sin(yaw);return Math.abs(dx*c-dz*s)<W/2+m&&Math.abs(dx*s+dz*c)<D/2+m}
 for(const id of ids){
  const list=V.all[id];if(!list?.length)continue
  // Where the walls are, read from the model itself: turned so that each side in turn looks to +Z.
  const p=f32(w.models[id][0].pos),a0=list[0],wall=[0,1,2,3].map(t=>{const c=Math.round(Math.cos(t*Q2)),s=Math.round(Math.sin(t*Q2)),low=[];for(let i=0;i<p.length;i+=3){const x=p[i]*a0.w,y=p[i+1]*a0.h,z=p[i+2]*a0.d;if(y>-.1&&y<1.05)low.push([x*c-z*s,x*s+z*c])}
   const out=(u,r)=>low.reduce((m,q)=>Math.abs(q[0]-u)<r?Math.max(m,q[1]):m,-99),far=[],n=Math.max(...low.map(q=>q[0]));for(let u=-n+W/2+.25;u<=n-W/2-.25;u+=.25)far.push([u,out(u,W/2+.12)]);const face=Math.min(...far.map(q=>q[1]).filter(v=>v>1));return {t,free:far.filter(q=>q[1]<face+.12&&q[1]>1),face}})
  const {road}=V.around(list,30)
  for(const a of list){
   let best=null;for(const {t,free,face} of wall)for(const [u,z0] of free){
    const c0=Math.cos(t*Q2),s0=Math.sin(t*Q2),v=z0+D/2+.04,U=u*c0+v*s0,Z=-u*s0+v*c0,c=Math.cos(a.yaw),s=Math.sin(a.yaw),x=a.x+U*c+Z*s,z=a.z-U*s+Z*c,yaw=a.yaw+t*Q2,C=Math.cos(yaw),S=Math.sin(yaw)
    const pts=[-1,0,1].flatMap(i=>[-1,1].map(j=>[x+i*W/2*C+j*D/2*S,z-i*W/2*S+j*D/2*C])),ys=pts.map(q=>V.ground(...q)),lo=Math.min(...ys),hi=Math.max(...ys);if(hi-lo>.22||lo-a.y>.5||a.y-lo>.25||pts.some(q=>road(...q)[0]<.5))continue
    const score=(t?t===2?3:1.5:0)+(hi-lo)*4+Math.abs(Math.abs(u)-2.2)*.2;if(best&&best.score<=score)continue
    if(V.solid.some(q=>Math.hypot(q[1]-x,q[3]-z)<3&&inside(q[1],q[3],x,z,yaw,W,D,.7)))continue
    if(Object.values(V.all).some(l=>l.some(q=>q!==a&&Math.abs(q.x-x)<16&&Math.abs(q.z-z)<16&&(TREE.test(q.id)?Math.hypot(q.x-x,q.z-z)<1.6:pts.some(r=>inside(...r,q.x,q.z,q.yaw,q.w,q.d,.2))||inside(q.x,q.z,x,z,yaw,W,D,.4)))))continue
    best={x,z,yaw,lo,hi,score}}
   if(best){V.lay('split_logs',best,FIREWOOD,{mid:true});mine.push({id:'split_logs',...best,w:W,d:D})}
  }
 }
 V.keep(put);console.log('firewood by',mine.length,'houses');return mine
}

// ---- Along the lonely roads ----
// Where for long nothing but trees and stones stands by the road, somebody has been at work: hay on the open meadow, timber
// at the edge of the wood, a bench where the land falls away, a cairn on the pass, a field wall. One place to a stretch.
// [thing, along the road, away from its edge, turned from facing the road, options]
const SCENES={
 hay:[['hay_rack',0,13,0],['hay_rack',.6,16.3,.05],['hay_rack',-6.6,13.6,-.06],['shed',-13,11,0]],
 timber:[['log_pile',-3.4,3.2,0],['log_pile',2.6,3.4,.03],['wood_rack',7.6,3.0,0],['tree_stump',-8,5.5,1],['tree_stump_2',-6.4,8.2,2.4],['tree_stump',3,8.4,.6]],
 rest:[['picnic_table',0,5.4,.1],['bench',4.6,6.2,Math.PI],['trough',-5.2,2.6,0]],
 pass:[['cairn',0,3.4,.4],['bench',4.4,5.2,Math.PI]],
 wall:[-9.9,-6.6,-3.3,0,3.3,6.6].map((u,i)=>['stone_wall',u,4.2+[0,.06,-.05,.04,0,.1][i],0]),
 bees:[['bee_house',0,9,0],['bench',4.8,7.4,0]]
}
export function wayside(w,f32,put){
 const V=survey(w,f32),{all,lines,ground,slope}=V,EMPTY=90,made=[]
 const seen=Object.entries(all).filter(([k])=>!TREE.test(k)&&!LOOSE.test(k)&&!/^(guardrail|utility_pole|road_sign|sapling)$/.test(k)).flatMap(e=>e[1]),trees=Object.entries(all).filter(([k])=>TREE.test(k)).flatMap(e=>e[1])
 const lonely=(x,z)=>!seen.some(p=>Math.abs(p.x-x)<EMPTY&&Math.hypot(p.x-x,p.z-z)<EMPTY)&&!made.some(p=>Math.hypot(p.x-x,p.z-z)<240)
 const size=id=>{const s=all[id][Math.floor(all[id].length/2)];return id in LIFE?LIFE[id]:[s.w,s.h,s.d]};let last=''
 for(const r of lines){if(r.water)continue
  for(let i=6;i<r.x.length-6;i++){const x=r.x[i],z=r.z[i];if(!lonely(x,z))continue
   // How the place is: under trees or open, level or on a slope, high or low.
   const wood=trees.filter(t=>Math.abs(t.x-x)<34&&Math.hypot(t.x-x,t.z-z)<34).length,[gx,gz]=slope(x,z,12),steep=Math.hypot(gx,gz),high=ground(x,z)
   const fall=[0,1,2,3,4,5,6,7].reduce((m,k)=>Math.max(m,high-ground(x+Math.cos(k*.785)*60,z+Math.sin(k*.785)*60)),0)
   const kinds=(high>38&&fall>9&&wood<30?['pass','rest','wall']:wood>14?['timber','rest','wall']:high>34||r.kind==='rock'&&fall>9?['pass','rest','wall']:fall>7?['rest','wall','hay','pass']:steep<.08?['hay','bees','wall','rest']:['wall','rest','hay','bees','pass']).sort((a,b)=>(a===last)-(b===last))
   const near=V.around([{x,z}],70),tx=r.x[i+1]-r.x[i-1],tz=r.z[i+1]-r.z[i-1],l=Math.hypot(tx,tz);let best=null
   for(const kind of kinds){for(const side of [1,-1])for(const shift of [0,9,-9,18,-18]){
     const cx=x+tx/l*shift,cz=z+tz/l*shift,ax=tx/l,az=tz/l,nx=-az*side,nz=ax*side,look=Math.atan2(-nx,-nz),got=[]
     for(const [id,u,v,turn] of SCENES[kind]){
      const s=size(id),e=r.half+v+s[2]/2;let px=cx+ax*u*side+nx*e,pz=cz+az*u*side+nz*e
      // The road bends: the thing keeps its distance from the edge, not from a straight line.
      const [d,to]=near.road(px,pz,false);if(d<900){const k=v+s[2]/2-d,m=Math.hypot(px-to[0],pz-to[1])||1;px+=(px-to[0])/m*k;pz+=(pz-to[1])/m*k}
      const face=Math.atan2(to[0]-px,to[1]-pz),q=near.judge(id,s,px,pz,(Math.cos(face-look)>.5?face:look)+turn,{steep:id==='hay_rack'?1.1:id==='stone_wall'?.75:id==='log_pile'?.6:.42,off:Math.min(1.2,v*.6),pad:kind==='wall'?-6:.2});if(q)got.push([id,q,s])}
     if(got.length&&got[0][0]===SCENES[kind][0][0]&&(!best||got.length/SCENES[kind].length>best.part+.01))best={kind,got,part:got.length/SCENES[kind].length}}
    if(best&&best.part>=.66)break}
   if(!best||best.part<.5||best.kind==='wall'&&best.got.length<4)continue
   for(const [id,q,s] of best.got){V.lay(id,q,s,{mid:/bench|picnic|trough/.test(id)});made.push({...q,id,w:s[0],d:s[2]})}
   last=best.kind;console.log('  ',r.id,best.kind,best.got.length,x.toFixed(0),z.toFixed(0),'trees',wood,'high',high.toFixed(0),'fall',fall.toFixed(0))
  }}
 V.keep(put);return made
}
// Where people stand and work nothing tall grows: the plants (cover.gd) under these things and before them are taken out.
const TROD={trough:1.5,milk_stand:1.1,bee_house:1.5,hay_rack:0,stone_blocks:.6,derrick:.8,tree_bench:.9,picnic_table:.9,bench:.9,cairn:.8,shed:1.2,log_pile:.6,wood_rack:.8}
// ---- Nothing inside another thing ----
// A pole that came up through a market stall, an oak in a shed: whatever can be carried is carried to the nearest free spot.
const CARRY=['shed','stall','stall_yellow','picnic_table','bench','hay_cart','cairn','fountain','notice_board','water_tank','clothesline','mailbox','planter','net_rack']
// How thick a trunk stands in its box, and how far off its middle: solids are thinner than what the eye sees.
const TRUNK={oak:[.135,.03,-.055],fir:[.07,.015,.01],larch:[.06,-.01,-.02],spruce:[.055,-.01,-.01],birch:[.045,0,-.03],birch_bent:[.05,.08,-.05],scots_pine:[.05,-.08,.07]}
export function tidy(w,f32,put){
 const V=survey(w,f32),B=[],b=f32(w.blocks),moved=[];for(let i=0;i<b.length;i+=8)B.push([...b.subarray(i,i+8)])
 const ins=(x,z,q,m)=>{const dx=x-q[0],dz=z-q[1],c=Math.cos(q[2]),s=Math.sin(q[2]);return Math.abs(dx*c-dz*s)<q[3]/2-m&&Math.abs(dx*s+dz*c)<q[4]/2-m},grid=(q,m)=>{const c=Math.cos(q[2]),s=Math.sin(q[2]),l=[];for(let i=-2;i<3;i++)for(let j=-2;j<3;j++){const u=i/2*(q[3]/2-m),v=j/2*(q[4]/2-m);l.push([q[0]+u*c+v*s,q[1]-u*s+v*c])}return l}
 const meet=(p,q,m)=>grid(p,m).some(a=>ins(...a,q,Math.min(m,q[3]/4,q[4]/4)))||ins(q[0],q[1],p,m)
 const trunks=Object.entries(TRUNK).flatMap(([id,[r,u,v]])=>(V.all[id]??[]).map(q=>{const c=Math.cos(q.yaw),n=Math.sin(q.yaw);return [q.x+(u*c+v*n)*q.w,q.z+(v*c-u*n)*q.w,q.yaw,q.w*r*1.8,q.w*r*1.8]}))
 for(const id of CARRY){
  const site=w.sites.find(s=>s.id===id);if(!site)continue;const d=f32(site.data);let n=0
  for(let i=0;i<d.length;i+=8){
   const at=[d[i],d[i+2],d[i+3],d[i+4],d[i+6]],up=d[i+1]-V.ground(d[i],d[i+2]),own=B.filter(q=>Math.hypot(q[1]-d[i],q[3]-d[i+2])<.12),near=B.filter(q=>w.blockKinds[q[0]]!=='tree'&&!own.includes(q)&&Math.hypot(q[1]-d[i],q[3]-d[i+2])<26&&q[2]+q[5]/2>d[i+1]+.15&&q[2]-q[5]/2<d[i+1]+d[i+5]*.7).map(q=>[q[1],q[3],q[7],q[4],q[6]]).concat(trunks.filter(q=>Math.hypot(q[0]-d[i],q[1]-d[i+2])<16))
   if(!near.some(q=>meet(at,q,.08)))continue
   const {road}=V.around([{x:d[i],z:d[i+2]}],30),others=Object.values(V.all).flat().filter(q=>!TREE.test(q.id)&&!LOOSE.test(q.id)&&!(q.id===id&&Math.hypot(q.x-d[i],q.z-d[i+2])<.02)&&Math.hypot(q.x-d[i],q.z-d[i+2])<22&&q.w<9).map(q=>q.id==='utility_pole'?[q.x,q.z,q.yaw,.35,.35]:[q.x,q.z,q.yaw,q.w,q.d])
   let to=null;for(let r=.5;r<=7&&!to;r+=.25)for(let k=0;k<24&&!to;k++){const p=[at[0]+Math.sin(at[2]+k*.2618)*r,at[1]+Math.cos(at[2]+k*.2618)*r,...at.slice(2)],y=grid(p,0).map(a=>V.ground(...a));if(Math.max(...y)-Math.min(...y)>.5||grid(p,0).some(a=>road(...a)[0]<.8)||near.some(q=>meet(p,q,-.2))||others.some(q=>meet(p,q,-.12)))continue;to=p}
   if(!to){console.log('  no room for',id,at[0].toFixed(1),at[1].toFixed(1));continue}
   const y=V.ground(to[0],to[1])+up;for(const q of own){q[1]+=to[0]-at[0];q[2]+=y-d[i+1];q[3]+=to[1]-at[1]}d[i]=to[0];d[i+1]=y;d[i+2]=to[1];n++;moved.push({id,x:to[0],z:to[1],yaw:at[2],w:at[3],d:at[4]});console.log('   carried',id,at[0].toFixed(1),at[1].toFixed(1),'by',Math.hypot(to[0]-at[0],to[1]-at[1]).toFixed(2))
  }
  if(n)site.data=put([...d],'f32')
 }
 w.blocks=put(B.flat(),'f32');return moved
}
export function mow(dir,w,fresh,spots){
 const file=dir+'/cover.bin',kept=dir+'/cover.base.bin';if(fresh||!fs.existsSync(kept))fs.copyFileSync(file,kept)
 const b=fs.readFileSync(kept),cell=w.cover.cell,side=w.SIZE/cell,n=side*side,imul=Math.imul,mul=[1],add=[0];for(let i=0;i<2048*7+9;i++){add.push((imul(add[i],1664525)+1013904223)>>>0);mul.push(imul(mul[i],1664525)>>>0)}
 const start=[0];for(let i=0;i<n;i++)start.push(start[i]+b.readUInt16LE(i*2));const drop=new Set(),count=Buffer.from(b.subarray(0,n*2))
 for(const m of spots){const R=Math.hypot(m.w,m.d)/2+2,c=Math.cos(m.yaw),s=Math.sin(m.yaw)
  for(let kz=Math.floor((m.z-R)/cell);kz<=Math.floor((m.z+R)/cell);kz++)for(let kx=Math.floor((m.x-R)/cell);kx<=Math.floor((m.x+R)/cell);kx++){
   const j=(kz+side/2)*side+kx+side/2,seed=(imul(kx,83492791)^imul(kz,29765729))>>>0
   for(let q=start[j];q<start[j+1];q++){if(drop.has(q))continue;const o=(b.readUInt16LE(n*2+q*2)&2047)*7+1,at=k=>((imul(mul[k],seed)+add[k])>>>0)/4294967296,dx=(kx+at(o))*cell-m.x,dz=(kz+at(o+1))*cell-m.z,u=dx*c-dz*s,v=dx*s+dz*c,front=TROD[m.id]??0
    if(m.id==='tree_bench'?Math.hypot(u,v)<2.5+front:Math.abs(u)<m.w/2+.35&&v>-m.d/2-.35&&v<m.d/2+.35+front){drop.add(q);count.writeUInt16LE(count.readUInt16LE(j*2)-1,j*2)}}
  }}
 const rest=[count];let from=0;for(const q of [...drop].sort((a,b)=>a-b)){rest.push(b.subarray(n*2+from*2,n*2+q*2));from=q+1}rest.push(b.subarray(n*2+from*2));fs.writeFileSync(file,Buffer.concat(rest));console.log('plants taken out',drop.size)
}
/** One length of wall or fence with nothing on either side holds nothing in and keeps nothing out: it goes, and its solid with it. */
export function lone(w,f32,put){
 let B=[];const b=f32(w.blocks);for(let i=0;i<b.length;i+=8)B.push([...b.subarray(i,i+8)]);let n=0
 for(const id of ['stone_wall','fence','wire_fence']){
  const s=w.sites.find(s=>s.id===id),d=f32(s.data),P=[];for(let i=0;i<d.length;i+=8)P.push([...d.subarray(i,i+8)])
  const stay=P.filter(p=>P.some(q=>q!==p&&Math.hypot(p[0]-q[0],p[2]-q[2])<p[4]*1.35)),gone=P.filter(p=>!stay.includes(p));n+=gone.length
  s.data=put(stay.flat(),'f32');B=B.filter(k=>!/fixture|rock/.test(w.blockKinds[k[0]])||!gone.some(g=>Math.hypot(k[1]-g[0],k[3]-g[2])<.4&&k[4]<g[4]*1.2))
 }
 console.log('single lengths of fence taken away',n,'solids',b.length/8-B.length);w.blocks=put(B.flat(),'f32')
}
