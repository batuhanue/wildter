import * as T from 'three'
import {SIZE,GRID} from '../world.ts'
import {Ruts,RUT} from '../simulation/ruts.ts'
import {RUT_PX} from './terrainMaterial.ts'
import {noiseTexture} from './noiseTexture.ts'
import {roads,lakes,riverZ,riverLevel,RIVER,townAt,bridges,streams,valleyHeight,forestAt,fbm,waterLevel,type Road} from '../valley.ts'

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
  // The ground has the costliest shader, so it draws after everything opaque that covers it.
  mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.name='terrain-chunk';mesh.renderOrder=901
  scene.add(mesh)
  chunks.push({mesh,lods,center:g.boundingSphere!.center.clone(),lod:0})
 }
 const stats={chunks:chunks.length,triangles:0}
 return {
  stats,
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
  update(cam:T.PerspectiveCamera){
   let shown=0
   for(const s of segments){
    const d=Math.max(0,s.center.distanceTo(cam.position)-s.radius)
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

// Water: one flat disc per lake and a ribbon that steps down the river. aShore runs from 0 in
// the middle to 1 at the bank, which gives the depth tint, the soft shoreline and the foam.
// Ripples come from two scrolling reads of the shared noise; the sky is mixed in by Fresnel.
export function water(scene:T.Scene,time:{value:number}){
 const sky={value:new T.Color(0x78b1db)},horizon={value:new T.Color(0xc9d8d6)},sun={value:new T.Vector3(0,1,0)},glint={value:new T.Color(1,1,1)}
 const mat=new T.MeshLambertMaterial({color:0x2f4c5c,transparent:true,depthWrite:false})
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{uLakeTime:time,uNoise:{value:noiseTexture()},uSky:sky,uHorizon:horizon,uSunDir:sun,uGlint:glint})
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nattribute float aShore;varying float vShore;varying vec3 vLakeWorld;')
   .replace('#include <project_vertex>','#include <project_vertex>\nvLakeWorld=(modelMatrix*vec4(transformed,1.0)).xyz;vShore=aShore;')
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
uniform float uLakeTime;uniform sampler2D uNoise;uniform vec3 uSky,uHorizon,uSunDir,uGlint;
varying float vShore;varying vec3 vLakeWorld;
float wShore,wRun;
float ripple(vec2 p){return texture2D(uNoise,p*.021+uLakeTime*vec2(.0031,.0017)).r+.6*texture2D(uNoise,p.yx*.047-uLakeTime*vec2(.0042,.0026)).r;}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
vec3 toEye=cameraPosition-vLakeWorld;float eyeDist=length(toEye);toEye/=eyeDist;
vec2 wp=vLakeWorld.xz;const float e=.35;
float r0=ripple(wp);
vec2 grad=vec2(ripple(wp+vec2(e,0.))-r0,ripple(wp+vec2(0.,e))-r0)/e;
vec3 wN=normalize(vec3(-grad.x*mix(.045,.016,smoothstep(8.,140.,eyeDist)),1.,-grad.y*mix(.045,.016,smoothstep(8.,140.,eyeDist))));
// Streams carry two on top of their shore value: shallow water breaking white over stones.
float wRun=step(1.5,vShore),wShore=vShore-2.*wRun;
float depth=clamp(1.-wShore*wShore,0.,1.);
diffuseColor.rgb=mix(vec3(.15,.17,.10),diffuseColor.rgb*.8,smoothstep(.05,.6,depth));
float foam=smoothstep(.92,.98,wShore+(r0-.8)*.12)*(1.-smoothstep(.97,1.,wShore));
float broken=ripple(wp*7.+uLakeTime*vec2(.9,.6));
foam=max(foam,wRun*smoothstep(.88,1.02,broken)*(.6+.4*wShore)*2.2);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.66,.6),foam*.35);`)
   .replace('#include <opaque_fragment>',`float fres=.03+.97*pow(1.-max(dot(wN,toEye),0.),5.);
vec3 refl=reflect(-toEye,wN);
outgoingLight=mix(outgoingLight,mix(uHorizon*vec3(.44,.56,.62),uSky*.62,smoothstep(0.,.3,refl.y)),clamp(fres,0.,.72));
outgoingLight+=uGlint*pow(max(dot(refl,uSunDir),0.),220.)*2.;
diffuseColor.a=smoothstep(1.,.93,wShore)*clamp(.55+depth*.9+fres,0.,.97);
#include <opaque_fragment>`)
 }
 for(const l of lakes){
  const g=new T.CircleGeometry(1,96);g.rotateX(-Math.PI/2)
  g.setAttribute('aShore',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1).map((_,i)=>i?1:0),1))
  const m=new T.Mesh(g,mat);m.scale.set(l.rx*1.06,1,l.rz*1.06);m.position.set(l.x,l.level,l.z)
  m.name='water';m.renderOrder=3;scene.add(m)
 }
 const pos:number[]=[],idx:number[]=[],shore:number[]=[],half=RIVER.half+2.5
 let k=0
 for(let x=-SIZE/2;x<=SIZE/2;x+=4,k++){
  const z=riverZ(x),dz=(riverZ(x+.5)-riverZ(x-.5)),l=Math.hypot(1,dz),y=riverLevel(x)
  pos.push(x+dz/l*half,y,z-half/l,x,y,z,x-dz/l*half,y,z+half/l);shore.push(1,0,1)
  if(k)for(const s of [0,1])idx.push(3*k-3+s,3*k-2+s,3*k+s,3*k-2+s,3*k+1+s,3*k+s)
 }
 const rg=new T.BufferGeometry()
 rg.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 rg.setAttribute('aShore',new T.Float32BufferAttribute(shore,1))
 rg.setIndex(idx);rg.computeVertexNormals()
 const river=new T.Mesh(rg,mat);river.name='water';river.renderOrder=3;scene.add(river)
 for(const st of streams){
  const pos:number[]=[],shore:number[]=[],idx:number[]=[],n=st.x.length,w=st.half+.7
  for(let i=0;i<n;i++){
   const a=Math.max(0,i-1),b=Math.min(n-1,i+1),dx=st.x[b]-st.x[a],dz=st.z[b]-st.z[a],l=Math.hypot(dx,dz)||1
   for(const s of [-1,0,1]){pos.push(st.x[i]-s*dz/l*w,st.level[i],st.z[i]+s*dx/l*w);shore.push(2+Math.abs(s))}
   if(i)for(const s of [0,1])idx.push(3*i-3+s,3*i-2+s,3*i+s,3*i-2+s,3*i+1+s,3*i+s)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aShore',new T.Float32BufferAttribute(shore,1))
  g.setIndex(idx);g.computeVertexNormals()
  // Winding depends on the way the stream runs; the surface always faces up.
  if(g.attributes.normal.getY(0)<0){for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];g.setIndex(idx);g.computeVertexNormals()}
  const m=new T.Mesh(g,mat);m.name='water';m.renderOrder=3;scene.add(m)
 }
 return {sky,horizon,sun,glint}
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
 let ox=1e9,oz=1e9,seen=-1,lastUpload=-Infinity
 function fill(ti:number,tj:number){
  const bx=(ti*RUT.tile-ox+margin)/RUT.res,bz=(tj*RUT.tile-oz+margin)/RUT.res
  if(bx>=px||bz>=px||bx+tile<=0||bz+tile<=0)return false
  for(let z=Math.max(0,bz);z<Math.min(px,bz+tile);z++)
   data.fill(82,z*px+Math.max(0,bx),z*px+Math.min(px,bx+tile))
  ruts.tile(ti,tj,false)?.forEach((mm,o)=>{
   const x=bx+o%tile,z=bz+Math.floor(o/tile)
   if(x>=0&&z>=0&&x<px&&z<px)data[z*px+x]=Math.round((mm+160)*.51)
  })
  return true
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
