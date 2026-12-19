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
export const coverage={enabled:true}

export function dissolve<M extends T.Material>(material:M,band:Band){
 const smooth=coverage.enabled&&!!band.final&&!(material instanceof T.MeshDepthMaterial)
 if(smooth)material.alphaToCoverage=true
 const uniforms={
  uEye:eye,
  uBand:{value:new T.Vector4(band.inFrom,band.inTo,band.outFrom,band.outTo)},
  uInvert:{value:band.invert?1:0},
  uFinal:{value:band.final?1:0}
 }
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>'+header)
   .replace('#include <begin_vertex>','#include <begin_vertex>'+vertex)
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>'+fragmentHeader)
   .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>'+fragment(smooth))
  if(smooth)shader.fragmentShader=shader.fragmentShader
   .replace('#include <alphatest_fragment>','#include <alphatest_fragment>\ndiffuseColor.a*=vFadeOut;')
 }
 material.customProgramCacheKey=()=>'wildter-dissolve'+(smooth?'-a2c':'')
 return material
}

// Matching shadow caster, so shadows dissolve with the mesh instead of popping.
// Cut-out foliage passes its alpha map along, so leaf shadows are leaf-shaped.
export function dissolveDepth(band:Band,source?:T.Material){
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 const m=source as T.MeshStandardMaterial|undefined
 if(m?.map&&m.alphaTest>0){depth.map=m.map;depth.alphaTest=m.alphaTest}
 return dissolve(depth,band)
}
