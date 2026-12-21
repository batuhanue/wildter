import {retry} from './retry.ts'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {villageX} from '../valley.ts'
import {gridHeight} from './roadMesh.ts'

// The Meshy road tile models themselves, laid end to end along every road and bent to its curve.
// Every other tile is mirrored along the road, so neighbours always meet edge-to-identical-edge.
// The tile's sculpted top follows the ground height; its sides sink below the terrain.
// Purely visual: physics keeps driving on the source terrain grid.

export const tileIds=['asphalt','cobblestone','gravel','dirt','forest_trail','autumn_path','mud_track','rock_trail'] as const
type Id=typeof tileIds[number]
// Vertical scale of the sculpted relief (tiles are 1 × 1 units, about 0.1 unit of relief).
const RELIEF=2.2,LIFT=.03

type Road={name:string,width:number,closed:boolean,at:(t:number)=>[number,number],t0:number,t1:number,pick:(x:number,z:number)=>Id}
const ringPoint=(s:number):[number,number]=>{
 // Rounded rectangle around [-76,76]×[-78,78] at 30 m, counter-clockwise from the south-west corner.
 const R=30,segs:[number,(u:number)=>[number,number]][]=[
  [156,u=>[-106,-78+u]],[Math.PI*R/2,u=>{const a=u/R;return [-76-R*Math.cos(a),78+R*Math.sin(a)]}],
  [152,u=>[-76+u,108]],[Math.PI*R/2,u=>{const a=u/R;return [76+R*Math.sin(a),78+R*Math.cos(a)]}],
  [156,u=>[106,78-u]],[Math.PI*R/2,u=>{const a=u/R;return [76+R*Math.cos(a),-78-R*Math.sin(a)]}],
  [152,u=>[76-u,-108]],[Math.PI*R/2,u=>{const a=u/R;return [-76-R*Math.sin(a),-78-R*Math.cos(a)]}]]
 for(const [len,f] of segs){if(s<=len)return f(s);s-=len}
 return [-106,-78]
}
const ringLength=156*2+152*2+2*Math.PI*30

export const roadsLayout:Road[]=[
 {name:'spine',width:10,closed:false,at:z=>[villageX(z),z],t0:-103.5,t1:103.5,
  pick:(_,z)=>z< -63?'asphalt':z< -3?'cobblestone':z<63?'gravel':z<88?'dirt':'forest_trail'},
 {name:'shore',width:8,closed:false,at:x=>[x,-3-5*Math.sin(x/21)],t0:5,t1:101.5,pick:x=>x>84?'autumn_path':'gravel'},
 {name:'farm',width:8,closed:false,at:x=>[x,-44-3*Math.sin(x/16)],t0:-101.5,t1:-5,pick:()=>'gravel'},
 {name:'ring',width:9,closed:true,at:ringPoint,t0:0,t1:ringLength,
  pick:(x,z)=>z< -85?'asphalt':x< -70&&z>0&&z<38?'mud_track':z>82?'rock_trail':z>46&&x< -25?'forest_trail':x>73&&z>-9&&z<61?'autumn_path':'dirt'}]

// Arc-length parametrised polyline of a road centre line.
function track(r:Road){
 const n=Math.ceil(Math.abs(r.t1-r.t0)*4),pts:[number,number][]=[],len=[0]
 for(let i=0;i<=n;i++)pts.push(r.at(r.t0+(r.t1-r.t0)*i/n))
 for(let i=1;i<=n;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))
 const total=len[n]
 // Position and unit tangent at arc length s.
 function frame(s:number){
  s=Math.min(total,Math.max(0,s))
  let lo=0,hi=n
  while(hi-lo>1){const m=(lo+hi)>>1;if(len[m]<=s)lo=m;else hi=m}
  const f=(s-len[lo])/Math.max(1e-9,len[hi]-len[lo])
  const x=pts[lo][0]+(pts[hi][0]-pts[lo][0])*f,z=pts[lo][1]+(pts[hi][1]-pts[lo][1])*f
  const a=Math.max(0,lo-1),b=Math.min(n,hi+1),dx=pts[b][0]-pts[a][0],dz=pts[b][1]-pts[a][1],l=Math.hypot(dx,dz)||1
  return {x,z,tx:dx/l,tz:dz/l}
 }
 return {total,frame}
}

