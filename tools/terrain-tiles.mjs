import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'

// Offline Meshy 3D Ground Tile -> Seamless PBR Array Atlas Baker.
// Reads the 10 raw Meshy GLB diorama tiles, orthographically rasterizes their
// top 3D sculpted surface (combining 3D geometry normals + 2K tangent normal maps,
// 3D sculpted relief height, 2K baseColor, and 2K roughness), and synthesizes:
//   Layers 0..8 : 9 V-seamless directional road/trail ribbons
//   Layers 9..14: 6 UV-toroidal (2D-seamless) isotropic biome/courtyard surfaces
// Packed into two 5x3 (2560x1536) sheets: public/terrain/albedo.webp & pbr.webp.

const SRC=process.argv[2]||'.cache/terrain_source'
const OUT='public/terrain'
const TILE=512,COLS=5,ROWS=3

const clamp=(v,lo=0,hi=1)=>v<lo?lo:v>hi?hi:v
const srgbToLin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4}
const linToSrgb=c=>{c=clamp(c);return Math.round(255*(c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055))}

async function decodeTex(tex){
 if(!tex)return null
 const {data,info}=await sharp(Buffer.from(tex.getImage())).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 return {data,w:info.width,h:info.height}
}

function sampleBilinear(img,u,v,out){
 u=u-Math.floor(u);v=v-Math.floor(v)
 const x=u*(img.w-1),y=v*(img.h-1)
 const x0=x|0,y0=y|0,x1=Math.min(img.w-1,x0+1),y1=Math.min(img.h-1,y0+1)
 const fx=x-x0,fy=y-y0
 const i00=(y0*img.w+x0)*4,i10=(y0*img.w+x1)*4,i01=(y1*img.w+x0)*4,i11=(y1*img.w+x1)*4
 const w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy
 const d=img.data
 for(let c=0;c<4;c++)out[c]=d[i00+c]*w00+d[i10+c]*w10+d[i01+c]*w01+d[i11+c]*w11
}

