import * as T from 'three'
import {SIZE,GRID} from '../world.ts'
import {Ruts,RUT} from '../simulation/ruts.ts'
import {RUT_PX} from './terrainMaterial.ts'
import {roads,townAt,bridges,valleyHeight,forestAt,fbm,waterLevel,type Road} from '../valley.ts'

// Terrain for the 2 km valley: 32 x 32 quad chunks cut straight from the physics grid,
// each with four index buffers (every 1st, 2nd, 4th, 8th vertex) and skirts that hide
// the cracks between neighbours at different detail.
const CH=32,STEPS=[1,2,4,8,16],RANGES=[140,260,400,700],CULL_DIST=440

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
 const chunks:{mesh:T.Mesh,center:T.Vector3,lod:number}[]=[]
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
 // Every chunk has the same grid, so all of them share one index buffer per step on the graphics card.
 const lods=STEPS.map((_,k)=>new T.BufferAttribute(new Uint16Array(indexFor[k]),1))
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
  g.setIndex(lods[0])
  g.computeBoundingBox();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  // The ground has the costliest shader, so it draws after everything opaque that covers it.
  mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.name='terrain-chunk';mesh.renderOrder=901
  scene.add(mesh)
  chunks.push({mesh,center:g.boundingSphere!.center.clone(),lod:0})
 }
 const stats={chunks:chunks.length,triangles:0}
 // For the map: the land in 36 squares of one fineness (5 m), instead of 1,296 with a level each.
 const squares:T.Mesh[]=[]
 function squared(){
  const Q=6,S=GRID/Q/2,row=S+1,idx=new Uint16Array(S*S*6);let k=0
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const a=j*row+i;idx.set([a,a+row,a+1,a+1,a+row,a+row+1],k);k+=6}
  const index=new T.BufferAttribute(idx,1)
  for(let cz=0;cz<Q;cz++)for(let cx=0;cx<Q;cx++){
   const pos=new Float32Array(row*row*3),nor=new Float32Array(row*row*3),uv=new Float32Array(row*row*2)
   for(let j=0;j<row;j++)for(let i=0;i<row;i++){
    const src=3*((cz*S+j)*2*n+(cx*S+i)*2),dst=j*row+i
    pos.set(verts.subarray(src,src+3),dst*3);nor.set(normals.subarray(src,src+3),dst*3)
    uv[dst*2]=verts[src]/SIZE+.5;uv[dst*2+1]=verts[src+2]/SIZE+.5
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(index)
   const m=new T.Mesh(g,material);m.receiveShadow=true;m.matrixAutoUpdate=false;m.name='terrain-square';m.renderOrder=901
   scene.add(m);squares.push(m)
  }
 }
 return {
  stats,
  /** The whole valley for the map, close up in the game's own finest squares. */
  spread(close:boolean){
   if(!close&&!squares.length)squared()
   for(const m of squares)m.visible=!close
   for(const c of chunks){c.mesh.visible=close;if(close&&c.lod){c.lod=0;c.mesh.geometry.setIndex(lods[0])}}
  },
  fold(){for(const m of squares)m.visible=false},
  update(cam:T.Camera){
   let tris=0
   // Out to the far plane: beyond 700 m a chunk is 8 triangles plus its skirt.
   const cull=Math.max(CULL_DIST,(cam as T.PerspectiveCamera).far+60)
   for(const c of chunks){
    const d=Math.hypot(c.center.x-cam.position.x,c.center.z-cam.position.z)
    const vis=d<=cull
    c.mesh.visible=vis
    if(!vis)continue
    let lod=0
    while(lod<RANGES.length&&d>RANGES[lod])lod++
    if(lod!==c.lod){c.lod=lod;c.mesh.geometry.setIndex(lods[lod])}
    tris+=lods[lod].count/3
   }
   stats.triangles=tris
  },
  dispose(){for(const m of [...chunks.map(c=>c.mesh),...squares]){m.removeFromParent();m.geometry.dispose()}}
 }
}

