import * as T from 'three'
import {SIZE} from '../world.ts'
import {TILE} from './terrainMaterial.ts'

// Sculpted road surface. The terrain shader paints the Meshy road tiles flat onto the ground;
// this mesh lifts the same tiles into real relief (stones, ruts, curbs) along every road.
// It uses the terrain material itself, so where the relief fades out at the shoulders the
// surface meets the ground with the same colour at the same height: no visible seam.
// Purely visual: physics keeps driving on the source terrain grid.

export const roadMesh={chunk:16,step:.3,lift:.022,reach:6.4,budget:1e9}
// Relief amplitude in metres per tile layer (0 asphalt … 8 swamp), applied around the layer mean.
const relief=[.016,.07,.05,.075,.075,.055,.1,.13,.08]

const clamp=(v:number,a=0,b=1)=>v<a?a:v>b?b:v
const ss=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

type Pick={layer:number,u:number,s:number,w:number}
// CPU twin of evaluateWildterTerrain's road frames (without the screen-space noise).
// Returns the road samples in shader blend order: farm, shore, spine, ring.
export function roadSamples(x:number,z:number,out:Pick[][]){
 out.length=0
 const vx=z<0?0:7*Math.sin(z/23)**2,dvx=z<0?0:(7/23)*Math.sin(2*z/23)
 const invSp=1/Math.sqrt(1+dvx*dvx),uSp=(x-vx)*invSp,dSp=Math.hypot(uSp,Math.max(0,Math.abs(z)-108))
 const zs=-3-5*Math.sin(x/21),dzs=-(5/21)*Math.cos(x/21),uSh=(z-zs)/Math.sqrt(1+dzs*dzs)
 const dSh=Math.hypot(uSh,Math.max(0,-x,x-106))
 const zf=-44-3*Math.sin(x/16),dzf=-(3/16)*Math.cos(x/16),uFa=(z-zf)/Math.sqrt(1+dzf*dzf)
 const dFa=Math.hypot(uFa,Math.max(0,-106-x,x))
 const qx=clamp(x,-76,76),qz=clamp(z,-78,78),outLen=Math.hypot(x-qx,z-qz)
 const uRg=outLen+Math.min(0,Math.max(Math.abs(x)-76,Math.abs(z)-78))-30,dRg=Math.abs(uRg)
 if(Math.min(dSp,dSh,dFa,dRg)>roadMesh.reach)return 0
 let sRgM:number
 if(x<=-76&&Math.abs(z)<=78)sRgM=47.12389+(z+78)
 else if(x<-76&&z>78)sRgM=203.12389+30*Math.atan2(z-78,-76-x)
 else if(Math.abs(x)<=76&&z>=78)sRgM=250.24778+(x+76)
 else if(x>76&&z>78)sRgM=402.24778+30*Math.atan2(x-76,z-78)
 else if(x>=76&&Math.abs(z)<=78)sRgM=449.37167+(78-z)
 else if(x>76&&z< -78)sRgM=605.37167+30*Math.atan2(-78-z,x-76)
 else if(Math.abs(x)<=76&&z<= -78)sRgM=652.49556+(76-x)
 else sRgM=30*Math.atan2(-76-x,-78-z)
 const sRg=sRgM*(101/804.49556)
 const yieldSp=1-ss(3.1,4,7-dSp),yieldRg=1-ss(2.9,3.8,6.4-dRg)
 let top=0
 const wFa=(1-ss(2.5,4.5,dFa))*yieldSp*yieldRg
 if(wFa>.005){out.push([{layer:2,u:clamp(.5+uFa/8.6,.03,.97),s:x/7.4,w:wFa}]);top=Math.max(top,wFa)}
 const wSh=(1-ss(2.7,4.8,dSh))*yieldSp*yieldRg
 if(wSh>.005){
  const u=clamp(.5+uSh/9,.03,.97),s=x/7.4,aut=ss(68,96,x)*.55
  out.push([{layer:2,u,s,w:wSh*(1-aut)},{layer:5,u,s,w:wSh*aut}]);top=Math.max(top,wSh)
 }
 const wSp=(1-ss(3.6,5.7,dSp))*(1-ss(2.6,3.8,6.4-dRg))
 if(wSp>.005){
  let u=clamp(.5+uSp/11.2,.03,.97)
  const side=Math.max(uSp<0?1-ss(2.8,5.2,dFa):0,uSp>0?1-ss(3,5.4,dSh):0)
  u=mix(u,clamp(u,.24,.76),side)
  u=mix(u,.3,(1-ss(3,6.5,dRg))*.85)
  const s=z/7.8
  const pair=(a:number,b:number,t:number)=>[{layer:a,u,s,w:wSp*(1-clamp(t))},{layer:b,u,s,w:wSp*clamp(t)}]
  out.push(z< -70?pair(0,0,0):z< -56?pair(0,1,(z+70)/14):z< -4?pair(1,1,0):z<10?pair(1,2,(z+4)/14):
   z<56?pair(2,2,0):z<70?pair(2,3,(z-56)/14):z<84?pair(3,3,0):pair(3,4,(z-84)/16))
  top=Math.max(top,wSp)
 }
 const wRg=1-ss(3.1,5.2,dRg)
 if(wRg>.005){
  let u=clamp(.5+uRg/9.6,.03,.97)
  const inner=uRg<.3?Math.max(1-ss(3.2,5.8,dSp),1-ss(2.8,5,dFa),1-ss(2.8,5,dSh)):0
  u=mix(u,z< -85?.3:clamp(u,.28,.72),inner)
  // Sequential masks as in the shader: each later layer covers the earlier ones.
  const masks:[number,number][]=[
   [4,ss(40,52,z)*(1-ss(74,86,z))*(1-ss(-35,-15,x))],
   [5,ss(-16,-2,z)*(1-ss(54,68,z))*ss(64,82,x)],
   [6,ss(-9,3,z)*(1-ss(34,46,z))*(1-ss(-78,-64,x))],
   [7,ss(74,86,z)],
   [0,1-ss(-92,-78,z)]]
  const set:Pick[]=[{layer:3,u,s:sRg,w:1}]
  for(const [layer,m] of masks){
   if(m<=.01)continue
   for(const p of set)p.w*=1-m
   set.push({layer,u,s:sRg,w:m})
  }
  for(const p of set)p.w*=wRg
  out.push(set);top=Math.max(top,wRg)
 }
 return top
}