// Rasterize top surface of a GLB over u in [u0,u1], v in [v0,v1] to a W x H float buffer.
// Each pixel stores 7 floats: [r_lin, g_lin, b_lin, nx, nz, height_raw, roughness].
async function rasterizeTop(file,{rotate90=false,u0=-.445,u1=.445,v0=-.445,v1=.445,w=512,h=640}={}){
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
 const rawBytes=fs.readFileSync(file)
 const sha256=createHash('sha256').update(rawBytes).digest('hex')
 const doc=await io.readBinary(new Uint8Array(rawBytes))
 const root=doc.getRoot(),mat=root.listMaterials()[0],prim=root.listMeshes()[0].listPrimitives()[0]
 const [baseImg,normImg,mrImg]=await Promise.all([
  decodeTex(mat.getBaseColorTexture()),
  decodeTex(mat.getNormalTexture()),
  decodeTex(mat.getMetallicRoughnessTexture())
 ])
 const roughFactor=mat.getRoughnessFactor()??1
 const posAcc=prim.getAttribute('POSITION'),norAcc=prim.getAttribute('NORMAL'),uvAcc=prim.getAttribute('TEXCOORD_0'),idxAcc=prim.getIndices()
 const vCount=posAcc.getCount()
 const P=new Float32Array(vCount*3),N=new Float32Array(vCount*3),UV=new Float32Array(vCount*2)
 const tmp=[0,0,0]
 for(let i=0;i<vCount;i++){
  posAcc.getElement(i,tmp)
  // Rotate +90 deg around +Y when trail runs along X instead of Z: (x,y,z) -> (z,y,-x)
  P[i*3]=rotate90?tmp[2]:tmp[0]
  P[i*3+1]=tmp[1]
  P[i*3+2]=rotate90?-tmp[0]:tmp[2]
  if(norAcc){
   norAcc.getElement(i,tmp)
   N[i*3]=rotate90?tmp[2]:tmp[0]
   N[i*3+1]=tmp[1]
   N[i*3+2]=rotate90?-tmp[0]:tmp[2]
  }else{N[i*3+1]=1}
  uvAcc.getElement(i,tmp)
  UV[i*2]=tmp[0];UV[i*2+1]=tmp[1]
 }

 const buf=new Float32Array(w*h*7)
 const zbuf=new Float32Array(w*h).fill(-1e9)
 const hit=new Uint8Array(w*h)
 const rgba=[0,0,0,0],nrm=[128,128,255,255],mr=[0,200,0,255]
 const triCount=idxAcc.getCount()/3

 for(let t=0;t<triCount;t++){
  const i0=idxAcc.getScalar(t*3),i1=idxAcc.getScalar(t*3+1),i2=idxAcc.getScalar(t*3+2)
  const x0=P[i0*3],y0=P[i0*3+1],z0=P[i0*3+2]
  const x1=P[i1*3],y1=P[i1*3+1],z1=P[i1*3+2]
  const x2=P[i2*3],y2=P[i2*3+1],z2=P[i2*3+2]
  const e1x=x1-x0,e1y=y1-y0,e1z=z1-z0
  const e2x=x2-x0,e2y=y2-y0,e2z=z2-z0
  // Upward face normal check: (e1 x e2).y = e1z*e2x - e1x*e2z
  const fny=e1z*e2x-e1x*e2z
  if(fny<=1e-7)continue
  const fnx=e1y*e2z-e1z*e2y,fnz=e1x*e2y-e1y*e2x
  const flen=Math.hypot(fnx,fny,fnz)
  if(fny/flen<.18)continue

  // Triangle UV tangent basis for normal map transformation into world space
  const u0t=UV[i0*2],v0t=UV[i0*2+1],u1t=UV[i1*2],v1t=UV[i1*2+1],u2t=UV[i2*2],v2t=UV[i2*2+1]
  const du1=u1t-u0t,dv1=v1t-v0t,du2=u2t-u0t,dv2=v2t-v0t
  const uvDet=du1*dv2-du2*dv1
  let tx=1,ty=0,tz=0,bx=0,by=0,bz=1
  if(Math.abs(uvDet)>1e-9){
   const inv=1/uvDet
   tx=(e1x*dv2-e2x*dv1)*inv;ty=(e1y*dv2-e2y*dv1)*inv;tz=(e1z*dv2-e2z*dv1)*inv
   bx=(e2x*du1-e1x*du2)*inv;by=(e2y*du1-e1y*du2)*inv;bz=(e2z*du1-e1z*du2)*inv
   const tl=Math.hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl
   const bl=Math.hypot(bx,by,bz)||1;bx/=bl;by/=bl;bz/=bl
  }

  const px0=(Math.min(x0,x1,x2)-u0)/(u1-u0)*w-.5,px1=(Math.max(x0,x1,x2)-u0)/(u1-u0)*w+.5
  const pz0=(Math.min(z0,z1,z2)-v0)/(v1-v0)*h-.5,pz1=(Math.max(z0,z1,z2)-v0)/(v1-v0)*h+.5
  const ix0=Math.max(0,Math.floor(px0)),ix1=Math.min(w-1,Math.ceil(px1))
  const iz0=Math.max(0,Math.floor(pz0)),iz1=Math.min(h-1,Math.ceil(pz1))
  const det=(z1-z2)*(x0-x2)+(x2-x1)*(z0-z2)
  if(Math.abs(det)<1e-10)continue
  const invDet=1/det

  for(let iz=iz0;iz<=iz1;iz++){
   const wz=v0+(iz+.5)/h*(v1-v0)
   for(let ix=ix0;ix<=ix1;ix++){
    const wx=u0+(ix+.5)/w*(u1-u0)
    const l0=((z1-z2)*(wx-x2)+(x2-x1)*(wz-z2))*invDet
    const l1=((z2-z0)*(wx-x2)+(x0-x2)*(wz-z2))*invDet
    const l2=1-l0-l1
    if(l0<-1e-4||l1<-1e-4||l2<-1e-4)continue
    const wy=l0*y0+l1*y1+l2*y2
    const idx=iz*w+ix
    if(wy<=zbuf[idx])continue
    zbuf[idx]=wy;hit[idx]=1

    const tu=l0*u0t+l1*u1t+l2*u2t,tv=l0*v0t+l1*v1t+l2*v2t
    if(baseImg)sampleBilinear(baseImg,tu,tv,rgba);else{rgba[0]=rgba[1]=rgba[2]=180}
    if(normImg)sampleBilinear(normImg,tu,tv,nrm);else{nrm[0]=128;nrm[1]=128;nrm[2]=255}
    if(mrImg)sampleBilinear(mrImg,tu,tv,mr);else{mr[1]=220}

    // Interpolated geometric normal + tangent normal map -> world normal
    let gnx=l0*N[i0*3]+l1*N[i1*3]+l2*N[i2*3]
    let gny=l0*N[i0*3+1]+l1*N[i1*3+1]+l2*N[i2*3+1]
    let gnz=l0*N[i0*3+2]+l1*N[i1*3+2]+l2*N[i2*3+2]
    const gl=Math.hypot(gnx,gny,gnz)||1;gnx/=gl;gny/=gl;gnz/=gl

    // glTF normalTexture uses OpenGL convention (+Y up, i.e. -V in image top-down UV)
    const mnx=(nrm[0]/255)*2-1,mny=-((nrm[1]/255)*2-1),mnz=Math.max(0,(nrm[2]/255)*2-1)
    let wnx=tx*mnx+bx*mny+gnx*mnz
    let wny=ty*mnx+by*mny+gny*mnz
    let wnz=tz*mnx+bz*mny+gnz*mnz
    // Damp extreme overhangs so top-down normal map stays hemisphere-valid
    wny=Math.max(.32,wny)
    const wl=Math.hypot(wnx,wny,wnz)||1;wnx/=wl;wny/=wl;wnz/=wl

    const o=idx*7
    buf[o]=srgbToLin(rgba[0])
    buf[o+1]=srgbToLin(rgba[1])
    buf[o+2]=srgbToLin(rgba[2])
    buf[o+3]=wnx
    buf[o+4]=wnz
    buf[o+5]=wy
    buf[o+6]=clamp((mr[1]/255)*roughFactor,.08,1)
   }
  }
 }

 // Fill any isolated boundary misses by nearest valid neighbor
 for(let pass=0;pass<12;pass++){
  let missing=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const idx=y*w+x
   if(hit[idx])continue
   missing++
   for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){
    const nx=x+dx,ny=y+dy
    if(nx>=0&&nx<w&&ny>=0&&ny<h&&hit[ny*w+nx]){
     buf.set(buf.subarray((ny*w+nx)*7,(ny*w+nx)*7+7),idx*7)
     hit[idx]=1;break
    }
   }
  }
  if(!missing)break
 }

 // Normalize sculpted height [p02..p98] -> [0..1]
 const heights=[]
 for(let i=0;i<w*h;i+=3)heights.push(buf[i*7+5])
 heights.sort((a,b)=>a-b)
 const hLo=heights[Math.floor(heights.length*.02)],hHi=Math.max(hLo+.01,heights[Math.floor(heights.length*.98)])
 for(let i=0;i<w*h;i++)buf[i*7+5]=clamp((buf[i*7+5]-hLo)/(hHi-hLo))

 return {buf,w,h,sha256,triangles:triCount}
}

