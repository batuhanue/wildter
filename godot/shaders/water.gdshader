shader_type spatial;
render_mode blend_mix,depth_draw_never,cull_back,ambient_light_disabled,specular_disabled,shadows_disabled;
#include "common.gdshaderinc"
global uniform float w_aloft;
uniform sampler2D uNoise : filter_linear_mipmap, repeat_enable;
uniform vec3 uSky;uniform vec3 uHorizon;uniform vec3 uSunDir;uniform vec3 uGlint;
varying vec3 vLakeWorld;
float ripple(vec2 p){return texture(uNoise,p*.021+w_time*vec2(.0031,.0017)).r+.6*texture(uNoise,p.yx*.047-w_time*vec2(.0042,.0026)).r;}
void vertex() { vLakeWorld = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; NORMAL = vec3(0.0, 1.0, 0.0); }
void fragment() {
// The same water as src/client/water.ts; UV.x is the real depth in metres, brooks carry 100 on top.
float vShore=UV.x;
vec3 toEye=w_eye-vLakeWorld;float eyeDist=length(toEye);toEye/=eyeDist;
vec2 wp=vLakeWorld.xz;const float e=.35;
float r0=ripple(wp);
vec2 grad=vec2(ripple(wp+vec2(e,0.))-r0,ripple(wp+vec2(0.,e))-r0)/e;
float calm=mix(.11,.03,smoothstep(6.,120.,eyeDist));
// Close up the broad ripples blur out; small ones take over.
float close=1.-smoothstep(2.,14.,eyeDist);
if(close>0.){vec2 fp=wp*7.3+w_time*vec2(.21,-.13);float f0=ripple(fp);grad+=vec2(ripple(fp+vec2(e,0.))-f0,ripple(fp+vec2(0.,e))-f0)/e*close*1.5;}
vec3 wN=normalize(vec3(-grad.x*calm,1.,-grad.y*calm));
float wRun=step(50.,vShore),wDeep=vShore-100.*wRun;
// How much water the eye looks through: a low glance sees the colour, a look down sees the bed.
float through=max(wDeep,0.)*min(2.6,1./max(toEye.y,.2));
// Meltwater: the stone flour in it turns the shallows milky turquoise, the depths a clear blue green.
vec3 body=mix(vec3(.150,.255,.200),vec3(.034,.182,.190),smoothstep(.1,1.7,wDeep));
body=mix(body,vec3(.012,.078,.110),smoothstep(1.5,3.6,wDeep));
// Light the ripples gather on the bed, in the shallows only.
if(wDeep<1.1)body+=vec3(.07,.078,.042)*smoothstep(.86,1.02,ripple(wp*4.6))*(1.-smoothstep(.1,1.1,wDeep));
// The edge breathes: a thin broken line of foam that comes and goes with the lap of the water.
float lap=wDeep+.035*sin(w_time*.8+r0*9.)+(r0-.8)*.09;
float wFoam=smoothstep(.012,.03,lap)*(1.-smoothstep(.045,.085,lap))*(1.-smoothstep(40.,150.,eyeDist)*.6)*.8;
if(wRun>0.&&wDeep<.65){float broken=ripple(wp*7.+w_time*vec2(.9,.6));wFoam=max(wFoam,wRun*smoothstep(.88,1.02,broken)*(1.3-2.*wDeep)*.8);}
vec3 c=mix(body,vec3(.62,.66,.6),clamp(wFoam,0.,.8));
float fres=.03+.97*pow(1.-max(dot(wN,toEye),0.),5.);
vec3 refl=reflect(-toEye,wN);
// The wood on the far shore stands on its head in the water; the ripples cut it into strokes.
float turn=atan(refl.x,refl.z)*2.4;
float crown=.075+.10*textureLod(uNoise,vec2(turn*.31,.37),0.).r+.05*textureLod(uNoise,vec2(turn*1.7,.71),0.).r;
vec3 seen=mix(uHorizon*vec3(.44,.56,.62),uSky*.62,smoothstep(0.,.3,refl.y));
seen=mix(seen*vec3(.27,.33,.19),seen,mix(1.,smoothstep(crown-.012,crown+.012,refl.y),.85*(1.-wRun)));
float mirror=clamp(fres,0.,.78)*(1.-.7*clamp(wFoam,0.,1.));
ALBEDO=c*(1.-mirror);ROUGHNESS=1.;SPECULAR=0.;
EMISSION=c*(1.-mirror)*w_hemi(vec3(0.,1.,0.))+seen*mirror+uGlint*pow(max(dot(refl,uSunDir),0.),260.)*2.2*smoothstep(.2,3.5,eyeDist);
// On the map: broad strokes of light drifting across the open water, as a brush would lay them.
if(w_aloft>0.){
 vec2 bp=wp*vec2(.0046,.021)+vec2(.0021,.0009)*w_time;
 float a=texture(uNoise,bp).r,b=texture(uNoise,bp*2.7+.31).r,stroke=smoothstep(.56,.64,a*.65+b*.35)*.75*w_aloft*(1.-wRun)*smoothstep(.3,2.4,wDeep);
 ALBEDO*=1.-stroke;EMISSION=mix(EMISSION,uSky*.2,stroke);
}
ALPHA=smoothstep(0.,.03,wDeep+wRun*.02)*clamp(max(1.-exp(-1.5*through),max(fres,wFoam))+.10+wRun*.3,0.,.98);
W_AIR
}
void light() { DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * W_SUN / W_PI; }
