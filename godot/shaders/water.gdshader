shader_type spatial;
render_mode blend_mix,depth_draw_never,cull_back,ambient_light_disabled,specular_disabled,shadows_disabled;
#include "common.gdshaderinc"
uniform sampler2D uNoise : filter_linear_mipmap, repeat_enable;
uniform vec3 uSky;uniform vec3 uHorizon;uniform vec3 uSunDir;uniform vec3 uGlint;
varying vec3 vLakeWorld;
float ripple(vec2 p){return texture(uNoise,p*.021+w_time*vec2(.0031,.0017)).r+.6*texture(uNoise,p.yx*.047-w_time*vec2(.0042,.0026)).r;}
void vertex() { vLakeWorld = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; NORMAL = vec3(0.0, 1.0, 0.0); }
void fragment() {
float vShore=UV.x;
vec3 c=vec3(.0284,.0723,.1070);
vec3 toEye=w_eye-vLakeWorld;float eyeDist=length(toEye);toEye/=eyeDist;
vec2 wp=vLakeWorld.xz;const float e=.35;
float r0=ripple(wp);
vec2 grad=vec2(ripple(wp+vec2(e,0.))-r0,ripple(wp+vec2(0.,e))-r0)/e;
vec3 wN=normalize(vec3(-grad.x*mix(.045,.016,smoothstep(8.,140.,eyeDist)),1.,-grad.y*mix(.045,.016,smoothstep(8.,140.,eyeDist))));
// Streams carry two on top of their shore value: shallow water breaking white over stones.
float wRun=step(1.5,vShore),wShore=vShore-2.*wRun;
float depth=clamp(1.-wShore*wShore,0.,1.);
c=mix(vec3(.15,.17,.10),c*.8,smoothstep(.05,.6,depth));
float foam=smoothstep(.92,.98,wShore+(r0-.8)*.12)*(1.-smoothstep(.97,1.,wShore));
float broken=ripple(wp*7.+w_time*vec2(.9,.6));
foam=max(foam,wRun*smoothstep(.88,1.02,broken)*(.6+.4*wShore)*2.2);
c=mix(c,vec3(.62,.66,.6),foam*.35);
float fres=.03+.97*pow(1.-max(dot(wN,toEye),0.),5.);
vec3 refl=reflect(-toEye,wN);

vec3 seen=mix(uHorizon*vec3(.44,.56,.62),uSky*.62,smoothstep(0.,.3,refl.y));float mirror=clamp(fres,0.,.72);
ALBEDO=c*(1.-mirror);ROUGHNESS=1.;SPECULAR=0.;
EMISSION=c*(1.-mirror)*w_hemi(vec3(0.,1.,0.))+seen*mirror+uGlint*pow(max(dot(refl,uSunDir),0.),220.)*2.;
ALPHA=smoothstep(1.,.93,wShore)*clamp(.55+depth*.9+fres,0.,.97);
FOG=w_haze(-VERTEX.z);
}
void light() { DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * LIGHT_COLOR / W_PI; }