// Gently remove low-frequency row illumination drift along Y so wrapping never bands.
function equalizeRows(img){
 const {buf,w,h}=img
 const rowLum=new Float32Array(h)
 let total=0
 for(let y=0;y<h;y++){
  let s=0
  for(let x=0;x<w;x++){
   const o=(y*w+x)*7
   s+=.2126*buf[o]+.7152*buf[o+1]+.0722*buf[o+2]
  }
  rowLum[y]=s/w;total+=rowLum[y]
 }
 const mean=total/h
 if(mean<1e-4)return img
 const smooth=new Float32Array(h)
 const R=Math.round(h*.12)
 for(let y=0;y<h;y++){
  let s=0,n=0
  for(let k=-R;k<=R;k++){
   const yy=Math.min(h-1,Math.max(0,y+k))
   const wt=1-Math.abs(k)/(R+1)
   s+=rowLum[yy]*wt;n+=wt
  }
  smooth[y]=s/n
 }
 for(let y=0;y<h;y++){
  const gain=clamp(mean/Math.max(1e-4,smooth[y]),.88,1.12)
  for(let x=0;x<w;x++){
   const o=(y*w+x)*7
   buf[o]*=gain;buf[o+1]*=gain;buf[o+2]*=gain
  }
 }
 return img
}