// Height in [0,1] from the B channel of a decoded PBR layer, bilinear, wrapped along s.
function sampler(pbr:Uint8Array){
 const mean=relief.map((_,l)=>{let t=0;for(let i=l*TILE*TILE*4+2,e=(l+1)*TILE*TILE*4;i<e;i+=4*7)t+=pbr[i];return t/(TILE*TILE/7)/255})
 return (layer:number,u:number,s:number)=>{
  const fx=clamp(u)*(TILE-1),fy=(s-Math.floor(s))*TILE
  const x0=Math.floor(fx),y0=Math.floor(fy)%TILE,x1=Math.min(TILE-1,x0+1),y1=(y0+1)%TILE,tx=fx-x0,ty=fy-Math.floor(fy)
  const b=layer*TILE*TILE*4+2,at=(x:number,y:number)=>pbr[b+(y*TILE+x)*4]
  const h=((at(x0,y0)*(1-tx)+at(x1,y0)*tx)*(1-ty)+(at(x0,y1)*(1-tx)+at(x1,y1)*tx)*ty)/255
  return (h-mean[layer])*relief[layer]
 }
}

// Height of the source terrain grid (same triangles as the physics heightfield and ground mesh).
export function gridHeight(verts:Float32Array){
 const n=Math.round(Math.sqrt(verts.length/3))-1
 return (x:number,z:number)=>{
  const fx=clamp((x/SIZE+.5)*n,0,n-1e-6),fz=clamp((z/SIZE+.5)*n,0,n-1e-6)
  const ix=Math.floor(fx),iz=Math.floor(fz),tx=fx-ix,tz=fz-iz
  const h=(i:number,j:number)=>verts[3*(j*(n+1)+i)+1]
  const a=h(ix,iz),b=h(ix+1,iz),c=h(ix,iz+1),d=h(ix+1,iz+1)
  // Quads split along b–c, matching the index order (a,c,b)(b,c,d).
  return tx+tz<=1?a+(b-a)*tx+(c-a)*tz:d+(c-d)*(1-tx)+(b-d)*(1-tz)
 }
}

