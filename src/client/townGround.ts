import * as T from 'three'
import {SIZE,GRID} from '../world.ts'
import {valleyHeight} from '../valley.ts'
import {areas,townMaps,type Area,type AreaKind} from '../townMaps.ts'

// Yards, squares, parking lots, fields and road paint of the planned towns: polygons draped over
// the ground, cut along the physics grid's own triangles so they never float or sink. One mesh
// for the ground cover and one for the paint per town, all with one material.
// [atlas layer (-1: plain grain in the tint), tint, soft edge in metres, draw order]
const LOOK:Partial<Record<AreaKind,[number,number,number,number]>>={
 hay:[9,0xd9c27c,1.6,0],soil:[-2,0x5a3f2a,1.1,1],veg:[-1,0x6a4d34,1,1],wheat:[-1,0x9a7d48,1.2,1],corn:[-1,0x6a5236,1.2,1],
 earth:[-1,0x7d6248,.9,2],gravel:[-1,0x8d8574,1.2,3],asphalt:[-1,0x55565a,0,4],paved:[14,0xffffff,0,5],cobble:[14,0xe9dccb,0,5],paint:[-1,0xdedbd0,0,9]
}
const CELL=SIZE/GRID
type P=[number,number,number]
export function townGround(scene:T.Scene,material:T.Material){
 const meshes:{mesh:T.Mesh,center:T.Vector3}[]=[]
 const stats={meshes:0,triangles:0}
 const heights=new Map<number,number>()
 const H=(i:number,j:number)=>{
  const k=j*(GRID+1)+i;let h=heights.get(k)
  if(h===undefined){h=valleyHeight(i*CELL-SIZE/2,j*CELL-SIZE/2);heights.set(k,h)}
  return h
 }
 // Height of the physics triangle under a point.
 const ground=(x:number,z:number)=>{
  const fx=(x+SIZE/2)/CELL,fz=(z+SIZE/2)/CELL,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j
  return u+v<=1?H(i,j)+(H(i+1,j)-H(i,j))*u+(H(i,j+1)-H(i,j))*v:H(i+1,j+1)+(H(i,j+1)-H(i+1,j+1))*(1-u)+(H(i+1,j)-H(i+1,j+1))*(1-v)
 }
 const rim=(x:number,z:number,a:Area)=>{
  let d=1e9
  for(let i=0,j=a.pts.length-1;i<a.pts.length;j=i++){
   const [ax,az]=a.pts[j],[bx,bz]=a.pts[i],dx=bx-ax,dz=bz-az,t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
   d=Math.min(d,Math.hypot(x-ax-dx*t,z-az-dz*t))
  }
  return d
 }
 const ear=(a:Area)=>T.ShapeUtils.triangulateShape(a.pts.map(p=>new T.Vector2(...p)),[]).map(t=>{
  const p=t.map(i=>a.pts[i]) as [number,number][]
  return (p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0])<0?[p[0],p[2],p[1]]:p
 })
 // Clip a convex polygon to the left of each edge of a counter-clockwise triangle.
 const clip=(poly:[number,number][],tri:[number,number][])=>{
  for(let e=0;e<3&&poly.length;e++){
   const [ax,az]=tri[e],[bx,bz]=tri[(e+1)%3],side=(p:[number,number])=>(bx-ax)*(p[1]-az)-(bz-az)*(p[0]-ax),out:[number,number][]=[]
   for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],sp=side(p),sq=side(q)
    if(sp>=0)out.push(p)
    if(sp>=0!==sq>=0){const t=sp/(sp-sq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
   }
   poly=out
  }
  return poly
 }
 for(const m of townMaps)for(const paint of [false,true]){
  const pos:number[]=[],tint:number[]=[],surf:number[]=[],c=new T.Color()
  const list=areas.filter(a=>a.town===m.name&&(a.kind==='paint')===paint&&LOOK[a.kind]).sort((a,b)=>LOOK[a.kind]![3]-LOOK[b.kind]![3])
  for(const a of list){
   const [layer,hex,soft]=LOOK[a.kind]!,tris=ear(a);c.set(hex)
   const put=([x,y,z]:P)=>{pos.push(x,y,z);tint.push(c.r,c.g,c.b);surf.push(layer,soft?rim(x,z,a):9,soft)}
   for(const tri of tris){
    const x0=Math.min(...tri.map(p=>p[0])),x1=Math.max(...tri.map(p=>p[0])),z0=Math.min(...tri.map(p=>p[1])),z1=Math.max(...tri.map(p=>p[1]))
    const fill=(x:number,z:number,cell:number)=>{
     if(x>=x1||z>=z1||x+cell<=x0||z+cell<=z0)return
     // Half-size cells only where the soft edge fades; the middle follows the physics grid.
     if(soft&&cell===CELL&&rim(x+cell/2,z+cell/2,a)<soft+cell*.75){for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]])fill(x+u*cell/2,z+v*cell/2,cell/2);return}
     for(const half of [[[x,z],[x,z+cell],[x+cell,z]],[[x+cell,z],[x,z+cell],[x+cell,z+cell]]] as [number,number][][]){
      const q=clip(half,tri)
      if(q.length<3)continue
      const v=q.map(([a,b]):P=>[a,ground(a,b)+(paint?.075:.03),b])
      for(let k=1;k<v.length-1;k++){put(v[0]);put(v[k]);put(v[k+1])}
     }
    }
    for(let i=Math.floor((x0+SIZE/2)/CELL);i*CELL-SIZE/2<x1;i++)for(let j=Math.floor((z0+SIZE/2)/CELL);j*CELL-SIZE/2<z1;j++)fill(i*CELL-SIZE/2,j*CELL-SIZE/2,CELL)
   }
  }
  if(!pos.length)continue
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  g.setAttribute('aSurf',new T.Float32BufferAttribute(surf,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(pos.length).map((_,q)=>q%3===1?1:0),3))
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.name=paint?'town-paint':'town-ground';mesh.renderOrder=paint?2:.5;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
  scene.add(mesh);meshes.push({mesh,center:g.boundingSphere!.center.clone()})
  stats.meshes++;stats.triangles+=pos.length/9
 }
 return {stats,update(cam:T.Camera,all=false){for(const m of meshes)m.mesh.visible=all||Math.hypot(m.center.x-cam.position.x,m.center.z-cam.position.z)<(m.mesh.name==='town-paint'?220:420)},
  dispose(){for(const m of meshes){m.mesh.removeFromParent();m.mesh.geometry.dispose()}}}
}