// Wrap a W x H buffer seamlessly along Y into W x outH using optimal period search
// + height-guided smooth cosine overlap blend, then cubic/bilinear resample to outH.
function makePeriodicY(img,outH=TILE,overlap=96){
 equalizeRows(img)
 const {buf,w,h}=img
 const W=Math.min(overlap,Math.floor(h*.22))
 // Search optimal period P and start y0 minimizing RGB + height mismatch across overlap W
 let bestCost=1e30,bestY0=0,bestP=h-W
 const pMin=Math.max(Math.floor((h-W)*.82),outH-48),pMax=h-W
 for(let P=pMin;P<=pMax;P+=2){
  for(let y0=0;y0+P+W<=h;y0+=4){
   let cost=0
   for(let k=0;k<W;k+=3){
    const rA=(y0+k)*w*7,rB=(y0+P+k)*w*7
    for(let x=0;x<w;x+=4){
     const a=rA+x*7,b=rB+x*7
     const dr=buf[a]-buf[b],dg=buf[a+1]-buf[b+1],db=buf[a+2]-buf[b+2],dh=buf[a+5]-buf[b+5]
     cost+=dr*dr+dg*dg+db*db+.8*dh*dh
    }
   }
   if(cost<bestCost){bestCost=cost;bestY0=y0;bestP=P}
  }
 }
 const loop=new Float32Array(w*bestP*7)
 for(let y=0;y<bestP;y++){
  if(y<W){
   const t=(y+.5)/W
   const s=.5-.5*Math.cos(Math.PI*t) // 0 at t=0 (matches row bestP-1 -> y0+P-1), 1 at t=1 (matches row W -> y0+W)
   // Wait: at y=0, loop[0] follows loop[bestP-1] which is source row (y0 + bestP - 1).
   // Source row after (y0 + bestP - 1) is (y0 + bestP)! And at y=W, loop[W] is source row (y0 + W)!
   // So at t=0 (y=0) we must be 100% B = source(y0 + bestP + y), and at t=1 (y=W) 100% A = source(y0 + y)!
   for(let x=0;x<w;x++){
    const a=((bestY0+y)*w+x)*7,b=((bestY0+bestP+y)*w+x)*7,o=(y*w+x)*7
    const hDiff=(buf[a+5]-buf[b+5])*s*(1-s)*2.2
    const k=clamp(s+hDiff,0,1)
    for(let c=0;c<7;c++)loop[o+c]=buf[b+c]*(1-k)+buf[a+c]*k
    const nl=Math.hypot(loop[o+3],loop[o+4])
    if(nl>.95){loop[o+3]*=.95/nl;loop[o+4]*=.95/nl}
   }
  }else{
   const srcOff=(bestY0+y)*w*7
   loop.set(buf.subarray(srcOff,srcOff+w*7),y*w*7)
  }
 }
 // Periodic resample from bestP -> outH along Y
 const out=new Float32Array(w*outH*7)
 for(let y=0;y<outH;y++){
  const fy=(y/outH)*bestP
  const y0=Math.floor(fy)%bestP,y1=(y0+1)%bestP,t=fy-Math.floor(fy)
  for(let x=0;x<w;x++){
   const a=(y0*w+x)*7,b=(y1*w+x)*7,o=(y*w+x)*7
   for(let c=0;c<7;c++)out[o+c]=loop[a+c]*(1-t)+loop[b+c]*t
  }
 }
 return {buf:out,w,h:outH,seamRms:Math.sqrt(bestCost/((W/3)*(w/4)*3))}
}