// Atlas layers: 0 asphalt, 1 cobble, 2 gravel, 3 dirt, 4 forest trail, 5 autumn path,
// 6 mud track, 7 rock trail, 8 swamp trail.
function layersAt(r:Road,x:number,z:number):[number,number,number]{
 const f=forestAt(x,z),wet=waterLevel(x,z)>-1e8||Math.hypot((x+650)/300,(z+780)/210)<1
 const n=fbm(x/60,z/60,2)
 const k=(a:number)=>Math.min(1,Math.max(0,a))
 // Village streets are kept up: no weeds, no leaf drift.
 if(townAt(x,z)>.15&&r.kind!=='mud')return [{asphalt:0,cobble:1,gravel:2,dirt:3,rock:7}[r.kind],2,0]
 switch(r.kind){
  case 'asphalt':return [0,2,k((n-.62)*3)]
  case 'cobble':return [1,0,0]
  case 'gravel':return [2,3,k((n-.55)*2.5+f*.3)]
  case 'dirt':return [3,n>.5?4:5,k(f*1.3-.15)]
  case 'mud':return [6,8,wet?1:k((n-.5)*2)]
  case 'rock':return [7,3,k((.45-n)*2)]
 }
}
// Road ribbons are cut into ~64 m segments, each with three detail levels, so only the
// stretch around the camera carries the dense rut-ready strip; the rest of the 11 km
// network costs a few triangles per metre and segments past the far plane are skipped.
// Height of the terrain mesh itself: between its 2.5 m corners it can stand above the true profile.
const corner=new Map<number,number>()
function gridHeight(x:number,z:number){
 const c=SIZE/GRID,fx=(x+SIZE/2)/c,fz=(z+SIZE/2)/c,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j
 const H=(a:number,b:number)=>{const k=b*(GRID+1)+a;let h=corner.get(k);if(h===undefined)corner.set(k,h=valleyHeight(a*c-SIZE/2,b*c-SIZE/2));return h}
 return u+v<=1?H(i,j)+(H(i+1,j)-H(i,j))*u+(H(i,j+1)-H(i,j))*v:H(i+1,j+1)+(H(i,j+1)-H(i+1,j+1))*(1-u)+(H(i+1,j)-H(i+1,j+1))*(1-v)
}
const SEG=32,ROAD_LODS=[70,220]
export function roadRibbons(scene:T.Scene,material:T.Material,canvas?:HTMLCanvasElement){
 const order={dirt:0,mud:1,rock:2,gravel:3,cobble:4,asphalt:5}
 const segments:{mesh:T.Mesh,lods:T.BufferGeometry[],center:T.Vector3,radius:number,lod:number}[]=[]
 let tris=0
 const sorted=[...roads].reverse().sort((a,b)=>order[a.kind]-order[b.kind])
 const strip=(r:Road,from:number,to:number,across:number,sub:number,stride:number)=>{
  const spans=bridges.filter(b=>b.road===r.id)
  // One tile repeat every ~7.6 m keeps the baked ruts at their modelled scale.
  const period=r.kind==='asphalt'?7.8:7.4
  const pos:number[]=[],uv:number[]=[],right:number[]=[],mix:number[]=[],idx:number[]=[]
  const last=r.x.length-1
  let n=0
  const samples:number[]=[]
  for(let i=from;i<to;i+=stride)samples.push(i)
  samples.push(to)
  for(const [si,i] of samples.entries())for(let q=0;q<(si<samples.length-1?sub:1);q++){
   const f=q/sub,j=Math.min(last,samples[si+1]??i)
   const cx=r.x[i]+(r.x[j]-r.x[i])*f,cz=r.z[i]+(r.z[j]-r.z[i])*f,cs=r.s[i]+(r.s[j]-r.s[i])*f
   const a=Math.max(0,i-1),b=Math.min(last,i+1)
   let tx=r.x[b]-r.x[a],tz=r.z[b]-r.z[a];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l
   const rx=tz,rz=-tx,deck=spans.find(b=>cs>b.s0-.3&&cs<b.s1+.3),width=deck?deck.w-1.1:r.width*1.42
   const L=layersAt(r,cx,cz)
   for(let k=0;k<=across;k++){
    const t=k/across,o=(t-.5)*width,x=cx+rx*o,z=cz+rz*o
    // Over a bridge the ribbon lies on the stone deck; plank decks carry none.
    pos.push(x,deck?deck.style==='stone'?deck.y+.07:deck.bed-1:Math.max(valleyHeight(x,z),gridHeight(x,z))+.05,z)
    uv.push(t,cs/period)
    right.push(rx,rz)
    mix.push(...L)
   }
   n++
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
  return g
 }
 sorted.forEach((r,ri)=>{
  // Soft tracks get a dense strip (50 cm x 16 across) near the camera so tyre ruts can bend it.
  const soft=r.kind!=='asphalt'&&r.kind!=='cobble'
  const last=r.x.length-1
  for(let from=0;from<last;from+=SEG){
   const to=Math.min(last,from+SEG)
   const lods=[strip(r,from,to,soft?24:6,soft?4:1,1),strip(r,from,to,soft?8:4,1,1),strip(r,from,to,2,1,2)]
   tris+=lods[0].index!.count/3
   const m=new T.Mesh(lods[1],material)
   m.name='road-'+r.id;m.receiveShadow=true;m.renderOrder=1+ri/100;m.matrixAutoUpdate=false
   const sphere=lods[0].boundingSphere!
   scene.add(m);segments.push({mesh:m,lods,center:sphere.center.clone(),radius:sphere.radius,lod:1})
  }
 })
 corner.clear()
 if(canvas)canvas.dataset.roads=String(tris)
 const stats={segments:segments.length,triangles:0}
 return {
  stats,
  update(cam:T.PerspectiveCamera,away?:number){
   let shown=0
   for(const s of segments){
    const d=away??Math.max(0,s.center.distanceTo(cam.position)-s.radius)
    s.mesh.visible=d<cam.far
    if(!s.mesh.visible)continue
    const lod=d<ROAD_LODS[0]?0:d<ROAD_LODS[1]?1:2
    if(lod!==s.lod){s.lod=lod;s.mesh.geometry=s.lods[lod]}
    shown+=s.lods[lod].index!.count/3
   }
   stats.triangles=shown
  },
  dispose(){for(const s of segments){s.mesh.removeFromParent();for(const g of s.lods)g.dispose()}}
 }
}

// Concentric resolution bands share one grid so neighbouring LODs have no cracks.
export function groundPatch(scene:T.Scene,verts:Float32Array,material:T.Material,
 uniforms:{uRut:{value:T.DataTexture},uRutWin:{value:T.Vector4},uPatch:{value:T.Vector4}},ruts:Ruts){
 const span=RUT.tile*3
 const axis:number[]=[]
 for(let u=-48;u<48;){
  axis.push(u)
  const r=Math.abs(u+.125)
  u+=r<14?.25:r<30?.5:1
 }
 const seg=axis.length,side=seg+1
 axis.push(48)
 const n=GRID+1,cell=SIZE/GRID
 const H=(i:number,j:number)=>verts[3*(Math.min(n-1,Math.max(0,j))*n+Math.min(n-1,Math.max(0,i)))+1]
 // Same split as the physics grid: (i,j),(i,j+1),(i+1,j) and (i+1,j),(i,j+1),(i+1,j+1).
 function base(x:number,z:number){
  const fx=(x+SIZE/2)/cell,fz=(z+SIZE/2)/cell,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j
  if(u+v<=1)return H(i,j)+(H(i+1,j)-H(i,j))*u+(H(i,j+1)-H(i,j))*v
  return H(i+1,j+1)+(H(i,j+1)-H(i+1,j+1))*(1-u)+(H(i+1,j)-H(i+1,j+1))*(1-v)
 }
 const pos=new Float32Array(side*side*3),idx=new Uint32Array(seg*seg*6)
 let q=0
 for(let j=0;j<seg;j++)for(let i=0;i<seg;i++){
  const a=j*side+i,b=a+1,c=a+side,d=c+1
  idx.set([a,c,b,b,c,d],q);q+=6
 }
 const g=new T.BufferGeometry()
 const attr=new T.BufferAttribute(pos,3)
 g.setAttribute('position',attr)
 g.setAttribute('normal',new T.BufferAttribute(new Float32Array(side*side*3).map((_,k)=>k%3===1?1:0),3))
 g.setIndex(new T.BufferAttribute(idx,1))
 const mesh=new T.Mesh(g,material)
 mesh.name='ground-patch';mesh.renderOrder=900;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.visible=false
 scene.add(mesh)
 const px=RUT_PX,tile=RUT.tile/RUT.res,data=uniforms.uRut.value.image.data as Uint8Array
 // The 192 m texture continues beyond the displaced patch for normal-only marks.
 const margin=(px*RUT.res-span)/2
 const sheet=new Uint8Array(tile*tile)
 let ox=1e9,oz=1e9,seen=-1,lastUpload=-Infinity
 function fill(ti:number,tj:number){
  const bx=(ti*RUT.tile-ox+margin)/RUT.res,bz=(tj*RUT.tile-oz+margin)/RUT.res
  if(bx>=px||bz>=px||bx+tile<=0||bz+tile<=0)return false
  // A press of less than two millimetres is the same grey: only a tile whose picture changed is sent.
  let changed=false
  sheet.fill(82);ruts.tile(ti,tj,false)?.forEach((mm,o)=>{sheet[o]=Math.round((mm+160)*.51)})
  for(let z=Math.max(0,bz);z<Math.min(px,bz+tile);z++)for(let x=Math.max(0,bx);x<Math.min(px,bx+tile);x++){
   const grey=sheet[(z-bz)*tile+x-bx],k=z*px+x
   if(data[k]!==grey){data[k]=grey;changed=true}
  }
  return changed
 }
 const stats={moves:0,uploads:0}
 return {
  stats,
  update(focus:T.Vector3){
   const nx=Math.round(focus.x/8)*8-48,nz=Math.round(focus.z/8)*8-48
   let upload=false
   if(nx!==ox||nz!==oz){
    ox=nx;oz=nz;stats.moves++
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
     const x=ox+48+axis[i],z=oz+48+axis[j],k=3*(j*side+i)
     pos[k]=x;pos[k+1]=base(x,z);pos[k+2]=z
    }
    attr.needsUpdate=true
    g.boundingSphere=new T.Sphere(new T.Vector3(ox+span/2,focus.y,oz+span/2),span)
    for(let a=Math.floor((ox-margin)/RUT.tile);a*RUT.tile<ox+span+margin;a++)
     for(let b=Math.floor((oz-margin)/RUT.tile);b*RUT.tile<oz+span+margin;b++)fill(a,b)
    uniforms.uPatch.value.set(ox,oz,ox+span,oz+span)
    // Texel centres sit on the 25 cm rut grid.
    uniforms.uRutWin.value.set(ox-margin-RUT.res/2,oz-margin-RUT.res/2,px*RUT.res,0)
    mesh.visible=true;upload=true
   }
   const now=performance.now()
   if(ruts.version!==seen&&(upload||now-lastUpload>=1000/15)){
    lastUpload=now
    seen=ruts.version
    for(const key of ruts.dirty){
     const [a,b]=key.split(',').map(Number)
     upload=fill(a,b)||upload
    }
    ruts.dirty.clear()
   }
   if(upload){uniforms.uRut.value.needsUpdate=true;stats.uploads++}
  },
  dispose(){mesh.removeFromParent();g.dispose()}
 }
}
