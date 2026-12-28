import * as T from 'three'
import {villageFinish} from './villageFinish.ts'
import {LEAF_GLSL,WIND_GLSL} from './air.ts'

// Distance fade for instanced scenery. Opaque, no sorting, no pop.
// Distance is measured from the instance origin to the *view* camera (uEye), so the shadow
// pass fades the exact same instances as the colour pass.
//
// Two kinds of fade:
//  - LOD crossfade (near model hands over to the far model): an interleaved-gradient dither
//    with complementary patterns, so the pair never leaves a hole.
//  - Final fade into the fog (band.final): with MSAA this goes through alpha-to-coverage,
//    so distant walls and trees thin out smoothly instead of breaking into crawling dots,
//    and alpha-tested leaf edges are antialiased as well. The shadow pass keeps the dither.
export type Band={inFrom:number,inTo:number,outFrom:number,outTo:number,invert:boolean,final?:boolean}

const header=`
uniform vec3 uEye;
uniform vec4 uBand;
uniform float uGust;
uniform vec3 uTruck;
uniform vec2 uWay;
varying float vFadeIn;
varying float vFadeOut;`
const vertex=`
{
#ifdef USE_INSTANCING
 vec3 origin=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
#else
 vec3 origin=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
#endif
 float dist=distance(origin.xz,uEye.xz);
 vFadeIn=smoothstep(uBand.x,uBand.y,dist);
 vFadeOut=1.-smoothstep(uBand.z,uBand.w,dist);
}`
// Wind: the higher part of a plant leans, in world space, whatever way the instance is turned.
const sway=(amount:number)=>`
#ifdef USE_INSTANCING
{
 vec3 at=instanceMatrix[3].xyz;
 float tall=length(instanceMatrix[1].xyz);
 vec3 push=${amount>.03?'windLean':'windTree'}(position,at,tall,uGust,${amount.toFixed(4)}${amount>.03?'':',aBough'});
 transformed+=vec3(dot(instanceMatrix[0].xyz,push)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),push.y/tall,dot(instanceMatrix[2].xyz,push)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
${amount>.03?`// Undergrowth gives way to the truck: it lies down under it and leans off its sides.
 vec2 off=at.xz-uTruck.xz,p=vec2(off.x*uWay.y-off.y*uWay.x,dot(off,uWay));
 float press=1.-smoothstep(0.,.75,length(p-clamp(p,vec2(-.92,-2.05),vec2(.92,2.05))));
 if(press>0.){
  float lift=max(0.,transformed.y*tall);
  vec2 lean=(vec2(uWay.y,-uWay.x)*(p.x<0.?-.75:.75)+uWay*.35)*lift*press;
  transformed.y*=1.-.74*press;
  transformed.x+=dot(instanceMatrix[0].xz,lean)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
  transformed.z+=dot(instanceMatrix[2].xz,lean)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz);
 }`:''}
}
#endif`
// Foliage is lit as one soft volume with a share of each facet's own plane, the same on both faces.
const leafNormal=(facet:number)=>`
#include <normal_fragment_begin>
{
 vec3 plane=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
 normal=normalize(mix(normalize(vNormal),plane,${facet.toFixed(2)}));
}`
const fragmentHeader=`
uniform float uInvert;
uniform float uFinal;
varying float vFadeIn;
varying float vFadeOut;
float wildterDither(vec2 p){
 return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));
}`
const fragment=(smooth:boolean)=>`
{
 if(vFadeIn*vFadeOut<=.001)discard;
 // The dithered part: the LOD crossfade, and the final fade when it cannot use coverage.
 float dithered=vFadeIn*(${smooth?'uFinal>.5?1.0:vFadeOut':'vFadeOut'});
 if(dithered<.999){
  float threshold=wildterDither(gl_FragCoord.xy);
  if(uInvert>.5?dithered<=1.-threshold:dithered<=threshold)discard;
 }
}`