function transpose(img){
 const {buf,w,h}=img,out=new Float32Array(w*h*7)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const src=(y*w+x)*7,dst=(x*h+y)*7
  for(let c=0;c<7;c++)out[dst+c]=buf[src+c]
  // Swap nx, nz when transposing X <-> Z, then transpose back restores them
  out[dst+3]=buf[src+4];out[dst+4]=buf[src+3]
 }
 return {buf:out,w:h,h:w}
}

// Make a 2D toroidally-seamless TILE x TILE surface (periodic in both X and Y).
function makeToroidal(img,overlap=96){
 const yWrapped=makePeriodicY(img,TILE,overlap)
 const t1=transpose(yWrapped)
 const xWrapped=makePeriodicY(t1,TILE,overlap)
 const done=transpose(xWrapped)
 return {...done,seamRms:Math.max(yWrapped.seamRms,xWrapped.seamRms)}
}

// Stitch left & right outer woodland/leaf banks of a trail tile into a wide seamless source
// before 2D toroidal wrapping, so forest_floor and autumn_floor have zero trail rut!
function stitchOuterBanks(img,innerFrac=.37){
 const {buf,w,h}=img
 const side=Math.floor(w*(.5-innerFrac*.5)) // each outer bank width
 const blend=Math.min(48,Math.floor(side*.3))
 const outW=side*2-blend
 const out=new Float32Array(outW*h*7)
 for(let y=0;y<h;y++){
  // Left bank: x in [0 .. side), Right bank: x in [w-side .. w)
  for(let x=0;x<outW;x++){
   const o=(y*outW+x)*7
   if(x<side-blend){
    const s=(y*w+x)*7
    for(let c=0;c<7;c++)out[o+c]=buf[s+c]
   }else if(x>=side){
    const rx=w-side+(x-(side-blend))
    const s=(y*w+rx)*7
    for(let c=0;c<7;c++)out[o+c]=buf[s+c]
   }else{
    const t=(x-(side-blend)+.5)/blend
    const s=.5-.5*Math.cos(Math.PI*t)
    const a=(y*w+x)*7,b=(y*w+(w-side+(x-(side-blend))))*7
    const k=clamp(s+(buf[b+5]-buf[a+5])*s*(1-s)*2,0,1)
    for(let c=0;c<7;c++)out[o+c]=buf[a+c]*(1-k)+buf[b+c]*k
   }
  }
 }
 // Resize horizontally to 640 so makeToroidal has generous X overlap
 const wide=640,res=new Float32Array(wide*h*7)
 for(let y=0;y<h;y++)for(let x=0;x<wide;x++){
  const fx=(x/(wide-1))*(outW-1),x0=fx|0,x1=Math.min(outW-1,x0+1),t=fx-x0
  const a=(y*outW+x0)*7,b=(y*outW+x1)*7,o=(y*wide+x)*7
  for(let c=0;c<7;c++)res[o+c]=out[a+c]*(1-t)+out[b+c]*t
 }
 return {buf:res,w:wide,h}
}

function findGlb(substr){
 const all=fs.readdirSync(SRC,{recursive:true}).filter(f=>f.endsWith('.glb')&&f.includes(substr))
 if(!all.length)throw Error('Missing GLB for '+substr+' in '+SRC)
 return path.join(SRC,all[0])
}

