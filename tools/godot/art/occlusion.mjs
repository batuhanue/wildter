// What stands on the land takes some of the sky from the ground beside it. Worked out here once for every half metre of the
// map, so the phone reads one picture instead of working it out again in every frame.
//  occ.bin   5760 x 5760, three bytes each: how much sky the ground sees, how clean it is (0 at the foot of a wall), 255.
//  rim.bin   2880 x 2880, one byte each: squares and yards of asphalt or stone, 128 at their open edge and 40 more for every metre in.
//  tops.bin  1440 x 1440, one byte each: how high things reach above the ground, in fifths of a metre (shadows far away).
import fs from 'node:fs'
import {areas} from '../../../src/townMaps.ts'
const SIZE=2880,N=5760,CELL=SIZE/N,M=1440
const TREES={spruce:.5,fir:.5,scots_pine:.5,larch:.36,birch:.36,birch_bent:.36,oak:.5}
// Things on legs or wheels, and open halls: light comes in under them. The number is the sky left in the middle.
const OPEN={fuel_station:.5,lumber_mill:.42,bench:.5,picnic_table:.45,stall:.5,stall_green:.5,stall_yellow:.5,parasol:.75,camp_awning:.6,camp_table:.5,hay_cart:.35,trailer:.35,tractor:.35,car_hatch:.25,car_pickup:.25,
 parked_car:.25,log_truck:.25,wood_shelter:.35,wood_rack:.35,pallet:.4,stone_bridge:.9,camp_deck:.4,dock:.6}
