import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {PROP_SIZE} from '../valleyProps.ts'
import {seedRandom} from '../world.ts'

// Procedural models for the valley props, built in code so they cost no download and match
// their placement boxes exactly. Each model returns its parts already normalised to the unit
// box (x, z centred in [-.5, .5], y in [0, 1]); landscape.ts scales them per instance.
// Parts share one vertex-coloured PBR material unless they need a texture (leaf cards).

type Part=T.BufferGeometry
const col=new T.Color()
export function paint(g:Part,hex:number,vary=.06,seed=1,endGrain?:number){
 g=g.index?g:g
 const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),rng=seedRandom(seed)
 for(let i=0;i<p.count;i++){
  col.setHex(endGrain!==undefined&&Math.abs(n.getX(i))>.9?endGrain:hex)
  const k=1+(rng()-.5)*2*vary
  c[i*3]=col.r*k;c[i*3+1]=col.g*k;c[i*3+2]=col.b*k
 }
 g.setAttribute('color',new T.BufferAttribute(c,3))
 if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2))
 return g
}
let seed=1
export const box=(w:number,h:number,d:number,x:number,y:number,z:number,hex:number,vary=.06)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),hex,vary,seed++)
// Cylinder along +Y unless rotated by the caller.
export const cyl=(rt:number,rb:number,h:number,seg:number,hex:number,vary=.05,endGrain?:number)=>paint(new T.CylinderGeometry(rt,rb,h,seg),hex,vary,seed++,endGrain)
// A box stretched between two points (beams, braces).
export function beam(a:T.Vector3,b:T.Vector3,t:number,hex:number){
 const d=new T.Vector3().subVectors(b,a),l=d.length()
 const g=new T.BoxGeometry(t,l,t)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
 g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
 return paint(g,hex,.05,seed++)
}
export const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)

// Shared materials: wood/steel/paint all come from vertex colours.
let shared:T.MeshStandardMaterial|undefined
export const surface=()=>shared??=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0})

function normalise(parts:Part[][],size:readonly [number,number,number]){
 // All parts of a model share one frame: fit the union box onto the unit box.
 const all=parts.flat(),bb=new T.Box3()
 for(const g of all){g.computeBoundingBox();bb.union(g.boundingBox!)}
 const c=bb.getCenter(new T.Vector3()),s=bb.getSize(new T.Vector3())
 void size
 return parts.map(list=>{
  const g=mergeGeometries(list.map(x=>x.index?x.toNonIndexed():x))!
  list.forEach(x=>x.dispose())
  g.translate(-c.x,-bb.min.y,-c.z);g.scale(1/s.x,1/s.y,1/s.z)
  g.computeBoundingBox();g.computeBoundingSphere()
  return g
 })
}

