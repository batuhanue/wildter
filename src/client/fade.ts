import * as T from 'three'

// Screen-door distance fade for instanced scenery. Opaque, no sorting, no pop:
// every instance dissolves over a distance band using an ordered 4x4 Bayer dither.
// Distance is measured from the instance origin to the *view* camera (uEye), so
// the shadow pass dissolves the exact same instances as the colour pass.
export type Band={inFrom:number,inTo:number,outFrom:number,outTo:number,invert:boolean}

const header=`
uniform vec3 uEye;
uniform vec4 uBand;
varying float vFade;`
const vertex=`
{
#ifdef USE_INSTANCING
 vec3 origin=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
#else
 vec3 origin=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
#endif
 float dist=distance(origin.xz,uEye.xz);
 vFade=smoothstep(uBand.x,uBand.y,dist)*(1.-smoothstep(uBand.z,uBand.w,dist));
}`
const fragmentHeader=`
uniform float uInvert;
varying float vFade;
// Interleaved Gradient Noise: avoids the regular 4x4 polka-dot grid of Bayer dithering.
float wildterDither(vec2 p){
 return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));
}`
const fragment=`
{
 if(vFade<=.001)discard;
 if(vFade<.999){
  float threshold=wildterDither(gl_FragCoord.xy);
  // A far LOD uses the complementary pattern, so a crossfade never leaves holes.
  if(uInvert>.5?vFade<=1.-threshold:vFade<=threshold)discard;
 }
}`

export const eye={value:new T.Vector3(1e5,0,1e5)}

export function dissolve<M extends T.Material>(material:M,band:Band){
 const uniforms={
  uEye:eye,
  uBand:{value:new T.Vector4(band.inFrom,band.inTo,band.outFrom,band.outTo)},
  uInvert:{value:band.invert?1:0}
 }
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>'+header)
   .replace('#include <begin_vertex>','#include <begin_vertex>'+vertex)
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>'+fragmentHeader)
   .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>'+fragment)
 }
 material.customProgramCacheKey=()=>'wildter-dissolve'
 return material
}

// Matching shadow caster, so shadows dissolve with the mesh instead of popping.
export function dissolveDepth(band:Band){
 return dissolve(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),band)
}