const NONE=/^(utility_pole|flagpole|clothesline|radio_mast|cattail_reeds|hay_rows|quay|barn_door|sign|guardrail|power|camp_fire|stone_bridge|wood_bridge|mushroom)/
const THIN=/^(fence|lake_rail|mailbox|notice_board|lantern|camp_sign)/
export function occlusion(dir){
 const w=JSON.parse(fs.readFileSync(dir+'/world.json')),bin=fs.readFileSync(dir+'/world.bin')
 const f32=a=>new Float32Array(bin.buffer.slice(bin.byteOffset+a.o,bin.byteOffset+a.o+a.n*4))
 const sky=new Float32Array(N*N).fill(1),clean=new Float32Array(N*N).fill(1),tops=new Uint8Array(M*M)
 for(const s of w.sites){
  if(NONE.test(s.id))continue
  const d=f32(s.data),tree=TREES[s.id],open=OPEN[s.id],thin=THIN.test(s.id),stone=/rock|boulder|stump|log$|trunk|felled/.test(s.id)
  for(let i=0;i<d.length;i+=8){
   const [x,,z,yaw,W,H,D]=d.subarray(i,i+8),c=Math.cos(yaw),k=Math.sin(yaw)
   // How far the shade of it is felt.
   const reach=tree?W*.62+1:Math.min(7,H*(thin?.5:1.1)+.6),half=Math.hypot(W,D)/2+reach
   const x0=Math.max(0,Math.floor((x-half)/CELL+N/2)),x1=Math.min(N-1,Math.ceil((x+half)/CELL+N/2)),z0=Math.max(0,Math.floor((z-half)/CELL+N/2)),z1=Math.min(N-1,Math.ceil((z+half)/CELL+N/2))
   for(let j=z0;j<=z1;j++)for(let q=x0;q<=x1;q++){
    const dx=(q+.5-N/2)*CELL-x,dz=(j+.5-N/2)*CELL-z,o=j*N+q
    if(tree){
     // The crown takes a share of the sky all over; the trunk's foot is dark.
     const r=Math.hypot(dx,dz),e=Math.min(1,Math.max(0,1-r/reach)),foot=Math.max(0,1-r/(.35+H*.035))
     sky[o]*=(1-tree*.62*e*(2-e))*(1-.5*foot*foot);continue
    }
    const u=Math.abs(dx*c-dz*k)-W/2,v=Math.abs(dx*k+dz*c)-D/2,out=Math.hypot(Math.max(0,u),Math.max(0,v)),deep=-Math.max(u,v)
    if(out>=reach)continue
    // Half the sky is gone at the foot of a wall; it opens as one steps away from it.
    let l
    if(out>0){const e=1-out/reach;l=1-(thin?.3:open?.42:.56)*(1-out/Math.hypot(out,H*.55))*e*(2-e)}
    else l=open?1-.42-(1-.42-open)*Math.min(1,deep/.8):thin?.62:.4
    sky[o]*=l
    if(H>1.6&&!thin&&!stone&&!open)clean[o]*=out>0?Math.min(1,out/1.5):0
   }
   if(H<1.2)continue
   const R=tree?W*.42:0,h2=tree?R:Math.hypot(W,D)/2,U=SIZE/M
   for(let j=Math.max(0,Math.floor((z-h2)/U+M/2));j<=Math.min(M-1,(z+h2)/U+M/2);j++)for(let q=Math.max(0,Math.floor((x-h2)/U+M/2));q<=Math.min(M-1,(x+h2)/U+M/2);q++){
    const dx=(q+.5-M/2)*U-x,dz=(j+.5-M/2)*U-z;let h=0
    if(tree){const r=Math.hypot(dx,dz)/Math.max(R,1);if(r<1)h=H*(s.id==='spruce'||s.id==='fir'||s.id==='larch'?1-.8*r:.95-.3*r*r)}
    else if(Math.abs(dx*c-dz*k)<W/2+.4&&Math.abs(dx*k+dz*c)<D/2+.4&&!thin)h=H*.86
    const o=j*M+q;tops[o]=Math.max(tops[o],Math.min(255,h*5))
   }
  }
 }
 const out=Buffer.alloc(N*N*3);let mean=0
 for(let i=0;i<N*N;i++){const a=.42+.58*sky[i]; // what the sky does not give, the lit ground and walls about it do in part
  mean+=a;out[i*3]=a*255;out[i*3+1]=clean[i]*255;out[i*3+2]=255}
 fs.writeFileSync(dir+'/occ.bin',out);fs.writeFileSync(dir+'/tops.bin',tops)
 fs.writeFileSync(dir+'/rim.bin',rim(w,f32))
 return {mean:mean/N/N}
}
// An edge is open where neither another square nor a road goes on beyond it.
function rim(w,f32){
 const M=2880,out=Buffer.alloc(M*M),far=new Float32Array(M*M).fill(9),hard=areas.filter(a=>/^(asphalt|paved|cobble)$/.test(a.kind)),R=3
 const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[d,e]=p[j];if(b>z!==e>z&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c}
 const boxes=hard.map(a=>{const X=a.pts.map(p=>p[0]),Z=a.pts.map(p=>p[1]);return [Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z)]})
 const road=new Map(),key=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8)
 for(const r of w.roads){const X=f32(r.x),Z=f32(r.z);for(let i=0;i<X.length;i++){const k=key(X[i],Z[i]);(road.get(k)??road.set(k,[]).get(k)).push([X[i],Z[i],r.width/2-.3])}}
 const onRoad=(x,z)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of road.get(key(x+a*8,z+b*8))??[])if((q[0]-x)**2+(q[1]-z)**2<q[2]**2+1.5)return true;return false}
 const covered=(x,z,but)=>hard.some((a,i)=>{const b=boxes[i];return i!==but&&x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]&&inside(a.pts,x,z)})
 hard.forEach((a,n)=>{
  for(let i=0,j=a.pts.length-1;i<a.pts.length;j=i++){
   const [ax,az]=a.pts[j],[bx,bz]=a.pts[i],l=Math.hypot(bx-ax,bz-az),k=Math.max(1,Math.round(l/.25)),nx=(bz-az)/(l||1)*.12,nz=(ax-bx)/(l||1)*.12
   for(let q=0;q<=k;q++){
    const x=ax+(bx-ax)*q/k,z=az+(bz-az)*q/k;if(covered(x+nx,z+nz,n)||covered(x-nx,z-nz,n)||onRoad(x,z))continue
    for(let v=Math.floor(z-R+M/2);v<=z+R+M/2;v++)for(let u=Math.floor(x-R+M/2);u<=x+R+M/2;u++){if(u<0||v<0||u>=M||v>=M)continue;const o=v*M+u,d=Math.hypot(u+.5-M/2-x,v+.5-M/2-z);if(d<far[o])far[o]=d}
   }
  }
 })
 hard.forEach((a,n)=>{const b=boxes[n];for(let v=Math.floor(b[2]+M/2);v<=b[3]+M/2;v++)for(let u=Math.floor(b[0]+M/2);u<=b[1]+M/2;u++)if(inside(a.pts,u+.5-M/2,v+.5-M/2))out[v*M+u]=1})
 // Under a road the square goes on for two metres more; far from any square there is nothing.
 const on=Uint8Array.from(out),by=o=>{for(let v=-2;v<3;v++)for(let u=-2;u<3;u++)if(on[o+v*M+u])return true;return false}
 for(let o=0;o<M*M;o++)out[o]=far[o]>8?(on[o]||by(o)?255:0):Math.max(0,Math.min(255,128+(on[o]?1:-1)*far[o]*40))
 return out
}
if(process.argv[1]?.endsWith('occlusion.mjs')){const t=performance.now();console.log(occlusion(process.argv[2]??'.cache/godot-bake'),Math.round(performance.now()-t),'ms')}
