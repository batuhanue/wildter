import {WIND_GLSL} from './air.ts'
import {gust} from './fade.ts'
import {retry} from './retry.ts'
import * as T from 'three'
import {SIZE,GRID} from '../world.ts'
import {noiseTexture} from './noiseTexture.ts'
import {townAt,aprons,waterLevel,fbm,roads,type Site} from '../valley.ts'
import {areas,inPolygon} from '../townMaps.ts'
const smooth=(t:number)=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}

// Seamless WebGL2 PBR terrain material built from the 15 baked Meshy 3D tile layers:
//   0 asphalt, 1 cobblestone, 2 gravel, 3 dirt, 4 forest_trail, 5 autumn_path,
//   6 mud_track, 7 rock_trail, 8 swamp_trail (V-periodic ribbons)
//   9 grass_meadow, 10 rock_slope, 11 swamp_shore, 12 forest_floor,
//   13 autumn_floor, 14 cobble_plaza (UV-toroidal 2D surfaces)

export const TILE=512,COLS=5,ROWS=3,LAYERS=15

const COMMON0=`precision highp sampler2DArray;
uniform sampler2DArray uTerrainAlbedo;
uniform sampler2DArray uTerrainPbr;
uniform sampler2D uWorldNormal;
uniform sampler2D uWorldContext;
uniform float uWorldSize;
uniform vec2 uNormalFit;
uniform sampler2D uRoadMask;
uniform sampler2D uRut;
uniform vec4 uRutWin;
uniform vec4 uPatch;
uniform float uRain,uPour;
uniform float uGust;
uniform vec3 uSkyLow,uSkyHigh;
float wtPool=0.0;
// Rings of drops on standing water: each cell of two grids has one drop at a time.
vec2 dropRings(vec2 p,float t){
 vec2 g=vec2(0.0);
 for(int i=0;i<2;i++){
  vec2 q=p*(3.1+1.3*float(i))+7.3*float(i),c=floor(q),f=fract(q)-.5;
  float r=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453),k=fract(t*(1.1+.5*r)+r);
  vec2 at=(vec2(fract(r*17.0),fract(r*31.0))-.5)*.4;float d=length(f-at),w=d-k*.38;
  g+=(f-at)/max(d,.02)*sin(w*44.0)*exp(-w*w*260.0)*(1.0-k);
 }
 return g;
}
// What standing water mirrors: the sky's own two colours, strongest at a low look. a: how much.
vec4 poolMirror(vec3 v,vec3 n){
 float f=(.08+.92*pow(1.0-clamp(dot(v,n),0.0,1.0),4.0))*wtPool;
 return vec4(mix(uSkyLow,uSkyHigh,smoothstep(0.0,.55,reflect(-v,n).y)),f);
}
uniform float uAloft;
varying vec3 vTerrainWorld;

uniform sampler2D uNoise;
float wtFbm(vec2 p){return textureLod(uNoise,p/64.0,0.0).r;}

struct WtSample {
 vec3 col;
 vec2 nxz;
 float h;
 float rough;
};

// Fine aggregate stays anchored in world space. Use the existing gravel tile,
// rotated relative to the large-scale grain. Explicit gradients keep the fade stable.
void wtGrain(inout WtSample s,vec3 p,vec3 eye,float pool){
 vec2 uv=mat2(vec2(.8,.6),vec2(-.6,.8))*p.xz*1.73;
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 float amount=(1.0-smoothstep(4.0,14.0,distance(p,eye)))*(1.0-clamp(pool,0.0,1.0));
 if(amount>.001){
  vec4 chip=textureGrad(uTerrainPbr,vec3(uv,2.0),dx,dy);
  float matte=smoothstep(.22,.8,s.rough);
  float weight=amount*(.24+.76*matte);
  vec2 slope=mat2(vec2(.8,-.6),vec2(.6,.8))*(chip.xy*2.0-1.0);
  s.nxz+=slope*(.23*weight);
  s.rough=clamp(s.rough+(chip.w-.72)*.09*weight,.04,1.0);
 }
}

// Aperiodic dual-scale rotated sampling for 2D isotropic biome surfaces: zero grid repetition, continuous derivatives.
WtSample sampleArea(int layer,vec2 xz,float scale,float macroNoise){
 vec2 uvA=xz/scale;
 // 37-degree rotation + golden-ratio scale so the two octaves never align into a visible grid.
 const mat2 rot=mat2(.7986355,-.6018150,.6018150,.7986355);
 const mat2 rotInv=mat2(.7986355,.6018150,-.6018150,.7986355);
 vec2 uvB=(rot*xz)/(scale*1.618034)+vec2(.37,.71);
 float fl=float(layer);
 // Past ~70 m the fine octave is below a pixel: one lookup is enough.
 float far=smoothstep(42.0,70.0,distance(vTerrainWorld,cameraPosition));
 if(far>=1.0){
  vec4 pF=texture(uTerrainPbr,vec3(uvB,fl));
  vec3 cF=texture(uTerrainAlbedo,vec3(uvB,fl)).rgb;
  // The map looks straight down on whole pastures, where one tile over and over shows: a larger copy
  // turned the other way is woven in by the noise, and the grain gives way to the tile's own mean.
  if(uAloft>0.0){
   cF=mix(cF,texture(uTerrainAlbedo,vec3((rotInv*xz)/(scale*4.3)+vec2(.13,.59),fl)).rgb,smoothstep(.38,.62,macroNoise));
   cF=mix(cF,textureLod(uTerrainAlbedo,vec3(.5,.5,fl),12.0).rgb,uAloft);
  }
  return WtSample(cF,rotInv*(pF.xy*2.0-1.0)*.6,pF.z,pF.w);
 }
 // The octaves interlock in a narrow band; on either side of it one lookup pair is enough.
 if(macroNoise<.36&&far<=0.0){
  vec4 p1=texture(uTerrainPbr,vec3(uvA,fl));
  return WtSample(texture(uTerrainAlbedo,vec3(uvA,fl)).rgb,p1.xy*2.0-1.0,p1.z,p1.w);
 }
 if(macroNoise>.64){
  vec4 p2=texture(uTerrainPbr,vec3(uvB,fl));
  return WtSample(texture(uTerrainAlbedo,vec3(uvB,fl)).rgb,rotInv*(p2.xy*2.0-1.0)*mix(1.0,.6,far),p2.z,p2.w);
 }
 vec3 cA=texture(uTerrainAlbedo,vec3(uvA,fl)).rgb;
 vec4 pA=texture(uTerrainPbr,vec3(uvA,fl));
 vec3 cB=texture(uTerrainAlbedo,vec3(uvB,fl)).rgb;
 vec4 pB=texture(uTerrainPbr,vec3(uvB,fl));
 vec2 nA=pA.xy*2.0-1.0;
 vec2 nB=rotInv*(pB.xy*2.0-1.0);
 float k=mix(clamp(smoothstep(.36,.64,macroNoise)+(pB.z-pA.z)*.9*smoothstep(.36,.42,macroNoise)*(1.0-smoothstep(.58,.64,macroNoise)),0.0,1.0),1.0,far);
 WtSample s;
 s.col=mix(cA,cB,k);
 s.nxz=mix(nA,nB,k)*mix(1.0,.6,far);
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
 if(layer==2){ // finer stones of the same tile between the large ones, so gravel stays crisp at the player's feet
  vec2 k=vec2(1.9,3.1);float t=abs(fract(u*k.x)*2.0-1.0);
  vec3 g=textureGrad(uTerrainAlbedo,vec3(.2+.6*t,s*k.y,2.0),vec2(1.2*k.x,k.y)*dUdx,vec2(1.2*k.x,k.y)*dUdy).rgb;
  o.col=mix(o.col,vec3(0.311,0.264,0.238),.4)*mix(vec3(1.0),g/vec3(0.311,0.264,0.238),.8)*vec3(1.03,1.0,.98);
 }
 vec4 pbr=textureGrad(uTerrainPbr,p,dUdx,dUdy);
 vec2 ln=pbr.xy*2.0-1.0;
 o.nxz=right*ln.x+tang*ln.y;
 o.h=pbr.z;
 o.rough=pbr.w;
 return o;
}

// Single dedicated alpine snow region in the NW mountain peaks (-360, 680). Strictly 0 everywhere else.
float alpineSnowMask(vec2 xz,float y,float slope,float nMacro,float nEdge){
 float r=length((xz-vec2(-360.0,680.0))/vec2(380.0,265.0));
 if(r>=1.06)return 0.0;
 float elev=smoothstep(16.0,38.0,y+nEdge*6.0);
 float region=1.0-smoothstep(.56,.99,r+(nMacro-.5)*.22+nEdge*.08);
 // Steep rock cliffs shed snow naturally so dark mountain stone peeks through.
 float cliffShed=1.0-smoothstep(.44,.74,slope);
 return clamp(region*(.35+.65*elev)*cliffShed,0.0,1.0);
}

WtSample sampleSnow(vec2 xz,float nMacro){
 float d1=wtFbm(xz*.42),d2=wtFbm(xz*1.35+vec2(11.4,5.7));
 float h=clamp(.42+d1*.38+d2*.2,0.0,1.0);
 const float eps=.28;
 float hx=wtFbm((xz+vec2(eps,0.0))*.42)-d1;
 float hz=wtFbm((xz+vec2(0.0,eps))*.42)-d1;
 WtSample s;
 // Natural cool-white alpine snow (never blown-out #fff) so golden sunlight & blue sky shadows read clearly.
 s.col=mix(vec3(.78,.84,.91),vec3(.93,.95,.98),clamp(.35+h*.65+(nMacro-.5)*.12,0.0,1.0));
 s.nxz=vec2(-hx,-hz)*1.35;
 s.h=h;
 s.rough=mix(.64,.48,d2);
 return s;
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

export const RUT_PX=768
const RUT_FN=`
float rutSample(vec2 p){
 vec2 uv=(p-uRutWin.xy)/uRutWin.z;
 if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;
 float fade=1.-smoothstep(.43,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
 return (textureLod(uRut,uv,0.0).r*.5-.16)*fade;
}
float rutDepth(vec2 p){
 float e=min(min(p.x-uPatch.x,uPatch.z-p.x),min(p.y-uPatch.y,uPatch.w-p.y));
 return rutSample(p)*smoothstep(0.,6.,e);
}`
const COMMON=COMMON0+RUT_FN+WIND_GLSL
export const RUT_GLSL=`uniform sampler2D uRut;
uniform vec4 uRutWin;
uniform vec4 uPatch;
${RUT_FN}`
const DEFORM_VERTEX=`precision highp sampler2DArray;
uniform sampler2DArray uTerrainPbr;
uniform sampler2D uWorldNormal;
uniform sampler2D uRoadMask;
uniform float uWorldSize;
uniform vec2 uNormalFit;
${RUT_GLSL}
varying vec2 vPatchGrad;
// Real relief from the baked tile heights: grass tufts, mud clods, rock shelves.
float reliefAt(vec2 p){
 vec2 w=clamp(p/uWorldSize+.5,.001,.999);
 vec4 n=textureLod(uWorldNormal,w*uNormalFit.x+uNormalFit.y,0.0);
 float rock=smoothstep(.3,.62,n.b),wet=smoothstep(.1,.7,n.a);
 float d=(textureLod(uTerrainPbr,vec3(p/5.6,9.0),0.0).z-.5)*.07;
 d=mix(d,(textureLod(uTerrainPbr,vec3(p/5.0,11.0),0.0).z-.5)*.18,wet);
 d=mix(d,(textureLod(uTerrainPbr,vec3(p/6.2,10.0),0.0).z-.5)*.36,rock);
 d*=1.0-textureLod(uRoadMask,w,0.0).r;
 float e=min(min(p.x-uPatch.x,uPatch.z-p.x),min(p.y-uPatch.y,uPatch.w-p.y));
 return d*smoothstep(0.0,4.0,e);
}`
const DEFORM_BEGIN=`{
 vec2 pw=(modelMatrix*vec4(position,1.0)).xz;
 transformed.y+=reliefAt(pw)-rutDepth(pw);
 const float e=.375;
 vPatchGrad=vec2(reliefAt(pw+vec2(e,0.0))-reliefAt(pw-vec2(e,0.0)),reliefAt(pw+vec2(0.0,e))-reliefAt(pw-vec2(0.0,e)))/(2.0*e);
}`
const rutFragment=(grad:string,puddle:string)=>`{
 vec2 xz=vTerrainWorld.xz;
 const float e=.2;
 // Four of the five lookups are only needed inside the window that holds tracks.
 bool tracked=all(lessThan(abs(xz-uRutWin.xy-uRutWin.z*.5),vec2(uRutWin.z*.5)));
 float r=tracked?rutSample(xz):0.0;
 vec2 g=vec2(0.0);
 if(tracked)g=vec2(rutSample(xz+vec2(e,0.0))-rutSample(xz-vec2(e,0.0)),rutSample(xz+vec2(0.0,e))-rutSample(xz-vec2(0.0,e)))/(2.0*e);
 vec2 slope=${grad}-g;
 wtWorldN=normalize(vec3(wtWorldN.x-slope.x,wtWorldN.y,wtWorldN.z-slope.y));
 // Pressed soil is darker and wetter; the pushed-up lips are drier.
 float pressed=smoothstep(.008,.09,r),lip=smoothstep(0.0,.03,-r);
 diffuseColor.rgb*=mix(1.0,.5,pressed)*mix(1.0,1.1,lip);
 float pool=uRain*smoothstep(.018,.07,r)*smoothstep(.76,.99,wtWorldN.y);
 if(uRain>.01){
  // Water stands where the land lies level and the ground is beaten hard, never in the grass.
  float lie=smoothstep(.985,.9985,wtWorldN.y)*(${puddle});
  if(lie>.01){
   // Broad hollows with a broken shore, stones standing out of them, and soaked ground all round.
   float dip=wtFbm(xz*.29+vec2(3.0,11.0))+(wtFbm(xz*1.7)-.5)*.16-(wtSurf.h-.5)*.09-mix(.8,.605,uRain);
   pool=max(pool,lie*smoothstep(0.0,.045,dip));
   diffuseColor.rgb*=1.0-.3*lie*smoothstep(-.09,.0,dip);
  }
  wtPool=pool;
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.58,.70,.84),pool);
 diffuseColor.rgb*=mix(1.0,.77,uRain);
 wtSurf.rough=mix(mix(wtSurf.rough,.43,pressed*.8),.32,uRain*.68);
 wtSurf.rough=mix(wtSurf.rough,.115,pool);
 wtSurf.nxz*=1.0-.94*pool;
 if(pool*uPour>.02)wtSurf.nxz+=dropRings(xz,uGust)*.3*pool*min(1.0,uPour*1.6);
 wtWorldN=normalize(mix(wtWorldN,vec3(0.,1.,0.),pool*.85));
}`
// Bare ground tells itself by its colour: grass is greener than it is red.
const BARE='1.0-smoothstep(.93,1.01,wtSurf.col.g/max(wtSurf.col.r,.001))'
const DEFORM_FRAGMENT=rutFragment('vPatchGrad',BARE)

// Road footprint (two metres a texel): the patch keeps its relief off the ribbons.
function buildRoadMask(){
 const c=Math.round(SIZE/1.96),data=new Uint8Array(c*c),cell=SIZE/c
 for(const a of areas){
  if(a.kind==='paint'||a.kind==='lawn'||a.kind==='hay')continue
  for(let j=Math.floor(a.z0/cell+c/2);j<=Math.ceil(a.z1/cell+c/2);j++)for(let k=Math.floor(a.x0/cell+c/2);k<=Math.ceil(a.x1/cell+c/2);k++)
   if(inPolygon((k+.5-c/2)*cell,(j+.5-c/2)*cell,a.pts))data[j*c+k]=250
 }
 for(const r of roads){
  const half=r.width*.71
  for(let i=0;i<r.x.length;i++){
   const R=half+1.5
   const i0=Math.max(0,Math.floor((r.x[i]-R)/cell+c/2)),i1=Math.min(c-1,Math.ceil((r.x[i]+R)/cell+c/2))
   const j0=Math.max(0,Math.floor((r.z[i]-R)/cell+c/2)),j1=Math.min(c-1,Math.ceil((r.z[i]+R)/cell+c/2))
   for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){
    const d=Math.hypot((k+.5-c/2)*cell-r.x[i],(j+.5-c/2)*cell-r.z[i])
    const v=Math.round(255*(1-smooth((d-half+.5)/2)))
    if(v>data[j*c+k])data[j*c+k]=v
   }
  }
 }
 const tex=new T.DataTexture(data,c,c,T.RedFormat)
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

// World maps for the valley, both sampled once per fragment:
//  uWorldNormal (grid resolution, from the physics grid itself): RG normal xz, B slope, A wetness
//  uWorldContext (four metres a texel): R village courtyards, G pine canopy, B broadleaf canopy, A farm yards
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

 const c=Math.round(SIZE/3.92),acc=new Float32Array(c*c*4),cell=SIZE/c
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
  if(s.id==='spruce'||s.id==='fir'||s.id==='scots_pine')splat(s.x,s.z,1,9,.5)
  else if(s.id==='birch'||s.id==='birch_bent'||s.id==='oak'||s.id==='larch'){
   // Dry litter under larch and the golden birches, a darker floor under the rest.
   const dry=s.id==='larch'||s.id==='birch_bent'
   splat(s.x,s.z,dry?2:1,8,.34)
  }
  else if(s.solid?.kind==='station'){
   // Compacted earth and gravel round the walls.
   // A planned town draws its own yards, so only the strip along the walls is worn here.
   splat(s.x,s.z,3,Math.max(s.w,s.d)*.58+(townAt(s.x,s.z)>.2?0:2.2),1.45)
  }
 }
 for(const a of aprons){
  // Rows of small splats over the forecourt; the map's four-metre texels round its corners.
  const cs=Math.cos(a.yaw),sn=Math.sin(a.yaw),ch=3
  const nu=Math.max(1,Math.round(a.w/3.5)),nv=Math.max(1,Math.round(a.d/3.5))
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   const u=((i+.5)/nu-.5)*a.w,v=((j+.5)/nv-.5)*a.d
   splat(a.x+u*cs+v*sn,a.z-u*sn+v*cs,ch,a.work?7:4.5,a.work?.5:.55)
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
 const bmp=await retry(async()=>{
  const res=await fetch(url)
  if(!res.ok)throw Error('Terrain atlas '+res.status)
  return createImageBitmap(await res.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'})
 })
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

export function createTerrainMaterial(sites:Site[],verts:Float32Array,maxAnisotropy=16,parallax=false){
 const {tex:albedoArray,data:albedoBuf}=placeholderArray(true)
 const {tex:pbrArray,data:pbrBuf}=placeholderArray(false)
 albedoArray.anisotropy=maxAnisotropy
 pbrArray.anisotropy=Math.min(4,maxAnisotropy)
 const {normalTex,contextTex}=buildWorldMaps(sites,verts)
 const roadMask=buildRoadMask()
 // Rut depths in the window around the camera, R8: value*.5-.16 metres below the ground.
 const rutTex=new T.DataTexture(new Uint8Array(RUT_PX*RUT_PX).fill(82),RUT_PX,RUT_PX,T.RedFormat)
 rutTex.minFilter=rutTex.magFilter=T.LinearFilter;rutTex.needsUpdate=true

 let disposed=false
 // Roughness ships in its own file: packed into pbr alpha, the browser's premultiplied
 // decode would quantise the normal and height channels wherever the surface is glossy.
 const ready=Promise.all([decodeAtlas('/terrain/albedo.webp'),decodeAtlas('/terrain/pbr.webp'),decodeAtlas('/terrain/rough.webp')]).then(([alb,pbr,rough])=>{
  if(disposed)return
  for(let i=3;i<pbr.length;i+=4)pbr[i]=rough[i-3]
  albedoBuf.set(alb);albedoArray.needsUpdate=true
  pbrBuf.set(pbr);pbrArray.needsUpdate=true
  return pbr
 }).catch(e=>{console.warn('Terrain PBR tiles unavailable, using fallback palette',e);return undefined})

 const uniforms={
  uAloft:{value:0},
  uNoise:{value:noiseTexture()},
  uTerrainAlbedo:{value:albedoArray},
  uTerrainPbr:{value:pbrArray},
  uWorldNormal:{value:normalTex},
  uWorldContext:{value:contextTex},
  uWorldSize:{value:SIZE},
  uNormalFit:{value:new T.Vector2(GRID/(GRID+1),.5/(GRID+1))},
  uRoadMask:{value:roadMask},
  uRut:{value:rutTex},
  uRain:{value:0},
  /** How hard it rains, for the rings in the puddles, and the sky they mirror. */
  uPour:{value:0},uSkyLow:{value:new T.Color()},uSkyHigh:{value:new T.Color()},
  uGust:gust,
  uRutWin:{value:new T.Vector4(0,0,96,0)},
  uPatch:{value:new T.Vector4(1e6,1e6,1e6,1e6)}
 }

 // patch=false: the LOD chunks, which leave a hole where the patch lies.
 // patch=true: the dense ground near the camera, displaced by ruts and surface relief.
 function terrainMat(patch:boolean){
 const material=new T.MeshStandardMaterial({roughness:.9,metalness:0,flatShading:false})
 const compile=(shader:T.WebGLProgramParametersWithUniforms,road=false)=>{
  Object.assign(shader.uniforms,uniforms)
  if(road)shader.defines={...shader.defines,WT_ROAD:''}
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>',`#include <common>
varying vec3 vTerrainWorld;
${patch?DEFORM_VERTEX:''}`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
${patch?DEFORM_BEGIN:''}`)
   .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
