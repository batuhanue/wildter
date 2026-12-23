import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cyl,beam,V} from './procedural.ts'
import {block,plank,turned,fresh,shade} from './craft.ts'
import {trunk} from './machines.ts'
import {height} from '../world.ts'
import {CABIN,FINISHED,type LandSystem,type Plot} from '../simulation/land.ts'

// Land plots and the wooden cabin. A plot for sale has four corner stakes with a ribbon and a
// sign; an owned plot shows the timber and metal brought so far; the cabin rises in stages:
// piles (each cut to the ground under it, so no levelling is needed), plank floor, log walls
// with a door toward the road, a shingle roof and a stove pipe. Built once per stage change,
// merged into one vertex-coloured mesh per plot.

type G=T.BufferGeometry
const box=(w:number,h:number,d:number,x:number,y:number,z:number,hex:number,vary=.05)=>block(w,h,d,x,y,z,hex,{vary,c:Math.min(w,h,d,.12)*.16})
const SAWN=0xc9a473
const LOG=0x7a5637,PLANK=0xa57c4f,DARK=0x4b3624,ROOF=0x5d4a3a,STEEL=0x6f777c,RIBBON=0xd8433a,SIGN_SALE=0xe9c25a,SIGN_OWN=0x7fb46f

function merge(parts:G[]){
 const g=mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p))!
 parts.forEach(p=>p.dispose())
 g.computeBoundingSphere()
 return g
}

// Local (cabin-frame) point → world, with ground height under it.
const frame=(p:Plot)=>{
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 return (lx:number,lz:number)=>{const x=p.x+lx*c+lz*s,z=p.z-lx*s+lz*c;return height(x,z)-p.y}
}

