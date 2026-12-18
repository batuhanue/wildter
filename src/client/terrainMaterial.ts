import * as T from 'three'
import {SIZE,GRID} from '../world.ts'
import {waterLevel,fbm,type Site} from '../valley.ts'
const smooth=(t:number)=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}

// Seamless WebGL2 PBR terrain material built from the 15 baked Meshy 3D tile layers:
//   0 asphalt, 1 cobblestone, 2 gravel, 3 dirt, 4 forest_trail, 5 autumn_path,
//   6 mud_track, 7 rock_trail, 8 swamp_trail (V-periodic ribbons)
//   9 grass_meadow, 10 rock_slope, 11 swamp_shore, 12 forest_floor,
//   13 autumn_floor, 14 cobble_plaza (UV-toroidal 2D surfaces)

const TILE=512,COLS=5,ROWS=3,LAYERS=15

const COMMON=`precision highp sampler2DArray;
uniform sampler2DArray uTerrainAlbedo;
uniform sampler2DArray uTerrainPbr;
uniform sampler2D uWorldNormal;
uniform sampler2D uWorldContext;
uniform float uWorldSize;
uniform vec2 uNormalFit;
varying vec3 vTerrainWorld;

float wtHash(vec2 p){
 return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
}
float wtNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.0-2.0*f);
 return mix(mix(wtHash(i),wtHash(i+vec2(1.0,0.0)),f.x),
            mix(wtHash(i+vec2(0.0,1.0)),wtHash(i+vec2(1.0,1.0)),f.x),f.y);
}
float wtFbm(vec2 p){
 return wtNoise(p)*.58+wtNoise(p*2.13+vec2(17.3,9.1))*.29+wtNoise(p*4.41+vec2(3.7,29.4))*.13;
}

struct WtSample {
 vec3 col;
 vec2 nxz;
 float h;
 float rough;
};

// Aperiodic dual-scale rotated sampling for 2D isotropic biome surfaces: zero grid repetition, continuous derivatives.
WtSample sampleArea(int layer,vec2 xz,float scale,float macroNoise){
 vec2 uvA=xz/scale;
 // 37-degree rotation + golden-ratio scale so the two octaves never align into a visible grid.
 const mat2 rot=mat2(.7986355,-.6018150,.6018150,.7986355);
 const mat2 rotInv=mat2(.7986355,.6018150,-.6018150,.7986355);
 vec2 uvB=(rot*xz)/(scale*1.618034)+vec2(.37,.71);
 float fl=float(layer);
 vec3 cA=texture(uTerrainAlbedo,vec3(uvA,fl)).rgb;
 vec4 pA=texture(uTerrainPbr,vec3(uvA,fl));
 vec3 cB=texture(uTerrainAlbedo,vec3(uvB,fl)).rgb;
 vec4 pB=texture(uTerrainPbr,vec3(uvB,fl));
 vec2 nA=pA.xy*2.0-1.0;
 vec2 nB=rotInv*(pB.xy*2.0-1.0);
 float k=smoothstep(.24,.76,macroNoise+.32*(pB.z-pA.z));
 WtSample s;
 s.col=mix(cA,cB,k);
 s.nxz=mix(nA,nB,k);
 s.h=mix(pA.z,pB.z,k);
 s.rough=mix(pA.w,pB.w,k);
 return s;
}

// Curvilinear ribbon sample with explicit wrapped gradients (eliminates atan2 branch-cut mipmap seams)
// and rotates the tile's sculpted normal (nx, nz) along the local road tangent!
WtSample sampleRibbon(int layer,float u,float s,vec2 dUdx,vec2 dUdy,vec2 right,vec2 tang){
 vec3 p=vec3(u,s,float(layer));
 WtSample o;
 o.col=textureGrad(uTerrainAlbedo,p,dUdx,dUdy).rgb;
 vec4 pbr=textureGrad(uTerrainPbr,p,dUdx,dUdy);
 vec2 ln=pbr.xy*2.0-1.0;
 o.nxz=right*ln.x+tang*ln.y;
 o.h=pbr.z;
 o.rough=pbr.w;
 return o;
}

// Height-modulated blend between two surface samples: stones, pavers, roots & ruts interlock instead of ghosting.
WtSample heightMix(WtSample a,WtSample b,float t,float sharpness){
 float bias=(b.h-a.h)*sharpness*t*(1.0-t);
 float k=clamp(smoothstep(.0,.999,t)+bias,0.0,1.0);
 if(t<=.001)k=0.0;
 if(t>=.999)k=1.0;
 WtSample o;
 o.col=mix(a.col,b.col,k);
 o.nxz=mix(a.nxz,b.nxz,k);
 o.h=mix(a.h,b.h,k);
 o.rough=mix(a.rough,b.rough,k);
 return o;
}

`