export const eye={value:new T.Vector3(1e5,0,1e5)}
export const gust={value:0}
// The truck for the undergrowth: where it is and which way it points.
export const truck={at:{value:new T.Vector3(1e5,0,1e5)},way:{value:new T.Vector2(0,1)}}
/** How many homes have a light on, 0..1, and how strongly the panes glow. */
export const homes={value:new T.Vector2(0,0)}
export function homeLight(hours:number,night:number){
 const on=Math.max(0,Math.min(1,(night-.2)/.3)),late=hours<4.5?.1:hours<7?.1+(hours-4.5)*.2:hours>22?Math.max(.1,.78-(hours-22)*.42):.78
 homes.value.set(late,on*1.05)
}
// Marks in the uv channel of the models built in code: 2 and up a window pane (its number behind the comma),
// 4 and up loose cloth. The packed models show their glass by its colour.
const cloth=`
if(uv.x>=4.){
 vec3 at=(instanceMatrix*vec4(position,1.)).xyz;
 vec3 push=vec3(.8,.1,.45)*(sin(uGust*2.1+at.x*1.3+at.z*.9)+.5*sin(uGust*5.3+at.x*3.1-at.y*2.))*(uv.x-4.)*(.07+.16*windGust(at.xz,uGust));
 transformed+=vec3(dot(instanceMatrix[0].xyz,push)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),push.y/length(instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,push)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
}`
const paneVertex=`
vHome=fract(sin(dot(floor(instanceMatrix[3].xz*4.),vec2(12.9898,78.233)))*43758.5453);
vPane=uv.x>=2.&&uv.x<3.5?1.+fract(uv.x):0.;`
// The packed houses: only what stands upright, so no dark roof can pass for glass.
const wallVertex=paneVertex.replace(/vPane=.*;/,'vPane=abs(normal.y)<.3?1.:0.;')
const glow=(map:boolean)=>`
{
 ${map?'vec3 q=sampledDiffuseColor.rgb;float pane=vPane*smoothstep(1.38,1.5,q.b/max(q.r,.004))*smoothstep(1.03,1.1,q.b/max(q.g,.004))*smoothstep(.018,.024,q.b)*(1.-smoothstep(.13,.17,q.b)),who=vHome;'
  :'float pane=step(.5,vPane),who=fract(vHome+(vPane-1.)*2.);'}
 // Each home and each window goes dark at its own hour.
 totalEmissiveRadiance+=vec3(1.,.52,.17)*pane*uHomes.y*(1.-smoothstep(uHomes.x-.02,uHomes.x+.02,who))*(.75+.5*fract(who*7.));
}`
// The site's paint covers the body only: glass, tyres and lamps are marked with a 2 in v.
const own=`
#if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)
if(uv.y>=2.)vColor.rgb=color.rgb;
#endif`
export const leafLight=LEAF_GLSL+T.ShaderChunk.lights_lambert_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor )+directLight.color*leafThrough(material.diffuseColor,geometryViewDir,directLight.direction)*RECIPROCAL_PI;')
export type Look={craft?:T.Texture,sway?:number,facet?:number,panes?:'map'|'mark',cloth?:boolean,paint?:boolean}
export const coverage={enabled:true}

export function dissolve<M extends T.Material>(material:M,band:Band,look:Look={}){
 const smooth=coverage.enabled&&!!band.final&&!(material instanceof T.MeshDepthMaterial)
 if(smooth)material.alphaToCoverage=true
 const uniforms={
  uEye:eye,
  uGust:gust,
  uTruck:truck.at,
  uHomes:homes,
  uWay:truck.way,
  uBand:{value:new T.Vector4(band.inFrom,band.inTo,band.outFrom,band.outTo)},
  uInvert:{value:band.invert?1:0},
  uFinal:{value:band.final?1:0}
 }
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>'+header+(look.sway||look.cloth?WIND_GLSL:'')+(look.sway&&look.sway<=.03?'\nattribute vec4 aBough;':'')+(look.panes?'\nvarying float vHome;varying float vPane;':''))
   .replace('#include <begin_vertex>','#include <begin_vertex>'+vertex+(look.sway?sway(look.sway):'')+(look.cloth?cloth:'')+(look.paint?own:'')+(look.panes==='map'?wallVertex:look.panes?paneVertex:''))
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>'+fragmentHeader+(look.panes?'\nuniform vec2 uHomes;varying float vHome;varying float vPane;':''))
   .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>'+fragment(smooth))
  if(look.panes)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>'+glow(look.panes==='map'))
  if(look.facet!==undefined)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',leafNormal(look.facet))
  // Leaves let the sun through: a crown or a fern between the eye and the light glows at its edge.
  if(look.craft){
   if(look.panes==='mark')shader.fragmentShader='#define CRAFT_PANE\n'+shader.fragmentShader
   villageFinish(shader,look.craft)
  }
  if(look.sway)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',leafLight)
  if(smooth)shader.fragmentShader=shader.fragmentShader
   .replace('#include <alphatest_fragment>','#include <alphatest_fragment>\ndiffuseColor.a*=vFadeOut;')
 }
 material.customProgramCacheKey=()=>'wildter-dissolve'+(smooth?'-a2c':'')+'-'+(look.sway??0)+'-'+(look.facet??'')+(look.panes??'')+(look.cloth?'c':'')+(look.paint?'p':'')+(look.craft?'craft':'')
 return material
}

// Matching shadow caster, so shadows dissolve with the mesh instead of popping.
// Cut-out foliage passes its alpha map along, so leaf shadows are leaf-shaped.
export function dissolveDepth(band:Band,source?:T.Material,look:Look={}){
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 const m=source as T.MeshStandardMaterial|undefined
 if(m?.map&&m.alphaTest>0){depth.map=m.map;depth.alphaTest=m.alphaTest}
 return dissolve(depth,band,{sway:look.sway,cloth:look.cloth})
}
