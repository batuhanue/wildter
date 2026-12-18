import * as T from 'three'
import {SIZE,GRID} from '../world.ts'
import {roads,lakes,riverZ,riverLevel,RIVER,valleyHeight,forestAt,fbm,waterLevel,type Road} from '../valley.ts'

// Terrain for the 2 km valley: 32 x 32 quad chunks cut straight from the physics grid,
// each with four index buffers (every 1st, 2nd, 4th, 8th vertex) and skirts that hide
// the cracks between neighbours at different detail.
const CH=32,STEPS=[1,2,4,8],RANGES=[150,340,700]

function borderOrder(){
  const side=CH+1,out:number[]=[],v=(i:number,j:number)=>j*side+i
  for(let i=0;i<CH;i++)out.push(v(i,0))
  for(let j=0;j<CH;j++)out.push(v(CH,j))
  for(let i=CH;i>0;i--)out.push(v(i,CH))
  for(let j=CH;j>0;j--)out.push(v(0,j))
  return out
 }

export function terrainChunks(scene:T.Scene,verts:Float32Array,material:T.Material){
 const n=GRID+1,count=GRID/CH,skirt=6
 const normals=new Float32Array(verts.length)
 const H=(i:number,j:number)=>verts[3*(Math.min(n-1,Math.max(0,j))*n+Math.min(n-1,Math.max(0,i)))+1]
 const step=SIZE/GRID
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const dx=(H(i+1,j)-H(i-1,j))/(2*step),dz=(H(i,j+1)-H(i,j-1))/(2*step),l=Math.hypot(dx,1,dz)
  normals.set([-dx/l,1/l,-dz/l],3*(j*n+i))
 }
 const side=CH+1,inner=side*side
 const chunks:{mesh:T.Mesh,lods:T.BufferAttribute[],center:T.Vector3,lod:number}[]=[]
 const border=borderOrder()
 // Index buffers depend only on the step, not on the chunk.
 const indexFor=STEPS.map(st=>{
  const idx:number[]=[],v=(i:number,j:number)=>j*side+i
  for(let j=0;j<CH;j+=st)for(let i=0;i<CH;i+=st){
   const a=v(i,j),b=v(i+st,j),c=v(i,j+st),d=v(i+st,j+st)
   idx.push(a,c,b,b,c,d)
  }
  // Skirt ring: vertex inner+k sits under the k-th border vertex (walk order below).
  const ring:number[]=[]
  for(let i=0;i<CH;i+=st)ring.push(v(i,0))
  for(let j=0;j<CH;j+=st)ring.push(v(CH,j))
  for(let i=CH;i>0;i-=st)ring.push(v(i,CH))
  for(let j=CH;j>0;j-=st)ring.push(v(0,j))
  for(let k=0;k<ring.length;k++){
   const a=ring[k],b=ring[(k+1)%ring.length],sa=inner+border.indexOf(a),sb=inner+border.indexOf(b)
   idx.push(a,b,sa,b,sb,sa,a,sa,b,b,sa,sb)
  }
  return idx
 })
 const indices=STEPS.map((_,k)=>new Uint32Array(indexFor[k]))
 for(let cz=0;cz<count;cz++)for(let cx=0;cx<count;cx++){
  const total=inner+border.length
  const pos=new Float32Array(total*3),nor=new Float32Array(total*3),uv=new Float32Array(total*2)
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const src=3*((cz*CH+j)*n+cx*CH+i),dst=j*side+i
   pos.set(verts.subarray(src,src+3),dst*3);nor.set(normals.subarray(src,src+3),dst*3)
  }
  border.forEach((b,k)=>{
   const d=inner+k
   pos[d*3]=pos[b*3];pos[d*3+1]=pos[b*3+1]-skirt;pos[d*3+2]=pos[b*3+2]
   nor.set(nor.subarray(b*3,b*3+3),d*3)
  })
  for(let k=0;k<total;k++){uv[k*2]=pos[k*3]/SIZE+.5;uv[k*2+1]=pos[k*3+2]/SIZE+.5}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(nor,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  const lods=indices.map(a=>new T.BufferAttribute(a,1))
  g.setIndex(lods[0])
  g.computeBoundingBox();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.name='terrain-chunk'
  scene.add(mesh)
  chunks.push({mesh,lods,center:g.boundingSphere!.center.clone(),lod:0})
 }
 const stats={chunks:chunks.length,triangles:0}
 return {
  stats,
  update(cam:T.Camera){
   let tris=0
   for(const c of chunks){
    const d=Math.hypot(c.center.x-cam.position.x,c.center.z-cam.position.z)
    let lod=0
    while(lod<RANGES.length&&d>RANGES[lod])lod++
    if(lod!==c.lod){c.lod=lod;c.mesh.geometry.setIndex(c.lods[lod])}
    tris+=c.lods[lod].count/3
   }
   stats.triangles=tris
  },
  dispose(){for(const c of chunks){c.mesh.removeFromParent();c.mesh.geometry.dispose()}}
 }
}