// Pieces are added in the order they are built, so a later step only appends to an earlier one
// (tools/godot/cabins.mjs stores each plot once and draws the first so many triangles).
export function build(p:Plot,stage:number,part:number):{geo:G,window:boolean}{
 fresh();const parts:G[]=[],st=p.state,ground=frame(p)
 const W=CABIN.half.w,D=CABIN.half.d,e=p.size/2
 // Floor sits 0.55 m above the highest ground under the cabin.
 let top=-1e9
 for(const lx of [-W,0,W])for(const lz of [-D,0,D])top=Math.max(top,ground(lx,lz))
 const floor=top+.55

 // Sign post at the road-side corner: yellow for sale, green once owned.
 const sx=e-.6,sz=e+.4,sg=ground(sx,sz)
 parts.push(cyl(.06,.07,1.7,6,DARK,.08).translate(sx,sg+.85,sz))
 parts.push(box(1.1,.6,.06,sx,sg+1.45,sz+.07,st.owned?SIGN_OWN:SIGN_SALE,.03))
 parts.push(box(1.16,.06,.08,sx,sg+1.78,sz+.07,DARK,.05))

 if(!st.owned){
  // Corner stakes and a ribbon around the plot.
  const corners:[number,number][]=[[-e,-e],[e,-e],[e,e],[-e,e]]
  for(const [x,z] of corners)parts.push(box(.08,.9,.08,x,ground(x,z)+.45,z,PLANK,.08))
  for(let i=0;i<4;i++){
   const [ax,az]=corners[i],[bx,bz]=corners[(i+1)%4]
   parts.push(beam(V(ax,ground(ax,az)+.8,az),V(bx,ground(bx,bz)+.8,bz),.025,RIBBON))
  }
  return {geo:merge(parts),window:false}
 }

 // Material pile beside the site until the build starts.
 if(stage===0){
  const wood=st.wood,metal=st.metal
  for(let i=0;i<wood;i++){
   const row=Math.floor(i/5),col=i%5,x=-e+1.6+col*.24+(row%2)*.12,z=e-2.2
   parts.push(trunk(.11,2.2,x,ground(x,z)+.11+row*.2,z,8))
  }
  for(let i=0;i<metal;i++){
   const x=e-2.6+(i%3)*.5,z=e-2.4+Math.floor(i/3)*.45
   parts.push(box(.42,.04,.36,x,ground(x,z)+.04+.05*(i%2),z,STEEL,.06))
  }
 }

 // 1) Piles under the floor, each cut to its own ground height.
 if(stage>=1){
  let left=stage===1?Math.ceil(part*12):12
  for(const lx of [-W+.2,0,W-.2])for(const lz of [-D+.2,-D/3,D/3,D-.2]){
   const g=ground(lx,lz),h=floor-g
   if(left-->0&&h>.02)parts.push(trunk(.125,h+.1,0,0,0,8).rotateX(Math.PI/2).translate(lx,g+h/2-.05,lz))
  }
 }
 // 2) Joists and plank floor, a porch in front with two steps.
 if(stage>=2){
  const n=stage===2?Math.ceil(part*13):13
  for(let i=0;i<n;i++){
   const z=-D+i*(2*D/12.5)
   parts.push(plank(2*W+.1,.08,2*D/13-.012,0,floor-.04,z+D/13,PLANK,{vary:.1,end:SAWN}))
  }
  if(stage>2){
   for(const lx of [-W+.15,W-.15])parts.push(box(.14,.18,2*D,lx,floor-.17,0,DARK,.06))
   const pz=D+.8
   for(let i=0;i<7;i++)parts.push(plank(2*W,.08,.205,0,floor-.04,pz-.645+i*.215,PLANK,{vary:.1,end:SAWN}))
   for(const lx of [-W+.2,W-.2]){const g=ground(lx,D+1.4);parts.push(trunk(.1,floor-g,0,0,0,8).rotateX(Math.PI/2).translate(lx,g+(floor-g)/2,D+1.4))}
   const g=ground(0,D+1.9)
   for(let k=1;k<=2;k++){const y=g+(floor-g)*k/3;parts.push(box(1.2,.07,.35,0,y,D+1.55+(2-k)*.33,PLANK,.1))}
  }
 }
 // 3) Log walls (door toward the road, a window each side), then 4) the roof.
 let window=false
 if(stage>=3){
  const H=2.4,courses=12,r=H/courses/2
  const shown=stage===3?Math.ceil(Math.min(1,part/.7)*courses):courses
  for(let k=0;k<shown;k++){
   const y=floor+r+k*2*r
   // Front: door gap between -0.5 and 0.5 below 2.0 m.
   const door=y<floor+2
   const front=(x0:number,x1:number)=>parts.push(trunk(r*1.03,x1-x0,0,0,0,8).rotateY(Math.PI/2).translate((x0+x1)/2,y,D))
   if(door){front(-W-.15,-.5);front(.5,W+.15)}else front(-W-.15,W+.15)
   parts.push(trunk(r*1.03,2*W+.3,0,0,0,8).rotateY(Math.PI/2).translate(0,y,-D))
   // Sides with a window opening at 0.9–1.7 m.
   const win=y>floor+.9&&y<floor+1.7
   for(const sx of [-W,W]){
    if(win){
     parts.push(trunk(r*1.03,D-.6,sx,y+r*.01,-D/2-.3,8))
     parts.push(trunk(r*1.03,D-.6,sx,y+r*.01,D/2+.3,8))
    }else parts.push(trunk(r*1.03,2*D+.3,sx,y+r*.01,0,8))
   }
  }
  if(shown===courses){
   // Door, frames and shutters.
   for(let i=0;i<5;i++)parts.push(plank(1.95,.19,.05,0,0,0,0x6a4f36,{vary:.09}).rotateZ(Math.PI/2).translate(-.38+i*.19,floor+.98,D-.05))
   for(const y of [.45,1.55])parts.push(plank(.92,.13,.035,0,floor+y,D-.005,0x553d29),block(.4,.04,.015,-.24,floor+y,D+.018,0x33363a,{c:.004}))
   for(const s of [-1,1])parts.push(plank(2.05,.13,.12,0,0,0,DARK).rotateZ(Math.PI/2).translate(s*.55,floor+1.02,D));parts.push(plank(1.3,.14,.14,0,floor+2.08,D,DARK))
   parts.push(box(.06,.06,.06,.32,floor+1,D+.01,0x2c2c2c,0))
   for(const sx of [-W,W]){
    parts.push(box(.08,.08,1.3,sx,floor+.86,0,DARK,.05),box(.08,.08,1.3,sx,floor+1.74,0,DARK,.05))
    for(const z of [-.65,.65])parts.push(box(.04,.82,.36,sx*1.03,floor+1.3,z*1.25,0x6c7f5b,.05))
   }
   window=true
  }
  const roof=stage>=FINISHED?1:stage===3?Math.max(0,(part-.7)/.3):0
  if(roof>0){
   const ridge=floor+H+1.5,eave=floor+H,ow=W+.55,od=D+.9
   const rows=Math.ceil(roof*8)
   for(let i=0;i<rows;i++){
    for(const sx of [-1,1]){
     const t0=i/8,t1=(i+1)/8
     const a=V(sx*ow*(1-t0),eave+(ridge-eave)*t0-.06,0),b=V(sx*ow*(1-t1),eave+(ridge-eave)*t1,0)
     // A course of boards, each its own length and shade, lapping the one below.
     const l=a.distanceTo(b),tilt=Math.atan2(b.y-a.y,Math.abs(b.x-a.x)),n=4
     for(let j=0;j<n;j++){const w=2*od/n,q=plank(w-.01,.045,l*1.2,0,0,0,(i+j)%3?ROOF:0x6b5644,{vary:.12,wear:.2,rough:.5}).rotateY(Math.PI/2);parts.push(q.rotateZ(-sx*(tilt-.05)).translate((a.x+b.x)/2,(a.y+b.y)/2+.02+(j%2)*.008,-od+(j+.5)*w))}
    }
   }
   if(roof>=1){
    // Gables of vertical boards, ridge beam, stove pipe.
    for(const z of [-D,D])for(let i=-5;i<=5;i++){
     const x=i*W/5.5,h=(ridge-eave)*(1-Math.abs(x)/W)
     if(h>.05)parts.push(plank(h,W/5.5-.015,.05,0,0,0,PLANK,{vary:.12}).rotateZ(Math.PI/2).translate(x,eave+h/2,z))
    }
    parts.push(cyl(.09,.09,2*od+.2,6,DARK,.06).rotateX(Math.PI/2).translate(0,ridge+.04,0))
    parts.push(turned([[.17,-.95],[.13,-.82],[.09,-.8],[.09,.45],[.1,.46],[.1,.5],[.06,.52],[.06,.6],[.17,.6],[.15,.64],[0,.76]],9,k=>k<3||k>7?0x3d4245:STEEL).translate(-W*.55,ridge-.15,-D*.45))
   }
  }
 }
 const geo=merge(parts);shade([geo]);return {geo,window}
}