const specs=[
 // 0..8: Directional V-periodic road/trail ribbons (512x512)
 {index:0,id:'asphalt',source:'Asphalt_Road_Tile',kind:'ribbon'},
 {index:1,id:'cobblestone',source:'Cobblestone_Road_Tile',kind:'ribbon'},
 {index:2,id:'gravel',source:'Gravel_Road_Tile',kind:'ribbon'},
 {index:3,id:'dirt',source:'Dirt_Track_Tile',kind:'ribbon'},
 {index:4,id:'forest_trail',source:'Forest_Trail_Tile',kind:'ribbon'},
 {index:5,id:'autumn_path',source:'Autumn_Path_Tile',kind:'ribbon',rotate90:true},
 {index:6,id:'mud_track',source:'Muddy_Track_Tile',kind:'ribbon',wet:.25},
 {index:7,id:'rock_trail',source:'Rocky_Mountain_Tile',kind:'ribbon'},
 {index:8,id:'swamp_trail',source:'Swamp_Wetland_Tile',kind:'ribbon',wet:.32},
 // 9..14: Pure 2D toroidally-seamless area / plaza surfaces (512x512)
 {index:9,id:'grass_meadow',source:'Grass_Meadow_Tile',kind:'area'},
 {index:10,id:'rock_slope',source:'Rocky_Mountain_Tile',kind:'banks',inner:.28},
 {index:11,id:'swamp_shore',source:'Swamp_Wetland_Tile',kind:'banks',inner:.32,wet:.35},
 {index:12,id:'forest_floor',source:'Forest_Trail_Tile',kind:'banks',inner:.36},
 {index:13,id:'autumn_floor',source:'Autumn_Path_Tile',kind:'banks',rotate90:true,inner:.34},
 {index:14,id:'cobble_plaza',source:'Cobblestone_Road_Tile',kind:'core',u0:-.305,u1:.305}
]

fs.mkdirSync(OUT,{recursive:true})
const atlasW=COLS*TILE,atlasH=ROWS*TILE
const albedoAtlas=Buffer.alloc(atlasW*atlasH*4)
const pbrAtlas=Buffer.alloc(atlasW*atlasH*4)
const manifest={tileSize:TILE,cols:COLS,rows:ROWS,layers:[]}

for(const spec of specs){
 const file=findGlb(spec.source)
 const is2D=spec.kind!=='ribbon'
 const rawW=spec.kind==='area'||spec.kind==='core'?640:spec.kind==='banks'?680:TILE
 const raw=await rasterizeTop(file,{
  rotate90:!!spec.rotate90,
  u0:spec.u0??-.445,u1:spec.u1??.445,
  v0:-.445,v1:.445,
  w:rawW,h:640
 })
 let baked
 if(spec.kind==='ribbon')baked=makePeriodicY(raw,TILE,96)
 else if(spec.kind==='banks')baked=makeToroidal(stitchOuterBanks(raw,spec.inner),96)
 else baked=makeToroidal(raw,96)

 const col=spec.index%COLS,row=Math.floor(spec.index/COLS)
 let mr=0,mg=0,mb=0
 for(let y=0;y<TILE;y++)for(let x=0;x<TILE;x++){
  const o=(y*TILE+x)*7
  const sr=linToSrgb(baked.buf[o]),sg=linToSrgb(baked.buf[o+1]),sb=linToSrgb(baked.buf[o+2])
  mr+=sr;mg+=sg;mb+=sb
  const ax=((row*TILE+y)*atlasW+(col*TILE+x))*4
  albedoAtlas[ax]=sr;albedoAtlas[ax+1]=sg;albedoAtlas[ax+2]=sb;albedoAtlas[ax+3]=255

  const nx=clamp(baked.buf[o+3]*.5+.5),nz=clamp(baked.buf[o+4]*.5+.5)
  const h=clamp(baked.buf[o+5])
  // Wet mud & swamp puddles gleam in low spots (low h -> smoother roughness)
  let rough=baked.buf[o+6]
  if(spec.wet)rough=clamp(rough*(1-spec.wet*(1-h)),.12,1)
  pbrAtlas[ax]=Math.round(nx*255)
  pbrAtlas[ax+1]=Math.round(nz*255)
  pbrAtlas[ax+2]=Math.round(h*255)
  pbrAtlas[ax+3]=Math.round(rough*255)
 }
 const px=TILE*TILE
 const meanHex='#'+[mr/px,mg/px,mb/px].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')
 manifest.layers.push({
  index:spec.index,id:spec.id,source:spec.source,kind:spec.kind,
  sourceSha256:raw.sha256,sourceTriangles:raw.triangles,
  seamRms:+baked.seamRms.toFixed(4),meanColor:meanHex
 })
 console.log(`[${spec.index}] ${spec.id.padEnd(13)} <- ${spec.source.padEnd(22)} mean=${meanHex} seamRms=${baked.seamRms.toFixed(4)}`)
}

