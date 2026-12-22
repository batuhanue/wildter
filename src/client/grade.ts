import * as T from 'three'

// Film look without a post-processing chain. The grade runs inside every material's own tone
// mapping step, so there is no HDR target, no extra full-screen pass and nothing that can
// smear one broken pixel across the screen: a NaN from any material ends as one dark pixel.
export function installGrade(){
 T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping( vec3 color ) {
 if(any(isnan(color))||any(isinf(color)))color=vec3(.01);
 color=clamp(color,0.,64.);
 float l=dot(color,vec3(.2126,.7152,.0722));
 color=max(mix(vec3(l),color,1.12),0.);
 color*=mix(vec3(.96,1.,1.05),vec3(1.04,1.,.94),clamp(l*1.6,0.,1.));
 return ACESFilmicToneMapping(color);
}`)
 return T.CustomToneMapping
}