export function createLandView(scene:T.Scene,land:LandSystem){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0})
 const glass=new T.MeshStandardMaterial({color:0x1d2326,emissive:0xffb35c,emissiveIntensity:0,roughness:.3})
 type Node={root:T.Group,mesh?:T.Mesh,key:string,window?:T.Mesh}
 const nodes=new Map<string,Node>()

 const windows=(n:Node,p:Plot,floor:number)=>{
  const g=new T.PlaneGeometry(.66,.72)
  const m=new T.Mesh(g,glass)
  const pair=new T.Group()
  for(const sx of [-1,1]){const w=m.clone();w.position.set(sx*(CABIN.half.w+.01),floor+1.3,0);w.rotation.y=sx*Math.PI/2;pair.add(w)}
  n.root.add(pair)
  return m
 }

 return {
  update(cam:T.Camera,night=0,all=false){
   const cx=cam.position.x,cz=cam.position.z
   glass.emissiveIntensity=night*1.6
   for(const p of land.plots){
    const near=all&&(p.state.owned||p.state.stage>0)||(p.x-cx)**2+(p.z-cz)**2<420*420
    let n=nodes.get(p.id)
    if(!near){if(n)n.root.visible=false;continue}
    const st=p.state
    // Rebuild on a visible change only: ownership, materials, stage, or a tenth of a stage.
    const part=st.stage>0&&st.stage<FINISHED?Math.floor(st.progress*10)/10:0
    const key=`${+st.owned}/${st.wood}/${st.metal}/${st.stage}/${part}`
    if(!n){
     const root=new T.Group()
     root.position.set(p.x,p.y,p.z);root.rotation.y=p.yaw
     scene.add(root)
     n={root,key:''};nodes.set(p.id,n)
    }
    n.root.visible=true
    if(n.key!==key){
     n.key=key
     if(n.mesh){n.mesh.geometry.dispose();n.mesh.removeFromParent()}
     const {geo,window}=build(p,st.stage,part)
     n.mesh=new T.Mesh(geo,material);n.mesh.castShadow=n.mesh.receiveShadow=true
     n.root.add(n.mesh)
     if(window&&!n.window){
      const ground=frame(p);let top=-1e9
      for(const lx of [-CABIN.half.w,0,CABIN.half.w])for(const lz of [-CABIN.half.d,0,CABIN.half.d])top=Math.max(top,ground(lx,lz))
      n.window=windows(n,p,top+.55)
     }
    }
   }
  },
  dispose(){
   for(const n of nodes.values()){n.root.removeFromParent();n.mesh?.geometry.dispose()}
   nodes.clear()
   material.dispose();glass.dispose()
  }
 }
}