// World maps for the 2 km valley, both sampled once per fragment:
//  uWorldNormal (grid resolution, from the physics grid itself): RG normal xz, B slope, A wetness
//  uWorldContext (512^2): R village courtyards, G pine canopy, B broadleaf canopy, A farm yards
function buildWorldMaps(sites:Site[],verts:Float32Array){
 const n=GRID+1,nData=new Uint8Array(n*n*4)
 const H=(i:number,j:number)=>verts[3*(Math.min(n-1,Math.max(0,j))*n+Math.min(n-1,Math.max(0,i)))+1]
 const step=SIZE/GRID
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const dhx=(H(i+1,j)-H(i-1,j))/(2*step),dhz=(H(i,j+1)-H(i,j-1))/(2*step)
  const inv=1/Math.hypot(dhx,1,dhz)
  const x=(i/GRID-.5)*SIZE,z=(j/GRID-.5)*SIZE
  const level=waterLevel(x,z)
  let wet=level>-1e8?1-smooth((H(i,j)-level-.2)/1.6):0
  const swamp=Math.hypot((x+650)/300,(z+780)/210)
  if(swamp<1)wet=Math.max(wet,smooth((fbm(x/40,z/40,2)-.36)/.14)*(1-smooth((swamp-.75)/.25)))
  const o=(j*n+i)*4
  nData[o]=Math.round((-dhx*inv*.5+.5)*255)
  nData[o+1]=Math.round((-dhz*inv*.5+.5)*255)
  nData[o+2]=Math.round(Math.min(1,Math.max(0,(1-inv)/.38))*255)
  nData[o+3]=Math.round(wet*255)
 }
 const normalTex=new T.DataTexture(nData,n,n,T.RGBAFormat)
 normalTex.minFilter=T.LinearFilter;normalTex.magFilter=T.LinearFilter
 normalTex.wrapS=normalTex.wrapT=T.ClampToEdgeWrapping
 normalTex.needsUpdate=true

 const c=512,acc=new Float32Array(c*c*4),cell=SIZE/c
 // Gaussian splats: each site only touches the pixels within its radius.
 function splat(x:number,z:number,ch:number,r:number,k:number){
  const i0=Math.max(0,Math.floor((x-r)/cell+c/2)),i1=Math.min(c-1,Math.ceil((x+r)/cell+c/2))
  const j0=Math.max(0,Math.floor((z-r)/cell+c/2)),j1=Math.min(c-1,Math.ceil((z+r)/cell+c/2))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const px=(i+.5-c/2)*cell,pz=(j+.5-c/2)*cell,d2=(px-x)**2+(pz-z)**2
   if(d2<r*r)acc[(j*c+i)*4+ch]+=k*Math.exp(-d2/(r*r*.3))
  }
 }
 for(const s of sites){
  if(s.id==='pine_tree'||s.id==='tall_pine')splat(s.x,s.z,1,11,.55)
  else if(s.id==='birch_tree'||s.id==='oak_tree')splat(s.x,s.z,2,12,.6)
  else if(s.solid?.kind==='station'){
   const village=Math.hypot(s.x,s.z+30)<130||Math.hypot(s.x-610,s.z+305)<140
   splat(s.x,s.z,village?0:3,Math.max(s.w,s.d)*.95+3,2.2)
  }
 }
 const cData=new Uint8Array(c*c*4)
 for(let i=0;i<acc.length;i++)cData[i]=Math.round(Math.min(1,acc[i])*255)
 const contextTex=new T.DataTexture(cData,c,c,T.RGBAFormat)
 contextTex.minFilter=T.LinearFilter;contextTex.magFilter=T.LinearFilter
 contextTex.wrapS=contextTex.wrapT=T.ClampToEdgeWrapping
 contextTex.needsUpdate=true
 return {normalTex,contextTex}
}

