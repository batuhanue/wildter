// Where a head has room inside a van or a camper: measured on the finished model, so that the eye of someone who moves
// about in there never enters a seat, a cupboard or a wall. In the car's own frame (hubs at y = -.43).
//   node room.mjs 25 41 …   prints what it finds
import {BONES} from '../wildter/kit.mjs'
const MOVE=/^(hub|spare|knuckle|link|axle|tent|poptop|awning|poles|cargo|cap|tie)/,HEAD=.17,SIT=.74,r3=v=>Math.round(v*1000)/1000
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
/** The square of the distance from p to the triangle a b c. */
function near(p,a,b,c){const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);let q
 if(d1<=0&&d2<=0)q=a;else{const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp)
  if(d3>=0&&d4<=d3)q=b;else{const vc=d1*d4-d3*d2
   if(vc<=0&&d1>=0&&d3<=0){const v=d1/(d1-d3);q=[a[0]+ab[0]*v,a[1]+ab[1]*v,a[2]+ab[2]*v]}else{const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp)
    if(d6>=0&&d5<=d6)q=c;else{const vb=d5*d2-d1*d6
     if(vb<=0&&d2>=0&&d6<=0){const w=d2/(d2-d6);q=[a[0]+ac[0]*w,a[1]+ac[1]*w,a[2]+ac[2]*w]}else{const va=d3*d6-d5*d4
      if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/(d4-d3+d5-d6);q=[b[0]+(c[0]-b[0])*w,b[1]+(c[1]-b[1])*w,b[2]+(c[2]-b[2])*w]}
      else{const k=1/(va+vb+vc),v=vb*k,w=vc*k;q=[a[0]+ab[0]*v+ac[0]*w,a[1]+ab[1]*v+ac[1]*w,a[2]+ab[2]*v+ac[2]*w]}}}}}}
 const e=sub(p,q);return dot(e,e)}
/** floor: the bed's floor in the car's frame; back: the tail of the body; cap: as far forward as one goes (short of the driver's head).
 *  -> [where one sits first, half across, back, front, lamp height, where one lies, how high over the floor] or null if there is no room at all */
export function room(k,info,floor,back,cap){
 const D=.43+info.s.R,y=floor+SIT+D,T=k.t.filter(q=>!MOVE.test(BONES[q.b])).map(q=>q.p).filter(p=>Math.max(p[0][1],p[1][1],p[2][1])>floor+D+.1)
 const free=(x,z,h=y,r=HEAD)=>{const p=[x,h,z],R=r*r;for(const t of T){if(Math.min(t[0][2],t[1][2],t[2][2])>z+r||Math.max(t[0][2],t[1][2],t[2][2])<z-r||Math.min(t[0][1],t[1][1],t[2][1])>h+r||Math.max(t[0][1],t[1][1],t[2][1])<h-r)continue;if(near(p,...t)<R)return false}return true}
 // The longest stretch along the middle where a sitting head is clear of everything.
 const runs=[];let a=null;for(let z=r3(back+.2);z<=cap;z=r3(z+.02)){if(free(0,z)){a??=z}else if(a!==null){runs.push([a,r3(z-.02)]);a=null}}if(a!==null)runs.push([a,r3(cap)])
 if(!runs.length)return null
 const [z0,z1]=runs.reduce((m,r)=>r[1]-r[0]>m[1]-m[0]?r:m);let half=0;for(let x=.02;x<=.3;x=r3(x+.02)){let ok=true;for(let z=z0;z<=z1&&ok;z=r3(z+.04))ok=free(x,z)&&free(-x,z);if(!ok)break;half=x}
 // The roof over the middle of it: the bulb hangs a hand below.
 const zm=r3((z0+z1)/2);let top=y;while(top<y+1.6&&free(0,zm,top,.05))top+=.02
 // Lying down: on the highest thing in that stretch that a head can lie on (a mattress before the floor), in the middle of it.
 const all=k.t.filter(q=>!MOVE.test(BONES[q.b])).map(q=>q.p),on=(x,z)=>{let top=floor+D;for(const [a,b,c] of all){const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-9)continue
   const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,w=1-u-v;if(u<0||v<0||w<0)continue;const h=u*a[1]+v*b[1]+w*c[1];if(h>top&&h<y-.2)top=h}return top}
 const beds=[];for(let z=z0;z<=z1;z=r3(z+.02)){const hs=[-.3,-.15,0,.15,.3].map(x=>on(x,z)),h=Math.max(...hs),flat=h-Math.min(...hs)<.05;/* a bed is as wide as shoulders; the floor needs no asking */if(h<floor+D+.08){if(free(0,z,floor+D+.30,.12))beds.push([z,0])}else if(flat&&free(0,z,h+.28,.18))beds.push([z,r3(h-floor-D)])}
 const best=Math.max(0,...beds.map(q=>q[1])),good=beds.filter(q=>q[1]>best-.03),lie=good.length?good[good.length>>1]:[zm,0]
 return [zm,r3(half),r3(z0),r3(z1),r3(top-.12-D),lie[0],lie[1]]}
if(process.argv[1]?.endsWith('room.mjs')){const {Kit}=await import('../wildter/kit.mjs'),{build}=await import('./car.mjs'),{spots}=await import('./spots.mjs')
 for(const id of process.argv.slice(2)){const c=(await import(`./w${id}.mjs`)).default,k=new Kit(),i=build(k,c),s=spots(k,i,c);console.log(id,JSON.stringify(room(k,i,r3(s.boards[1]+.02),s.ends[1],s.eye[2]-.15)))}}