const albedoBytes=await sharp(albedoAtlas,{raw:{width:atlasW,height:atlasH,channels:4}}).webp({quality:90,effort:5}).toBuffer()
const pbrBytes=await sharp(pbrAtlas,{raw:{width:atlasW,height:atlasH,channels:4}}).webp({lossless:true,effort:5}).toBuffer()
fs.writeFileSync(path.join(OUT,'albedo.webp'),albedoBytes)
fs.writeFileSync(path.join(OUT,'pbr.webp'),pbrBytes)
manifest.albedo={file:'public/terrain/albedo.webp',bytes:albedoBytes.length,sha256:createHash('sha256').update(albedoBytes).digest('hex')}
manifest.pbr={file:'public/terrain/pbr.webp',bytes:pbrBytes.length,sha256:createHash('sha256').update(pbrBytes).digest('hex')}
fs.writeFileSync('reports/terrain-tiles.json',JSON.stringify(manifest,null,2)+'\n')
console.log('Wrote albedo.webp',(albedoBytes.length/1024|0)+'KB, pbr.webp',(pbrBytes.length/1024|0)+'KB')

// Emit a 2x2 tiled seamlessness verification contact sheet in .cache/
if(fs.existsSync('.cache')){
 const cellW=240,cellH=240,sheetW=COLS*cellW,sheetH=ROWS*cellH
 const sheet=Buffer.alloc(sheetW*sheetH*4)
 for(let idx=0;idx<specs.length;idx++){
  const col=idx%COLS,row=Math.floor(idx/COLS)
  const isRibbon=specs[idx].kind==='ribbon'
  for(let y=0;y<cellH;y++)for(let x=0;x<cellW;x++){
   // Tile ribbons 1x3 vertically to expose 2 horizontal wrap seams; tile 2D areas 2x2 to expose 4-corner cross seam!
   const u=isRibbon?x/cellW:(x/cellW*2)%1
   const v=isRibbon?(y/cellH*3)%1:(y/cellH*2)%1
   const sx=col*TILE+Math.min(TILE-1,(u*TILE)|0),sy=row*TILE+Math.min(TILE-1,(v*TILE)|0)
   const src=(sy*atlasW+sx)*4,dst=((row*cellH+y)*sheetW+(col*cellW+x))*4
   sheet[dst]=albedoAtlas[src];sheet[dst+1]=albedoAtlas[src+1];sheet[dst+2]=albedoAtlas[src+2];sheet[dst+3]=255
  }
 }
 await sharp(sheet,{raw:{width:sheetW,height:sheetH,channels:4}}).png().toFile('.cache/terrain-seamless-verify.png')
 console.log('Wrote .cache/terrain-seamless-verify.png')
}