async function decodeAtlas(url:string){
 const res=await fetch(url)
 if(!res.ok)throw Error('Terrain atlas '+res.status)
 const bmp=await createImageBitmap(await res.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'})
 const canvas=document.createElement('canvas')
 canvas.width=COLS*TILE;canvas.height=ROWS*TILE
 const ctx=canvas.getContext('2d',{willReadFrequently:true})!
 ctx.drawImage(bmp,0,0)
 bmp.close()
 const full=ctx.getImageData(0,0,COLS*TILE,ROWS*TILE).data
 const layers=new Uint8Array(TILE*TILE*4*LAYERS)
 for(let idx=0;idx<LAYERS;idx++){
  const col=idx%COLS,row=Math.floor(idx/COLS),dstBase=idx*TILE*TILE*4
  for(let y=0;y<TILE;y++){
   const srcOff=((row*TILE+y)*(COLS*TILE)+col*TILE)*4
   const dstOff=dstBase+y*TILE*4
   layers.set(full.subarray(srcOff,srcOff+TILE*4),dstOff)
  }
 }
 return layers
}

function placeholderArray(srgb:boolean){
 const data=new Uint8Array(TILE*TILE*4*LAYERS)
 const defaults=[
  [92,91,88],[121,119,100],[135,127,110],[126,108,68],[107,101,59],
  [146,84,41],[89,74,47],[126,122,110],[90,87,59],[113,157,64],
  [127,124,114],[86,87,57],[99,102,51],[149,88,39],[125,121,109]
 ]
 for(let l=0;l<LAYERS;l++){
  const [r,g,b]=srgb?defaults[l]:[128,128,128]
  const a=srgb?255:215,base=l*TILE*TILE*4
  for(let i=0;i<TILE*TILE*4;i+=4){data[base+i]=r;data[base+i+1]=g;data[base+i+2]=b;data[base+i+3]=a}
 }
 const tex=new T.DataArrayTexture(data,TILE,TILE,LAYERS)
 tex.format=T.RGBAFormat
 tex.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true
 tex.needsUpdate=true
 return {tex,data}
}

export function createTerrainMaterial(sites:Site[],verts:Float32Array,maxAnisotropy=16){
 const {tex:albedoArray,data:albedoBuf}=placeholderArray(true)
 const {tex:pbrArray,data:pbrBuf}=placeholderArray(false)
 albedoArray.anisotropy=Math.min(16,Math.max(4,maxAnisotropy))
 pbrArray.anisotropy=Math.min(16,Math.max(4,maxAnisotropy))
 const {normalTex,contextTex}=buildWorldMaps(sites,verts)

 let disposed=false
 const ready=Promise.all([decodeAtlas('/terrain/albedo.webp'),decodeAtlas('/terrain/pbr.webp')]).then(([alb,pbr])=>{
  if(disposed)return
  albedoBuf.set(alb);albedoArray.needsUpdate=true
  pbrBuf.set(pbr);pbrArray.needsUpdate=true
 }).catch(e=>console.warn('Terrain PBR tiles unavailable, using fallback palette',e))

 const uniforms={
  uTerrainAlbedo:{value:albedoArray},
  uTerrainPbr:{value:pbrArray},
  uWorldNormal:{value:normalTex},
  uWorldContext:{value:contextTex},
  uWorldSize:{value:SIZE},
  uNormalFit:{value:new T.Vector2(GRID/(GRID+1),.5/(GRID+1))}
 }

 const material=new T.MeshStandardMaterial({roughness:.9,metalness:0,flatShading:false})
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>',`#include <common>
varying vec3 vTerrainWorld;`)
   .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
vTerrainWorld=(modelMatrix*vec4(transformed,1.0)).xyz;`)

  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
${COMMON}
WtSample evaluateWildterTerrain(vec2 xz,out vec3 worldN){
 vec2 worldUV=clamp(xz/uWorldSize+.5,.001,.999);
 vec4 nTex=texture(uWorldNormal,worldUV*uNormalFit.x+uNormalFit.y);
 vec2 tnxz=nTex.xy*2.0-1.0;
 float slope=nTex.z;
 worldN=normalize(vec3(tnxz.x,sqrt(max(.05,1.0-dot(tnxz,tnxz))),tnxz.y));
 vec4 ctx=texture(uWorldContext,worldUV);

 float nMacro=wtFbm(xz*.055);
 float nEdge=(wtFbm(xz*.23)-.5);

 // --- 1) 2D Area Biome Base (Meadow -> Forest / Autumn / Courtyard / Wetland / Mountain Rock) ---
 WtSample ground=sampleArea(9,xz,5.6,nMacro); // grass_meadow
 // Subtle macro meadow tint variation so wide pastures feel sun-dappled, never flat
 ground.col*=mix(.92,1.07,nMacro);

 if(ctx.g>.02){
  WtSample forest=sampleArea(12,xz,5.2,nMacro);
  ground=heightMix(ground,forest,smoothstep(.04,.72,ctx.g+nEdge*.18),1.1);
 }
 if(ctx.b>.02){
  WtSample autumn=sampleArea(13,xz,5.0,nMacro);
  ground=heightMix(ground,autumn,smoothstep(.05,.74,ctx.b+nEdge*.18),1.15);
 }
 if(ctx.a>.02){
  // Rural cabin & barn yards: compacted gravel/earth
  WtSample yard=sampleArea(2,xz,5.4,nMacro);
  ground=heightMix(ground,yard,smoothstep(.08,.78,ctx.a+nEdge*.16),1.0);
 }
 if(ctx.r>.02){
  // Village stone paver courtyards & gas-station/garage aprons
  WtSample plaza=sampleArea(14,xz,4.6,nMacro);
  ground=heightMix(ground,plaza,smoothstep(.06,.75,ctx.r+nEdge*.14),1.35);
 }

 // Wet ground: lake shores, the river banks and the swamp basin.
 float wet=nTex.a;
 if(wet>.02){
  WtSample marsh=sampleArea(11,xz,5.0,nMacro);
  ground=heightMix(ground,marsh,smoothstep(.1,.7,wet+nEdge*.25),1.2);
  float sub=smoothstep(.75,.98,wet);
  ground.col=mix(ground.col,ground.col*vec3(.55,.62,.6),sub);
  ground.rough=mix(ground.rough,.2,sub);
 }

 // Rock: steep faces, the high ridges, the quarry bowl and the outer rim.
 float edgeRim=smoothstep(930.0,975.0,max(abs(xz.x),abs(xz.y))+nEdge*30.0);
 float high=smoothstep(58.0,72.0,vTerrainWorld.y+nEdge*10.0);
 float quarry=1.0-smoothstep(80.0,100.0,length(xz-vec2(600.0,600.0))+nEdge*14.0);
 float steepRock=smoothstep(.3,.62,slope+nEdge*.14);
 float rockMask=clamp(max(max(edgeRim,high),max(quarry,steepRock)),0.0,1.0);
 if(rockMask>.01){
  WtSample rock=sampleArea(10,xz,6.2,nMacro);
  ground=heightMix(ground,rock,rockMask,1.45);
 }

 return ground;
}
`)
   .replace('#include <map_fragment>',`
vec3 wtWorldN;
WtSample wtSurf=evaluateWildterTerrain(vTerrainWorld.xz,wtWorldN);
diffuseColor.rgb*=wtSurf.col;
`)
   .replace('#include <roughnessmap_fragment>',`
float roughnessFactor=wtSurf.rough;
`)
   .replace('#include <normal_fragment_begin>',`
// Combine smooth analytical terrain slope normal with Meshy 3D sculpted + PBR surface normal in view space!
vec3 wtPerturbedWorldN=normalize(vec3(wtWorldN.x+wtSurf.nxz.x*.72,wtWorldN.y,wtWorldN.z+wtSurf.nxz.y*.72));
vec3 normal=normalize((viewMatrix*vec4(wtPerturbedWorldN,0.0)).xyz);
vec3 nonPerturbedNormal=normal;
`)
 }
 material.customProgramCacheKey=()=>'wildter-meshy-terrain-v2'

 // Road ribbons: strips laid over the terrain along every road centre line. u runs across
 // the tile (shoulder to shoulder), s along it; two layers cross-fade with aMix.
 const roadMaterial=new T.MeshStandardMaterial({roughness:.9,metalness:0,transparent:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
 roadMaterial.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>',`#include <common>
attribute vec2 aRight;
attribute vec3 aMix;
varying vec3 vTerrainWorld;
varying vec2 vRoadUV;
varying vec2 vRight;
varying vec3 vMix;`)
   .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
vTerrainWorld=(modelMatrix*vec4(transformed,1.0)).xyz;
vRoadUV=uv;vRight=aRight;vMix=aMix;`)
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
${COMMON}
varying vec2 vRoadUV;
varying vec2 vRight;
varying vec3 vMix;`)
   .replace('#include <map_fragment>',`