const WOOD=0x80654a,OLD_WOOD=0x7a6d5e,STEEL=0x9aa0a4
const models:Record<string,()=>Part[][]>={
 power_pole(){
  const p:Part[]=[]
  p.push(cyl(.11,.15,9,8,0x5d4634).translate(0,4.5,0))
  p.push(box(1.7,.13,.13,0,8.55,0,0x5a4431))
  for(const x of [-.72,.72])p.push(cyl(.05,.065,.2,8,0xd9d6cc,.03).translate(x,8.72,0))
  p.push(cyl(.05,.065,.2,8,0xd9d6cc,.03).translate(0,9.1,0))
  p.push(beam(V(-.55,8.5,0),V(0,7.9,0),.07,0x5a4431),beam(V(.55,8.5,0),V(0,7.9,0),.07,0x5a4431))
  // Small transformer can on some poles is skipped: wires read fine without it.
  return [p]
 },
 fence(){
  const p:Part[]=[]
  for(const x of [-1.44,1.44])p.push(box(.13,1.15,.13,x,.575,0,OLD_WOOD,.1))
  for(const y of [.42,.82])p.push(box(3,.13,.045,0,y,.05,OLD_WOOD,.12))
  return [p]
 },
 guardrail(){
  const p:Part[]=[]
  for(const x of [-1.9,0,1.9])p.push(box(.1,.82,.1,x,.41,-.1,0x8f9497,.04))
  p.push(box(4,.32,.05,0,.6,.06,0xc3c8cb,.03),box(4,.06,.08,0,.6,.09,0xaeb3b6,.03))
  p.push(box(4,.05,.07,0,.74,.05,0xb5babd,.03),box(4,.05,.07,0,.46,.05,0xb5babd,.03))
  return [p]
 },
 hay_bale(){
  const g=cyl(.7,.7,1.25,18,0xc9ad62,.08,0xd8c27e).rotateX(Math.PI/2).translate(0,.7,0)
  return [[g,cyl(.705,.705,.05,18,0xb59a55,.05).rotateX(Math.PI/2).translate(0,.7,.3),cyl(.705,.705,.05,18,0xb59a55,.05).rotateX(Math.PI/2).translate(0,.7,-.3)]]
 },
 hay_stack(){
  const p:Part[]=[],rows=[[-.83,0,.83],[-.83,0,.83],[-.42,.42],[0]]
  rows.forEach((xs,k)=>xs.forEach(x=>p.push(box(.8,.43,1.22,x,.22+k*.44,(k%2-.5)*.03,0xcdb268,.1))))
  return [p]
 },
 log_pile(){
  const p:Part[]=[]
  const rows=[4,3,2],r=.23
  rows.forEach((n,k)=>{for(let i=0;i<n;i++){
   const z=(i-(n-1)/2)*r*2.02,y=r+k*r*1.74,len=4.4+((i*7+k*3)%5)*.05
   p.push(cyl(r*(.9+((i+k)%3)*.06),r,len,9,0x5b4532,.12,0xcfae7f).rotateZ(Math.PI/2).translate(((i+k)%2-.5)*.12,y,z))
  }})
  for(const x of [-2.1,2.1])for(const z of [-1.1,1.1])p.push(box(.12,1.3,.12,x,.65,z,0x6a543e,.08))
  return [p]
 },
 barrel(){
  const p:Part[]=[cyl(.3,.3,.9,14,0xe2e2e2,.04).translate(0,.45,0)]
  for(const y of [.08,.45,.82])p.push(cyl(.312,.312,.04,14,0x9b9b9b,.03).translate(0,y,0))
  p.push(cyl(.06,.06,.03,8,0x555555,.02).translate(.15,.915,0))
  return [p]
 },
 crate_stack(){
  const p:Part[]=[]
  const crate=(x:number,y:number,z:number,ry:number)=>{
   const g=[box(.9,.8,1.2,0,0,0,0xa57d4e,.1),box(.94,.1,1.22,0,.33,0,0x7e5d38,.06),box(.94,.1,1.22,0,-.33,0,0x7e5d38,.06),box(.1,.82,1.24,-.42,0,0,0x7e5d38,.06),box(.1,.82,1.24,.42,0,0,0x7e5d38,.06)]
   for(const q of g){q.rotateY(ry);q.translate(x,y,z);p.push(q)}
  }
  crate(-.49,.4,0,0);crate(.49,.4,0,.04);crate(-.18,1.21,.01,-.12)
  return [p]
 },
 pallet(){
  const p:Part[]=[]
  for(const x of [-.55,0,.55])p.push(box(.1,.1,1.05,x,.05,0,0x9c7d58,.1))
  for(let i=0;i<6;i++)p.push(box(1.25,.035,.13,0,.12,-.45+i*.18,0xb08f66,.12))
  return [p]
 },
 road_sign(){
  const p:Part[]=[cyl(.035,.035,2.55,8,0x8c9195,.03).translate(0,1.275,-.03)]
  const tri=(r:number,z:number,hex:number)=>cyl(r,r,.02,3,hex,.02).rotateX(Math.PI/2).rotateZ(Math.PI).translate(0,2.03,z)
  p.push(tri(.52,.0,0xc72a24),tri(.41,.015,0xf3f0e8))
  // Bend arrow on the plate.
  p.push(box(.06,.26,.01,0,1.98,.03,0x1d1d1d,.01),box(.16,.06,.01,.05,2.09,.03,0x1d1d1d,.01))
  p.push(box(.95,.001,.12,0,0,0,0x8c9195))
  return [p]
 },
 lookout_tower(){
  const p:Part[]=[],top=12,base=2.1,up=1.55
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(const [sx,sz] of corners)p.push(beam(V(sx*base,0,sz*base),V(sx*up,top,sz*up),.24,0x6f5843))
  for(let k=0;k<4;k++){
   const y0=k*3,y1=y0+3,r0=base+(up-base)*y0/top,r1=base+(up-base)*y1/top
   for(let f=0;f<4;f++){
    const [ax,az]=corners[f],[bx,bz]=corners[(f+1)%4]
    p.push(beam(V(ax*r0,y0+.2,az*r0),V(bx*r1,y1,bz*r1),.1,0x7d6750),beam(V(bx*r0,y0+.2,bz*r0),V(ax*r1,y1,az*r1),.1,0x7d6750))
    p.push(beam(V(ax*r1,y1,az*r1),V(bx*r1,y1,bz*r1),.12,0x6f5843))
   }
  }
  // Stair flights zigzag up the middle.
  for(let k=0;k<6;k++){const y=k*2,s=k%2?1:-1;p.push(beam(V(-.7*s,y+.1,-.4),V(.7*s,y+2,.4),.5,0x8a7259))}
  p.push(box(4.2,.22,4.2,0,top+.11,0,0x7a6550,.08))
  for(const [sx,sz] of corners)p.push(box(.16,2.2,.16,sx*1.95,top+1.32,sz*1.95,0x6f5843))
  for(const [w,d,x,z] of [[4.06,.08,0,1.97],[4.06,.08,0,-1.97],[.08,4.06,1.97,0],[.08,4.06,-1.97,0]])p.push(box(w,1.05,d,x,top+.75,z,0x8b735a,.1))
  const roof=cyl(0,3.3,1.4,4,0x5a3a2d,.06).rotateY(Math.PI/4).translate(0,top+3.1,0)
  p.push(roof)
  return [p]
 },
 radio_mast(){
  const p:Part[]=[],h=41.2,r=.62,legs=[0,1,2].map(i=>[Math.cos(i*2.094)*r,Math.sin(i*2.094)*r])
  const band=(y:number)=>Math.floor(y/6.9)%2?0xf2f1ec:0xd2362c
  for(const [x,z] of legs)for(let y=0;y<h;y+=6.9)p.push(beam(V(x,y,z),V(x,Math.min(h,y+6.9),z),.09,band(y)))
  for(let y=0;y<h-1;y+=1.6){
   for(let i=0;i<3;i++){
    const [ax,az]=legs[i],[bx,bz]=legs[(i+1)%3]
    p.push(beam(V(ax,y,az),V(bx,y+1.6,bz),.035,band(y)),beam(V(ax,y+1.6,az),V(bx,y+1.6,bz),.04,band(y)))
   }
  }
  p.push(box(4.2,.3,4.2,0,.15,0,0x9b9c98,.05))
  p.push(box(.5,.5,.5,0,h+.25,0,0x3a3a3a,.02))
  for(const [y,dir] of [[30,0],[30,2.09],[30,4.19]] as const)p.push(box(.8,.5,.12,Math.cos(dir)*.9,y,Math.sin(dir)*.9,0xe8e8e8,.02))
  return [p]
 },
 water_tower(){
  const p:Part[]=[],legH=11,R=2.25
  const legs=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(const [sx,sz] of legs)p.push(beam(V(sx*R*1.15,0,sz*R*1.15),V(sx*R,legH,sz*R),.28,0x6e7378))
  for(let k=0;k<3;k++){
   const y0=k*3.6,y1=y0+3.6
   for(let f=0;f<4;f++){
    const [ax,az]=legs[f],[bx,bz]=legs[(f+1)%4],s0=R*(1.15-.15*y0/legH),s1=R*(1.15-.15*y1/legH)
    p.push(beam(V(ax*s0,y0+.3,az*s0),V(bx*s1,y1,bz*s1),.08,0x7d8287),beam(V(bx*s0,y0+.3,bz*s0),V(ax*s1,y1,az*s1),.08,0x7d8287))
   }
  }
  p.push(cyl(3.2,3.2,4.3,24,0xbfc8cb,.04).translate(0,legH+2.15,0))
  p.push(cyl(3.24,3.24,.6,24,0x4f7a9c,.03).translate(0,legH+3.1,0))
  p.push(cyl(3.24,3.24,.18,24,0x8c9599,.03).translate(0,legH+.09,0))
  p.push(cyl(.15,3.35,1.7,24,0x8a5a44,.06).translate(0,legH+5.15,0))
  for(let y=0;y<legH+4.2;y+=.4)p.push(box(.5,.04,.04,0,y,R*1.15-.02+(y>legH?.95:-.15*y/legH*R),0x5d6166,.02))
  return [p]
 },
 dock(){
  const p:Part[]=[]
  for(let z=-7.4;z<=7.4;z+=.26)p.push(box(3.2,.06,.22,0,.52,z,0x8b7457,.14))
  for(const x of [-1.3,1.3])p.push(box(.16,.16,15,x,.41,0,0x6b5843,.06))
  for(let z=-7;z<=7;z+=3.5)for(const x of [-1.45,1.45])p.push(cyl(.11,.12,.55,8,0x5a4a39,.08).translate(x,.275,z))
  return [p]
 },
 sawmill(){
  // Open timber shed on a slab: posts, pitched tin roof, a saw bench with its blade, sawn
  // boards stacked under cover and a log deck on the road side. 13 x 6.2 x 8 m.
  const p:Part[]=[]
  p.push(box(13,.2,8,0,.1,0,0x9a958a,.04))
  const xs=[-5.6,-1.9,1.9,5.6]
  for(const x of xs)for(const z of [-2.7,2.7])p.push(box(.26,4.4,.26,x,2.4,z,WOOD,.08))
  for(const z of [-2.7,2.7])p.push(box(11.6,.32,.22,0,4.55,z,0x6d5440,.06))
  for(const x of xs)p.push(box(.2,.26,5.6,x,4.55,0,0x6d5440,.06))
  // Roof: two pitched planes with ribs, ridge cap.
  const pitch=Math.atan2(1.4,4)
  for(const side of [-1,1]){
   const plane=box(12.8,.08,4.4,0,0,0,0x8b3a2a,.05).rotateX(side*pitch).translate(0,5.4,side*2.05)
   p.push(plane)
   for(let x=-6.1;x<=6.1;x+=.7)p.push(box(.06,.06,4.4,x,0,0,0x7a3325,.03).translate(0,.06,0).rotateX(side*pitch).translate(0,5.4,side*2.05))
  }
  p.push(box(12.9,.16,.4,0,6.1,0,0x6e2c20,.03))
  // Back wall boards so the shed reads as a building from the road.
  for(let x=-5.5;x<5.6;x+=.36)p.push(box(.32,4.2,.06,x,2.3,-2.85,0x8a6d4e,.12))
  // Saw bench and blade.
  p.push(box(4.2,.9,1,-1,.65,.4,0x5c5a55,.05),box(4.4,.08,1.1,-1,1.12,.4,0x6f7477,.03))
  p.push(cyl(.55,.55,.04,24,0xc9cdd0,.02).rotateX(Math.PI/2).translate(-1,1.3,.4))
  p.push(box(.6,.5,.5,-1,1.4,1.05,0x3f6e8c,.04))
  // Sawn board stacks with spacer sticks.
  for(const [bx,bz] of [[3.6,-1.2],[3.6,1.2]] as const)for(let k=0;k<6;k++){
   p.push(box(2.6,.09,1.5,bx,.3+k*.16,bz,0xd4b483,.12))
   if(k<5)for(const dx of [-1,0,1])p.push(box(.06,.07,1.5,bx+dx*1.1,.37+k*.16,bz,0x7a5c3c,.05))
  }
  // Log deck in front of the shed (road side): skids and a row of logs.
  for(const x of [-5,-2.5])p.push(box(.2,.25,3,x,.32,3.2,0x5a4431,.08))
  for(let i=0;i<4;i++)p.push(cyl(.26,.28,4.2,9,0x5b4532,.12,0xcfae7f).rotateZ(Math.PI/2).translate(-3.75,.7,2.2+i*.58))
  return [p]
 },
 oak_tree:broadleaf
}