vTerrainWorld=(modelMatrix*vec4(transformed,1.0)).xyz;`)

  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
${COMMON}
${patch?'varying vec2 vPatchGrad;':''}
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
 // Every weight comes first, so a layer hidden under a full one is never fetched.
 float road=textureLod(uRoadMask,worldUV,0.0).r;
 float kForest=smoothstep(.04,.72,ctx.g+nEdge*.18)*step(.02,ctx.g);
 float kAutumn=smoothstep(.05,.74,ctx.b+nEdge*.18)*step(.02,ctx.b);
 float kYard=smoothstep(.08,.78,ctx.a+nEdge*.16)*step(.02,ctx.a);
 float kPlaza=smoothstep(.06,.75,ctx.r+nEdge*.14)*step(.02,ctx.r);
 // Under a road ribbon only the plain base shows, if anything does.
 if(road>.995){kForest=kAutumn=kYard=kPlaza=0.0;}
 WtSample ground;
 int base=kPlaza>=.999?14:kYard>=.999?2:kAutumn>=.999?13:kForest>=.999?12:9;
 ground=sampleArea(base,xz,base==14?4.6:base==2?5.4:base==13?5.0:base==12?5.2:5.6,nMacro);
 // Subtle macro meadow tint variation so wide pastures feel sun-dappled, never flat
 if(base==9){
  // Broad washes of colour: fresh hollows, sun-dried rises and worn patches of bare earth.
  float wash=wtFbm(xz*.021+vec2(7.0,3.0));
  ground.col*=mix(.74,.98,nMacro);
  ground.col=mix(ground.col,ground.col*vec3(1.12,.98,.78),smoothstep(.5,.72,wash));
  float bare=smoothstep(.69,.73,wtFbm(xz*.16+vec2(21.0,4.0)));
  ground.col=mix(ground.col,vec3(.235,.178,.105)*(.72+.6*ground.h),bare*.85);
 }
 if(road>.995)return ground;
 if(kForest>.004&&base==9)ground=heightMix(ground,sampleArea(12,xz,5.2,nMacro),kForest,1.1);
 if(kAutumn>.004&&(base==9||base==12))ground=heightMix(ground,sampleArea(13,xz,5.0,nMacro),kAutumn,1.15);
 // Rural cabin & barn yards: compacted gravel/earth
 if(kYard>.004&&base!=2&&base!=14)ground=heightMix(ground,sampleArea(2,xz,5.4,nMacro),kYard,1.0);
 // Village stone paver courtyards & gas-station/garage aprons
 if(kPlaza>.004&&base!=14)ground=heightMix(ground,sampleArea(14,xz,4.6,nMacro),kPlaza,1.35);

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
 float edgeRim=smoothstep(1370.0,1415.0,max(abs(xz.x),abs(xz.y))+nEdge*30.0);
 float high=smoothstep(58.0,72.0,vTerrainWorld.y+nEdge*10.0);
 float quarry=1.0-smoothstep(80.0,100.0,length(xz-vec2(600.0,600.0))+nEdge*14.0);
 float steepRock=smoothstep(.3,.62,slope+nEdge*.14);
 float rockMask=clamp(max(max(edgeRim,high),max(quarry,steepRock)),0.0,1.0);
 if(rockMask>.01){
  // Triplanar on cliffs (as in EthanHermsey/Nature): faces steeper than ~35 degrees also
  // take the rock tile projected on the vertical planes, so it never smears downhill.
  WtSample rock=sampleArea(10,xz,6.2,nMacro);
  vec3 tw=pow(abs(worldN),vec3(4.0));tw/=tw.x+tw.y+tw.z;
  if(tw.y<.97){
   vec3 p=vTerrainWorld/6.2;
   vec3 cx=texture(uTerrainAlbedo,vec3(p.zy,10.0)).rgb,cz=texture(uTerrainAlbedo,vec3(p.xy+.37,10.0)).rgb;
   vec4 px=texture(uTerrainPbr,vec3(p.zy,10.0)),pz=texture(uTerrainPbr,vec3(p.xy+.37,10.0));
   rock.col=rock.col*tw.y+cx*tw.x+cz*tw.z;
   rock.h=rock.h*tw.y+px.z*tw.x+pz.z*tw.z;
   rock.rough=rock.rough*tw.y+px.w*tw.x+pz.w*tw.z;
   // Side projections bend the normal across the face rather than along it.
   rock.nxz=rock.nxz*tw.y+vec2(0.0,(pz.y*2.0-1.0))*tw.z*.8+vec2((px.x*2.0-1.0),0.0)*tw.x*.8;
  }
  ground=heightMix(ground,rock,rockMask,1.45);
 }

 // Snow ONLY inside the single NW alpine mountain region; 0 everywhere else on the map.
 float snowMask=alpineSnowMask(xz,vTerrainWorld.y,slope,nMacro,nEdge)*(1.0-smoothstep(.55,.92,wet));
 if(snowMask>.01){
  WtSample snow=sampleSnow(xz,nMacro);
  ground=heightMix(ground,snow,snowMask,1.25);
 }

 return ground;
}
`)
   .replace('#include <map_fragment>',`
${patch?'':'if(all(greaterThan(vTerrainWorld.xz,uPatch.xy+.05))&&all(lessThan(vTerrainWorld.xz,uPatch.zw-.05)))discard;'}
vec3 wtWorldN;
vec2 wtAt=vTerrainWorld.xz;
${patch&&parallax?`// Parallax near the camera: shift the lookup along the view ray by the surface height, so
// stones, clods and tufts stand up from the ground and slide against each other as you move.
// Only the height of the first look is used, so the compiler drops its colours and their fetches.
{
 vec3 toEye=cameraPosition-vTerrainWorld;
 float dist=length(toEye);
 if(dist<30.0){
  vec3 v=toEye/dist;
  float k=(1.0-smoothstep(18.0,30.0,dist))*.06;
  wtAt-=v.xz/max(v.y,.25)*(evaluateWildterTerrain(wtAt,wtWorldN).h-.5)*k;
 }
}`:''}
WtSample wtSurf=evaluateWildterTerrain(wtAt,wtWorldN);
// The bow of the grass, seen from afar: a paler band that travels over the meadows.
diffuseColor.rgb*=wtSurf.col*(1.+.3*smoothstep(1.02,1.2,wtSurf.col.g/max(wtSurf.col.r,.001))*(windGust(vTerrainWorld.xz,uGust)-.3));
${patch?DEFORM_FRAGMENT:rutFragment('vec2(0.)',BARE)}
`)
   .replace('#include <roughnessmap_fragment>',`
wtGrain(wtSurf,vTerrainWorld,cameraPosition,wtPool);float roughnessFactor=wtSurf.rough;
`)
   .replace('#include <normal_fragment_begin>',`
// Combine smooth analytical terrain slope normal with Meshy 3D sculpted + PBR surface normal in view space!
vec3 wtPerturbedWorldN=normalize(vec3(wtWorldN.x+wtSurf.nxz.x*.72,wtWorldN.y,wtWorldN.z+wtSurf.nxz.y*.72));
${patch?'':`// Beyond the grass the land itself shows its facets.
vec3 wtFacet=normalize(cross(dFdx(vTerrainWorld),dFdy(vTerrainWorld)));
if(wtFacet.y<0.0)wtFacet=-wtFacet;
wtPerturbedWorldN=normalize(mix(wtPerturbedWorldN,wtFacet,.65*smoothstep(40.0,110.0,distance(vTerrainWorld,cameraPosition))));`}
vec3 normal=normalize((viewMatrix*vec4(wtPerturbedWorldN,0.0)).xyz);
#ifdef WT_ROAD
// Sculpted road mesh: light the real relief with its smooth geometry normal (the baked low-poly tile
// normals show as facets), easing back to the ground normal where the relief fades out.
normal=normalize(mix(normal,normalize(vNormal),vRoadWeight));
#endif
vec3 nonPerturbedNormal=normal;
if(wtPool>.01){vec4 m=poolMirror(normalize(cameraPosition-vTerrainWorld),wtPerturbedWorldN);diffuseColor.rgb*=1.0-m.a;totalEmissiveRadiance+=m.rgb*m.a;}
`)
 }
 material.onBeforeCompile=shader=>compile(shader)
 material.customProgramCacheKey=()=>'wildter-meshy-terrain-v9'+(patch?'-patch':'')
 return material
 }
 const material=terrainMat(false),patchMaterial=terrainMat(true)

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
${RUT_GLSL}
varying vec2 vRoadUV;
varying vec2 vRight;
varying vec3 vMix;`)
   .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
vTerrainWorld=(modelMatrix*vec4(transformed,1.0)).xyz;
vRoadUV=uv;vRight=aRight;vMix=aMix;`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
{
 vec2 pw=(modelMatrix*vec4(position,1.0)).xz;
 transformed.y-=rutDepth(pw);
}`)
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
// Light snow dusting along mountain road shoulders ONLY inside the single NW alpine snow zone.
float rdSnow=alpineSnowMask(xz,vTerrainWorld.y,nTex.z,wtFbm(xz*.055),wtFbm(xz*.23)-.5);
if(rdSnow>.02){
 float shoulder=smoothstep(.12,.44,abs(vRoadUV.x-.5));
 WtSample snow=sampleSnow(xz,.5);
 wtSurf=heightMix(wtSurf,snow,rdSnow*(.28+.62*shoulder),1.15);
}
${rutFragment('vec2(0.0)','1.0')}
float ragged=(wtFbm(xz*.45)-.5)*.16;
float edge=min(vRoadUV.x,1.0-vRoadUV.x)+ragged+(wtSurf.h-.5)*.08;
diffuseColor.rgb*=wtSurf.col;
diffuseColor.a*=smoothstep(.015,.11,edge);
`)
   .replace('#include <roughnessmap_fragment>','wtGrain(wtSurf,vTerrainWorld,cameraPosition,wtPool);float roughnessFactor=wtSurf.rough;')
   .replace('#include <normal_fragment_begin>',`
vec3 wtPerturbedWorldN=normalize(vec3(wtWorldN.x+wtSurf.nxz.x*.72,wtWorldN.y,wtWorldN.z+wtSurf.nxz.y*.72));
vec3 normal=normalize((viewMatrix*vec4(wtPerturbedWorldN,0.0)).xyz);
vec3 nonPerturbedNormal=normal;
if(wtPool>.01){vec4 m=poolMirror(normalize(cameraPosition-vTerrainWorld),wtPerturbedWorldN);diffuseColor.rgb*=1.0-m.a;totalEmissiveRadiance+=m.rgb*m.a;}
`)
 }
 roadMaterial.customProgramCacheKey=()=>'wildter-road-ribbon-v2'

 // Yards, squares and fields of the planned towns (townGround.ts).
 const areaMaterial=new T.MeshStandardMaterial({roughness:.9,metalness:0,transparent:true,depthWrite:false,vertexColors:true,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
 areaMaterial.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>',`#include <common>
attribute vec3 aSurf;
varying vec3 vTerrainWorld;varying vec3 vSurf;
${RUT_GLSL}`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
transformed.y-=rutDepth(position.xz);
vTerrainWorld=position;vSurf=aSurf;`)
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
${COMMON}
varying vec3 vSurf;`)
   .replace('#include <map_fragment>',`
vec2 xz=vTerrainWorld.xz;
vec2 nuv=clamp(xz/uWorldSize+.5,.001,.999)*uNormalFit.x+uNormalFit.y;
vec2 tnxz=texture(uWorldNormal,nuv).xy*2.0-1.0;
vec3 wtWorldN=normalize(vec3(tnxz.x,sqrt(max(.05,1.0-dot(tnxz,tnxz))),tnxz.y));
float nMacro=wtFbm(xz*.055);
int layer=int(floor(vSurf.x+.5));
WtSample wtSurf=sampleArea(layer<0?2:layer,xz,layer==14?4.6:layer==-1?2.6:layer==9?5.6:5.4,nMacro);
if(layer<0){
 // Plain ground: only the grain of the gravel tile, in the area's own colour.
 float grain=dot(wtSurf.col,vec3(.3,.6,.1))/.21;
 wtSurf.col=vec3(mix(1.0,clamp(grain,.45,1.7),.55)*mix(.88,1.1,nMacro));
 wtSurf.nxz*=.55;
}
if(layer==-2){
 float row=sin(dot(xz,vec2(.31,.95))*8.4);
 wtSurf.col*=.82+.26*row;wtSurf.nxz+=vec2(.31,.95)*cos(dot(xz,vec2(.31,.95))*8.4)*.5;
}
${rutFragment('vec2(0.0)','layer==9||layer==-2?0.0:1.0')}
diffuseColor.rgb*=wtSurf.col;
if(vSurf.z>.01)diffuseColor.a*=smoothstep(.05,1.,(vSurf.y+(wtFbm(xz*.45)-.5)*1.4*min(1.,vSurf.y*2.))/vSurf.z+(wtSurf.h-.5)*.3);
`)
   .replace('#include <roughnessmap_fragment>','wtGrain(wtSurf,vTerrainWorld,cameraPosition,wtPool);float roughnessFactor=wtSurf.rough;')
   .replace('#include <normal_fragment_begin>',`
vec3 wtPerturbedWorldN=normalize(vec3(wtWorldN.x+wtSurf.nxz.x*.72,wtWorldN.y,wtWorldN.z+wtSurf.nxz.y*.72));
vec3 normal=normalize((viewMatrix*vec4(wtPerturbedWorldN,0.0)).xyz);
vec3 nonPerturbedNormal=normal;
if(wtPool>.01){vec4 m=poolMirror(normalize(cameraPosition-vTerrainWorld),wtPerturbedWorldN);diffuseColor.rgb*=1.0-m.a;totalEmissiveRadiance+=m.rgb*m.a;}
`)
 }
 areaMaterial.customProgramCacheKey=()=>'wildter-town-ground-v1'

 return {
  material,
  patchMaterial,
  roadMaterial,
  areaMaterial,
  uniforms,
  ready,
  dispose(){
   disposed=true
   albedoArray.dispose()
   pbrArray.dispose()
   normalTex.dispose()
   contextTex.dispose()
   material.dispose()
   patchMaterial.dispose()
   roadMask.dispose()
   rutTex.dispose()
   roadMaterial.dispose()
   areaMaterial.dispose()
  }
 }
}
