// Ported line by line from src/client/terrainMaterial.ts.
uniform sampler2DArray uTerrainAlbedo : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray uTerrainPbr : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D uWorldNormal : filter_linear, repeat_disable;
uniform sampler2D uWorldContext : filter_linear, repeat_disable;
uniform float uWorldSize;
uniform vec2 uNormalFit;
uniform sampler2D uRoadMask : filter_linear, repeat_disable;
uniform sampler2D uRut : filter_linear, repeat_disable;
global uniform vec4 uRutWin;
global uniform vec4 uRutBox;
global uniform vec4 uRutGrid;
global uniform vec4 uPatch;
global uniform float w_aloft;

uniform bool uLean = false;
uniform sampler2D uNoise : filter_linear_mipmap, repeat_enable;
float wtFbm(vec2 p){return textureLod(uNoise,p/64.0,0.0).r;}

// What stands on the land (tools/godot/art/occlusion.mjs). uOcc: how much sky the ground sees, how clean it is; uTops: how
// high things reach, for shadows beyond the engine's own.
uniform sampler2D uOcc : filter_linear_mipmap, repeat_disable;
uniform sampler2D uTops : filter_linear, repeat_disable;
uniform sampler2D uRim : filter_linear, repeat_disable; // squares of asphalt and stone: how far in from their open edge
uniform float uShade = 58.0;
vec2 wtSky(vec2 xz){return texture(uOcc,xz/2880.0+.5).rg;}
float farShade(vec2 p,float depth){
 float k=smoothstep(uShade*.86,uShade,depth);
 if(k<=0.0||w_sunny.y<=.03)return 1.0;
 float l=max(length(w_sunny.xz),.05),rise=w_sunny.y/l,lit=1.0;vec2 s=w_sunny.xz/l;
 for(int i=0;i<4;i++){
  float t=min(3.0+float(i)*5.5,22.0)/max(rise,.62);
  lit=min(lit,1.0-smoothstep(-.6,2.2,textureLod(uTops,(p+s*t)/2880.0+.5,0.0).r*51.0-t*rise));
  if(lit<=0.0)break;
 }
 return mix(1.0,lit,k);
}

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
 const mat2 rot=mat2(vec2(.7986355,-.6018150),vec2(.6018150,.7986355));
 const mat2 rotInv=mat2(vec2(.7986355,.6018150),vec2(-.6018150,.7986355));
 vec2 uvB=(rot*xz)/(scale*1.618034)+vec2(.37,.71);
 float fl=float(layer);
 // Past ~70 m the fine octave is below a pixel: one lookup is enough.
 float far=uLean?1.0:smoothstep(42.0,70.0,distance(vTerrainWorld,w_eye));
 if(far>=1.0){
  vec4 pF=texture(uTerrainPbr,vec3(uvB,fl));
  vec3 cF=texture(uTerrainAlbedo,vec3(uvB,fl)).rgb;
  // The map looks straight down on whole pastures, where one tile over and over shows: a larger copy
  // turned the other way is woven in by the noise, and the grain gives way to the tile's own mean.
  if(w_aloft>0.0){
   cF=mix(cF,texture(uTerrainAlbedo,vec3((rotInv*xz)/(scale*4.3)+vec2(.13,.59),fl)).rgb,smoothstep(.38,.62,macroNoise));
   cF=mix(cF,textureLod(uTerrainAlbedo,vec3(.5,.5,fl),12.0).rgb,.6*w_aloft);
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
 // u and s run on without a seam here, so the sampler's own gradients (and its anisotropy) apply.
 o.col=texture(uTerrainAlbedo,p).rgb;
 // Sun-bleached aggregate warms the dark road without tinting painted lines.
 if(layer==0){
  float stone = 1.-smoothstep(.13,.38,o.col.r);
  o.col += vec3(.073,.044,.027)*stone;
 }
 if(layer==1){
  // Soften dark mortar while keeping the original relief and stone outlines.
  o.col=mix(o.col,vec3(.51,.385,.246),.33);
 }
 if(layer==2){
  float shoulder=smoothstep(.18,.46,abs(u-.5));
  vec2 k=vec2(1.9,3.1);float t=abs(fract(u*k.x)*2.0-1.0);
  vec3 g=textureGrad(uTerrainAlbedo,vec3(.2+.6*t,s*k.y,2.0),vec2(1.2*k.x,k.y)*dUdx,vec2(1.2*k.x,k.y)*dUdy).rgb;
  o.col=mix(o.col,vec3(0.311,0.264,0.238),.4)*mix(vec3(1.0),g/vec3(0.311,0.264,0.238),mix(.30,.72,shoulder))*vec3(1.13,.96,.87);
 }
 vec4 pbr=texture(uTerrainPbr,p);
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


float rutSample(vec2 p){
 vec2 uv=(p-uRutWin.xy)/uRutWin.z;
 if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;
 float fade=1.-smoothstep(.43,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
 return (textureLod(uRut,uv,0.0).r*.5-.16)*fade;
}
// 1 round the truck, 0 where the coarse land begins. In there every road lies on the very ground the tyres stand on; farther off it floats a
// hand above it, so that the land never comes through.
float nearTruck(vec2 p){
 return smoothstep(0.,8.,min(min(p.x-uPatch.x,uPatch.z-p.x),min(p.y-uPatch.y,uPatch.w-p.y)));
}
float rutDepth(vec2 p){
 float e=min(min(p.x-uPatch.x,uPatch.z-p.x),min(p.y-uPatch.y,uPatch.w-p.y));
 if(e<=0.0)return 0.0;
 return rutSample(p)*smoothstep(0.,6.,e);
}
float sampleAreaHeight(int layer,vec2 xz,float scale,float macroNoise){
 vec2 uvA=xz/scale;
 const mat2 rot=mat2(vec2(.7986355,-.6018150),vec2(.6018150,.7986355));
 vec2 uvB=(rot*xz)/(scale*1.618034)+vec2(.37,.71);
 float fl=float(layer);
 if(uLean)return texture(uTerrainPbr,vec3(uvB,fl)).z;
 if(macroNoise<.36)return texture(uTerrainPbr,vec3(uvA,fl)).z;
 if(macroNoise>.64)return texture(uTerrainPbr,vec3(uvB,fl)).z;
 float hA=texture(uTerrainPbr,vec3(uvA,fl)).z;
 float hB=texture(uTerrainPbr,vec3(uvB,fl)).z;
 float k=clamp(smoothstep(.36,.64,macroNoise)+(hB-hA)*.9*smoothstep(.36,.42,macroNoise)*(1.0-smoothstep(.58,.64,macroNoise)),0.0,1.0);
 return mix(hA,hB,k);
}
float heightMixH(float ha,float hb,float t,float sharpness){
 float bias=(hb-ha)*sharpness*t*(1.0-t);
 float k=clamp(smoothstep(.0,.999,t)+bias,0.0,1.0);
 if(t<=.001)k=0.0;
 if(t>=.999)k=1.0;
 return mix(ha,hb,k);
}
struct WtCtx {
 vec4 nTex;
 vec3 worldN;
 vec4 ctx;
 float road;
 float nMacro;
 float nEdge;
};
WtCtx wtFetchCtx(vec2 xz){
 vec2 worldUV=clamp(xz/uWorldSize+.5,.001,.999);
 WtCtx c;
 c.nTex=texture(uWorldNormal,worldUV*uNormalFit.x+uNormalFit.y);
 vec2 tnxz=c.nTex.xy*2.0-1.0;
 c.worldN=normalize(vec3(tnxz.x,sqrt(max(.05,1.0-dot(tnxz,tnxz))),tnxz.y));
 c.ctx=texture(uWorldContext,worldUV);
 c.nMacro=wtFbm(xz*.055);
 c.nEdge=(wtFbm(xz*.23)-.5);
 c.road=textureLod(uRoadMask,worldUV,0.0).r;
 return c;
}
float evaluateWildterHeightCtx(vec2 xz,WtCtx c){
 float slope=c.nTex.z,nMacro=c.nMacro,nEdge=c.nEdge,road=c.road;
 vec4 ctx=c.ctx;
 float kForest=smoothstep(.04,.72,ctx.g+nEdge*.18)*step(.02,ctx.g);
 float kAutumn=smoothstep(.05,.74,ctx.b+nEdge*.18)*step(.02,ctx.b);
 float kYard=smoothstep(.08,.78,ctx.a+nEdge*.16)*step(.02,ctx.a);
 float kPlaza=smoothstep(.06,.75,ctx.r+nEdge*.14)*step(.02,ctx.r);
 if(road>.995){kForest=kAutumn=kYard=kPlaza=0.0;}
 int base=kPlaza>=.999?14:kYard>=.999?2:kAutumn>=.999?13:kForest>=.999?12:9;
 float gh=sampleAreaHeight(base,xz,base==14?4.6:base==2?5.4:base==13?5.0:base==12?5.2:5.6,nMacro);
 if(road>.995)return gh;
 if(kForest>.004&&base==9)gh=heightMixH(gh,sampleAreaHeight(12,xz,5.2,nMacro),kForest,1.1);
 if(kAutumn>.004&&(base==9||base==12))gh=heightMixH(gh,sampleAreaHeight(13,xz,5.0,nMacro),kAutumn,1.15);
 if(kYard>.004&&base!=2&&base!=14)gh=heightMixH(gh,sampleAreaHeight(2,xz,5.4,nMacro),kYard,1.0);
 if(kPlaza>.004&&base!=14)gh=heightMixH(gh,sampleAreaHeight(14,xz,4.6,nMacro),kPlaza,1.35);
 float wet=c.nTex.a;
 if(wet>.02)gh=heightMixH(gh,sampleAreaHeight(11,xz,5.0,nMacro),smoothstep(.1,.7,wet+nEdge*.25),1.2);
 float edgeRim=smoothstep(1370.0,1415.0,max(abs(xz.x),abs(xz.y))+nEdge*30.0);
 float high=smoothstep(58.0,72.0,vTerrainWorld.y+nEdge*10.0);
 float quarry=1.0-smoothstep(80.0,100.0,length(xz-vec2(600.0,600.0))+nEdge*14.0);
 float steepRock=smoothstep(.3,.62,slope+nEdge*.14);
 float rockMask=clamp(max(max(edgeRim,high),max(quarry,steepRock)),0.0,1.0);
 if(rockMask>.01){
  float rh=sampleAreaHeight(10,xz,6.2,nMacro);
  vec3 tw=pow(abs(c.worldN),vec3(4.0));tw/=tw.x+tw.y+tw.z;
  if(tw.y<.97){
   vec3 p=vTerrainWorld/6.2;
   float pxz=texture(uTerrainPbr,vec3(p.zy,10.0)).z,pzz=texture(uTerrainPbr,vec3(p.xy+.37,10.0)).z;
   rh=rh*tw.y+pxz*tw.x+pzz*tw.z;
  }
  gh=heightMixH(gh,rh,rockMask,1.45);
 }
 float snowMask=alpineSnowMask(xz,vTerrainWorld.y,slope,nMacro,nEdge)*(1.0-smoothstep(.55,.92,wet));
 if(snowMask>.01){
  float sh=clamp(.42+wtFbm(xz*.42)*.38+wtFbm(xz*1.35+vec2(11.4,5.7))*.2,0.0,1.0);
  gh=heightMixH(gh,sh,snowMask,1.25);
 }
 return gh;
}
WtSample evaluateWildterTerrainCtx(vec2 xz,WtCtx c){
 float slope=c.nTex.z,nMacro=c.nMacro,nEdge=c.nEdge,road=c.road;
 vec3 worldN=c.worldN;
 vec4 ctx=c.ctx;
 float kForest=smoothstep(.04,.72,ctx.g+nEdge*.18)*step(.02,ctx.g);
 float kAutumn=smoothstep(.05,.74,ctx.b+nEdge*.18)*step(.02,ctx.b);
 float kYard=smoothstep(.08,.78,ctx.a+nEdge*.16)*step(.02,ctx.a);
 float kPlaza=smoothstep(.06,.75,ctx.r+nEdge*.14)*step(.02,ctx.r);
 if(road>.995){kForest=kAutumn=kYard=kPlaza=0.0;}
 WtSample ground;
 int base=kPlaza>=.999?14:kYard>=.999?2:kAutumn>=.999?13:kForest>=.999?12:9;
 ground=sampleArea(base,xz,base==14?4.6:base==2?5.4:base==13?5.0:base==12?5.2:5.6,nMacro);
 if(base==9){
  float wash=wtFbm(xz*.021+vec2(7.0,3.0));
  ground.col*=mix(.74,.98,nMacro);
  vec3 meadow=mix(vec3(.16,.34,.105),vec3(.42,.41,.11),smoothstep(.46,.72,wash));
  ground.col=mix(ground.col*vec3(.83,1.12,.99),meadow,.43);
  float bare=smoothstep(.69,.73,wtFbm(xz*.16+vec2(21.0,4.0)));
  ground.col=mix(ground.col,vec3(.235,.178,.105)*(.72+.6*ground.h),bare*.85);
 }
 if(road>.995)return ground;
 if(kForest>.004&&base==9)ground=heightMix(ground,sampleArea(12,xz,5.2,nMacro),kForest,1.1);
 if(kAutumn>.004&&(base==9||base==12))ground=heightMix(ground,sampleArea(13,xz,5.0,nMacro),kAutumn,1.15);
 if(kYard>.004&&base!=2&&base!=14)ground=heightMix(ground,sampleArea(2,xz,5.4,nMacro),kYard,1.0);
 if(kPlaza>.004&&base!=14)ground=heightMix(ground,sampleArea(14,xz,4.6,nMacro),kPlaza,1.35);
 float wet=c.nTex.a;
 if(wet>.02){
  WtSample marsh=sampleArea(11,xz,5.0,nMacro);
  ground=heightMix(ground,marsh,smoothstep(.1,.7,wet+nEdge*.25),1.2);
  float sub=smoothstep(.75,.98,wet);
  ground.col=mix(ground.col,ground.col*vec3(.55,.62,.6),sub);
  ground.rough=mix(ground.rough,.2,sub);
 }
 float edgeRim=smoothstep(1370.0,1415.0,max(abs(xz.x),abs(xz.y))+nEdge*30.0);
 float high=smoothstep(58.0,72.0,vTerrainWorld.y+nEdge*10.0);
 float quarry=1.0-smoothstep(80.0,100.0,length(xz-vec2(600.0,600.0))+nEdge*14.0);
 float steepRock=smoothstep(.3,.62,slope+nEdge*.14);
 float rockMask=clamp(max(max(edgeRim,high),max(quarry,steepRock)),0.0,1.0);
 if(rockMask>.01){
  WtSample rock=sampleArea(10,xz,6.2,nMacro);
  vec3 tw=pow(abs(worldN),vec3(4.0));tw/=tw.x+tw.y+tw.z;
  if(tw.y<.97){
   vec3 p=vTerrainWorld/6.2;
   vec3 cx=texture(uTerrainAlbedo,vec3(p.zy,10.0)).rgb,cz=texture(uTerrainAlbedo,vec3(p.xy+.37,10.0)).rgb;
   vec4 px=texture(uTerrainPbr,vec3(p.zy,10.0)),pz=texture(uTerrainPbr,vec3(p.xy+.37,10.0));
   rock.col=rock.col*tw.y+cx*tw.x+cz*tw.z;
   rock.h=rock.h*tw.y+px.z*tw.x+pz.z*tw.z;
   rock.rough=rock.rough*tw.y+px.w*tw.x+pz.w*tw.z;
   rock.nxz=rock.nxz*tw.y+vec2(0.0,(pz.y*2.0-1.0))*tw.z*.8+vec2((px.x*2.0-1.0),0.0)*tw.x*.8;
  }
  ground=heightMix(ground,rock,rockMask,1.45);
 }
 float snowMask=alpineSnowMask(xz,vTerrainWorld.y,slope,nMacro,nEdge)*(1.0-smoothstep(.55,.92,wet));
 if(snowMask>.01){
  WtSample snow=sampleSnow(xz,nMacro);
  ground=heightMix(ground,snow,snowMask,1.25);
 }
 return ground;
}
WtSample evaluateWildterTerrain(vec2 xz,out vec3 worldN){
 WtCtx c=wtFetchCtx(xz);
 worldN=c.worldN;
 return evaluateWildterTerrainCtx(xz,c);
}
float reliefAt(vec2 p){
 float e=min(min(p.x-uPatch.x,uPatch.z-p.x),min(p.y-uPatch.y,uPatch.w-p.y));
 if(e<=0.0)return 0.0;
 vec2 w=clamp(p/uWorldSize+.5,.001,.999);
 float road=1.0-textureLod(uRoadMask,w,0.0).r;
 if(road<=0.0)return 0.0;
 float rim=1.0-smoothstep(.36,.5,textureLod(uRim,p/2880.0+.5,0.0).r);
 if(rim<=0.0)return 0.0;
 vec4 n=textureLod(uWorldNormal,w*uNormalFit.x+uNormalFit.y,0.0);
 float rock=smoothstep(.3,.62,n.b),wet=smoothstep(.1,.7,n.a);
 // mix(d, x, 0.0) is d exactly: a layer with no weight is never fetched.
 float d=(textureLod(uTerrainPbr,vec3(p/5.6,9.0),0.0).z-.5)*.07;
 if(wet>0.0)d=mix(d,(textureLod(uTerrainPbr,vec3(p/5.0,11.0),0.0).z-.5)*.18,wet);
 if(rock>0.0)d=mix(d,(textureLod(uTerrainPbr,vec3(p/6.2,10.0),0.0).z-.5)*.36,rock);
 d*=road;
 d*=rim;
 return d*smoothstep(0.0,4.0,e);
}
// The foot of a wall: rain splashes soil there, small stones gather, and no turf is ever mown right up to it.
void wtFoot(inout WtSample s,vec2 xz,float clean){
 if(clean>.995)return;
 float k=smoothstep(.56,.98,(1.0-clean)+(wtFbm(xz*.9)-.5)*.9+(.5-s.h)*.35);
 s.col=mix(s.col,mix(vec3(.235,.168,.10),vec3(.37,.305,.22),smoothstep(.42,.7,wtFbm(xz*2.6+vec2(4.0,9.0))))*(.72+.56*s.h),k*.75);
 s.rough=mix(s.rough,.95,k);
}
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
vec4 poolMirror(vec3 v,vec3 n,float pool){
 float f=(.08+.92*pow(1.0-clamp(dot(v,n),0.0,1.0),4.0))*pool;
 return vec4(mix(w_fog,w_sky.rgb,smoothstep(0.0,.55,reflect(-v,n).y)),f);
}
#define W_POOL if(pool>.01){vec4 m=poolMirror(normalize(w_eye-vTerrainWorld),wn,pool);ALBEDO*=1.0-m.a;EMISSION=EMISSION*(1.0-m.a)+m.rgb*m.a;}
// Bare ground tells itself by its colour: grass is greener than it is red.
float bareGround(vec3 c){return 1.0-smoothstep(.93,1.01,c.g/max(c.r,.001));}
// Returns how much water stands here; `puddle` says how readily the ground holds it.
float rutShade(inout WtSample wtSurf,inout vec3 wtWorldN,vec2 xz0,vec2 grad,float puddle){
 vec2 xz=xz0;
 const float e=.2;
 // Four of the five lookups are only needed inside the window that holds tracks.
 vec2 ruv=(xz-uRutWin.xy)/uRutWin.z;
 bool tracked=all(greaterThanEqual(ruv,vec2(0.0)))&&all(lessThan(ruv,vec2(1.0)));
 bool boxed=false;
 if(tracked&&all(greaterThan(xz,uRutBox.xy+e))&&all(lessThan(xz,uRutBox.zw-e))){
  ivec2 rc=clamp(ivec2(ruv*8.0),ivec2(0),ivec2(7));
  int rb=rc.y*8+rc.x;
  int rw=rb<32?(rb<16?int(uRutGrid.x+.5):int(uRutGrid.y+.5)):(rb<48?int(uRutGrid.z+.5):int(uRutGrid.w+.5));
  boxed=((rw>>(rb&15))&1)!=0;
 }
 float r=0.0;
 vec2 g=vec2(0.0);
 if(boxed){
  r=rutSample(xz);
  g=vec2(rutSample(xz+vec2(e,0.0))-rutSample(xz-vec2(e,0.0)),rutSample(xz+vec2(0.0,e))-rutSample(xz-vec2(0.0,e)))/(2.0*e);
 }else if(tracked){
  if(max(abs(ruv.x-.5),abs(ruv.y-.5))>.425){
   r=rutSample(xz);
   g=vec2(rutSample(xz+vec2(e,0.0))-rutSample(xz-vec2(e,0.0)),rutSample(xz+vec2(0.0,e))-rutSample(xz-vec2(0.0,e)))/(2.0*e);
  }
 }
 vec2 slope=grad-g;
 wtWorldN=normalize(vec3(wtWorldN.x-slope.x,wtWorldN.y,wtWorldN.z-slope.y));
 // Pressed soil is darker and wetter; the pushed-up lips are drier.
 float pressed=smoothstep(.008,.09,r),lip=smoothstep(0.0,.03,-r);
 wtSurf.col*=mix(1.0,.5,pressed)*mix(1.0,1.1,lip);
 float pool=w_rain*smoothstep(.018,.07,r)*smoothstep(.76,.99,wtWorldN.y);
 if(w_rain>.01){
  // Water stands where the land lies level and the ground is beaten hard, never in the grass.
  float lie=smoothstep(.985,.9985,wtWorldN.y)*puddle;
  if(lie>.01){
   // Broad hollows with a broken shore, stones standing out of them, and soaked ground all round.
   float dip=wtFbm(xz*.29+vec2(3.0,11.0))+(wtFbm(xz*1.7)-.5)*.16-(wtSurf.h-.5)*.09-mix(.8,.605,w_rain);
   pool=max(pool,lie*smoothstep(0.0,.045,dip));
   wtSurf.col*=1.0-.3*lie*smoothstep(-.09,.0,dip);
  }
 }
 wtSurf.col=mix(wtSurf.col,wtSurf.col*vec3(.58,.70,.84),pool);
 wtSurf.col*=mix(1.0,.77,w_rain);
 wtSurf.rough=mix(mix(wtSurf.rough,.43,pressed*.8),.32,w_rain*.68);
 wtSurf.rough=mix(wtSurf.rough,.115,pool);
 wtSurf.nxz*=1.0-.94*pool;
 if(pool*w_sky.a>.02)wtSurf.nxz+=dropRings(xz,w_time)*.3*pool*min(1.0,w_sky.a*1.6);
 wtWorldN=normalize(mix(wtWorldN,vec3(0.,1.,0.),pool*.85));
 return pool;
}

vec3 wtBaseNormal(vec2 xz,out vec4 nTex){
 nTex=texture(uWorldNormal,clamp(xz/uWorldSize+.5,.001,.999)*uNormalFit.x+uNormalFit.y);
 vec2 tnxz=nTex.xy*2.0-1.0;
 return normalize(vec3(tnxz.x,sqrt(max(.05,1.0-dot(tnxz,tnxz))),tnxz.y));
}
vec3 wtNormal(vec3 n,WtSample s){return normalize(vec3(n.x+s.nxz.x*.72,n.y,n.z+s.nxz.y*.72));}