// Leaf cluster card: drawn once per page into a canvas, alpha cut-out.
let leafTex:T.CanvasTexture|undefined
function leaves(){
 if(leafTex)return leafTex
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d')!,rng=seedRandom(91)
 for(let i=0;i<230;i++){
  const r=Math.sqrt(rng())*112,a=rng()*6.283,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r*.92
  const l=10+rng()*9,w=l*(.42+rng()*.14),ang=rng()*6.283,shade=.62+.38*(1-r/128)*rng()+.15*rng()
  g.save();g.translate(x,y);g.rotate(ang)
  g.fillStyle=`rgb(${Math.round(118*shade)},${Math.round(150*shade)},${Math.round(72*shade)})`
  g.beginPath();g.ellipse(0,0,l,w,0,0,6.283);g.fill()
  g.strokeStyle=`rgba(40,58,24,.55)`;g.lineWidth=1.2;g.beginPath();g.moveTo(-l*.9,0);g.lineTo(l*.9,0);g.stroke()
  g.restore()
 }
 leafTex=new T.CanvasTexture(c)
 leafTex.colorSpace=T.SRGBColorSpace;leafTex.anisotropy=4
 return leafTex
}
// A round-crowned broadleaf: tapered trunk, five limbs and ~110 leaf cards whose normals
// point out of the crown, so the canopy shades like one soft mass rather than flat cards.
function broadleaf():Part[][]{
 const rng=seedRandom(7),bark:Part[]=[],crown:Part[]=[]
 bark.push(cyl(.3,.48,4.2,10,0x5b4838,.1).translate(0,2.1,0))
 const limbs:T.Vector3[]=[]
 for(let i=0;i<6;i++){
  const a=i*1.047+rng()*.5,out=2.2+rng()*1.3,y0=3.1+rng()*.9
  const end=V(Math.cos(a)*out,y0+2.1+rng()*1.2,Math.sin(a)*out)
  bark.push(beam(V(0,y0,0),end,.26-.02*i,0x58473a))
  limbs.push(end)
 }
 limbs.push(V(0,8.4,0))
 const centre=V(0,6.6,0)
 for(let i=0;i<120;i++){
  const hub=limbs[i%limbs.length]
  const p=V((rng()-.5)*3.4,(rng()-.5)*2.6,(rng()-.5)*3.4).add(hub)
  p.y=Math.max(p.y,4.2)
  const s=2+rng()*.9
  const g=new T.PlaneGeometry(s,s)
  g.rotateX(rng()*Math.PI);g.rotateY(rng()*Math.PI*2);g.rotateZ((rng()-.5)*1.2)
  g.translate(p.x,p.y,p.z)
  const pos=g.attributes.position,nor=g.attributes.normal,c=new Float32Array(pos.count*3)
  for(let k=0;k<pos.count;k++){
   const v=V(pos.getX(k),pos.getY(k),pos.getZ(k))
   const n=v.clone().sub(centre).multiply(V(1,1.25,1)).normalize()
   nor.setXYZ(k,n.x,n.y,n.z)
   // Inner and lower leaves sit in the crown's own shade.
   const ao=Math.min(1,.55+.45*Math.min(1,v.clone().sub(centre).length()/4.2))*(.8+.2*Math.min(1,(v.y-3.5)/5))
   c[k*3]=c[k*3+1]=c[k*3+2]=ao
  }
  g.setAttribute('color',new T.BufferAttribute(c,3))
  crown.push(g)
 }
 return [bark,crown]
}

export const procedural:Record<string,()=>T.Mesh[]>={}
for(const [id,build] of Object.entries(models)){
 procedural[id]=()=>{
  seed=1
  const size=(PROP_SIZE as Record<string,readonly [number,number,number]>)[id]??[1,1,1]
  const geos=normalise(build(),size)
  return geos.map((g,i)=>{
   if(id==='oak_tree'&&i===1){
    const m=new T.MeshStandardMaterial({map:leaves(),vertexColors:true,alphaTest:.5,side:T.DoubleSide,roughness:.9})
    return new T.Mesh(g,m)
   }
   return new T.Mesh(g,surface().clone())
  })
 }
}
