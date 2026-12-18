import * as T from 'three'
import {SIZE} from '../world.ts'
import {valleyHeight,type Site} from '../valley.ts'

// Seamless WebGL2 PBR terrain material built from the 15 baked Meshy 3D tile layers:
//   0 asphalt, 1 cobblestone, 2 gravel, 3 dirt, 4 forest_trail, 5 autumn_path,
//   6 mud_track, 7 rock_trail, 8 swamp_trail (V-periodic ribbons)
//   9 grass_meadow, 10 rock_slope, 11 swamp_shore, 12 forest_floor,
//   13 autumn_floor, 14 cobble_plaza (UV-toroidal 2D surfaces)

export const TILE=512,COLS=5,ROWS=3,LAYERS=15

// Precompute smooth world-space terrain normals (RG) + building/canopy masks (BA -> split across two small maps).
function buildWorldMaps(sites:Site[]){
 // 1) 512x512 smooth analytical terrain normal map (RG = nx, nz in 0..255) so chunk borders have zero normal seam.
 const nSize=512,nData=new Uint8Array(nSize*nSize*4)
 const eps=.45
 for(let j=0;j<nSize;j++)for(let i=0;i<nSize;i++){
  const x=(i/(nSize-1)-.5)*SIZE,z=(j/(nSize-1)-.5)*SIZE
  const dhx=(valleyHeight(x+eps,z)-valleyHeight(x-eps,z))/(2*eps)
  const dhz=(valleyHeight(x,z+eps)-valleyHeight(x,z-eps))/(2*eps)
  // Upward normal: (-dhx, 1, -dhz) normalized
  const inv=1/Math.hypot(dhx,1,dhz)
  const nx=-dhx*inv,ny=inv,nz=-dhz*inv
  const slope=Math.min(1,Math.max(0,(1-ny)/.38))
  const o=(j*nSize+i)*4
  nData[o]=Math.round((nx*.5+.5)*255)
  nData[o+1]=Math.round((nz*.5+.5)*255)
  nData[o+2]=Math.round(slope*255)
  nData[o+3]=255
 }
 const normalTex=new T.DataTexture(nData,nSize,nSize,T.RGBAFormat)
 normalTex.minFilter=T.LinearFilter;normalTex.magFilter=T.LinearFilter
 normalTex.wrapS=normalTex.wrapT=T.ClampToEdgeWrapping
 normalTex.needsUpdate=true

 // 2) 256x256 biome context map:
 //    R = village stone courtyard apron, G = pine forest canopy, B = birch/oak autumn grove, A = rural cabin/barn yard
 const cSize=256,cData=new Uint8Array(cSize*cSize*4)
 const buildings=sites.filter(s=>s.solid?.kind==='station')
 const pines=sites.filter(s=>s.id==='pine_tree'||s.id==='tall_pine')
 const deciduous=sites.filter(s=>s.id==='birch_tree'||s.id==='oak_tree')
 for(let j=0;j<cSize;j++)for(let i=0;i<cSize;i++){
  const x=(i/(cSize-1)-.5)*SIZE,z=(j/(cSize-1)-.5)*SIZE
  let villageLot=0,ruralLot=0
  for(const s of buildings){
   const c=Math.cos(s.yaw),sn=Math.sin(s.yaw)
   const lx=(x-s.x)*c-(z-s.z)*sn,lz=(x-s.x)*sn+(z-s.z)*c
   // Courtyard extends slightly further in front (+Z in local building space)
   const box=Math.max(Math.abs(lx)-s.w*.58,Math.abs(lz-.9)-s.d*.64)
   const m=1-Math.min(1,Math.max(0,(box+.4)/3.4))
   if(m<=0)continue
   if(Math.abs(s.x)<26&&s.z<16)villageLot=Math.max(villageLot,m)
   else ruralLot=Math.max(ruralLot,m)
  }
  let pine=0,autumn=0
  for(const t of pines){
   const d2=(x-t.x)**2+(z-t.z)**2
   if(d2<144)pine+=Math.exp(-d2/38)
  }
  for(const t of deciduous){
   const d2=(x-t.x)**2+(z-t.z)**2
   if(d2<169)autumn+=Math.exp(-d2/44)
  }
  const o=(j*cSize+i)*4
  cData[o]=Math.round(Math.min(1,villageLot)*255)
  cData[o+1]=Math.round(Math.min(1,pine*.52)*255)
  cData[o+2]=Math.round(Math.min(1,autumn*.62)*255)
  cData[o+3]=Math.round(Math.min(1,ruralLot)*255)
 }
 const contextTex=new T.DataTexture(cData,cSize,cSize,T.RGBAFormat)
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

export function createTerrainMaterial(sites:Site[],maxAnisotropy=16){
 const {tex:albedoArray,data:albedoBuf}=placeholderArray(true)
 const {tex:pbrArray,data:pbrBuf}=placeholderArray(false)
 albedoArray.anisotropy=Math.min(16,Math.max(4,maxAnisotropy))
 pbrArray.anisotropy=Math.min(16,Math.max(4,maxAnisotropy))
 const {normalTex,contextTex}=buildWorldMaps(sites)

 let disposed=false
 const ready=Promise.all([decodeAtlas('/terrain/albedo.webp'),decodeAtlas('/terrain/pbr.webp')]).then(([alb,pbr])=>{
  if(disposed)return
  albedoBuf.set(alb);albedoArray.needsUpdate=true
  pbrBuf.set(pbr);pbrArray.needsUpdate=true
  return pbr
 }).catch(e=>{console.warn('Terrain PBR tiles unavailable, using fallback palette',e);return undefined})

 const uniforms={
  uTerrainAlbedo:{value:albedoArray},
  uTerrainPbr:{value:pbrArray},
  uWorldNormal:{value:normalTex},
  uWorldContext:{value:contextTex},
  uWorldSize:{value:SIZE}
 }

 const material=new T.MeshStandardMaterial({roughness:.9,metalness:0,flatShading:false})
 const compile=(shader:T.WebGLProgramParametersWithUniforms,road=false)=>{
  Object.assign(shader.uniforms,uniforms)
  if(road)shader.defines={...shader.defines,WT_ROAD:''}
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>',`#include <common>
varying vec3 vTerrainWorld;
#ifdef WT_ROAD
attribute float roadWeight;
varying float vRoadWeight;
#endif`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef WT_ROAD
vRoadWeight=roadWeight;
#endif`)
   .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
vTerrainWorld=(modelMatrix*vec4(transformed,1.0)).xyz;`)

  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uTerrainAlbedo;
uniform sampler2DArray uTerrainPbr;
uniform sampler2D uWorldNormal;
uniform sampler2D uWorldContext;
uniform float uWorldSize;
varying vec3 vTerrainWorld;
#ifdef WT_ROAD
varying float vRoadWeight;
#endif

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

WtSample evaluateWildterTerrain(vec2 xz,out vec3 worldN){
 vec2 worldUV=clamp(xz/uWorldSize+.5,.001,.999);
 vec4 nTex=texture(uWorldNormal,worldUV);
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

 // Lakeshore wetland marsh around Camligol (55, 46)
 float wDist=length(vec2((xz.x-55.0)/33.0,(xz.y-46.0)/38.0));
 if(wDist<1.18){
  WtSample marsh=sampleArea(11,xz,5.0,nMacro);
  float wMask=1.0-smoothstep(.93,1.15,wDist+nEdge*.035);
  ground=heightMix(ground,marsh,wMask,1.2);
  // Shallow submerged lakebed darkening & wet polish below water line
  float sub=1.0-smoothstep(.85,.935,wDist);
  ground.col=mix(ground.col,ground.col*vec3(.58,.68,.66),sub);
  ground.rough=mix(ground.rough,.16,sub);
 }

 // Mountain slopes, northern rocky ridge & outer valley cliffs
 float edgeRim=smoothstep(110.0,132.0,max(abs(xz.x),abs(xz.y))+nEdge*7.0);
 float northRock=smoothstep(74.0,96.0,xz.y+nEdge*6.0)*smoothstep(.12,.38,slope+.18);
 float steepRock=smoothstep(.24,.58,slope+nEdge*.12);
 float rockMask=clamp(max(edgeRim,max(northRock,steepRock)),0.0,1.0);
 if(rockMask>.01){
  WtSample rock=sampleArea(10,xz,6.2,nMacro);
  ground=heightMix(ground,rock,rockMask,1.45);
 }

 // --- 2) Analytical Curvilinear Road Network + Seamless Junctions ---
 float x=xz.x,z=xz.y;

 // A. Spine road: x_c(z) = z < 0 ? 0 : 7 * sin(z/23)^2, z in [-108, 108]
 float vx=z<0.0?0.0:7.0*sin(z/23.0)*sin(z/23.0);
 float dvx=z<0.0?0.0:(7.0/23.0)*sin(2.0*z/23.0);
 float invSp=inversesqrt(1.0+dvx*dvx);
 vec2 tSp=vec2(dvx,1.0)*invSp;
 vec2 rSp=vec2(tSp.y,-tSp.x);
 float uSp=(x-vx)*invSp;
 float ozSp=max(0.0,abs(z)-108.0);
 float dSp=length(vec2(uSp,ozSp));

 // B. Shore road (east connector, x in [0, 106]): z_c = -3 - 5*sin(x/21)
 float zs=-3.0-5.0*sin(x/21.0);
 float dzs=-(5.0/21.0)*cos(x/21.0);
 float invSh=inversesqrt(1.0+dzs*dzs);
 vec2 tSh=vec2(1.0,dzs)*invSh;
 vec2 rSh=vec2(-dzs,1.0)*invSh;
 float uSh=(z-zs)*invSh;
 float oxSh=max(0.0,max(-x,x-106.0));
 float dSh=length(vec2(uSh,oxSh));

 // C. Farm road (west connector, x in [-106, 0]): z_c = -44 - 3*sin(x/16)
 float zf=-44.0-3.0*sin(x/16.0);
 float dzf=-(3.0/16.0)*cos(x/16.0);
 float invFa=inversesqrt(1.0+dzf*dzf);
 vec2 tFa=vec2(1.0,dzf)*invFa;
 vec2 rFa=vec2(-dzf,1.0)*invFa;
 float uFa=(z-zf)*invFa;
 float oxFa=max(0.0,max(-106.0-x,x));
 float dFa=length(vec2(uFa,oxFa));

 // D. Ring loop: rounded rectangle around [-76..76] x [-78..78] with R = 30 m
 vec2 qBox=vec2(clamp(x,-76.0,76.0),clamp(z,-78.0,78.0));
 vec2 dBox=xz-qBox;
 float outLen=length(dBox);
 float inBox=min(0.0,max(abs(x)-76.0,abs(z)-78.0));
 float uRg=(outLen+inBox)-30.0;
 float dRg=abs(uRg);
 vec2 nOut=outLen>1e-3?dBox/outLen:(abs(x)-76.0>abs(z)-78.0?vec2(sign(x),0.0):vec2(0.0,sign(z)));
 vec2 rRg=nOut;
 vec2 tRg=vec2(nOut.y,-nOut.x);

 // Continuous 804.49556 m perimeter coordinate around Ring (101 exact tile repeats -> zero closure seam)
 float sRgM=0.0;
 if(x<=-76.0&&abs(z)<=78.0)sRgM=47.12389+(z+78.0);
 else if(x<-76.0&&z>78.0)sRgM=203.12389+30.0*atan(z-78.0,-76.0-x);
 else if(abs(x)<=76.0&&z>=78.0)sRgM=250.24778+(x+76.0);
 else if(x>76.0&&z>78.0)sRgM=402.24778+30.0*atan(x-76.0,z-78.0);
 else if(x>=76.0&&abs(z)<=78.0)sRgM=449.37167+(78.0-z);
 else if(x>76.0&&z<-78.0)sRgM=605.37167+30.0*atan(-78.0-z,x-76.0);
 else if(abs(x)<=76.0&&z<=-78.0)sRgM=652.49556+(76.0-x);
 else sRgM=30.0*atan(-76.0-x,-78.0-z);
 float sRg=sRgM*(101.0/804.49556);

 // Fast early-out when well away from every road corridor
 float minRoad=min(min(dSp,dRg),min(dSh,dFa));
 if(minRoad>6.6)return ground;

 // --- Evaluate Farm & Shore Secondary Connector Roads ---
 float wFa=1.0-smoothstep(2.5,4.5,dFa+nEdge*.55);
 // Fade branch mask only once inside the through-road carriageway (dSp < 3.6 or dRg < 3.2)
 wFa*=(1.0-smoothstep(3.1,4.0,7.0-dSp))*(1.0-smoothstep(2.9,3.8,6.4-dRg));
 if(wFa>.005){
  float u=clamp(.5+uFa/8.6,.03,.97);
  float s=x/7.4;
  vec2 gux=dFdx(vec2(u,s)),guy=dFdy(vec2(u,s));
  WtSample sFa=sampleRibbon(2,u,s,gux,guy,rFa,tFa);
  ground=heightMix(ground,sFa,wFa,1.25);
 }

 float wSh=1.0-smoothstep(2.7,4.8,dSh+nEdge*.55);
 wSh*=(1.0-smoothstep(3.1,4.0,7.0-dSp))*(1.0-smoothstep(2.9,3.8,6.4-dRg));
 if(wSh>.005){
  float u=clamp(.5+uSh/9.0,.03,.97);
  float s=x/7.4;
  vec2 gux=dFdx(vec2(u,s)),guy=dFdy(vec2(u,s));
  WtSample sSh=sampleRibbon(2,u,s,gux,guy,rSh,tSh);
  // Subtle autumn leaf scatter along the eastern lakeside cabin stretch of Shore road
  float eastAut=smoothstep(68.0,96.0,x+nEdge*6.0)*.55;
  if(eastAut>.01){
   WtSample sShAut=sampleRibbon(5,u,s,gux,guy,rSh,tSh);
   sSh=heightMix(sSh,sShAut,eastAut,1.2);
  }
  ground=heightMix(ground,sSh,wSh,1.25);
 }

 // --- Evaluate Spine Road (Asphalt -> Village Cobblestone -> Gravel -> Dirt/Forest) ---
 float wSp=1.0-smoothstep(3.6,5.7,dSp+nEdge*.55);
 // Where a village stone courtyard (ctx.r) meets the street curb (|uSp| > 3.55), let cobble_plaza join the curb stone-to-stone without a grass strip between them.
 wSp*=1.0-smoothstep(.22,.68,ctx.r)*smoothstep(3.45,4.05,abs(uSp));
 // Yield smoothly to Ring carriageway at the North & South T-junctions (z = +-108)
 wSp*=1.0-smoothstep(2.6,3.8,6.4-dRg);
 if(wSp>.005){
  float u=clamp(.5+uSp/11.2,.03,.97);
  // Open Spine's curb/sideline on the side facing incoming Farm (west, uSp<0) or Shore (east, uSp>0) or Ring junctions
  float sideBranch=max(uSp<0.0?1.0-smoothstep(2.8,5.2,dFa):0.0, uSp>0.0?1.0-smoothstep(3.0,5.4,dSh):0.0);
  float ringMouth=1.0-smoothstep(3.0,6.5,dRg);
  // Pull u smoothly into curb-free lane interior (.24..0.76, avoiding asphalt yellow center .50 at ring mouth)
  u=mix(u,clamp(u,.24,.76),sideBranch);
  u=mix(u,.30,ringMouth*.85);
  float s=z/7.8;
  vec2 gux=dFdx(vec2(u,s)),guy=dFdy(vec2(u,s));

  float nz=z+nEdge*2.4;
  WtSample sp;
  if(nz<-70.0){
   sp=sampleRibbon(0,u,s,gux,guy,rSp,tSp);
  }else if(nz<-56.0){
   sp=heightMix(sampleRibbon(0,u,s,gux,guy,rSp,tSp),sampleRibbon(1,u,s,gux,guy,rSp,tSp),(nz+70.0)/14.0,1.4);
  }else if(nz<-4.0){
   sp=sampleRibbon(1,u,s,gux,guy,rSp,tSp);
   // Replace side curb with pure cobble_plaza right inside Farm/Shore village T-junction mouths
   if(sideBranch>.02){
    WtSample plaza=sampleArea(14,xz,4.6,nMacro);
    sp=heightMix(sp,plaza,sideBranch*smoothstep(2.0,3.8,abs(uSp)),1.2);
   }
  }else if(nz<10.0){
   sp=heightMix(sampleRibbon(1,u,s,gux,guy,rSp,tSp),sampleRibbon(2,u,s,gux,guy,rSp,tSp),(nz+4.0)/14.0,1.35);
  }else if(nz<56.0){
   sp=sampleRibbon(2,u,s,gux,guy,rSp,tSp);
  }else if(nz<70.0){
   sp=heightMix(sampleRibbon(2,u,s,gux,guy,rSp,tSp),sampleRibbon(3,u,s,gux,guy,rSp,tSp),(nz-56.0)/14.0,1.25);
  }else if(nz<84.0){
   sp=sampleRibbon(3,u,s,gux,guy,rSp,tSp);
  }else{
   sp=heightMix(sampleRibbon(3,u,s,gux,guy,rSp,tSp),sampleRibbon(4,u,s,gux,guy,rSp,tSp),clamp((nz-84.0)/16.0,0.0,1.0),1.2);
  }
  ground=heightMix(ground,sp,wSp,1.3);
 }

 // --- Evaluate Outer Ring Loop (Asphalt South -> Dirt -> Mud Bog -> Forest Trail -> Rocky Ridge -> Autumn Woods) ---
 float wRg=1.0-smoothstep(3.1,5.2,dRg+nEdge*.55);
 if(wRg>.005){
  float u=clamp(.5+uRg/9.6,.03,.97);
  // Open inner shoulder (uRg < 0) where Spine, Farm, or Shore join the Ring loop!
  float innerJoin=(uRg<.3)?max(1.0-smoothstep(3.2,5.8,dSp),max(1.0-smoothstep(2.8,5.0,dFa),1.0-smoothstep(2.8,5.0,dSh))):0.0;
  // On southern asphalt T-junction (z < -85), pull into unmarked asphalt lane (.30) so neither white edge line nor yellow center dash crosses the T-mouth!
  float targetU=z<-85.0?.30:clamp(u,.28,.72);
  u=mix(u,targetU,innerJoin);

  // Wrapped analytical screen-space derivatives for sRg (eliminates atan2 wrap mipmap seam at sRg = 0 / 101)
  vec2 rawDx=dFdx(vec2(u,sRg)),rawDy=dFdy(vec2(u,sRg));
  rawDx.y-=round(rawDx.y/101.0)*101.0;
  rawDy.y-=round(rawDy.y/101.0)*101.0;

  float nz=z+nEdge*2.8,nx=x+nEdge*2.8;
  float mAsphalt=1.0-smoothstep(-92.0,-78.0,nz);
  float mMud=smoothstep(-9.0,3.0,nz)*(1.0-smoothstep(34.0,46.0,nz))*(1.0-smoothstep(-78.0,-64.0,nx));
  float mRock=smoothstep(74.0,86.0,nz);
  float mForest=smoothstep(40.0,52.0,nz)*(1.0-smoothstep(74.0,86.0,nz))*(1.0-smoothstep(-35.0,-15.0,nx));
  float mAutumn=smoothstep(-16.0,-2.0,nz)*(1.0-smoothstep(54.0,68.0,nz))*smoothstep(64.0,82.0,nx);

  WtSample rg=sampleRibbon(3,u,sRg,rawDx,rawDy,rRg,tRg); // base: Dirt_Track
  if(mForest>.01)rg=heightMix(rg,sampleRibbon(4,u,sRg,rawDx,rawDy,rRg,tRg),mForest,1.2);
  if(mAutumn>.01)rg=heightMix(rg,sampleRibbon(5,u,sRg,rawDx,rawDy,rRg,tRg),mAutumn,1.25);
  if(mMud>.01)rg=heightMix(rg,sampleRibbon(6,u,sRg,rawDx,rawDy,rRg,tRg),mMud,1.35);
  if(mRock>.01)rg=heightMix(rg,sampleRibbon(7,u,sRg,rawDx,rawDy,rRg,tRg),mRock,1.45);
  if(mAsphalt>.01)rg=heightMix(rg,sampleRibbon(0,u,sRg,rawDx,rawDy,rRg,tRg),mAsphalt,1.35);

  ground=heightMix(ground,rg,wRg,1.3);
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
#ifdef WT_ROAD
// Sculpted road mesh: light the real relief with its smooth geometry normal (the baked low-poly tile
// normals show as facets), easing back to the ground normal where the relief fades out.
normal=normalize(mix(normal,normalize(vNormal),vRoadWeight));
#endif
vec3 nonPerturbedNormal=normal;
`)
 }
 material.onBeforeCompile=shader=>compile(shader)
 material.customProgramCacheKey=()=>'wildter-meshy-terrain-v1'
 // Same surface shader for the sculpted road mesh. It is drawn over the ground it replaces,
 // so the colours match exactly where its relief fades back to the terrain height.
 const roads=new T.MeshStandardMaterial({roughness:.9,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6})
 roads.onBeforeCompile=shader=>compile(shader,true)
 roads.customProgramCacheKey=()=>'wildter-meshy-road-v1'

 return {
  material,
  roads,
  ready:ready.then(()=>{}),
  // Decoded PBR layers (RGBA per texel, B = sculpted height), for the road relief mesh.
  heights:ready,
  dispose(){
   disposed=true
   albedoArray.dispose()
   pbrArray.dispose()
   normalTex.dispose()
   contextTex.dispose()
   material.dispose()
   roads.dispose()
  }
 }
}
