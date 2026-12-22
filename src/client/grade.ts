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
 color=max(mix(vec3(l),color,.92),0.);
 color*=mix(vec3(.97,1.,1.04),vec3(1.02,1.,.97),clamp(l*1.6,0.,1.));
 // Neutral keeps mid colours as painted and only rolls off the highlights.
 return NeutralToneMapping(color);
}`)
 return T.CustomToneMapping
}