type Source={pos:Float32Array,nor:Float32Array,uv:Float32Array,index:Uint32Array,top:number,material:T.Material}
function source(gltf:{scene:T.Object3D},id:Id):Source{
 let mesh:T.Mesh|undefined
 gltf.scene.traverse(o=>{if(!mesh&&o instanceof T.Mesh)mesh=o})
 const g=mesh!.geometry
 const p=g.getAttribute('position'),nr=g.getAttribute('normal'),uv=g.getAttribute('uv')
 const pos=new Float32Array(p.count*3),nor=new Float32Array(p.count*3)
 const tops:number[]=[]
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=nr.getX(i),ny=nr.getY(i),nz=nr.getZ(i)
  // The autumn path runs along X in its model; turn it to run along Z like the others.
  if(id==='autumn_path'){[x,z]=[z,-x];[nx,nz]=[nz,-nx]}
  pos.set([x,y,z],3*i);nor.set([nx,ny,nz],3*i)
  if(ny>.6&&Math.abs(x)<.4&&Math.abs(z)<.4)tops.push(y)
 }
 tops.sort((a,b)=>a-b)
 const top0=tops[Math.floor(tops.length/2)]??0
 const all=g.index?Array.from(g.index.array as ArrayLike<number>):Array.from({length:p.count},(_,i)=>i)
 // Keep only the sculpted top: the diorama's side walls and base carry stretched texture.
 const keep:number[]=[]
 for(let k=0;k<all.length;k+=3){
  const [a,b,c]=[all[k],all[k+1],all[k+2]].map(i=>3*i)
  const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2]
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1
  const low=Math.min(pos[a+1],pos[b+1],pos[c+1])<top0-.09
  const rim=Math.max(Math.abs(pos[a]),Math.abs(pos[b]),Math.abs(pos[c]))>.485
  if(ny/l>.55&&!low&&!rim)keep.push(all[k],all[k+1],all[k+2])
 }
 const index=Uint32Array.from(keep)
 return {pos,nor,uv:Float32Array.from({length:uv.count*2},(_,k)=>k%2?uv.getY(k>>1):uv.getX(k>>1)),index,top:top0,material:mesh!.material as T.Material}
}

// Tiles along one road: [type, start arc length, length, mirrored].
export function tilesOf(r:Road){
 const {total,frame}=track(r)
 let count=Math.max(1,Math.round(total/r.width))
 if(r.closed&&count%2)count++
 const L=total/count,out:{id:Id,s:number,L:number,flip:boolean,x:number,z:number}[]=[]
 for(let k=0;k<count;k++){
  const c=frame((k+.5)*L)
  out.push({id:r.pick(c.x,c.z),s:k*L,L,flip:k%2===1,x:c.x,z:c.z})
 }
 return {tiles:out,frame}
}

export function roadTiles(scene:T.Scene,verts:Float32Array,canvas?:HTMLCanvasElement){
 const ground=gridHeight(verts),loader=new GLTFLoader(),group=new T.Group()
 group.name='road-tiles';scene.add(group)
 let closed=false
 const ready=Promise.all(tileIds.map(id=>retry(()=>loader.loadAsync(`/terrain/tiles/${id}.glb`)).then(g=>[id,source(g,id)] as const))).then(list=>{
  if(closed)return
  const src=new Map(list)
  // Gather bent copies per tile type, one merged mesh per type.
  const parts=new Map<Id,{pos:number[],nor:number[],uv:number[],idx:number[]}>()
  let count=0
  for(const r of roadsLayout){
   const {tiles,frame}=tilesOf(r)
   for(const t of tiles){
    const s=src.get(t.id)!,out=parts.get(t.id)??{pos:[],nor:[],uv:[],idx:[]}
    parts.set(t.id,out)
    const base=out.pos.length/3
    for(let i=0;i<s.pos.length/3;i++){
     const lx=s.pos[3*i],ly=s.pos[3*i+1],lz=s.pos[3*i+2]
     // A hair of overlap between neighbours closes hairline gaps at the tile ends.
     const along=(t.flip?.5-lz:lz+.5)*1.012-.006,f=frame(t.s+along*t.L)
     const rx=f.tz,rz=-f.tx,w=lx*r.width
     const x=f.x+rx*w,z=f.z+rz*w
     // Shoulders ease down into the terrain so the tile has no visible edge.
     const edge=Math.min(1,Math.max(0,(Math.abs(lx)-.36)/.12))
     out.pos.push(x,ground(x,z)+(LIFT+(ly-s.top)*RELIEF)*(1-edge)-.04*edge,z)
     const nx=s.nor[3*i],ny=s.nor[3*i+1],nz=s.nor[3*i+2]*(t.flip?-1:1)
     out.nor.push(rx*nx+f.tx*nz,ny,rz*nx+f.tz*nz)
     out.uv.push(s.uv[2*i],s.uv[2*i+1])
    }
    // Mirroring flips the winding; keep faces pointing up.
    for(let k=0;k<s.index.length;k+=3){
     const a=s.index[k],b=s.index[k+1],c=s.index[k+2]
     if(t.flip)out.idx.push(base+a,base+c,base+b);else out.idx.push(base+a,base+b,base+c)
    }
    count++
   }
  }
  let triangles=0
  for(const [id,p] of parts){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p.pos,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(p.nor,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(p.uv,2))
   g.setIndex(p.idx);g.normalizeNormals()
   g.computeBoundingSphere()
   const m=new T.Mesh(g,src.get(id)!.material)
   m.name='road-'+id;m.receiveShadow=true;m.matrixAutoUpdate=false
   group.add(m);triangles+=p.idx.length/3
  }
  if(canvas){canvas.dataset.roadTiles=String(count);canvas.dataset.roads=String(triangles)}
 }).catch(e=>console.warn('Road tiles unavailable',e))
 return {
  ready,
  dispose(){
   closed=true
   group.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(o.material as T.Material).dispose()}})
   group.removeFromParent()
  }
 }
}