vec2 xz=vTerrainWorld.xz;
vec2 nuv=clamp(xz/uWorldSize+.5,.001,.999)*uNormalFit.x+uNormalFit.y;
vec4 nTex=texture(uWorldNormal,nuv);
vec2 tnxz=nTex.xy*2.0-1.0;
vec3 wtWorldN=normalize(vec3(tnxz.x,sqrt(max(.05,1.0-dot(tnxz,tnxz))),tnxz.y));
vec2 right=normalize(vRight),tang=vec2(-right.y,right.x);
float u=clamp(vRoadUV.x,.03,.97),s=vRoadUV.y;
vec2 gx=dFdx(vec2(u,s)),gy=dFdy(vec2(u,s));
WtSample wtSurf=sampleRibbon(int(vMix.x+.5),u,s,gx,gy,right,tang);
if(vMix.z>.01){
 WtSample b=sampleRibbon(int(vMix.y+.5),u,s,gx,gy,right,tang);
 wtSurf=heightMix(wtSurf,b,vMix.z,1.3);
}
float ragged=(wtFbm(xz*.45)-.5)*.16;
float edge=min(vRoadUV.x,1.0-vRoadUV.x)+ragged+(wtSurf.h-.5)*.08;
diffuseColor.rgb*=wtSurf.col;
diffuseColor.a*=smoothstep(.015,.11,edge);
`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=wtSurf.rough;')
   .replace('#include <normal_fragment_begin>',`
vec3 wtPerturbedWorldN=normalize(vec3(wtWorldN.x+wtSurf.nxz.x*.72,wtWorldN.y,wtWorldN.z+wtSurf.nxz.y*.72));
vec3 normal=normalize((viewMatrix*vec4(wtPerturbedWorldN,0.0)).xyz);
vec3 nonPerturbedNormal=normal;
`)
 }
 roadMaterial.customProgramCacheKey=()=>'wildter-road-ribbon-v1'

 return {
  material,
  roadMaterial,
  ready,
  dispose(){
   disposed=true
   albedoArray.dispose()
   pbrArray.dispose()
   normalTex.dispose()
   contextTex.dispose()
   material.dispose()
   roadMaterial.dispose()
  }
 }
}