export function chunkGeometry(cx:number,cz:number,ground:(x:number,z:number)=>number,height:(l:number,u:number,s:number)=>number){
 const {chunk,step,lift}=roadMesh,n=Math.round(chunk/step),pos=new Float32Array((n+1)*(n+1)*3),weight=new Float32Array((n+1)*(n+1))
 const picks:Pick[][]=[]
 let any=false
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=cx*chunk+i*step,z=cz*chunk+j*step,k=j*(n+1)+i
  const w=roadSamples(x,z,picks)
  // Blend like the shader: each road mixes over what lies beneath it.
  let r=0
  for(const set of picks){
   let total=0,h=0
   for(const p of set){total+=p.w;if(p.w>0)h+=p.w*height(p.layer,p.u,p.s)}
   if(total>0)r=r*(1-total)+h
  }
  weight[k]=w;if(w>.01)any=true
  pos[3*k]=x;pos[3*k+1]=ground(x,z)+lift*ss(0,.35,w)+r;pos[3*k+2]=z
 }
 if(!any)return null
 const idx:number[]=[]
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1
  if(Math.max(weight[a],weight[b],weight[c],weight[d])>.005)idx.push(a,c,b,b,c,d)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('roadWeight',new T.BufferAttribute(Float32Array.from(weight,w=>ss(.05,.6,w)),1))
 g.setIndex(idx)
 g.computeVertexNormals()
 g.computeBoundingSphere();g.computeBoundingBox()
 return g
}

export function roads(scene:T.Scene,material:T.Material,verts:Float32Array,heights:Promise<Uint8Array|undefined>,canvas?:HTMLCanvasElement){
 const ground=gridHeight(verts),meshes:T.Mesh[]=[]
 let pending:[number,number][]=[],height:((l:number,u:number,s:number)=>number)|null=null,closed=false,triangles=0
 const half=Math.ceil(SIZE/2/roadMesh.chunk)
 const at=new T.Vector3()
 // Built in one pass while the terrain tiles finish loading (well under a second on desktop).
 function pump(){
  if(closed||!height||!pending.length)return
  const c=roadMesh.chunk
  pending.sort((a,b)=>Math.hypot((b[0]+.5)*c-at.x,(b[1]+.5)*c-at.z)-Math.hypot((a[0]+.5)*c-at.x,(a[1]+.5)*c-at.z))
  const start=performance.now()
  while(pending.length&&performance.now()-start<roadMesh.budget){
   const [i,j]=pending.pop()!,g=chunkGeometry(i,j,ground,height)
   if(!g)continue
   const m=new T.Mesh(g,material)
   m.name='road';m.receiveShadow=false;m.matrixAutoUpdate=false
   scene.add(m);meshes.push(m);triangles+=g.index!.count/3
  }
  if(canvas)canvas.dataset.roads=pending.length?'building '+pending.length:String(triangles)
  if(pending.length)setTimeout(pump,0)
 }
 heights.then(pbr=>{
  if(closed||!pbr)return
  height=sampler(pbr)
  // Only chunks a road passes through (centre within half a diagonal plus the shoulder).
  const c=roadMesh.chunk,probe:Pick[][]=[]
  for(let j=-half;j<half;j++)for(let i=-half;i<half;i++){
   let hit=false
   for(let a=0;a<=4&&!hit;a++)for(let b=0;b<=4&&!hit;b++)hit=roadSamples((i+a/4)*c,(j+b/4)*c,probe)>0
   if(hit)pending.push([i,j])
  }
  pump()
 })
 return {
  // Build a few chunks per frame, nearest to the camera first.
  // Keeps the build order centred on the camera.
  update(cam:T.Camera){at.copy(cam.position)},
  dispose(){
   closed=true;pending=[]
   for(const m of meshes){m.removeFromParent();m.geometry.dispose()}
   meshes.length=0
  }
 }
}
