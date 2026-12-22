import * as T from 'three'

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
 float gust=sin(uGust*1.1+at.x*.13+at.z*.09)+.4*sin(uGust*2.7+at.x*.7+position.x*3.);
 vec3 push=vec3(.8,0.,.45)*gust*position.y*position.y*tall*${amount.toFixed(4)};
 transformed+=vec3(dot(instanceMatrix[0].xyz,push)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),0.,dot(instanceMatrix[2].xyz,push)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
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
export type Look={sway?:number,facet?:number}
export const coverage={enabled:true}

export function dissolve<M extends T.Material>(material:M,band:Band,look:Look={}){
 const smooth=coverage.enabled&&!!band.final&&!(material instanceof T.MeshDepthMaterial)
 if(smooth)material.alphaToCoverage=true
 const uniforms={
  uEye:eye,
  uGust:gust,
  uTruck:truck.at,
  uWay:truck.way,
  uBand:{value:new T.Vector4(band.inFrom,band.inTo,band.outFrom,band.outTo)},
  uInvert:{value:band.invert?1:0},
  uFinal:{value:band.final?1:0}
 }
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>'+header)
   .replace('#include <begin_vertex>','#include <begin_vertex>'+vertex+(look.sway?sway(look.sway):''))
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>'+fragmentHeader)
   .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>'+fragment(smooth))
  if(look.facet!==undefined)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',leafNormal(look.facet))
  if(smooth)shader.fragmentShader=shader.fragmentShader
   .replace('#include <alphatest_fragment>','#include <alphatest_fragment>\ndiffuseColor.a*=vFadeOut;')
 }
 material.customProgramCacheKey=()=>'wildter-dissolve'+(smooth?'-a2c':'')+'-'+(look.sway??0)+'-'+(look.facet??'')
 return material
}

// Matching shadow caster, so shadows dissolve with the mesh instead of popping.
// Cut-out foliage passes its alpha map along, so leaf shadows are leaf-shaped.
export function dissolveDepth(band:Band,source?:T.Material,look:Look={}){
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 const m=source as T.MeshStandardMaterial|undefined
 if(m?.map&&m.alphaTest>0){depth.map=m.map;depth.alphaTest=m.alphaTest}
 return dissolve(depth,band,{sway:look.sway})
}