// Atlas layers: 0 asphalt, 1 cobble, 2 gravel, 3 dirt, 4 forest trail, 5 autumn path,
// 6 mud track, 7 rock trail, 8 swamp trail.
function layersAt(r:Road,x:number,z:number):[number,number,number]{
 const f=forestAt(x,z),wet=waterLevel(x,z)>-1e8||Math.hypot((x+650)/300,(z+780)/210)<1
 const n=fbm(x/60,z/60,2)
 const k=(a:number)=>Math.min(1,Math.max(0,a))
 switch(r.kind){
  case 'asphalt':return [0,2,k((n-.62)*3)]
  case 'cobble':return [1,0,0]
  case 'gravel':return [2,3,k((n-.55)*2.5+f*.3)]
  case 'dirt':return [3,n>.5?4:5,k(f*1.3-.15)]
  case 'mud':return [6,8,wet?1:k((n-.5)*2)]
  case 'rock':return [7,3,k((.45-n)*2)]
 }
}
export function roadRibbons(scene:T.Scene,material:T.Material){
 const order={dirt:0,mud:1,rock:2,gravel:3,cobble:4,asphalt:5}
 const meshes:T.Mesh[]=[]
 const sorted=[...roads].sort((a,b)=>order[a.kind]-order[b.kind])
 sorted.forEach((r,ri)=>{
  const across=6,width=r.width*1.42,n=r.x.length
  // One tile repeat every ~7.6 m keeps the baked ruts at their modelled scale.
  const period=r.kind==='asphalt'?7.8:7.4
  const pos:number[]=[],uv:number[]=[],right:number[]=[],mix:number[]=[],idx:number[]=[]
  for(let i=0;i<n;i++){
   const a=Math.max(0,i-1),b=Math.min(n-1,i+1)
   let tx=r.x[b]-r.x[a],tz=r.z[b]-r.z[a];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l
   const rx=tz,rz=-tx
   const L=layersAt(r,r.x[i],r.z[i])
   for(let k=0;k<=across;k++){
    const t=k/across,o=(t-.5)*width,x=r.x[i]+rx*o,z=r.z[i]+rz*o
    pos.push(x,valleyHeight(x,z)+.05,z)
    uv.push(t,r.s[i]/period)
    right.push(rx,rz)
    mix.push(...L)
   }
  }
  for(let i=0;i<n-1;i++)for(let k=0;k<across;k++){
   const a=i*(across+1)+k,b=a+1,c=a+across+1,d=c+1
   idx.push(a,c,b,b,c,d)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('aRight',new T.Float32BufferAttribute(right,2))
  g.setAttribute('aMix',new T.Float32BufferAttribute(mix,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(pos.length).map((_,q)=>q%3===1?1:0),3))
  g.setIndex(idx)
  g.computeBoundingSphere()
  const m=new T.Mesh(g,material)
  m.name='road-'+r.id;m.receiveShadow=true;m.renderOrder=1+ri/100
  scene.add(m);meshes.push(m)
 })
 return meshes
}

// Water: one flat plane per lake and a ribbon that steps down the river.
export function water(scene:T.Scene,time:{value:number}){
 const mat=new T.MeshStandardMaterial({color:0x35717a,roughness:.12,metalness:.05,transparent:true,opacity:.86})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uLakeTime=time
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 vLakeWorld;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvLakeWorld=(modelMatrix*vec4(transformed,1.0)).xyz;')
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nuniform float uLakeTime;\nvarying vec3 vLakeWorld;')
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
float w1=sin(vLakeWorld.x*1.7+uLakeTime*1.4)*cos(vLakeWorld.z*1.5-uLakeTime*1.1);
float w2=sin(vLakeWorld.x*3.3-uLakeTime*1.9+vLakeWorld.z*2.6);
normal=normalize(normal+(viewMatrix*vec4((w1+w2*.5)*.04,0.0,(w1-w2*.5)*.04,0.0)).xyz);`)
 }
 const out:T.Mesh[]=[]
 for(const l of lakes){
  const g=new T.CircleGeometry(1,96);g.rotateX(-Math.PI/2)
  const m=new T.Mesh(g,mat);m.scale.set(l.rx*1.06,1,l.rz*1.06);m.position.set(l.x,l.level,l.z)
  m.name='water';scene.add(m);out.push(m)
 }
 const pos:number[]=[],idx:number[]=[],half=RIVER.half+2.5
 let k=0
 for(let x=-SIZE/2;x<=SIZE/2;x+=4,k++){
  const z=riverZ(x),dz=(riverZ(x+.5)-riverZ(x-.5)),l=Math.hypot(1,dz),y=riverLevel(x)
  pos.push(x+dz/l*half,y,z-half/l,x-dz/l*half,y,z+half/l)
  if(k)idx.push(2*k-2,2*k-1,2*k,2*k-1,2*k+1,2*k)
 }
 const rg=new T.BufferGeometry()
 rg.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 rg.setIndex(idx);rg.computeVertexNormals()
 const river=new T.Mesh(rg,mat);river.name='water';scene.add(river);out.push(river)
 return out
}
