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
 // Shade is close to grey-olive, sunlit paint keeps most of its colour.
 color=max(mix(vec3(l),color,mix(.84,1.02,smoothstep(.015,.3,l))),0.);
 color*=mix(vec3(1.02,1.,.98),vec3(1.08,1.,.9),clamp(l*2.4,0.,1.)*(1.-smoothstep(.3,.7,l))*(1.-smoothstep(0.,.12,color.b-color.r)));
 color=color*toneMappingExposure+vec3(.0022,.0024,.002);
 // Mid colours stay as painted, only highlights roll off. (Neutral's toe would eat the small blue
 // share of every shaded green and leave it glowing.)
 float peak=max(color.r,max(color.g,color.b)),top=1.-.0576/(peak-.52);
 return peak<.76?color:mix(color*top/peak,vec3(top),1.-1./(.15*(peak-top)+1.));
}`)
 return T.CustomToneMapping
}
